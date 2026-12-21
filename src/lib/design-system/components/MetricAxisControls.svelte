<script lang="ts">
  import SelectField from './SelectField.svelte';
  import NumberField from './NumberField.svelte';
  import { METRIC_CHART_REDUCTIONS, metricChartUnit, type MetricChartConfig, type MetricChartDefinition, type MetricChartAxis } from '../metric-chart';
  let { value = $bindable<MetricChartConfig>(), metrics, disabled = false }: {
    value: MetricChartConfig; metrics: MetricChartDefinition[]; disabled?: boolean;
  } = $props();
  let bounds = $state<{left:{min?:number;max?:number};right:{min?:number;max?:number}}>({left:{},right:{}});
  $effect(() => { bounds = {left:{min:value.axes.left.min,max:value.axes.left.max},right:{min:value.axes.right.min,max:value.axes.right.max}}; });
  const selected = $derived(metrics.filter(metric => value.metrics.includes(metric.name)));
  function updateBounds(side: MetricChartAxis) { value = { ...value, axes: { ...value.axes, [side]: { ...value.axes[side], ...bounds[side] } } }; }
  function setType(chartType: MetricChartConfig['chartType']) {
    value = { ...value, chartType, xAxis: ['line','area','stacked'].includes(chartType) ? 'time' : value.xAxis };
  }
</script>

<div class="metric-axis-controls">
  <div class="display-controls">
    <SelectField label="Chart type" value={value.chartType} {disabled}
      options={[{value:'line',label:'Line'},{value:'area',label:'Area'},{value:'bar',label:'Bars'},{value:'stacked',label:'Stacked bars'},{value:'stat',label:'Values'},{value:'table',label:'Table'}]}
      onchange={next => setType(next as MetricChartConfig['chartType'])}/>
    <SelectField label="X axis" value={value.xAxis} disabled={disabled || ['stat','table'].includes(value.chartType)}
      options={[{value:'time',label:'Time'},{value:'series',label:'Series name'}]}
      onchange={next => value = { ...value, xAxis: next as MetricChartConfig['xAxis'], chartType: next === 'series' ? 'bar' : value.chartType }}/>
    <SelectField label="Series summary" value={value.summary} {disabled} options={METRIC_CHART_REDUCTIONS}
      onchange={next => value = { ...value, summary: next as MetricChartConfig['summary'] }}/>
    <SelectField label="Decimal places" value={String(value.precision)} {disabled}
      options={[0,1,2,3,4,5,6].map(value => ({value:String(value),label:String(value)}))}
      onchange={next => value = { ...value, precision: Number(next) }}/>
  </div>
  <div class="assignments">
    {#each selected as metric (metric.name)}
      <SelectField label={`${metric.label ?? metric.name} (${metricChartUnit(metric,value) || (metric.unitKnown === false ? 'unit unknown' : 'unitless')})`} value={value.metricAxes[metric.name] ?? 'left'} {disabled}
        options={[{value:'left',label:'Left Y axis'},{value:'right',label:'Right Y axis'}]}
        onchange={next => value = { ...value, metricAxes: { ...value.metricAxes, [metric.name]: next as MetricChartAxis } }}/>
    {/each}
    {#if value.formula.enabled}
      <SelectField label={`${value.formula.label || 'Formula'} (${value.formula.unit || 'unitless'})`} value={value.formula.axis} {disabled}
        options={[{value:'left',label:'Left Y axis'},{value:'right',label:'Right Y axis'}]}
        onchange={next => value = { ...value, formula: { ...value.formula, axis: next as MetricChartAxis } }}/>
    {/if}
  </div>
  <div class="axes">
    {#each ['left','right'] as side}
      {@const axis = side as MetricChartAxis}
      <fieldset {disabled}>
        <legend>{side === 'left' ? 'Left Y axis' : 'Right Y axis'}</legend>
        <SelectField label={`${side} scale`} value={value.axes[axis].scale} {disabled}
          options={[{value:'linear',label:'Linear'},{value:'log',label:'Logarithmic'}]}
          onchange={next => value = { ...value, axes: { ...value.axes, [axis]: { ...value.axes[axis], scale: next as 'linear' | 'log' } } }}/>
        <div oninput={() => updateBounds(axis)}><NumberField label={`${side} minimum`} bind:value={bounds[axis].min} step="any" hint="Blank: automatic" hintDisplay="tooltip" {disabled}/></div>
        <div oninput={() => updateBounds(axis)}><NumberField label={`${side} maximum`} bind:value={bounds[axis].max} step="any" hint="Blank: automatic" hintDisplay="tooltip" {disabled}/></div>
      </fieldset>
    {/each}
  </div>
</div>

<style>
  .metric-axis-controls {display:grid;gap:16px;min-width:0;}
  .display-controls {display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px;}
  .assignments {display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr));gap:12px;}
  .axes {display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px;}
  fieldset {display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;margin:0;padding:12px;border:1px solid var(--line);border-radius:var(--control-radius);min-width:0;}
  legend {padding:0 5px;color:var(--ink);font-size:var(--font-size-nested);}
  @media(max-width:1000px) {.display-controls,.axes {grid-template-columns:repeat(2,minmax(0,1fr));}fieldset {grid-template-columns:minmax(0,1fr);}}
  @media(max-width:540px) {.display-controls,.axes {grid-template-columns:minmax(0,1fr);}}
</style>
