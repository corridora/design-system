<script lang="ts">
  import Icon from './Icon.svelte';
  /** A card without href keeps its copy but renders as plain text (e.g. its page is not published yet). */
  type LinkCard = { label: string; description?: string; href?: string; action?: string };
  let { links, numbered = true, stacked = false }: {
    links: readonly LinkCard[]; numbered?: boolean;
    /** One ruled row per link instead of side-by-side columns (e.g. a topic list beside copy). */
    stacked?: boolean;
  } = $props();
</script>

<!-- A row of columns divided by vertical rules (brand .hp-res). -->
<ul class="link-card-list" data-stacked={stacked || undefined}>
  {#each links as link, index (link.label)}
    <li>
      <svelte:element this={link.href ? 'a' : 'div'} class="link-card" href={link.href}>
        {#if numbered}<span class="link-card-number" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>{/if}
        <strong>{link.label}{#if link.href && !link.action}<Icon name="arrow-right" size={14} />{/if}</strong>
        {#if link.description}<small>{link.description}</small>{/if}
        {#if link.href && link.action}<span class="link-card-go">{link.action}<Icon name="arrow-right" size={14} /></span>{/if}
      </svelte:element>
    </li>
  {/each}
</ul>

<style>
  .link-card-list {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, calc(var(--space-10) * 6)), 1fr));
    list-style: none;
    margin: 0;
    padding: 0;
    border-top: var(--control-border-width) solid var(--line);
  }
  li { border-bottom: var(--control-border-width) solid var(--line); }
  li + li { border-left: var(--control-border-width) solid var(--line); }
  .link-card {
    display: grid;
    gap: var(--space-2);
    align-content: start;
    height: 100%;
    box-sizing: border-box;
    padding: calc(var(--space-6) + var(--space-1)) calc(var(--space-6) + var(--space-1)) calc(var(--space-6) + var(--space-1)) 0;
    color: var(--ink);
    text-decoration: none;
  }
  li + li .link-card { padding-left: calc(var(--space-6) + var(--space-1)); }
  a:focus-visible { outline: 2px solid var(--focus); outline-offset: 2px; }
  .link-card-number { color: var(--muted); font-family: var(--font-mono); font-size: var(--font-size-nested); }
  strong {
    display: inline-flex;
    align-items: center;
    gap: var(--space-2);
    font-size: var(--font-size-h4);
    line-height: var(--line-height-h4);
    font-weight: 600;
  }
  strong :global(svg), .link-card-go { color: var(--link); }
  strong :global(svg), .link-card-go :global(svg) { transition: transform var(--duration) var(--ease); }
  a:hover strong { text-decoration: underline; text-underline-offset: 3px; }
  a:hover strong :global(svg), a:hover .link-card-go :global(svg) { transform: translateX(var(--marketing-arrow-nudge)); }
  small { color: var(--muted); font-size: var(--font-size-control); line-height: var(--line-height-control); }
  .link-card-go { display: inline-flex; align-items: center; gap: var(--space-2); margin-top: var(--space-2); font-size: var(--font-size-control); font-weight: var(--font-weight-label); }
  [data-stacked] { grid-template-columns: minmax(0, 1fr); }
  [data-stacked] .link-card { padding-block: var(--space-5); }
  @media (max-width: 800px) {
    li + li { border-left: 0; }
    li + li .link-card { padding-left: 0; }
  }
  [data-stacked] li + li { border-left: 0; }
  [data-stacked] li + li .link-card { padding-left: 0; }
  @media (prefers-reduced-motion: reduce) { strong :global(svg), .link-card-go :global(svg) { transition: none; } }
</style>
