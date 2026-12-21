<script lang="ts">
  import CheckboxField from './CheckboxField.svelte';
  import TextField from './TextField.svelte';
  import Combobox from './Combobox.svelte';
  import { metricChartFormulaError, metricChartFormulaInputs, metricChartFormulaInputErrors,
    type MetricChartConfig, type MetricChartDefinition, type MetricChartFormulaInput } from '../metric-chart';
  let { value = $bindable<MetricChartConfig>(), metrics = [], disabled = false }: {
    value: MetricChartConfig; metrics?: MetricChartDefinition[]; disabled?: boolean;
  } = $props();
  const inputs = $derived(metricChartFormulaInputs(value));
  const inputErrors = $derived(value.formula.enabled ? metricChartFormulaInputErrors(inputs) : []);
  const error = $derived(value.formula.enabled ? metricChartFormulaError(value.formula.expression,inputs) : '');
  const options = $derived(metrics.map(metric => ({value:metric.name,label:metric.label ? `${metric.label} · ${metric.name}` : metric.name,
    searchText:`${metric.name} ${metric.label ?? ''} ${metric.description ?? ''}`})));
  function updateInput(index: number, patch: Partial<MetricChartFormulaInput>) {
    if (disabled) return;
    const previous = inputs[index], next = {...previous,...patch};
    let expression = value.formula.expression;
    if (patch.alias && /^[A-Za-z_][A-Za-z0-9_]{0,31}$/.test(next.alias) && previous.alias &&
      !inputs.some((input,position) => position !== index && input.alias === next.alias)) {
      expression = expression.replace(/[A-Za-z_][A-Za-z0-9_]*/g,token => token === previous.alias ? next.alias : token);
    }
    value = {...value,formula:{...value.formula,expression,inputs:inputs.map((input,position) => position === index ? next : {...input})}};
  }
  function addInput() {
    if (disabled || inputs.length >= 12) return;
    const alias = Array.from({length:12},(_,index) => String.fromCharCode(65+index)).find(alias => !inputs.some(input => input.alias === alias))!;
    value = {...value,formula:{...value.formula,inputs:[...inputs.map(input => ({...input})),{metric:'',alias}]}};
  }
</script>

<div class="metric-formula-controls">
  <CheckboxField label="Add a calculated series" checked={value.formula.enabled} {disabled}
    onchange={enabled => value = {...value,formula:{...value.formula,enabled,inputs:inputs.map(input => ({...input}))}}}/>
  {#if value.formula.enabled}
    <div class="input-list" role="group" aria-label="Computed metric inputs">
      {#each inputs as input,index (index)}
        <div class="input-row">
          <Combobox label={`Input metric ${index+1}`} value={input.metric} currentLabel={input.metric} {options} allowCustom commitOnBlur blurDelay={0} maxlength={256} {disabled}
            placeholder="Choose or enter an exact metric name…" onchange={metric => updateInput(index,{metric:metric.trim()})}/>
          <TextField label={`Alias ${index+1}`} value={input.alias} {disabled} maxlength={32} placeholder="requests"
            oninput={alias => updateInput(index,{alias})}/>
          <button type="button" {disabled} aria-label={`Remove computed input ${index+1}`} onclick={() => value = {...value,formula:{...value.formula,inputs:inputs.filter((_,position) => position !== index)}}}>Remove</button>
        </div>
        {#if input.metric && !metrics.some(metric => metric.name === input.metric)}
          <p class="input-note">{input.metric} is outside the loaded catalog. The result uses its matching observations when available; missing data stays a gap.</p>
        {/if}
      {/each}
      <button type="button" disabled={disabled || inputs.length >= 12} onclick={addInput}>Add formula input</button>
    </div>
    <p>Choose any available metric or enter its exact name and press Enter. Inputs do not need to appear in the chart’s metric list. Use their aliases in the formula.</p>
    {#each inputErrors as message}<p class="error" role="alert">{message}</p>{/each}
    <div class="formula-fields">
      <TextField label="Formula" value={value.formula.expression} {disabled} {error} placeholder="errors / requests * 100" maxlength={256}
        oninput={expression => value = { ...value, formula: { ...value.formula, expression } }}/>
      <TextField label="Computed metric alias" value={value.formula.label} {disabled} maxlength={100}
        oninput={label => value = { ...value, formula: { ...value.formula, label } }}/>
      <TextField label="Result unit" value={value.formula.unit} {disabled} placeholder="%" maxlength={24}
        oninput={unit => value = { ...value, formula: { ...value.formula, unit } }}/>
    </div>
    <p>Aliases are case-sensitive. Inputs use the same group, filters, aggregation, and time bucket. Use +, −, *, /, and parentheses. Missing inputs or division by zero leave a gap.</p>
  {/if}
</div>

<style>
  .metric-formula-controls,.input-list {display:grid;gap:12px;min-width:0;}
  .input-row {display:grid;grid-template-columns:minmax(0,2fr) minmax(0,1fr) auto;align-items:end;gap:12px;}
  .formula-fields {display:grid;grid-template-columns:minmax(0,2fr) minmax(0,1fr) minmax(0,1fr);gap:12px;}
  .input-list > button {justify-self:start;}
  p {margin:0;color:var(--muted);font-size:var(--font-size-meta);overflow-wrap:anywhere;}
  .error {color:var(--theme-danger);}
  @media(max-width:640px) {.formula-fields,.input-row {grid-template-columns:minmax(0,1fr);}.input-row > button {justify-self:start;}}
</style>
