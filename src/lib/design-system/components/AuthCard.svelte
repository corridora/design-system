<script lang="ts">
  import Wordmark from './Wordmark.svelte';
  import type {Snippet} from 'svelte';
  let {title,description='',eyebrow='',heading='h2',children,footer}:{title:string;description?:string;eyebrow?:string;heading?:'h1'|'h2';children:Snippet;footer?:Snippet}=$props();
  const uid=$props.id();
</script>
<section class="auth-card" aria-labelledby={`${uid}-title`}><a class="auth-logo" href="/"><Wordmark /></a>
  {#if eyebrow}<small>{eyebrow}</small>{/if}<svelte:element this={heading} class="auth-title" id={`${uid}-title`}>{title}</svelte:element>{#if description}<p class="auth-description">{description}</p>{/if}
  <div class="auth-body">{@render children()}</div>{#if footer}<footer>{@render footer()}</footer>{/if}
</section>
<style>
  .auth-card {
    width: 100%;
    max-width: 400px;
    margin: 0 auto;
    padding: 24px;
    border: 1px solid var(--line);
    border-radius: 8px;
    background: var(--surface);
    color: var(--ink);
    font-size: 11px;
  }
  .auth-logo {
    display: inline-block;
    padding: 4px 6px;
    background: var(--surface);
    border-radius: 4px;
    margin-bottom: 18px;
  }
  .auth-logo :global(.wordmark) {
    display: block;
    width: 150px;
    height: auto;
  }
  small {
    display: block;
    color: var(--muted);
    font-size: 11px;
    margin-bottom: 5px;
  }
  .auth-title {
    font-size: 20px;
    letter-spacing: -0.03em;
    line-height: 1.3;
    margin: 0 0 8px;
  }
  .auth-description {
    font-size: 11px;
    color: var(--muted);
    line-height: 1.6;
    margin: 0 0 18px;
  }
  footer {
    margin-top: 18px;
    padding-top: 12px;
    border-top: 1px solid var(--line);
    font-size: 11px;
  }
  .auth-body :global(a),
  footer :global(a) {
    color: var(--button-primary-bg);
  }
  @media (max-width: 500px) {
    .auth-card {
      padding: 18px;
    }
  }
</style>
