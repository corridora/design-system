import type { Har } from '@corridora/waterfall';

export interface HarMediaFrame { src: string; ms: number; completeness?: number; }

/** Match the published waterfall's first-entry origin, retaining known step offsets. */
export function harMediaAxis(har: Har | null | undefined): { durationMs: number; offsetMs: number | null } {
  const entries = har?.log.entries ?? [];
  const first = entries[0];
  if (!first) return { durationMs: 0, offsetMs: null };
  const origin = Date.parse(first.startedDateTime);
  if (!Number.isFinite(origin)) return { durationMs: 0, offsetMs: null };
  const durationMs = entries.reduce((end, entry) => {
    const value = Date.parse(entry.startedDateTime) - origin + entry.time;
    return Number.isFinite(value) ? Math.max(end, value) : end;
  }, 0);
  const metadata = first as unknown as Record<string, unknown>;
  const stepOffset = metadata._stepStartOffsetMs;
  if (typeof stepOffset === 'number' && Number.isFinite(stepOffset)) return { durationMs, offsetMs: stepOffset };
  const page = har?.log.pages?.find(page => page.id === metadata.pageref);
  const pageStart = Date.parse(page?.startedDateTime ?? '');
  return { durationMs, offsetMs: Number.isFinite(pageStart) ? origin - pageStart : null };
}

/** Select a recorded frame without showing an image from the future. */
export function frameAtTime(frames: readonly HarMediaFrame[], ms: number): number {
  let low = 0;
  let high = frames.length;
  while (low < high) {
    const middle = (low + high) >>> 1;
    if (frames[middle].ms <= ms) low = middle + 1;
    else high = middle;
  }
  return low - 1;
}

export interface HarMediaMilestone { label: string; ms: number; }
export interface HarMediaNavigationMetrics {
  navigationTiming?: { startTime?: number; domContentLoadedEventEnd?: number; loadEventEnd?: number };
  paintTiming?: { name: string; startTime: number }[];
  largestContentfulPaint?: { startTime: number }[];
}

/** Recorded navigation entries only; interval captures and unknown media origins have no jumps. */
export function navigationMediaMilestones(metrics: HarMediaNavigationMetrics | null | undefined, aligned: boolean, scope: 'navigation' | 'interval' = 'navigation'): HarMediaMilestone[] {
  if (!aligned || scope !== 'navigation' || !metrics) return [];
  const values: HarMediaMilestone[] = [];
  const add = (label: string, ms: unknown, allowZero = false) => {
    if (typeof ms === 'number' && Number.isFinite(ms) && (allowZero ? ms >= 0 : ms > 0)) values.push({ label, ms });
  };
  add('Navigation start', metrics.navigationTiming?.startTime, true);
  add('DOMContentLoaded', metrics.navigationTiming?.domContentLoadedEventEnd);
  add('Load', metrics.navigationTiming?.loadEventEnd);
  const paints = Array.isArray(metrics.paintTiming) && metrics.paintTiming.length <= 10000 ? metrics.paintTiming : [];
  add('FCP', paints.find(value => value?.name === 'first-contentful-paint')?.startTime, true);
  const candidates = Array.isArray(metrics.largestContentfulPaint) && metrics.largestContentfulPaint.length <= 10000 ? metrics.largestContentfulPaint : [];
  let lastLcp = -1;
  for (const value of candidates) if (value && typeof value.startTime === 'number' && Number.isFinite(value.startTime) && value.startTime >= 0) lastLcp = Math.max(lastLcp, value.startTime);
  if (lastLcp >= 0) add('LCP', lastLcp, true);
  return values.sort((a, b) => a.ms - b.ms);
}
