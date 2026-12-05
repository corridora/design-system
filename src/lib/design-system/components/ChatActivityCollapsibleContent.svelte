<!-- Adapted from shadcn-svelte Trace (MIT): https://www.shadcn-svelte.com/docs/components/trace -->
<script lang="ts">
  import { Collapsible, type WithoutChild } from 'bits-ui';

  let { ref = $bindable(null), class: className, children, ...restProps }:
    WithoutChild<Collapsible.ContentProps> = $props();
</script>

<Collapsible.Content {...restProps} bind:ref data-slot="chat-activity-collapsible-content"
  class="chat-activity-collapsible-content">
  <div data-slot="chat-activity-collapsible-content-inner" class={['chat-activity-collapsible-content-inner', className]}>
    {@render children?.()}
  </div>
</Collapsible.Content>

<style>
  :global(.chat-activity-collapsible-content) {
    min-width: 0;
    overflow: hidden;
  }
  .chat-activity-collapsible-content-inner {
    min-width: 0;
    margin-left: calc(var(--space-4) / 2);
    padding: var(--space-2) 0 var(--space-2) var(--space-4);
    border-left: var(--control-border-width) solid var(--line);
    color: var(--muted);
    overflow-wrap: anywhere;
  }
  /* Let Bits own mounting/hidden behavior, including forceMount and hiddenUntilFound. */
  :global(.chat-activity-collapsible-content[hidden]:not([hidden='until-found'])) { display: none; }
  /* Override the shared [hidden] rule while retaining the browser's find-in-page concealment. */
  :global(.chat-activity-collapsible-content[hidden='until-found']) { display: block !important; }
</style>
