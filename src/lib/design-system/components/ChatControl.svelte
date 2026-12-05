<script lang="ts">
  /** Compact labelled inline control for ChatComposer's controls row: a text input or select styled as a small chip. */
  type Option = { value: string; label: string };
  let {
    label,
    name,
    value = $bindable(''),
    type = 'text',
    options = [],
    placeholder,
    maxlength,
    pattern,
    required = false,
    disabled = false,
    monospace = false,
    grow = false,
    width = '16ch',
    id,
  }: {
    label: string;
    name?: string;
    value?: string;
    type?: 'text' | 'select';
    options?: Option[];
    placeholder?: string;
    maxlength?: number;
    pattern?: string;
    required?: boolean;
    disabled?: boolean;
    monospace?: boolean;
    /** Fill the remaining row width instead of using the width hint. */
    grow?: boolean;
    /** Preferred field width, such as `16ch`. */
    width?: string;
    id?: string;
  } = $props();
  const uid = $props.id();
  const inputId = $derived(id ?? uid);
</script>

<span class="chat-control" class:grow class:monospace style:--chat-control-width={width}>
  <label for={inputId}>{label}</label>
  {#if type === 'select'}
    <select id={inputId} {name} bind:value {required} {disabled}>
      {#each options as option}<option value={option.value}>{option.label}</option>{/each}
    </select>
  {:else}
    <input id={inputId} type="text" {name} bind:value {placeholder} {maxlength} {pattern} {required} {disabled}/>
  {/if}
</span>

<style>
  .chat-control {
    display: inline-flex;
    align-items: center;
    gap: var(--space-1);
    min-width: 0;
    max-width: 100%;
    color: var(--muted);
    font-size: var(--font-size-meta);
    line-height: var(--line-height-meta);
  }
  .chat-control.grow {
    flex: 1 1 24ch;
  }
  label {
    flex: 0 0 auto;
    color: var(--muted);
    font-size: var(--font-size-meta);
    font-weight: var(--font-weight-normal);
    line-height: var(--line-height-meta);
  }
  /* The global form-field rules read these tokens, so the chip is set through them instead of out-ranking them. */
  input,
  select {
    --control-height: var(--control-height-compact);
    --control-radius: var(--radius-sm);
    --control-border: var(--line);
    --input-padding-inline: var(--space-2);
    --input-icon-padding: calc(var(--space-2) + 18px);
    --shadow-xs: none;
    --surface: var(--surface-sunken);
    flex: 0 1 var(--chat-control-width);
    min-width: 0;
    color: var(--ink);
    font-size: var(--font-size-meta);
    line-height: var(--line-height-meta);
  }
  select {
    flex-basis: auto;
    width: auto;
  }
  .grow input {
    flex: 1 1 12ch;
  }
  .monospace input {
    font-family: var(--font-mono);
  }
</style>
