<script lang="ts">
  import Icon from './Icon.svelte';
  let { icon = 'message-square', title, description = '' }: { icon?: string; title: string; description?: string } = $props();
</script>

<div class="marketing-note">
  <Icon name={icon} size={20} />
  <div>
    <h3>{title}</h3>
    {#if description}<p>{description}</p>{/if}
  </div>
</div>

<style>
  /* Brand-pack .hp-thread__team: icon beside a small heading and body. */
  .marketing-note { display: grid; grid-template-columns: var(--space-6) minmax(0, 1fr); gap: var(--space-3); color: var(--ink); }
  .marketing-note :global(svg) { margin-top: var(--space-1); color: var(--link); }
  h3 { margin: 0; font-family: var(--font-display); font-size: var(--font-size-title); line-height: var(--line-height-title); font-weight: var(--display-weight); letter-spacing: var(--display-track); }
  p { margin: var(--space-2) 0 0; color: var(--muted); font-size: var(--font-size-control); line-height: var(--line-height-control); }
</style>
