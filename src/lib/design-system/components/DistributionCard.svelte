<script lang="ts">
  import type { Snippet } from 'svelte';
  import { percentileDifference, ratingTotal, validPercentileValue, type PercentileDistribution } from '../distribution-comparison.js';
  import Panel from './Panel.svelte';
  let { title = 'Percentile comparison', values = [], firstPercentile = $bindable('p75'), secondPercentile = $bindable('p90'),
    formatValue = (value: number) => new Intl.NumberFormat('en', { maximumSignificantDigits: 6 }).format(value),
    thresholds, population = 'routes', note = '', loading = false, error = '', actions }:
    { title?: string; values?: PercentileDistribution[]; firstPercentile?: string; secondPercentile?: string;
      formatValue?: (value: number) => string; thresholds?: { good: number; poor: number }; population?: string;
      note?: string; loading?: boolean; error?: string; actions?: Snippet } = $props();
  const first = $derived(values.find(value => value.percentile === firstPercentile));
  const second = $derived(values.find(value => value.percentile === secondPercentile));
  $effect(() => {
    const available = values.map(value => value.percentile);
    if (available.length < 2) return;
    if (!available.includes(firstPercentile as `p${number}`)) firstPercentile = available[0];
    if (!available.includes(secondPercentile as `p${number}`) || secondPercentile === firstPercentile)
      secondPercentile = available.find(value => value !== firstPercentile) ?? available[0];
  });
  const difference = $derived(percentileDifference(first?.value, second?.value));
  const ratings = [
    { key: 'good', label: 'Good' }, { key: 'needs_improvement', label: 'Needs improvement' }, { key: 'poor', label: 'Poor' },
  ] as const;
  const count = (value: number) => new Intl.NumberFormat('en').format(value);
  const share = (value: number, total: number) => `${total ? (value / total * 100).toFixed(1) : '0.0'}%`;
  function valueRating(value: unknown) {
    if (!validPercentileValue(value) || !thresholds) return '';
    return value <= thresholds.good ? 'good' : value > thresholds.poor ? 'poor' : 'needs_improvement';
  }
  function description(item: PercentileDistribution, total: number) {
    return `${title}, ${item.percentile.toUpperCase()} ${population} by rating. ${ratings.map(rating => `${rating.label}: ${count(item.ratings![rating.key])} (${share(item.ratings![rating.key], total)})`).join('. ')}.`;
  }
</script>

<Panel {title} {actions}>
  <div class="distribution-comparison">
    {#if loading}<p class="comparison-empty" role="status">Loading percentile distributions…</p>
    {:else if error}<p class="comparison-empty" role="alert">{error}</p>
    {:else if values.length < 2}<p class="comparison-empty" role="status">Two percentile series are required for comparison.</p>
    {:else}
      <div class="comparison-columns">
        {#each [{item:first,key:firstPercentile},{item:second,key:secondPercentile}] as column}
          {@const total = ratingTotal(column.item?.ratings)}
          {@const rating = valueRating(column.item?.value)}
          {@const measurement = column.item?.value}
          <section class="comparison-column" aria-label={`${title} ${column.key.toUpperCase()}`}>
            <strong class="percentile-value" class:rating-good={rating==='good'} class:rating-warning={rating==='needs_improvement'} class:rating-poor={rating==='poor'}>{validPercentileValue(measurement)?formatValue(measurement):'—'}</strong>
            {#if column.item && total !== null && total > 0}
              <div class="comparison-donut">
                <svg viewBox="0 0 100 100" role="img" aria-label={description(column.item,total)}>
                  {#each ratings as segment,index}
                    {@const amount = column.item.ratings![segment.key]}
                    {@const offset = ratings.slice(0,index).reduce((sum,rating)=>sum+column.item!.ratings![rating.key],0)/total*100}
                    <circle cx="50" cy="50" r="39" pathLength="100" fill="none" stroke-width="13" class={`rating-sector ${segment.key}`}
                      stroke-dasharray={`${amount/total*100} ${100-amount/total*100}`} stroke-dashoffset={-offset} transform="rotate(-90 50 50)">
                      <title>{segment.label}: {count(amount)} {population} ({share(amount,total)})</title>
                    </circle>
                  {/each}
                </svg>
                <div class="donut-count" aria-hidden="true"><b>{count(total)}</b><span>{population}</span></div>
              </div>
            {:else}<p class="ratings-empty" role="status">{total===0?`No ${population} rated at ${column.key.toUpperCase()} in this window.`:`${column.key.toUpperCase()} ratings unavailable.`}</p>{/if}
            {#if total !== null && column.item?.ratings}
              <ul class="comparison-legend" aria-label={`${column.key.toUpperCase()} rating counts`}>
                {#each ratings as segment}<li><span class="legend-label"><i class={segment.key} aria-hidden="true"></i>{segment.label}</span><span class="legend-count"><b>{count(column.item.ratings[segment.key])} routes</b><small>{share(column.item.ratings[segment.key],total)}</small></span></li>{/each}
              </ul>
            {/if}
          </section>
        {/each}
      </div>
      <div class="comparison-difference" aria-live="polite">
        <span>{secondPercentile.toUpperCase()} − {firstPercentile.toUpperCase()}</span>
        <b>{difference ? `${difference.absolute>0?'+':difference.absolute<0?'−':''}${formatValue(Math.abs(difference.absolute))}` : '—'}</b>
        {#if difference?.percent != null}<span>({difference.percent>0?'+':''}{difference.percent.toFixed(1)}%)</span>{:else if difference}<span class="difference-note">Relative difference unavailable.</span>{/if}
      </div>
      {#if thresholds}<p class="comparison-note">Good ≤ {formatValue(thresholds.good)} · Poor > {formatValue(thresholds.poor)}</p>{/if}
      {#if note}<p class="comparison-note">{note}</p>{/if}
    {/if}
  </div>
</Panel>

<style>
  .distribution-comparison {
    --comparison-good: var(--theme-success);
    --comparison-warning: var(--site-yellow);
    --comparison-poor: var(--theme-danger);
    color: var(--ink);
    font-size: 11px;
  }
  .comparison-columns {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .comparison-column {
    min-width: 0;
    padding-right: 14px;
  }
  .comparison-column + .comparison-column {
    border-left: 1px solid var(--line);
    padding-right: 0;
    padding-left: 14px;
  }
  .percentile-value {
    display: block;
    text-align: center;
    font-size: 23px;
    font-weight: 650;
    font-variant-numeric: tabular-nums;
  }
  .rating-good {
    color: var(--theme-success);
  }
  .rating-warning {
    color: var(--warning);
  }
  .rating-poor {
    color: var(--comparison-poor);
  }
  .comparison-donut {
    position: relative;
    width: min(132px, 100%);
    margin: 8px auto 10px;
  }
  svg {
    display: block;
    width: 100%;
    height: auto;
  }
  .rating-sector {
    transition: opacity 0.12s;
  }
  .rating-sector:hover {
    opacity: 0.75;
  }
  .rating-sector.good {
    stroke: var(--comparison-good);
  }
  .rating-sector.needs_improvement {
    stroke: var(--comparison-warning);
  }
  .rating-sector.poor {
    stroke: var(--comparison-poor);
  }
  .donut-count {
    position: absolute;
    inset: 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 3px;
    pointer-events: none;
  }
  .donut-count b {
    font-size: 16px;
    font-variant-numeric: tabular-nums;
  }
  .donut-count span {
    font-size: 11px;
    color: var(--muted);
  }
  .comparison-legend {
    display: grid;
    gap: 6px;
    margin: 0;
    padding: 0;
    list-style: none;
    font-size: 11px;
  }
  .comparison-legend li {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 6px;
  }
  .legend-label {
    display: flex;
    align-items: center;
    gap: 5px;
    min-width: 0;
  }
  .legend-label i {
    width: 7px;
    height: 7px;
    border-radius: 50%;
    flex-shrink: 0;
  }
  .legend-label .good {
    background: var(--comparison-good);
  }
  .legend-label .needs_improvement {
    background: var(--comparison-warning);
  }
  .legend-label .poor {
    background: var(--comparison-poor);
  }
  .legend-count {
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    font-variant-numeric: tabular-nums;
  }
  .legend-count b {
    font-weight: 500;
  }
  .legend-count small {
    color: var(--muted);
    font-size: 11px;
  }
  .ratings-empty {
    display: grid;
    place-items: center;
    text-align: center;
    min-height: 142px;
    margin: 8px 0 10px;
    font-size: 11px;
    color: var(--muted);
    line-height: 1.6;
  }
  .comparison-difference {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;
    border-top: 1px solid var(--line);
    padding-top: 11px;
    margin-top: 14px;
    font-size: 11px;
    color: var(--muted);
  }
  .comparison-difference b {
    color: var(--ink);
    font-size: 12px;
    font-variant-numeric: tabular-nums;
  }
  .difference-note {
    font-size: 11px;
  }
  .comparison-note {
    font-size: 11px;
    color: var(--muted);
    line-height: 1.6;
    margin: 7px 0 0;
  }
  .comparison-empty {
    padding: 28px 10px;
    text-align: center;
    color: var(--muted);
    margin: 0;
    font-size: 11px;
  }
</style>
