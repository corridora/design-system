<!-- Adapted from shadcn-svelte Trace (MIT): https://www.shadcn-svelte.com/docs/components/trace -->
<script lang="ts">
  import { Collapsible, type WithoutChild } from 'bits-ui';
  import Icon from './Icon.svelte';

  let { ref = $bindable(null), class: className, children, ...restProps }:
    WithoutChild<Collapsible.TriggerProps> = $props();
</script>

<Collapsible.Trigger {...restProps} bind:ref data-slot="chat-activity-collapsible-trigger"
  class={['chat-activity-collapsible-trigger', className]}>
  {@render children?.()}
  <span class="chat-activity-chevron" aria-hidden="true"><Icon name="chevron"/></span>
</Collapsible.Trigger>

<style>
  :global(:root .chat-activity-collapsible-trigger) {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    width: fit-content;
    max-width: 100%;
    min-width: 0;
    min-height: 0;
    margin: 0;
    padding: var(--space-1) 0;
    border: 0;
    border-radius: var(--radius-sm);
    background: transparent;
    box-shadow: none;
    color: var(--muted);
    font: inherit;
    text-align: left;
    cursor: pointer;
    transition: color var(--duration-fast) var(--ease);
  }
  :global(:root .chat-activity-collapsible-trigger:hover:not(:disabled)) { color: var(--ink); }
  :global(:root .chat-activity-collapsible-trigger:focus-visible) {
    outline: var(--control-focus-outline);
    outline-offset: var(--control-focus-offset);
  }
  :global(:root .chat-activity-collapsible-trigger:disabled) { cursor: not-allowed; opacity: var(--control-disabled-opacity); }
  :global(:root .chat-activity-collapsible-trigger:has([data-status='error'])) { color: var(--danger); }
  .chat-activity-chevron {
    display: inline-flex;
    flex-shrink: 0;
    width: var(--space-4);
    height: var(--space-4);
    transition: transform var(--duration-fast) var(--ease);
  }
  :global([data-slot='chat-activity-collapsible-trigger'][aria-expanded='true']) > .chat-activity-chevron { transform: rotate(90deg); }
  @media (prefers-reduced-motion: reduce) {
    :global(:root .chat-activity-collapsible-trigger), .chat-activity-chevron { transition: none; }
  }
</style>
