<script lang="ts">
  import Icon from './Icon.svelte';
  let {
    href,
    label,
    icon = 'arrow-right',
    size = 'default',
  }: { href: string; label: string; icon?: string; size?: 'default' | 'small' } = $props();
</script>

<a class="marketing-text-link" data-size={size} {href}><span>{label}</span><Icon name={icon} size={14} /></a>

<style>
  .marketing-text-link {
    display: inline-flex;
    align-items: center;
    gap: var(--space-2);
    color: var(--link);
    font-size: var(--font-size-control);
    font-weight: var(--font-weight-label);
    text-decoration: none;
  }
  .marketing-text-link[data-size='small'] { font-size: var(--font-size-ui); }
  /* Hover draws the brand highlighter under the label, left to right. */
  .marketing-text-link span {
    text-decoration: underline; text-underline-offset: 3px;
    background: linear-gradient(var(--marketing-swipe), var(--marketing-swipe)) no-repeat 0 100% / 0% 48%;
    transition: background-size var(--marketing-swipe-duration) var(--marketing-ease);
  }
  .marketing-text-link:hover span, .marketing-text-link:focus-visible span { background-size: 100% 48%; }
  .marketing-text-link :global(svg) { flex: none; transition: transform var(--duration) var(--ease); }
  .marketing-text-link:hover :global(svg) { transform: translateX(var(--marketing-arrow-nudge)); }
  @media (prefers-reduced-motion: reduce) { .marketing-text-link :global(svg), .marketing-text-link span { transition: none; } }
  .marketing-text-link:focus-visible { outline: 2px solid var(--focus); outline-offset: 2px; }
</style>
