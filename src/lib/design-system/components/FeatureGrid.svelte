<script lang="ts">
  import type { Snippet } from 'svelte';
  let { columns = 2, children }: { columns?: 2 | 3; children: Snippet } = $props();
</script>

<div class="feature-grid" style:--feature-columns={columns}>{@render children()}</div>

<style>
  .feature-grid {
    display: grid;
    grid-template-columns: repeat(var(--feature-columns), minmax(0, 1fr));
    gap: var(--space-5);
    align-items: stretch;
  }
  @media (max-width: 900px) {
    .feature-grid { grid-template-columns: minmax(0, 1fr); }
  }
</style>
