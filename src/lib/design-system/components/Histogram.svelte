<script lang="ts">
  import {onMount} from 'svelte';
  import {useDataRegion,useRequestActivity,WAIT_FOR_DATA} from '../request-activity.svelte.js';
  const activity=useRequestActivity();
  const register=useDataRegion();onMount(()=>register?.());
  import DataTable from "./DataTable.svelte";
  import InlineDetails from './InlineDetails.svelte';
  import type { TableColumn } from '../types.js';
  import Tooltip from './Tooltip.svelte';
  import type { MetricHistogramBucket } from '../histogram.js';
  import { histogramCount, histogramRange, histogramScale } from '../histogram.js';
  import { chartColor } from '../theme-colors.js';
  let { buckets = [], label = 'Histogram', unit = '', height = 160, color = '#6455f5',
    loading = false, error = '', onSelect }:
    { buckets?: MetricHistogramBucket[]; label?: string; unit?: string; height?: number; color?: string;
      loading?: boolean; error?: string; onSelect?: (bucket: MetricHistogramBucket) => void } = $props();
  const scale = $derived(histogramScale(buckets));
  let selected = $state<number | null>(null);
  let hover = $state<number | null>(null);
  let tooltipOpen=$state(false),tooltipAnchor=$state<HTMLButtonElement>();
  const instanceId=$props.id(),tooltipId=`${instanceId}-bucket`;
  const active = $derived(hover ?? selected);
  const activeBucket = $derived(active == null ? undefined : buckets[active]);
  $effect(() => { buckets; selected = null; hover = null; tooltipOpen=false; tooltipAnchor=undefined; });
  function inspect(index:number,anchor:HTMLButtonElement){hover=index;tooltipAnchor=anchor;tooltipOpen=true;}
  function closeTooltip(){hover=null;tooltipOpen=false;tooltipAnchor=undefined;}
  const percent = (bucket: MetricHistogramBucket) => scale.total ? `${(bucket.count / scale.total * 100).toFixed(1)}%` : '0.0%';
  const axisIndexes = $derived(new Set([0, Math.floor((buckets.length - 1) / 2), buckets.length - 1]));
  type BucketRow = MetricHistogramBucket & { id: string; range: string; share: number };
  const dataRows = $derived<BucketRow[]>(buckets.map((bucket, index) => ({
    ...bucket, id: JSON.stringify([index, bucket.lower, bucket.upper]),
    range: histogramRange(bucket, unit), share: scale.total ? bucket.count / scale.total * 100 : 0,
  })));
  const dataColumns: TableColumn<BucketRow>[] = [
    { key: 'range', label: 'Bucket range' },
    { key: 'count', label: 'Samples', format: value => histogramCount(Number(value)) },
    { key: 'share', label: 'Share', format: value => `${Number(value).toFixed(1)}%` },
  ];
</script>
<div class="histogram" style:--histogram-color={chartColor(color)}>
  {#if error}<p class="histogram-empty" role="alert">{error}</p>
  {:else if loading}<p class="histogram-empty" role="status">Loading histogram…</p>
  {:else if !buckets.length}<p class="histogram-empty">No histogram samples in this scope and time range.</p>
  {:else}
    <div class="histogram-summary"><span>Samples</span><b>{histogramCount(scale.total)} samples · {buckets.length} buckets</b></div>
    <div class="histogram-scroll">
      <div class="histogram-chart" role="group" aria-label={label} style:min-width={`${Math.max(250, buckets.length * 14)}px`}>
        <div class="histogram-ticks" style:height={`${height}px`} aria-hidden="true">{#each scale.ticks as tick}<span>{histogramCount(tick)}</span>{/each}</div>
        <div class="histogram-bars" style:height={`${height}px`}>
          {#each buckets as bucket, index}
            <button type="button" class="histogram-slot" class:active={active === index}
              data-backend-control={onSelect ? true : undefined} disabled={!!onSelect && !!activity?.busy}
              aria-pressed={selected === index} aria-label={`${histogramRange(bucket, unit)}: ${histogramCount(bucket.count)} samples, ${percent(bucket)}`}
              aria-describedby={tooltipOpen && hover===index?tooltipId:undefined}
              title={onSelect && activity?.busy ? WAIT_FOR_DATA : undefined}
              onpointerenter={event => inspect(index,event.currentTarget)} onpointerleave={event => {if(document.activeElement!==event.currentTarget)closeTooltip();}}
              onfocus={event => inspect(index,event.currentTarget)} onblur={closeTooltip}
              onclick={() => { if(onSelect && activity?.busy)return; selected = selected === index ? null : index; onSelect?.(bucket); }}>
              <span class="histogram-bar" style:height={`${bucket.count / scale.maximum * 100}%`}></span>
            </button>
          {/each}
        </div>
        <div class="histogram-axis" aria-hidden="true">{#each buckets as bucket, index}{#if axisIndexes.has(index)}<span style:left={`${(index + .5) / buckets.length * 100}%`} class:first={index === 0} class:last={index === buckets.length - 1 && index !== 0}>{histogramRange(bucket, unit)}</span>{/if}{/each}</div>
      </div>
    </div>
    <p class="histogram-readout" aria-live="polite">{#if activeBucket}<b>{histogramRange(activeBucket, unit)}</b> · {histogramCount(activeBucket.count)} samples · {percent(activeBucket)}{:else}Hover or select a bucket to inspect its range and count.{/if}</p>
    <details class="histogram-data"><summary>View histogram data</summary>
      <div class="histogram-table">
        <DataTable rows={dataRows} columns={dataColumns} rowKey={row => row.id} rowLabel={row => row.range}
          label={`${label} data`} showPagination={false}>
          {#snippet detail(row: BucketRow)}
            <InlineDetails data={{ lower: row.lower, upper: row.upper, count: row.count }} title="Record details"/>
          {/snippet}
        </DataTable>
      </div>
    </details>
    <p class="histogram-note">Bucket widths are displayed equally. Ranges exclude the lower bound and include the upper bound.</p>
  {/if}
  <Tooltip id={tooltipId} anchorElement={tooltipAnchor??null} bind:open={tooltipOpen} placement="top" disabled={loading || !!error || !!onSelect && !!activity?.busy}
    header={activeBucket?histogramRange(activeBucket,unit):undefined}
    content={activeBucket?`${histogramCount(activeBucket.count)} samples\n${percent(activeBucket)} of samples`:''}>
    {#snippet trigger()}{/snippet}
  </Tooltip>
</div>
<style>
  .histogram {
    --histogram-line: var(--line);
    --histogram-ink: var(--ink);
    --histogram-muted: var(--muted);
    color: var(--histogram-ink);
    font-size: 11px;
  }
  .histogram-summary {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    gap: 8px;
    color: var(--histogram-muted);
    margin-bottom: 12px;
    font-size: 11px;
  }
  .histogram-summary b {
    color: var(--histogram-ink);
    font-weight: 500;
  }
  .histogram-scroll {
    overflow-x: auto;
  }
  .histogram-chart {
    position: relative;
    padding: 0 8px 36px 48px;
  }
  .histogram-ticks {
    position: absolute;
    top: 0;
    left: 0;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    color: var(--histogram-muted);
    font-size: 11px;
    padding-right: 5px;
  }
  .histogram-bars {
    display: flex;
    align-items: stretch;
    gap: 2px;
    border-bottom: 1px solid var(--histogram-line);
    background: repeating-linear-gradient(
      to top,
      transparent 0,
      transparent calc(50% - 1px),
      var(--histogram-line) 50%
    );
  }
  .histogram-slot {
    display: flex;
    align-items: flex-end;
    flex: 1 1 0;
    min-width: 0;
    padding: 0;
    border: 0;
    border-radius: 0;
    background: transparent;
  }
  .histogram-slot:focus-visible {
    outline: 2px solid var(--histogram-color);
    outline-offset: 2px;
  }
  .histogram-bar {
    width: 100%;
    display: block;
    background: var(--histogram-color);
    opacity: 0.8;
    border-radius: 3px 3px 0 0;
  }
  .histogram-slot.active .histogram-bar {
    opacity: 1;
  }
  .histogram-axis {
    position: relative;
    color: var(--histogram-muted);
    font-size: 11px;
    margin-top: 7px;
  }
  .histogram-axis span {
    position: absolute;
    max-width: 44%;
    text-align: center;
    transform: translateX(-50%);
    white-space: nowrap;
  }
  .histogram-axis .first {
    left: 0 !important;
    transform: none;
    text-align: left;
  }
  .histogram-axis .last {
    left: 100% !important;
    transform: translateX(-100%);
    text-align: right;
  }
  .histogram-readout {
    min-height: 16px;
    margin: 8px 0;
    color: var(--histogram-muted);
    font-size: 11px;
  }
  .histogram-readout b {
    color: var(--histogram-ink);
    font-weight: 500;
  }
  .histogram-data {
    color: var(--histogram-muted);
    font-size: 11px;
  }
  summary {
    cursor: pointer;
  }
  .histogram-table {margin-top:var(--space-2);min-width:0;}
  .histogram-note {
    margin: 8px 0 0;
    color: var(--histogram-muted);
    font-size: 11px;
    line-height: 1.5;
  }
  .histogram-empty {
    padding: 24px 10px;
    text-align: center;
    color: var(--histogram-muted);
    margin: 0;
  }
</style>
