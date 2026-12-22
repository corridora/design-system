<script module lang="ts">
  import type { Har } from '@corridora/waterfall';
  import type { HarMediaFrame } from '../har-media.js';
  import type { BrowserTelemetry } from '../capture-diagnostics.js';
  export interface HarMediaWaterfallProps {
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
  }
</script>

<script lang="ts">
  import { untrack } from 'svelte';
  import HarWaterfall from './HarWaterfall.svelte';
  import SubPanel from './SubPanel.svelte';
  import HarRuntimeCharts from './HarRuntimeCharts.svelte';
  import ButtonGroup from './ButtonGroup.svelte';
  import { frameAtTime, harMediaAxis } from '../har-media.js';

  let { har = null, frames = [], videoSrc = null, durationMs = 0, captureKey = '',
    label = 'Network request waterfall', mediaNote = '', expanded = $bindable(false), cursorMs, controlled = false, playbackActive = false, playbackSpeed = 1, ontimechange, ondurationchange, telemetry = null, originEpochMs = null, mediaAligned = true }: HarMediaWaterfallProps = $props();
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
    cursor = video && !videoError ? Math.min(end, video.currentTime * 1000)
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
    if (video && videoDuration > 0 && cursor >= videoDuration) seek(0);
    if (video && !videoError) {
      try { await video.play(); } catch { videoError = true; }
      if (!videoError) return; // The play event starts the clock.
    }
    if (recorded.length) startClock();
  }

  function navigateFrame(index: number) {
    const frame = recorded[Math.min(recorded.length - 1, Math.max(0, index))];
    if (frame) seek(frame.ms);
  }

  function frameKey(event: KeyboardEvent, index: number) {
    const next = event.key === 'ArrowRight' ? Math.min(recorded.length - 1, index + 1)
      : event.key === 'ArrowLeft' ? Math.max(0, index - 1) : event.key === 'Home' ? 0 : event.key === 'End' ? recorded.length - 1 : null;
    if (next === null) return;
    event.preventDefault();
    navigateFrame(next);
    strip?.querySelectorAll<HTMLButtonElement>('.frame')[next]?.focus({ preventScroll: true });
  }

  function scrubScroll() {
    if (!strip || !manualScroll || programmaticScroll || playing) return;
    const buttons = Array.from(strip.querySelectorAll<HTMLButtonElement>('.frame'));
    let index = 0;
    for (let i = 1; i < buttons.length; i++) {
      if (buttons[i].offsetLeft - buttons[0].offsetLeft <= strip.scrollLeft + 1) index = i;
    }
    if (recorded[index]) seek(recorded[index].ms, false);
  }

  $effect(() => {
    void captureKey; void frames; void videoSrc;
    untrack(() => { pause(); cursor = 0; videoDuration = 0; videoError = false; failedFrames = []; following = true; manualScroll = false; pendingVideoSeek = null; });
  });
  $effect(() => { if (!expanded && !controlled) untrack(pause); });
  $effect(() => { if (controlled && cursorMs !== undefined) untrack(() => seek(cursorMs, true, false)); });
  $effect(() => {
    if (!controlled || !video) return;
    video.playbackRate = playbackSpeed;
    if (playbackActive && expanded && !videoError && (videoDuration <= 0 || cursor < videoDuration)) {
      if (video.paused) void video.play().catch(() => { videoError = true; });
    } else video.pause();
  });
  $effect(() => {
    if (video && !controlled) video.playbackRate = playbackRate;
  });
  $effect(() => {
    const index = selected;
    const container = strip;
    if (!container || index < 0 || !following) return;
    const frame = container.querySelectorAll<HTMLButtonElement>('.frame')[index];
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
            <video bind:this={video} src={videoSrc} controls={!controlled} muted={controlled} preload="metadata" aria-label="Captured recording"
              onloadedmetadata={() => { videoDuration = Number.isFinite(video!.duration) ? video!.duration * 1000 : 0; seek(cursor, true, !controlled); }}
              onplay={startClock} onpause={() => { if (!controlled) pause(); }} onended={() => { if (controlled) return; if (cursor <= videoDuration) cursor = video!.currentTime * 1000; pause(); }} onseeked={videoSeeked}
              onerror={() => { pause(); videoError = true; }}><track kind="captions"/></video>
          {:else if selected >= 0 && !failedFrames.includes(recorded[selected].src)}
            <img class="selected-image" src={recorded[selected].src} alt={`Captured frame at ${time(recorded[selected].ms)}`}/>
          {:else}<p class="empty">{recorded.length ? 'No frame recorded at this time.' : 'No recorded video or frames.'}</p>{/if}
          {#if videoError}<p class="empty" role="status">Recording unavailable. Filmstrip controls remain available.</p>{/if}
          {#if !videoSrc && recorded.length}<p class="caption">Recorded frames · {selected < 0 ? 'Before first frame' : time(recorded[selected].ms)}</p>{/if}
        </div>
        <!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions (Keyboard focus and pointer/wheel intent distinguish user scrubbing from automatic frame scrolling.) -->
        <section class="filmstrip" aria-label="Recorded filmstrip" tabindex="0" bind:this={strip} onscroll={scrubScroll}
          onwheel={() => manualScroll = true} onpointerdown={() => manualScroll = true}
          onkeydown={event => { if (event.target === strip) manualScroll = true; }}>
          {#each recorded as frame, index (`${frame.src}-${index}`)}
            <button type="button" class="frame" class:selected={index === selected} aria-pressed={index === selected}
              aria-label={`Seek to captured frame at ${time(frame.ms)}`} onclick={() => seek(frame.ms)} onkeydown={event => frameKey(event, index)}>
              {#if failedFrames.includes(frame.src)}<span class="failed-frame">Frame unavailable</span>
              {:else}<img src={frame.src} alt="" loading="lazy" onerror={() => failedFrames = [...failedFrames, frame.src]}/>{/if}
              <span>{time(frame.ms)}</span>
              {#if typeof frame.completeness === 'number'}<span class="completeness">{frame.completeness.toFixed(1)}% visual progress</span>{/if}
            </button>
          {:else}<p class="empty">No filmstrip frames available.</p>{/each}
        </section>
      </div>
      {#if !controlled}<div class="playback">
        <ButtonGroup label="Media playback" compact align="start">
          <button type="button" onclick={play} disabled={!available || end <= 0}>{playing ? 'Pause' : videoSrc && !videoError ? 'Play video' : 'Play filmstrip'}</button>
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
  {#if har}<HarWaterfall {har} {label} cursorMs={expanded && available && !(controlled && cursorMs !== undefined && cursorMs > end) ? cursor : null} timeOffsetMs={axis.offsetMs} ontimeselect={ms => seek(ms)}/>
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
  .filmstrip { display: flex; gap: var(--space-2); overflow-x: auto; min-width: 0; position: relative; padding: var(--space-1); align-items: start; }
  .frame { display: grid; flex: 0 0 100px; gap: var(--space-1); padding: var(--space-1); border: 2px solid var(--line); border-radius: var(--radius-sm); background: var(--surface); color: var(--ink); cursor: pointer; font: var(--font-size-nested) var(--font-mono); }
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
  @media (max-width: 600px) { .media-row { grid-template-columns: 100px minmax(0, 1fr); } video, .selected-image { height: 100px; } .frame { flex-basis: 80px; } .frame img, .failed-frame { height: 80px; } }
</style>
