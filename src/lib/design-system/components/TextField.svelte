<script lang="ts">
  import type { Snippet } from "svelte";
  import type { HTMLInputAttributes } from "svelte/elements";
  import FormField from "./FormField.svelte";
  import Icon from "./Icon.svelte";
  let {
    id,
    name,
    label,
    showLabel = true,
    value = $bindable(""),
    type = "text",
    hint = "",
    hintDisplay = "inline",
    error = "",
    required = false,
    readonly = false,
    disabled = false,
    placeholder = "",
    maxlength,
    minlength,
    autocomplete,
    copyable = false,
    revealable = false,
    hideOnValueChange = false,
    disableRevealWhenEmpty = false,
    trailing,
    oninput,
    onkeydown,
  }: {
    id?: string;
    name?: string;
    label: string;
    showLabel?: boolean;
    value?: string;
    type?: "text" | "email" | "password" | "url" | "tel" | "search";
    hint?: string;
    hintDisplay?: "inline" | "tooltip";
    error?: string;
    required?: boolean;
    readonly?: boolean;
    disabled?: boolean;
    placeholder?: string;
    maxlength?: number;
    minlength?: number;
    autocomplete?: HTMLInputAttributes["autocomplete"];
    copyable?: boolean;
    revealable?: boolean;
    hideOnValueChange?: boolean;
    disableRevealWhenEmpty?: boolean;
    trailing?: Snippet;
    oninput?: (value: string) => void;
    onkeydown?: HTMLInputAttributes["onkeydown"];
  } = $props();
  const uid = $props.id();
  const inputId = $derived(id ?? uid);
  let feedback = $state("");
  let revealed = $state(false);
  const inputType = $derived(type === "password" && revealable && revealed ? "text" : type);
  $effect(() => {
    const current = value;
    if (type !== "password" || !revealable || !current || hideOnValueChange) revealed = false;
  });
  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      feedback = "Copied.";
    } catch {
      feedback = "Could not copy. Select the value and copy it.";
    }
  }
</script>

<FormField id={inputId} {label} {showLabel} {hint} {hintDisplay} {error} {required}
  ><div class="text-control">
    <input
      id={inputId}
      {name}
      type={inputType}
      bind:value
      oninput={(event) => oninput?.(event.currentTarget.value)}
      {onkeydown}
      {required}
      {readonly}
      {disabled}
      {placeholder}
      {maxlength}
      {minlength}
      {autocomplete}
      aria-invalid={!!error || undefined}
      aria-describedby={[
        hint ? `${inputId}-hint` : "",
        error ? `${inputId}-error` : "",
      ]
        .filter(Boolean)
        .join(" ") || undefined}
    />
    {#if type === "password" && revealable}
      <button
        type="button"
        class="reveal-toggle"
        aria-label={revealed ? `Hide ${label}` : `Show ${label}`}
        aria-pressed={revealed}
        aria-controls={inputId}
        disabled={disabled || (disableRevealWhenEmpty && !value)}
        onclick={() => revealed = !revealed}
      ><Icon name="eye" size={13}/></button>
    {/if}
    {#if trailing}{@render trailing()}{/if}{#if copyable}<button
        type="button"
        aria-label={`Copy ${label}`}
        disabled={disabled || !value}
        onclick={copy}><Icon name="copy" size={13} /></button
      >{/if}
  </div>
  {#if feedback}<small role="status">{feedback}</small>{/if}</FormField
>

<style>
  .text-control {
    display: flex;
    align-items: center;
    align-self: start;
    gap: var(--field-gap);
    min-width: 0;
  }
  .text-control input {
    flex: 1;
    padding: 0 var(--input-padding-inline);
  }
  .text-control > :global(button) {
    display: grid;
    place-items: center;
    width: var(--control-height);
    height: var(--control-height);
    min-height: var(--control-height);
    padding: 0;
    flex-shrink: 0;
    border: var(--control-border-width) solid var(--button-outline-border);
    border-radius: var(--control-radius);
    background: var(--surface);
    box-shadow: var(--button-shadow);
    color: var(--button-ink);
  }
  .text-control > :global(button:hover:not(:disabled)) {
    background: var(--button-hover-bg);
  }
  small {
    font-size: var(--font-size-nested);
    line-height: var(--line-height-meta);
    color: var(--muted);
  }
  .reveal-toggle:focus-visible {
    outline: var(--control-focus-outline);
    outline-offset: var(--control-focus-offset);
  }
</style>
