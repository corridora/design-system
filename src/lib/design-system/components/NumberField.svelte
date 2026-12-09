<script lang="ts">
  import FormField from './FormField.svelte';
  let { id,name,label,value=$bindable<number|undefined>(),min,max,step=1,unit='',hint='',hintDisplay='inline',error='',required=false,disabled=false,readonly=false }:
    {id?:string;name?:string;label:string;value?:number;min?:number;max?:number;step?:number|'any';unit?:string;hint?:string;hintDisplay?:'inline'|'tooltip';error?:string;required?:boolean;disabled?:boolean;readonly?:boolean}=$props();
  const uid=$props.id();const inputId=$derived(id??uid);
</script>
<FormField id={inputId} {label} {hint} {hintDisplay} {error} {required}><div class="number-control"><input id={inputId} {name} type="number" bind:value {min} {max} {step} {required} {disabled} {readonly} aria-invalid={!!error||undefined}
  aria-describedby={[hint?`${inputId}-hint`:'',error?`${inputId}-error`:'',unit?`${inputId}-unit`:''].filter(Boolean).join(' ')||undefined}/>{#if unit}<span id={`${inputId}-unit`}>{unit}</span>{/if}</div></FormField>
<style>
  .number-control {
    display: flex;
    align-items: center;
    gap: var(--space-2);
  }
  .number-control input {
    flex: 1;
    max-width: 180px;
  }
  span {
    font-size: var(--font-size-nested);
    color: var(--muted);
  }
</style>
