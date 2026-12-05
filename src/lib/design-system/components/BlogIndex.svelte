<script lang="ts">
  import MarketingHero from './MarketingHero.svelte';
  import FeatureSection from './FeatureSection.svelte';
  import FeatureCard from './FeatureCard.svelte';
  import { publicBlogAuthor, publicBlogAvatar, publicBlogDate, type PublicBlogPostSummary } from '../public-blog.js';

  let { posts = [], loading = false, error = '', blogHref = '/news' }: {
    posts?: readonly PublicBlogPostSummary[];
    loading?: boolean;
    error?: string;
    blogHref?: string;
  } = $props();

  const articleHref = (slug: string) => `${blogHref.replace(/\/+$/, '')}/${encodeURIComponent(slug)}`;
</script>

<MarketingHero eyebrow="Corridora" titleLines={['Blog']}
  descriptionLines={['Product updates and articles from the Corridora team.']} />

<FeatureSection title="Latest articles">
  <div class="blog-index" aria-busy={loading}>
    {#if loading}
      <p class="blog-message" role="status">Loading articles…</p>
    {:else if error}
      <p class="blog-message" role="alert">{error}</p>
    {:else if posts.length === 0}
      <p class="blog-message">No articles have been published yet.</p>
    {:else}
      <ul class="blog-list">
        {#each posts as post (post.id)}
          <li>
            <FeatureCard title={post.title} description={post.excerpt}
              link={{ label: 'Read article', href: articleHref(post.slug) }}>
              {#snippet eyebrowContent()}
                <span class="blog-byline">
                  {#if publicBlogAvatar(post)}<img src={publicBlogAvatar(post)} alt="" width="32" height="32" loading="lazy" onerror={event => { event.currentTarget.setAttribute('hidden', ''); }} />{/if}
                  <span>{publicBlogAuthor(post)}</span><span aria-hidden="true">·</span>
                  <time datetime={post.published_at}>{publicBlogDate(post.published_at)}</time>
                </span>
              {/snippet}
            </FeatureCard>
          </li>
        {/each}
      </ul>
    {/if}
  </div>
</FeatureSection>

<style>
  .blog-byline { display: flex; flex-wrap: wrap; align-items: center; gap: var(--space-2); overflow-wrap: anywhere; }
  .blog-byline img { width: var(--space-8); height: var(--space-8); border-radius: var(--radius-full); object-fit: cover; }
  .blog-list { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: var(--space-6); margin: 0; padding: 0; list-style: none; }
  .blog-list > li { display: grid; min-width: 0; }
  .blog-message { margin: 0; color: var(--muted); font-size: var(--font-size-lead); line-height: var(--line-height-lead); }
  @media (max-width: 800px) { .blog-list { grid-template-columns: minmax(0, 1fr); } }
</style>
