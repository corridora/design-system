import { copyMetricChartConfig, parseMetricChartConfig, METRIC_CHART_TIME_RANGES, type MetricChartConfig, type MetricChartDataset } from './metric-chart';

/** Presentation state only. Hosts must attach and authorize the project/data scope. */
export interface MetricChartSnapshot {
  title: string;
  config: MetricChartConfig;
  from: number;
  to: number;
  source?: string;
}

export interface MetricDashboardPanelDefinition extends MetricChartSnapshot {
  id: string;
  width: 'half' | 'full';
}

export interface MetricDashboardDefinition {
  version: 1;
  title: string;
  description: string;
  panels: MetricDashboardPanelDefinition[];
}

export const METRIC_DASHBOARD_PANEL_LIMIT = 12;

export function createMetricDashboard(title = 'Untitled dashboard'): MetricDashboardDefinition {
  return { version: 1, title, description: '', panels: [] };
}

export function copyMetricDashboard(value: MetricDashboardDefinition): MetricDashboardDefinition {
  return { ...value, panels: value.panels.map(panel => ({ ...panel, config: copyMetricChartConfig(panel.config) })) };
}

/** Restore bounded local presentation state without silently dropping saved scope filters. */
export function parseMetricDashboard(serialized: string, dataset: MetricChartDataset): MetricDashboardDefinition {
  if (serialized.length > 400_000) throw new Error('This dashboard is too large.');
  const raw = JSON.parse(serialized);
  if (!raw || raw.version !== 1 || typeof raw.title !== 'string' || !raw.title.trim() || raw.title.length > 100 ||
    typeof raw.description !== 'string' || raw.description.length > 1000 || !Array.isArray(raw.panels) || raw.panels.length > METRIC_DASHBOARD_PANEL_LIMIT) {
    throw new Error('This dashboard format is not supported.');
  }
  const ids = new Set<string>();
  const panels = raw.panels.map((panel: MetricDashboardPanelDefinition) => {
    if (!panel || typeof panel.id !== 'string' || !panel.id || panel.id.length > 120 || ids.has(panel.id) ||
      typeof panel.title !== 'string' || !panel.title.trim() || panel.title.length > 100 ||
      !['half', 'full'].includes(panel.width) || !Number.isFinite(panel.from) || !Number.isFinite(panel.to) || panel.from >= panel.to ||
      (panel.source !== undefined && (typeof panel.source !== 'string' || panel.source.length > 200))) {
      throw new Error('A dashboard panel is invalid.');
    }
    ids.add(panel.id);
    if (panel.config?.timeRange === undefined && (panel.from !== dataset.from || panel.to !== dataset.to)) {
      throw new Error('Load the saved dashboard time range before restoring its panels.');
    }
    const config = panel.config;
    if (!config || !Array.isArray(config.metrics) || (!config.metrics.length && !(config.formula?.enabled && config.formula.inputs?.length)) ||
      config.metrics.some(name => !dataset.metrics.some(metric => metric.name === name)) ||
      !Array.isArray(config.conditions) || config.conditions.some(condition => !condition || !dataset.dimensions.some(dimension => dimension.key === condition.key)) ||
      !Array.isArray(config.groupBy) || config.groupBy.some(key => !dataset.dimensions.some(dimension => dimension.key === key))) {
      throw new Error('A saved metric or dimension is unavailable in this scope. Load the original scope before restoring.');
    }
    const restored = parseMetricChartConfig(JSON.stringify(config), dataset);
    const relativeRange = METRIC_CHART_TIME_RANGES.find(range => range.value === restored.timeRange);
    if (relativeRange && panel.to-panel.from !== relativeRange.milliseconds) throw new Error('A dashboard panel has invalid relative time bounds.');
    for (const key of ['metrics','conditions','groupBy','trims'] as const) {
      if (JSON.stringify(restored[key]) !== JSON.stringify(config[key])) {
        throw new Error('A saved chart contains unsupported filters or settings. Its scope has not been changed.');
      }
    }
    return { id: panel.id, title: panel.title, width: panel.width, from: panel.from, to: panel.to,
      source: panel.source, config: restored };
  });
  return { version: 1, title: raw.title, description: raw.description, panels };
}
