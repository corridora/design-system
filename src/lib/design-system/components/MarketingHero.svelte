<script lang="ts">
  import type { Snippet } from 'svelte';
  import Icon from './Icon.svelte';
  import MarketingActions from './MarketingActions.svelte';
  import MarketingHighlight from './MarketingHighlight.svelte';
  import type { MarketingAction, MarketingFoundationItem } from '../marketing.js';
  let {
    eyebrow = '',
    tone = 'default',
    titleLines,
    highlight = '',
    descriptionLines = [],
    actions = [],
    foundationLabel = '',
    foundationItems = [],
    breadcrumb = [],
    breadcrumbLabel = 'Breadcrumb',
    lead,
    visual,
  }: {
    tone?: 'default' | 'brand';
    eyebrow?: string; titleLines: readonly string[];
    /** Phrase inside the title drawn with the hand-drawn highlighter. */
    highlight?: string;
    descriptionLines?: readonly string[];
    actions?: MarketingAction[]; foundationLabel?: string; foundationItems?: readonly MarketingFoundationItem[];
    /** Trail above the eyebrow on interior pages, e.g. Product / Threads; the last item is the current page. */
    breadcrumb?: readonly { label: string; href?: string }[]; breadcrumbLabel?: string;
    /** Extra copy under the lede (before the actions), e.g. a text link or a numbered step list. */
    lead?: Snippet;
    visual?: Snippet;
  } = $props();
  const id = $props.id();
  const split = (line: string) => {
    const at = highlight ? line.indexOf(highlight) : -1;
    return at < 0 ? null : [line.slice(0, at), line.slice(at + highlight.length)];
  };
  const items = $derived(foundationItems.map(item => typeof item === 'string' ? { label: item, icon: undefined, href: undefined } : item));
</script>

<section class="marketing-hero" data-tone={tone} aria-labelledby={`${id}-title`}>
  <div class="marketing-hero-inner">
    <div class="marketing-hero-grid" class:with-visual={!!visual}>
      <div class="marketing-hero-copy">
        {#if breadcrumb.length}
          <nav class="marketing-breadcrumb" aria-label={breadcrumbLabel}>
            {#each breadcrumb as crumb, index}
              {#if index > 0}<span aria-hidden="true">/</span>{/if}
              {#if crumb.href && index < breadcrumb.length - 1}<a href={crumb.href}>{crumb.label}</a>{:else}<span aria-current="page">{crumb.label}</span>{/if}
            {/each}
          </nav>
        {/if}
        {#if eyebrow}<p class="marketing-eyebrow">{eyebrow}</p>{/if}
        <h1 id={`${id}-title`}>
          {#each titleLines as line}
            {@const parts = split(line)}
            <span>{#if parts}{parts[0]}<MarketingHighlight text={highlight} appearance={tone === 'brand' ? 'text' : 'marker'} />{parts[1]}{:else}{line}{/if}</span>
          {/each}
        </h1>
        {#if descriptionLines.length}
          <p class="marketing-lede">{#each descriptionLines as line}<span>{line}</span>{/each}</p>
        {/if}
        {#if lead}<div class="marketing-hero-lead">{@render lead()}</div>{/if}
        {#if actions.length}<MarketingActions {actions} label="Get started" />{/if}
      </div>
      {#if visual}<div class="marketing-hero-visual">{@render visual()}</div>{/if}
    </div>
    {#if foundationLabel || items.length}
      <div class="marketing-foundation" class:without-label={!foundationLabel}>
        {#if foundationLabel}<p class="marketing-foundation-label">{foundationLabel}</p>{/if}
        {#each items as item}
          {#if item.href}
            <a class="marketing-foundation-item" href={item.href}>{#if item.icon}<Icon name={item.icon} size={16} />{/if}{item.label}</a>
          {:else}
            <span class="marketing-foundation-item">{#if item.icon}<Icon name={item.icon} size={16} />{/if}{item.label}</span>
          {/if}
        {/each}
      </div>
    {/if}
  </div>
</section>

<style>
  .marketing-hero {
    --hero-ink: var(--ink);
    --hero-muted: var(--muted);
    --hero-line: var(--line);
    background: var(--marketing-canvas);
    padding: var(--marketing-hero-padding);
  }
  .marketing-hero[data-tone='brand'] {
    --hero-ink: var(--marketing-navy-ink);
    --hero-muted: var(--marketing-navy-muted);
    --hero-line: var(--marketing-navy-line);
    background: var(--marketing-navy);
  }
  .marketing-hero[data-tone='brand'] .marketing-hero-copy,
  .marketing-hero[data-tone='brand'] .marketing-foundation {
    --focus: var(--marketing-navy-ink);
    --control-focus-outline: 2px solid var(--marketing-navy-ink);
  }
  .marketing-hero[data-tone='brand'] .marketing-breadcrumb a,
  .marketing-hero[data-tone='brand'] a.marketing-foundation-item { color: var(--hero-ink); }
  .marketing-hero[data-tone='brand'] .marketing-hero-copy :global(.button-group > a[data-tone='primary']) {
    background: var(--signal); border-color: var(--signal); color: var(--signal-ink);
  }
  .marketing-hero[data-tone='brand'] .marketing-hero-copy :global(.button-group > a[data-tone='primary']:hover) {
    background: var(--signal-hover); border-color: var(--signal-hover);
  }
  .marketing-hero-inner {
    width: min(var(--marketing-max-width), calc(100% - 2 * var(--marketing-gutter)));
    margin: 0 auto;
  }
  .marketing-hero-grid {
    display: grid;
    gap: var(--space-10);
    align-items: center;
  }
  .marketing-hero-grid.with-visual {
    grid-template-columns: minmax(0, 1.2fr) minmax(0, 1fr);
    gap: calc(var(--space-10) + var(--space-4));
  }
  .marketing-hero-copy {
    display: grid;
    gap: var(--space-6);
    justify-items: start;
  }
  .marketing-breadcrumb {
    display: inline-flex;
    flex-wrap: wrap;
    gap: var(--space-2);
    color: var(--hero-muted);
    font-size: var(--font-size-control);
    line-height: var(--line-height-control);
  }
  .marketing-breadcrumb a { color: var(--link); text-decoration: none; }
  .marketing-breadcrumb a:hover { text-decoration: underline; text-underline-offset: 3px; }
  .marketing-breadcrumb [aria-current] { color: var(--hero-ink); }
  /* Entrance: copy, visual and foundation strip rise in once on load with short staggers (CSS only, so
     server-rendered text never flashes; reduced motion shows everything at once). */
  @keyframes marketing-hero-rise {
    from { opacity: 0; transform: translateY(var(--marketing-reveal-distance)); }
    to { opacity: 1; transform: none; }
  }
  .marketing-hero-copy > *, .marketing-hero-visual, .marketing-foundation {
    animation: marketing-hero-rise var(--marketing-hero-duration) var(--marketing-ease) both;
    animation-delay: var(--marketing-hero-delay);
  }
  .marketing-hero-copy > :nth-child(2) { animation-delay: calc(var(--marketing-hero-delay) + var(--marketing-hero-stagger)); }
  .marketing-hero-copy > :nth-child(3) { animation-delay: calc(var(--marketing-hero-delay) + 2 * var(--marketing-hero-stagger)); }
  .marketing-hero-copy > :nth-child(n + 4) { animation-delay: calc(var(--marketing-hero-delay) + 3 * var(--marketing-hero-stagger)); }
  .marketing-hero-visual { animation-delay: calc(var(--marketing-hero-delay) + 2 * var(--marketing-hero-stagger)); }
  .marketing-foundation { animation-delay: calc(var(--marketing-hero-delay) + 4 * var(--marketing-hero-stagger)); }
  @media (prefers-reduced-motion: reduce) {
    .marketing-hero-copy > *, .marketing-hero-visual, .marketing-foundation { animation: none; }
  }
  .marketing-hero-lead { display: grid; gap: var(--space-5); justify-items: start; width: 100%; max-width: 540px; }
  .marketing-eyebrow {
    display: inline-flex;
    align-items: center;
    gap: var(--space-3);
    margin: 0;
    color: var(--hero-muted);
    font-size: var(--marketing-font-size-kicker);
    font-weight: var(--font-weight-label);
    line-height: var(--line-height-control);
  }
  .marketing-eyebrow::before {
    content: '';
    width: var(--marketing-kicker-marker);
    height: var(--marketing-kicker-marker);
    border-radius: var(--marketing-marker-radius);
    background: var(--hero-ink);
  }
  h1 {
    margin: 0;
    color: var(--hero-ink);
    font-family: var(--font-display);
    font-size: var(--marketing-font-size-h1);
    line-height: var(--marketing-line-height-h1);
    font-weight: var(--display-weight);
    letter-spacing: var(--display-track);
    text-wrap: balance;
  }
  h1 > span { display: block; }
  .marketing-lede {
    margin: 0;
    max-width: 540px;
    color: var(--hero-muted);
    font-size: var(--marketing-font-size-lede);
    line-height: var(--marketing-line-height-lede);
  }
  .marketing-lede span { display: block; }
  .marketing-hero-copy > :global(.marketing-actions) { width: 100%; }
  .marketing-foundation {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    grid-auto-flow: column;
    grid-auto-columns: auto;
    align-items: center;
    gap: var(--space-6);
    margin-top: calc(var(--space-10) + var(--space-4));
    padding-top: var(--space-5);
    border-top: var(--control-border-width) solid var(--hero-line);
  }
  .marketing-foundation-label {
    max-width: 220px;
    margin: 0;
    color: var(--hero-muted);
    font-size: var(--font-size-ui);
    line-height: var(--line-height-small);
  }
  .marketing-foundation.without-label {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
  }
  .marketing-foundation-item {
    display: inline-flex;
    align-items: center;
    gap: var(--space-2);
    color: var(--hero-ink);
    font-size: var(--font-size-control);
    font-weight: var(--font-weight-label);
  }
  a.marketing-foundation-item { color: var(--link); text-underline-offset: var(--space-1); }
  a.marketing-foundation-item:focus-visible { outline: var(--control-focus-outline); outline-offset: var(--control-focus-offset); }
  @media (max-width: 980px) {
    .marketing-hero-grid.with-visual { grid-template-columns: minmax(0, 1fr); }
    .marketing-foundation { grid-template-columns: 1fr 1fr; grid-auto-flow: row; }
    .marketing-foundation-label { grid-column: 1 / -1; max-width: none; }
  }
  @media (max-width: 600px) {
    .marketing-foundation { grid-template-columns: 1fr; gap: var(--space-3); }
    .marketing-foundation.without-label { flex-direction: column; align-items: flex-start; }
  }
</style>
