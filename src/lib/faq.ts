/**
 * Extrai as "Perguntas frequentes" do Markdown do artigo para o schema FAQPage.
 * Formato exigido pela skill produzir-artigo: `## Perguntas frequentes` seguido de perguntas em `###`.
 */
export function extractFaq(body: string | undefined): { question: string; answer: string }[] {
  if (!body) return [];
  const start = body.search(/^## Perguntas frequentes\s*$/m);
  if (start === -1) return [];
  const rest = body.slice(start).split('\n').slice(1).join('\n');
  // A seção termina no próximo H2 (ou no fim do texto).
  const section = rest.split(/^## /m)[0];
  return section
    .split(/^### /m)
    .slice(1)
    .map((block) => {
      const [first, ...lines] = block.split('\n');
      return { question: plain(first), answer: plain(lines.join(' ')) };
    })
    .filter((f) => f.question && f.answer);
}

/** Markdown simples para texto puro: links, ênfase, código e espaços. */
function plain(md: string): string {
  return md
    .replace(/<[^>]+>/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/[*_`]+/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}
