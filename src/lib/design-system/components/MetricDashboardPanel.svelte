<script lang="ts">
  import { untrack } from 'svelte';
  import Panel from './Panel.svelte';
  import Combobox from './Combobox.svelte';
  import type { ComboboxOption } from '../combobox';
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
  const scopeMismatch = $derived(panel.config.timeRange === undefined && (panel.from !== dataset.from || panel.to !== dataset.to));
  const model = $derived(errors.length || scopeMismatch ? null : prepareMetricChart(dataset,panel.config));
  let display = $state(untrack(() => copyMetricChartConfig(panel.config)));
  let action = $state('');
  const actionOptions = $derived<ComboboxOption[]>([
    ...(onduplicate ? [{value:'duplicate',label:'Duplicate'}] : []),
    ...(onresize ? [{value:'resize',label:panel.width === 'half' ? 'Full width' : 'Half width'}] : []),
    ...(onmove ? [{value:'earlier',label:'Move earlier',disabled:first},{value:'later',label:'Move later',disabled:last}] : []),
    ...(onremove ? [{value:'remove',label:'Remove'}] : []),
  ]);
  $effect(() => { display = copyMetricChartConfig(panel.config); });
  function perform(selected: string) {
    action = '';
    if (disabled || !editable || !actionOptions.some(option => option.value === selected && !option.disabled)) return;
    if (selected === 'duplicate') onduplicate?.();
    else if (selected === 'resize') onresize?.(panel.width === 'half' ? 'full' : 'half');
    else if (selected === 'earlier') onmove?.(-1);
    else if (selected === 'later') onmove?.(1);
    else if (selected === 'remove') onremove?.();
  }
  function changeConfig(next: MetricChartConfig) {
    display = next;
    if (editable && !disabled) onconfigchange?.(copyMetricChartConfig(next));
  }
</script>

<Panel title={panel.title} ariaLabel={`Dashboard panel: ${panel.title}`}>
  {#snippet actions()}
    {#if editable}
      <div class="panel-controls">
        {#if onedit}<button type="button" class="btn-secondary btn-sm" {disabled} aria-label={`Edit ${panel.title}`} onclick={onedit}>Edit</button>{/if}
        {#if actionOptions.length}
          <div class="action-selector">
            <Combobox label={`Actions for ${panel.title}`} showLabel={false} compact {disabled} bind:value={action} currentLabel="Actions"
              options={actionOptions} listLabel={`Panel actions for ${panel.title}`} onchange={perform}/>
          </div>
        {/if}
      </div>
    {/if}
  {/snippet}
  {#if scopeMismatch}<p role="alert">Load this panel’s saved time range to display its data.</p>
  {:else if errors.length}<p role="alert">{errors.join(' ')}</p>
  {:else if model}
    <MetricChartPreview {model} bind:value={() => display, changeConfig} title={panel.title} source={panel.source ?? dataset.source} showTitle={false}/>
  {/if}
</Panel>

<style>
  .panel-controls {display:flex;align-items:center;flex-wrap:wrap;gap:var(--space-2);}
  .action-selector {width:9rem;max-width:100%;}
  p[role='alert'] {color:var(--theme-danger);}
</style>
