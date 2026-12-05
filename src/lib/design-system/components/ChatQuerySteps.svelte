<script lang="ts">
  import Icon from './Icon.svelte';
  export interface ChatQueryStep { source: string; query: string; result?: string; icon?: string }
  /** The queries an agent ran for an answer, captured step by step: source, query, and what came back. */
  let { steps, label = 'Queries', heading = '' }: { steps: readonly ChatQueryStep[]; label?: string; heading?: string } = $props();
</script>

<div class="query-steps">
  {#if heading}<p class="heading"><Icon name="check" size={12} strokeWidth={2.5} />{heading}</p>{/if}
  <ol aria-label={label}>
    {#each steps as step}
      <li>
        <span class="icon" aria-hidden="true"><Icon name={step.icon ?? 'search'} size={14} /></span>
        <span class="line"><code>{step.source}</code><span class="query">{step.query}</span></span>
        {#if step.result}<span class="result">{step.result}</span>{/if}
      </li>
    {/each}
  </ol>
</div>

<style>
  .query-steps { display: grid; gap: var(--space-2); min-width: 0; container-type: inline-size; }
  .heading {
    display: inline-flex;
    align-items: center;
    gap: var(--space-2);
    margin: 0;
    color: var(--muted);
    font-size: var(--font-size-nested);
    line-height: var(--line-height-nested);
  }
  .heading :global(svg) { color: var(--success); }
  ol {
    display: grid;
    margin: 0;
    padding: 0;
    list-style: none;
    border: 1px solid var(--line);
    border-radius: var(--radius-lg);
    background: var(--surface);
  }
  li {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr) auto;
    align-items: center;
    gap: var(--space-1) var(--space-3);
    padding: var(--space-2) var(--space-3);
    border-bottom: 1px solid var(--line);
  }
  li:last-child { border-bottom: 0; }
  .icon {
    display: grid;
    place-items: center;
    width: var(--space-6);
    height: var(--space-6);
    border-radius: var(--radius);
    background: var(--surface-sunken);
    color: var(--ink);
  }
  .line { display: flex; align-items: baseline; gap: var(--space-2); min-width: 0; }
  code {
    flex: none;
    color: var(--muted);
    font-family: var(--font-mono);
    font-size: var(--font-size-meta);
    line-height: var(--line-height-meta);
    letter-spacing: 0.04em;
    text-transform: uppercase;
  }
  .query {
    min-width: 0;
    overflow: hidden;
    color: var(--ink);
    font-size: var(--font-size-nested);
    line-height: var(--line-height-nested);
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .result {
    color: var(--muted);
    font-size: var(--font-size-nested);
    line-height: var(--line-height-nested);
    font-variant-numeric: tabular-nums;
    text-align: end;
    white-space: nowrap;
  }
  /* Narrow: the result drops under the query. */
  @container (max-width: 440px) {
    li { grid-template-columns: auto minmax(0, 1fr); }
    .result { grid-column: 2; text-align: start; white-space: normal; }
  }
</style>
