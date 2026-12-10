// Fluxo das requisições da aprovação por e-mail.
// GET /aprovar/:pr  -> tratarPagina (nunca altera nada)
// POST /aprovar/:pr -> tratarAcao (publicar ou descartar)
// POST /aprovar/aviso -> tratarWebhook (GitHub avisa que abriu um PR de artigo; envia o e-mail)

import { HOST, ehPrDeArtigo, arquivosForaDasPastas, urlArtigo, urlPreviaArtigo, secaoHtml, estadoDoPr } from './regras.js';
import { assinarPr, conferirToken, webhookValido } from './token.js';
import { criarGithub, ErroGithub } from './github.js';
import { paginaArtigo, paginaConfirmarDescarte, paginaMensagem, emailAviso } from './paginas.js';

const OBRIGATORIAS = ['GITHUB_TOKEN', 'APROVACAO_SECRET', 'GITHUB_WEBHOOK_SECRET', 'RESEND_API_KEY', 'EMAIL_APROVACAO'];
const REMETENTE_PADRAO = 'Blog ColaboRHa <onboarding@resend.dev>';

const CABECALHOS = {
  'Content-Type': 'text/html; charset=utf-8',
  'X-Robots-Tag': 'noindex, nofollow',
  'Cache-Control': 'no-store',
  'Referrer-Policy': 'no-referrer',
  'X-Frame-Options': 'DENY',
};

const esperarPadrao = (ms) => new Promise((resolver) => setTimeout(resolver, ms));

const html = (corpo, status = 200) => new Response(corpo, { status, headers: CABECALHOS });
const mensagem = (status, titulo, texto, link) => html(paginaMensagem({ titulo, texto, link }), status);

const indisponivel = () => mensagem(404, 'Página indisponível', 'Página indisponível neste endereço.');
const linkInvalido = (status = 403) => mensagem(status, 'Link inválido', 'Link inválido. Use o botão do e-mail mais recente.');
const tecnico = () =>
  mensagem(200, 'Precisa de revisão técnica', 'Este artigo traz mudanças técnicas. Peça ao Claude para revisar antes de publicar.');
const semGithub = () =>
  mensagem(502, 'Não deu certo', 'Não foi possível falar com o GitHub agora. Tente de novo mais tarde ou avise o Claude.');

const ambienteOk = (request, env) => new URL(request.url).hostname === HOST && OBRIGATORIAS.every((k) => env?.[k]);
const tituloDoPr = (pr) => String(pr.title ?? '').replace(/^Artigo:\s*/i, '');

/** Resposta para os estados em que não há o que publicar; null quando o artigo está pronto. */
function respostaDoEstado(pr, estado) {
  switch (estado) {
    case 'publicado':
      return mensagem(200, 'Já publicado', 'Este artigo já foi publicado.', { href: urlArtigo(pr.head.ref), rotulo: 'Ver o artigo no blog' });
    case 'descartado':
      return mensagem(200, 'Descartado', 'Este artigo foi descartado.');
    case 'conflito':
      return mensagem(
        200,
        'Precisa de ajuste',
        'Este artigo precisa de um ajuste técnico antes de publicar. A rotina corrige na próxima execução (terça ou quinta, 7h), ou peça ao Claude.',
      );
    case 'calculando':
      return mensagem(200, 'Quase lá', 'O sistema ainda está preparando este artigo. Recarregue a página em alguns segundos.');
    default:
      return null;
  }
}

async function lerPrEstavel(gh, n, esperar) {
  let pr = await gh.lerPr(n);
  for (let i = 0; i < 3 && estadoDoPr(pr) === 'calculando'; i++) {
    await esperar(1500);
    pr = await gh.lerPr(n);
  }
  return pr;
}

/** Confere domínio, configuração, número e token, e lê o PR. Devolve { resposta } ou { gh, n, pr }. */
async function prepararPr({ request, env, params, fetch, esperar, token }) {
  if (!ambienteOk(request, env)) return { resposta: indisponivel() };
  if (!/^[1-9]\d{0,9}$/.test(String(params?.pr ?? ''))) return { resposta: linkInvalido() };
  const n = Number(params.pr);
  if (!(await conferirToken(env.APROVACAO_SECRET, n, token))) return { resposta: linkInvalido() };
  const gh = criarGithub({ token: env.GITHUB_TOKEN, fetch });
  const pr = await lerPrEstavel(gh, n, esperar);
  if (!ehPrDeArtigo(pr)) return { resposta: mensagem(403, 'Link inválido', 'Este link não é de um artigo do blog.') };
  return { gh, n, pr };
}

async function temMudancaTecnica(gh, n) {
  return arquivosForaDasPastas(await gh.listarArquivos(n)).length > 0;
}

async function comErroGithub(fn) {
  try {
    return await fn();
  } catch (e) {
    if (e instanceof ErroGithub) return semGithub();
    throw e;
  }
}

export async function tratarPagina({ request, env, params, fetch, esperar = esperarPadrao }) {
  const url = new URL(request.url);
  const token = url.searchParams.get('t');
  return comErroGithub(async () => {
    const r = await prepararPr({ request, env, params, fetch, esperar, token });
    if (r.resposta) return r.resposta;
    const { gh, n, pr } = r;
    const estado = estadoDoPr(pr);

    if (url.searchParams.get('descartar') === '1' && estado !== 'publicado' && estado !== 'descartado') {
      return html(paginaConfirmarDescarte({ numero: n, titulo: tituloDoPr(pr), token }));
    }
    const resposta = respostaDoEstado(pr, estado);
    if (resposta) return resposta;
    if (await temMudancaTecnica(gh, n)) return tecnico();

    return html(
      paginaArtigo({
        numero: n,
        titulo: tituloDoPr(pr),
        resumoHtml: secaoHtml(pr.body_html, 'Resumo'),
        revisarHtml: secaoHtml(pr.body_html, 'Pontos de atenção') ?? secaoHtml(pr.body_html, 'Para revisar'),
        urlPrevia: urlPreviaArtigo(pr.head.ref),
        token,
        sha: pr.head.sha,
      }),
    );
  });
}

/**
 * O GitHub recusou o merge (405 ou 409). Relê o PR por alguns segundos para separar os casos:
 * um clique duplo que já publicou, o artigo que mudou, um conflito, ou uma recusa do próprio
 * GitHub (proteção de branch, rascunho, configuração), que precisa ser dita com clareza.
 */
async function depoisDaRecusa({ gh, n, sha, esperar, mudou }) {
  let atual;
  for (let tentativa = 0; tentativa < 3; tentativa++) {
    if (tentativa > 0) await esperar(1500);
    atual = await gh.lerPr(n);
    if (atual.merged || atual.state === 'closed') break;
  }
  const estado = estadoDoPr(atual);
  if (estado === 'publicado' || estado === 'descartado') return respostaDoEstado(atual, estado);
  if (atual.head?.sha !== sha) return mudou();
  if (estado === 'conflito') return respostaDoEstado(atual, estado);
  return mensagem(
    502,
    'Não foi possível publicar',
    'O GitHub não deixou publicar este artigo agora. Tente de novo em alguns minutos ou avise o Claude.',
  );
}

export async function tratarAcao({ request, env, params, fetch, esperar = esperarPadrao }) {
  let form;
  try {
    form = await request.formData();
  } catch {
    return linkInvalido(400);
  }
  const token = form.get('t');
  const acao = form.get('acao');
  return comErroGithub(async () => {
    const r = await prepararPr({ request, env, params, fetch, esperar, token });
    if (r.resposta) return r.resposta;
    const { gh, n, pr } = r;
    const estado = estadoDoPr(pr);

    if (acao === 'descartar') {
      if (estado === 'publicado' || estado === 'descartado') return respostaDoEstado(pr, estado);
      await gh.fechar(n);
      return mensagem(200, 'Artigo descartado', 'Artigo descartado. O assunto não volta para a rotina. Se mudar de ideia, peça ao Claude.');
    }
    if (acao !== 'publicar') return linkInvalido(400);

    const resposta = respostaDoEstado(pr, estado);
    if (resposta) return resposta;
    if (await temMudancaTecnica(gh, n)) return tecnico();

    const mudou = () =>
      mensagem(409, 'O artigo mudou', 'O artigo mudou desde que você abriu a página. Abra de novo para ver a versão atual.', {
        href: `/aprovar/${n}?t=${encodeURIComponent(token)}`,
        rotulo: 'Abrir de novo',
      });
    if (form.get('sha') !== pr.head.sha) return mudou();

    try {
      await gh.mesclar(n, pr.head.sha);
    } catch (e) {
      if (!(e instanceof ErroGithub) || (e.status !== 405 && e.status !== 409)) throw e;
      return depoisDaRecusa({ gh, n, sha: pr.head.sha, esperar, mudou });
    }
    return mensagem(200, 'Pronto!', 'Pronto! Em cerca de 2 minutos o artigo estará no ar.', {
      href: urlArtigo(pr.head.ref),
      rotulo: 'Ver o artigo no blog',
    });
  });
}

const texto = (corpo, status = 200) => new Response(corpo, { status, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });

export async function tratarWebhook({ request, env, fetch }) {
  if (!ambienteOk(request, env)) return texto('indisponível', 404);
  const corpo = await request.text();
  if (!(await webhookValido(env.GITHUB_WEBHOOK_SECRET, corpo, request.headers.get('x-hub-signature-256')))) {
    return texto('assinatura inválida', 401);
  }
  const evento = request.headers.get('x-github-event');
  if (evento === 'ping') return texto('ok');
  if (evento !== 'pull_request') return new Response(null, { status: 204 });

  let payload;
  try {
    payload = JSON.parse(corpo);
  } catch {
    return texto('corpo inválido', 400);
  }
  if (!['opened', 'reopened'].includes(payload.action) || !ehPrDeArtigo(payload.pull_request)) {
    return new Response(null, { status: 204 });
  }

  const n = payload.pull_request.number;
  let pr;
  try {
    pr = await criarGithub({ token: env.GITHUB_TOKEN, fetch }).lerPr(n);
  } catch (e) {
    if (e instanceof ErroGithub) return texto(`GitHub ${e.status}`, 502);
    throw e;
  }
  const token = await assinarPr(env.APROVACAO_SECRET, n);
  const email = emailAviso({
    titulo: tituloDoPr(pr),
    resumoHtml: secaoHtml(pr.body_html, 'Resumo'),
    atencaoHtml: secaoHtml(pr.body_html, 'Pontos de atenção'),
    link: `https://${HOST}/aprovar/${n}?t=${token}`,
  });
  const resposta = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: env.EMAIL_REMETENTE || REMETENTE_PADRAO,
      to: env.EMAIL_APROVACAO.split(',').map((s) => s.trim()).filter(Boolean),
      subject: email.subject,
      html: email.html,
      text: email.text,
    }),
  });
  if (!resposta.ok) return texto(`Resend ${resposta.status}`, 502);
  return texto('e-mail enviado');
}
