<script module lang="ts">
  import type { Har } from '@corridora/waterfall';
  import type { HarMediaFrame, HarMediaMilestone } from '../har-media.js';
  import type { BrowserTelemetry } from '../capture-diagnostics.js';
  import type { HarServerOptions } from '../har-server.js';
  export interface HarComparisonCapture extends HarServerOptions {
    label: string; key: string; har?: Har | null; frames: HarMediaFrame[]; videoSrc?: string | null;
    milestones?: HarMediaMilestone[]; durationMs?: number; note?: string; telemetry?: BrowserTelemetry | null; originEpochMs?: number | null; mediaAligned?: boolean;
  }
</script>
<script lang="ts">
  import { untrack } from 'svelte';
  import HarMediaWaterfall from './HarMediaWaterfall.svelte';
  import ButtonGroup from './ButtonGroup.svelte';
  import { harMediaAxis } from '../har-media.js';
  let { captures }: { captures: HarComparisonCapture[] } = $props();
  let cursor = $state(0);
  let playing = $state(false);
  let rate = $state(1);
  let observedEnds = $state<Record<string, number>>({});
  let animation = 0;
  let last = 0;
  const identity = $derived(captures.map(capture => capture.key).join('|'));
  const end = $derived(Math.max(0, ...captures.map(capture => {
    const axis = harMediaAxis(capture.har);
    return Math.max(observedEnds[capture.key] ?? 0, capture.durationMs ?? 0, capture.frames.at(-1)?.ms ?? 0, (axis.offsetMs ?? 0) + axis.durationMs);
  })));
  function pause() { playing = false; cancelAnimationFrame(animation); }
  function seek(ms: number) { cursor = Math.max(0, Math.min(end, ms)); }
  function tick(now: number) {
    if (!playing) return;
    seek(cursor + (now - last) * rate);
    last = now;
    if (cursor >= end) pause();
    else animation = requestAnimationFrame(tick);
  }
  function toggle() {
    if (playing) { pause(); return; }
    if (cursor >= end) cursor = 0;
    playing = true; last = performance.now(); animation = requestAnimationFrame(tick);
  }
  $effect(() => { void identity; untrack(() => { pause(); cursor = 0; observedEnds = {}; }); });
  $effect(() => () => cancelAnimationFrame(animation));
</script>

<section class="comparison" aria-label="Synchronized capture comparison">
  <div class="controls">
    <ButtonGroup label="Comparison playback" align="start" compact>
      <button type="button" disabled={end <= 0} onclick={toggle}>{playing ? 'Pause comparison' : 'Play comparison'}</button>
      <button type="button" disabled={end <= 0} onclick={() => { pause(); seek(0); }}>Reset comparison</button>
    </ButtonGroup>
    <label class="time">Shared elapsed time <output>{(cursor / 1000).toFixed(3)} s</output>
      <input type="range" aria-label="Comparison time" aria-valuetext={`${(cursor / 1000).toFixed(3)} seconds`} min="0" max={end} step="1" value={cursor}
        disabled={end <= 0} oninput={event => seek(event.currentTarget.valueAsNumber)}/>
    </label>
    <label class="speed">Speed<select aria-label="Comparison playback speed" bind:value={rate}><option value={0.25}>0.25×</option><option value={0.5}>0.5×</option><option value={1}>1×</option><option value={2}>2×</option></select></label>
  </div>
  <p>Both captures use absolute elapsed time from their selected navigation or step. Shorter captures end without stretching. Different test conditions remain differences, not controlled experimental evidence.</p>
  <div class="captures">
    {#each captures as capture (capture.key)}
      <section aria-label={capture.label}>
        <h3>{capture.label}</h3>
        <HarMediaWaterfall har={capture.har} frames={capture.frames} videoSrc={capture.videoSrc} durationMs={capture.durationMs}
          serverSpans={capture.serverSpans} requestContext={capture.requestContext}
          captureKey={capture.key} mediaNote={capture.note} label={`${capture.label} network waterfall`} expanded
          controlled cursorMs={cursor} playbackActive={playing} playbackSpeed={rate} ontimechange={seek}
          milestones={capture.milestones} telemetry={capture.telemetry} originEpochMs={capture.originEpochMs} mediaAligned={capture.mediaAligned ?? true}
          ondurationchange={duration => { if (Number.isFinite(duration) && duration > 0 && observedEnds[capture.key] !== duration) observedEnds = { ...observedEnds, [capture.key]: duration }; }}/>
      </section>
    {/each}
  </div>
</section>

<style>
  .comparison { display: grid; gap: var(--space-3); min-width: 0; }
  .controls { display: flex; flex-wrap: wrap; gap: var(--space-3); align-items: end; }
  .time { flex: 1 1 240px; display: grid; }
  .speed { display: grid; }
  .captures { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: var(--space-4); min-width: 0; }
  .captures > section { min-width: 0; }
  h3 { font-size: var(--font-size-ui); }
  p, label { margin: 0; font-size: var(--font-size-nested); color: var(--muted); }
  @media (max-width: 950px) { .captures { grid-template-columns: minmax(0, 1fr); } }
</style>
