/** Descriptive saved-capture statistics; these are observations, not experiments. */
export const CAPTURE_STATISTICS_LIMIT = 20;
export const captureStatisticMetrics = [
  { key: 'lcp', label: 'LCP', unit: 'ms' },
  { key: 'fcp', label: 'FCP', unit: 'ms' },
  { key: 'ttfb', label: 'TTFB', unit: 'ms' },
  { key: 'load', label: 'Load', unit: 'ms' },
  { key: 'cls', label: 'CLS', unit: 'score' },
  { key: 'requestCount', label: 'Requests', unit: 'count' },
  { key: 'transferBytes', label: 'Transfer size', unit: 'bytes' },
] as const;
export type CaptureStatisticMetric = (typeof captureStatisticMetrics)[number]['key'];
export interface CaptureObservation {
  id: string;
  capturedAt: string | null;
  href?: string;
  state: 'completed' | 'failed' | 'cancelled' | 'unavailable';
  reason?: string;
  provenance: string | null;
  scope: string | null;
  step: string;
  conditions: {
    target: string;
    browser: string;
    browserVersion: string;
    engine: string;
    location: string;
    viewport: string;
    cpuSlowdown: number;
    shaping: string;
    cache: string;
  } | null;
  metrics: Partial<Record<CaptureStatisticMetric, number | null>>;
  definitions: Partial<Record<CaptureStatisticMetric, string>>;
}
/** Linear interpolation at (n-1)*p, including the endpoints (Hyndman–Fan type 7). */
export function captureQuantile(sorted: readonly number[], p: number): number | null {
  if (!sorted.length || p < 0 || p > 1 || !Number.isFinite(p)) return null;
  const index = (sorted.length - 1) * p,
    lower = Math.floor(index),
    weight = index - lower;
  return sorted[lower]! * (1 - weight) + sorted[Math.ceil(index)]! * weight;
}
function identity(row: CaptureObservation): string | null {
  const c = row.conditions;
  if (!Number.isFinite(Date.parse(row.capturedAt ?? ''))) return null;
  if (
    !c ||
    ![
      c.target,
      c.browser,
      c.browserVersion,
      c.engine,
      c.location,
      c.viewport,
      c.shaping,
      c.cache,
      row.step,
      row.provenance,
      row.scope,
    ].every(v => typeof v === 'string' && v.length > 0 && v.length <= 8192 && !['unknown','unavailable','not supplied'].includes(v.trim().toLowerCase())) ||
    !Number.isFinite(c.cpuSlowdown) ||
    c.cpuSlowdown < 1 ||
    c.cpuSlowdown > 100 ||
    !['cold', 'warm'].includes(c.cache) ||
    !['chromium', 'firefox', 'webkit'].includes(c.engine)
  )
    return null;
  return JSON.stringify([
    row.provenance,
    row.scope,
    row.step,
    ...[
      c.target,
      c.browser,
      c.browserVersion,
      c.engine,
      c.location,
      c.viewport,
      c.cpuSlowdown,
      c.shaping,
      c.cache,
    ],
  ]);
}
/** The first explicitly selected eligible capture anchors the conditions; no implicit cohort discovery. */
export function captureStatistics(
  input: readonly CaptureObservation[],
  primary: CaptureStatisticMetric = 'lcp',
) {
  if (
    input.length > CAPTURE_STATISTICS_LIMIT ||
    new Set(input.map(row => row.id)).size !== input.length
  )
    throw new Error('Select at most 20 different captures.');
  const anchor = input.find(
    row =>
      row.state === 'completed' &&
      row.provenance === 'native' &&
      row.scope === 'navigation' &&
      identity(row),
  );
  const anchorKey = anchor ? identity(anchor) : null;
  const observations = input.map(row => ({
    ...row,
    exclusion:
      row.state !== 'completed'
        ? (row.reason ?? `Capture ${row.state}`)
        : row.provenance !== 'native'
          ? 'Imported or illustrative population is not qualified for this native cohort'
          : row.scope !== 'navigation'
            ? 'Navigation scope required'
            : !identity(row)
              ? 'Recorded conditions unavailable'
              : identity(row) !== anchorKey
                ? `Different recorded test conditions: ${
                    Object.keys(row.conditions!)
                      .filter(
                        key =>
                          row.conditions![
                            key as keyof NonNullable<CaptureObservation['conditions']>
                          ] !==
                          anchor!.conditions![
                            key as keyof NonNullable<CaptureObservation['conditions']>
                          ],
                      )
                      .join(', ') || 'step or scope'
                  }`
                : null,
  }));
  const metrics = captureStatisticMetrics.map(metric => {
    const definition = anchor?.definitions[metric.key];
    const included = observations.filter(
      row =>
        !row.exclusion &&
        definition &&
        row.definitions[metric.key] === definition &&
        typeof row.metrics[metric.key] === 'number' &&
        Number.isFinite(row.metrics[metric.key]) &&
        row.metrics[metric.key]! >= 0,
    );
    const sorted = included.map(row => row.metrics[metric.key]!).sort((a, b) => a - b);
    const exclusions = observations
      .filter(row => !included.includes(row))
      .map(row => ({
        id: row.id,
        reason:
          row.exclusion ??
          (!definition || row.definitions[metric.key] !== definition
            ? 'Different or unknown metric definition'
            : 'Measurement unavailable'),
      }));
    return {
      ...metric,
      definition: definition ?? null,
      count: sorted.length,
      min: sorted[0] ?? null,
      q1: captureQuantile(sorted, 0.25),
      median: captureQuantile(sorted, 0.5),
      q3: captureQuantile(sorted, 0.75),
      max: sorted.at(-1) ?? null,
      values: included.map(row => ({ id: row.id, value: row.metrics[metric.key]! })),
      exclusions,
    };
  });
  const main = metrics.find(row => row.key === primary)!;
  const eligible = observations.filter(row => main.values.some(value => value.id === row.id));
  const representative =
    main.median === null
      ? null
      : (eligible.sort(
          (a, b) =>
            Math.abs(a.metrics[primary]! - main.median!) -
              Math.abs(b.metrics[primary]! - main.median!) ||
            Date.parse(a.capturedAt!) - Date.parse(b.capturedAt!) ||
            (a.id < b.id ? -1 : a.id > b.id ? 1 : 0),
        )[0] ?? null);
  return {
    schemaVersion: 1 as const,
    method: 'linear-n-minus-one-v1',
    primary,
    anchor: anchor?.id ?? null,
    requested: input.length,
    observations,
    metrics,
    representative: representative?.id ?? null,
  };
}
