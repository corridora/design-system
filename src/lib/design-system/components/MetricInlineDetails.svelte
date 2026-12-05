<script lang="ts">
  import InlineDetails from './InlineDetails.svelte';
  import DataTable from './DataTable.svelte';
  import Histogram from './Histogram.svelte';
  import MetricChartPlot from './MetricChartPlot.svelte';
  import { useDateFormatting } from '../date-format-context';
  import { createMetricChartConfig, prepareMetricChart, formatMetricChartValue, reduceMetricChartValues, type MetricChartDataset } from '../metric-chart';
  import { histogramFromSamples } from '../histogram';
  import type { TableColumn } from '../types';

  let { dataset, metricName, recordedTypes = [] }: {
    dataset: MetricChartDataset; metricName: string; recordedTypes?: string[];
  } = $props();
  const dates = useDateFormatting();
  const definition = $derived(dataset.metrics.find(metric => metric.name === metricName));
  const unit = $derived(definition?.unit ?? '');
  const observations = $derived(dataset.observations
    .filter(observation => observation.metric === metricName && Number.isFinite(observation.value) &&
      Number.isFinite(observation.timestamp) && observation.timestamp >= dataset.from && observation.timestamp < dataset.to)
    .sort((a,b) => a.timestamp-b.timestamp));
  const values = $derived(observations.map(observation => observation.value));
  const histogramBuckets = $derived(definition?.type === 'histogram' ? histogramFromSamples(values) : []);
  const chartConfig = $derived.by(() => {
    const config = createMetricChartConfig(dataset,metricName);
    const counter = definition?.type === 'counter';
    config.metrics = definition ? [metricName] : [];
    config.groupBy = [];
    config.metricAxes = {[metricName]:'left'};
    config.aggregation = counter ? 'sum' : 'avg';
    config.transform = counter ? 'delta' : 'value';
    config.chartType = counter ? 'bar' : 'line';
    return config;
  });
  const chart = $derived(definition && definition.type !== 'histogram' ? prepareMetricChart({...dataset,observations},chartConfig) : null);
  const rows = $derived(observations.map((observation,index) => ({
    id: `${observation.timestamp}:${index}`, timestamp: observation.timestamp, value: observation.value,
    service: observation.attributes['service.name'] ?? '',
    environment: observation.attributes['deployment.environment.name'] ?? '',
    attributes: observation.attributes,
  })));
  type ObservationRow = (typeof rows)[number];
  const columns: TableColumn<ObservationRow>[] = [
    {key:'timestamp',label:'Timestamp',format:value => dates.fmtTime(Number(value))},
    {key:'value',label:'Recorded value',cell:measurement},
    {key:'service',label:'Service'}, {key:'environment',label:'Environment'},
  ];
</script>

{#snippet measurement(_value:ObservationRow[keyof ObservationRow],row:ObservationRow)}
  {formatMetricChartValue(row.value,unit,4)}
{/snippet}

<div class="metric-inline-details">
  <header>
    <h4>{metricName}</h4>
    <p>{dates.fmtTime(dataset.from)} – {dates.fmtTime(dataset.to)} · {dates.timezone}</p>
  </header>
  {#if dataset.partial}<p role="status">Only part of the observations is available for this time range.</p>{/if}
  {#if !observations.length}
    <p role="status">No observations for this metric in the selected time range.</p>
  {:else if definition?.type === 'histogram'}
    <section class="inline-chart" aria-label={`${metricName} distribution in the selected time range`}>
      <p class="chart-description">Distribution of recorded values · {observations.length.toLocaleString()} observations</p>
      <Histogram buckets={histogramBuckets} label={`${metricName} distribution`} {unit} height={180}/>
    </section>
  {:else if chart && chart.series.length}
    <section class="inline-chart" aria-label={`${metricName} over the selected time range`}>
      <p class="chart-description">{definition?.type === 'counter' ? 'Counter increase' : 'Average recorded value'} · {chart.intervalSeconds}s buckets</p>
      <MetricChartPlot model={chart} config={chartConfig} series={chart.series}
        label={`${metricName} · ${definition?.type === 'counter' ? 'counter increase' : 'average recorded value'} over time`}/>
      {#each chart.warnings as warning}<p role="status">{warning}</p>{/each}
    </section>
  {:else if definition?.type === 'counter'}
    <p role="status">At least two measurements from the same source are needed to chart a counter increase in this time range.</p>
  {:else}
    <p role="status">A chart is unavailable for this recorded metric type.</p>
  {/if}
  <details class="metric-data">
    <summary>View metric details and observations ({rows.length.toLocaleString()})</summary>
    <div class="metric-data-content">
      <InlineDetails title={`${metricName} · selected time range`} data={{
        metric:metricName,
        recorded_types:recordedTypes,
        from:dates.fmtTime(dataset.from),
        to:dates.fmtTime(dataset.to),
        timezone:dates.timezone,
        unit:unit || 'unitless',
        observations:observations.length,
        minimum:formatMetricChartValue(reduceMetricChartValues(values,'min'),unit,4),
        average:formatMetricChartValue(reduceMetricChartValues(values,'avg'),unit,4),
        maximum:formatMetricChartValue(reduceMetricChartValues(values,'max'),unit,4),
      }}/>
      {#if rows.length}
        {#key observations}
          <DataTable {rows} {columns} rowKey={row => row.id} rowLabel={row => `${metricName} at ${dates.fmtTime(row.timestamp)}`}
            label={`${metricName} observations in the selected time range`} sortable={false} pageSize={25}>
            {#snippet detail(row:ObservationRow)}<InlineDetails title="Observation attributes" data={row.attributes}/>{/snippet}
          </DataTable>
        {/key}
      {/if}
    </div>
  </details>
  {#if dataset.source}<p class="source">Source: {dataset.source}</p>{/if}
</div>

<style>
  .metric-inline-details,.inline-chart,.metric-data-content {display:grid;gap:16px;min-width:0;}
  header {display:grid;gap:6px;}
  h4 {margin:0;color:var(--ink);font-size:var(--font-size-ui);font-weight:var(--font-weight-label);overflow-wrap:anywhere;}
  p {margin:0;color:var(--muted);font-size:var(--font-size-nested);}
  .chart-description {color:var(--ink);}
  .metric-data {border-top:1px solid var(--line);padding-top:12px;min-width:0;}
  summary {cursor:pointer;color:var(--muted);font-size:var(--font-size-nested);}
  .metric-data-content {padding-top:16px;}
  .source {font-size:var(--font-size-meta);}
</style>
