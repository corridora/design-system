<script lang="ts">
  import type { Snippet } from 'svelte';
  import MarketingTextLink from './MarketingTextLink.svelte';
  import type { MarketingLink } from '../marketing.js';
  let {
    eyebrow = '',
    eyebrowContent,
    title,
    description = '',
    steps = [],
    link,
    tone = 'default',
  }: {
    eyebrow?: string; title: string; description?: string; steps?: readonly string[]; link?: MarketingLink;
    eyebrowContent?: Snippet;
    /** navy renders the dark brand card with signal-yellow numbers and link. */
    tone?: 'default' | 'navy';
  } = $props();
</script>

<article class="feature-card" data-tone={tone}>
  {#if eyebrowContent || eyebrow}<p class="feature-card-eyebrow">{#if eyebrowContent}{@render eyebrowContent()}{:else}{eyebrow}{/if}</p>{/if}
  <h3>{title}</h3>
  {#if description}<p class="feature-card-description">{description}</p>{/if}
  {#if steps.length}
    <ol>
      {#each steps as step, index}<li><span>{String(index + 1).padStart(2, '0')}</span>{step}</li>{/each}
    </ol>
  {/if}
  {#if link}<MarketingTextLink href={link.href} label={link.label} />{/if}
</article>

<style>
  .feature-card {
    --feature-card-ink: var(--ink);
    --feature-card-muted: var(--muted);
    --feature-card-line: var(--line);
    --feature-card-number: var(--link);
    display: grid;
    gap: var(--space-4);
    align-content: start;
    justify-items: start;
    padding: var(--space-6) calc(var(--space-6) + var(--space-1));
    background: var(--surface);
    border: var(--control-border-width) solid var(--line);
    border-radius: var(--radius-xl);
    color: var(--feature-card-ink);
    transition: box-shadow var(--duration) var(--ease), border-color var(--duration) var(--ease);
  }
  /* Hover: the card responds with a soft shadow (no lift: the card itself is not a link). */
  .feature-card:hover { box-shadow: var(--shadow); border-color: var(--line-strong); }
  .feature-card[data-tone='navy']:hover { border-color: var(--marketing-navy-edge); box-shadow: var(--marketing-navy-card-shadow), var(--shadow-lg); }
  @media (prefers-reduced-motion: reduce) { .feature-card { transition: none; } }
  .feature-card[data-tone='navy'] {
    --feature-card-ink: var(--marketing-navy-ink);
    --feature-card-muted: var(--marketing-navy-muted);
    --feature-card-line: var(--marketing-navy-line);
    --feature-card-number: var(--signal);
    background: var(--marketing-navy-card-bg);
    border-color: var(--marketing-navy-card-border);
    box-shadow: var(--marketing-navy-card-shadow);
  }
  .feature-card-eyebrow { margin: 0; color: var(--feature-card-muted); font-size: var(--font-size-ui); }
  h3 {
    margin: 0;
    font-family: var(--font-display);
    font-size: var(--font-size-page-title);
    line-height: var(--line-height-page-title);
    font-weight: var(--display-weight);
    letter-spacing: var(--display-track);
  }
  .feature-card-description { margin: 0; color: var(--feature-card-muted); font-size: var(--font-size-control); line-height: var(--line-height-control); }
  ol { width: 100%; list-style: none; margin: 0; padding: 0; border-top: var(--control-border-width) solid var(--feature-card-line); }
  li {
    display: grid; grid-template-columns: var(--space-8) 1fr; align-items: baseline;
    padding-block: var(--space-3); border-bottom: var(--control-border-width) solid var(--feature-card-line);
    font-size: var(--font-size-control);
  }
  li span { color: var(--feature-card-number); font-family: var(--font-mono); font-size: var(--font-size-nested); font-weight: 600; }
  .feature-card[data-tone='navy'] :global(.marketing-text-link) { color: var(--signal); }
</style>
