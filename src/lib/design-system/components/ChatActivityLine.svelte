<!-- Adapted from shadcn-svelte Trace (MIT): https://www.shadcn-svelte.com/docs/components/trace -->
<script lang="ts" module>
  /** Completed activity has no status; reserve explicit states for work still pending, running, or failed. */
  export type ChatActivityStatus = 'running' | 'error' | 'pending';
</script>

<script lang="ts">
  import type { HTMLAttributes } from 'svelte/elements';

  let { ref = $bindable(null), class: className, status, children, ...restProps }:
    HTMLAttributes<HTMLSpanElement> & { ref?: HTMLSpanElement | null; status?: ChatActivityStatus } = $props();
</script>

<span {...restProps} bind:this={ref} data-slot="chat-activity-line" data-status={status}
  aria-busy={restProps['aria-busy'] ?? (status === 'running' || undefined)} class={['chat-activity-line', className]}>
  {@render children?.()}
</span>

<style>
  .chat-activity-line {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    width: fit-content;
    max-width: 100%;
    min-width: 0;
    color: var(--muted);
    transition: color var(--duration-fast) var(--ease);
  }
  :global(a:hover) > .chat-activity-line,
  :global(button:hover) > .chat-activity-line {
    color: var(--ink);
  }
  .chat-activity-line[data-status='error'],
  :global(a:hover) > .chat-activity-line[data-status='error'],
  :global(button:hover) > .chat-activity-line[data-status='error'] {
    color: var(--danger);
  }
  .chat-activity-line[data-status='pending'] > :global([data-slot='chat-activity-icon']) { opacity: var(--input-disabled-opacity); }
  .chat-activity-line[data-status='running'] > :global([data-slot='chat-activity-icon']:first-child) {
    animation: chat-activity-running calc(var(--duration-message) * 5) var(--ease) infinite;
  }
  @keyframes chat-activity-running {
    0%, 100% { opacity: 1; }
    50% { opacity: var(--input-disabled-opacity); }
  }
  @media (prefers-reduced-motion: reduce) {
    .chat-activity-line { transition: none; }
    .chat-activity-line[data-status='running'] > :global([data-slot='chat-activity-icon']:first-child) { animation: none; }
  }
</style>
