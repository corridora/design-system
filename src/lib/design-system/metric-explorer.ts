import type { MetricChartDefinition } from './metric-chart';

/** Optional metadata must come from the authorized catalog response, never name inference. */
export interface MetricCatalogEntry extends MetricChartDefinition {
  source?: string;
  /** Active in the host's selected time window; omission means unknown. */
  active?: boolean;
  activeSeries?: number;
  lastSeen?: string;
  dashboardCount?: number;
  alertCount?: number;
  attributeKeys?: string[];
}
