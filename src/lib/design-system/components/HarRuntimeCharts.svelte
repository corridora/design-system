<script lang="ts">
  import type { BrowserTelemetry } from '../capture-diagnostics.js';
  let { data, originEpochMs, durationMs, cursorMs = 0, ontimechange }: {
    data: BrowserTelemetry | null; originEpochMs: number | null; durationMs: number; cursorMs?: number;
    ontimechange?: (ms: number) => void;
  } = $props();
  const offset = $derived(data && originEpochMs !== null ? data.startedAtEpochMs - originEpochMs : null);
  const end = $derived(Math.max(1, durationMs));
  const charts = $derived(data ? [
    { id: 'cpu', title: 'CPU utilization · page main thread', unit: '%', status: data.cpuStatus, max: 100,
      values: data.samples.map(sample => ({ ms: sample.ms, durationMs: sample.durationMs, value: sample.cpuPercent })) },
    { id: 'bandwidth', title: 'Received bandwidth · target HTTP data', unit: 'kbit/s', status: data.bandwidthStatus, max: 0,
      values: data.samples.map(sample => ({ ms: sample.ms, durationMs: sample.durationMs, value: sample.receivedBytes === null || !sample.durationMs ? null : sample.receivedBytes * 8 / sample.durationMs })) },
    { id: 'main-thread', title: 'Browser main thread · task time', unit: '% busy', status: data.mainThreadStatus, max: 100,
      values: data.samples.map(sample => ({ ms: sample.ms, durationMs: sample.durationMs, value: sample.mainThreadMs === null || !sample.durationMs ? null : Math.min(100, 100 * sample.mainThreadMs / sample.durationMs) })) },
  ] : []);
  const x = (ms: number) => 1000 * Math.max(0, Math.min(end, ms)) / end;
  function points(values: { ms: number; value: number | null; durationMs: number }[], max: number): string {
    let connected = false;
    let path = '';
    for (const sample of values) {
      const ms = sample.ms + (offset ?? 0);
      if (sample.value === null || ms < 0 || ms > end) { connected = false; continue; }
      path += `${connected ? 'L' : 'M'}${x(ms).toFixed(2)},${(58 - 54 * Math.min(1, sample.value / max)).toFixed(2)} `;
      connected = true;
    }
    return path;
  }
  function seek(event: MouseEvent) {
    if (!ontimechange || !event.detail) return;
    const box = event.currentTarget instanceof HTMLElement ? event.currentTarget.getBoundingClientRect() : null;
    if (box) ontimechange(Math.max(0, Math.min(end, (event.clientX - box.left) * end / box.width)));
  }
  function key(event: KeyboardEvent) {
    const ms = event.key === 'Home' ? 0 : event.key === 'End' ? end : event.key === 'ArrowLeft' ? Math.max(0, cursorMs - 100)
      : event.key === 'ArrowRight' ? Math.min(end, cursorMs + 100) : null;
    if (ms !== null) { event.preventDefault(); ontimechange?.(ms); }
  }
</script>

<div class="runtime-charts">
  {#if !data}<p>Runtime charts were not captured for this result.</p>
  {:else if offset === null}<p>Runtime samples are retained, but alignment to this capture is unavailable.</p>
  {:else}
    <p>Elapsed time from this capture · {data.intervalMs} ms sampling · clock mapping ±{Math.ceil(data.clockUncertaintyMs)} ms.</p>
    <p>CPU covers the page main thread using thread-clock task counters. Main-thread busy time uses wall-clock counters. These exclude other browser processes and are not whole-device utilization. Bandwidth uses received encoded data events, not configured speed or estimated HAR throughput.</p>
    {#if data.status !== 'ready' || data.dropped}<p role="status">Coverage {data.status}; {data.dropped} records omitted. Gaps and unsupported collectors are unavailable, not measured zero.</p>{/if}
    {#each charts as chart (chart.id)}
      {@const max = chart.max || Math.max(1, ...chart.values.map(sample => sample.value ?? 0))}
      <section aria-label={chart.title}>
        <div class="chart-heading"><h4>{chart.title}</h4><span>{chart.unit}</span></div>
        {#if chart.status !== 'ready'}<p>Unsupported by the captured browser.</p>
        {:else if !chart.values.some(sample => sample.value !== null && sample.ms + offset >= 0 && sample.ms + offset <= end)}<p>No samples in this capture window.</p>
        {:else}
          <button type="button" class="chart" aria-label={`Seek using ${chart.title}`} onclick={seek} onkeydown={key}>
            <svg viewBox="0 0 1000 62" preserveAspectRatio="none" role="img" aria-label={`${chart.title}, up to ${max.toFixed(1)} ${chart.unit}`}>
              <path d="M0 58H1000" class="axis"/>
              <path d={points(chart.values, max)} class="series"/>
              {#if cursorMs >= 0 && cursorMs <= end}<path d={`M${x(cursorMs)} 0V62`} class="cursor"/>{/if}
            </svg>
          </button>
        {/if}
      </section>
    {/each}
    <section aria-label="Long tasks">
      <div class="chart-heading"><h4>Long tasks · main document</h4><span>50 ms threshold</span></div>
      {#if data.longTasksStatus !== 'ready'}<p>Long-task observation is unsupported by the captured browser.</p>
      {:else}
        <button type="button" class="chart tasks" aria-label="Seek using long tasks" onclick={seek} onkeydown={key}>
          <svg viewBox="0 0 1000 34" preserveAspectRatio="none" role="img" aria-label={`${data.longTasks.filter(task => task.ms + offset <= end && task.ms + offset + task.durationMs >= 0).length} recorded long tasks in this window`}>
            <path d="M0 30H1000" class="axis"/>
            {#each data.longTasks.filter(task => task.ms + offset <= end && task.ms + offset + task.durationMs >= 0) as task}
              <rect x={x(task.ms + offset)} y="4" width={Math.max(1, x(task.ms + offset + task.durationMs) - x(task.ms + offset))} height="24"><title>{task.durationMs.toFixed(1)} ms at {((task.ms + offset) / 1000).toFixed(3)} s</title></rect>
            {/each}
            {#if cursorMs >= 0 && cursorMs <= end}<path d={`M${x(cursorMs)} 0V34`} class="cursor"/>{/if}
          </svg>
        </button>
        {#if !data.longTasks.length}<p>No long tasks were observed during supported collection.</p>{/if}
      {/if}
    </section>
    <div class="time-labels"><span>0 s</span><span>{(end / 2000).toFixed(2)} s</span><span>{(end / 1000).toFixed(2)} s</span></div>
  {/if}
</div>

<style>
  .runtime-charts { display: grid; gap: var(--space-3); min-width: 0; }
  p { margin: 0; color: var(--muted); font-size: var(--font-size-nested); }
  .chart-heading, .time-labels { display: flex; justify-content: space-between; gap: var(--space-2); font-size: var(--font-size-nested); }
  h4 { margin: 0; font-weight: 600; font-size: inherit; }
  .chart { display: block; width: 100%; height: 64px; min-height: 0; max-height: none; padding: 0; overflow: hidden; border: 1px solid var(--line); border-radius: var(--radius-sm); background: var(--surface-sunken); cursor: crosshair; }
  .tasks { height: 36px; }
  svg { display: block; width: 100%; height: 100%; }
  .axis { stroke: var(--line); stroke-width: 1; }
  .series { stroke: var(--info); stroke-width: 2; fill: none; vector-effect: non-scaling-stroke; }
  .cursor { stroke: var(--har-cursor-color, var(--theme-danger)); stroke-width: 1; vector-effect: non-scaling-stroke; }
  rect { fill: var(--warning); }
</style>
