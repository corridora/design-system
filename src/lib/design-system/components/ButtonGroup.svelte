<script lang="ts">
  import type { Snippet } from 'svelte';

  let {
    label = 'Actions',
    align = 'end',
    compact = false,
    wrap = true,
    class: className = '',
    children,
  }: {
    label?: string;
    align?: 'start' | 'center' | 'end' | 'between';
    compact?: boolean;
    wrap?: boolean;
    class?: string;
    children: Snippet;
  } = $props();
</script>

<div class={`button-group ${className}`} class:compact class:wrap data-align={align} role="group" aria-label={label}>
  {@render children()}
</div>

<style>
  .button-group {
    --button-group-height: var(--button-height);
    --button-group-padding: 0 var(--button-padding-inline);
    --button-group-font-size: var(--font-size-control);
    --button-group-gap: var(--control-gap);
    display: flex;
    flex-wrap: nowrap;
    align-items: center;
    gap: var(--space-2);
    width: 100%;
    min-width: 0;
  }
  .button-group.wrap {
    flex-wrap: wrap;
  }
  .button-group[data-align="start"] {
    justify-content: flex-start;
  }
  .button-group[data-align="center"] {
    justify-content: center;
  }
  .button-group[data-align="end"] {
    justify-content: flex-end;
  }
  .button-group[data-align="between"] {
    justify-content: space-between;
  }
  /* Compact = brand .btn--sm (30px, 10px inline, 13px). */
  .button-group.compact {
    --button-group-height: var(--control-height-sm);
    --button-group-padding: 0 var(--button-padding-inline-sm);
    --button-group-font-size: var(--font-size-ui);
    --button-group-gap: var(--control-gap-sm);
    gap: var(--control-gap-sm);
  }
  /* Default member = brand .btn--outline. */
  .button-group > :global(:where(button, a[href])) {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    gap: var(--button-group-gap);
    box-sizing: border-box;
    height: var(--button-group-height);
    min-height: var(--button-group-height);
    max-height: var(--button-group-height);
    margin: 0;
    padding: var(--button-group-padding);
    border: var(--control-border-width) solid var(--button-outline-border);
    border-radius: var(--control-radius);
    background-color: var(--surface);
    color: var(--button-ink);
    box-shadow: var(--button-shadow);
    font: inherit;
    font-size: var(--button-group-font-size);
    font-weight: var(--font-weight-label);
    line-height: 1;
    text-decoration: none;
    text-wrap: nowrap;
    cursor: pointer;
  }
  .button-group > :global(:where(button, a[href]):hover:not(:disabled):not([aria-disabled="true"])) {
    background-color: var(--button-hover-bg);
    border-color: var(--button-outline-border);
    color: var(--button-hover-ink);
  }
  .button-group > :global(:is(button, a[href]):focus-visible) {
    outline: var(--control-focus-outline);
    outline-offset: var(--control-focus-offset);
  }
  /* Primary = brand .btn--primary. */
  .button-group > :global(:is([data-tone="primary"], .btn, .primary-action, .save)) {
    background-color: var(--button-primary-bg);
    border-color: var(--button-primary-bg);
    color: var(--button-primary-ink);
    box-shadow: none;
  }
  .button-group
    > :global(:is([data-tone="primary"], .btn, .primary-action, .save):hover:not(:disabled):not([aria-disabled="true"])) {
    background-color: var(--button-primary-hover-bg);
    border-color: var(--button-primary-hover-bg);
    color: var(--button-primary-ink);
  }
  /* Signal = brand .btn--signal. */
  .button-group > :global(:is([data-tone="signal"], .btn-signal)) {
    background-color: var(--button-signal-bg);
    border-color: var(--button-signal-bg);
    color: var(--button-signal-ink);
    box-shadow: none;
  }
  .button-group > :global(:is([data-tone="signal"], .btn-signal):hover:not(:disabled):not([aria-disabled="true"])) {
    background-color: var(--button-signal-hover-bg);
    border-color: var(--button-signal-hover-bg);
    color: var(--button-signal-ink);
  }
  /* Ghost = brand .btn--ghost. */
  .button-group > :global(:is([data-tone="ghost"], .btn-ghost)) {
    background-color: transparent;
    border-color: transparent;
    box-shadow: none;
  }
  /* Danger = brand .btn--destructive. */
  .button-group > :global(:is([data-tone="danger"], .btn-danger)) {
    background-color: var(--button-danger-bg);
    border-color: var(--button-danger-bg);
    color: var(--button-danger-ink);
    box-shadow: none;
  }
  .button-group > :global(:is([data-tone="danger"], .btn-danger):hover:not(:disabled):not([aria-disabled="true"])) {
    background-color: var(--button-danger-bg);
    border-color: var(--button-danger-bg);
    color: var(--button-danger-ink);
    filter: var(--button-danger-hover-filter);
  }
  /* Icon-only = brand .btn--icon (square). */
  .button-group > :global(.icon-only) {
    width: var(--button-group-height);
    min-width: var(--button-group-height);
    padding: 0;
  }
</style>
