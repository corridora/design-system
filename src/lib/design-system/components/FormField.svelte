<script lang="ts">
  import type { Snippet } from "svelte";
  let {
    id,
    label,
    showLabel = true,
    hint = "",
    error = "",
    required = false,
    children,
  }: {
    id: string;
    label: string;
    showLabel?: boolean;
    hint?: string;
    error?: string;
    required?: boolean;
    children: Snippet;
  } = $props();
</script>

<div class="form-field" class:invalid={!!error}>
  {#if label}<label for={id} class:sr-only={!showLabel}
    >{label}{#if required}<span aria-hidden="true"> *</span>{/if}</label
  >{/if}{@render children()}
  {#if hint}<small id={`${id}-hint`}>{hint}</small>{/if}{#if error}<small
      id={`${id}-error`}
      class="field-error"
      role="alert">{error}</small
    >{/if}
</div>

<style>
  .form-field {
    display: grid;
    gap: var(--field-gap);
    min-width: 0;
    color: var(--ink);
    font-size: var(--font-size-ui);
  }
  label {
    font-weight: var(--font-weight-label);
    line-height: var(--line-height-meta);
  }
  label span {
    color: var(--danger);
  }
  small {
    color: var(--muted);
    font-size: var(--font-size-nested);
    line-height: var(--line-height-meta);
  }
  .field-error {
    display: flex;
    align-items: center;
    gap: var(--help-gap);
    color: var(--danger);
  }
  .form-field :global(input:where(:not([type="file"], [type="checkbox"], [type="radio"]))),
  .form-field :global(textarea) {
    width: 100%;
    min-width: 0;
    padding: 0 var(--input-padding-inline);
    border: var(--control-border-width) solid var(--control-border);
    border-radius: var(--control-radius);
    background: var(--surface);
    box-shadow: var(--shadow-xs);
    color: var(--ink);
    font: inherit;
    font-size: var(--font-size-control);
    line-height: var(--line-height-control);
  }
  .form-field :global(textarea) {
    padding: var(--textarea-padding-block) var(--input-padding-inline);
  }
  .form-field :global(input[readonly]) {
    background: var(--readonly-bg);
    color: var(--readonly-ink);
    box-shadow: none;
  }
  .form-field :global(input:focus-visible),
  .form-field :global(textarea:focus-visible) {
    outline: none;
    border-color: var(--control-focus-ring-color);
    box-shadow: var(--control-focus-ring);
  }
  .form-field.invalid :global(input),
  .form-field.invalid :global(textarea) {
    border-color: var(--danger);
  }
  .form-field.invalid :global(input:focus-visible),
  .form-field.invalid :global(textarea:focus-visible) {
    border-color: var(--danger);
    box-shadow: var(--control-danger-ring);
  }
  .form-field :global(input:disabled) {
    background: var(--surface-sunken);
    box-shadow: none;
    opacity: var(--input-disabled-opacity);
  }
</style>
