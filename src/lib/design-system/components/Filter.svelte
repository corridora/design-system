<script lang="ts">
  import type { ComboboxOption } from '../combobox.js';
  import CheckboxField from './CheckboxField.svelte';
  import Combobox from './Combobox.svelte';
  import TextField from './TextField.svelte';
  import {useRequestActivity,WAIT_FOR_DATA} from '../request-activity.svelte.js';
  const activity=useRequestActivity();

  let {
    id,
    name,
    label,
    type = 'input',
    inputType = 'text',
    value = $bindable(''),
    checked = $bindable(false),
    options = [],
    placeholder = '',
    hint = '',
    error = '',
    disabled = false,
    required = false,
    showLabel = true,
    clearable = false,
    currentLabel,
    onchange,
    oncommit,
    onCheckedChange,
    backendControl = false,
  }: {
    id?: string;
    name?: string;
    label: string;
    type?: 'input' | 'checkbox' | 'combobox';
    inputType?: 'text' | 'search' | 'email' | 'url' | 'tel';
    value?: string;
    checked?: boolean;
    options?: ComboboxOption[];
    placeholder?: string;
    hint?: string;
    error?: string;
    disabled?: boolean;
    required?: boolean;
    showLabel?: boolean;
    clearable?: boolean;
    currentLabel?: string;
    onchange?: (value: string) => void;
    /** Add a text filter on Enter, then clear the draft input. */
    oncommit?: (value: string) => void;
    onCheckedChange?: (checked: boolean) => void;
    backendControl?: boolean;
  } = $props();
  const uid = $props.id();
  const inputId = $derived(id ?? uid);
  function commit(event: KeyboardEvent) {
    if (!oncommit || event.key !== 'Enter' || event.isComposing) return;
    event.preventDefault();
    if (event.repeat || disabled || backendControl && activity?.busy) return;
    const next = (event.currentTarget as HTMLInputElement).value.trim();
    if (!next) return;
    oncommit(next);
    value = '';
    onchange?.('');
  }
</script>

<div class="filter" data-backend-control={backendControl?true:undefined} title={backendControl && activity?.busy?WAIT_FOR_DATA:undefined} class:filter-checkbox={type === 'checkbox'} class:filter-search={inputType === 'search'} class:hide-label={!showLabel}>
  {#if type === 'checkbox'}
    <CheckboxField id={inputId} {name} {label} bind:checked {hint} {error} {disabled} {required} onchange={onCheckedChange}/>
  {:else if type === 'combobox'}
    <Combobox id={inputId} {name} {label} {showLabel} bind:value {options} {placeholder} disabled={disabled || backendControl && !!activity?.busy}
      {required} {clearable} {currentLabel} {onchange} invalid={!!error}
      describedBy={[hint ? `${inputId}-hint` : '', error ? `${inputId}-error` : ''].filter(Boolean).join(' ') || undefined}/>
    {#if hint}<small id={`${inputId}-hint`}>{hint}</small>{/if}
    {#if error}<small id={`${inputId}-error`} class="filter-error" role="alert">{error}</small>{/if}
  {:else}
    <TextField id={inputId} {name} {label} type={inputType} bind:value {placeholder} {hint} {error}
      {disabled} {required} oninput={onchange} onkeydown={commit}/>
  {/if}
</div>

<style>
  .filter {
    flex: 1 1 160px;
    min-width: 0;
  }
  .filter-search {
    flex-basis: 220px;
  }
  .filter-checkbox {
    flex: 0 1 auto;
  }
  .hide-label :global(.form-field > label) {
    position: absolute;
    width: 1px;
    height: 1px;
    padding: 0;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
  .hide-label :global(.form-field) {
    gap: 0;
  }
  small {
    display: block;
    margin-top: 5px;
    color: var(--muted);
    font-size: var(--font-size-nested);
    line-height: var(--line-height-meta);
  }
  .filter-error {
    color: var(--danger);
  }
</style>
