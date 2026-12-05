<!-- Adapted from shadcn-svelte Trace (MIT): https://www.shadcn-svelte.com/docs/components/trace -->
<script lang="ts">
  import type { HTMLAttributes } from 'svelte/elements';
  import Icon from './Icon.svelte';

  let { ref = $bindable(null), class: className, name, children, ...restProps }:
    HTMLAttributes<HTMLSpanElement> & { ref?: HTMLSpanElement | null; name?: string } = $props();
</script>

<span {...restProps} bind:this={ref} data-slot="chat-activity-icon" aria-hidden="true" class={['chat-activity-icon', className]}>
  {#if children}{@render children()}{:else if name}<Icon {name}/>{/if}
</span>

<style>
  .chat-activity-icon {
    display: inline-flex;
    flex-shrink: 0;
    align-items: center;
    justify-content: center;
    width: var(--space-4);
    height: var(--space-4);
  }
  .chat-activity-icon :global(svg) {
    width: 100%;
    height: 100%;
    pointer-events: none;
  }
</style>
