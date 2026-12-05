<!-- Adapted from shadcn-svelte Trace (MIT): https://www.shadcn-svelte.com/docs/components/trace -->
<script lang="ts">
  import type { HTMLAttributes } from 'svelte/elements';

  let { ref = $bindable(null), class: className, children, ...restProps }:
    HTMLAttributes<HTMLSpanElement> & { ref?: HTMLSpanElement | null } = $props();
</script>

<span {...restProps} bind:this={ref} data-slot="chat-activity-title" class={['chat-activity-title', className]}>
  {@render children?.()}
</span>

<style>
  .chat-activity-title {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
</style>
