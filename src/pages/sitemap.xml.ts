import type { APIRoute } from 'astro';
import { getPosts } from '../lib/posts';

// /sitemap.xml: o endereço que buscadores e ferramentas de SEO procuram primeiro.
// Lista a home, a lista de artigos e cada artigo publicado, com a data da última mudança.
// (O @astrojs/sitemap continua gerando /sitemap-index.xml.)
export const GET: APIRoute = async ({ site }) => {
  const posts = (await getPosts()).filter((p) => !p.data.draft);
  const url = (path: string) => new URL(path, site).href;
  const latest = posts[0]?.data.updatedDate ?? posts[0]?.data.pubDate ?? new Date();

  const entries = [
    { loc: url('/'), lastmod: latest },
    { loc: url('/blog/'), lastmod: latest },
    { loc: url('/sobre/'), lastmod: latest },
    { loc: url('/contato/'), lastmod: latest },
    ...posts.map((p) => ({ loc: url(`/blog/${p.id}/`), lastmod: p.data.updatedDate ?? p.data.pubDate })),
  ];

  const body = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries.map((e) => `  <url><loc>${e.loc}</loc><lastmod>${e.lastmod.toISOString().slice(0, 10)}</lastmod></url>`).join('\n')}
</urlset>
`;
  return new Response(body, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
