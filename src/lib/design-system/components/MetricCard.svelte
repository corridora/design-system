<script lang="ts">
  import type { Metric } from '../types.js';
  import TimeSeriesChart from './TimeSeriesChart.svelte';
  import Tooltip from './Tooltip.svelte';
  import StatusBadge from './StatusBadge.svelte';
  let { metric, compact = false, showChart = true }: { metric: Metric; compact?: boolean; showChart?: boolean } = $props();
  const history = $derived(metric.points?.filter(point => Number.isFinite(point.value)) ?? []);
  const hasHistory = $derived(showChart && history.length > 1);

  /** Shrink the value only when it would overflow the tile; the stat size comes from CSS. */
  function fitValue(node: HTMLElement, options: { enabled: boolean; value: string }) {
    let enabled = options.enabled;
    function resize() {
      node.style.removeProperty('font-size');
      if (!enabled) return;
      const textWidth = node.firstElementChild?.getBoundingClientRect().width ?? 0;
      const base = parseFloat(getComputedStyle(node).fontSize);
      if (node.clientWidth > 0 && textWidth > node.clientWidth)
        node.style.fontSize = `${base * node.clientWidth / textWidth}px`;
    }
    const observer = new ResizeObserver(resize);
    observer.observe(node);
    document.fonts.addEventListener('loadingdone', resize);
    resize();
    return {
      update(options: { enabled: boolean; value: string }) { enabled = options.enabled; resize(); },
      destroy() { observer.disconnect(); document.fonts.removeEventListener('loadingdone', resize); },
    };
  }
</script>

<article class="metric-card" data-tone={metric.tone ?? 'neutral'} class:compact class:has-history={hasHistory}>
  <div class="metric-label">
    <span class="metric-label-text">{metric.label}</span>
    {#if metric.description}<Tooltip content={metric.description} label={`About ${metric.label}`}/>{/if}
    {#if metric.statusLabel}
      <span class="metric-status"><StatusBadge tone={metric.tone ?? 'neutral'} label={metric.statusLabel}/></span>
    {/if}
  </div>
  <div class="metric-row"><strong use:fitValue={{ enabled: true, value: metric.value }}><span>{metric.value}</span></strong></div>
  {#if metric.change}
    <span class:negative={metric.tone === 'critical'} class="metric-change">
      {#if /^[+-]/.test(metric.change)}<span aria-hidden="true">{metric.change.startsWith('-') ? '↘' : '↗'}</span>{/if}
      <span>{metric.change}</span>
      {#if !compact}<span class="metric-period"> vs previous period</span>{/if}
    </span>
  {/if}
  {#if hasHistory}<div class="spark"><TimeSeriesChart data={history} height={28} filled={false} ticks={1}/></div>{/if}
</article>

<style>
  .metric-card {
    display: flex;
    flex-direction: column;
    min-height: 0;
  }
  .metric-row strong {
    display: block;
    width: 100%;
    min-width: 0;
  }
  .metric-row strong span {
    display: inline-block;
    white-space: nowrap;
  }
</style>
