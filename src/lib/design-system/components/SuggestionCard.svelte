<script lang="ts">
  import Icon from './Icon.svelte';
  let { title, eyebrow = '', description = '', meta = '', icon = '', href, current = false, compact = false, disabled = false, onselect }: {
    title: string; eyebrow?: string; description?: string; meta?: string; icon?: string;
    href?: string | null; current?: boolean; compact?: boolean; disabled?: boolean; onselect?: () => void;
  } = $props();
</script>

{#snippet body()}
  {#if icon}<span class="icon" aria-hidden="true"><Icon name={icon} size={16}/></span>{/if}
  <span class="text">
    {#if eyebrow && !compact}<span class="eyebrow">{eyebrow}</span>{/if}
    <strong>{title}</strong>
    {#if description && !compact}<span class="description">{description}</span>{/if}
    {#if meta && !compact}<span class="meta">{meta}</span>{/if}
  </span>
  <span class="go" aria-hidden="true"><Icon name="arrow-right" size={14}/></span>
{/snippet}

{#if href && !disabled}
  <a class="suggestion" class:current class:compact {href} aria-current={current ? 'true' : undefined} onclick={onselect}>{@render body()}</a>
{:else}
  <button type="button" class="suggestion" class:current class:compact {disabled} aria-pressed={current} onclick={onselect}>{@render body()}</button>
{/if}

<style>
  .suggestion {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr) auto;
    align-items: start;
    gap: var(--space-3);
    width: 100%;
    height: 100%;
    box-sizing: border-box;
    min-width: 0;
    padding: var(--space-4);
    border: 1px solid var(--line);
    border-radius: var(--radius-lg);
    background: var(--surface);
    color: var(--ink);
    font: inherit;
    font-size: var(--font-size-ui);
    line-height: var(--line-height-ui);
    text-align: start;
    text-decoration: none;
    box-shadow: var(--shadow-xs, var(--shadow-sm));
    cursor: pointer;
    transition: border-color var(--duration) var(--ease), box-shadow var(--duration) var(--ease);
  }
  .suggestion:hover:not(:disabled) {
    border-color: var(--line-strong);
    box-shadow: var(--shadow-sm);
  }
  .suggestion:focus-visible {
    outline: 2px solid var(--focus);
    outline-offset: 2px;
  }
  .suggestion.current {
    border-color: var(--selected-ink);
    background: var(--selected);
    box-shadow: var(--shadow-sm);
  }
  .suggestion:disabled {
    cursor: default;
    color: var(--disabled-ink);
    background: var(--disabled-bg);
  }
  .suggestion.compact {
    flex: none;
    width: auto;
    height: auto;
    max-width: 100%;
    grid-template-columns: auto minmax(0, 1fr) auto;
    align-items: center;
    padding: var(--space-2) var(--space-3);
    border-radius: var(--radius-sm);
  }
  .icon {
    display: grid;
    place-items: center;
    width: var(--space-8);
    height: var(--space-8);
    border-radius: var(--radius);
    background: var(--surface-sunken, var(--bg));
    color: var(--ink);
  }
  .compact .go { height: auto; align-self: center; }
  .compact .icon {
    width: auto;
    height: auto;
    background: none;
  }
  .text {
    display: grid;
    gap: var(--space-1);
    min-width: 0;
  }
  .eyebrow,
  .meta {
    color: var(--muted);
    font-size: var(--font-size-meta);
    line-height: var(--line-height-meta);
  }
  .eyebrow {
    font-weight: var(--font-weight-label);
    letter-spacing: 0.04em;
    text-transform: uppercase;
  }
  strong {
    font-family: var(--font-display, var(--font-sans));
    font-weight: var(--font-weight-label);
    overflow-wrap: anywhere;
  }
  .compact strong {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .description {
    color: var(--muted);
  }
  .go {
    align-self: start;
    display: grid;
    place-items: center;
    height: var(--space-8);
    color: var(--muted);
  }
  .suggestion:hover .go {
    color: var(--link);
  }
</style>
