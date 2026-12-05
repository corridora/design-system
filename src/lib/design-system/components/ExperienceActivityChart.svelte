<script lang="ts">
  import MixedChart from './MixedChart.svelte';
  import type { MixedChartSeries } from '../mixed-chart.js';

  type ExperienceActivityBucket = {
    from: string;
    to: string;
    /** Total HTTP requests in the interval. Preferred over spans when available. */
    requests?: number | null;
    /** Fallback measurement, not interchangeable with a request count. */
    spans?: number | null;
    /** Error count for the same measurement population. */
    errors: number;
  };

  let { buckets = [], height = 180, label = 'Experience request and error activity', onSelect }:
    { buckets?: ExperienceActivityBucket[]; height?: number; label?: string;
      onSelect?: (bucket: ExperienceActivityBucket) => void } = $props();

  const valid = (value: number | null | undefined): value is number =>
    typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;
  const source = $derived(buckets.length > 0 && buckets.every(bucket => valid(bucket.requests))
    ? 'requests' : 'spans');
  // Never mix request and span counts within one chart or silently label sessions as requests.
  const supported = $derived(buckets.every(bucket =>
    valid(source === 'requests' ? bucket.requests : bucket.spans) &&
    valid(bucket.errors) &&
    bucket.errors <= (source === 'requests' ? bucket.requests! : bucket.spans!) &&
    Number.isFinite(Date.parse(bucket.from)) && Number.isFinite(Date.parse(bucket.to)) &&
    Date.parse(bucket.from) < Date.parse(bucket.to)));
  const values = $derived(buckets.map(bucket => ({
    ...bucket,
    timestamp: (Date.parse(bucket.from) + Date.parse(bucket.to)) / 2,
    total: source === 'requests' ? bucket.requests ?? 0 : bucket.spans ?? 0,
  })).sort((a, b) => a.timestamp - b.timestamp));
  const nonErrorLabel = $derived(`Non-error ${source}`);
  const domain = $derived({
    first: values.length ? Math.min(...values.map(bucket => Date.parse(bucket.from))) : 0,
    last: values.length ? Math.max(...values.map(bucket => Date.parse(bucket.to))) : 0,
  });
  const stepSeconds = $derived(values.length
    ? Math.min(...values.map(bucket => (Date.parse(bucket.to) - Date.parse(bucket.from)) / 1000)) : 1);
  const series = $derived<MixedChartSeries[]>([
    { id: source, label: nonErrorLabel, type: 'bar', stack: 'activity', color: 'var(--site-blue)',
      points: values.map(bucket => ({ timestamp: bucket.timestamp, value: bucket.total - bucket.errors })) },
    { id: 'errors', label: 'Errors', type: 'bar', stack: 'activity', color: 'var(--palette-red-500)',
      points: values.map(bucket => ({
        timestamp: bucket.timestamp, value: bucket.errors, lower: bucket.total - bucket.errors,
      })) },
  ]);
  function select(timestamp: number) {
    const bucket = values.find(bucket => bucket.timestamp === timestamp);
    if (bucket) onSelect?.(bucket);
  }
</script>

<div class="experience-activity" role="group" aria-label={label}>
  {#if !buckets.length}
    <p class="empty">No activity data for this time range.</p>
  {:else if !supported}
    <p class="empty" role="status">Comparable {source} and error counts are unavailable for this time range.</p>
  {:else}
    <div class="legend" aria-label="Chart series">
      <span><i class="key non-error"></i>{nonErrorLabel}</span>
      <span><i class="key errors"></i>Errors</span>
      <span class="measurement">Measured in {source} (errors are included in the total)</span>
    </div>
    <MixedChart {series} {domain} {stepSeconds} {height} {label} leftUnit="" rightUnit=""
      showZoomControls={false} onSelect={onSelect ? select : undefined}/>
  {/if}
</div>

<style>
  .experience-activity { min-width: 0; }
  .legend { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 16px; margin-bottom: 12px; font-size: var(--font-size-ui); }
  .legend > span { display: inline-flex; align-items: center; gap: 6px; }
  .legend .measurement { color: var(--muted); }
  .key { display: inline-block; width: 10px; height: 10px; border-radius: var(--radius-xs); }
  .key.non-error { background: var(--site-blue); }
  .key.errors { background: var(--palette-red-500); }
  .empty { color: var(--muted); font-size: var(--font-size-ui); }
</style>
