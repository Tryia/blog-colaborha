// HTML da página de aprovação e do e-mail de aviso.
// Cores e fonte do DESIGN.md. O HTML que vem do GitHub (resumo, pontos de atenção)
// já chega sanitizado por ele e entra como está; todo o resto passa por escaparHtml.

const COR = {
  tinta: '#17304f',
  escuro: '#11243b',
  suave: 'rgba(23, 48, 79, 0.7)',
  linha: 'rgba(23, 48, 79, 0.1)',
  linhaForte: 'rgba(23, 48, 79, 0.25)',
  acento: '#8acb1a',
  acentoHover: '#75ac16',
  superficie: '#f1f5f9',
};
const FONTE = '"Instrument Sans", Arial, sans-serif';

export function escaparHtml(texto) {
  return String(texto ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const CSS = `
*{box-sizing:border-box}
body{margin:0;background:${COR.superficie};color:${COR.tinta};font-family:${FONTE};line-height:1.55;font-size:1.0625rem}
.caixa{max-width:44rem;margin:0 auto;padding:2rem 1.25rem 4rem}
header{display:flex;align-items:center;gap:.75rem;margin-bottom:1.5rem;color:${COR.suave};font-size:.95rem}
header img{height:2rem;width:auto}
.cartao{background:#fff;border:1px solid ${COR.linha};border-radius:1rem;padding:1.75rem}
h1{font-weight:400;font-size:clamp(1.75rem,1.4rem + 1.5vw,2.25rem);line-height:1.1;letter-spacing:-.01em;margin:0 0 1rem}
h2{font-size:1.0625rem;font-weight:600;margin:2rem 0 .5rem}
p{margin:.5rem 0}
a{color:${COR.tinta}}
code{font-size:.9em;background:${COR.superficie};padding:0 .25em;border-radius:.25em}
.botao{display:inline-block;background:${COR.acento};color:${COR.escuro};border:0;border-radius:999px;padding:.85rem 1.6rem;font:inherit;font-weight:600;text-decoration:none;cursor:pointer}
.botao:hover{background:${COR.acentoHover}}
.secundario{background:transparent;border:1px solid ${COR.linhaForte};color:${COR.tinta}}
.secundario:hover{background:${COR.superficie}}
.discreto{color:${COR.suave};font-size:.95rem}
.revisar{font-size:.95rem}
.revisar table{border-collapse:collapse;display:block;overflow-x:auto;max-width:100%}
.revisar td,.revisar th{border:1px solid ${COR.linha};padding:.4rem .5rem;vertical-align:top;text-align:left}
.acoes{margin-top:2rem;padding-top:1.5rem;border-top:1px solid ${COR.linha};display:flex;flex-wrap:wrap;gap:1rem;align-items:center}
form{margin:0}
label{display:block;font-weight:600;margin:1.5rem 0 .5rem}
textarea{width:100%;min-height:10rem;padding:.75rem;border:1px solid ${COR.linhaForte};border-radius:.75rem;font:inherit;color:${COR.tinta};resize:vertical}
.pedido{margin-top:2rem;padding:1rem 1.25rem;background:${COR.superficie};border:1px solid ${COR.linha};border-radius:.75rem}
.pedido h2{margin-top:0}
.texto-pedido{white-space:pre-wrap;border-left:3px solid ${COR.acento};padding-left:.75rem;margin:.75rem 0}
`;

function documento(titulo, conteudo) {
  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>${escaparHtml(titulo)} · Blog ColaboRHa</title>
<style>${CSS}</style>
</head>
<body>
<div class="caixa">
<header><img src="/logo-colaborha.webp" alt="ColaboRHa"><span>Aprovação de artigos do blog</span></header>
<main class="cartao">
${conteudo}
</main>
</div>
</body>
</html>`;
}

/** Data e hora de Brasília, como "21/12/2026, 14:30". Vazio se a data não for válida. */
function dataHora(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleString('pt-BR', {
    timeZone: 'America/Sao_Paulo',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/** Com `pedido` ({ data, texto }), mostra o ajuste pendente no lugar de Publicar e Pedir ajuste. */
export function paginaArtigo({ numero, titulo, resumoHtml, revisarHtml, urlPrevia, token, sha, pedido }) {
  const t = escaparHtml(token);
  const descartar = `<a class="discreto" href="/aprovar/${numero}?t=${t}&amp;descartar=1">Descartar este artigo</a>`;
  const quando = pedido && dataHora(pedido.data);
  const acoes = pedido
    ? `<div class="pedido">
<h2>Ajuste pedido${quando ? ` em ${escaparHtml(quando)}` : ''}</h2>
<div class="texto-pedido">${escaparHtml(pedido.texto)}</div>
<p>A versão nova chega por e-mail em alguns minutos.</p>
</div>
<div class="acoes">
${descartar}
</div>`
    : `<div class="acoes">
<form method="post" action="/aprovar/${numero}" onsubmit="this.querySelector('button').disabled=true">
<input type="hidden" name="t" value="${t}">
<input type="hidden" name="sha" value="${escaparHtml(sha)}">
<input type="hidden" name="acao" value="publicar">
<button class="botao" type="submit">Publicar</button>
</form>
<a class="botao secundario" href="/aprovar/${numero}?t=${t}&amp;ajuste=1">Pedir ajuste</a>
${descartar}
</div>
<p class="discreto">Publicar põe o artigo no ar em cerca de 2 minutos. Pedir ajuste devolve o artigo ao Claude com o que você quer mudar.</p>`;
  return documento(
    titulo,
    `<p class="discreto">${pedido ? 'Ajuste em andamento' : 'Artigo esperando sua aprovação'}</p>
<h1>${escaparHtml(titulo)}</h1>
${resumoHtml || ''}
<p><a class="botao secundario" href="${escaparHtml(urlPrevia)}" target="_blank" rel="noopener noreferrer">Ler o artigo como vai ficar</a></p>
${revisarHtml ? `<h2>Pontos para conferir</h2>\n<div class="revisar">${revisarHtml}</div>` : ''}
${acoes}`,
  );
}

export function paginaPedirAjuste({ numero, titulo, token, sha }) {
  const t = escaparHtml(token);
  return documento(
    'Pedir ajuste',
    `<p class="discreto">Pedir ajuste</p>
<h1>${escaparHtml(titulo)}</h1>
<p>Escreva o que quer mudar no artigo. Pode ser trocar uma frase ou algumas palavras, acrescentar ou cortar um trecho, ou incluir um dado.</p>
<p>O Claude refaz o artigo seguindo as regras do blog, e a versão nova chega por e-mail em alguns minutos para você aprovar.</p>
<form method="post" action="/aprovar/${numero}" onsubmit="this.querySelector('button').disabled=true">
<input type="hidden" name="t" value="${t}">
<input type="hidden" name="sha" value="${escaparHtml(sha)}">
<input type="hidden" name="acao" value="ajuste">
<label for="pedido">O que mudar</label>
<textarea id="pedido" name="pedido" rows="8" minlength="10" maxlength="2000" required placeholder="Exemplo. No terceiro parágrafo, troque &quot;cerca de&quot; por &quot;aproximadamente&quot;."></textarea>
<p class="discreto">De 10 a 2.000 caracteres.</p>
<div class="acoes">
<button class="botao" type="submit">Enviar pedido</button>
<a class="discreto" href="/aprovar/${numero}?t=${t}">Voltar</a>
</div>
</form>`,
  );
}

export function paginaConfirmarDescarte({ numero, titulo, token }) {
  const t = escaparHtml(token);
  return documento(
    'Descartar artigo',
    `<h1>Descartar este artigo?</h1>
<p>&ldquo;${escaparHtml(titulo)}&rdquo;</p>
<p>O assunto sai da lista da rotina. Se mudar de ideia, peça ao Claude.</p>
<div class="acoes">
<form method="post" action="/aprovar/${numero}">
<input type="hidden" name="t" value="${t}">
<input type="hidden" name="acao" value="descartar">
<button class="botao secundario" type="submit">Sim, descartar</button>
</form>
<a class="discreto" href="/aprovar/${numero}?t=${t}">Voltar</a>
</div>`,
  );
}

/** `detalhe` é uma linha discreta para diagnóstico ("Código para o Claude: ..."), sem texto cru do GitHub. */
export function paginaMensagem({ titulo, texto, link, detalhe }) {
  return documento(
    titulo,
    `<h1>${escaparHtml(titulo)}</h1>
<p>${escaparHtml(texto)}</p>
${link ? `<p><a class="botao" href="${escaparHtml(link.href)}">${escaparHtml(link.rotulo)}</a></p>` : ''}${detalhe ? `
<p class="discreto">${escaparHtml(detalhe)}</p>` : ''}`,
  );
}

/** HTML para texto simples (e-mail em texto puro). */
function paraTexto(html) {
  return String(html ?? '')
    .replace(/<\s*br\s*\/?>/gi, '\n')
    .replace(/<\/(p|li|h\d|tr)>/gi, '\n')
    .replace(/<li\b[^>]*>/gi, '- ')
    .replace(/<[^>]*>/g, '')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, '&')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

const SEM_ATENCAO = 'Os pontos para conferir estão na página.';
const RODAPE = 'O artigo só vai ao ar quando você clicar em Publicar na página.';

export function emailAviso({ titulo, resumoHtml, atencaoHtml, link }) {
  const subject = `Artigo novo para aprovar: ${titulo}`;
  const html = `<!DOCTYPE html>
<html lang="pt-BR"><head><meta charset="utf-8"></head>
<body style="margin:0;background:${COR.superficie};">
<div style="max-width:560px;margin:0 auto;padding:24px 16px;font-family:${FONTE};color:${COR.tinta};font-size:16px;line-height:1.55;">
<div style="background:#ffffff;border:1px solid ${COR.linha};border-radius:16px;padding:24px;">
<p style="margin:0 0 8px;color:${COR.suave};font-size:14px;">Blog ColaboRHa · artigo novo para aprovar</p>
<h1 style="margin:0 0 16px;font-size:24px;line-height:1.2;font-weight:400;">${escaparHtml(titulo)}</h1>
${resumoHtml || ''}
<h2 style="margin:24px 0 8px;font-size:16px;font-weight:600;">Pontos de atenção</h2>
${atencaoHtml || `<p>${SEM_ATENCAO}</p>`}
<p style="margin:28px 0 8px;"><a href="${escaparHtml(link)}" style="display:inline-block;background:${COR.acento};color:${COR.escuro};text-decoration:none;font-weight:600;border-radius:999px;padding:12px 24px;">Ler e aprovar</a></p>
<p style="margin:16px 0 0;color:${COR.suave};font-size:14px;">${RODAPE}</p>
</div>
</div>
</body></html>`;
  const text = [
    subject,
    paraTexto(resumoHtml),
    `Pontos de atenção:\n${atencaoHtml ? paraTexto(atencaoHtml) : SEM_ATENCAO}`,
    `Ler e aprovar: ${link}`,
    RODAPE,
  ]
    .filter(Boolean)
    .join('\n\n');
  return { subject, html, text };
}

/** "O que mudou" do commit de ajuste: lista quando todas as linhas começam com "- ", senão parágrafo. */
function mudancasHtml(texto) {
  const linhas = String(texto ?? '')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);
  if (linhas.length === 0) return '<p>O que mudou está na página.</p>';
  if (linhas.every((l) => /^[-*]\s/.test(l))) {
    return `<ul>${linhas.map((l) => `<li>${escaparHtml(l.replace(/^[-*]\s+/, ''))}</li>`).join('')}</ul>`;
  }
  return `<p>${linhas.map(escaparHtml).join('<br>')}</p>`;
}

const NOTA_PREVIA = 'A prévia leva cerca de 1 minuto para atualizar.';

export function emailRevisado({ titulo, mudancasTexto, link }) {
  const subject = `Versão revisada para aprovar: ${titulo}`;
  const html = `<!DOCTYPE html>
<html lang="pt-BR"><head><meta charset="utf-8"></head>
<body style="margin:0;background:${COR.superficie};">
<div style="max-width:560px;margin:0 auto;padding:24px 16px;font-family:${FONTE};color:${COR.tinta};font-size:16px;line-height:1.55;">
<div style="background:#ffffff;border:1px solid ${COR.linha};border-radius:16px;padding:24px;">
<p style="margin:0 0 8px;color:${COR.suave};font-size:14px;">Blog ColaboRHa · versão revisada para aprovar</p>
<h1 style="margin:0 0 16px;font-size:24px;line-height:1.2;font-weight:400;">${escaparHtml(titulo)}</h1>
<p>Há uma versão nova deste artigo para você conferir e aprovar.</p>
<h2 style="margin:24px 0 8px;font-size:16px;font-weight:600;">O que mudou</h2>
${mudancasHtml(mudancasTexto)}
<p style="margin:28px 0 8px;"><a href="${escaparHtml(link)}" style="display:inline-block;background:${COR.acento};color:${COR.escuro};text-decoration:none;font-weight:600;border-radius:999px;padding:12px 24px;">Ler e aprovar</a></p>
<p style="margin:16px 0 0;color:${COR.suave};font-size:14px;">${NOTA_PREVIA} ${RODAPE}</p>
</div>
</div>
</body></html>`;
  const text = [
    subject,
    'Há uma versão nova deste artigo para você conferir e aprovar.',
    `O que mudou:\n${String(mudancasTexto ?? '').trim() || 'O que mudou está na página.'}`,
    `Ler e aprovar: ${link}`,
    `${NOTA_PREVIA} ${RODAPE}`,
  ].join('\n\n');
  return { subject, html, text };
}
