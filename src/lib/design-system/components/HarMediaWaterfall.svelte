<script module lang="ts">
  import type { Har } from '@corridora/waterfall';
  import type { HarMediaFrame, HarMediaMilestone } from '../har-media.js';
  import type { BrowserTelemetry } from '../capture-diagnostics.js';
  import type { HarServerOptions } from '../har-server.js';
  export interface HarMediaWaterfallProps extends HarServerOptions {
    har?: Har | null;
    frames?: HarMediaFrame[];
    videoSrc?: string | null;
    durationMs?: number;
    captureKey?: string;
    label?: string;
    mediaNote?: string;
    expanded?: boolean;
    cursorMs?: number;
    controlled?: boolean;
    playbackActive?: boolean;
    playbackSpeed?: number;
    ontimechange?: (ms: number) => void;
    ondurationchange?: (durationMs: number) => void;
    telemetry?: BrowserTelemetry | null;
    originEpochMs?: number | null;
    mediaAligned?: boolean;
    milestones?: HarMediaMilestone[];
  }
</script>

<script lang="ts">
  import { untrack, tick } from 'svelte';
  import HarWaterfall from './HarWaterfall.svelte';
  import SubPanel from './SubPanel.svelte';
  import HarRuntimeCharts from './HarRuntimeCharts.svelte';
  import ButtonGroup from './ButtonGroup.svelte';
  import { frameAtTime, harMediaAxis } from '../har-media.js';

  let { har = null, serverSpans, requestContext, frames = [], videoSrc = null, durationMs = 0, captureKey = '',
    label = 'Network request waterfall', mediaNote = '', expanded = $bindable(false), cursorMs, controlled = false, playbackActive = false, playbackSpeed = 1, ontimechange, ondurationchange, telemetry = null, originEpochMs = null, mediaAligned = true, milestones = [] }: HarMediaWaterfallProps = $props();
  const uid = $props.id();
  const recorded = $derived(frames.filter(frame => frame.src && Number.isFinite(frame.ms) && frame.ms >= 0).toSorted((a, b) => a.ms - b.ms));
  const measuredAxis = $derived(harMediaAxis(har));
  const axis = $derived(mediaAligned ? measuredAxis : { ...measuredAxis, offsetMs: null });
  let cursor = $state(0);
  let playing = $state(false);
  let video = $state<HTMLVideoElement>();
  let strip = $state<HTMLElement>();
  let videoDuration = $state(0);
  let videoError = $state(false);
  let failedFrames = $state<string[]>([]);
  let playbackRate = $state(1);
  let animation = 0;
  let lastTick = 0;
  let following = true;
  let programmaticScroll = false;
  let manualScroll = false;
  let scrollAnimation = 0;
  let pendingVideoSeek: number | null = null;
  let windowStart = $state(0);
  let stride = $state(108);
  let clockSource: 'video' | 'frames' = 'frames';
  const windowSize = 64;
  const visibleFrames = $derived(recorded.slice(windowStart, windowStart + windowSize));
  const jumps = $derived(mediaAligned ? milestones.filter(value => value.label && Number.isFinite(value.ms) && value.ms >= 0 && value.ms <= end).slice(0, 12) : []);
  const end = $derived(Math.max(Number.isFinite(durationMs) ? durationMs : 0, recorded.at(-1)?.ms ?? 0, videoDuration, (axis.offsetMs ?? 0) + axis.durationMs));
  const selected = $derived(frameAtTime(recorded, cursor));
  $effect(() => { const measured = end; untrack(() => ondurationchange?.(measured)); });
  const available = $derived(recorded.length > 0 || (!!videoSrc && !videoError));
  const time = (ms: number) => `${(ms / 1000).toFixed(3)} s`;

  function pause() {
    playing = false;
    cancelAnimationFrame(animation);
    video?.pause();
  }

  function seek(ms: number, follow = true, notify = true) {
    cursor = Math.max(0, Math.min(end, ms));
    if (notify) ontimechange?.(cursor);
    following = follow;
    if (follow) manualScroll = false;
    if (video && !videoError && video.readyState > 0) {
      const seconds = videoDuration > 0 ? Math.min(cursor, videoDuration) / 1000 : cursor / 1000;
      if (!controlled && videoDuration > 0 && cursor > videoDuration) pause();
      if (Math.abs(video.currentTime - seconds) > (controlled && playbackActive ? 0.15 : 0.001)) { pendingVideoSeek = seconds; video.currentTime = seconds; }
    }
  }

  function videoSeeked() {
    if (!video || controlled) return;
    // A recording can end before the HAR/frames; a clamped programmatic seek
    // must not pull the shared cursor back from the selected later time.
    if (pendingVideoSeek === null || Math.abs(video.currentTime - pendingVideoSeek) > 0.01) cursor = video.currentTime * 1000;
    pendingVideoSeek = null;
  }

  function animate(now: number) {
    if (!playing) return;
    cursor = clockSource === 'video' && video && !videoError ? Math.min(end, video.currentTime * 1000)
      : Math.min(end, cursor + (now - lastTick) * playbackRate);
    lastTick = now;
    ontimechange?.(cursor);
    if (cursor >= end) { pause(); return; }
    animation = requestAnimationFrame(animate);
  }

  function startClock() {
    if (controlled) return;
    if (!expanded) { pause(); return; }
    if (playing) return;
    following = true;
    playing = true;
    lastTick = performance.now();
    animation = requestAnimationFrame(animate);
  }

  async function play() {
    if (playing) { pause(); return; }
    if (cursor >= end) seek(0);
    if (video && !videoError && (videoDuration <= 0 || cursor < videoDuration)) {
      clockSource = 'video';
      const recording = video;
      try { await recording.play(); } catch { if (video === recording) videoError = true; }
      if (video !== recording || !videoError) return; // The play event starts the clock.
    }
    if (recorded.length) { clockSource = 'frames'; startClock(); }
  }

  function navigateFrame(index: number) {
    const frame = recorded[Math.min(recorded.length - 1, Math.max(0, index))];
    if (frame) seek(frame.ms);
  }

  async function frameKey(event: KeyboardEvent, index: number) {
    const next = event.key === 'ArrowRight' ? Math.min(recorded.length - 1, index + 1)
      : event.key === 'ArrowLeft' ? Math.max(0, index - 1) : event.key === 'Home' ? 0 : event.key === 'End' ? recorded.length - 1 : null;
    if (next === null) return;
    event.preventDefault();
    navigateFrame(next);
    await tick();
    strip?.querySelector<HTMLButtonElement>(`[data-frame-index="${next}"]`)?.focus({ preventScroll: true });
  }

  function beginManualScroll() {
    manualScroll = true;
    following = false;
    programmaticScroll = false;
    cancelAnimationFrame(scrollAnimation);
  }

  function scrubScroll() {
    if (!strip) return;
    const first = strip.querySelector<HTMLButtonElement>('.frame');
    const gap = Number.parseFloat(getComputedStyle(strip).columnGap) || 0;
    if (first?.offsetWidth) stride = first.offsetWidth + gap;
    const index = Math.min(recorded.length - 1, Math.max(0, Math.floor(strip.scrollLeft / stride)));
    windowStart = Math.max(0, Math.min(Math.max(0, recorded.length - windowSize), index - 8));
    if (!manualScroll || programmaticScroll || playing) return;
    if (recorded[index]) seek(recorded[index].ms, false);
  }

  $effect(() => {
    void captureKey; void frames; void videoSrc;
    untrack(() => { pause(); cursor = 0; videoDuration = 0; videoError = false; failedFrames = []; following = true; manualScroll = false; pendingVideoSeek = null; windowStart = 0; clockSource = 'frames'; if (video && video.readyState > 0) { pendingVideoSeek = 0; video.currentTime = 0; } });
  });
  $effect(() => { if (!expanded && !controlled) untrack(pause); });
  $effect(() => { void captureKey; void frames; if (cursorMs !== undefined) untrack(() => seek(cursorMs, true, false)); });
  $effect(() => {
    if (!controlled || !video) return;
    video.playbackRate = playbackSpeed;
    if (playbackActive && expanded && !videoError && (videoDuration <= 0 || cursor < videoDuration)) {
      const recording = video;
      if (recording.paused) void recording.play().catch(() => { if (video === recording) videoError = true; });
    } else video.pause();
  });
  $effect(() => {
    if (video && !controlled) video.playbackRate = playbackRate;
  });
  $effect(() => {
    const index = selected;
    const container = strip;
    if (!container || index < 0 || !following) return;
    if (index < windowStart || index >= windowStart + windowSize) {
      windowStart = Math.max(0, Math.min(Math.max(0, recorded.length - windowSize), index - 24));
      return;
    }
    const frame = container.querySelector<HTMLButtonElement>(`[data-frame-index="${index}"]`);
    if (!frame) return;
    const left = frame.offsetLeft;
    if (left < container.scrollLeft || left + frame.offsetWidth > container.scrollLeft + container.clientWidth) {
      programmaticScroll = true;
      container.scrollLeft = Math.max(0, left - container.clientWidth / 2 + frame.offsetWidth / 2);
      cancelAnimationFrame(scrollAnimation);
      scrollAnimation = requestAnimationFrame(() => { programmaticScroll = false; });
    }
  });
  $effect(() => () => { cancelAnimationFrame(animation); cancelAnimationFrame(scrollAnimation); video?.pause(); });
</script>

<!-- svelte-ignore a11y_no_noninteractive_tabindex (The scroll region needs keyboard focus for scrolling request rows.) -->
<section class="waterfall-scroll" aria-label="Scrollable waterfall and media" tabindex="0">
  <div class="pinned-media" class:expanded>
    <SubPanel title="Video and filmstrip" collapsible bind:expanded>
      {#if mediaNote}<p class="media-note">{mediaNote}</p>{/if}
      <div class="media-row">
        <div class="video-pane">
          {#if videoSrc && !videoError}
            {#key `${captureKey}:${videoSrc}`}<video bind:this={video} src={videoSrc} controls={!controlled} muted={controlled} preload="metadata" aria-label="Captured recording"
              onloadedmetadata={() => { videoDuration = Number.isFinite(video!.duration) ? video!.duration * 1000 : 0; seek(cursor, true, !controlled); }}
              onplay={() => { clockSource = 'video'; startClock(); }} onpause={() => { if (!controlled) pause(); }} onended={() => { if (controlled) return; if (cursor <= videoDuration) cursor = video!.currentTime * 1000; pause(); }} onseeked={videoSeeked}
              onerror={() => { pause(); videoError = true; }}><track kind="captions"/></video>{/key}
          {:else if selected >= 0 && !failedFrames.includes(recorded[selected].src)}
            <img class="selected-image" src={recorded[selected].src} alt={`Captured frame at ${time(recorded[selected].ms)}`}/>
          {:else}<p class="empty">{recorded.length ? 'No frame recorded at this time.' : 'No recorded video or frames.'}</p>{/if}
          {#if videoError}<p class="empty" role="status">Recording unavailable. Filmstrip controls remain available.</p>{/if}
          {#if videoSrc && videoDuration > 0 && cursor >= videoDuration}<p class="caption" role="status">Recording ended at {time(videoDuration)}. Later times use recorded frames only.</p>{/if}
          {#if !videoSrc && recorded.length}<p class="caption">Recorded frames · {selected < 0 ? 'Before first frame' : time(recorded[selected].ms)}</p>{/if}
        </div>
        <!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions (Keyboard focus and pointer/wheel intent distinguish user scrubbing from automatic frame scrolling.) -->
        <section class="filmstrip" aria-label="Recorded filmstrip" tabindex="0" bind:this={strip} onscroll={scrubScroll}
          onwheel={beginManualScroll} onpointerdown={beginManualScroll}
          onkeydown={event => { if (event.target === strip) beginManualScroll(); }}>
          {#if windowStart > 0}<span aria-hidden="true" class="frame-spacer" style:flex-basis={`calc(${windowStart} * var(--frame-stride) - var(--space-2))`}></span>{/if}
          {#each visibleFrames as frame, localIndex (`${frame.src}-${windowStart + localIndex}`)}
            {@const index = windowStart + localIndex}
            <button type="button" class="frame" data-frame-index={index} class:selected={index === selected} aria-pressed={index === selected}
              aria-label={`Seek to captured frame at ${time(frame.ms)}`} onclick={() => seek(frame.ms)} onkeydown={event => frameKey(event, index)}>
              {#if failedFrames.includes(frame.src)}<span class="failed-frame">Frame unavailable</span>
              {:else}<img src={frame.src} alt="" loading="lazy" onerror={() => { if (!failedFrames.includes(frame.src)) failedFrames = [...failedFrames, frame.src]; }}/>{/if}
              <span>{time(frame.ms)}</span>
              {#if typeof frame.completeness === 'number' && Number.isFinite(frame.completeness) && frame.completeness >= 0 && frame.completeness <= 100}<span class="completeness">{frame.completeness.toFixed(1)}% visual progress</span>{/if}
            </button>
          {:else}<p class="empty">No filmstrip frames available.</p>{/each}
          {#if windowStart + windowSize < recorded.length}<span aria-hidden="true" class="frame-spacer" style:flex-basis={`calc(${recorded.length - windowStart - windowSize} * var(--frame-stride) - var(--space-2))`}></span>{/if}
        </section>
      </div>
      {#if jumps.length}<ButtonGroup label="Measured navigation milestones" align="start" compact>
        {#each jumps as milestone}<button type="button" onclick={() => seek(milestone.ms)} aria-label={`Jump to ${milestone.label} at ${time(milestone.ms)}`}>{milestone.label} · {time(milestone.ms)}</button>{/each}
      </ButtonGroup>{/if}
      {#if !controlled}<div class="playback">
        <ButtonGroup label="Media playback" compact align="start">
          <button type="button" onclick={play} disabled={!available || end <= 0}>{playing ? 'Pause' : videoSrc && !videoError && (videoDuration <= 0 || cursor < videoDuration) ? 'Play video' : 'Play filmstrip'}</button>
          <button type="button" onclick={() => navigateFrame(selected - 1)} disabled={selected <= 0}>Previous frame</button>
          <button type="button" onclick={() => navigateFrame(selected + 1)} disabled={!recorded.length || selected >= recorded.length - 1}>Next frame</button>
        </ButtonGroup>
        <label class="seek"><span>Time <output>{time(cursor)}</output></span>
          <input type="range" aria-label="Media time" aria-valuetext={time(cursor)} min="0" max={end} step="1" value={cursor}
            disabled={!available || end <= 0} oninput={event => seek(event.currentTarget.valueAsNumber)}/></label>
        <label class="speed">Speed<select aria-label="Playback speed" bind:value={playbackRate}><option value={0.25}>0.25×</option><option value={0.5}>0.5×</option><option value={1}>1×</option><option value={2}>2×</option></select></label>
      </div>
      {/if}
      {#if controlled && cursorMs !== undefined && cursorMs > end}<p role="status" class="media-note">Capture ended at {time(end)}. The final recorded frame is held.</p>{/if}
      {#if axis.offsetMs === null && har}<p class="media-note">Media-to-HAR alignment is unavailable; the waterfall time marker is hidden.</p>{/if}
    </SubPanel>
  </div>
  {#if har}<HarWaterfall {har} {label} {serverSpans} {requestContext} cursorMs={expanded && available && !(controlled && cursorMs !== undefined && cursorMs > end) ? cursor : null} timeOffsetMs={axis.offsetMs} ontimeselect={ms => seek(ms)}/>
  {:else}<p class="empty">HAR data is unavailable for this capture.</p>{/if}
  <SubPanel title="Runtime charts" collapsible>
    <HarRuntimeCharts data={telemetry} originEpochMs={mediaAligned ? originEpochMs : null} durationMs={end} cursorMs={controlled ? cursorMs ?? cursor : cursor} ontimechange={ms => seek(ms)}/>
  </SubPanel>
</section>

<style>
  .waterfall-scroll { max-height: max(24rem, calc(100dvh - var(--topbar-offset, 4rem) - 7rem)); overflow: auto; overscroll-behavior: contain; min-width: 0; position: relative; isolation: isolate; }
  .pinned-media { position: sticky; top: 0; z-index: 5; background: var(--surface); padding-bottom: var(--space-3); }
  .pinned-media.expanded { box-shadow: 0 3px 4px -4px var(--ink); }
  .media-row { display: grid; grid-template-columns: minmax(100px, 200px) minmax(0, 1fr); gap: var(--space-3); min-width: 0; }
  .video-pane { min-width: 0; display: flex; flex-direction: column; justify-content: center; }
  video, .selected-image { width: 100%; height: 132px; object-fit: contain; background: var(--surface-sunken); }
  .filmstrip { --frame-width: 100px; --frame-stride: calc(var(--frame-width) + var(--space-2)); display: flex; gap: var(--space-2); overflow-x: auto; min-width: 0; position: relative; padding: var(--space-1); align-items: start; }
  .frame { display: grid; flex: 0 0 var(--frame-width); gap: var(--space-1); padding: var(--space-1); border: 2px solid var(--line); border-radius: var(--radius-sm); background: var(--surface); color: var(--ink); cursor: pointer; font: var(--font-size-nested) var(--font-mono); }
  .frame-spacer { flex-grow: 0; flex-shrink: 0; height: 1px; }
  .frame.selected { border-color: var(--har-cursor-color, var(--theme-danger)); }
  .frame img, .failed-frame { width: 100%; height: 100px; object-fit: contain; background: var(--surface-sunken); }
  .failed-frame { display: grid; place-items: center; white-space: normal; }
  .playback { display: flex; align-items: end; gap: var(--space-3); flex-wrap: wrap; margin-top: var(--space-2); }
  .seek { display: grid; flex: 1 1 140px; gap: var(--space-1); }
  .seek > span { display: flex; justify-content: space-between; }
  .speed { display: grid; gap: var(--space-1); }
  .speed select { padding: var(--space-1); }
  label, .caption, .empty, .media-note { font-size: var(--font-size-nested); }
  .caption, .empty, .media-note { margin: 0; color: var(--muted); }
  .media-note { margin-bottom: var(--space-2); }
  .empty { padding: var(--space-3); }
  @media (max-width: 600px) { .media-row { grid-template-columns: 100px minmax(0, 1fr); } video, .selected-image { height: 100px; } .filmstrip { --frame-width: 80px; } .frame img, .failed-frame { height: 80px; } }
</style>
