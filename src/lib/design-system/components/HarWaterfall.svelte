<script module lang="ts">
import type { Har } from "@corridora/waterfall";
import type { HarServerOptions } from '../har-server.js';

export interface HarWaterfallProps extends HarServerOptions {
  /** HAR data takes priority over src. Replace the object to refresh the chart. */
  har?: Har | null;
  /** Fetch a HAR document when data is not supplied directly. */
  src?: string;
  label?: string;
  class?: string;
  /** Selected media time relative to navigation/step start; null hides the red cursor. */
  cursorMs?: number | null;
  /** First HAR request's offset from media time zero. Null means alignment is unknown. */
  timeOffsetMs?: number | null;
  ontimeselect?: (ms: number) => void;
}
</script>

<script lang="ts">
import { onMount, tick } from "svelte";
import type { HarEntry, WaterfallChart } from "@corridora/waterfall";
import { iconPaths } from '../icons.js';
import HarRequestPanel from './HarRequestPanel.svelte';
import SubPanel from './SubPanel.svelte';
import { telemetryTimeline } from './TelemetryCorrelation.svelte';
import { serverTimeline } from '../telemetry-correlation.js';
import { harServerTraces } from '../har-server.js';
import { harMediaAxis } from '../har-media.js';
import "@corridora/waterfall/waterfall.css";

let {
  har = null,
  src,
  label = "Network request waterfall",
  class: className = "",
  cursorMs = null,
  timeOffsetMs,
  ontimeselect,
  serverSpans,
  requestContext,
}: HarWaterfallProps = $props();
let ready = $state(false);
let failed = $state(false);
let remote = $state<Har | null>(null);
let loading = $state(false);
let fetchFailed = $state(false);
const data = $derived(har ?? remote);
const uid = $props.id();
interface RequestPanel { index: number; entry: HarEntry; trigger: HTMLButtonElement; }
let panels = $state<RequestPanel[]>([]);
let inlineBodies = $state.raw<HTMLElement[]>([]);
const serverTraces = $derived(harServerTraces(data, serverSpans, requestContext));
let chart = $state<HTMLElement>();
const axis = $derived(harMediaAxis(data));
const offset = $derived(timeOffsetMs === undefined ? axis.offsetMs : timeOffsetMs);

$effect(() => {
  const marker = chart?.querySelector<HTMLElement>('.har-media-cursor');
  if (!marker) return;
  const time = cursorMs === null || offset === null ? NaN : cursorMs - offset;
  marker.hidden = !Number.isFinite(time) || time < 0 || time > axis.durationMs || axis.durationMs <= 0;
  marker.style.left = `${axis.durationMs > 0 ? Math.min(1, Math.max(0, time / axis.durationMs)) * 100 : 0}%`;
  marker.dataset.timeMs = String(cursorMs);
  marker.firstElementChild!.textContent = `${Math.round(cursorMs ?? 0)} ms`;
});

// Retain the fetched HAR so panels and inline details use the same entries.
$effect(() => {
  if (har || !src) { remote = null; fetchFailed = false; loading = false; return; }
  const controller = new AbortController();
  remote = null;
  fetchFailed = false;
  loading = true;
  void fetch(src, { signal: controller.signal })
    .then(async response => {
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const result: Har = await response.json();
      if (!Array.isArray(result?.log?.entries)) throw new Error('Invalid HAR');
      if (!controller.signal.aborted) remote = result;
    })
    .catch(() => { if (!controller.signal.aborted) fetchFailed = true; })
    .finally(() => { if (!controller.signal.aborted) loading = false; });
  return () => controller.abort();
});

$effect(() => {
  // A new capture invalidates every open panel, including detached row triggers.
  void data;
  panels = [];
});

onMount(() => {
  let disposed = false;
  // The package registers an HTMLElement subclass, so load it only in the browser.
  void import("@corridora/waterfall")
    .then(() => {
      if (!disposed) ready = true;
    })
    .catch(() => {
      if (!disposed) failed = true;
    });
  return () => {
    disposed = true;
  };
});

const panelId = (index: number) => `${uid}-request-${index}`;

function closePanel(index: number) {
  const panel = panels.find(panel => panel.index === index);
  panels = panels.filter(panel => panel.index !== index);
  if (panel?.trigger.isConnected) {
    panel.trigger.setAttribute('aria-expanded', 'false');
    panel.trigger.removeAttribute('aria-controls');
    panel.trigger.focus();
  }
}

// The chart owns the inline panel and its two-column body. Keep the Svelte
// disclosure between the panel title and that grid, with its own lifetime.
function beforeRequest(node: HTMLElement, body: HTMLElement) {
  body.before(node);
  return { destroy() { node.remove(); } };
}

function enhanceChart(node: HTMLElement, capture: Har) {
  (node as WaterfallChart).har = capture;
  // Adapt the published component's light-DOM controls without changing its internals.
  const decorate = () => {
    // A separate overlay survives the package rebuilding its event lines.
    const header = node.querySelector('.wf-col-header--timeline');
    if (header && !header.querySelector('.har-media-overlay')) {
      const overlay = document.createElement('div');
      overlay.className = 'har-media-overlay';
      overlay.setAttribute('aria-hidden', 'true');
      const marker = document.createElement('div');
      marker.className = 'har-media-cursor';
      marker.hidden = true;
      marker.append(document.createElement('span'));
      overlay.append(marker);
      header.append(overlay);
    }
    for (const button of node.querySelectorAll<HTMLButtonElement>('.wf-open-drawer:not([data-panel-control])')) {
      const index = Number(button.closest<HTMLElement>('.wf-row')?.dataset.index);
      const entry = capture.log.entries[index];
      if (!entry) continue;
      button.dataset.panelControl = '';
      const label = `Open request details: ${entry.request.url}`;
      button.setAttribute('aria-label', label);
      button.title = label;
      const existing = panels.find(panel => panel.index === index);
      button.setAttribute('aria-expanded', String(Boolean(existing)));
      if (existing) {
        existing.trigger = button;
        button.setAttribute('aria-controls', panelId(index));
      }
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.setAttribute('viewBox', '0 0 24 24');
      svg.setAttribute('width', '16');
      svg.setAttribute('height', '16');
      svg.setAttribute('fill', 'none');
      svg.setAttribute('stroke', 'currentColor');
      svg.setAttribute('stroke-width', '2');
      svg.setAttribute('aria-hidden', 'true');
      const path = document.createElementNS(svg.namespaceURI, 'path');
      path.setAttribute('d', iconPaths.browser);
      svg.append(path);
      button.replaceChildren(svg);
    }
  };
  const click = (event: MouseEvent) => {
    if (event.target instanceof Element && event.target.closest('.wf-ruler') && offset !== null && axis.durationMs > 0) {
      const ruler = node.querySelector('.wf-events-overlay')?.getBoundingClientRect();
      if (ruler && ruler.width > 0) ontimeselect?.(offset + Math.max(0, Math.min(1, (event.clientX - ruler.left) / ruler.width)) * axis.durationMs);
    }
    const trigger = event.target instanceof Element
      ? event.target.closest<HTMLButtonElement>('.wf-open-drawer') : null;
    if (!trigger || !node.contains(trigger)) return;
    const index = Number(trigger.closest<HTMLElement>('.wf-row')?.dataset.index);
    const entry = capture.log.entries[index];
    if (!entry) return;
    // Capture before the package opens its single modal drawer or expands the row.
    event.stopImmediatePropagation();
    event.preventDefault();
    if (!panels.some(panel => panel.index === index)) panels = [...panels, { index, entry, trigger }];
    trigger.setAttribute('aria-controls', panelId(index));
    trigger.setAttribute('aria-expanded', 'true');
    void tick().then(() => {
      const panel = document.getElementById(panelId(index));
      panel?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      panel?.querySelector<HTMLButtonElement>('.close')?.focus();
    });
  };
  decorate();
  chart = node;
  const observer = new MutationObserver(records => {
    // Media playback and inline details can update without changing the set of open rows.
    if (records.every(record => record.target instanceof Element && record.target.closest('.har-media-overlay, .wf-panel--inline'))) return;
    if (records.some(record => record.target instanceof Element && record.target.matches('.wf-row'))) {
      inlineBodies = Array.from(node.querySelectorAll<HTMLElement>('.wf-panel--inline > .wf-panel-body'));
    }
    decorate();
  });
  observer.observe(node, { childList: true, subtree: true });
  node.addEventListener('click', click, true);
  return { destroy() {
    observer.disconnect();
    node.removeEventListener('click', click, true);
    if (chart === node) {
      chart = undefined;
      inlineBodies = [];
    }
  } };
}
</script>

<div class="har-waterfall {className}" role="region" aria-label={label}>
  {#if !har && !src}
    <p class="state" role="status">No network requests to display.</p>
  {:else if failed || fetchFailed}
    <p class="state error" role="alert">Unable to load the network waterfall.</p>
  {:else if !ready || loading || !data}
    <p class="state" role="status">Loading waterfall…</p>
  {:else}
    {#key data}
      <waterfall-chart use:enhanceChart={data}></waterfall-chart>
      {#each inlineBodies as body (body)}
        {@const spans = serverTraces.get(Number(body.parentElement?.dataset.panelIndex))}
        {#if spans?.length}
          {@const timeline = serverTimeline(spans)}
          <div hidden>
            <div class="server-trace" use:beforeRequest={body}>
              <SubPanel title="Server trace" collapsible>
                <div class="trace-context">
                  <span>Time from earliest span</span>
                  <span>Trace ID <code>{spans[0].traceId}</code></span>
                </div>
                {@render telemetryTimeline(timeline.rows, timeline.domain)}
              </SubPanel>
            </div>
          </div>
        {/if}
      {/each}
    {/key}
  {/if}
  {#if panels.length}
    <div class="request-panels">
      {#each panels as panel (panel.index)}
        <HarRequestPanel id={panelId(panel.index)} entry={panel.entry} onclose={() => closePanel(panel.index)} />
      {/each}
    </div>
  {/if}
</div>

<style>
  .har-waterfall {
    min-width: 0;
    color: var(--ink);
  }
  .server-trace {
    container-type: inline-size;
    padding: var(--space-3) 0.875rem;
    border-bottom: 1px solid var(--line);
    font-size: var(--font-size-ui);
    font-variant-numeric: tabular-nums;
    line-height: var(--line-height-ui);
  }
  .trace-context {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-1) var(--space-3);
    justify-content: space-between;
    margin-bottom: var(--space-2);
    color: var(--muted);
    font-size: var(--font-size-nested);
  }
  /* The upstream ruler chooses ticks by duration, even for narrow request columns. */
  .har-waterfall :global(.wf-ruler) { container: har-ruler / inline-size; }
  @container har-ruler (max-width: 240px) {
    .har-waterfall :global(.wf-tick:nth-child(odd)) { display: none; }
  }
  @container har-ruler (max-width: 120px) {
    .har-waterfall :global(.wf-tick:not(:nth-child(4n))) { display: none; }
  }
  .har-waterfall :global(.har-media-overlay) { position: absolute; top: 0; left: 0; width: calc(100% - var(--wf-dur-label-w, 3.5rem)); height: var(--wf-overlay-h, 100%); pointer-events: none; z-index: 4; }
  .har-waterfall :global(.har-media-cursor) { position: absolute; top: 0; bottom: 0; width: 2px; background: var(--har-cursor-color, var(--theme-danger)); }
  .har-waterfall :global(.har-media-cursor[hidden]) { display: none; }
  .har-waterfall :global(.har-media-cursor > span) { position: absolute; top: 0; right: 2px; padding: 2px 4px; border-radius: var(--radius-sm); background: var(--har-cursor-color, var(--theme-danger)); color: var(--color-white); font: var(--font-size-nested) var(--font-mono); white-space: nowrap; }
  .har-waterfall :global(waterfall-chart) {
    --wf-text: var(--ink);
    --wf-muted: var(--muted);
    --wf-bg: var(--surface);
    --wf-panel: var(--surface);
    --wf-border: var(--line);
    --wf-grid: var(--line);
    --wf-brand: var(--purple);
    --wf-brand-subtle: var(--surface-soft, var(--palette-blue-50-21));
    --wf-brand-subtle-hover: var(--surface-raised);
    --wf-success: var(--theme-success);
    --wf-warning: var(--theme-warning);
    --wf-danger: var(--theme-danger);
    --wf-row-stripe: var(--surface-soft, var(--palette-blue-50-21));
    --wf-row-hover-bg: var(--surface-raised);
    --wf-row-open-bg: var(--surface-soft, var(--palette-blue-50-21));
    font-family: inherit;
  }
  .state {
    margin: 0;
    padding: 24px 12px;
    color: var(--muted);
    text-align: center;
    font-size: 12px;
  }
  .error {
    color: var(--theme-danger);
  }
  .request-panels {
    position: fixed;
    inset: auto var(--space-4) var(--space-4);
    z-index: 90;
    display: flex;
    align-items: flex-end;
    justify-content: safe flex-end;
    gap: var(--space-3);
    max-height: calc(100dvh - 2 * var(--space-4));
    padding: var(--space-1);
    overflow-x: auto;
    pointer-events: none;
  }
  @media (max-width: 600px) {
    .request-panels { inset: 0; display: block; max-height: none; padding: 0; overflow: visible; }
  }
</style>
