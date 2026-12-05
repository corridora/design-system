<script lang="ts">
  import MarketingActions from './MarketingActions.svelte';
  import MarketingHighlight from './MarketingHighlight.svelte';
  import { reveal } from '../reveal.js';
  import type { MarketingAction } from '../marketing.js';
  let { eyebrow = '', title, highlight = '', description = '', actions = [] }: {
    eyebrow?: string; title: string;
    /** Phrase inside the title drawn with the hand-drawn highlighter, as in the hero. */
    highlight?: string;
    description?: string; actions?: MarketingAction[];
  } = $props();
  const parts = $derived.by(() => {
    const at = highlight ? title.indexOf(highlight) : -1;
    return at < 0 ? null : [title.slice(0, at), title.slice(at + highlight.length)];
  });
  const id = $props.id();
</script>

<!-- Full-width navy closing band: centred display headline, signal-yellow primary action. -->
<section class="cta-band" aria-labelledby={`${id}-title`}>
  <div class="cta-band-inner" use:reveal={{ targets: ':scope > *' }}>
    {#if eyebrow}<p class="cta-band-eyebrow">{eyebrow}</p>{/if}
    <h2 id={`${id}-title`}>{#if parts}{parts[0]}<MarketingHighlight text={highlight} appearance="text" />{parts[1]}{:else}{title}{/if}</h2>
    {#if description}<p class="cta-band-description">{description}</p>{/if}
    {#if actions.length}<MarketingActions {actions} label={title} align="center" />{/if}
  </div>
</section>

<style>
  .cta-band {
    padding-block: var(--marketing-cta-padding);
    background: var(--marketing-cta-bg);
    color: var(--marketing-navy-ink);
  }
  .cta-band-inner {
    display: grid;
    justify-items: center;
    gap: var(--space-4);
    width: min(var(--marketing-max-width), calc(100% - 2 * var(--marketing-gutter)));
    margin: 0 auto;
    text-align: center;
  }
  /* On the dark band the marker is toned down so the light headline stays readable over it (as in the dark hero). */
  h2 { --marketing-highlight-opacity: var(--marketing-highlight-opacity-on-dark); }
  .cta-band-eyebrow { margin: 0; color: var(--marketing-navy-muted); font-size: var(--font-size-ui); }
  h2 {
    margin: 0;
    font-family: var(--font-display);
    font-size: var(--marketing-font-size-h2);
    line-height: var(--marketing-line-height-h2);
    font-weight: var(--display-weight);
    letter-spacing: var(--display-track);
    text-wrap: balance;
  }
  .cta-band-description {
    max-width: 560px;
    margin: 0;
    color: var(--marketing-navy-muted);
    font-size: var(--font-size-lead);
    line-height: var(--line-height-lead);
  }
  .cta-band-inner > :global(.marketing-actions) { margin-top: var(--space-2); }
  .cta-band :global(.button-group > a:not([data-tone])) {
    background-color: var(--marketing-cta-button-bg);
    border-color: var(--marketing-cta-button-border);
    color: var(--marketing-navy-ink);
    box-shadow: none;
  }
  .cta-band :global(.button-group > a[data-tone='primary']) {
    background-color: var(--signal); border-color: var(--signal); color: var(--signal-ink);
  }
  .cta-band :global(.button-group > a[data-tone='primary']:hover) {
    background-color: var(--signal-hover); border-color: var(--signal-hover);
  }
</style>
