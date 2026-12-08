<script module lang="ts">
import type { Har } from "@corridora/waterfall";

export interface HarWaterfallProps {
  /** HAR data takes priority over src. Replace the object to refresh the chart. */
  har?: Har | null;
  /** Fetch a HAR document when data is not supplied directly. */
  src?: string;
  label?: string;
  class?: string;
}
</script>

<script lang="ts">
import { onMount, tick } from "svelte";
import type { HarEntry, WaterfallChart } from "@corridora/waterfall";
import { iconPaths } from '../icons.js';
import HarRequestPanel from './HarRequestPanel.svelte';
import "@corridora/waterfall/waterfall.css";

let {
  har = null,
  src,
  label = "Network request waterfall",
  class: className = "",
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

function enhanceChart(node: HTMLElement, capture: Har) {
  (node as WaterfallChart).har = capture;
  // Adapt the published component's light-DOM controls without changing its internals.
  const decorate = () => {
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
  const observer = new MutationObserver(decorate);
  observer.observe(node, { childList: true, subtree: true });
  node.addEventListener('click', click, true);
  return { destroy() { observer.disconnect(); node.removeEventListener('click', click, true); } };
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
