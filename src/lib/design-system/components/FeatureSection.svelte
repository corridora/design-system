<script lang="ts">
  import type { Snippet } from 'svelte';
  import MarketingTextLink from './MarketingTextLink.svelte';
  import MarketingHighlight from './MarketingHighlight.svelte';
  import { reveal } from '../reveal.js';
  import type { MarketingLink } from '../marketing.js';
  let {
    id,
    eyebrow = '',
    title,
    highlight = '',
    description = '',
    tone = 'default',
    layout = 'stacked',
    spacing = 'md',
    footnote = '',
    footnoteLink,
    lead,
    children,
  }: {
    id?: string; eyebrow?: string; title: string | readonly string[];
    /** Phrase in the title to highlight, including the entire title. */
    highlight?: string;
    /** A string, or lines rendered with line breaks. */
    description?: string | readonly string[];
    /** signal adds a bold yellow marketing band; product examples keep their own surface tokens. */
    tone?: 'default' | 'sunken' | 'raised' | 'signal';
    /** split puts the description to the right of the headline; columns puts the header and lead copy beside the content. */
    layout?: 'stacked' | 'split' | 'columns';
    spacing?: 'lg' | 'md' | 'sm';
    footnote?: string; footnoteLink?: MarketingLink;
    /** Extra copy under the header (columns layout), e.g. a summary, disclosure, link and note. */
    lead?: Snippet;
    children?: Snippet;
  } = $props();
  const headingId = $props.id();
  const lines = $derived(typeof title === 'string' ? [title] : title);
  const descriptionLines = $derived(typeof description === 'string' ? (description ? [description] : []) : description);
  const split = (line: string) => {
    const at = highlight ? line.indexOf(highlight) : -1;
    return at < 0 ? null : [line.slice(0, at), line.slice(at + highlight.length)];
  };
</script>

{#snippet heading()}
  <header data-layout={layout}>
    <div>
      {#if eyebrow}<p class="feature-eyebrow">{eyebrow}</p>{/if}
      <h2 id={`${headingId}-title`}>{#each lines as line, index}{@const parts = split(line)}{#if index > 0}<br>{/if}{#if parts}{parts[0]}<MarketingHighlight text={highlight} multiline/>{parts[1]}{:else}{line}{/if}{/each}</h2>
    </div>
    {#if descriptionLines.length}<p class="feature-description">{#each descriptionLines as line, index}{#if index > 0}<br>{/if}{line}{/each}</p>{/if}
  </header>
{/snippet}

<section class="feature-section" data-tone={tone === 'raised' ? 'sunken' : tone} data-spacing={spacing} {id} aria-labelledby={`${headingId}-title`}>
  <div class="feature-section-inner" use:reveal={{ targets: layout === 'columns'
    ? '.feature-lead > *, .feature-content, :scope > .feature-footnote'
    : ':scope > header > *, :scope > :not(header)' }}>
    {#if layout === 'columns'}
      <div class="feature-columns">
        <div class="feature-lead">{@render heading()}{#if lead}{@render lead()}{/if}</div>
        {#if children}<div class="feature-content">{@render children()}</div>{/if}
      </div>
    {:else}
      {@render heading()}
      {#if children}{@render children()}{/if}
    {/if}
    {#if footnote}
      <p class="feature-footnote">
        {footnote}{#if footnoteLink}<MarketingTextLink href={footnoteLink.href} label={footnoteLink.label} icon="external-link" size="small" />{/if}
      </p>
    {/if}
  </div>
</section>

<style>
  .feature-section {
    --section-ink: var(--ink);
    --section-muted: var(--muted);
    padding-block: var(--marketing-section-padding-md);
    background: var(--marketing-canvas);
    border-top: var(--control-border-width) solid var(--line);
  }
  .feature-section[data-spacing='lg'] { padding-block: var(--marketing-section-padding); }
  .feature-section[data-spacing='sm'] { padding-block: var(--marketing-section-padding-sm); }
  .feature-section[data-tone='sunken'] { background: var(--marketing-band); border-top-color: var(--marketing-band-border); }
  .feature-section[data-tone='signal'] {
    --section-ink: var(--marketing-signal-ink);
    --section-muted: var(--marketing-signal-muted);
    background: var(--marketing-signal-bg);
    border-top-color: var(--marketing-signal-line);
  }
  .feature-section[data-tone='signal'] .feature-lead {
    --ink: var(--marketing-signal-ink);
    --muted: var(--marketing-signal-muted);
    --line: var(--marketing-signal-line);
    --link: var(--marketing-signal-ink);
    --control-focus-ring-color: var(--marketing-signal-ink);
    --control-focus-outline: 2px solid var(--marketing-signal-ink);
    --focus: var(--marketing-signal-ink);
  }
  .feature-section[data-tone='signal'] .feature-footnote {
    --link: var(--marketing-signal-ink);
    --focus: var(--marketing-signal-ink);
  }
  .feature-section-inner {
    width: min(var(--marketing-max-width), calc(100% - 2 * var(--marketing-gutter)));
    margin: 0 auto;
  }
  header { display: grid; gap: var(--space-4); width: 100%; min-width: 0; margin-bottom: var(--space-10); }
  header[data-layout='split'] {
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    align-items: end;
    gap: calc(var(--space-10) + var(--space-2));
    max-width: none;
  }
  .feature-columns {
    display: grid;
    grid-template-columns: minmax(0, 0.9fr) minmax(0, 1.1fr);
    gap: calc(var(--space-10) + var(--space-4));
    align-items: start;
  }
  .feature-lead { display: grid; gap: var(--space-4); justify-items: start; }
  .feature-lead > header[data-layout='columns'] { margin-bottom: var(--space-1); }
  .feature-lead > :global(p) { margin: 0; color: var(--section-muted); font-size: var(--font-size-control); line-height: var(--line-height-control); }
  .feature-eyebrow {
    display: inline-flex;
    align-items: center;
    gap: var(--space-3);
    margin: 0 0 var(--space-4);
    color: var(--section-muted);
    font-size: var(--marketing-font-size-kicker);
    font-weight: var(--font-weight-label);
    line-height: var(--line-height-control);
  }
  .feature-eyebrow::before {
    content: '';
    width: var(--marketing-kicker-marker);
    height: var(--marketing-kicker-marker);
    border-radius: var(--marketing-marker-radius);
    background: var(--section-ink);
  }
  h2 {
    margin: 0;
    color: var(--section-ink);
    font-family: var(--font-display);
    font-size: var(--marketing-font-size-h2);
    line-height: var(--marketing-line-height-h2);
    font-weight: var(--display-weight);
    letter-spacing: var(--display-track);
    text-wrap: balance;
  }
  .feature-description {
    width: 100%;
    min-width: 0;
    max-width: none;
    margin: 0;
    color: var(--section-muted);
    font-size: var(--font-size-lead);
    line-height: var(--line-height-lead);
  }
  .feature-footnote {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    align-items: center;
    gap: var(--space-2);
    margin: var(--space-5) 0 0;
    color: var(--section-muted);
    font-size: var(--font-size-ui);
  }
  @media (max-width: 980px) {
    header[data-layout='split'] { grid-template-columns: minmax(0, 1fr); gap: var(--space-5); }
    .feature-columns { grid-template-columns: minmax(0, 1fr); gap: var(--space-8); }
  }
</style>
