<script lang="ts">
  import Icon from './Icon.svelte';
  import MarketingTextLink from './MarketingTextLink.svelte';
  import type { MarketingFeature, MarketingLink } from '../marketing.js';
  let {
    nodes,
    ariaLabel,
    signals = [],
    description = '',
    link,
  }: { nodes: readonly MarketingFeature[]; ariaLabel: string; signals?: readonly string[]; description?: string; link?: MarketingLink } = $props();
</script>

<div class="feature-flow">
  <ol class="feature-flow-path" aria-label={ariaLabel}>
    {#each nodes as node, index}
      {#if index > 0}<li class="feature-flow-arrow" aria-hidden="true"><Icon name="arrow-right" size={16} /></li>{/if}
      <li class="feature-flow-node" class:highlight={node.highlight}>
        <span class="feature-flow-icon"><Icon name={node.icon ?? 'box'} size={20} /></span>
        <strong>{node.title}</strong>
        {#if node.description}<small>{node.description}</small>{/if}
      </li>
    {/each}
  </ol>
  {#if signals.length}
    <ul class="feature-flow-signals">
      {#each signals as signal}<li>{signal}</li>{/each}
    </ul>
  {/if}
  {#if description}<p>{description}</p>{/if}
  {#if link}<MarketingTextLink href={link.href} label={link.label} />{/if}
</div>

<style>
  .feature-flow {
    display: grid;
    gap: var(--space-5);
    /* The path takes the free height and centres in it, so a card stretched to match its neighbour stays balanced. */
    grid-template-rows: minmax(0, 1fr);
    grid-auto-rows: auto;
    justify-items: start;
    padding: var(--space-6) calc(var(--space-6) + var(--space-1));
    background: var(--surface);
    border: var(--control-border-width) solid var(--line);
    border-radius: var(--radius-xl);
  }
  .feature-flow-path {
    display: grid;
    grid-template-columns: 1fr auto 1fr auto 1fr;
    align-items: start;
    align-self: center;
    gap: var(--space-2);
    width: 100%;
    list-style: none;
    margin: 0;
    padding: 0;
  }
  .feature-flow-node { display: grid; justify-items: center; gap: var(--space-2); text-align: center; }
  .feature-flow-icon {
    display: grid; place-items: center; width: calc(var(--space-10) + var(--space-1)); height: calc(var(--space-10) + var(--space-1));
    color: var(--ink); background: var(--surface);
    border: var(--control-border-width) solid var(--line-strong); border-radius: var(--radius-lg);
  }
  .feature-flow-node.highlight .feature-flow-icon { color: var(--marketing-navy-ink); background: var(--marketing-navy); border-color: var(--marketing-navy-edge); }
  strong { color: var(--ink); font-size: var(--font-size-ui); font-weight: 600; }
  small { margin-top: calc(-1 * var(--space-1)); color: var(--muted); font-size: var(--font-size-meta); }
  .feature-flow-arrow { padding-top: var(--space-3); color: var(--muted); }
  .feature-flow-signals { display: flex; flex-wrap: wrap; gap: var(--space-2); list-style: none; margin: 0; padding: 0; }
  .feature-flow-signals li {
    padding: 0 var(--space-2);
    border: var(--control-border-width) solid var(--line-strong);
    border-radius: var(--radius-sm);
    color: var(--ink);
    font-family: var(--font-mono);
    font-size: var(--font-size-meta);
    line-height: var(--line-height-meta);
    font-weight: var(--font-weight-label);
  }
  p { margin: 0; color: var(--muted); font-size: var(--font-size-control); line-height: var(--line-height-control); }
  @media (max-width: 600px) {
    .feature-flow-path { grid-template-columns: 1fr; }
    .feature-flow-arrow { transform: rotate(90deg); margin: 0 auto; padding: 0; }
  }
</style>
