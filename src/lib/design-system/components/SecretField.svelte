<script lang="ts">
  import TextField from './TextField.svelte';
  let {name,label='API token',value=$bindable(''),hint='',readonly=false,disabled=false,placeholder='No token available'}:
    {name?:string;label?:string;value?:string;hint?:string;readonly?:boolean;disabled?:boolean;placeholder?:string}=$props();
</script>
<TextField {name} {label} bind:value type="password" revealable hideOnValueChange disableRevealWhenEmpty
  {hint} {readonly} {disabled} {placeholder} autocomplete="off" copyable/>
