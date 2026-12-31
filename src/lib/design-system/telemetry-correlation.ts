import { traceWaterfallLayout } from './trace-waterfall.js';
import type { Span } from './types.js';

const phases = ['setup', 'connect', 'wait', 'download'] as const;
type Phase = typeof phases[number];

export interface TelemetryRequest {
  name: string;
  /** Start and consecutive phase durations in milliseconds from navigation. */
  start: number;
  timing: Partial<Record<Phase, number>>;
  /** Omit for requests shown only in the waterfall. */
  record?: 'navigation' | 'resource' | 'client';
  traceId?: string;
  spanId?: string;
}

type BackendSpan = Span & { label?: string; showInTable?: boolean };

export interface TelemetryJourney {
  pageId?: string;
  sessionId?: string;
  lcpMs?: number;
  requests: readonly TelemetryRequest[];
  /** Backend spans with start times already aligned to the navigation clock. */
  spans: readonly BackendSpan[];
}

export const phaseLabels = {
  setup: 'Setup / other', connect: 'Connect', wait: 'Wait for response',
  download: 'Download', server: 'Server span', child: 'Child span',
};

export interface TimingRow {
  label: string;
  start: number;
  duration?: number;
  depth: number;
  segments: { phase: keyof typeof phaseLabels; ms: number }[];
  traceId?: string;
  spanId?: string;
  client?: TelemetryRequest;
}

interface StorageRow {
  start: number;
  type: string;
  operation: string;
  duration?: number;
  milestone?: boolean;
  traceId?: string;
  spanId?: string;
  client?: TelemetryRequest;
}

export const measured = (ms?: number): ms is number => ms !== undefined && Number.isFinite(ms) && ms >= 0;

function backendRows(spans: readonly BackendSpan[], origin = 0): (TimingRow & { span: BackendSpan })[] {
  return traceWaterfallLayout(spans).rows.map(({ span, depth }) => {
    const { start, duration, name, traceId, id, label }: BackendSpan = span;
    return { span, start: start - origin, duration, depth, label: label ?? name,
      traceId, spanId: id, segments: [{ phase: depth ? 'child' : 'server', ms: duration }] };
  });
}

/** Server offsets need no clock alignment to a browser capture. */
export function serverTimeline(spans: readonly BackendSpan[]) {
  const origin = spans.reduce((first, span) => Number.isFinite(span.start) ? Math.min(first, span.start) : first, Infinity);
  const rows = backendRows(spans, origin);
  return { rows, domain: timelineDomain(rows) };
}

export function correlationLayout(journey: TelemetryJourney, client?: TelemetryRequest) {
  const records: StorageRow[] = [];
  const browser: TimingRow[] = journey.requests.map(request => {
    const { start, name, timing, record, traceId, spanId } = request;
    const segments = phases.flatMap(phase => timing[phase] === undefined ? [] : [{ phase, ms: timing[phase] }]);
    const duration = segments.length && segments.every(segment => measured(segment.ms))
      ? segments.reduce((total, segment) => total + segment.ms, 0) : undefined;
    const row = { start, duration, segments, depth: 0, label: name, traceId, spanId,
      client: record === 'client' ? request : undefined };
    if (record === 'navigation') records.push({ start, type: 'event', operation: 'Navigation' });
    if (record === 'resource') records.push({ start, type: 'event', operation: `Resource timing · ${name}`, duration });
    if (record === 'client') records.push({ ...row, type: 'client span', operation: name });
    return row;
  });

  const lcp = measured(journey.lcpMs) ? journey.lcpMs : undefined;
  if (lcp !== undefined) records.push({ start: lcp, type: 'event', operation: 'LCP', duration: lcp, milestone: true });

  // Match complete IDs before abbreviating them for display. A missing ID never joins two observations.
  const spans = client?.traceId?.trim()
    ? journey.spans.filter(span => span.traceId === client.traceId && span.id !== client.spanId) : [];
  const backend = backendRows(spans);
  for (const { span } of backend) {
    const { start, duration, kind, name, traceId, id, showInTable } = span;
    if (showInTable !== false) records.push({ start, duration, type: kind ? `${kind} span` : 'span',
      operation: name, traceId, spanId: id });
  }
  records.sort((a, b) => (measured(a.start) ? a.start : Infinity) - (measured(b.start) ? b.start : Infinity));
  return { browser, backend, records, lcp, domain: timelineDomain([...browser, ...backend], lcp) };
}

function timelineDomain(rows: TimingRow[], lcp?: number) {
  // Both plots use the same five intervals, rounded up to a readable 1, 2 or 5 × 10ⁿ step.
  const end = rows.reduce((latest, row) =>
    measured(row.start) ? Math.max(latest, row.start + (measured(row.duration) ? row.duration : 0)) : latest,
    Math.max(1, lcp ?? 0));
  const unit = 10 ** Math.floor(Math.log10(end / 5));
  const step = [1, 2, 5, 10].find(n => n * unit * 5 >= end)! * unit;
  return step * 5;
}
