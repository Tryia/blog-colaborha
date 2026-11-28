import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { SITE_TITLE, SITE_DESCRIPTION, COMPANY_URL, CATEGORIES } from '../consts';

// /llms.txt: resumo do blog em Markdown para assistentes de IA (padrão llmstxt.org).
export const GET: APIRoute = async ({ site }) => {
  const posts = (await getCollection('blog', ({ data }) => !data.draft)).sort(
    (a, b) => b.data.pubDate.valueOf() - a.data.pubDate.valueOf()
  );
  const url = (path: string) => new URL(path, site).href;

  const sections = CATEGORIES.map((cat) => {
    const items = posts.filter((p) => p.data.category === cat);
    if (!items.length) return '';
    return `## ${cat}\n\n${items.map((p) => `- [${p.data.title}](${url(`/blog/${p.id}/`)}): ${p.data.description}`).join('\n')}\n`;
  }).filter(Boolean);

  const body = `# ${SITE_TITLE}

> ${SITE_DESCRIPTION}

Blog da ColaboRHa, consultoria de BPO de benefícios corporativos (saúde, odonto, PAT, VT e seguros) com mais de 20 anos de mercado. Site institucional: ${COMPANY_URL}

${sections.join('\n')}
## Páginas

- [Todos os artigos](${url('/blog/')})
- [Sobre o blog: quem escreve e como checamos as fontes](${url('/sobre/')})
- [Contato](${url('/contato/')})
- [Sitemap](${url('/sitemap.xml')})
`;

  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
