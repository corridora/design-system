<script lang="ts">
  import CheckboxField from './CheckboxField.svelte';
  import TextField from './TextField.svelte';
  import { metricChartFormulaError, type MetricChartConfig } from '../metric-chart';
  let { value = $bindable<MetricChartConfig>(), disabled = false }: { value: MetricChartConfig; disabled?: boolean } = $props();
  const error = $derived(value.formula.enabled ? metricChartFormulaError(value.formula.expression,value.metrics.length) : '');
</script>

<div class="metric-formula-controls">
  <CheckboxField label="Add a calculated series" checked={value.formula.enabled} {disabled}
    onchange={enabled => value = { ...value, formula: { ...value.formula, enabled } }}/>
  {#if value.formula.enabled}
    <div class="formula-fields">
      <TextField label="Formula" value={value.formula.expression} {disabled} {error} placeholder="A / B * 100" maxlength={256}
        oninput={expression => value = { ...value, formula: { ...value.formula, expression } }}/>
      <TextField label="Series label" value={value.formula.label} {disabled} maxlength={100}
        oninput={label => value = { ...value, formula: { ...value.formula, label } }}/>
      <TextField label="Result unit" value={value.formula.unit} {disabled} placeholder="%" maxlength={24}
        oninput={unit => value = { ...value, formula: { ...value.formula, unit } }}/>
    </div>
    <div class="references" aria-label="Formula metric references">
      {#each value.metrics as metric,index}<span><b>{String.fromCharCode(65+index)}</b> = {metric}</span>{/each}
    </div>
    <p>Inputs use the same group and time bucket. Use +, −, *, /, and parentheses. Missing inputs or division by zero leave a gap.</p>
  {/if}
</div>

<style>
  .metric-formula-controls {display:grid;gap:12px;min-width:0;}
  .formula-fields {display:grid;grid-template-columns:minmax(0,2fr) minmax(0,1fr) minmax(0,1fr);gap:12px;}
  .references {display:flex;flex-wrap:wrap;gap:8px 20px;}
  .references span,p {color:var(--muted);font-size:var(--font-size-meta);overflow-wrap:anywhere;}
  .references b {color:var(--theme-chart-accent);font-family:var(--font-mono);}
  p {margin:0;}
  @media(max-width:640px) {.formula-fields {grid-template-columns:minmax(0,1fr);}}
</style>
