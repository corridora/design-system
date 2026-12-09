<script module lang="ts">
  export interface DestinationHeaderRow {
    key: string;
    value: string;
    sensitive: boolean;
    valueMode: 'keep' | 'replace';
  }
</script>

<script lang="ts">
  import TextField from './TextField.svelte';
  import CheckboxField from './CheckboxField.svelte';
  import SelectField from './SelectField.svelte';
  import ButtonGroup from './ButtonGroup.svelte';
  import Icon from './Icon.svelte';

  let {
    rows = $bindable([]),
    label = 'Destination headers',
    hint = '',
    disabled = false,
    maxHeaders = 32,
  }: {
    rows?: DestinationHeaderRow[];
    label?: string;
    hint?: string;
    disabled?: boolean;
    maxHeaders?: number;
  } = $props();
  const uid = $props.id();
</script>

<div class="headers" role="group" aria-label={label} aria-describedby={hint ? `${uid}-hint` : undefined}>
  {#if hint}<p id={`${uid}-hint`}>{hint}</p>{/if}
  {#each rows as row, index}
    <div class="header-row">
      <div class="header-name">
        <button type="button" class="remove-header" aria-label={`Remove header ${index + 1}`} title={`Remove header ${index + 1}`}
          {disabled} onclick={()=>rows=rows.filter((_,position)=>position !== index)}><Icon name="close" size={12}/></button>
        <TextField label={`Header ${index + 1} name`} showLabel={false} placeholder="Header name" bind:value={row.key} maxlength={128} disabled={disabled || row.valueMode === 'keep'}/>
      </div>
      <TextField label={`Header ${index + 1} value`} showLabel={false} type={row.sensitive ? 'password' : 'text'} bind:value={row.value}
        disabled={disabled || row.valueMode === 'keep'} maxlength={8192} autocomplete="off" placeholder="Header Value"/>
      <CheckboxField label="Sensitive" bind:checked={row.sensitive} disabled={disabled || row.valueMode === 'keep'}/>
      {#if row.valueMode === 'keep'}
        <SelectField label={`Header ${index + 1} stored value`} value="keep" options={[{value:'keep',label:'Keep stored value'},{value:'replace',label:'Replace stored value'}]}
          {disabled} onchange={value=>{if(value === 'replace') {row.valueMode='replace';row.value='';}}}/>
      {/if}
    </div>
  {/each}
  <ButtonGroup label="Header controls" align="start"><button type="button" class="btn-secondary" disabled={disabled || rows.length >= maxHeaders}
    onclick={()=>rows=[...rows,{key:'',value:'',sensitive:false,valueMode:'replace'}]}>Add header</button></ButtonGroup>
</div>

<style>
  .headers { display: grid; gap: var(--space-3); }
  .header-row { display: grid; grid-template-columns: minmax(0,1fr) minmax(0,2fr) auto; align-items: end; gap: var(--space-3); padding: var(--space-3); border: 1px solid var(--line); border-radius: var(--control-radius); }
  .header-name { display: grid; grid-template-columns: 24px minmax(0,1fr); align-items: end; gap: var(--space-2); min-width: 0; }
  .remove-header { display: grid; place-items: center; width: 24px; height: var(--control-height); padding: 0; border: 0; border-radius: var(--control-radius); background: transparent; color: var(--theme-danger); cursor: pointer; }
  .remove-header:hover:not(:disabled) { background: var(--danger-bg); }
  .remove-header:focus-visible { outline: 2px solid var(--focus); outline-offset: 1px; }
  .remove-header:disabled { cursor: default; }
  p { margin: 0; color: var(--muted); font-size: var(--font-size-ui); }
  @media (max-width: 700px) { .header-row { grid-template-columns: 1fr; align-items: start; } }
</style>
