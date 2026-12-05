<!-- Adapted from shadcn-svelte Trace (MIT): https://www.shadcn-svelte.com/docs/components/trace -->
<script lang="ts">
  import type { HTMLAttributes } from 'svelte/elements';

  let { ref = $bindable(null), class: className, children, ...restProps }:
    HTMLAttributes<HTMLSpanElement> & { ref?: HTMLSpanElement | null } = $props();
</script>

<span {...restProps} bind:this={ref} data-slot="chat-activity-description" class={['chat-activity-description', className]}>
  {@render children?.()}
</span>

<style>
  .chat-activity-description {
    flex-shrink: 0;
    max-width: 100%;
    color: var(--muted);
    font-size: var(--font-size-nested);
    line-height: var(--line-height-nested);
    font-variant-numeric: tabular-nums;
    overflow-wrap: anywhere;
  }
</style>
