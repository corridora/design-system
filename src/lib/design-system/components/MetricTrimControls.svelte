<script lang="ts">
  import SelectField from './SelectField.svelte';
  import NumberField from './NumberField.svelte';
  import ButtonGroup from './ButtonGroup.svelte';
  import FilterList from './FilterList.svelte';
  import { metricChartUnit, type MetricChartConfig, type MetricChartDefinition } from '../metric-chart';
  let { value = $bindable<MetricChartConfig>(), metrics, disabled = false }: {
    value: MetricChartConfig; metrics: MetricChartDefinition[]; disabled?: boolean;
  } = $props();
  let metric = $state(''), stage = $state('before');
  let min = $state<number>(), max = $state<number>();
  const selected = $derived(metrics.filter(metric => value.metrics.includes(metric.name)));
  const definition = $derived(metrics.find(item => item.name === metric));
  const unit = $derived(definition ? metricChartUnit(definition,{...value,aggregation:stage === 'before' ? 'avg' : value.aggregation}) || (definition.unitKnown === false ? 'unit unknown' : '') : '');
  const error = $derived(min !== undefined && !Number.isFinite(min) || max !== undefined && !Number.isFinite(max) ? 'Enter finite bounds.' : min !== undefined && max !== undefined && min > max ? 'Minimum must not exceed maximum.' : '');
  const duplicate = $derived(value.trims.some(trim => trim.metric === metric && trim.stage === stage));
  const unavailable = $derived(!selected.some(definition => definition.name === metric));
  function metricLabel(name: string) { return metrics.find(metric => metric.name === name)?.label ?? name; }
  function add() {
    if (disabled || error || !definition || !value.metrics.includes(metric) || duplicate || min === undefined && max === undefined) return;
    value = { ...value, trims: [...value.trims, { metric, stage: stage as 'before' | 'after', min, max }] };
    min = undefined; max = undefined;
  }
</script>

<div class="metric-trim-controls">
  <div class="bounds">
    <SelectField label="Trim metric" bind:value={metric} {disabled} placeholder="Choose a metric"
      options={selected.map(metric => ({value:metric.name,label:metric.label ?? metric.name}))}/>
    <SelectField label="Apply bounds" bind:value={stage} {disabled}
      options={[{value:'before',label:'Before aggregation'},{value:'after',label:'After aggregation'}]}/>
    <NumberField label="Minimum (inclusive)" bind:value={min} step="any" {disabled} {unit} {error}/>
    <NumberField label="Maximum (inclusive)" bind:value={max} step="any" {disabled} {unit} {error}/>
    <ButtonGroup label="Add trim" align="start"><button type="button" onclick={add}
      disabled={disabled || !!error || unavailable || duplicate || min === undefined && max === undefined}>Add bounds</button></ButtonGroup>
  </div>
  {#if duplicate}<p role="status">Remove the existing bounds for this metric and stage to replace them.</p>{/if}
  <FilterList label="Metric bounds" emptyLabel="No bounds applied"
    filters={value.trims.map((trim,index) => ({key:String(index),label:`${metricLabel(trim.metric)} · ${trim.stage === 'before' ? 'observations' : 'buckets'}`,value:`${trim.min ?? '−∞'} to ${trim.max ?? '∞'}`}))}
    onRemove={key => { if (!disabled) value = { ...value, trims: value.trims.filter((_,index) => index !== Number(key)) }; }}
    onClear={() => { if (!disabled) value = { ...value, trims: [] }; }}/>
  <p>Before aggregation removes observations. After aggregation leaves gaps where bucket values exceed the bounds. Excluded counts appear in the preview.</p>
</div>

<style>
  .metric-trim-controls {display:grid;gap:12px;}
  .bounds {display:grid;grid-template-columns:minmax(180px,2fr) minmax(150px,1fr) minmax(110px,1fr) minmax(110px,1fr) auto;gap:12px;align-items:start;}
  .bounds :global(.button-group) {align-self:end;}
  p {margin:0;color:var(--muted);font-size:var(--font-size-meta);}
  @media(max-width:1000px) {.bounds {grid-template-columns:repeat(2,minmax(0,1fr));}}
  @media(max-width:540px) {.bounds {grid-template-columns:minmax(0,1fr);}}
</style>
