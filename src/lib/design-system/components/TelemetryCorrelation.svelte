<script module lang="ts">
  import type { Snippet } from 'svelte';
  import { correlationLayout, measured, phaseLabels, type TelemetryJourney, type TelemetryRequest, type TimingRow } from '../telemetry-correlation.js';
  import { formatSpanMilliseconds as ms } from '../trace-waterfall.js';
  import Tooltip from './Tooltip.svelte';

  const number = new Intl.NumberFormat('en', { maximumFractionDigits: 2, useGrouping: false });
  const ticks = [0, 1, 2, 3, 4, 5];
  const legend = ['setup', 'connect', 'wait', 'download', 'child'] as const;

  function timingDetails(row: TimingRow) {
    return [
      `Start ${ms(row.start)}`,
      ...row.segments.map(({ phase, ms: value }) => `${phaseLabels[phase]}  ${ms(value)}`),
      row.traceId && `Trace ID  ${row.traceId}`,
      row.spanId && `Span ID  ${row.spanId}`,
    ].filter(Boolean).join('\n');
  }
  export { telemetryTimeline };
</script>

<script lang="ts">
  let { journey, title = 'Frontend and backend telemetry', subtitle, onselect }: {
    journey: TelemetryJourney;
    title?: string;
    subtitle?: string;
    onselect?: (request: TelemetryRequest) => void;
  } = $props();

  const id = $props.id();
  let picked = $state.raw<TelemetryRequest>();
  const clients = $derived(journey.requests.filter(request => request.record === 'client'));
  const client = $derived(picked && clients.includes(picked) ? picked : clients[0]);
  const selectable = $derived(clients.length > 1 || !!onselect);
  const layout = $derived(correlationLayout(journey, client));

  function select(request: TelemetryRequest) {
    picked = request;
    onselect?.(request);
  }
</script>

{#snippet identifier(value?: string)}
  {#if value && value.length > 8}
    <span title={value}><span class="sr-only">{value}</span><span aria-hidden="true">…{value.slice(-5)}</span></span>
  {:else}{value || '—'}{/if}
{/snippet}

{#snippet operation(name: string, request?: TelemetryRequest)}
  {#if request && selectable}
    <button class="choose" type="button" aria-pressed={request === client} onclick={() => select(request)}>{name}</button>
  {:else}{name}{/if}
{/snippet}

{#snippet telemetryTimeline(rows: TimingRow[], domain: number, lcp?: number, renderLabel?: Snippet<[string, TelemetryRequest?]>)}
  {@const percent = (value: number) => `${value / domain * 100}%`}
  <div class="timeline">
    <div class="ruler" aria-hidden="true">
      {#each ticks as tick}
        <span style:left={`${tick * 20}%`}>{number.format(domain * tick / 5)} ms</span>
      {/each}
    </div>
    <div class="guides" aria-hidden="true">
      {#each ticks as tick}<i style:left={`${tick * 20}%`}></i>{/each}
      {#if lcp !== undefined}
        <div class="marker" style:left={percent(lcp)}>
          <strong class:before={lcp > domain * 0.65}>LCP {number.format(lcp)}</strong>
        </div>
      {/if}
    </div>
    {#each rows as row}
      <div class="timing-row">
        <div class="timing-label" style:padding-left={`${Math.min(row.depth, 4)}em`}>
          {#if row.depth}<span aria-hidden="true">↳ </span><span class="sr-only">Level {row.depth + 1}, </span>{/if}
          {#if renderLabel}{@render renderLabel(row.label, row.client)}{:else}{row.label}{/if}
        </div>
        {#if measured(row.duration) && measured(row.start)}
          {@const durationMs = row.duration}
          {@const duration = ms(durationMs)}
          {@const end = row.start + row.duration}
          {@const nearMarker = lcp !== undefined && end <= lcp && lcp - end < domain * 0.12}
          <span class="compact-value" aria-hidden="true">{duration}</span>
          <div class="track">
            <div class="bar" style:left={percent(row.start)} style:width={percent(row.duration)}>
              <Tooltip header={row.label} content={timingDetails(row)} placement="top">
                {#snippet trigger(attributes)}
                  <button class="segments" class:instant={durationMs === 0} type="button" {...attributes}
                    aria-label={`${row.label}, start ${ms(row.start)}, duration ${duration}`}>
                    {#each row.segments as segment}
                      {#if segment.ms > 0}<i data-phase={segment.phase} style:width={`${segment.ms / durationMs * 100}%`}></i>{/if}
                    {/each}
                  </button>
                {/snippet}
              </Tooltip>
              <span class="bar-value" aria-hidden="true" class:inside={nearMarker && row.duration >= domain * 0.2}>{duration}</span>
            </div>
          </div>
        {:else}
          <span class="unavailable">Timing unavailable</span>
        {/if}
      </div>
    {/each}
  </div>
{/snippet}

<div class="correlation">
  <div class="journey">
    <header>
      <h2>{title}</h2>
      {#if subtitle}<p>{subtitle}</p>{/if}
    </header>

    <section aria-labelledby="{id}-storage">
      <header>
        <h3 id="{id}-storage">Telemetry storage</h3>
        <div class="identity">
          <span>PAGE {@render identifier(journey.pageId)}</span> /
          <span>SESSION {@render identifier(journey.sessionId)}</span> /
          <span>TRACE {@render identifier(client?.traceId)}</span>
        </div>
      </header>
      <div class="records">
        <table aria-labelledby="{id}-storage">
          <thead>
            <tr>
              <th scope="col">t (ms)</th><th scope="col">type</th><th scope="col">operation / event</th>
              <th scope="col">duration</th><th scope="col">trace ID</th><th scope="col">span ID</th>
            </tr>
          </thead>
          <tbody>
            {#each layout.records as row}
              <tr class:selected-row={!!row.client && row.client === client} class:untraced={!row.traceId && !row.spanId}>
                <td class="mono">
                  {#if measured(row.start)}
                    <span class="compact-label" aria-hidden="true">at{' '}</span>{number.format(row.start)}<span class="compact-label" aria-hidden="true">{' '}ms</span>
                  {:else}—{/if}
                </td>
                <td>{row.type}</td>
                <td>{@render operation(row.operation, row.client)}</td>
                <td>{measured(row.duration) ? ms(row.duration) : '—'}{row.milestone ? '*' : ''}</td>
                <td class="mono"><span class="compact-label" aria-hidden="true">trace{' '}</span>{@render identifier(row.traceId)}</td>
                <td class="mono"><span class="compact-label" aria-hidden="true">span{' '}</span>{@render identifier(row.spanId)}</td>
              </tr>
            {:else}
              <tr><td colspan="6">No telemetry records available.</td></tr>
            {/each}
          </tbody>
        </table>
      </div>
      <p class="note">{#if layout.lcp !== undefined}* LCP measures time from navigation start.{' '}{/if}Rows show normalized occurrence times, excluding ingestion delays.</p>
    </section>

    <section aria-labelledby="{id}-browser">
      <header><h3 id="{id}-browser">Browser waterfall</h3></header>
      {#if layout.browser.length}
        {@render telemetryTimeline(layout.browser, layout.domain, layout.lcp, operation)}
      {:else}<p>No browser requests available.</p>{/if}
    </section>

    <section aria-labelledby="{id}-backend">
      <header>
        <h3 id="{id}-backend">Backend trace</h3>
        {#if layout.backend.length}<strong class="match">Same trace ID as browser client span</strong>{/if}
      </header>
      {#if layout.backend.length}
        {@render telemetryTimeline(layout.backend, layout.domain)}
        <p class="note">Parent spans include time spent in child spans. Adding their durations counts that time twice.</p>
      {:else}
        <p>{client?.traceId?.trim() ? 'No backend spans match this trace ID.' : 'A browser client span with a trace ID is needed to match backend spans.'}</p>
      {/if}
    </section>

    <ul aria-label="Timing legend">
      {#each legend as phase}
        <li><i data-phase={phase}></i>{phase === 'download' ? 'Download / server span' : phaseLabels[phase]}</li>
      {/each}
    </ul>
  </div>
</div>

<style>
  .correlation {
    container-type: inline-size;
    min-width: 0;
    color: var(--ink);
    background: var(--bg);
    border-radius: var(--radius-lg);
  }
  .journey {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 1em;
    padding: 2cqi 3cqi 1.5cqi;
    font-size: clamp(var(--font-size-ui), 1.15cqi, 17px);
    line-height: 1.35;
    font-variant-numeric: tabular-nums;
  }
  header { display: flex; align-items: baseline; flex-wrap: wrap; justify-content: space-between; gap: 0.5em; }
  .journey > header { display: grid; margin-bottom: 0.8em; }
  h2, h3 { margin: 0; line-height: 1.2; font-weight: 700; letter-spacing: normal; overflow-wrap: anywhere; }
  h2 { font-size: 2.35em; letter-spacing: 0.01em; }
  h3 { font-size: 1.55em; }
  p { margin: 0; color: var(--muted); }
  header p { font-size: 1.13em; }
  section {
    min-width: 0;
    padding: 1em 1.25em;
    border: 1px solid var(--line-strong);
    border-radius: var(--radius-xl);
    background: var(--surface);
  }
  section > header { margin: 0 0.2em 1em; }
  .identity { display: flex; flex-wrap: wrap; gap: 0.65em; color: var(--muted); font-family: var(--font-mono); }
  .match { color: var(--success); font-size: 1.08em; }
  .note { font-size: 0.95em; margin-top: 0.5em; }
  .choose {
    background: none;
    border: 0;
    padding: 0;
    cursor: pointer;
    color: var(--link);
    font: inherit;
    text-decoration: underline;
    text-underline-offset: 0.15em;
  }
  .choose[aria-pressed="true"] { font-weight: 700; }
  .choose:focus-visible, .segments:focus-visible { outline: var(--control-focus-outline); }

  .records table {
    --table-row-height: 2em;
    border: none;
    border-collapse: separate;
    border-spacing: 0;
    font-size: inherit;
  }
  .records table :is(td, th) { border: 0; padding: 0.3em 0.8em; white-space: normal; overflow-wrap: anywhere; }
  .records table thead th {
    background: var(--table-cool);
    color: var(--muted);
    padding-block: 0.55em;
    font: inherit;
    font-size: 1.04em;
    font-weight: 700;
    text-transform: none;
    letter-spacing: normal;
  }
  th:first-child { border-radius: var(--radius) 0 0 var(--radius); }
  th:last-child { border-radius: 0 var(--radius) var(--radius) 0; }
  tr:nth-child(even) { background: var(--table-stripe); }
  tr.selected-row { background: var(--selected); color: var(--selected-ink); }
  .records + .note { margin: 0.25em 0.8em 0; }
  .compact-label { display: none; }
  @container (min-width: 900px) {
    th:first-child { width: 9%; }
    th:nth-child(2) { width: 20%; }
    th:nth-child(3) { width: 25%; }
    th:nth-child(4) { width: 16%; }
    th:nth-child(5) { width: 14%; }
  }

  .timeline {
    --names: 25%;
    --gutter: 4em;
    position: relative;
    padding-top: 1.55em;
    margin: 0 0.2em;
  }
  .ruler, .guides { position: absolute; inset: 0 var(--gutter) auto var(--names); pointer-events: none; }
  .ruler span {
    position: absolute;
    transform: translateX(-50%);
    color: var(--muted);
    font-size: 0.9em;
    white-space: nowrap;
  }
  .guides { top: 1.55em; bottom: 0; }
  .guides:has(.marker) + .timing-row { margin-top: 0.45em; }
  .guides i { position: absolute; inset-block: 0; border-left: 1px solid var(--line-strong); }
  .marker {
    position: absolute;
    inset-block: 0;
    color: var(--warning);
    border-left: 2px dashed;
  }
  .marker strong { position: absolute; top: -0.35em; left: 0.4em; white-space: nowrap; font-size: 0.92em; }
  .marker strong.before { left: auto; right: 0.5em; }
  .timing-row {
    position: relative;
    display: grid;
    grid-template-columns: var(--names) minmax(0, 1fr);
    align-items: center;
    min-height: 2.6em;
  }
  .timing-label { font-weight: 700; font-size: 1.15em; padding-right: 0.8em; overflow-wrap: anywhere; }
  .unavailable { color: var(--muted); }
  .track { position: relative; height: 1.45em; margin-right: var(--gutter); }
  .bar { position: absolute; height: 100%; min-width: 1px; }
  .bar :global(.cx-tooltip), .segments { width: 100%; height: 100%; }
  .segments {
    display: flex;
    padding: 0;
    background: none;
    border: 0;
    cursor: help;
    border-radius: var(--radius-sm);
  }
  .segments:hover, .segments[aria-expanded="true"] { outline: 1px solid var(--muted); outline-offset: 2px; }
  .segments.instant { background: var(--muted); }
  .segments i { border-radius: 0.17em; }
  .bar-value {
    position: absolute;
    left: calc(100% + 0.45em);
    top: 50%;
    transform: translateY(-50%);
    white-space: nowrap;
    font-size: 0.95em;
    background: var(--surface);
    pointer-events: none;
  }
  .bar-value.inside { left: auto; right: 0.45em; color: var(--surface); background: none; }
  .compact-value { display: none; }

  ul {
    margin: 0;
    padding: 0 1.5em;
    list-style: none;
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    gap: 0.6em 1em;
    font-size: 0.95em;
    color: var(--muted);
  }
  li { display: flex; gap: 0.5em; align-items: center; }
  li i { width: 1.1em; height: 1.1em; border-radius: 0.17em; }
  [data-phase="setup"] { background: var(--chart-5); }
  [data-phase="connect"] { background: color-mix(in srgb, var(--chart-3) 80%, var(--chart-2)); }
  [data-phase="wait"] { background: color-mix(in srgb, var(--chart-2) 80%, var(--chart-3)); }
  [data-phase="download"], [data-phase="server"] { background: color-mix(in srgb, var(--success) 70%, var(--chart-3)); }
  [data-phase="child"] { background: color-mix(in srgb, var(--chart-4) 78%, var(--muted)); }

  @container (max-width: 900px) {
    .timeline { --names: 29%; }
    .timing-label { font-size: 1em; }
    .identity { font-size: var(--font-size-nested); }
    .records table :is(td, th) { padding-inline: 0.5em; }
    .journey { padding: var(--space-4); }
    ul { padding: 0; justify-content: start; }
  }
  @container (max-width: 700px) {
    .journey { padding: var(--space-3); }
    section { padding: var(--space-3); }
    h2 { font-size: 1.7em; }
    h3 { font-size: 1.35em; }
    .identity { gap: 0.4em; }
    .timeline { --names: 0%; --gutter: 0em; }
    .ruler span:first-child { transform: none; }
    .ruler span:last-child { transform: translateX(-100%); }
    .guides:has(.marker) + .timing-row { margin-top: 0.8em; }
    .timing-row { grid-template-columns: minmax(0, 1fr) auto; padding-top: 0.7em; gap: 0.35em; }
    .timing-label, .compact-value { background: var(--surface); width: fit-content; max-width: 100%; }
    .track { grid-column: 1 / -1; }
    .bar-value { display: none; }
    .compact-value { display: block; }
    .marker strong { background: var(--surface); top: -0.15em; }
  }
  @container (max-width: 610px) {
    .records table, tbody { display: block; }
    thead { position: absolute; clip-path: inset(50%); width: 1px; height: 1px; overflow: hidden; }
    .records table tbody tr {
      display: grid;
      grid-template-columns: minmax(0, 1fr) auto;
      gap: 0.2em 0.5em;
      height: auto;
      padding: 0.5em;
      font-size: var(--font-size-nested);
    }
    .records table td { padding: 0; }
    td:nth-child(even) { text-align: right; }
    td:nth-child(3), td:nth-child(4) { font-size: var(--font-size-ui); font-weight: 600; }
    .compact-label { display: inline; }
    .untraced td:nth-child(n+5) { display: none; }
  }
  @container (max-width: 450px) {
    .journey { padding: var(--space-2); }
    .ruler span:not(:first-child, :last-child, :nth-child(3)) { display: none; }
  }
</style>
