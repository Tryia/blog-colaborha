// Fluxo das requisições da aprovação por e-mail.
// GET /aprovar/:pr  -> tratarPagina (nunca altera nada)
// POST /aprovar/:pr -> tratarAcao (publicar, pedir ajuste ou descartar)
// POST /aprovar/aviso -> tratarWebhook (GitHub avisa que abriu um PR de artigo, ou que a tarefa de
//                        ajuste subiu um commit "Ajuste:"; envia o e-mail de aprovação ou de versão revisada)

import {
  HOST,
  ehPrDeArtigo,
  arquivosForaDasPastas,
  urlArtigo,
  urlPreviaArtigo,
  secaoHtml,
  estadoDoPr,
  caminhoAjuste,
  textoDoPedido,
  lerPedido,
} from './regras.js';
import { assinarPr, conferirToken, webhookValido } from './token.js';
import { criarGithub, ErroGithub } from './github.js';
import { paginaArtigo, paginaConfirmarDescarte, paginaMensagem, paginaPedirAjuste, emailAviso, emailRevisado } from './paginas.js';

const OBRIGATORIAS = ['GITHUB_TOKEN', 'APROVACAO_SECRET', 'GITHUB_WEBHOOK_SECRET', 'RESEND_API_KEY', 'EMAIL_APROVACAO'];
const REMETENTE_PADRAO = 'Blog ColaboRHa <onboarding@resend.dev>';
const PEDIDO = { min: 10, max: 2000 };

const CABECALHOS = {
  'Content-Type': 'text/html; charset=utf-8',
  'X-Robots-Tag': 'noindex, nofollow',
  'Cache-Control': 'no-store',
  'Referrer-Policy': 'no-referrer',
  'X-Frame-Options': 'DENY',
};

const esperarPadrao = (ms) => new Promise((resolver) => setTimeout(resolver, ms));

const html = (corpo, status = 200) => new Response(corpo, { status, headers: CABECALHOS });
const mensagem = (status, titulo, texto, link, detalhe) => html(paginaMensagem({ titulo, texto, link, detalhe }), status);

const indisponivel = () => mensagem(404, 'Página indisponível', 'Página indisponível neste endereço.');
const linkInvalido = (status = 403) => mensagem(status, 'Link inválido', 'Link inválido. Use o botão do e-mail mais recente.');
const tecnico = () =>
  mensagem(200, 'Precisa de revisão técnica', 'Este artigo traz mudanças técnicas. Peça ao Claude para revisar antes de publicar.');
// Falha do GitHub nas páginas: status 200, porque o Cloudflare troca a página de uma resposta 502
// pela tela "Bad gateway" dele, e quem aprova não veria a mensagem nem o código. O código diz o
// status e o que se tentava fazer; o texto cru do GitHub fica só no registro do Cloudflare.
const codigoGithub = (e) => `Código para o Claude: GitHub ${e.status} ao ${e.operacao ?? 'falar com o GitHub'}.`;
const semGithub = (e) =>
  mensagem(200, 'Não deu certo', 'Não foi possível falar com o GitHub agora. Tente de novo mais tarde ou avise o Claude.', undefined, codigoGithub(e));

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

/** Pedido de ajuste ainda não aplicado ({ data, texto }) ou null. Lido no ramo, que é o estado mais recente. */
async function pedidoPendente(gh, pr) {
  const conteudo = await gh.lerArquivo(caminhoAjuste(pr.head.ref), pr.head.ref);
  return conteudo === null ? null : lerPedido(conteudo);
}

async function temMudancaTecnica(gh, n) {
  return arquivosForaDasPastas(await gh.listarArquivos(n)).length > 0;
}

async function comErroGithub(fn) {
  try {
    return await fn();
  } catch (e) {
    if (e instanceof ErroGithub) {
      console.error(`aprovação: ${e.message} (ao ${e.operacao ?? '?'})`);
      return semGithub(e);
    }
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

    const pedido = await pedidoPendente(gh, pr);
    if (url.searchParams.get('ajuste') === '1' && !pedido) {
      return html(paginaPedirAjuste({ numero: n, titulo: tituloDoPr(pr), token, sha: pr.head.sha }));
    }
    return html(
      paginaArtigo({
        numero: n,
        titulo: tituloDoPr(pr),
        resumoHtml: secaoHtml(pr.body_html, 'Resumo'),
        revisarHtml: secaoHtml(pr.body_html, 'Pontos de atenção') ?? secaoHtml(pr.body_html, 'Para revisar'),
        urlPrevia: urlPreviaArtigo(pr.head.ref),
        token,
        sha: pr.head.sha,
        pedido,
      }),
    );
  });
}

/**
 * O GitHub recusou o merge (405 ou 409). Relê o PR por alguns segundos para separar os casos:
 * um clique duplo que já publicou, o artigo que mudou, um conflito, ou uma recusa do próprio
 * GitHub (proteção de branch, rascunho, configuração), que precisa ser dita com clareza.
 */
async function depoisDaRecusa({ gh, n, sha, esperar, mudou, erro }) {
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
  console.error(`aprovação: ${erro.message} (ao publicar)`);
  return mensagem(
    200,
    'Não foi possível publicar',
    'O GitHub não deixou publicar este artigo agora. Tente de novo em alguns minutos ou avise o Claude.',
    undefined,
    codigoGithub(erro),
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
    if (acao !== 'publicar' && acao !== 'ajuste') return linkInvalido(400);

    const resposta = respostaDoEstado(pr, estado);
    if (resposta) return resposta;
    if (await temMudancaTecnica(gh, n)) return tecnico();

    const abrirDeNovo = { href: `/aprovar/${n}?t=${encodeURIComponent(token)}`, rotulo: 'Abrir de novo' };
    const mudou = () =>
      mensagem(409, 'O artigo mudou', 'O artigo mudou desde que você abriu a página. Abra de novo para ver a versão atual.', abrirDeNovo);
    const shaMudou = form.get('sha') !== pr.head.sha;

    // No pedido, o pedido pendente é conferido antes do sha: o próprio pedido de outra aba muda o
    // sha, e a mensagem certa nesse caso é "Ajuste já pedido", não "O artigo mudou".
    if (acao === 'ajuste') return enviarPedido({ gh, pr, texto: form.get('pedido'), abrirDeNovo, mudou: shaMudou ? mudou : null });
    if (shaMudou) return mudou();

    if (await pedidoPendente(gh, pr)) {
      return mensagem(
        409,
        'Ajuste em andamento',
        'Há um pedido de ajuste em andamento para este artigo. A versão nova chega por e-mail em alguns minutos, e aí você pode publicar.',
        abrirDeNovo,
      );
    }

    try {
      await gh.mesclar(n, pr.head.sha);
    } catch (e) {
      if (!(e instanceof ErroGithub) || (e.status !== 405 && e.status !== 409)) throw e;
      return depoisDaRecusa({ gh, n, sha: pr.head.sha, esperar, mudou, erro: e });
    }
    return mensagem(200, 'Pronto!', 'Pronto! Em cerca de 2 minutos o artigo estará no ar.', {
      href: urlArtigo(pr.head.ref),
      rotulo: 'Ver o artigo no blog',
    });
  });
}

/** Grava o pedido de ajuste no ramo do artigo. A tarefa de ajuste do Claude é disparada por esse push. */
async function enviarPedido({ gh, pr, texto, abrirDeNovo, mudou }) {
  const pedido = String(texto ?? '').replace(/\r\n?/g, '\n').trim();
  if (pedido.length < PEDIDO.min || pedido.length > PEDIDO.max) {
    return mensagem(400, 'Pedido fora do tamanho', 'O pedido precisa ter de 10 a 2.000 caracteres.', {
      href: `${abrirDeNovo.href}&ajuste=1`,
      rotulo: 'Escrever de novo',
    });
  }
  const jaPedido = () =>
    mensagem(409, 'Ajuste já pedido', 'Já existe um pedido de ajuste para este artigo. A versão nova chega por e-mail em alguns minutos.', abrirDeNovo);
  if (await pedidoPendente(gh, pr)) return jaPedido();
  if (mudou) return mudou();

  try {
    await gh.gravarArquivo({
      caminho: caminhoAjuste(pr.head.ref),
      branch: pr.head.ref,
      conteudo: textoDoPedido({ data: new Date().toISOString(), texto: pedido }),
      mensagem: `Pedido de ajuste: ${pr.head.ref.replace(/^artigo\//, '')}`,
    });
  } catch (e) {
    // 422: o arquivo passou a existir entre a leitura e a gravação (dois envios ao mesmo tempo).
    if (e instanceof ErroGithub && e.status === 422) return jaPedido();
    throw e;
  }
  return mensagem(200, 'Pedido enviado', 'Pedido enviado. A versão nova chega por e-mail em alguns minutos.');
}

/**
 * "O que mudou" de um commit "Ajuste: <resumo>": o corpo, sem a linha de título "O que mudou" e
 * sem as linhas de assinatura do fim (Co-Authored-By, Claude-Session), que a nuvem do Claude
 * acrescenta e que não interessam a quem aprova. Sem corpo, fica o resumo da primeira linha.
 */
function mudancasDoCommit(message) {
  const [primeira, ...resto] = message.replace(/\r\n/g, '\n').split('\n');
  const blocos = resto.join('\n').trim().split(/\n\s*\n/);
  const ehAssinatura = (bloco) => bloco.split('\n').every((l) => /^[A-Za-z][\w-]*:\s+\S/.test(l.trim()));
  while (blocos.length && ehAssinatura(blocos.at(-1))) blocos.pop();
  const corpo = blocos
    .join('\n\n')
    .replace(/^\s*O que mudou:?\s*$/im, '')
    .trim();
  return corpo || primeira.replace(/^Ajuste:\s*/, '').trim();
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
  if (!['opened', 'reopened', 'synchronize'].includes(payload.action) || !ehPrDeArtigo(payload.pull_request)) {
    return new Response(null, { status: 204 });
  }

  const n = payload.pull_request.number;
  const gh = criarGithub({ token: env.GITHUB_TOKEN, fetch });
  let pr;
  let ajuste = null;
  try {
    // Push no ramo do artigo: só o commit "Ajuste:" da tarefa de ajuste vira e-mail. O commit
    // "Pedido de ajuste:" da página e qualquer correção manual não avisam ninguém.
    if (payload.action === 'synchronize') {
      const { message } = await gh.lerCommit(payload.pull_request.head.sha);
      if (!/^Ajuste:/.test(message)) return new Response(null, { status: 204 });
      ajuste = message;
    }
    pr = await gh.lerPr(n);
  } catch (e) {
    if (e instanceof ErroGithub) return texto(`GitHub ${e.status}`, 502);
    throw e;
  }
  const token = await assinarPr(env.APROVACAO_SECRET, n);
  const link = `https://${HOST}/aprovar/${n}?t=${token}`;
  const email = ajuste
    ? emailRevisado({ titulo: tituloDoPr(pr), mudancasTexto: mudancasDoCommit(ajuste), link })
    : emailAviso({
        titulo: tituloDoPr(pr),
        resumoHtml: secaoHtml(pr.body_html, 'Resumo'),
        atencaoHtml: secaoHtml(pr.body_html, 'Pontos de atenção'),
        link,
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
