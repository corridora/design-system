<script lang="ts">
  import type { Snippet } from 'svelte';
  import Wordmark from './Wordmark.svelte';
  import type { MarketingLink, MarketingLinkColumn } from '../marketing.js';
  let {
    brandName,
    homeHref = '/',
    taglineLines = [],
    brand,
    columns,
    showGrid = true,
    copyright,
    bottomTagline = '',
    bottomLink,
  }: {
    brandName: string; homeHref?: string; taglineLines?: readonly string[]; columns: MarketingLinkColumn[]; showGrid?: boolean;
    brand?: Snippet;
    copyright: string; bottomTagline?: string; bottomLink?: MarketingLink;
  } = $props();
</script>

<footer class="marketing-footer" class:compact={!showGrid}>
  <div class="marketing-footer-inner">
    {#if showGrid}
    <div class="marketing-footer-grid">
      <div class="marketing-footer-brand" class:custom-brand={!!brand}>
        <a href={homeHref}>{#if brand}{@render brand()}{:else}<Wordmark label={brandName} />{/if}</a>
        {#if taglineLines.length}<p>{#each taglineLines as line, index}{#if index > 0}<br>{/if}{line}{/each}</p>{/if}
      </div>
      {#each columns as column (column.heading)}
        <nav aria-label={column.heading}>
          <h2>{column.heading}</h2>
          {#each column.links as link (link.href + link.label)}<a href={link.href}>{link.label}</a>{/each}
        </nav>
      {/each}
    </div>
    {/if}
    <div class="marketing-footer-bottom" class:compact={!showGrid}>
      <span>{copyright}</span>
      {#if bottomTagline}<span>{bottomTagline}</span>{/if}
      {#if bottomLink}<a href={bottomLink.href}>{bottomLink.label}</a>{/if}
    </div>
  </div>
</footer>

<style>
  .marketing-footer {
    --ink: var(--marketing-chrome-ink);
    --muted: var(--marketing-chrome-muted);
    --link: var(--marketing-chrome-ink);
    --line: var(--marketing-chrome-line);
    --focus: var(--marketing-chrome-ink);
    --wordmark-ink: var(--marketing-chrome-ink);
    color: var(--ink);
    padding: var(--marketing-section-padding-sm) 0 var(--space-8);
    background: var(--marketing-footer-bg);
    border-top: var(--control-border-width) solid var(--marketing-footer-border);
    border-bottom: var(--marketing-chrome-border-width) solid var(--marketing-chrome-accent);
  }
  .marketing-footer.compact { padding-top: var(--space-8); }
  .marketing-footer-inner { text-align: start; width: min(var(--marketing-max-width), calc(100% - 2 * var(--marketing-gutter))); margin: 0 auto; }
  .marketing-footer-grid {
    display: grid; grid-template-columns: 2fr repeat(3, minmax(0, 1fr)); gap: var(--space-8);
  }
  .marketing-footer-brand:not(.custom-brand) :global(.wordmark) { width: var(--marketing-logo-width); height: auto; display: block; }
  .marketing-footer-brand p {
    margin: var(--space-4) 0 0; color: var(--ink);
    font-family: var(--font-display);
    font-size: var(--marketing-font-size-tagline); line-height: var(--marketing-line-height-tagline);
    font-weight: var(--display-weight); letter-spacing: var(--display-track);
  }
  nav { display: grid; align-content: start; gap: var(--space-3); }
  h2 {
    margin: 0 0 var(--space-1); color: var(--ink); font-size: var(--font-size-control);
    font-weight: 600;
  }
  a { color: var(--muted); font-size: var(--font-size-control); text-decoration: none; }
  a:hover { color: var(--ink); }
  a:focus-visible { outline: 2px solid var(--focus); outline-offset: 2px; }
  .marketing-footer-bottom {
    display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: var(--space-2) var(--space-6);
    margin-top: calc(var(--space-10) + var(--space-4)); padding-top: var(--space-5); border-top: var(--control-border-width) solid var(--line);
    color: var(--muted); font-size: var(--font-size-ui);
  }
  .marketing-footer-bottom.compact { margin-top: 0; padding-top: 0; border-top: 0; }
  .marketing-footer-bottom a { color: var(--link); font-size: var(--font-size-ui); font-weight: var(--font-weight-label); text-decoration: underline; text-underline-offset: 3px; }
  @media (max-width: 980px) {
    .marketing-footer-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    .marketing-footer-brand { grid-column: 1 / -1; }
  }
  @media (max-width: 600px) {
    .marketing-footer-grid { grid-template-columns: minmax(0, 1fr); }
    .marketing-footer-bottom { flex-direction: column; align-items: flex-start; }
  }
</style>
