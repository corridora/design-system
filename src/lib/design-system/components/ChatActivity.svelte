<!-- Adapted from shadcn-svelte Trace (MIT): https://github.com/huntabyte/shadcn-svelte/tree/main/docs/src/lib/registry/ui/trace -->
<script lang="ts">
  import type { HTMLAttributes } from 'svelte/elements';

  let { ref = $bindable(null), class: className, children, ...restProps }:
    HTMLAttributes<HTMLDivElement> & { ref?: HTMLDivElement | null } = $props();
</script>

<div {...restProps} bind:this={ref} data-slot="chat-activity" class={['chat-activity', className]}>
  {@render children?.()}
</div>

<style>
  .chat-activity {
    display: flex;
    flex-direction: column;
    gap: var(--space-1);
    width: 100%;
    min-width: 0;
    font-size: var(--font-size-ui);
    line-height: var(--line-height-ui);
  }
  .chat-activity > :global(a:has(> [data-slot='chat-activity-line'])) {
    display: flex;
    width: fit-content;
    max-width: 100%;
    min-width: 0;
    color: inherit;
    text-decoration: none;
  }
</style>
