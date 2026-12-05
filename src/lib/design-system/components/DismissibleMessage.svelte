<script lang="ts">
  import type { MessageTone } from '../messages.js';
  import Icon from './Icon.svelte';

  let { open = $bindable(true), title = '', message, tone = 'info', actionLabel = '', onAction, onDismiss }:
    { open?: boolean; title?: string; message: string; tone?: MessageTone; actionLabel?: string;
      onAction?: () => void | Promise<void>; onDismiss?: () => void } = $props();
  let pending = $state(false);
  let actionError = $state('');
  const symbols = { info: 'i', success: '✓', warning: '!', error: '!' };
  async function act() {
    if (!onAction || pending) return;
    pending = true; actionError = '';
    try { await onAction(); }
    catch (error) { actionError = error instanceof Error ? error.message : 'The action could not be completed.'; }
    finally { pending = false; }
  }
  function dismiss() { open = false; onDismiss?.(); }
</script>

{#if open}
  <div class={`dismissible-message ${tone}`} role={tone === 'error' || tone === 'warning' ? 'alert' : 'status'} aria-atomic="true">
    <span class="message-symbol" aria-hidden="true">{symbols[tone]}</span>
    <div class="message-body">
      <strong>{title || ({ info: 'Information', success: 'Success', warning: 'Warning', error: 'Error' })[tone]}</strong>
      <p>{message}</p>
      {#if onAction && actionLabel}<button type="button" class="message-action" disabled={pending} onclick={act}>{pending ? 'Working…' : actionLabel}</button>{/if}
      {#if actionError}<p class="action-error" role="alert">{actionError}</p>{/if}
    </div>
    <button type="button" class="message-dismiss" aria-label={`Dismiss message${title ? `: ${title}` : ''}`} onclick={dismiss}><Icon name="close" size={14}/></button>
  </div>
{/if}

<style>
  /* Brand alert: tinted status fill, 30% status border, 12px 14px, radius-lg, status-colored icon. */
  .dismissible-message {
    --message-accent: var(--info);
    display: flex;
    align-items: flex-start;
    gap: var(--alert-gap);
    padding: var(--alert-padding);
    background: color-mix(in srgb, var(--message-accent) 8%, var(--surface));
    color: var(--ink);
    border: 1px solid color-mix(in srgb, var(--message-accent) var(--alert-border-mix), transparent);
    border-radius: var(--alert-radius);
    font-size: var(--alert-text-font-size);
    line-height: var(--alert-text-line-height);
  }
  .info {
    background: var(--info-bg);
  }
  .success {
    --message-accent: var(--success);
    background: var(--success-bg);
  }
  .warning {
    --message-accent: var(--warning);
    background: var(--warning-bg);
  }
  .error {
    --message-accent: var(--danger);
    background: var(--danger-bg);
  }
  .message-symbol {
    display: grid;
    place-items: center;
    box-sizing: border-box;
    width: var(--alert-icon-size);
    height: var(--alert-icon-size);
    flex-shrink: 0;
    margin-top: 1px;
    border: 1.5px solid currentColor;
    border-radius: var(--radius-full);
    color: var(--message-accent);
    font-size: var(--font-size-meta);
    font-weight: 700;
    line-height: 1;
  }
  .message-body {
    min-width: 0;
    flex: 1;
    overflow-wrap: anywhere;
  }
  strong {
    display: block;
    margin-bottom: 2px;
    font-size: var(--alert-text-font-size);
    font-weight: 600;
    line-height: var(--line-height-ui);
  }
  p {
    margin: 0;
    color: var(--muted);
    font-size: var(--alert-text-font-size);
    line-height: var(--alert-text-line-height);
    white-space: pre-line;
  }
  button {
    font: inherit;
  }
  .message-dismiss {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    width: 26px;
    height: 26px;
    margin: -3px -6px 0 0;
    padding: 0;
    border: 0;
    border-radius: var(--radius-sm);
    background: transparent;
    color: var(--muted);
    cursor: pointer;
  }
  .message-dismiss:hover {
    background: color-mix(in srgb, var(--message-accent) 12%, transparent);
    color: var(--ink);
  }
  .message-action {
    display: inline-flex;
    align-items: center;
    height: 26px;
    margin-top: var(--space-2);
    padding: 0 var(--space-2);
    border: 1px solid var(--line-strong);
    border-radius: var(--radius);
    background: var(--surface);
    color: var(--ink);
    font-size: var(--font-size-nested);
    font-weight: var(--font-weight-label);
    box-shadow: var(--shadow-xs);
    cursor: pointer;
  }
  .message-action:hover:not(:disabled) {
    background: var(--menu-hover-bg);
  }
  button:focus-visible {
    outline: 2px solid var(--focus);
    outline-offset: 2px;
  }
  .action-error {
    margin-top: var(--space-1);
    color: var(--danger);
  }
</style>
