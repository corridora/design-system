<script lang="ts">
  import ButtonGroup from './ButtonGroup.svelte';
  import Icon from './Icon.svelte';
  import type { MarketingAction } from '../marketing.js';
  let {
    actions,
    label = 'Actions',
    align = 'start',
    size = 'default',
  }: { actions: MarketingAction[]; label?: string; align?: 'start' | 'center' | 'end'; size?: 'default' | 'small' } = $props();
</script>

<div class="marketing-actions" data-size={size}>
  <ButtonGroup {label} {align}>
    {#each actions as action (action.href + action.label)}
      <a href={action.href} data-icon-end={action.icon && action.iconPosition !== 'start' ? '' : undefined} data-tone={action.tone === 'primary' || action.tone === 'signal' ? action.tone : undefined}>
        {#if action.icon && action.iconPosition === 'start'}<Icon name={action.icon} size={size === 'small' ? 14 : 16} />{/if}
        {action.label}
        {#if action.icon && action.iconPosition !== 'start'}<Icon name={action.icon} size={size === 'small' ? 14 : 16} />{/if}
      </a>
    {/each}
  </ButtonGroup>
</div>

<style>
  .marketing-actions :global(.button-group) {
    --button-group-height: var(--control-height-lg);
    --button-group-padding: 0 var(--button-padding-inline-lg);
    --button-group-font-size: var(--font-size-control-lg);
    gap: var(--space-3);
    font-weight: var(--font-weight-label);
  }
  .marketing-actions[data-size='small'] :global(.button-group) {
    --button-group-height: var(--control-height-sm);
    --button-group-padding: 0 var(--button-padding-inline-sm);
    --button-group-font-size: var(--font-size-ui);
    gap: var(--space-2);
  }
  .marketing-actions :global(.button-group > a) {
    gap: var(--space-2);
    transition: transform var(--duration) var(--ease), box-shadow var(--duration) var(--ease),
      background-color var(--duration) var(--ease), border-color var(--duration) var(--ease);
  }
  /* Hover: a tiny lift with a deeper shadow; press settles back (buttons.css :active). End arrows nudge forward. */
  .marketing-actions :global(.button-group > a:hover) { transform: translateY(var(--marketing-hover-lift)); box-shadow: var(--shadow); }
  .marketing-actions :global(.button-group > a:active) { transform: translateY(0); box-shadow: var(--shadow-xs); }
  .marketing-actions :global(.button-group > a[data-icon-end] > svg) { transition: transform var(--duration) var(--ease); }
  .marketing-actions :global(.button-group > a[data-icon-end]:hover > svg) { transform: translateX(var(--marketing-arrow-nudge)); }
  @media (prefers-reduced-motion: reduce) {
    .marketing-actions :global(.button-group > a), .marketing-actions :global(.button-group > a[data-icon-end] > svg) { transition: none; }
    .marketing-actions :global(.button-group > a:hover), .marketing-actions :global(.button-group > a[data-icon-end]:hover > svg) { transform: none; }
  }
</style>
