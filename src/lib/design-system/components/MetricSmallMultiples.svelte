<script lang="ts">
  import MetricChartPlot from './MetricChartPlot.svelte';
  import Panel from './Panel.svelte';
  import SelectField from './SelectField.svelte';
  import { type MetricChartConfig, type MetricChartModel, type MetricChartSeries } from '../metric-chart';

  let { model, config, splitBy = $bindable(''), label = 'Split metric graphs', error = '' }: {
    model: MetricChartModel;
    config: MetricChartConfig;
    /** Empty splits per series; a dimension must already be present in config.groupBy. */
    splitBy?: string;
    label?: string;
    error?: string;
  } = $props();
  const options = $derived([{value:'',label:'One graph per series'}, ...config.groupBy.map(value => ({value,label:value}))]);
  const invalidSplit = $derived(!!splitBy && !config.groupBy.includes(splitBy));
  const groups = $derived.by(() => {
    const grouped = new Map<string, {label:string;series:MetricChartSeries[]}>();
    for (const series of model.series) {
      if (config.hiddenSeries.includes(series.id)) continue;
      const attribute = series.attributes[splitBy] ?? null;
      const key = splitBy ? JSON.stringify(attribute) : series.id;
      const group = grouped.get(key) ?? {label:splitBy ? `${splitBy}: ${attribute === null ? '(missing)' : attribute === '' ? '(empty)' : attribute}` : series.label,series:[]};
      group.series.push(series); grouped.set(key,group);
    }
    return [...grouped.entries()];
  });
  const plottable = $derived(!['table','stat'].includes(config.chartType));
</script>

<section class="metric-small-multiples" aria-label={label}>
  <SelectField label="Split graphs by" bind:value={splitBy} {options}/>
  {#if invalidSplit}<p role="status">Group the query by {splitBy} before splitting its graphs.</p>
  {:else if !plottable}<p role="status">Choose a line, area, or bar chart to split graphs. Table and values views remain available in the chart preview.</p>
  {:else if error}<p role="alert">{error}</p>
  {:else if !groups.length}<p role="status">No visible series to split. Adjust the query or show a hidden series.</p>
  {:else}
    <p>{groups.length} graphs · Shared time range and bucket interval. Each panel uses its own automatic Y scale unless explicit axis bounds are set.</p>
    {#if groups.length > 12}<p role="status">Showing the first 12 of {groups.length} graphs in series order. Narrow filters or the series limit to see the remaining groups.</p>{/if}
    <div class="split-grid">
      {#each groups.slice(0,12) as [key, group] (key)}
        <Panel title={group.label}>
          <MetricChartPlot {model} {config} series={group.series} label={`${label} · ${group.label}`}/>
        </Panel>
      {/each}
    </div>
  {/if}
</section>

<style>
  .metric-small-multiples {display:grid;gap:16px;min-width:0;}
  .split-grid {display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,400px),1fr));gap:16px;min-width:0;}
  p {margin:0;color:var(--muted);font-size:var(--font-size-meta);line-height:1.5;}
</style>
