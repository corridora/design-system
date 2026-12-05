/** Article metadata supplied by the host. */
export interface PublicBlogPostSummary {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  author_username: string;
  author_name?: string;
  author_avatar_url?: string;
  published_at: string;
}

export interface PublicBlogPost extends PublicBlogPostSummary {
  body: string;
}

export function publicBlogAuthor(post: PublicBlogPostSummary): string {
  return post.author_name?.trim() || post.author_username;
}

export function publicBlogAvatar(post: PublicBlogPostSummary): string | undefined {
  return post.author_avatar_url;
}

export function publicBlogDate(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '' : new Intl.DateTimeFormat('en-US', {
    year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC',
  }).format(date);
}
