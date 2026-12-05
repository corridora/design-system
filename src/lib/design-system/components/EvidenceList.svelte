<script lang="ts">
  import StatusBadge from './StatusBadge.svelte';
  import type { Tone } from '../types.js';
  type Item = { label: string; title: string; description?: string; status?: string; statusTone?: Tone; context?: string };
  let {
    items,
    layout = 'cards',
  }: {
    items: readonly Item[];
    /** cards: side-by-side evidence tiles; timeline: ordered cause → action → check list. */
    layout?: 'cards' | 'timeline';
  } = $props();
</script>

{#if layout === 'timeline'}
  <ol class="evidence-list" data-layout="timeline">
    {#each items as item, index}
      <li>
        <span class="evidence-step" class:last={index === items.length - 1}>{item.label}</span>
        <div>
          <strong>{item.title}</strong>
          {#if item.description}<p>{item.description}</p>{/if}
        </div>
      </li>
    {/each}
  </ol>
{:else}
  <div class="evidence-list" data-layout="cards">
    {#each items as item}
      <div class="evidence-card">
        <code>{item.label}</code>
        <strong>{item.title}</strong>
        {#if item.status}<StatusBadge label={item.status} tone={item.statusTone ?? 'warning'} />{/if}
        {#if item.context}<small>{item.context}</small>{/if}
      </div>
    {/each}
  </div>
{/if}

<style>
  .evidence-list { margin: 0; padding: 0; list-style: none; }
  .evidence-list[data-layout='cards'] { display: grid; grid-template-columns: repeat(auto-fit, minmax(calc(var(--space-10) * 4), 1fr)); gap: var(--space-3); }
  .evidence-card {
    display: grid;
    gap: var(--space-2);
    justify-items: start;
    align-content: start;
    padding: var(--space-4);
    background: var(--surface);
    border: var(--control-border-width) solid var(--line);
    border-radius: var(--radius-lg);
  }
  code, .evidence-step { color: var(--muted); font-family: var(--font-mono); font-size: var(--font-size-meta); text-transform: uppercase; letter-spacing: 0.04em; }
  strong { color: var(--ink); font-size: var(--font-size-control); font-weight: 600; line-height: var(--line-height-control); }
  small { color: var(--muted); font-size: var(--font-size-nested); line-height: var(--line-height-small); }
  .evidence-list[data-layout='timeline'] {
    display: grid;
    border: var(--control-border-width) solid var(--line);
    border-radius: var(--radius-lg);
    background: var(--surface);
  }
  .evidence-list[data-layout='timeline'] li {
    display: grid;
    grid-template-columns: calc(var(--space-10) + var(--space-6)) minmax(0, 1fr);
    gap: var(--space-3);
    align-items: baseline;
    padding: var(--space-3) var(--space-4);
    border-bottom: var(--control-border-width) solid var(--line);
  }
  .evidence-list[data-layout='timeline'] li:last-child { border-bottom: 0; }
  .evidence-step.last { color: var(--success); font-weight: 600; }
  li strong { display: block; }
  li p { margin: var(--space-1) 0 0; color: var(--muted); font-size: var(--font-size-ui); line-height: var(--line-height-small); }
</style>
