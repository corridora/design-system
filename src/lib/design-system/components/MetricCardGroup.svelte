<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { Metric } from '../types.js';
  import MetricCard from './MetricCard.svelte';

  let {
    metrics,
    label = 'Metrics',
    compact = false,
    showChart = true,
    children,
  }: {
    metrics: readonly Metric[];
    label?: string;
    compact?: boolean;
    showChart?: boolean;
    /** Optional companion cards, such as an experience score gauge. */
    children?: Snippet;
  } = $props();
</script>

<div class="metric-card-group" role="group" aria-label={label}>
  {#each metrics as metric}
    <MetricCard {metric} {compact} {showChart}/>
  {/each}
  {#if children}{@render children()}{/if}
</div>

<style>
  .metric-card-group {
    display: grid;
    grid-template-columns: repeat(
        auto-fit,
        minmax(min(100%, var(--metric-card-min-width, 170px)), 1fr)
      );
    align-items: stretch;
    gap: var(--metric-card-gap, 12px);
    width: 100%;
    min-width: 0;
  }
  .metric-card-group > :global(.metric-card) {
    min-width: 0;
  }
</style>
