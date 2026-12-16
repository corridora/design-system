<script lang="ts">
  import type { Metric } from '../types.js';
  import TimeSeriesChart from './TimeSeriesChart.svelte';
  import Tooltip from './Tooltip.svelte';
  import StatusBadge from './StatusBadge.svelte';
  let { metric, compact = false, showChart = true }: { metric: Metric; compact?: boolean; showChart?: boolean } = $props();
  const history = $derived(metric.points?.filter(point => Number.isFinite(point.value)) ?? []);
  const hasHistory = $derived(showChart && history.length > 1);
  let statusCollapsed = $state(false);

  /** Give the metric name priority when its full status pill would crowd the header. */
  function fitStatus(node: HTMLElement, _metric: Metric) {
    let mutation: MutationObserver;
    const observeText = () => mutation.observe(node, { childList: true, characterData: true, subtree: true });
    function resize() {
      mutation.disconnect();
      try {
        const title = node.querySelector<HTMLElement>('.metric-label-text');
        const status = node.querySelector<HTMLElement>('.metric-status');
        const badge = status?.querySelector<HTMLElement>('.badge');
        if (!title || !status || !badge) { statusCollapsed = false; return; }
        // Measure the expanded badge independently of its current collapsed state,
        // so the decision is stable and reverses when the card gets more space.
        const probe = badge.cloneNode(true) as HTMLElement;
        probe.classList.remove('collapsed');
        probe.setAttribute('aria-hidden', 'true');
        probe.tabIndex = -1;
        probe.style.cssText = 'position:absolute;visibility:hidden;pointer-events:none;width:max-content;';
        node.append(probe);
        const badgeWidth = probe.getBoundingClientRect().width;
        probe.remove();
        const siblings = [...node.children].filter(child => child !== title && child !== status);
        const otherWidth = siblings.reduce((sum, child) => sum + child.getBoundingClientRect().width, 0);
        const gap = parseFloat(getComputedStyle(node).columnGap) || 0;
        statusCollapsed = title.scrollWidth + badgeWidth + otherWidth + gap * (node.children.length - 1) > node.clientWidth + 1;
      } finally { observeText(); }
    }
    mutation = new MutationObserver(resize);
    const observer = new ResizeObserver(resize);
    observer.observe(node);
    document.fonts.addEventListener('loadingdone', resize);
    resize();
    return {
      update(_metric: Metric) { resize(); },
      destroy() { observer.disconnect(); mutation.disconnect(); document.fonts.removeEventListener('loadingdone', resize); },
    };
  }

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
  <div class="metric-label" use:fitStatus={metric}>
    <span class="metric-label-text">{metric.label}</span>
    {#if metric.description}<Tooltip content={metric.description} label={`About ${metric.label}`}/>{/if}
    {#if metric.statusLabel}
      <span class="metric-status"><StatusBadge tone={metric.tone ?? 'neutral'} label={metric.statusLabel} collapsed={statusCollapsed}/></span>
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
