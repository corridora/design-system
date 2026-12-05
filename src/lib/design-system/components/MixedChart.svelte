<script lang="ts">
  import {onMount} from 'svelte';
  import {useDataRegion} from '../request-activity.svelte.js';
  const register=useDataRegion();onMount(()=>register?.());
  import DataTable from "./DataTable.svelte";
  import type { TableColumn } from '../types.js';
  import type { MixedChartSeries } from '../mixed-chart.js';
  import { chartAxisMaximum, lineSegments } from '../mixed-chart.js';
  import { useDateFormatting } from '../date-format-context.js';
  import { chartTimeTick } from '../time-series.js';
  let { series = [], label = 'Mixed chart', leftUnit = 'ms', rightUnit = 'score',
    domain, stepSeconds = 300, height = 300, showZoomControls = true, onSelect }:
    { series?: MixedChartSeries[]; label?: string; leftUnit?: string; rightUnit?: string;
      domain?: { first: number; last: number }; stepSeconds?: number; height?: number;
      /** Show pan, zoom, and reset controls above the chart. */
      showZoomControls?: boolean;
      /** Select the nearest timestamp by clicking or pressing Enter or Space. */
      onSelect?: (timestamp: number) => void } = $props();
  const dates = useDateFormatting();
  const number = new Intl.NumberFormat('en', { maximumSignificantDigits: 5 });
  let zoom = $state(1);
  let position = $state(1);
  let inspected = $state<number | null>(null);
  let hoveredMetric = $state<string | null>(null);
  let plot = $state<SVGSVGElement>();
  let frame = $state<HTMLDivElement>();
  let tooltipX = $state(8);
  const instanceId = $props.id();
  const tooltipId = `${instanceId}-values`;
  const timestamps = $derived([...new Set(series.flatMap(entry => entry.points.map(point => point.timestamp)).filter(Number.isFinite))].sort((a,b) => a-b));
  const bounds = $derived(domain ?? { first: timestamps[0] ?? 0, last: timestamps.at(-1) ?? 0 });
  const step = $derived(Number.isFinite(stepSeconds) && stepSeconds > 0 ? stepSeconds * 1000 : 300_000);
  const span = $derived(Math.max(step, bounds.last - bounds.first));
  const visibleSpan = $derived(span / zoom);
  const first = $derived(bounds.first + (span - visibleSpan) * position);
  const last = $derived(first + visibleSpan);
  const visibleTimes = $derived(timestamps.filter(time => time >= first && time <= last));
  const activeTime = $derived(inspected != null && visibleTimes.includes(inspected) ? inspected : null);
  const metricKey = (entry:MixedChartSeries) => `${entry.axis ?? 'left'}:${entry.stack ?? entry.id}`;
  const tooltipSeries = $derived(series.map((entry,index)=>({entry,index})).filter(({entry})=>hoveredMetric===null || metricKey(entry)===hoveredMetric));
  const groups = $derived([...new Set(series.filter(entry => entry.type === 'bar').map(metricKey))]);
  const leftMax = $derived(chartAxisMaximum(series, 'left', first, last));
  const rightMax = $derived(chartAxisMaximum(series, 'right', first, last));
  const hasLeft = $derived(series.some(entry => entry.axis !== 'right'));
  const hasRight = $derived(series.some(entry => entry.axis === 'right'));
  const width = 960, left = 80, plotWidth = 800, top = 25;
  const plotHeight = $derived(Math.max(120, height - 65));
  const x = (time: number) => left + padding + (time - first) / visibleSpan * (plotWidth - padding * 2);
  const y = (value: number, axis: 'left' | 'right' = 'left') => top + plotHeight * (1 - value / (axis === 'right' ? rightMax : leftMax));
  const barWidth = $derived(Math.min(26, Math.max(.25, (plotWidth - 32) * step / visibleSpan * .72 / Math.max(1, groups.length))));
  const padding = $derived(Math.max(16, barWidth * groups.length / 2 + 4));
  const pointMaps = $derived(series.map(entry => new Map(entry.points.map(point => [point.timestamp, point]))));
  const observedTimes = $derived(timestamps.filter(time => pointMaps.some(points => {
    const point = points.get(time); return point != null && (point.measurement !== undefined ? point.measurement : point.value) != null;
  })));
  type ChartDataRow = { timestamp: number; [key: string]: number | null };
  const rows = $derived<ChartDataRow[]>(observedTimes.map(timestamp => ({
    timestamp,
    ...Object.fromEntries(series.map((_entry, index) => {
      const point = pointMaps[index].get(timestamp);
      const measurement = point?.measurement !== undefined ? point.measurement : point?.value;
      return [`metric${index}`, measurement != null && Number.isFinite(measurement) ? measurement : null];
    })),
  })));
  const columns = $derived<TableColumn<ChartDataRow>[]>([
    { key: 'timestamp', label: 'Timestamp', format: value => dates.fmtTime(Number(value)) },
    ...series.map((entry, index) => ({
      key: `metric${index}`,
      label: `${entry.label} (${entry.axis === 'right' ? rightUnit : leftUnit})`,
      format: (value: ChartDataRow[keyof ChartDataRow]) => format(value, entry),
    })),
  ]);
  const hasValues = $derived(series.some(entry => entry.points.some(point => point.value != null && Number.isFinite(point.value))));
  $effect(() => { series; domain; zoom = 1; position = 1; inspected = null; });
  $effect(() => { first; last; inspected = null; });
  function barPath(entry: MixedChartSeries) {
    const group = groups.indexOf(metricKey(entry));
    let path = '';
    for (const point of entry.points) {
      if (point.timestamp < first || point.timestamp > last || point.value == null || !Number.isFinite(point.value) || point.lower === null) continue;
      const lower = point.lower ?? 0;
      const px = x(point.timestamp) + (group - groups.length / 2) * barWidth;
      const py = y(lower + point.value, entry.axis);
      const bottom = y(lower, entry.axis);
      path += `M${px},${py}h${barWidth * .9}v${bottom-py}h${-barWidth*.9}Z`;
    }
    return path;
  }
  function linePath(entry: MixedChartSeries) {
    const visible = entry.points.filter(point => point.timestamp >= first && point.timestamp <= last);
    const points = entry.connectNulls ? visible.filter(point => point.value != null && Number.isFinite(point.value)) : visible;
    return lineSegments(points)
      .map(segment => segment.map((point,index) => `${index ? 'L' : 'M'}${x(point.timestamp)},${y(point.value!,entry.axis)}`).join(' ')).join(' ');
  }
  function dots(entry: MixedChartSeries) {
    return entry.points.filter(point => point.timestamp >= first && point.timestamp <= last && point.value != null && Number.isFinite(point.value))
      .map(point => `M${x(point.timestamp)-2},${y(point.value!,entry.axis)}a2,2 0 1,0 4,0a2,2 0 1,0 -4,0`).join(' ');
  }
  function showTime(time: number | undefined, metric: string | null = null) {
    inspected = time ?? null;
    hoveredMetric = metric;
    if (time == null || !plot || !frame) return;
    const rect = plot.getBoundingClientRect();
    tooltipX = rect.left - frame.getBoundingClientRect().left + x(time) / width * rect.width + 12;
  }
  function nearestTime(clientX: number) {
    const rect = plot?.getBoundingClientRect();
    if (!rect || !visibleTimes.length) return undefined;
    const target = first + (((clientX - rect.left) / rect.width * width - left - padding) / (plotWidth - padding * 2)) * visibleSpan;
    // Binary search avoids scanning every bucket on pointer movement.
    let lo = 0, hi = visibleTimes.length - 1;
    while (lo < hi) { const mid = Math.floor((lo+hi)/2); if (visibleTimes[mid] < target) lo = mid+1; else hi = mid; }
    return lo > 0 && Math.abs(visibleTimes[lo-1]-target) < Math.abs(visibleTimes[lo]-target) ? visibleTimes[lo-1] : visibleTimes[lo];
  }
  function inspect(event: PointerEvent) {
    const mark = event.target instanceof Element ? event.target.closest('[data-series-id]') : null;
    const entry = series.find(entry=>entry.id===mark?.getAttribute('data-series-id'));
    if (!entry) { inspected=null; hoveredMetric=null; return; }
    showTime(nearestTime(event.clientX),metricKey(entry));
  }
  function navigate(event: KeyboardEvent) {
    if (onSelect && activeTime != null && ['Enter', ' '].includes(event.key)) {
      event.preventDefault(); onSelect(activeTime); return;
    }
    if (event.key === 'Escape') { inspected = null; event.preventDefault(); return; }
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    const index = activeTime == null ? 0 : visibleTimes.indexOf(activeTime);
    showTime(visibleTimes[event.key === 'Home' ? 0 : event.key === 'End' ? visibleTimes.length - 1 :
      Math.max(0, Math.min(visibleTimes.length - 1, index + (event.key === 'ArrowLeft' ? -1 : 1)))]);
  }
  const format = (value: number | null | undefined, entry: MixedChartSeries) =>
    value == null || !Number.isFinite(value) ? 'No data' : `${number.format(value)} ${entry.axis === 'right' ? rightUnit : leftUnit}`.trim();
</script>

<div class="mixed-chart">
  <div class="chart-toolbar">
    {#if showZoomControls}
    <div class="zoom-controls" role="group" aria-label="Chart time window">
      <button type="button" aria-label="Pan earlier" disabled={zoom === 1 || position <= 0} onclick={() => position = Math.max(0,position-.25)}>←</button>
      <button type="button" aria-label="Zoom in" disabled={visibleSpan <= step * 2} onclick={() => zoom = Math.min(zoom*2,Math.max(1,span/(step*2)))}>+</button>
      <button type="button" aria-label="Zoom out" disabled={zoom === 1} onclick={() => zoom = Math.max(1,zoom/2)}>−</button>
      <button type="button" disabled={zoom === 1} onclick={() => { zoom=1; position=1; }}>Reset zoom</button>
      <button type="button" aria-label="Pan later" disabled={zoom === 1 || position >= 1} onclick={() => position = Math.min(1,position+.25)}>→</button>
    </div>
    {/if}
  </div>
  {#if !series.length || !timestamps.length}<p class="empty">No chart data for the selected metrics and percentiles.</p>
  {:else}
    {#if !hasValues}<p class="empty">No complete timing percentile sets to plot. Available measurements remain in chart data.</p>{/if}
    <div class="chart-frame" bind:this={frame}>
    <div class="chart-scroll" onscroll={() => inspected = null}>
      <button type="button" class="chart-plot" aria-label={`${label}. Show values; use arrow keys to move between timestamps.${onSelect ? ' Press Enter or Space to select a timestamp.' : ''}`}
        aria-describedby={activeTime != null ? tooltipId : undefined}
        onpointermove={inspect} onpointerdown={inspect} onpointerleave={event => { if (event.pointerType !== 'touch') inspected = null; }}
        onfocus={event => { if (activeTime == null && event.currentTarget.matches(':focus-visible')) showTime(visibleTimes.at(-1)); }} onblur={() => inspected = null}
        onclick={event => {
          if (event.detail===0 && activeTime == null) showTime(visibleTimes.at(-1));
          else if (event.detail>0 && onSelect) {
            const time = nearestTime(event.clientX);
            if (time != null) { showTime(time); onSelect(time); }
          }
        }} onkeydown={navigate}>
      <svg bind:this={plot} viewBox={`0 0 ${width} ${height}`} role="img" aria-label={label}>
        <title>{label}</title>
        {#each [0,.25,.5,.75,1] as tick}
          <line class="grid-line" x1={left} x2={left+plotWidth} y1={top+plotHeight*(1-tick)} y2={top+plotHeight*(1-tick)}/>
          {#if hasLeft}<text class="axis" x={left-8} y={top+plotHeight*(1-tick)+3} text-anchor="end">{`${number.format(leftMax*tick)} ${leftUnit}`.trim()}</text>{/if}
          {#if hasRight}<text class="axis" x={left+plotWidth+8} y={top+plotHeight*(1-tick)+3}>{`${number.format(rightMax*tick)} ${rightUnit}`.trim()}</text>{/if}
        {/each}
        {#each series as entry (entry.id)}
          {#if entry.type === 'bar'}<path data-series-id={entry.id} d={barPath(entry)} fill={entry.color} opacity=".88"/>
          {:else}<path data-series-id={entry.id} d={linePath(entry)} fill="none" stroke={entry.color} stroke-width="2"/>
            {#if entry.showPoints !== false}<path data-series-id={entry.id} d={dots(entry)} fill={entry.color}/>{/if}
            <path data-series-id={entry.id} d={linePath(entry)} fill="none" stroke="transparent" stroke-width="12" pointer-events="stroke"/>
          {/if}
        {/each}
        {#if activeTime != null}<line class="crosshair" x1={x(activeTime)} x2={x(activeTime)} y1={top} y2={top+plotHeight}/>{/if}
        {#each [0,.5,1] as fraction}
          <text class="axis" x={left+plotWidth*fraction} y={height-9} text-anchor={fraction===0?'start':fraction===1?'end':'middle'}>{chartTimeTick(first+visibleSpan*fraction,visibleSpan,dates.fmtTime)}</text>
        {/each}
      </svg>
      </button>
    </div>
    {#if activeTime != null}
      <div class="chart-tooltip" id={tooltipId} role="tooltip" style:left={`clamp(8px, ${tooltipX}px, max(8px, calc(100% - 268px)))`}>
        <b>{dates.fmtTime(activeTime)}</b>
        <div class="measurements">{#each tooltipSeries as {entry,index} (entry.id)}{@const point=pointMaps[index].get(activeTime)}
          <span><i style:background={entry.color}></i>{entry.label}<strong>{format(point?.measurement !== undefined ? point.measurement : point?.value,entry)}</strong></span>
        {/each}</div>
      </div>
    {/if}
    </div>
    <details class="chart-data"><summary>View chart data · {observedTimes.length.toLocaleString()} timestamps</summary>
      <div class="chart-data-table">
        <DataTable {rows} {columns} rowKey={row => String(row.timestamp)} label={`${label} data`}
          expandable={false} pageSize={100} showFiltering={false}/>
      </div>
    </details>
  {/if}
</div>
<style>
  .mixed-chart {
    color: var(--ink);
    font-size: 11px;
    min-width: 0;
  }
  .zoom-controls {
    display: flex;
    align-items: center;
    gap: 5px;
  }
  .chart-toolbar:not(:has(> *)) {display:none;}
  .chart-toolbar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 8px;
    color: var(--muted);
    margin-bottom: 10px;
  }
  button {
    border: 1px solid var(--line);
    background: transparent;
    color: inherit;
    padding: 4px 8px;
    border-radius: 4px;
    font-size: 11px;
    cursor: pointer;
  }
  button:disabled {
    opacity: 0.4;
    cursor: default;
  }
  button:focus-visible {
    outline: 2px solid var(--purple);
    outline-offset: 2px;
  }
  .chart-scroll {
    overflow-x: auto;
  }
  svg {
    display: block;
    width: 100%;
    min-width: 650px;
  }
  .grid-line {
    stroke: var(--chart-grid-color);
    stroke-width: 1;
  }
  .crosshair {
    stroke: var(--muted);
    stroke-dasharray: 3 4;
    opacity: 0.6;
    pointer-events: none;
  }
  .axis {
    fill: var(--chart-axis-ink);
    font-size: var(--chart-axis-font-size);
    font-weight: var(--font-weight-normal);
    font-family: var(--font-mono);
    font-variant-numeric: tabular-nums;
  }
  .chart-frame {
    position: relative;
  }
  .chart-plot {
    display: block;
    width: 100%;
    min-width: 650px;
    height: auto;
    border: 0;
    border-radius: 0;
    padding: 0;
    background: transparent;
    cursor: crosshair;
  }
  .chart-plot:focus-visible {
    outline-offset: -2px;
  }
  .chart-tooltip {
    position: absolute;
    top: 8px;
    z-index: 2;
    box-sizing: border-box;
    width: 260px;
    max-width: calc(100% - 16px);
    padding: 12px;
    background: var(--surface);
    border: 1px solid var(--line);
    border-radius: 6px;
    box-shadow: 0 4px 16px var(--palette-slate-alpha-950);
    pointer-events: none;
  }
  .chart-tooltip b {
    font-weight: 600;
    font-size: 11px;
  }
  .measurements {
    display: grid;
    gap: 8px;
    margin-top: 10px;
  }
  .measurements span {
    display: flex;
    align-items: center;
    gap: 5px;
    font-size: 11px;
    color: var(--muted);
  }
  .measurements i {
    width: 7px;
    height: 7px;
    border-radius: 2px;
    flex-shrink: 0;
  }
  .measurements strong {
    font-weight: 500;
    color: var(--ink);
    margin-left: auto;
  }
  .chart-data {
    margin-top: 8px;
    font-size: 11px;
    color: var(--muted);
  }
  summary {
    cursor: pointer;
  }
  .chart-data-table {
    margin-top: 10px;
  }
  .chart-data-table :global(.table-wrap) {
    max-height: 360px;
  }
  .empty {
    color: var(--muted);
    padding: 24px 10px;
    text-align: center;
  }
</style>
