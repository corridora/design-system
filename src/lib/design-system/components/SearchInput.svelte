<script lang="ts">
 import Icon from './Icon.svelte';
 let {value=$bindable(''),placeholder='Search…',label='Search',name,maxlength,debounceMs=0,onSearch=()=>{}}:{value?:string;placeholder?:string;label?:string;/** Submit the query with a surrounding GET form. */name?:string;maxlength?:number;debounceMs?:number;onSearch?:(value:string)=>void}=$props();
 let timer:ReturnType<typeof setTimeout> | undefined;
 function changed(){clearTimeout(timer);timer=setTimeout(()=>onSearch(value),debounceMs)}
</script>
<div class="search-input"><Icon name="search" size={16}/><input type="search" aria-label={label} {name} {maxlength} {placeholder} bind:value oninput={changed}/>{#if value}<button type="button" aria-label="Clear search" onclick={()=>{value='';clearTimeout(timer);onSearch('')}}>×</button>{/if}</div>

<style>
  input::-webkit-search-cancel-button {
    display: none;
  }
</style>
