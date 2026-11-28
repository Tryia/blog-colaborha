import { getCollection, type CollectionEntry } from 'astro:content';

/**
 * Artigos visíveis.
 * - Em produção (build): só os publicados (draft: false).
 * - No localhost (npm run dev): também os rascunhos, para revisão.
 */
export async function getPosts(): Promise<CollectionEntry<'blog'>[]> {
  const posts = await getCollection('blog', ({ data }) => import.meta.env.DEV || !data.draft);
  return posts.sort((a, b) => b.data.pubDate.valueOf() - a.data.pubDate.valueOf());
}
