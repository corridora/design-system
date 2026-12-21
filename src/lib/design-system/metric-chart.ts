import { groupFilterConditions, type FilterCondition } from './filter-state';

export type MetricChartAggregation = 'avg' | 'sum' | 'min' | 'max' | 'last' | 'count' | 'p50' | 'p75' | 'p90' | 'p95' | 'p99';
export type MetricChartReduction = 'avg' | 'sum' | 'min' | 'max' | 'last';
export type MetricChartAxis = 'left' | 'right';
export type MetricChartTimeRange = '1m' | '5m' | '15m' | '30m' | '1h' | '3h' | '6h' | '12h' | '24h' | '7d' | '30d';
export const METRIC_CHART_TIME_RANGES: {value:MetricChartTimeRange;label:string;milliseconds:number}[] = [
  {value:'1m',label:'Last 1 minute',milliseconds:60_000},
  {value:'5m',label:'Last 5 minutes',milliseconds:300_000},
  {value:'15m',label:'Last 15 minutes',milliseconds:900_000},
  {value:'30m',label:'Last 30 minutes',milliseconds:1_800_000},
  {value:'1h',label:'Last 1 hour',milliseconds:3_600_000},
  {value:'3h',label:'Last 3 hours',milliseconds:10_800_000},
  {value:'6h',label:'Last 6 hours',milliseconds:21_600_000},
  {value:'12h',label:'Last 12 hours',milliseconds:43_200_000},
  {value:'24h',label:'Last 24 hours',milliseconds:86_400_000},
  {value:'7d',label:'Last 7 days',milliseconds:604_800_000},
  {value:'30d',label:'Last 30 days',milliseconds:2_592_000_000},
];
export interface MetricChartDefinition {
  name: string;
  label?: string;
  description?: string;
  unit: string;
  /** False means the source did not record a unit; an empty unit is not known to be unitless. */
  unitKnown?: boolean;
  type: 'gauge' | 'sum' | 'counter' | 'histogram';
}
/** Individual measurements, never precomputed percentiles or bucket averages. */
export interface MetricChartObservation {
  metric: string;
  timestamp: number;
  value: number;
  attributes: Record<string, string>;
}
export interface MetricChartDataset {
  metrics: MetricChartDefinition[];
  observations: MetricChartObservation[];
  from: number;
  to: number;
  dimensions: { key: string; label: string }[];
  source?: string;
  partial?: boolean;
  warnings?: string[];
}
export interface MetricChartAxisSettings {
  scale: 'linear' | 'log';
  min?: number;
  max?: number;
}
export interface MetricChartTrim {
  metric: string;
  min?: number;
  max?: number;
  stage: 'before' | 'after';
}
export interface MetricChartFormulaInput {
  metric: string;
  /** Case-sensitive identifier used in the expression, independent of the metric name. */
  alias: string;
}
export interface MetricChartConfig {
  version: 1;
  /** Rolling window ending at dataset.to. Omitted in legacy fixed-range views. */
  timeRange?: MetricChartTimeRange;
  metrics: string[];
  conditions: FilterCondition[];
  aggregation: MetricChartAggregation;
  /** Zero chooses a bucket interval with at most 180 plotted timestamps. */
  intervalSeconds: number;
  groupBy: string[];
  sort: MetricChartReduction | 'name';
  direction: 'asc' | 'desc';
  /** Ranking and limiting happen independently for each metric and formula. */
  limit: number;
  trims: MetricChartTrim[];
  transform: 'value' | 'delta' | 'rate';
  missing: 'gap' | 'zero' | 'previous';
  chartType: 'line' | 'area' | 'bar' | 'stacked' | 'stat' | 'table';
  xAxis: 'time' | 'series';
  summary: MetricChartReduction;
  axes: Record<MetricChartAxis, MetricChartAxisSettings>;
  metricAxes: Record<string, MetricChartAxis>;
  hiddenSeries: string[];
  precision: number;
  formula: { enabled: boolean; expression: string; label: string; unit: string; axis: MetricChartAxis;
    /** Omitted in older views, which use the chart metrics as A, B, … */
    inputs?: MetricChartFormulaInput[] };
}
export interface MetricChartPoint { timestamp: number; value: number | null; samples: number }
export interface MetricChartSeries {
  id: string;
  metric: string;
  metricLabel?: string;
  label: string;
  unit: string;
  unitKnown?: boolean;
  axis: MetricChartAxis;
  color: string;
  attributes: Record<string, string | null>;
  points: MetricChartPoint[];
}
export interface MetricChartModel {
  series: MetricChartSeries[];
  intervalSeconds: number;
  from: number;
  to: number;
  matchingObservations: number;
  trimmedObservations: number;
  trimmedBuckets: number;
  totalSeries: number;
  limitedSeries: number;
  warnings: string[];
}

export const METRIC_CHART_AGGREGATIONS: { value: MetricChartAggregation; label: string }[] = [
  { value: 'avg', label: 'Average' }, { value: 'sum', label: 'Sum' },
  { value: 'min', label: 'Minimum' }, { value: 'max', label: 'Maximum' },
  { value: 'last', label: 'Last value' }, { value: 'count', label: 'Sample count' },
  ...(['p50', 'p75', 'p90', 'p95', 'p99'] as const).map(value => ({ value, label: value.toUpperCase() })),
];
export const METRIC_CHART_REDUCTIONS: { value: MetricChartReduction; label: string }[] = [
  { value: 'last', label: 'Last value' }, { value: 'avg', label: 'Average of buckets' },
  { value: 'max', label: 'Maximum' }, { value: 'min', label: 'Minimum' },
  { value: 'sum', label: 'Sum of buckets' },
];
export const metricChartColors = [
  'var(--theme-chart-accent)', 'var(--theme-chart-success)',
  'var(--theme-chart-info)', 'var(--theme-chart-danger)',
  'var(--warning)', 'var(--muted)',
];

export function createMetricChartConfig(dataset: MetricChartDataset, selected?: string): MetricChartConfig {
  const metric = selected ? dataset.metrics.find(metric => metric.name === selected) : dataset.metrics[0];
  const units = [...new Set(dataset.metrics.map(metric => metric.unit))];
  const timeRange = metricChartRelativeRange(dataset);
  return {
    ...(timeRange ? {timeRange} : {}),
    version: 1, metrics: metric ? [metric.name] : [], conditions: [],
    aggregation: metric?.type === 'histogram' ? 'p95' : 'avg', intervalSeconds: 0,
    groupBy: dataset.dimensions.some(dimension => dimension.key === 'service.name') ? ['service.name'] : [],
    sort: 'max', direction: 'desc', limit: 8, trims: [], transform: 'value', missing: 'gap',
    chartType: 'line', xAxis: 'time', summary: 'last', precision: 2, hiddenSeries: [],
    axes: { left: { scale: 'linear' }, right: { scale: 'linear' } },
    metricAxes: Object.fromEntries(dataset.metrics.map(metric => [metric.name, units.indexOf(metric.unit) === 1 ? 'right' : 'left'])),
    formula: { enabled: false, expression: 'A / B * 100', label: 'Ratio', unit: '%', axis: 'right' },
  };
}
export const copyMetricChartConfig = (config: MetricChartConfig): MetricChartConfig => JSON.parse(JSON.stringify(config));
export function metricChartRelativeRange(dataset: Pick<MetricChartDataset,'from'|'to'>): MetricChartTimeRange | undefined {
  return METRIC_CHART_TIME_RANGES.find(range => range.milliseconds === dataset.to-dataset.from)?.value;
}
/** Hosts supply the query end time; no wall clock or network access is needed to render. */
export function metricChartTimeBounds(dataset: Pick<MetricChartDataset,'from'|'to'>, config: Pick<MetricChartConfig,'timeRange'>): {from:number;to:number} {
  if (config.timeRange === undefined) return {from:dataset.from,to:dataset.to};
  const range = METRIC_CHART_TIME_RANGES.find(range => range.value === config.timeRange);
  if (!range) throw new Error('Choose a predefined relative time range.');
  return {from:dataset.to-range.milliseconds,to:dataset.to};
}
export function metricChartFormulaInputs(config: MetricChartConfig): MetricChartFormulaInput[] {
  return config.formula.inputs ?? config.metrics.map((metric,index) => ({metric,alias:String.fromCharCode(65+index)}));
}
/** All inputs the host needs to load, including metrics used only by the formula. */
export function metricChartDependencies(config: MetricChartConfig): string[] {
  return [...new Set([...config.metrics,...(config.formula.enabled ? metricChartFormulaInputs(config).map(input => input.metric) : [])])];
}
export function metricChartFormulaInputErrors(inputs: readonly MetricChartFormulaInput[]): string[] {
  const errors: string[] = [];
  if (inputs.length > 12) errors.push('Use up to 12 computed metric inputs.');
  if (inputs.some(input => !input.metric.trim() || input.metric !== input.metric.trim() || input.metric.length > 256 || /[\u0000-\u001f\u007f]/.test(input.metric))) errors.push('Enter an exact metric name of up to 256 characters for each input.');
  if (inputs.some(input => !/^[A-Za-z_][A-Za-z0-9_]{0,31}$/.test(input.alias))) errors.push('Aliases must start with a letter or underscore and contain up to 32 letters, digits, or underscores.');
  if (new Set(inputs.map(input => input.alias)).size !== inputs.length) errors.push('Give each computed input a unique alias.');
  return errors;
}
const finite = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value);
const object = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value);
const contains = <T extends string>(values: readonly T[], value: unknown): value is T => typeof value === 'string' && values.includes(value as T);

/** Restore only known, bounded configuration. Saved views contain no measurement data. */
export function parseMetricChartConfig(serialized: string, dataset: MetricChartDataset): MetricChartConfig {
  if (serialized.length > 32_768) throw new Error('This chart configuration is too large.');
  const raw: unknown = JSON.parse(serialized);
  if (!object(raw) || raw.version !== 1) throw new Error('This chart configuration is not supported.');
  const config = createMetricChartConfig(dataset);
  if (raw.timeRange === undefined) delete config.timeRange;
  else {
    const range = METRIC_CHART_TIME_RANGES.find(range => range.value === raw.timeRange);
    if (!range) throw new Error('Choose a predefined relative time range.');
    config.timeRange = range.value;
  }
  const metrics = new Set(dataset.metrics.map(metric => metric.name));
  const dimensions = new Set(dataset.dimensions.map(dimension => dimension.key));
  if (Array.isArray(raw.metrics)) config.metrics = [...new Set(raw.metrics.filter((name): name is string => typeof name === 'string' && metrics.has(name)))].slice(0, 12);
  if (Array.isArray(raw.conditions)) config.conditions = raw.conditions.filter((condition): condition is unknown & FilterCondition =>
    object(condition) && typeof condition.key === 'string' && dimensions.has(condition.key) && contains(['eq', 'neq'], condition.operator) &&
    typeof condition.value === 'string' && condition.value.length <= 1024).slice(0, 40).map(condition => ({ ...condition }));
  if (Array.isArray(raw.groupBy)) config.groupBy = [...new Set(raw.groupBy.filter((key): key is string => typeof key === 'string' && dimensions.has(key)))].slice(0, 3);
  if (Array.isArray(raw.hiddenSeries)) config.hiddenSeries = raw.hiddenSeries.filter((id): id is string => typeof id === 'string' && id.length <= 4096).slice(0, 600);
  if (METRIC_CHART_AGGREGATIONS.some(option => option.value === raw.aggregation)) config.aggregation = raw.aggregation as MetricChartAggregation;
  if (contains(['avg', 'sum', 'min', 'max', 'last', 'name'], raw.sort)) config.sort = raw.sort;
  if (contains(['avg', 'sum', 'min', 'max', 'last'], raw.summary)) config.summary = raw.summary;
  if (contains(['asc', 'desc'], raw.direction)) config.direction = raw.direction;
  if (contains(['value', 'delta', 'rate'], raw.transform)) config.transform = raw.transform;
  if (contains(['gap', 'zero', 'previous'], raw.missing)) config.missing = raw.missing;
  if (contains(['line', 'area', 'bar', 'stacked', 'stat', 'table'], raw.chartType)) config.chartType = raw.chartType;
  if (contains(['time', 'series'], raw.xAxis)) config.xAxis = raw.xAxis;
  if (finite(raw.intervalSeconds) && Number.isInteger(raw.intervalSeconds) && raw.intervalSeconds >= 0 && raw.intervalSeconds <= 604_800) config.intervalSeconds = raw.intervalSeconds;
  if (finite(raw.limit) && Number.isInteger(raw.limit) && raw.limit >= 1 && raw.limit <= 50) config.limit = raw.limit;
  if (finite(raw.precision) && Number.isInteger(raw.precision) && raw.precision >= 0 && raw.precision <= 6) config.precision = raw.precision;
  if (Array.isArray(raw.trims)) config.trims = raw.trims.filter((trim): trim is unknown & MetricChartTrim =>
    object(trim) && typeof trim.metric === 'string' && metrics.has(trim.metric) && contains(['before', 'after'], trim.stage) &&
    (trim.min === undefined || finite(trim.min)) && (trim.max === undefined || finite(trim.max)) &&
    (trim.min !== undefined || trim.max !== undefined)).slice(0, 24).map(trim => ({ ...trim }));
  const axes = raw.axes;
  if (object(axes)) for (const side of ['left', 'right'] as const) {
    const axis = axes[side];
    if (!object(axis)) continue;
    config.axes[side] = { scale: axis.scale === 'log' ? 'log' : 'linear',
      ...(finite(axis.min) ? { min: axis.min } : {}), ...(finite(axis.max) ? { max: axis.max } : {}) };
  }
  if (object(raw.metricAxes)) for (const [name, axis] of Object.entries(raw.metricAxes)) {
    if (metrics.has(name) && contains(['left', 'right'], axis)) config.metricAxes[name] = axis;
  }
  if (object(raw.formula)) {
    const formula = raw.formula;
    config.formula = { enabled: formula.enabled === true,
      expression: typeof formula.expression === 'string' ? formula.expression.slice(0, 256) : '',
      label: typeof formula.label === 'string' ? formula.label.slice(0, 100) : 'Formula',
      unit: typeof formula.unit === 'string' ? formula.unit.slice(0, 24) : '',
      axis: formula.axis === 'left' ? 'left' : 'right' };
    if (formula.inputs !== undefined) {
      if (!Array.isArray(formula.inputs) || formula.inputs.length > 12 || formula.inputs.some(input =>
        !object(input) || typeof input.metric !== 'string' || input.metric.length > 256 || typeof input.alias !== 'string' || input.alias.length > 32)) throw new Error('Invalid computed metric inputs.');
      const inputs = formula.inputs.map(input => ({metric:String(input.metric),alias:String(input.alias)}));
      const errors = metricChartFormulaInputErrors(inputs);
      if (formula.enabled === true && errors.length) throw new Error(errors.join(' '));
      // Exact names outside the loaded catalog are intentional dependencies, not missing chart selections.
      config.formula.inputs = inputs;
    }
  }
  return config;
}

type FormulaNode = number | string | { op: string; left: FormulaNode; right: FormulaNode };
/** Small arithmetic grammar. Never evaluates JavaScript or accepts function calls. */
function parseFormula(expression: string, references: number | readonly MetricChartFormulaInput[]): FormulaNode {
  const aliases = new Set(typeof references === 'number' ? Array.from({length:references},(_,index) => String.fromCharCode(65+index)) : references.map(input => input.alias));
  const tokens = expression.match(/[A-Za-z_][A-Za-z0-9_]*|(?:\d+(?:\.\d*)?|\.\d+)|[()+\-*/]|\S/g) ?? [];
  if (expression.length > 256 || tokens.length > 100) throw new Error('Keep formulas under 100 terms and 256 characters.');
  let index = 0;
  function primary(): FormulaNode {
    const token = tokens[index++];
    if (token === '+' || token === '-') return { op: token, left: 0, right: primary() };
    if (token === '(') {
      const value = expressionNode();
      if (tokens[index++] !== ')') throw new Error('Close each parenthesis in the formula.');
      return value;
    }
    if (token && /^[A-Za-z_][A-Za-z0-9_]*$/.test(token)) {
      if (!aliases.has(token)) throw new Error(`Select a metric for ${token}.`);
      return token;
    }
    if (token && /^(?:\d+(?:\.\d*)?|\.\d+)$/.test(token) && Number.isFinite(Number(token))) return Number(token);
    throw new Error('Use metric aliases, numbers, +, −, *, /, and parentheses.');
  }
  function product(): FormulaNode {
    let left = primary();
    while (tokens[index] === '*' || tokens[index] === '/') left = { op: tokens[index++], left, right: primary() };
    return left;
  }
  function expressionNode(): FormulaNode {
    let left = product();
    while (tokens[index] === '+' || tokens[index] === '-') left = { op: tokens[index++], left, right: product() };
    return left;
  }
  const result = expressionNode();
  if (index !== tokens.length) throw new Error('Separate formula terms with an arithmetic operator.');
  return result;
}
function evaluateFormula(node: FormulaNode, values: ReadonlyMap<string, number | null>): number | null {
  if (typeof node === 'number') return node;
  if (typeof node === 'string') return values.get(node) ?? null;
  const left = evaluateFormula(node.left, values), right = evaluateFormula(node.right, values);
  if (left === null || right === null || node.op === '/' && right === 0) return null;
  const value = node.op === '+' ? left + right : node.op === '-' ? left - right : node.op === '*' ? left * right : left / right;
  return Number.isFinite(value) ? value : null;
}
export function metricChartFormulaError(expression: string, references: number | readonly MetricChartFormulaInput[]): string {
  try { parseFormula(expression, references); return ''; } catch (error) { return error instanceof Error ? error.message : 'Invalid formula.'; }
}
export function metricChartUnit(metric: MetricChartDefinition, config: MetricChartConfig): string {
  if (config.aggregation === 'count') return 'samples';
  return config.transform === 'rate' ? `${metric.unit || 'count'}/s` : metric.unit;
}
export function metricChartConfigErrors(config: MetricChartConfig, dataset: MetricChartDataset): string[] {
  const errors: string[] = [];
  if (config.timeRange !== undefined && !METRIC_CHART_TIME_RANGES.some(range => range.value === config.timeRange)) errors.push('Choose a predefined relative time range.');
  const selected = dataset.metrics.filter(metric => config.metrics.includes(metric.name));
  const formulaInputs = metricChartFormulaInputs(config);
  if (!config.metrics.length && !(config.formula.enabled && formulaInputs.length)) errors.push('Select at least one metric or add a computed metric input.');
  if (config.metrics.length > 12 || selected.length !== config.metrics.length) errors.push('Choose up to 12 available metrics.');
  if (config.transform !== 'value' && metricChartDependencies(config).some(name => dataset.metrics.find(metric => metric.name === name)?.type !== 'counter')) errors.push('Rate and increase require cumulative counter metrics.');
  if (config.groupBy.some(key => !dataset.dimensions.some(dimension => dimension.key === key))) errors.push('Choose available grouping dimensions.');
  if (config.conditions.some(condition => !dataset.dimensions.some(dimension => dimension.key === condition.key))) errors.push('Choose available observation filter properties.');
  if (config.conditions.length > 40 || config.conditions.some(condition => String(condition.value).length > 1024)) errors.push('Use at most 40 filters with values up to 1,024 characters.');
  if (config.xAxis === 'series' && !['bar','stat','table'].includes(config.chartType)) errors.push('Choose bars to use series names on the X axis.');
  if (!Number.isInteger(config.limit) || config.limit < 1 || config.limit > 50) errors.push('Choose a series limit between 1 and 50.');
  if (!Number.isInteger(config.intervalSeconds) || config.intervalSeconds < 0) errors.push('Choose a valid bucket interval.');
  for (const trim of config.trims) if ((trim.min !== undefined && !finite(trim.min)) || (trim.max !== undefined && !finite(trim.max)) || trim.min !== undefined && trim.max !== undefined && trim.min > trim.max) errors.push('Trim minimum must not exceed maximum.');
  if (config.formula.enabled) {
    errors.push(...metricChartFormulaInputErrors(formulaInputs));
    const formulaError = metricChartFormulaError(config.formula.expression, formulaInputs);
    if (formulaError) errors.push(formulaError);
  }
  if (!['table', 'stat'].includes(config.chartType)) for (const side of ['left', 'right'] as const) {
    const axis = config.axes[side];
    const units = new Set(selected.filter(metric => (config.metricAxes[metric.name] ?? 'left') === side).map(metric => metricChartUnit(metric, config)));
    if (config.formula.enabled && config.formula.axis === side) units.add(config.formula.unit);
    if (units.size > 1) errors.push(`The ${side} axis contains different units. Assign compatible metrics to one axis, or use a table or values view.`);
    if (axis.min !== undefined && !finite(axis.min) || axis.max !== undefined && !finite(axis.max) || axis.min !== undefined && axis.max !== undefined && axis.min >= axis.max) errors.push(`The ${side} axis minimum must be below its maximum.`);
    if (axis.scale === 'log' && (axis.min !== undefined && axis.min <= 0 || axis.max !== undefined && axis.max <= 0)) errors.push(`The ${side} logarithmic axis requires positive bounds.`);
    if (axis.scale === 'log' && config.chartType === 'stacked') errors.push('Stacked bars require linear axes.');
  }
  return [...new Set(errors)];
}
export function reduceMetricChartValues(values: number[], aggregation: MetricChartAggregation): number | null {
  if (!values.length) return null;
  if (aggregation === 'last') return values[values.length - 1];
  if (aggregation === 'count') return values.length;
  if (aggregation === 'min') return values.reduce((min, value) => Math.min(min, value), Infinity);
  if (aggregation === 'max') return values.reduce((max, value) => Math.max(max, value), -Infinity);
  if (aggregation === 'sum' || aggregation === 'avg') {
    const sum = values.reduce((sum, value) => sum + value, 0);
    const value = aggregation === 'avg' ? values.reduce((mean,value,index) => mean + (value-mean)/(index+1),0) : sum;
    return Number.isFinite(value) ? value : null;
  }
  const sorted = [...values].sort((a, b) => a - b), position = (sorted.length - 1) * Number(aggregation.slice(1)) / 100;
  const lower = Math.floor(position), fraction = position - lower;
  return sorted[lower] + (sorted[Math.ceil(position)] - sorted[lower]) * fraction;
}
export function metricChartSummary(series: MetricChartSeries, reduction: MetricChartReduction): number | null {
  return reduceMetricChartValues(series.points.flatMap(point => point.value === null ? [] : [point.value]), reduction);
}
function transformedObservations(observations: MetricChartObservation[], transform: MetricChartConfig['transform']): MetricChartObservation[] {
  if (transform === 'value') return observations;
  const previous = new Map<string, MetricChartObservation>();
  const result: MetricChartObservation[] = [];
  for (const observation of [...observations].sort((a, b) => a.timestamp - b.timestamp)) {
    const key = JSON.stringify([observation.metric, Object.entries(observation.attributes).sort(([a], [b]) => a.localeCompare(b))]);
    const prior = previous.get(key);
    previous.set(key, observation);
    if (!prior || observation.timestamp <= prior.timestamp) continue;
    const increase = observation.value >= prior.value ? observation.value - prior.value : observation.value;
    result.push({ ...observation, value: transform === 'rate' ? increase / ((observation.timestamp - prior.timestamp) / 1000) : increase });
  }
  return result;
}

export function prepareMetricChart(dataset: MetricChartDataset, config: MetricChartConfig): MetricChartModel {
  const loadedFrom = dataset.from, loadedTo = dataset.to;
  dataset = {...dataset,...metricChartTimeBounds(dataset,config)};
  const span = Math.max(1, (dataset.to - dataset.from) / 1000);
  const automatic = [1, 5, 10, 30, 60, 300, 900, 1800, 3600, 21_600, 86_400, 604_800].find(step => span / step <= 180) ?? Math.ceil(span / 180);
  // Cap work even when a shared view requests a one-second interval over a month.
  const intervalSeconds = Math.max(config.intervalSeconds || automatic, Math.ceil(span / 1000));
  const step = intervalSeconds * 1000, bucketCount = Math.max(1, Math.ceil((dataset.to - dataset.from) / step));
  const filters = groupFilterConditions(config.conditions);
  const dependencies = new Set(metricChartDependencies(config));
  const formulaInputs = metricChartFormulaInputs(config);
  const matching = dataset.observations.filter(observation => dependencies.has(observation.metric) &&
    Number.isFinite(observation.value) && Number.isFinite(observation.timestamp) && observation.timestamp >= dataset.from && observation.timestamp < dataset.to &&
    filters.every(filter => filter.operator === 'eq' ? filter.values.includes(observation.attributes[filter.key]) : !filter.values.includes(observation.attributes[filter.key])));
  const measurements = transformedObservations(matching, config.transform);
  let trimmedObservations = 0, trimmedBuckets = 0;
  const inside = (value: number, trim: MetricChartTrim) => (trim.min === undefined || value >= trim.min) && (trim.max === undefined || value <= trim.max);
  const groups = new Map<string, { metric: string; attributes: Record<string, string | null>; buckets: Map<number, { timestamp: number; value: number }[]> }>();
  for (const observation of measurements) {
    if (config.trims.some(trim => trim.metric === observation.metric && trim.stage === 'before' && !inside(observation.value, trim))) { trimmedObservations++; continue; }
    const attributes = Object.fromEntries(config.groupBy.map(key => [key, observation.attributes[key] ?? null]));
    const id = JSON.stringify([observation.metric, Object.entries(attributes)]);
    const group = groups.get(id) ?? { metric: observation.metric, attributes, buckets: new Map() };
    const bucket = Math.floor((observation.timestamp - dataset.from) / step);
    const values = group.buckets.get(bucket) ?? [];
    values.push({ timestamp: observation.timestamp, value: observation.value });
    group.buckets.set(bucket, values); groups.set(id, group);
  }
  let series: MetricChartSeries[] = [];
  const definitions = new Map(dataset.metrics.map(metric => [metric.name, metric]));
  for (const [id, group] of groups) {
    const definition = definitions.get(group.metric);
    let previous: number | null = null;
    const points = Array.from({ length: bucketCount }, (_, index): MetricChartPoint => {
      const observations = (group.buckets.get(index) ?? []).sort((a, b) => a.timestamp - b.timestamp);
      let value = reduceMetricChartValues(observations.map(observation => observation.value), config.aggregation);
      if (value === null) value = config.missing === 'zero' ? 0 : config.missing === 'previous' ? previous : null;
      const trimmed = value !== null && config.trims.some(trim => trim.metric === group.metric && trim.stage === 'after' && !inside(value!, trim));
      if (trimmed) { value = null; trimmedBuckets++; }
      // Explicit trims remain gaps and cannot leak into carry-forward filling.
      previous = value;
      return { timestamp: dataset.from + index * step, value, samples: observations.length };
    });
    const suffix = Object.values(group.attributes).map(value => value === null ? '(missing)' : value === '' ? '(empty)' : value).join(' / ');
    const metricIndex = dataset.metrics.findIndex(metric => metric.name === group.metric);
    const colorIndex = [...id].reduce((hash, character) => (hash * 31 + character.charCodeAt(0)) >>> 0, metricIndex);
    const label = definition?.label ?? group.metric;
    series.push({ id, metric: group.metric, metricLabel: label, label: `${label}${suffix ? ` · ${suffix}` : ''}`,
      attributes: group.attributes, unit: definition ? metricChartUnit(definition, config) : config.aggregation === 'count' ? 'samples' : '', unitKnown: config.aggregation === 'count' || !!definition && definition.unitKnown !== false,
      axis: config.metricAxes[group.metric] ?? 'left',
      color: metricChartColors[colorIndex % metricChartColors.length], points });
  }
  if (config.formula.enabled && !metricChartFormulaInputErrors(formulaInputs).length && !metricChartFormulaError(config.formula.expression, formulaInputs)) {
    const expression = parseFormula(config.formula.expression, formulaInputs);
    const formulaGroups = new Map<string, Map<string, MetricChartSeries>>();
    for (const entry of series) {
      if (formulaInputs.length && !formulaInputs.some(input => input.metric === entry.metric)) continue;
      const key = JSON.stringify(entry.attributes), group = formulaGroups.get(key) ?? new Map();
      group.set(entry.metric, entry); formulaGroups.set(key, group);
    }
    for (const [key, group] of formulaGroups) {
      const first = group.values().next().value as MetricChartSeries;
      const suffix = Object.values(first.attributes).map(value => value ?? '(missing)').join(' / ');
      series.push({ id: `formula:${key}`, metric: '__formula__', metricLabel: config.formula.label || 'Formula', label: `${config.formula.label || 'Formula'}${suffix ? ` · ${suffix}` : ''}`,
        attributes: first.attributes, unit: config.formula.unit, axis: config.formula.axis, color: 'var(--warning)',
        points: first.points.map((point, index) => ({ timestamp: point.timestamp,
          value: evaluateFormula(expression, new Map(formulaInputs.map(input => [input.alias,group.get(input.metric)?.points[index]?.value ?? null]))), samples: 0 })) });
    }
  }
  // Formula dependencies are queried and aggregated without becoming plotted series.
  series = series.filter(entry => config.metrics.includes(entry.metric) || entry.id.startsWith('formula:'));
  const totalSeries = series.length;
  const scores = new Map(series.map(entry => [entry.id, config.sort === 'name' ? null : metricChartSummary(entry, config.sort)]));
  series.sort((a, b) => {
    const metricOrder = (a.metric === '__formula__' ? config.metrics.length : config.metrics.indexOf(a.metric)) - (b.metric === '__formula__' ? config.metrics.length : config.metrics.indexOf(b.metric));
    if (metricOrder) return metricOrder;
    if (config.sort === 'name') return a.label.localeCompare(b.label) * (config.direction === 'asc' ? 1 : -1);
    const left = scores.get(a.id), right = scores.get(b.id);
    if (left == null || right == null) return left == null && right != null ? 1 : left != null && right == null ? -1 : a.label.localeCompare(b.label);
    return (left - right) * (config.direction === 'asc' ? 1 : -1) || a.label.localeCompare(b.label);
  });
  const counts = new Map<string, number>();
  series = series.filter(entry => { const count = (counts.get(entry.metric) ?? 0) + 1; counts.set(entry.metric, count); return count <= config.limit; });
  const warnings: string[] = [...(dataset.warnings ?? [])];
  if (dataset.from < loadedFrom || dataset.to > loadedTo) warnings.push('Loaded observations cover only part of this relative time range. Load the full selected range for a complete result.');
  const selected = dataset.metrics.filter(metric => config.metrics.includes(metric.name));
  if (config.aggregation !== 'count' && selected.some(metric => metric.unitKnown === false)) warnings.push('Units were not recorded. Confirm the source units before comparing metrics on the same axis.');
  if (selected.some(metric => metric.type === 'sum')) warnings.push('Sum observations are shown as recorded values. Increase and rate require known cumulative counter semantics.');
  if (config.intervalSeconds && intervalSeconds !== config.intervalSeconds) warnings.push(`Bucket interval adjusted to ${intervalSeconds} seconds to keep the preview within 1,000 buckets.`);
  if (dataset.partial) warnings.push('Partial observations. Narrow the time range for a complete result.');
  if (config.missing !== 'gap') warnings.push(config.missing === 'zero' ? 'Missing buckets are displayed as zero.' : 'Missing buckets carry the previous displayed value.');
  if (config.transform !== 'value') warnings.push('Counter increases are calculated per source before grouping; the first measurement of each source has no increase.');
  if (config.formula.enabled) warnings.push('Formula inputs align by group and timestamp. Missing inputs and division by zero leave gaps.');
  if (config.formula.enabled) for (const input of formulaInputs) {
    if (![...groups.values()].some(group => group.metric === input.metric)) warnings.push(`No matching observations loaded for computed input ${input.alias} (${input.metric}).`);
  }
  return { series, intervalSeconds, from: dataset.from, to: dataset.to, matchingObservations: matching.length,
    trimmedObservations, trimmedBuckets, totalSeries, limitedSeries: totalSeries - series.length, warnings: [...new Set(warnings)] };
}
export function formatMetricChartValue(value: number | null, unit: string, precision = 2): string {
  if (value === null || !Number.isFinite(value)) return '—';
  const text = new Intl.NumberFormat('en', { maximumFractionDigits: precision, notation: Math.abs(value) >= 1_000_000 ? 'compact' : 'standard' }).format(value);
  return `${text}${unit === '%' ? '' : ' '}${unit}`.trim();
}
export function metricChartCsv(series: MetricChartSeries[]): string {
  const cell = (value: string | number | null) => {
    let text = value === null ? '' : String(value);
    // Spreadsheet applications must not interpret user-supplied names as formulas.
    if (typeof value === 'string' && /^[=+@\-\t\r]/.test(text)) text = `'${text}`;
    return `"${text.replaceAll('"', '""')}"`;
  };
  const rows: (string | number | null)[][] = [['timestamp', 'series', 'metric', 'value', 'unit', 'samples']];
  for (const entry of series) for (const point of entry.points) rows.push([new Date(point.timestamp).toISOString(), entry.label, entry.metricLabel ?? entry.metric, point.value, entry.unitKnown === false ? 'unknown' : entry.unit, point.samples]);
  return rows.map(row => row.map(cell).join(',')).join('\r\n');
}
