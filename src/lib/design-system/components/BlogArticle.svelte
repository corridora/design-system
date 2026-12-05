<script lang="ts">
  import MarketingHero from './MarketingHero.svelte';
  import { publicBlogAuthor, publicBlogAvatar, publicBlogDate, type PublicBlogPost } from '../public-blog.js';

  let { post, html = '', loading = false, error = '', blogHref = '/news' }: {
    post?: PublicBlogPost;
    /** Sanitized Markdown output only; never pass raw user HTML. */
    html?: string;
    loading?: boolean;
    error?: string;
    blogHref?: string;
  } = $props();
</script>

<article class="blog-article" aria-busy={loading}>
  {#if post && !loading && !error}
    <MarketingHero eyebrow="Corridora Blog" titleLines={[post.title]}
      descriptionLines={post.excerpt ? [post.excerpt] : []}>
      {#snippet lead()}
        <p class="article-meta">
          {#if publicBlogAvatar(post)}<img src={publicBlogAvatar(post)} alt="" width="32" height="32" onerror={event => { event.currentTarget.setAttribute('hidden', ''); }} />{/if}
          <span>{publicBlogAuthor(post)}</span>
          <span aria-hidden="true">·</span>
          <time datetime={post.published_at}>{publicBlogDate(post.published_at)}</time>
        </p>
        <a class="blog-back" href={blogHref}>All articles</a>
      {/snippet}
    </MarketingHero>
    <!-- The caller must sanitize the rendered Markdown before passing html. -->
    <div class="blog-prose">{@html html}</div>
  {:else}
    <MarketingHero eyebrow="Corridora" titleLines={['Blog']} />
    <div class="blog-unavailable">
      {#if loading}
        <p role="status">Loading article…</p>
      {:else}
        <p role="alert">{error || 'This article is unavailable.'}</p>
        <a class="blog-back" href={blogHref}>All articles</a>
      {/if}
    </div>
  {/if}
</article>

<style>
  .article-meta { display: flex; flex-wrap: wrap; align-items: center; gap: var(--space-2); margin: 0; color: var(--muted); font-size: var(--font-size-lead); line-height: var(--line-height-lead); overflow-wrap: anywhere; }
  .article-meta img { width: var(--space-8); height: var(--space-8); border-radius: var(--radius-full); object-fit: cover; }
  .blog-back { color: var(--link); font-size: var(--font-size-lead); text-underline-offset: 3px; }
  .blog-back:focus-visible { outline: 2px solid var(--focus); outline-offset: 3px; }
  .blog-prose, .blog-unavailable { width: min(760px, calc(100% - 2 * var(--marketing-gutter))); margin: 0 auto; padding-bottom: var(--marketing-section-padding-md); color: var(--ink); font-size: var(--font-size-lead); line-height: 1.8; overflow-wrap: anywhere; }
  .blog-unavailable { color: var(--muted); }
  .blog-unavailable p { margin: 0 0 var(--space-5); }
  .blog-prose :global(:first-child) { margin-top: 0; }
  .blog-prose :global(h1), .blog-prose :global(h2), .blog-prose :global(h3), .blog-prose :global(h4) { font-family: var(--font-display); font-weight: var(--display-weight); letter-spacing: var(--display-track); line-height: 1.25; margin: var(--space-10) 0 var(--space-5); }
  .blog-prose :global(h1), .blog-prose :global(h2) { font-size: var(--marketing-font-size-h2); }
  .blog-prose :global(h3), .blog-prose :global(h4) { font-size: var(--font-size-page-title); }
  .blog-prose :global(p), .blog-prose :global(ul), .blog-prose :global(ol) { margin: 0 0 var(--space-6); }
  .blog-prose :global(li + li) { margin-top: var(--space-2); }
  .blog-prose :global(a) { color: var(--link); text-decoration: underline; text-underline-offset: 3px; }
  .blog-prose :global(a:focus-visible) { outline: 2px solid var(--focus); outline-offset: 3px; }
  .blog-prose :global(pre) { margin: var(--space-6) 0; padding: var(--space-5); overflow-x: auto; background: var(--surface-sunken); border: var(--control-border-width) solid var(--line); border-radius: var(--control-radius); line-height: 1.6; }
  .blog-prose :global(code) { font-family: var(--font-mono); font-size: 0.9em; }
  .blog-prose :global(blockquote) { margin: var(--space-6) 0; padding: var(--space-2) 0 var(--space-2) var(--space-6); border-left: 3px solid var(--line-strong); color: var(--muted); }
  .blog-prose :global(blockquote p:last-child) { margin-bottom: 0; }
  .blog-prose :global(img) { display: block; max-width: 100%; height: auto; margin-block: var(--space-6); }
  .blog-prose :global(table) { display: block; width: 100%; margin: var(--space-6) 0; overflow-x: auto; border-collapse: collapse; text-align: start; }
  .blog-prose :global(th), .blog-prose :global(td) { padding: var(--space-3); border-bottom: var(--control-border-width) solid var(--line); }
  .blog-prose :global(hr) { margin: var(--space-10) 0; border: 0; border-top: var(--control-border-width) solid var(--line); }
</style>
