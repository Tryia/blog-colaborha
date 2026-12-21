// Regras da aprovação de artigos por e-mail (sem efeitos colaterais).
// Spec: docs/superpowers/specs/2026-12-08-aprovacao-por-email-design.md

export const REPO = 'Tryia/blog-colaborha';
export const HOST = 'blog.colaborha.com.br';
export const PASTAS_PERMITIDAS = ['src/content/blog/', 'src/assets/blog/', 'docs/pautas/', 'docs/ajustes/'];

const PREFIXO = 'artigo/';

/** PR de artigo da rotina: artigo/* -> main, os dois lados neste repositório. */
export function ehPrDeArtigo(pr) {
  return (
    pr?.base?.ref === 'main' &&
    pr?.base?.repo?.full_name === REPO &&
    typeof pr?.head?.ref === 'string' &&
    pr.head.ref.startsWith(PREFIXO) &&
    pr.head.ref.length > PREFIXO.length &&
    pr?.head?.repo?.full_name === REPO
  );
}

/** Caminhos que não estão nas pastas que quem aprova consegue revisar. */
export function arquivosForaDasPastas(caminhos) {
  return caminhos.filter((c) => !PASTAS_PERMITIDAS.some((p) => c.startsWith(p)));
}

/** Alias da prévia do Cloudflare Pages para uma branch. */
export function aliasPrevia(branch) {
  return branch
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '-')
    .slice(0, 28)
    .replace(/-+$/, '');
}

export function urlPrevia(branch) {
  return `https://${aliasPrevia(branch)}.blog-colaborha.pages.dev/`;
}

export function urlArtigo(branch) {
  return `https://${HOST}/blog/${branch.slice(PREFIXO.length)}/`;
}

/** O próprio artigo dentro da prévia (não a página inicial da prévia). */
export function urlPreviaArtigo(branch) {
  return `${urlPrevia(branch)}blog/${branch.slice(PREFIXO.length)}/`;
}

const semTags = (html) => html.replace(/<[^>]*>/g, '').trim().toLowerCase();

/**
 * Recorta do corpo do PR (HTML já sanitizado pelo GitHub) a seção cujo <h2> tem o título dado.
 * Vai até o próximo <h2 ou <hr. Tira o lembrete antigo "A prévia do Cloudflare aparece neste PR".
 */
export function secaoHtml(bodyHtml, titulo) {
  if (!bodyHtml) return null;
  const alvo = titulo.trim().toLowerCase();
  const re = /<h2\b[^>]*>([\s\S]*?)<\/h2>/gi;
  let m;
  while ((m = re.exec(bodyHtml))) {
    if (semTags(m[1]) !== alvo) continue;
    const resto = bodyHtml.slice(m.index + m[0].length);
    const fim = resto.search(/<h2\b|<hr\b/i);
    const secao = fim === -1 ? resto : resto.slice(0, fim);
    return secao.replace(/<p\b[^>]*>(?:(?!<\/p>)[\s\S])*prévia do Cloudflare[\s\S]*?<\/p>/gi, '').trim();
  }
  return null;
}

/** Arquivo do pedido de ajuste no ramo do artigo. Enquanto ele existe, o pedido está pendente. */
export function caminhoAjuste(branch) {
  return `docs/ajustes/${branch.slice(PREFIXO.length)}.md`;
}

/**
 * Conteúdo do arquivo do pedido: a data num cabeçalho e o texto de quem aprova, como texto puro.
 * Nada mais vindo da página entra no arquivo. A tarefa de ajuste do Claude lê este arquivo.
 */
export function textoDoPedido({ data, texto }) {
  return `---\ndata: ${data}\n---\n${texto}\n`;
}

/** Lê o arquivo do pedido de volta para { data, texto }. */
export function lerPedido(conteudo) {
  const normal = String(conteudo ?? '').replace(/\r\n/g, '\n');
  const m = normal.match(/^---\ndata: ([^\n]*)\n---\n([\s\S]*)$/);
  if (!m) return { data: '', texto: normal.trim() };
  return { data: m[1].trim(), texto: m[2].replace(/\n$/, '') };
}

/** Estado do PR do ponto de vista de quem aprova. */
export function estadoDoPr(pr) {
  if (pr.merged) return 'publicado';
  if (pr.state === 'closed') return 'descartado';
  if (pr.mergeable === null || pr.mergeable === undefined) return 'calculando';
  if (pr.mergeable === false) return 'conflito';
  return 'pronto';
}
