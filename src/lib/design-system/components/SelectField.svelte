<script lang="ts">
  import type { ComboboxOption } from '../combobox.js';
  import FormField from './FormField.svelte';import Combobox from './Combobox.svelte';
  let {id,name,label,value=$bindable(''),options,hint='',hintDisplay='inline',error='',required=false,disabled=false,clearable=false,placeholder='Choose a value',onchange}:
    {id?:string;name?:string;label:string;value?:string;options:ComboboxOption[];hint?:string;hintDisplay?:'inline'|'tooltip';error?:string;required?:boolean;disabled?:boolean;clearable?:boolean;placeholder?:string;onchange?:(value:string)=>void}=$props();
  const uid=$props.id();const inputId=$derived(id??uid);
</script>
<FormField id={inputId} {label} {hint} {hintDisplay} {error} {required}><Combobox id={inputId} {name} {label} showLabel={false} bind:value {options} {required} {disabled} {clearable} {placeholder} {onchange}
  describedBy={[hint?`${inputId}-hint`:'',error?`${inputId}-error`:''].filter(Boolean).join(' ')||undefined} invalid={!!error}/></FormField>
