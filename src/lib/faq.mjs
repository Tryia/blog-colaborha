// Lê as "Perguntas frequentes" do Markdown do artigo. Usada pela página do artigo (schema FAQPage)
// e pela conferência (scripts/checar-artigos.mjs), para as duas contarem as mesmas perguntas.
// Formato exigido pela skill produzir-artigo: `## Perguntas frequentes` seguido de perguntas em `###`.

/**
 * Perguntas com resposta, como vão para o FAQPage.
 * @param {string | undefined} body
 * @returns {{ question: string, answer: string }[]}
 */
export function extractFaq(body) {
  return readFaq(body).filter((f) => f.question && f.answer);
}

/**
 * Todos os `###` da seção, inclusive os sem resposta (a conferência aponta esses).
 * @param {string | undefined} body
 * @returns {{ question: string, answer: string }[]}
 */
export function readFaq(body) {
  if (!body) return [];
  const texto = body.replace(/\r\n/g, '\n');
  const start = texto.search(/^## Perguntas frequentes\s*$/m);
  if (start === -1) return [];
  const rest = texto.slice(start).split('\n').slice(1).join('\n');
  // A seção termina no próximo H2 (ou no fim do texto).
  const section = rest.split(/^## /m)[0];
  return section
    .split(/^### /m)
    .slice(1)
    .map((block) => {
      const [first, ...lines] = block.split('\n');
      return { question: plain(first), answer: plain(lines.join(' ')) };
    });
}

/** Markdown simples para texto puro: links, ênfase, código e espaços. */
function plain(md) {
  return md
    .replace(/<[^>]+>/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/[*_`]+/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}
