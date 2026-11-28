import { getCollection, type CollectionEntry } from 'astro:content';
import { CATEGORIES, type Category } from '../consts';

/**
 * Artigos visíveis.
 * - Em produção (build): só os publicados (draft: false).
 * - No localhost (npm run dev): também os rascunhos, para revisão.
 */
export async function getPosts(): Promise<CollectionEntry<'blog'>[]> {
  const posts = await getCollection('blog', ({ data }) => import.meta.env.DEV || !data.draft);
  return posts.sort((a, b) => b.data.pubDate.valueOf() - a.data.pubDate.valueOf());
}

/** Categorias que têm pelo menos um artigo visível, na ordem de CATEGORIES, com a contagem. */
export async function getActiveCategories(): Promise<{ name: Category; count: number }[]> {
  const posts = await getPosts();
  return CATEGORIES.map((name) => ({ name, count: posts.filter((p) => p.data.category === name).length })).filter((c) => c.count > 0);
}
