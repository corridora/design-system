<script lang="ts">
  import { onMount } from 'svelte';
  import '@corridora/waterfall/waterfall.css';
  import type { Span, Tone } from '../types';
  import { useTablePanel } from '../table-panel';
  import { formatSpanMilliseconds as milliseconds, traceWaterfallLayout } from '../trace-waterfall';
  import InlineDetails from './InlineDetails.svelte';
  import Icon from './Icon.svelte';

  let { spans, referenceSpans, traceId, compact = false, onSelect, selectedSpanId,
    label = 'Trace waterfall', loading = false, error = '' }: {
    spans: Span[];
    /** Complete trace, used to retain ancestry and scale while filtering. */
    referenceSpans?: Span[];
    traceId?: string;
    compact?: boolean;
    onSelect?: (span: Span) => void;
    selectedSpanId?: string;
    label?: string;
    loading?: boolean;
    error?: string;
  } = $props();
  const registerTable = useTablePanel();
  onMount(() => registerTable?.());
  const instanceId = $props.id();
  let expanded = $state<string[]>([]);
  let showColumns = $state(false);
  let ruler = $state<HTMLDivElement>();
  let cursor = $state<number | null>(null);
  const visible = $derived(traceId ? spans.filter(span => span.traceId === traceId) : spans);
  const reference = $derived(traceId
    ? (referenceSpans ?? spans).filter(span => span.traceId === traceId) : (referenceSpans ?? spans));
  const layout = $derived(traceWaterfallLayout(visible, reference));
  const traceIds = $derived([...new Set(visible.map(span => span.traceId).filter(Boolean))]);
  const ticks = [0, .25, .5, .75, 1];
  const statusLabels: Record<Tone, string> = {
    good: 'Good', warning: 'Warning', critical: 'Error', info: 'Info', neutral: 'Unknown',
  };
  // Match Telescope's resource palette, assigning a stable colour to each service.
  const serviceColours = ['html', 'js', 'css', 'image', 'font', 'video'];
  function serviceColour(service: string) {
    let hash = 0;
    for (const character of service) hash = (hash * 31 + character.charCodeAt(0)) >>> 0;
    return `var(--wf-${serviceColours[hash % serviceColours.length]}-dark)`;
  }
  function detailId(key: string) { return `${instanceId}-span-${encodeURIComponent(key)}`; }
  function toggle(span: Span, key: string) {
    expanded = expanded.includes(key) ? expanded.filter(value => value !== key) : [...expanded, key];
    onSelect?.(span);
  }
  function trackHeight(node: HTMLDivElement) {
    const observer = new ResizeObserver(() => {
      node.style.setProperty('--wf-overlay-h', `${node.offsetHeight}px`);
    });
    observer.observe(node);
    return { destroy: () => observer.disconnect() };
  }
  function scrub(event: PointerEvent) {
    if (!ruler || event.pointerType === 'touch') { cursor = null; return; }
    const bounds = ruler.getBoundingClientRect();
    const position = event.clientX - bounds.left;
    cursor = bounds.width > 0 && position >= 0 && position <= bounds.width ? position / bounds.width : null;
  }
</script>

<section class="trace-waterfall" class:compact aria-label={label} aria-busy={loading}>
  <div class="summary">
    <span>{traceId || (traceIds.length === 1 ? traceIds[0] : traceIds.length ? `${traceIds.length} traces` : label)}</span>
    <strong>{visible.length} spans · {milliseconds(layout.duration)}</strong>
  </div>
  {#if error}<p class="state error" role="alert">{error}</p>
  {:else if loading}<p class="state" role="status">Loading spans…</p>
  {:else if !layout.rows.length}<p class="state" role="status">No spans match the selected trace or filters.</p>
  {:else}
    {#if layout.invalidCount}<p class="state" role="status">{layout.invalidCount} spans have unavailable timing; their attributes remain inspectable.</p>{/if}
    <!-- Reuse Telescope's grid, ruler, overlays, bars and disclosure styles with span data. -->
    <div class="wf-list-wrap" class:cols-expanded={showColumns} use:trackHeight onpointermove={scrub} onpointerleave={() => cursor = null}>
      <div class="wf-col-headers">
        <div class="wf-col-header wf-col-header--idx">#</div>
        <div class="wf-col-header wf-col-header--url">
          <span>Span / Service</span>
          <button type="button" class="wf-toggle-cols" aria-expanded={showColumns}
            aria-label={showColumns ? 'Hide span columns' : 'Show span columns'} onclick={() => showColumns = !showColumns}>
            <Icon name="chevron" size={14}/>
          </button>
        </div>
        <div class="wf-col-header wf-col-header--info">Service</div>
        <div class="wf-col-header wf-col-header--info">Status</div>
        <div class="wf-col-header wf-col-header--info wf-col-header--dur">Duration</div>
        <div class="wf-col-header wf-col-header--timeline" aria-label="Start offset in milliseconds">
          <div class="wf-ruler" bind:this={ruler}>
            {#each ticks as fraction}
              <span class="wf-tick" style:left={`${fraction * 100}%`}>{milliseconds(layout.origin + layout.range * fraction)}</span>
            {/each}
          </div>
          <div class="wf-grid-overlay" aria-hidden="true">
            {#each ticks as fraction}<div class="wf-grid-line" style:left={`${fraction * 100}%`}></div>{/each}
          </div>
          <div class="wf-events-overlay" aria-hidden="true">
            <div class="wf-scrubber" class:wf-scrubber--visible={cursor !== null} style:left={`${(cursor ?? 0) * 100}%`}>
              <span class="wf-scrubber__label">{milliseconds(layout.origin + layout.range * (cursor ?? 0))}</span>
            </div>
          </div>
        </div>
      </div>
      <ol class="wf-list" aria-label="Trace spans">
        {#each layout.rows as row, index (row.key)}
          {@const open = expanded.includes(row.key)}
          <li class="wf-row" class:row--open={open} class:selected={selectedSpanId === row.span.id}
            class:critical={row.span.status === 'critical'} class:warning={row.span.status === 'warning'}
            style:--span-colour={serviceColour(row.span.service)}>
            <span class="wf-cell wf-cell--idx">{index + 1}</span>
            <div class="wf-cell wf-cell--url span-label" style:padding-left={`${Math.min(row.depth, 20) * (compact ? 10 : 16) + 4}px`}>
              <button type="button" class="wf-row-action wf-expand" aria-expanded={open}
                aria-controls={open ? detailId(row.key) : undefined} aria-label={`${open ? 'Collapse' : 'Expand'} ${row.span.name}`}
                onclick={() => toggle(row.span, row.key)}><Icon name="chevron" size={14}/></button>
              <button type="button" class="span-select" aria-expanded={open} aria-controls={open ? detailId(row.key) : undefined}
                title={`${row.span.name} · ${row.span.service} · level ${row.depth + 1}`} onclick={() => toggle(row.span, row.key)}>
                <span>{row.span.name}</span><small>{row.span.service}</small>
              </button>
            </div>
            <span class="wf-cell wf-cell--info" title={row.span.service}>{row.span.service}</span>
            <span class="wf-cell wf-cell--info span-status">{statusLabels[row.span.status ?? 'neutral']}</span>
            <span class="wf-cell wf-cell--info wf-cell--dur">{row.timed ? milliseconds(row.span.duration) : 'Unavailable'}</span>
            <button type="button" class="wf-cell wf-cell--timeline timeline-control" aria-expanded={open}
              aria-controls={open ? detailId(row.key) : undefined}
              aria-label={`${row.span.name}: ${row.timed ? `start ${milliseconds(row.span.start)}, duration ${milliseconds(row.span.duration)}` : 'timing unavailable'}. ${statusLabels[row.span.status ?? 'neutral']}. ${open ? 'Collapse' : 'Expand'} details`}
              onclick={() => toggle(row.span, row.key)}>
              {#if row.timed}
                <span class="wf-bar-wrap" style:--wf-bar-end={`${row.left + row.width}%`}>
                  <span class="wb span-bar" style:left={`${row.left}%`} style:width={`${row.width}%`}></span>
                  <span class="wf-bar-dur">{milliseconds(row.span.duration)}</span>
                </span>
              {:else}<span class="unavailable">Timing unavailable</span>{/if}
            </button>
            {#if open}
              <div class="span-details" id={detailId(row.key)}><InlineDetails title="Span attributes" data={row.span}/></div>
            {/if}
          </li>
        {/each}
      </ol>
    </div>
  {/if}
</section>

<style>
  .trace-waterfall {
    min-width: 0;
    color: var(--ink);
    --wf-text: var(--ink);
    --wf-muted: var(--muted);
    --wf-bg: var(--surface);
    --wf-panel: var(--surface);
    --wf-border: var(--line);
    --wf-grid: var(--line);
    --wf-brand: var(--purple);
    --wf-warning: var(--theme-warning);
    --wf-danger: var(--theme-danger);
    --wf-row-stripe: var(--surface-soft, var(--surface-raised));
    --wf-row-hover-bg: var(--surface-raised);
    --wf-row-open-bg: var(--surface-soft, var(--surface-raised));
    --wf-dur-label-w: 5rem;
  }
  .summary { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 12px; padding: var(--space-2) var(--panel-padding) var(--space-3); font-size: var(--font-size-ui); }
  .summary > span { overflow-wrap: anywhere; }
  .wf-list-wrap { --wf-min-width: 700px; --wf-grid-cols: 2.25rem minmax(14rem, 30%) 0px 0px 0px minmax(20rem, 1fr); }
  .wf-list-wrap.cols-expanded { --wf-min-width: 1000px; --wf-grid-cols: 2.25rem minmax(14rem, 25%) 9rem 5rem 6rem minmax(20rem, 1fr); }
  .wf-row { --wf-row-h: 40px; --wf-bar-wrap-h: 40px; cursor: default; }
  .compact .wf-row { --wf-row-h: 28px; --wf-bar-wrap-h: 28px; }
  .wf-col-header--url { padding-left: 10px; }
  .wf-col-header--timeline { padding-block: 8px; }
  .wf-ruler { overflow: visible; }
  .wf-tick:first-child { transform: none; }
  .wf-tick:last-child { transform: translateX(-100%); }
  .wf-grid-overlay, .wf-events-overlay { left: .5rem; width: calc(100% - 1rem - var(--wf-dur-label-w)); }
  .wf-bar-wrap { display: block; }
  .span-label { display: flex; align-items: center; min-width: 0; gap: 4px; }
  .span-select { display: grid; min-width: 0; padding: 0; border: 0; background: transparent; color: var(--wf-text); text-align: left; font: inherit; cursor: pointer; }
  .span-select > span, .span-select > small { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .span-select small { color: var(--wf-muted); font-size: var(--font-size-meta); }
  .compact .span-select small, .cols-expanded .span-select small { display: none; }
  .timeline-control { display: block; width: 100%; border: 0; border-left: 1px solid var(--wf-border); background: transparent; text-align: left; cursor: pointer; }
  .span-select:focus-visible, .timeline-control:focus-visible, .wf-toggle-cols:focus-visible { outline: 2px solid var(--wf-brand); outline-offset: -2px; }
  .span-bar { height: 16px; background-color: var(--span-colour); }
  .compact .span-bar { height: 10px; }
  .critical .span-bar { background-color: var(--wf-danger); }
  .warning .span-bar { background-color: var(--wf-warning); }
  .critical .span-status { color: var(--wf-danger); }
  .warning .span-status { color: var(--wf-warning); }
  .wf-row.selected { background: var(--wf-row-hover-bg); box-shadow: inset 3px 0 var(--wf-brand); }
  .span-details { grid-column: 1 / -1; position: relative; z-index: 3; min-width: 0; padding: 12px; border-top: 1px solid var(--wf-border); background: var(--wf-panel); }
  .unavailable { color: var(--wf-muted); font-size: var(--font-size-meta); }
  .state { margin: 0; padding: 12px; color: var(--muted); font-size: var(--font-size-ui); }
  .error { color: var(--theme-danger); }
  @media (max-width: 600px) { .summary { flex-direction: column; gap: 4px; } }
</style>
