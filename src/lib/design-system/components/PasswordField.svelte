<script lang="ts">
  import TextField from './TextField.svelte';
  let {name='password',label='Password',value=$bindable(''),autocomplete='current-password',minlength,required=true,disabled=false,error='',hint=''}:
    {name?:string;label?:string;value?:string;autocomplete?:'current-password'|'new-password';minlength?:number;required?:boolean;disabled?:boolean;error?:string;hint?:string}=$props();
</script>
<TextField {name} {label} bind:value type="password" revealable
  {autocomplete} {minlength} {required} {disabled} {error} {hint}/>
