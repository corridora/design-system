<script lang="ts">
  import type { Snippet } from 'svelte';
  import Icon from './Icon.svelte';
  import StatusBadge from './StatusBadge.svelte';

  let {
    title, summary, confidence, scope, capturedAt, capturedLabel, rangeLabel,
    executionLabel, partial = false, featured = false, children,
  }: {
    title: string;
    summary: string;
    confidence: 'high' | 'medium' | 'low';
    scope: string;
    /** Capture timestamp supplied by the host, never a live freshness claim. */
    capturedAt: string;
    capturedLabel: string;
    rangeLabel: string;
    executionLabel: string;
    partial?: boolean;
    /** Emphasize only the leading finding in a result. */
    featured?: boolean;
    children?: Snippet;
  } = $props();
  const id = $props.id();
</script>

<article class="investigation-finding" class:featured aria-labelledby={`${id}-title`}>
  <div class="finding-heading">
    <span class="finding-label"><Icon name="sparkles"/>Investigation finding</span>
    <StatusBadge tone={partial ? 'warning' : 'neutral'} label={executionLabel}/>
  </div>
  <h4 id={`${id}-title`}>{title}</h4>
  <p class="finding-summary">{summary}</p>
  <dl>
    <div><dt>Confidence</dt><dd>{confidence}</dd></div>
    <div><dt>Scope</dt><dd>{scope}</dd></div>
    <div><dt>Window</dt><dd>{rangeLabel}</dd></div>
    <div><dt>Captured</dt><dd><time datetime={capturedAt}>{capturedLabel}</time></dd></div>
  </dl>
  {#if children}<div class="finding-evidence">{@render children()}</div>{/if}
</article>

<style>
  .investigation-finding { display: grid; gap: var(--space-3); min-width: 0; padding: var(--space-4); border: var(--control-border-width) solid var(--line); border-radius: var(--radius-lg); color: var(--ink); background: var(--surface); }
  .featured { border-inline-start: var(--space-1) solid var(--signal); }
  .finding-heading { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: var(--space-2); }
  .finding-label { display: inline-flex; align-items: center; gap: var(--space-2); color: var(--muted); font-size: var(--font-size-nested); }
  h4 { margin: 0; font-family: var(--font-sans); font-size: var(--font-size-control); font-weight: var(--font-weight-label); line-height: var(--line-height-control); overflow-wrap: anywhere; }
  .finding-summary { margin: 0; font-size: var(--font-size-ui); line-height: var(--line-height-ui); overflow-wrap: anywhere; }
  dl { display: flex; flex-wrap: wrap; gap: var(--space-2) var(--space-5); margin: 0; font-size: var(--font-size-meta); line-height: var(--line-height-meta); }
  dl > div { min-width: 0; }
  dt { color: var(--muted); }
  dd { margin: 0; overflow-wrap: anywhere; }
  time { font-family: var(--font-mono); font-variant-numeric: tabular-nums; }
  .finding-evidence { display: grid; gap: var(--space-3); min-width: 0; }
</style>
