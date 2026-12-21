<script lang="ts">
  import { untrack } from 'svelte';
  import Panel from './Panel.svelte';
  import MetricChartPreview from './MetricChartPreview.svelte';
  import { copyMetricChartConfig, metricChartConfigErrors, prepareMetricChart, type MetricChartConfig, type MetricChartDataset } from '../metric-chart';
  import type { MetricDashboardPanelDefinition } from '../metric-dashboard';

  let { panel, dataset, editable = false, disabled = false, first = false, last = false,
    onedit, onduplicate, onremove, onmove, onresize, onconfigchange }: {
    panel: MetricDashboardPanelDefinition; dataset: MetricChartDataset; editable?: boolean; disabled?: boolean; first?: boolean; last?: boolean;
    onedit?: () => void; onduplicate?: () => void; onremove?: () => void;
    onmove?: (direction: -1 | 1) => void; onresize?: (width: 'half' | 'full') => void;
    onconfigchange?: (config: MetricChartConfig) => void;
  } = $props();
  const errors = $derived(metricChartConfigErrors(panel.config,dataset));
  const scopeMismatch = $derived(panel.from !== dataset.from || panel.to !== dataset.to);
  const model = $derived(errors.length || scopeMismatch ? null : prepareMetricChart(dataset,panel.config));
  let display = $state(untrack(() => copyMetricChartConfig(panel.config)));
  let menu = $state<HTMLDetailsElement>();
  $effect(() => { display = copyMetricChartConfig(panel.config); });
  function perform(action?: () => void) {
    if (disabled || !menu) return;
    menu.open = false;
    menu.querySelector('summary')?.focus();
    action?.();
  }
  function changeConfig(next: MetricChartConfig) {
    display = next;
    if (editable && !disabled) onconfigchange?.(copyMetricChartConfig(next));
  }
</script>

<Panel title={panel.title} ariaLabel={`Dashboard panel: ${panel.title}`}>
  {#snippet actions()}
    {#if editable}
      {#if onedit}<button type="button" {disabled} aria-label={`Edit ${panel.title}`} onclick={onedit}>Edit</button>{/if}
      <details class="panel-menu" bind:this={menu}>
        <summary aria-label={`Actions for ${panel.title}`}>Actions</summary>
        <div class="menu-items">
          {#if onduplicate}<button type="button" {disabled} onclick={() => perform(onduplicate)}>Duplicate</button>{/if}
          {#if onresize}<button type="button" {disabled} onclick={() => perform(() => onresize?.(panel.width === 'half' ? 'full' : 'half'))}>{panel.width === 'half' ? 'Full width' : 'Half width'}</button>{/if}
          {#if onmove}
            <button type="button" disabled={disabled || first} onclick={() => perform(() => onmove?.(-1))}>Move earlier</button>
            <button type="button" disabled={disabled || last} onclick={() => perform(() => onmove?.(1))}>Move later</button>
          {/if}
          {#if onremove}<button type="button" class="remove" {disabled} onclick={() => perform(onremove)}>Remove</button>{/if}
        </div>
      </details>
    {/if}
  {/snippet}
  {#if scopeMismatch}<p role="alert">Load this panel’s saved time range to display its data.</p>
  {:else if errors.length}<p role="alert">{errors.join(' ')}</p>
  {:else if model}
    <MetricChartPreview {model} bind:value={() => display, changeConfig} title={panel.title} source={panel.source ?? dataset.source} showTitle={false}/>
  {/if}
</Panel>

<style>
  .panel-menu {position:relative;font-size:var(--font-size-ui);}
  summary {cursor:pointer;padding:var(--space-2);border:1px solid var(--line);border-radius:var(--control-radius);color:var(--ink);}
  summary:focus-visible {outline:2px solid var(--theme-chart-accent);outline-offset:3px;}
  .menu-items {position:absolute;inset-inline-end:0;top:100%;z-index:5;display:grid;gap:var(--space-1);min-width:160px;padding:var(--space-2);background:var(--surface);border:1px solid var(--line);border-radius:var(--radius);box-shadow:var(--shadow);}
  .menu-items button {text-align:start;}
  .remove,p[role='alert'] {color:var(--theme-danger);}
</style>
