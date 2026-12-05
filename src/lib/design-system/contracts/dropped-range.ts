export const DROPPED_RETENTION_MS = 60 * 60 * 1000;

/** Intersect quarantine queries with the retained hour, including expired links. */
export function clampDroppedRange(
  from: Date,
  to: Date,
  now = new Date(),
): { from: Date; to: Date; clamped: boolean } {
  const earliest = now.getTime() - DROPPED_RETENTION_MS;
  const end = Math.max(earliest, Math.min(now.getTime(), to.getTime()));
  const start = Math.min(end, Math.max(earliest, Math.min(now.getTime(), from.getTime())));
  return {
    from: new Date(start),
    to: new Date(end),
    clamped: start !== from.getTime() || end !== to.getTime(),
  };
}
