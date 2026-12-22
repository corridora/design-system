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
