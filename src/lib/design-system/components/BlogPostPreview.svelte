<script lang="ts">
  import Panel from './Panel.svelte';
  import StatusBadge from './StatusBadge.svelte';
  let { title, excerpt = '', html, stateLabel = 'Unsaved preview', metadata = '', editHref }: {
    title: string; excerpt?: string;
    /** Server-sanitized Markdown output only; never pass raw user HTML. */
    html: string; stateLabel?: string; metadata?: string; editHref?: string;
  } = $props();
</script>
<Panel {title} subtitle={metadata}>
  {#snippet actions()}{#if editHref}<a href={editHref}>Edit post</a>{/if}{/snippet}
  <StatusBadge label={stateLabel} tone="info"/>
  {#if excerpt}<p>{excerpt}</p>{/if}
  <!-- Only the server Markdown renderer's sanitized output belongs here. -->
  <article class="blog-prose">{@html html}</article>
</Panel>
<style>
  .blog-prose { color: var(--ink); line-height: 1.75; overflow-wrap: anywhere; }
  .blog-prose :global(pre) { overflow-x: auto; background: var(--surface-raised); padding: 16px; border-radius: var(--control-radius); }
  .blog-prose :global(table) { display: block; overflow-x: auto; }
  .blog-prose :global(a) { color: var(--purple); }
</style>
