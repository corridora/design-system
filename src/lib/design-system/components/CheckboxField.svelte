<script lang="ts">
  import Tooltip from './Tooltip.svelte';
  let { id,name,label,checked=$bindable(false),value='1',hint='',hintDisplay='inline',error='',disabled=false,required=false,variant='checkbox',onchange }:
    {id?:string;name?:string;label:string;checked?:boolean;value?:string;hint?:string;hintDisplay?:'inline'|'tooltip';error?:string;disabled?:boolean;required?:boolean;variant?:'checkbox'|'switch';onchange?:(checked:boolean)=>void}=$props();
  const uid=$props.id();const inputId=$derived(id??uid);
</script>
<div class="checkbox-field"><div class="label-row" class:with-help={hintDisplay === 'tooltip' && !!hint}><label for={inputId}><input id={inputId} {name} type="checkbox" {value} bind:checked {disabled} {required} onchange={(event)=>onchange?.(event.currentTarget.checked)} role={variant==='switch'?'switch':undefined}
  aria-invalid={!!error||undefined} aria-describedby={hint||error?`${inputId}-description`:undefined}/><span>{label}</span></label>
  {#if hint && hintDisplay === 'tooltip'}<sup class="hint-help"><Tooltip content={hint} label={`About ${label}`}/></sup>{/if}</div>
  {#if hint||error}<small id={`${inputId}-description`} class:sr-only={!error && hintDisplay === 'tooltip'} class:error={!!error} role={error?'alert':undefined}>{error||hint}</small>{/if}</div>
<style>
  /* Brand Pack V4 .check / .switch. */
  .checkbox-field {
    display: grid;
    gap: var(--space-1);
    font-size: var(--font-size-control);
    line-height: var(--line-height-control);
    color: var(--ink);
  }
  .label-row { display: contents; }
  .label-row.with-help { display: flex; align-items: flex-start; gap: var(--space-1); min-width: 0; }
  .hint-help {
    position: relative;
    top: -0.25em;
    display: inline-flex;
    flex-shrink: 0;
    font-size: inherit;
    line-height: 1;
  }
  label {
    display: flex;
    align-items: flex-start;
    gap: var(--check-gap);
    cursor: pointer;
    font-size: var(--font-size-control);
    font-weight: var(--font-weight-normal);
    line-height: var(--line-height-control);
  }
  input {
    appearance: none;
    display: inline-grid;
    place-items: center;
    box-sizing: border-box;
    margin: calc((var(--line-height-control) - var(--check-size)) / 2) 0 0;
    width: var(--check-size);
    height: var(--check-size);
    flex-shrink: 0;
    border: var(--control-border-width) solid var(--control-border);
    border-radius: var(--check-radius);
    background: var(--surface);
    cursor: pointer;
    transition: background-color var(--duration-fast) var(--ease), border-color var(--duration-fast) var(--ease);
  }
  input:checked {
    background: var(--button-primary-bg);
    border-color: var(--button-primary-bg);
  }
  input:not([role="switch"]):checked::after {
    content: "";
    width: var(--check-mark-width);
    height: var(--check-mark-height);
    border: 2px solid var(--button-primary-ink);
    border-top: 0;
    border-right: 0;
    transform: translateY(-1px) rotate(-45deg);
  }
  input:focus-visible {
    outline: var(--control-focus-outline);
    outline-offset: var(--control-focus-offset);
  }
  input:disabled {
    opacity: var(--control-disabled-opacity);
    cursor: not-allowed;
  }
  label:has(input:disabled) {
    color: var(--muted);
    cursor: not-allowed;
  }
  small {
    display: block;
    margin-left: calc(var(--check-size) + var(--check-gap));
    color: var(--muted);
    font-size: var(--font-size-nested);
    line-height: var(--line-height-meta);
  }
  .error {
    color: var(--danger);
  }
  input[role="switch"] {
    display: block;
    position: relative;
    width: var(--switch-width);
    height: var(--switch-height);
    margin-top: 0;
    border: 0;
    border-radius: var(--radius-full);
    background: var(--switch-track-off);
    transition: background-color var(--duration) var(--ease);
  }
  label:has(input[role="switch"]) {
    align-items: center;
  }
  input[role="switch"]::after {
    content: "";
    position: absolute;
    left: var(--switch-thumb-inset);
    top: var(--switch-thumb-inset);
    width: var(--switch-thumb-size);
    height: var(--switch-thumb-size);
    border-radius: var(--radius-full);
    background: var(--switch-thumb-bg);
    box-shadow: var(--shadow-sm);
    transition: transform var(--duration) var(--ease);
  }
  input[role="switch"]:checked {
    background: var(--button-primary-bg);
  }
  input[role="switch"]:checked::after {
    transform: translateX(calc(var(--switch-width) - var(--switch-thumb-size) - var(--switch-thumb-inset) * 2));
  }
  @media (prefers-reduced-motion: reduce) {
    input,
    input[role="switch"]::after {
      transition: none;
    }
  }
</style>
