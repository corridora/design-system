import type { Har, HarEntry } from '@corridora/waterfall';
import { traceSpanKey } from './trace-waterfall.js';
import type { Span } from './types.js';

export interface HarServerOptions {
  /** Authorized spans for this capture. */
  serverSpans?: readonly Span[];
  /** Overrides traceparent lookup. Return null or undefined to leave a request unlinked. */
  requestContext?: (entry: HarEntry, index: number) => { traceId: string; spanId: string } | null | undefined;
}

function traceparent(entry: HarEntry) {
  const headers = entry.request.headers;
  if (!Array.isArray(headers)) return;
  const matches = headers.filter(header => header.name?.toLowerCase() === 'traceparent');
  if (matches.length !== 1 || typeof matches[0].value !== 'string') return;
  const match = /^00-([0-9a-f]{32})-([0-9a-f]{16})-[0-9a-f]{2}$/.exec(matches[0].value.trim());
  if (!match || /^0+$/.test(match[1]) || /^0+$/.test(match[2])) return;
  return { traceId: match[1], spanId: match[2] };
}

/** Resolve only server subtrees with a unique recorded browser parent in this capture. */
export function harServerTraces(
  har: Har | null, spans: readonly Span[] | undefined,
  requestContext: HarServerOptions['requestContext'] = traceparent,
): Map<number, Span[]> {
  const result = new Map<number, Span[]>();
  if (!har || !spans?.length) return result;

  const requests = new Map<string, number | null>();
  har.log.entries.forEach((entry, index) => {
    const context = requestContext(entry, index);
    if (!context?.traceId?.trim() || !context.spanId?.trim()) return;
    const key = traceSpanKey({ traceId: context.traceId, id: context.spanId });
    requests.set(key, requests.has(key) ? null : index);
  });

  // Conflicting parents would let the same subtree appear under unrelated requests.
  const records = new Map<string, Span | null>();
  for (const span of spans) {
    if (!span.traceId?.trim() || !span.id?.trim()) continue;
    const key = traceSpanKey(span);
    const prior = records.get(key);
    if (prior === undefined) records.set(key, span);
    else if (prior && (prior.parentId !== span.parentId || prior.kind !== span.kind)) records.set(key, null);
  }
  const children = new Map<string, Span[]>();
  for (const span of records.values()) {
    if (!span?.parentId) continue;
    const parent = traceSpanKey({ traceId: span.traceId, id: span.parentId });
    const siblings = children.get(parent) ?? [];
    siblings.push(span);
    children.set(parent, siblings);
  }

  // Stop at browser boundaries even if a malformed cycle leads back to a client.
  const visited = new Set(requests.keys());
  for (const [client, index] of requests) {
    if (index === null) continue;
    const queue = (children.get(client) ?? []).filter(span => /^(?:SPAN_KIND_)?SERVER$/i.test(span.kind ?? ''));
    const subtree: Span[] = [];
    for (const span of queue) {
      const key = traceSpanKey(span);
      if (visited.has(key)) continue;
      visited.add(key);
      subtree.push(span);
      for (const child of children.get(key) ?? []) queue.push(child);
    }
    if (subtree.length) result.set(index, subtree);
  }
  return result;
}
