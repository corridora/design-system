<script lang="ts">
  import MarketingActions from './MarketingActions.svelte';
  import type { MarketingAction } from '../marketing.js';
  let {
    badge = '',
    title,
    price,
    priceNote = '',
    features = [],
    action,
    featured = false,
  }: {
    badge?: string; title: string; price: string; priceNote?: string; features?: readonly string[];
    action?: MarketingAction;
    /** Featured plan: signal-yellow top rule, raised surface, and the badge in ink. */
    featured?: boolean;
  } = $props();
  const id = $props.id();
</script>

<!-- Pricing plan: badge, plan name, display price, note, ruled feature list, and a full-width action. -->
<article class="plan-card" data-featured={featured || undefined} aria-labelledby={`${id}-title`}>
  {#if badge}<span class="plan-card-badge">{badge}</span>{/if}
  <h3 id={`${id}-title`}>{title}</h3>
  <p class="plan-card-price">{price}</p>
  {#if priceNote}<p class="plan-card-note">{priceNote}</p>{/if}
  {#if features.length}
    <ul>{#each features as feature}<li>{feature}</li>{/each}</ul>
  {/if}
  {#if action}<div class="plan-card-action"><MarketingActions actions={[action]} label={title} /></div>{/if}
</article>

<style>
  .plan-card {
    display: flex;
    flex-direction: column;
    height: 100%;
    box-sizing: border-box;
    padding: var(--space-8);
    border-top: var(--marketing-plan-accent) solid transparent;
    background: var(--surface);
    color: var(--ink);
  }
  .plan-card[data-featured] { border-top-color: var(--signal); background: var(--surface-sunken); }
  .plan-card-badge {
    align-self: flex-start;
    margin-bottom: var(--space-4);
    color: var(--link);
    font-family: var(--font-mono);
    font-size: var(--font-size-meta);
    line-height: var(--line-height-meta);
    text-transform: uppercase;
  }
  .plan-card[data-featured] .plan-card-badge { color: var(--ink); }
  h3 {
    margin: 0 0 var(--space-3);
    font-family: var(--font-display);
    font-size: var(--font-size-page-title);
    line-height: var(--line-height-page-title);
    font-weight: var(--display-weight);
    letter-spacing: var(--display-track);
  }
  .plan-card-price {
    margin: 0;
    font-family: var(--font-display);
    font-size: var(--marketing-font-size-price);
    line-height: var(--marketing-line-height-price);
    font-weight: var(--display-weight);
    letter-spacing: var(--display-track);
  }
  .plan-card-note {
    min-height: calc(2 * var(--line-height-lead));
    margin: var(--space-4) 0 var(--space-6);
    color: var(--muted);
    font-size: var(--font-size-lead);
    line-height: var(--line-height-lead);
  }
  ul {
    display: grid;
    gap: var(--space-3);
    margin: 0 0 var(--space-8);
    padding: var(--space-6) 0 0;
    border-top: var(--control-border-width) solid var(--line);
    list-style: none;
    font-size: var(--font-size-lead);
    line-height: var(--line-height-lead);
  }
  .plan-card-action { margin-top: auto; }
  .plan-card-action :global(.button-group > a) { flex: 1; justify-content: center; }
  @media (max-width: 700px) {
    .plan-card { padding: var(--space-6); }
    .plan-card-note { min-height: 0; }
  }
</style>
