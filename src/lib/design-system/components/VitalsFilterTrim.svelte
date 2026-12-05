<script lang="ts">
  import type { FilterCondition } from '../filter-state';
  import ButtonGroup from './ButtonGroup.svelte';

  let { metric = $bindable<'lcp' | 'inp' | 'cls'>('lcp'),
    operator = $bindable<'eq' | 'neq'>('eq'),
    bucket = $bindable<'good' | 'needs_improvement' | 'bad'>('good'),
    conditions = [], disabled = false, layout = 'inline', onadd }: {
    metric?: 'lcp' | 'inp' | 'cls';
    operator?: 'eq' | 'neq';
    bucket?: 'good' | 'needs_improvement' | 'bad';
    conditions?: FilterCondition[];
    disabled?: boolean;
    layout?: 'inline' | 'row';
    onadd?: (condition: FilterCondition) => void;
  } = $props();
  const id = $props.id();
  const duplicate = $derived(conditions.some(condition =>
    condition.key === metric && condition.operator === operator && condition.value === bucket));
  function add() {
    if (disabled || duplicate) return;
    onadd?.({ key: metric, operator, value: bucket });
  }
</script>

<fieldset {disabled} class="vitals-filter-trim" class:filter-row={layout === 'row'}>
  <legend class="sr-only">Core Web Vitals trim</legend>
  <span class="row-label" aria-hidden="true">Trim</span>
  <div class="trim-controls">
    <div class="trim-select">
      <label class="sr-only" for={`${id}-metric`}>CWV metric</label>
      <select id={`${id}-metric`} bind:value={metric}>
        <option value="lcp">LCP</option>
        <option value="inp">INP</option>
        <option value="cls">CLS</option>
      </select>
    </div>
    <fieldset class="operator-group">
      <legend class="sr-only">CWV operator</legend>
      <label class="radio-label"><input type="radio" name={`${id}-operator`} value="eq" bind:group={operator}/>Is</label>
      <label class="radio-label"><input type="radio" name={`${id}-operator`} value="neq" bind:group={operator}/>Is not</label>
    </fieldset>
    <div class="trim-select">
      <label class="sr-only" for={`${id}-bucket`}>CWV score bucket</label>
      <select id={`${id}-bucket`} bind:value={bucket}>
        <option value="good">Good</option>
        <option value="needs_improvement">Needs Improvement</option>
        <option value="bad">Bad</option>
      </select>
    </div>
  </div>
  <ButtonGroup label="CWV trim actions" align="start">
    <button type="button" aria-label="Add CWV trim" disabled={disabled || duplicate} onclick={add}>Add</button>
  </ButtonGroup>
</fieldset>

<style>
  .vitals-filter-trim {display:grid;grid-template-columns:max-content minmax(max-content,1fr) auto;align-items:start;gap:12px;min-width:0;margin:0;padding:0;border:0;}
  .vitals-filter-trim:not(.filter-row) {overflow-x:auto;}
  .filter-row {grid-template-columns:var(--filter-row-label-width,64px) minmax(max-content,1fr) auto;}
  .row-label {display:flex;align-items:center;min-height:var(--control-height,32px);color:var(--ink);font-size:11px;}
  .trim-controls {display:flex;align-items:start;gap:12px;width:max-content;}
  .filter-row .trim-controls {display:grid;grid-template-columns:repeat(3,var(--filter-priority-width));column-gap:var(--filter-priority-gap);}
  .trim-select {width:var(--filter-key-width,144px);}
  select {box-sizing:border-box;width:100%;min-height:var(--control-height,32px);padding:var(--control-padding-block) var(--control-padding-inline);border:1px solid var(--control-border);border-radius:var(--control-radius);background:var(--surface);color:var(--ink);font:inherit;font-size:11px;}
  .operator-group {display:flex;align-items:center;gap:16px;min-height:var(--control-height,32px);margin:0;padding:0;border:0;}
  .radio-label {display:inline-flex;align-items:center;gap:6px;min-height:0;color:var(--ink);font-size:11px;white-space:nowrap;}
  input[type='radio'] {width:14px;height:14px;margin:0;accent-color:var(--button-primary-bg);}
  select:focus-visible,input:focus-visible {outline:2px solid var(--focus);outline-offset:2px;}
</style>
