type VitalsDistribution = {
  distribution: Array<{ name: string; p75?: number | null; p90?: number | null; ratings?: Record<'p75' | 'p90', RatingCounts> }>;
  metrics?: Array<{ name: string; p75: number | null; p90: number | null }>;
};

export type RatingCounts = { good: number; needs_improvement: number; poor: number };
export type PercentileDistribution = {
  percentile: `p${number}`;
  value: number | null | undefined;
  ratings?: RatingCounts | null;
};

export const vitalLabels: Record<string, string> = {
  lcp: 'LCP', cls: 'CLS', inp: 'INP', ttfb: 'TTFB', fcp: 'FCP', load: 'Load', dom_content_loaded: 'DOM content loaded',
};
export const vitalThresholds: Record<string, { good: number; poor: number }> = {
  lcp: { good: 2500, poor: 4000 }, inp: { good: 200, poor: 500 }, cls: { good: .1, poor: .25 },
  ttfb: { good: 800, poor: 1800 }, fcp: { good: 1800, poor: 3000 },
};

export const validPercentileValue = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value) && value >= 0;

export function ratingTotal(ratings: RatingCounts | null | undefined): number | null {
  if (!ratings || ![ratings.good, ratings.needs_improvement, ratings.poor].every(validPercentileValue)) return null;
  const total = ratings.good + ratings.needs_improvement + ratings.poor;
  return Number.isFinite(total) ? total : null;
}

export function percentileDifference(first: unknown, second: unknown) {
  if (!validPercentileValue(first) || !validPercentileValue(second)) return null;
  const absolute = second - first;
  const percent = first > 0 ? absolute / first * 100 : absolute === 0 ? 0 : null;
  return { absolute, percent: percent !== null && Number.isFinite(percent) ? percent : null };
}

/** Preserve exact summary values and each percentile's own route population. */
export function vitalPercentiles(response: VitalsDistribution | null | undefined, name: string): PercentileDistribution[] {
  const normalize = (value: string) => value.toLowerCase().replace(/^web\.vital\./, '');
  const row = response?.distribution.find(row => normalize(row.name) === normalize(name));
  const summary = response?.metrics?.find(row => normalize(row.name) === normalize(name)) ?? row;
  return (['p75', 'p90'] as const).map(percentile => ({
    percentile, value: validPercentileValue(summary?.[percentile]) ? summary![percentile] : null,
    // Legacy measurement ratings must never stand in for per-percentile route ratings.
    ratings: row?.ratings?.[percentile],
  }));
}

export function formatVitalPercentile(name: string, value: number): string {
  if (name.toLowerCase() === 'cls') return value.toFixed(3);
  if (value >= 1000) return `${(value / 1000).toFixed(2)}s`;
  return `${new Intl.NumberFormat('en', { maximumFractionDigits: 2 }).format(value)}ms`;
}
