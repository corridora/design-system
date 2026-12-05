export interface MixedChartPoint {
  timestamp: number;
  /** Bar height or line value. Null leaves a gap. */
  value: number | null;
  /** Explicit bar baseline, e.g. the previous percentile boundary. */
  lower?: number | null;
  /** Value shown during inspection, e.g. the absolute percentile. */
  measurement?: number | null;
}
export interface MixedChartSeries {
  id: string;
  label: string;
  type: 'bar' | 'line';
  axis?: 'left' | 'right';
  /** Bars with the same stack share one group at each timestamp. */
  stack?: string;
  /** Connect recorded line values across missing samples. Defaults to false. */
  connectNulls?: boolean;
  /** Show markers on recorded line values. Defaults to true. */
  showPoints?: boolean;
  color: string;
  points: MixedChartPoint[];
}

export function chartAxisMaximum(series: MixedChartSeries[], axis: 'left' | 'right', from: number, to: number): number {
  let maximum = 0;
  for (const entry of series) {
    if ((entry.axis ?? 'left') !== axis) continue;
    for (const point of entry.points) {
      if (point.timestamp < from || point.timestamp > to || point.value == null || !Number.isFinite(point.value)) continue;
      const value = entry.type === 'bar' ? point.value + (point.lower ?? 0) : point.value;
      if (Number.isFinite(value)) maximum = Math.max(maximum, value);
    }
  }
  if (!maximum) return 1;
  const power = 10 ** Math.floor(Math.log10(maximum));
  return Math.ceil(maximum / power / .25) * power * .25;
}

/** Separate segments for missing or invalid values; never bridge a null sample. */
export function lineSegments(points: MixedChartPoint[]): MixedChartPoint[][] {
  const segments: MixedChartPoint[][] = [];
  let segment: MixedChartPoint[] = [];
  for (const point of points) {
    if (point.value == null || !Number.isFinite(point.value)) { if (segment.length) segments.push(segment); segment = []; }
    else segment.push(point);
  }
  if (segment.length) segments.push(segment);
  return segments;
}
