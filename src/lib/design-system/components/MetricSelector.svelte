<script lang="ts">
  import Combobox from './Combobox.svelte';
  import Icon from './Icon.svelte';
  import type { MetricChartDefinition } from '../metric-chart';
  let { metrics, value = $bindable<string[]>([]), disabled = false, showFormulaReferences = true, onchange }: {
    metrics: MetricChartDefinition[]; value?: string[]; disabled?: boolean; showFormulaReferences?: boolean; onchange?: (value:string[]) => void;
  } = $props();
  let selection = $state('');
  const options = $derived(metrics.map(metric => ({ value: metric.name,
    label: metric.label ?? metric.name, searchText: `${metric.label ?? metric.name} ${metric.type} ${metric.unit} ${metric.description ?? ''}`,
    disabled: value.includes(metric.name) || value.length >= 12 })));
  function add(name: string) {
    if (disabled || !name || value.includes(name) || value.length >= 12 || !metrics.some(metric => metric.name === name)) return;
    value = [...value, name]; selection = ''; onchange?.(value);
  }
</script>

<div class="metric-selector">
  <Combobox label="Add metric" placeholder="Search and add a metric…" bind:value={selection} {options} {disabled} onchange={add}/>
  <div class="selected-metrics" role="group" aria-label="Selected metrics">
    {#each value as name, index (name)}
      {@const metric = metrics.find(metric => metric.name === name)}
      <div class="selected-metric">
        {#if showFormulaReferences}<span class="letter" aria-label={`Formula reference ${String.fromCharCode(65 + index)}`}>{String.fromCharCode(65 + index)}</span>{/if}
        <span class="metric-name" title={metric?.description || metric?.label || name}>{metric?.label ?? name}</span>
        <span class="meta">{metric?.type} · {metric?.unit || (metric?.unitKnown === false ? 'unit unknown' : 'unitless')}</span>
        <button type="button" aria-label={`Remove ${metric?.label ?? name}`} {disabled} onclick={() => {value=value.filter(metric => metric !== name);onchange?.(value);}}><Icon name="close" size={12}/></button>
      </div>
    {/each}
  </div>
  {#if !value.length}<p role="status">Choose a metric to start charting, or configure a calculated series.</p>{/if}
</div>

<style>
  .metric-selector {display:grid;gap:12px;min-width:0;}
  .selected-metrics {display:flex;flex-wrap:wrap;gap:8px;}
  .selected-metric {display:flex;align-items:center;gap:8px;max-width:100%;border:1px solid var(--line);border-radius:var(--control-radius);padding:6px 8px;background:var(--surface);font-size:var(--font-size-nested);}
  .letter {color:var(--theme-chart-accent);font-family:var(--font-mono);font-weight:600;}
  .metric-name {overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
  .meta,p {color:var(--muted);font-size:var(--font-size-meta);}
  .meta {white-space:nowrap;}
  .selected-metric button {display:grid;place-items:center;flex-shrink:0;min-height:24px;min-width:24px;padding:3px;}
  p {margin:0;}
  @media(max-width:640px) {.selected-metric {width:100%;}.meta {display:none;}.selected-metric button {margin-left:auto;}}
</style>
