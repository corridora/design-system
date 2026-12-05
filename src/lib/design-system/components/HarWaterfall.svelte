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
import { onMount } from "svelte";
import type { WaterfallChart } from "@corridora/waterfall";
import "@corridora/waterfall/waterfall.css";

let {
  har = null,
  src,
  label = "Network request waterfall",
  class: className = "",
}: HarWaterfallProps = $props();
let ready = $state(false);
let failed = $state(false);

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

function setHar(node: HTMLElement, data: Har | null) {
  if (data) (node as WaterfallChart).har = data;
}
</script>

<div class="har-waterfall {className}" role="region" aria-label={label}>
  {#if !har && !src}
    <p class="state" role="status">No network requests to display.</p>
  {:else if failed}
    <p class="state error" role="alert">Unable to load the network waterfall.</p>
  {:else if !ready}
    <p class="state" role="status">Loading waterfall…</p>
  {:else}
    {#key har ?? src}
      <waterfall-chart src={har ? undefined : src} use:setHar={har}></waterfall-chart>
    {/key}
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
  .har-waterfall :global(.wf-row-action.wf-open-drawer) {
    display: none;
  }
</style>
