<script lang="ts">
  import InlineDetails from './InlineDetails.svelte';
  import type { MetricCatalogEntry } from '../metric-explorer';

  let { metric }: { metric?: MetricCatalogEntry } = $props();
  const guidance = $derived(metric?.type === 'counter'
    ? 'Cumulative counter: increase and rate require source identity and reset handling.'
    : metric?.type === 'histogram'
      ? 'Inspect the recorded distribution. Percentiles require compatible buckets or individual measurements.'
      : metric?.type === 'sum'
        ? 'Recorded sum: temporality and monotonicity are needed before offering increase or rate.'
        : 'Gauge: recorded values describe a measurement at a point in time.');
</script>

{#if metric}
  <InlineDetails title="Metric metadata" data={{
    name: metric.name,
    label: metric.label || metric.name,
    description: metric.description || 'Description not recorded',
    type: metric.type,
    unit: metric.unitKnown === false ? 'Unit not recorded' : metric.unit || 'Unitless',
    source: metric.source ?? 'Source not recorded',
    activity: metric.active === undefined ? 'Activity unknown' : metric.active ? 'Active in selected time range' : 'Inactive in selected time range',
    active_series: metric.activeSeries ?? 'Not available',
    last_seen: metric.lastSeen ?? 'Not available',
    dashboards: metric.dashboardCount ?? 'Not available',
    alerts: metric.alertCount ?? 'Not available',
    attribute_keys: metric.attributeKeys ?? 'Not available',
  }}/>
  <p class="metric-guidance">{guidance}</p>
{:else}
  <p class="metric-guidance" role="status">Select a metric to inspect its metadata.</p>
{/if}

<style>
  .metric-guidance {margin:12px 0 0;color:var(--muted);font-size:var(--font-size-meta);line-height:1.5;}
</style>
