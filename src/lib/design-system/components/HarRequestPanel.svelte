<script lang="ts">
  import type { HarEntry } from '@corridora/waterfall';
  import { onMount } from 'svelte';
  import { networkTimings, prettyBody, requestPanelTitle, responseBody, sanitizeResponseHtml } from '../har-details.js';
  import { movablePanel } from '../movable-panel.js';
  import Tabs from './Tabs.svelte';
  import Icon from './Icon.svelte';
  import Tooltip from './Tooltip.svelte';

  let { entry, id, onclose }: { entry: HarEntry; id: string; onclose: () => void } = $props();
  let closeButton: HTMLButtonElement;
  let activeTab = $state('general');
  let tooltipOpen = $state(false);
  const tabs = [
    { id: 'general', label: 'General' },
    { id: 'timing', label: 'Network timing' },
    { id: 'request', label: 'Request' },
    { id: 'response', label: 'Response' },
  ];
  const title = $derived(requestPanelTitle(entry.request.url));
  const response = $derived(responseBody(entry.response.content));
  const isHtml = $derived(/^(?:text\/html|application\/xhtml\+xml)(?:;|$)/i.test(entry.response.content.mimeType));
  const safeHtml = $derived(isHtml && response !== undefined ? sanitizeResponseHtml(response) : '');
  const milliseconds = (value: number) => `${new Intl.NumberFormat('en', { maximumFractionDigits: 2 }).format(value)} ms`;
  onMount(() => closeButton.focus());

  function keydown(event: KeyboardEvent) {
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      onclose();
    }
  }
</script>

<div class="har-request-panel" {id} role="dialog" aria-labelledby={`${id}-title`} onkeydown={keydown} tabindex="-1"
  use:movablePanel={{ fullscreenBelow: 600, onmove: () => tooltipOpen = false }}>
  <header data-panel-drag-handle>
    <h2 id={`${id}-title`}>
      <Tooltip content={entry.request.url} placement="top" bind:open={tooltipOpen}>
        {#snippet trigger(props)}
          <button type="button" class="move-handle" data-panel-move {...props}
            aria-label={`Move ${title}`} aria-describedby={`${props['aria-describedby'] ?? ''} ${id}-move-help`.trim()}>{title}</button>
        {/snippet}
      </Tooltip>
    </h2>
    <span id={`${id}-move-help`} class="move-help">Drag the header to move this panel, or focus the title and use arrow keys. Hold Shift for larger steps.</span>
    <button bind:this={closeButton} type="button" class="close" aria-label={`Close ${title}`} onclick={onclose}><Icon name="close" size={16}/></button>
  </header>
  <div class="panel-content">
    <Tabs {tabs} bind:value={activeTab} label={`Request details for ${title}`}>
      {#snippet panel(tab)}
        {#if tab.id === 'general'}
          <dl class="general">
            <dt>URL</dt><dd>{entry.request.url}</dd>
            <dt>Method</dt><dd>{entry.request.method}</dd>
            <dt>Protocol</dt><dd>{entry.request.httpVersion}</dd>
            <dt>Status</dt><dd>{entry.response.status} {entry.response.statusText}</dd>
            <dt>Type</dt><dd>{entry._resourceType ?? entry.response.content.mimeType}</dd>
            <dt>Size</dt><dd>{entry.response._transferSize ?? entry.response.bodySize} bytes</dd>
            <dt>IP</dt><dd>{entry.serverIPAddress ?? '—'}</dd>
          </dl>
        {:else if tab.id === 'timing'}
          <dl class="timings">
            {#each networkTimings(entry) as row}
              <dt class:timing-sub={row.phase === 'queueing' || row.phase === 'stalled'}>
                <span class="wf-timing-swatch wb--{row.phase}" aria-hidden="true"></span>{row.label}
              </dt><dd>{milliseconds(row.value!)}</dd>
            {/each}
            <dt class="total">Total</dt><dd class="total">{milliseconds(entry.time)}</dd>
          </dl>
        {:else}
          {@const isRequest = tab.id === 'request'}
          {@const headers = isRequest ? entry.request.headers : entry.response.headers}
          <section class="detail-section" aria-labelledby={`${id}-${tab.id}-headers`}>
            <h3 id={`${id}-${tab.id}-headers`}>{tab.label} headers</h3>
            {#if headers.length}
              <dl class="headers">
                {#each headers as header}<dt>{header.name}</dt><dd>{header.value}</dd>{/each}
              </dl>
            {:else}<p class="empty">No {tab.label.toLowerCase()} headers captured.</p>{/if}
          </section>
          <section class="detail-section" aria-labelledby={`${id}-${tab.id}-body`}>
            <h3 id={`${id}-${tab.id}-body`}>{tab.label} body</h3>
            {#if isRequest}
              {#if entry.request.postData?.text !== undefined}
                <pre>{prettyBody(entry.request.postData.text)}</pre>
              {:else if entry.request.postData?.params?.length}
                <dl class="headers">
                  {#each entry.request.postData.params as param}<dt>{param.name}</dt><dd>{param.value ?? '—'}</dd>{/each}
                </dl>
              {:else}<p class="empty">No request body captured.</p>{/if}
            {:else if response === undefined}
              <p class="empty">Response body not available as text.</p>
            {:else if isHtml}
              <div class="response-preview">{@html safeHtml}</div>
            {:else}
              <pre>{prettyBody(response)}</pre>
            {/if}
          </section>
        {/if}
      {/snippet}
    </Tabs>
  </div>
</div>

<style>
  .har-request-panel { box-sizing: border-box; pointer-events: auto; flex: 0 0 500px; width: 500px; height: 500px; min-width: 0; display: flex; flex-direction: column; color: var(--ink); background: var(--surface); border: 1px solid var(--line); border-radius: var(--radius-lg); box-shadow: var(--shadow-lg); overflow: hidden; }
  header { display: flex; flex: none; align-items: center; justify-content: space-between; gap: var(--space-3); padding: var(--space-3); border-bottom: 1px solid var(--line); cursor: grab; touch-action: none; user-select: none; }
  .har-request-panel:global([data-dragging]) header { cursor: grabbing; }
  h2 { margin: 0; min-width: 0; font-size: var(--font-size-ui); font-weight: 600; overflow-wrap: anywhere; }
  .move-handle { border: 0; padding: 0; background: transparent; color: inherit; font: inherit; text-align: left; cursor: inherit; overflow-wrap: anywhere; }
  .move-help { position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; clip-path: inset(50%); overflow: hidden; white-space: nowrap; }
  .close { display: inline-flex; align-items: center; justify-content: center; flex: none; width: 2rem; height: 2rem; padding: 0; border: 0; border-radius: var(--radius-sm); background: transparent; color: var(--muted); cursor: pointer; }
  .close:hover { background: var(--surface-raised); color: var(--ink); }
  .panel-content { display: flex; flex-direction: column; flex: 1; padding: var(--space-3); min-height: 0; overflow: hidden; }
  .panel-content :global(.cx-tabs) { display: flex; flex-direction: column; flex: 1; min-height: 0; }
  .panel-content :global(.cx-tab-list) { flex: none; flex-wrap: wrap; }
  .panel-content :global(.cx-tab-panel) { flex: 1; min-height: 0; overflow: auto; scrollbar-gutter: stable; overscroll-behavior: contain; }
  .panel-content :global(.cx-tab) { padding-inline: var(--space-2); }
  dl { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 2fr); gap: var(--space-2) var(--space-3); margin: var(--space-3) 0; font-size: var(--font-size-nested); }
  dt { color: var(--muted); overflow-wrap: anywhere; }
  dd { margin: 0; overflow-wrap: anywhere; white-space: pre-wrap; }
  .timings dd { text-align: right; font-variant-numeric: tabular-nums; }
  .timings dt { display: flex; align-items: center; gap: 0.375rem; }
  .timings dt.timing-sub { padding-left: 1rem; }
  .total { border-top: 1px solid var(--line); padding-top: var(--space-2); font-weight: 600; }
  .detail-section + .detail-section { margin-top: var(--space-4); padding-top: var(--space-3); border-top: 1px solid var(--line); }
  h3 { margin: var(--space-3) 0; font-size: var(--font-size-ui); font-weight: 600; }
  pre { margin: var(--space-3) 0 0; white-space: pre-wrap; overflow-wrap: anywhere; font-family: var(--font-mono); font-size: var(--font-size-nested); }
  .empty { color: var(--muted); font-size: var(--font-size-nested); }
  .response-preview { overflow-wrap: anywhere; font-size: var(--font-size-ui); }
  .response-preview :global(pre) { white-space: pre-wrap; }
  .response-preview :global(table) { display: block; overflow-x: auto; max-width: 100%; }
  @media (max-width: 600px) {
    .har-request-panel { position: fixed; inset: 0; width: 100%; height: 100dvh; border: 0; border-radius: 0; box-shadow: none; }
    header, .har-request-panel:global([data-dragging]) header { cursor: default; touch-action: auto; }
  }
</style>
