<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { Action } from 'svelte/action';
  import Icon from './Icon.svelte';
  let { action, method = 'POST', label = 'Message composer', name = 'message', value = $bindable(''), placeholder = 'Ask a question…',
    rows = 2, maxlength, required = true, disabled = false, busy = false, submitLabel = 'Send', monospace = false, hint = '',
    enhance, onsubmit, hidden, context, controls }: {
    action?: string; method?: 'POST' | 'GET'; label?: string; name?: string; value?: string; placeholder?: string;
    rows?: number; maxlength?: number; required?: boolean; disabled?: boolean; busy?: boolean; submitLabel?: string; monospace?: boolean; hint?: string;
    enhance?: Action<HTMLFormElement>; onsubmit?: (event: SubmitEvent) => void;
    hidden?: Snippet; context?: Snippet; controls?: Snippet;
  } = $props();
  const id = $props.id();
  let form = $state<HTMLFormElement>();
  // Visual "thinking" state from submit until the page updates. Fields stay enabled so a GET form still sends them.
  let thinking = $state(false);
  function submitted(event: SubmitEvent) {
    onsubmit?.(event);
    if (!event.defaultPrevented) thinking = true;
  }
  function enhanceForm(node: HTMLFormElement) { return enhance?.(node); }
  // Enter sends plain prompts; structured (monospace) input sends with Ctrl/Cmd+Enter so newlines stay easy to type.
  function keydown(event: KeyboardEvent) {
    if (event.key !== 'Enter' || event.isComposing) return;
    const send = monospace ? event.metaKey || event.ctrlKey : !event.shiftKey;
    if (!send) return;
    event.preventDefault();
    if (!disabled && !busy) form?.requestSubmit();
  }
</script>

<form bind:this={form} class="chat-composer" class:busy class:thinking={thinking || busy} {method} {action} aria-label={label} aria-busy={busy || thinking || undefined} use:enhanceForm onsubmit={submitted}>
  {#if hidden}{@render hidden()}{/if}
  {#if context}<div class="context">{@render context()}</div>{/if}
  <div class="input-row">
    <label class="visually-hidden" for={`${id}-input`}>{label}</label>
    <textarea id={`${id}-input`} {name} bind:value {rows} {placeholder} {maxlength} {required} disabled={disabled || busy} class:monospace
      aria-describedby={hint ? `${id}-hint` : undefined} onkeydown={keydown}></textarea>
    <button type="submit" class="send" disabled={disabled || busy} aria-label={busy ? `${submitLabel}…` : submitLabel} title={submitLabel}>
      {#if thinking || busy}
        <span class="dots" aria-hidden="true"><i></i><i></i><i></i></span>
      {:else}
        <Icon name="arrow-right" size={16} strokeWidth={2}/>
      {/if}
    </button>
  </div>
  {#if controls || hint}
    <div class="controls">
      {#if controls}{@render controls()}{/if}
      {#if hint}<small id={`${id}-hint`} class="hint">{hint}</small>{/if}
    </div>
  {/if}
</form>

<style>
  .chat-composer {
    container-type: inline-size;
    display: grid;
    gap: var(--space-2);
    padding: var(--space-3);
    border: 1px solid var(--line-strong);
    border-radius: var(--radius-xl, var(--radius-lg));
    background: var(--surface);
    box-shadow: var(--shadow);
    color: var(--ink);
    font-size: var(--font-size-ui);
  }
  .chat-composer:focus-within {
    border-color: var(--ink);
  }
  .context {
    display: flex;
    align-items: center;
    flex-wrap: nowrap;
    gap: var(--space-2);
    min-width: 0;
    overflow-x: auto;
    scrollbar-width: thin;
  }
  .context > :global(*) {
    flex: none;
    max-width: 100%;
  }
  .input-row {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    align-items: end;
    gap: var(--space-2);
  }
  textarea {
    width: 100%;
    min-height: calc(var(--line-height-ui) * 2);
    max-height: 40vh;
    padding: var(--space-1) var(--space-1);
    border: 0;
    background: transparent;
    color: var(--ink);
    font: inherit;
    font-size: var(--font-size-lead, var(--font-size-ui));
    line-height: var(--line-height-lead, var(--line-height-ui));
    resize: vertical;
    field-sizing: content;
  }
  textarea.monospace {
    font-family: var(--font-mono);
    font-size: var(--font-size-nested);
    line-height: var(--line-height-nested);
  }
  textarea:focus {
    outline: none;
  }
  textarea::placeholder {
    color: var(--ink-faint);
  }
  /* The global submit-button rule reads the primary-button tokens; remap them so send keeps the brand navy treatment. */
  .send {
    --button-primary-bg: var(--chat-send-bg);
    --button-primary-hover-bg: var(--chat-send-hover-bg);
    --button-primary-ink: var(--chat-send-ink);
    display: grid;
    place-items: center;
    width: var(--button-height, var(--space-8));
    height: var(--button-height, var(--space-8));
    padding: 0;
    border: 1px solid var(--chat-send-border);
    border-radius: var(--radius);
    background: var(--chat-send-bg);
    color: var(--chat-send-ink);
    box-shadow: inset 0 0 0 1px var(--chat-send-border), var(--button-shadow);
    cursor: pointer;
  }
  .send:hover:not(:disabled) {
    background: var(--chat-send-hover-bg);
    box-shadow: inset 0 0 0 1px var(--chat-send-border), var(--button-hover-shadow);
  }
  .send:focus-visible {
    outline: 2px solid var(--focus);
    outline-offset: 2px;
  }
  .send:disabled {
    cursor: default;
    border-color: var(--disabled-border);
    background: var(--disabled-bg);
    color: var(--disabled-ink);
    box-shadow: none;
  }
  .controls {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: var(--space-2);
    padding-top: var(--space-2);
    border-top: 1px solid var(--line);
    color: var(--muted);
    font-size: var(--font-size-meta);
    line-height: var(--line-height-meta);
  }
  .hint {
    margin-inline-start: auto;
    font-size: var(--font-size-meta);
  }
  .visually-hidden {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
  /* Narrow (phone): drop the keyboard hint (no Enter key to teach). */
  @container (max-width: 480px) {
    .hint { display: none; }
    textarea { min-height: var(--line-height-ui); }
  }
  /* Thinking indicator: pulsing dots in the send button while a question runs. */
  .dots { display: inline-flex; gap: calc(var(--thinking-dot-size) / 2); align-items: center; }
  .dots i {
    width: var(--thinking-dot-size); height: var(--thinking-dot-size); border-radius: var(--radius-full);
    background: currentColor; animation: chat-think 1s var(--ease) infinite;
  }
  .dots i:nth-child(2) { animation-delay: 0.15s; }
  .dots i:nth-child(3) { animation-delay: 0.3s; }
  @keyframes chat-think {
    0%, 80%, 100% { opacity: 0.3; transform: scale(0.8); }
    40% { opacity: 1; transform: none; }
  }
  .chat-composer.thinking { box-shadow: 0 0 0 3px var(--focus); transition: box-shadow var(--duration) var(--ease); }
  @media (prefers-reduced-motion: reduce) {
    .dots i { animation: none; opacity: 0.8; }
  }
</style>
