import { parseDateTime } from "./date-time.js";

export const RUM_CHART_AGGREGATIONS = [
  { value: 'p0', label: 'Min' }, { value: 'p50', label: 'P50' },
  { value: 'p75', label: 'P75' }, { value: 'p90', label: 'P90' },
  { value: 'p95', label: 'P95' }, { value: 'p99', label: 'P99' }, { value: 'p100', label: 'Max' },
] as const;
export type RumChartAggregation = typeof RUM_CHART_AGGREGATIONS[number]['value'];

export interface VitalPoint {
  timestamp: string;
  name: string;
  value?: number | null;
  p75?: number | null;
  samples?: number;
  aggregation?: RumChartAggregation;
}
export type VitalChartDatum = [number, number | null];
export interface VitalChartSeries {
  id: string;
  name: string;
  metric: string;
  aggregation: RumChartAggregation;
  /** Timing band thicknesses; absolute measurements for score lines. */
  data: VitalChartDatum[];
  /** Absolute percentile boundaries remain inspectable even for an incomplete bar. */
  values: VitalChartDatum[];
  lowerValues: VitalChartDatum[];
}
export interface VitalsChartModel {
  timestamps: number[];
  series: VitalChartSeries[];
  validSampleCount: number;
  returnedSampleCount: number;
  timeDomain: { first: number; last: number };
}

// Default percentile colors for consumers that do not supply a metric.
export const RUM_VITAL_BAND_COLORS: Record<RumChartAggregation, string> = {
  p0: "#c4d8ed",
  p50: "#80b8dc",
  p75: "#4094c6",
  p90: "#246b9e",
  p95: "#6654a4",
  p99: "#984887",
  p100: "#b43e57",
};
const METRIC_HUES: Record<string, number> = {
  lcp: 210, inp: 270, cls: 165, fcp: 30, ttfb: 330, fid: 75, load: 190, dom_content_loaded: 0,
};
const BAND_LIGHTNESS: Record<RumChartAggregation, number> = {
  p0: 82, p50: 72, p75: 62, p90: 50, p95: 42, p99: 34, p100: 26,
};
function metricHue(metric: string): number {
  const name = metric.trim().toLowerCase().replace(/^web\.vital\./, '');
  if (Object.hasOwn(METRIC_HUES, name)) return METRIC_HUES[name];
  // Additional captured metrics keep the same palette when selections change.
  return [...name].reduce((hue, character) => (hue * 31 + character.charCodeAt(0)) % 360, 0);
}
export const vitalMetricColor = (metric: string): string => `hsl(${metricHue(metric)} 68% 50%)`;
export const vitalBandColor = (aggregation: RumChartAggregation, metric?: string): string =>
  metric ? `hsl(${metricHue(metric)} 68% ${BAND_LIGHTNESS[aggregation]}%)` : RUM_VITAL_BAND_COLORS[aggregation];
const aggregationLabel = (aggregation: RumChartAggregation): string => RUM_CHART_AGGREGATIONS.find((option) => option.value === aggregation)?.label ?? aggregation;
const MAX_GRID_BUCKETS = 10_000;

function measuredValue(point: VitalPoint, aggregation: RumChartAggregation): number | null {
  const value = point.value === undefined && aggregation === "p75" ? point.p75 : point.value;
  return typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : null;
}

/** Align captured quantiles before deriving bands; missing quantiles never become zero. */
export function prepareVitalsChart({ points, metrics, aggregations, stepSeconds = 300, domainStart = null, domainEnd = null }: {
  points: VitalPoint[];
  metrics: string[];
  aggregations: RumChartAggregation[];
  stepSeconds?: number;
  domainStart?: string | null;
  domainEnd?: string | null;
}): VitalsChartModel {
  const selectedMetrics = [...new Set(metrics.map((metric) => metric.trim().toLowerCase()).filter(Boolean))];
  const selectedAggregations = RUM_CHART_AGGREGATIONS.filter((option) => aggregations.includes(option.value)).map((option) => option.value);
  const measurements = new Map<string, Map<number, number | null>>();
  const observed = new Set<number>();
  let returnedSampleCount = 0;
  for (const point of points) {
    const metric = point.name.toLowerCase();
    const aggregation = point.aggregation ?? "p90";
    if (!selectedMetrics.includes(metric) || !selectedAggregations.includes(aggregation)) continue;
    returnedSampleCount++;
    const time = parseDateTime(point.timestamp)?.getTime();
    if (time == null) continue;
    observed.add(time);
    const key = `${metric}:${aggregation}`;
    let values = measurements.get(key);
    if (!values) { values = new Map(); measurements.set(key, values); }
    values.set(time, measuredValue(point, aggregation));
  }
  const actualTimes = [...observed].sort((left, right) => left - right);
  const requestedFirst = domainStart ? parseDateTime(domainStart)?.getTime() : undefined;
  const requestedLast = domainEnd ? parseDateTime(domainEnd)?.getTime() : undefined;
  const first = Math.min(requestedFirst ?? actualTimes[0] ?? 0, actualTimes[0] ?? requestedFirst ?? 0);
  const last = Math.max(requestedLast ?? actualTimes.at(-1) ?? first, actualTimes.at(-1) ?? requestedLast ?? first);
  const step = Number.isFinite(stepSeconds) && stepSeconds > 0 ? stepSeconds * 1000 : 300_000;
  const timestamps = new Set(actualTimes);
  if (actualTimes.length) {
    const anchor = actualTimes[0]!;
    const gridFirst = anchor - Math.ceil((anchor - first) / step) * step;
    const slots = Math.floor((last - gridFirst) / step) + 1;
    if (slots > 0 && slots <= MAX_GRID_BUCKETS) {
      for (let index = 0; index < slots; index++) {
        const time = Math.round(gridFirst + index * step);
        // Fractional bucket widths can differ from captured timestamps by a millisecond.
        // Only insert missing buckets, not extra nulls beside existing measurements.
        if (!observed.has(time) && !observed.has(time - 1) && !observed.has(time + 1)) timestamps.add(time);
      }
    } else {
      // Preserve actual elapsed time and a line-breaking null inside long gaps,
      // without constructing an unbounded synthetic bucket population.
      const bounds = [...new Set([first, ...actualTimes, last])].sort((left, right) => left - right);
      for (let index = 0; index < bounds.length; index++) {
        timestamps.add(bounds[index]!);
        if (index > 0 && bounds[index]! - bounds[index - 1]! > step * 1.5)
          timestamps.add(bounds[index - 1]! + step);
      }
    }
  }
  const alignedTimes = [...timestamps].sort((left, right) => left - right);
  const series: VitalChartSeries[] = [];
  let validSampleCount = 0;
  for (const metric of selectedMetrics) {
    const raw = selectedAggregations.map((aggregation) => alignedTimes.map((time) => measurements.get(`${metric}:${aggregation}`)?.get(time) ?? null));
    const complete = alignedTimes.map((_, index) => raw.every((values, position) => {
      const value = values[index];
      return value != null && (position === 0 || value >= raw[position - 1]![index]!);
    }));
    selectedAggregations.forEach((aggregation, position) => {
      const values = alignedTimes.map((time, index): VitalChartDatum => [time, raw[position]![index]!]);
      const lowerValues = alignedTimes.map((time, index): VitalChartDatum => [time, position === 0 ? 0 : raw[position - 1]![index]!]);
      const data = alignedTimes.map((time, index): VitalChartDatum => {
        const value = values[index]![1];
        const result = metric === "cls" ? value : complete[index] ? value! - lowerValues[index]![1]! : null;
        if (result !== null) validSampleCount++;
        return [time, result];
      });
      series.push({ id: `${metric}:${aggregation}`, name: `${metric.toUpperCase()} ${aggregationLabel(aggregation)}`, metric, aggregation, data, values, lowerValues });
    });
  }
  return { timestamps: alignedTimes, series, validSampleCount, returnedSampleCount, timeDomain: { first, last } };
}

