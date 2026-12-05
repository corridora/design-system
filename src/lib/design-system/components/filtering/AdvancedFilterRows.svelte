<script lang="ts">
  import { tick } from 'svelte';
  import type { FilterMetric, FilterTrimRange } from '../../filter-state';
  import Combobox from '../Combobox.svelte';
  import Icon from '../Icon.svelte';

  let { metrics, trims, disabled = false, onchange }: {
    metrics: FilterMetric[];
    trims: FilterTrimRange[];
    disabled?: boolean;
    onchange: (trims: FilterTrimRange[]) => void;
  } = $props();

  let rows = $state<HTMLDivElement>();
  let picker = $state<HTMLInputElement>();
  let selectedMetric = $state('');
  const names = $derived(new Map(metrics.map(metric => [metric.key, metric.label ?? metric.key])));
  const available = $derived(metrics
    .filter(metric => !trims.some(trim => trim.metric === metric.key))
    .map(metric => ({ value: metric.key, label: metric.label ?? metric.key })));

  function focusMinimum(metric: string) {
    rows?.querySelector<HTMLInputElement>(`[data-minimum-for="${CSS.escape(metric)}"]`)?.focus();
  }

  async function add(metric: string) {
    selectedMetric = '';
    if (disabled || !available.some(option => option.value === metric)) return;
    onchange([...trims, { metric }]);
    await tick();
    focusMinimum(metric);
  }

  function updateBound(metric: string, bound: 'min' | 'max', value: number | undefined) {
    if (disabled) return;
    onchange(trims.map(trim => trim.metric === metric ? { ...trim, [bound]: value } : trim));
  }

  async function remove(index: number) {
    if (disabled) return;
    const remaining = trims.filter((_, position) => position !== index);
    onchange(remaining);
    await tick();
    const next = remaining[index] ?? remaining.at(-1);
    if (next) focusMinimum(next.metric);
    else picker?.focus();
  }
</script>

<div class="advanced-rows" bind:this={rows}>
  {#each trims as trim, index (trim.metric)}
    {@const label = names.get(trim.metric) ?? trim.metric}
    <div class="condition-row" role="group" aria-label={label}>
      <span class="metric" title={label}>{label}</span>
      <span class="operator">Range</span>
      <div class="bounds">
        <input type="number" step="any" aria-label="Minimum" placeholder="Min"
          data-minimum-for={trim.metric} {disabled}
          bind:value={() => trim.min, value => updateBound(trim.metric, 'min', value)} />
        <input type="number" step="any" aria-label="Maximum" placeholder="Max"
          {disabled} bind:value={() => trim.max, value => updateBound(trim.metric, 'max', value)} />
      </div>
      <button type="button" class="remove" aria-label={`Remove ${label} filter`} {disabled}
        onclick={() => { void remove(index); }}>
        <Icon name="close" size={14}/>
      </button>
    </div>
  {/each}
  {#if available.length}
    <div class="add-filter">
      <Combobox label="Add filter" showLabel={false} placeholder="Add filter"
        options={available} bind:value={selectedMetric} bind:element={picker}
        {disabled} compact onchange={add}/>
    </div>
  {/if}
</div>

<style>
  .advanced-rows {
    display: grid;
    gap: var(--space-2);
    min-width: 0;
    container-type: inline-size;
  }
  .condition-row {
    display: grid;
    grid-template-columns: minmax(0, 2fr) auto minmax(0, 3fr) auto;
    align-items: stretch;
    width: 100%;
    box-sizing: border-box;
    min-height: var(--control-height-sm);
    border: var(--control-border-width) solid var(--control-border);
    border-radius: var(--control-radius);
    background: var(--surface);
    font-size: var(--font-size-ui);
    line-height: var(--line-height-ui);
  }
  .metric, .operator {
    align-content: center;
    padding-inline: var(--space-2);
    white-space: nowrap;
  }
  .metric {
    overflow: hidden;
    text-overflow: ellipsis;
    font-weight: var(--font-weight-label);
    background: var(--surface-sunken);
    border-start-start-radius: inherit;
    border-end-start-radius: inherit;
  }
  .operator {
    border-inline-start: var(--control-border-width) solid var(--line);
    color: var(--muted);
  }
  .bounds {
    --bound-height: calc(var(--control-height-sm) - 2 * var(--control-border-width));
    --bound-divider: var(--control-border-width) solid var(--line);
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    border-inline-start: var(--bound-divider);
  }
  .bounds input[type="number"] {
    --control-height: var(--bound-height);
    --control-border-width: 0px;
    --control-radius: 0;
    appearance: textfield;
    height: var(--bound-height);
    min-height: 0;
    border: 0;
    border-radius: 0;
    padding-inline: var(--space-2);
    background: transparent;
    box-shadow: none;
    font-size: inherit;
    line-height: inherit;
  }
  .bounds input + input {
    border-inline-start: var(--bound-divider);
  }
  .bounds input::-webkit-inner-spin-button,
  .bounds input::-webkit-outer-spin-button {
    appearance: none;
  }
  .remove {
    display: grid;
    place-items: center;
    width: var(--control-height-sm);
    border: 0;
    border-inline-start: var(--control-border-width) solid var(--line);
    border-start-end-radius: inherit;
    border-end-end-radius: inherit;
    padding: 0;
    background: transparent;
    color: var(--muted);
    cursor: pointer;
  }
  .remove:hover:not(:disabled) { background: var(--button-hover-bg); color: var(--ink); }
  .remove:disabled { opacity: var(--control-disabled-opacity); cursor: not-allowed; }
  .bounds input[type="number"]:focus-visible, .remove:focus-visible {
    outline: var(--control-focus-outline);
    outline-offset: -2px;
    box-shadow: none;
  }
  .add-filter { width: min(100%, 10rem); }

  @container (max-width: 18rem) {
    .condition-row {
      grid-template-columns: minmax(0, 1fr) auto auto;
      grid-template-areas:
        "metric operator remove"
        "bounds bounds bounds";
    }
    .metric {
      grid-area: metric;
      border-end-start-radius: 0;
    }
    .operator { grid-area: operator; }
    .remove {
      grid-area: remove;
      border-end-end-radius: 0;
    }
    .bounds {
      grid-area: bounds;
      border-inline-start: 0;
      border-block-start: var(--bound-divider);
    }
  }

  @container (max-width: 10rem) {
    .condition-row {
      grid-template-columns: minmax(0, 1fr) auto;
      grid-template-areas:
        "metric remove"
        "bounds bounds";
    }
    .operator { display: none; }
  }
</style>
