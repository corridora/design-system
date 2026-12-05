<script lang="ts">
  import type { HTMLAttributes } from 'svelte/elements';

  // Generic grouping wrapper. Add role="listitem" when the surrounding Root has role="list".
  let { ref = $bindable(null), class: className, children, ...restProps }:
    HTMLAttributes<HTMLDivElement> & { ref?: HTMLDivElement | null } = $props();
</script>

<div {...restProps} bind:this={ref} data-slot="chat-activity-item" class={['chat-activity-item', className]}>
  {@render children?.()}
</div>

<style>
  .chat-activity-item {
    display: flex;
    flex-direction: column;
    gap: var(--space-1);
    min-width: 0;
  }
</style>
