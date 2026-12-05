<script lang="ts">
  import type { Snippet } from 'svelte';
  import Icon from './Icon.svelte';
  let {
    label = '',
    tag = '',
    title,
    observation = '',
    observationIcon = 'message-square',
    children,
  }: {
    /** Mono toolbar label naming the evidence source, e.g. "Browser experience". */
    label?: string;
    /** Quiet caption beside the label, e.g. "Qualitative illustration". */
    tag?: string;
    title: string;
    /** Note under the evidence explaining what the step showed. */
    observation?: string; observationIcon?: string; children?: Snippet;
  } = $props();
</script>

<div class="evidence-panel">
  {#if label || tag}
    <div class="evidence-heading">
      {#if label}<code>{label}</code>{/if}
      {#if tag}<span class="evidence-tag"><Icon name="info" size={12} />{tag}</span>{/if}
    </div>
  {/if}
  <h3>{title}</h3>
  {#if children}<div class="evidence-body">{@render children()}</div>{/if}
  {#if observation}
    <div class="evidence-note">
      <Icon name={observationIcon} size={16} />
      <p>{observation}</p>
    </div>
  {/if}
</div>

<style>
  .evidence-panel { display: grid; gap: var(--space-4); align-content: start; }
  .evidence-heading { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: var(--space-3); }
  .evidence-heading code { color: var(--muted); font-family: var(--font-mono); font-size: var(--font-size-nested); }
  .evidence-tag {
    display: inline-flex;
    align-items: center;
    gap: var(--space-1);
    color: var(--muted);
    font-size: var(--font-size-meta);
    line-height: var(--line-height-meta);
  }
  h3 {
    margin: 0;
    color: var(--ink);
    font-family: var(--font-display);
    font-size: var(--font-size-title);
    line-height: var(--line-height-title);
    font-weight: var(--display-weight);
    letter-spacing: var(--display-track);
  }
  .evidence-note {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr);
    gap: var(--space-3);
    align-items: start;
    padding: var(--space-3) var(--space-4);
    border: var(--control-border-width) solid var(--marketing-note-border);
    border-radius: var(--radius-sm);
    background: var(--marketing-note-bg);
    color: var(--ink);
  }
  .evidence-note :global(svg) { margin-top: calc(var(--space-1) / 2); color: var(--muted); }
  .evidence-note p { margin: 0; font-size: var(--font-size-ui); line-height: var(--line-height-small); }
</style>
