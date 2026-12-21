<script lang="ts">
  import SelectField from './SelectField.svelte';
  import Tooltip from './Tooltip.svelte';
  import { METRIC_CHART_AGGREGATIONS, metricChartDependencies, type MetricChartConfig, type MetricChartDefinition } from '../metric-chart';
  let { value = $bindable<MetricChartConfig>(), metrics, disabled = false }: {
    value: MetricChartConfig; metrics: MetricChartDefinition[]; disabled?: boolean;
  } = $props();
  const counters = $derived(metricChartDependencies(value).length > 0 && metricChartDependencies(value).every(name => metrics.find(metric => metric.name === name)?.type === 'counter'));
</script>

<div class="metric-aggregation-controls">
  <div class="controls">
    <SelectField label="Bucket aggregation" value={value.aggregation} options={METRIC_CHART_AGGREGATIONS} {disabled}
      onchange={next => value = { ...value, aggregation: next as MetricChartConfig['aggregation'] }}/>
    <SelectField label="Bucket interval" value={String(value.intervalSeconds)} {disabled}
      options={[{value:'0',label:'Auto'},...[[1,'1 second'],[10,'10 seconds'],[30,'30 seconds'],[60,'1 minute'],[300,'5 minutes'],[900,'15 minutes'],[3600,'1 hour'],[86400,'1 day']].map(([seconds,label]) => ({value:String(seconds),label:String(label)})),
        ...(![0,1,10,30,60,300,900,3600,86400].includes(value.intervalSeconds)?[{value:String(value.intervalSeconds),label:`${value.intervalSeconds} seconds`}]:[])]}
      onchange={next => value = { ...value, intervalSeconds: Number(next) }}/>
    <SelectField label="Counter calculation" value={value.transform} {disabled}
      options={[{value:'value',label:'Recorded value'},{value:'delta',label:'Increase',disabled:!counters},{value:'rate',label:'Rate per second',disabled:!counters}]}
      onchange={next => value = { ...value, transform: next as MetricChartConfig['transform'] }}/>
    <SelectField label="Missing buckets" value={value.missing} {disabled}
      options={[{value:'gap',label:'Leave a gap'},{value:'zero',label:'Fill with zero'},{value:'previous',label:'Carry previous value'}]}
      onchange={next => value = { ...value, missing: next as MetricChartConfig['missing'] }}/>
  </div>
  <p>Each bucket aggregates matching observations for one metric and group.
    <Tooltip label="Aggregation semantics" content="Percentiles are calculated from individual observations. Sample count counts observations. Counter increases and rates are calculated separately for each source before grouping, with resets handled as a new counter value."/>
  </p>
</div>

<style>
  .controls {display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px;}
  p {display:flex;align-items:center;gap:6px;margin:10px 0 0;color:var(--muted);font-size:var(--font-size-meta);}
  @media(max-width:1000px) {.controls {grid-template-columns:repeat(2,minmax(0,1fr));}}
  @media(max-width:540px) {.controls {grid-template-columns:minmax(0,1fr);}}
</style>
