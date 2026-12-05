<script lang="ts">
  import SelectField from './SelectField.svelte';
  import NumberField from './NumberField.svelte';
  import { METRIC_CHART_REDUCTIONS, type MetricChartConfig } from '../metric-chart';
  let { value = $bindable<MetricChartConfig>(), dimensions, disabled = false }: {
    value: MetricChartConfig; dimensions: { key: string; label: string }[]; disabled?: boolean;
  } = $props();
  let limit = $state<number>();
  $effect(() => { limit = value.limit; });
  function group(index: number, key: string) {
    const next = [...value.groupBy]; next[index] = key;
    value = { ...value, groupBy: [...new Set(next.filter(Boolean))] };
  }
</script>

<div class="metric-series-controls">
  <div class="grouping">
    {#each [0,1,2] as index}
      <SelectField label={index === 0 ? 'Group by' : `Then group by ${index + 1}`} value={value.groupBy[index] ?? ''} {disabled}
        options={[{value:'',label:index === 0 ? 'Combine all sources' : 'None'},...dimensions.map(dimension => ({value:dimension.key,label:dimension.label,disabled:value.groupBy.includes(dimension.key) && value.groupBy[index] !== dimension.key}))]}
        onchange={key => group(index, key)}/>
    {/each}
  </div>
  <div class="ordering">
    <SelectField label="Rank series by" value={value.sort} {disabled}
      options={[...METRIC_CHART_REDUCTIONS,{value:'name',label:'Series name'}]}
      onchange={next => value = { ...value, sort: next as MetricChartConfig['sort'] }}/>
    <SelectField label="Direction" value={value.direction} {disabled}
      options={[{value:'desc',label:'Highest first'},{value:'asc',label:'Lowest first'}]}
      onchange={next => value = { ...value, direction: next as MetricChartConfig['direction'] }}/>
    <div oninput={() => value = { ...value, limit: limit ?? 0 }}>
      <NumberField label="Series per metric" bind:value={limit} min={1} max={50} {disabled}
        error={!Number.isInteger(limit) || !limit || limit < 1 || limit > 50 ? 'Enter 1–50.' : ''}/>
    </div>
  </div>
  <p>Ranking uses the full selected time range. Each metric has its own series limit; time stays chronological.</p>
</div>

<style>
  .metric-series-controls {display:grid;gap:12px;min-width:0;}
  .grouping,.ordering {display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;}
  p {margin:0;color:var(--muted);font-size:var(--font-size-meta);}
  @media(max-width:640px) {.grouping,.ordering {grid-template-columns:minmax(0,1fr);}}
</style>
