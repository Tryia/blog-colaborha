import { test } from 'node:test';
import assert from 'node:assert/strict';
import { tratarPagina, tratarAcao, tratarWebhook } from './handlers.js';
import { assinarPr, assinarWebhook } from './token.js';
import { criarFetchFalso } from './fetch-falso.js';

const SEGREDO = 'seg';
const WH = 'wh';
const ENV = {
  GITHUB_TOKEN: 'gh',
  APROVACAO_SECRET: SEGREDO,
  GITHUB_WEBHOOK_SECRET: WH,
  RESEND_API_KEY: 're',
  EMAIL_APROVACAO: 'a@x.com, b@x.com',
};
const HOST = 'blog.colaborha.com.br';

function prFalso(extra = {}) {
  return {
    number: 4,
    title: 'Artigo: Fim da escala 6x1',
    state: 'open',
    merged: false,
    mergeable: true,
    head: { ref: 'artigo/fim-da-escala-6x1-beneficios', sha: 'abc', repo: { full_name: 'Tryia/blog-colaborha' } },
    base: { ref: 'main', repo: { full_name: 'Tryia/blog-colaborha' } },
    body_html:
      '<h2 dir="auto">Resumo</h2>\n<p dir="auto">Resumo do artigo</p>\n<h2 dir="auto">Para revisar</h2>\n<ul dir="auto"><li>Prazo</li></ul>',
    ...extra,
  };
}

/** GitHub e Resend falsos. `prs` é a sequência devolvida pelas leituras do PR (a última se repete). */
function cenario({ prs = [prFalso()], arquivos = ['src/content/blog/a.md'], merge = { json: { merged: true } }, resend = { json: { id: 'e1' } }, ghStatus } = {}) {
  let leituras = 0;
  return criarFetchFalso(({ url, method }) => {
    if (url.startsWith('https://api.resend.com/')) return resend;
    if (ghStatus) return { status: ghStatus, json: { message: 'Bad credentials' } };
    if (/\/pulls\/\d+\/files/.test(url)) return { json: arquivos.map((filename) => ({ filename })) };
    if (/\/pulls\/\d+\/merge$/.test(url)) return merge;
    if (/\/pulls\/\d+$/.test(url) && method === 'PATCH') return { json: { state: 'closed' } };
    if (/\/pulls\/\d+$/.test(url)) return { json: prs[Math.min(leituras++, prs.length - 1)] };
  });
}

function relogio() {
  const esperas = [];
  return { esperas, esperar: async (ms) => void esperas.push(ms) };
}

const mutacoes = (fetch) => fetch.chamadas.filter((c) => c.method === 'PUT' || c.method === 'PATCH');

async function abrir(caminho, fetch, { host = HOST, env = ENV, esperar = relogio().esperar } = {}) {
  const request = new Request(`https://${host}${caminho}`);
  const pr = caminho.match(/^\/aprovar\/([^/?]+)/)[1];
  return tratarPagina({ request, env, params: { pr }, fetch, esperar });
}

async function enviar(n, campos, fetch, { esperar = relogio().esperar } = {}) {
  const request = new Request(`https://${HOST}/aprovar/${n}`, { method: 'POST', body: new URLSearchParams(campos) });
  return tratarAcao({ request, env: ENV, params: { pr: String(n) }, fetch, esperar });
}

const tk4 = () => assinarPr(SEGREDO, 4);

test('fora do domínio oficial ou sem configuração: indisponível e sem chamar o GitHub', async () => {
  const fetch = cenario();
  const r1 = await abrir(`/aprovar/4?t=${await tk4()}`, fetch, { host: 'artigo-x.blog-colaborha.pages.dev' });
  assert.equal(r1.status, 404);
  assert.match(await r1.text(), /Página indisponível neste endereço\./);
  const r2 = await abrir(`/aprovar/4?t=${await tk4()}`, fetch, { env: { ...ENV, GITHUB_TOKEN: '' } });
  assert.equal(r2.status, 404);
  assert.equal(fetch.chamadas.length, 0);
});

test('link de outro artigo ou número inválido: recusado', async () => {
  const fetch = cenario();
  const r = await abrir(`/aprovar/4?t=${await assinarPr(SEGREDO, 5)}`, fetch);
  assert.equal(r.status, 403);
  assert.match(await r.text(), /Link inválido\. Use o botão do e-mail mais recente\./);
  assert.equal((await abrir('/aprovar/abc?t=x', fetch)).status, 403);
  assert.equal(fetch.chamadas.length, 0);
});

test('Review 1: abrir o link (GET) nunca publica nem descarta, em nenhum estado', async () => {
  const estados = [
    prFalso(),
    prFalso({ mergeable: false }),
    prFalso({ mergeable: null }),
    prFalso({ state: 'closed', merged: true }),
    prFalso({ state: 'closed' }),
  ];
  for (const pr of estados) {
    for (const extra of ['', '&descartar=1']) {
      const fetch = cenario({ prs: [pr] });
      await abrir(`/aprovar/4?t=${await tk4()}${extra}`, fetch);
      assert.equal(mutacoes(fetch).length, 0);
    }
  }
});

test('página pronta: formulário, prévia, pontos e cabeçalhos', async () => {
  const fetch = cenario();
  const r = await abrir(`/aprovar/4?t=${await tk4()}`, fetch);
  assert.equal(r.status, 200);
  const html = await r.text();
  assert.match(html, /<h1>Fim da escala 6x1<\/h1>/);
  assert.match(html, /name="sha" value="abc"/);
  assert.match(html, /Resumo do artigo/);
  assert.match(html, /<li>Prazo<\/li>/);
  assert.match(html, /href="https:\/\/artigo-fim-da-escala-6x1-ben\.blog-colaborha\.pages\.dev\/blog\/fim-da-escala-6x1-beneficios\/"/);
  assert.match(r.headers.get('content-type'), /text\/html/);
  assert.equal(r.headers.get('x-robots-tag'), 'noindex, nofollow');
  assert.equal(r.headers.get('cache-control'), 'no-store');
  assert.equal(r.headers.get('referrer-policy'), 'no-referrer');
  assert.equal(r.headers.get('x-frame-options'), 'DENY');
});

test('PR com mudança técnica: sem botão e Publicar recusado', async () => {
  const arquivos = ['src/content/blog/a.md', 'functions/x.js'];
  const r = await abrir(`/aprovar/4?t=${await tk4()}`, cenario({ arquivos }));
  const html = await r.text();
  assert.match(html, /Este artigo traz mudanças técnicas\. Peça ao Claude para revisar antes de publicar\./);
  assert.doesNotMatch(html, /value="publicar"/);
  const fetch = cenario({ arquivos });
  const p = await enviar(4, { t: await tk4(), acao: 'publicar', sha: 'abc' }, fetch);
  assert.match(await p.text(), /mudanças técnicas/);
  assert.equal(mutacoes(fetch).length, 0);
});

test('PR que não é de artigo: recusado', async () => {
  const pr = prFalso({ head: { ref: 'capa-pixabay', sha: 'abc', repo: { full_name: 'Tryia/blog-colaborha' } } });
  const r = await abrir(`/aprovar/4?t=${await tk4()}`, cenario({ prs: [pr] }));
  assert.equal(r.status, 403);
  assert.match(await r.text(), /Este link não é de um artigo do blog\./);
});

test('Review 2: artigo mudou depois de aberto (sha diferente): não publica', async () => {
  const fetch = cenario();
  const r = await enviar(4, { t: await tk4(), acao: 'publicar', sha: 'velho' }, fetch);
  assert.equal(r.status, 409);
  assert.match(await r.text(), /O artigo mudou desde que você abriu a página\./);
  assert.equal(mutacoes(fetch).length, 0);
});

test('Publicar: merge com o sha mostrado e link do artigo', async () => {
  const fetch = cenario();
  const r = await enviar(4, { t: await tk4(), acao: 'publicar', sha: 'abc' }, fetch);
  assert.equal(r.status, 200);
  const html = await r.text();
  assert.match(html, /Em cerca de 2 minutos o artigo estará no ar\./);
  assert.match(html, /https:\/\/blog\.colaborha\.com\.br\/blog\/fim-da-escala-6x1-beneficios\//);
  const [put] = mutacoes(fetch);
  assert.equal(put.method, 'PUT');
  assert.deepEqual(JSON.parse(put.body), { merge_method: 'merge', sha: 'abc' });
});

test('Review 3: Publicar de novo num artigo já publicado: mensagem amigável, sem merge', async () => {
  const fetch = cenario({ prs: [prFalso({ state: 'closed', merged: true })] });
  const r = await enviar(4, { t: await tk4(), acao: 'publicar', sha: 'abc' }, fetch);
  assert.equal(r.status, 200);
  assert.match(await r.text(), /Este artigo já foi publicado\./);
  assert.equal(mutacoes(fetch).length, 0);
});

test('Review 4: GitHub ainda calculando: tenta 3 vezes e pede para recarregar', async () => {
  const { esperas, esperar } = relogio();
  const r = await abrir(`/aprovar/4?t=${await tk4()}`, cenario({ prs: [prFalso({ mergeable: null })] }), { esperar });
  assert.match(await r.text(), /O sistema ainda está preparando este artigo\. Recarregue a página em alguns segundos\./);
  assert.deepEqual(esperas, [1500, 1500, 1500]);

  const r2 = relogio();
  const ok = await abrir(`/aprovar/4?t=${await tk4()}`, cenario({ prs: [prFalso({ mergeable: null }), prFalso()] }), { esperar: r2.esperar });
  assert.match(await ok.text(), /value="publicar"/);
  assert.equal(r2.esperas.length, 1);
});

test('conflito: explica que a rotina corrige', async () => {
  const r = await abrir(`/aprovar/4?t=${await tk4()}`, cenario({ prs: [prFalso({ mergeable: false })] }));
  assert.match(await r.text(), /Este artigo precisa de um ajuste técnico antes de publicar\. A rotina corrige na próxima execução \(terça ou quinta, 7h\), ou peça ao Claude\./);
});

test('merge recusado pelo GitHub (405): relê e mostra o estado', async () => {
  const fetch = cenario({ prs: [prFalso(), prFalso({ mergeable: false })], merge: { status: 405, json: { message: 'not mergeable' } } });
  const r = await enviar(4, { t: await tk4(), acao: 'publicar', sha: 'abc' }, fetch);
  assert.match(await r.text(), /precisa de um ajuste técnico/);
});

test('PR com arquivo técnico renomeado para a pasta de artigos: Publicar recusado', async () => {
  const fetch = criarFetchFalso(({ url, method }) => {
    if (/\/files/.test(url)) return { json: [{ filename: 'src/content/blog/x.md', status: 'renamed', previous_filename: 'functions/aprovar/[pr].js' }] };
    if (/\/pulls\/\d+$/.test(url) && method === 'GET') return { json: prFalso() };
    return { json: {} };
  });
  const r = await enviar(4, { t: await tk4(), acao: 'publicar', sha: 'abc' }, fetch);
  assert.match(await r.text(), /mudanças técnicas/);
  assert.equal(mutacoes(fetch).length, 0);
});

test('GitHub recusa o merge (405) e o artigo continua pronto: diz que não deixou, sem pedir para recarregar', async () => {
  const fetch = cenario({ merge: { status: 405, json: { message: 'At least 1 approving review is required' } } });
  const r = await enviar(4, { t: await tk4(), acao: 'publicar', sha: 'abc' }, fetch);
  assert.equal(r.status, 502);
  const html = await r.text();
  assert.match(html, /O GitHub não deixou publicar este artigo agora\./);
  assert.doesNotMatch(html, /Recarregue/);
});

test('Review 3: clique duplo (405 ou 409 porque o primeiro já publicou): já publicado', async () => {
  for (const status of [405, 409]) {
    const fetch = cenario({ prs: [prFalso(), prFalso({ state: 'closed', merged: true })], merge: { status, json: { message: 'x' } } });
    const r = await enviar(4, { t: await tk4(), acao: 'publicar', sha: 'abc' }, fetch);
    assert.equal(r.status, 200);
    assert.match(await r.text(), /Este artigo já foi publicado\./);
  }
});

test('Review 2: GitHub recusa (409) porque o artigo mudou no meio: o artigo mudou', async () => {
  const novo = prFalso({ head: { ref: 'artigo/fim-da-escala-6x1-beneficios', sha: 'novo', repo: { full_name: 'Tryia/blog-colaborha' } } });
  const fetch = cenario({ prs: [prFalso(), novo], merge: { status: 409, json: { message: 'Head branch was modified' } } });
  const r = await enviar(4, { t: await tk4(), acao: 'publicar', sha: 'abc' }, fetch);
  assert.equal(r.status, 409);
  assert.match(await r.text(), /O artigo mudou desde que você abriu a página\./);
});

test('Review 5: token do GitHub vencido: 502 com frase amigável', async () => {
  const r = await abrir(`/aprovar/4?t=${await tk4()}`, cenario({ ghStatus: 401 }));
  assert.equal(r.status, 502);
  const html = await r.text();
  assert.match(html, /Não foi possível falar com o GitHub agora\. Tente de novo mais tarde ou avise o Claude\./);
  assert.doesNotMatch(html, /ErroGithub|Bad credentials|at /);
});

test('Descartar fecha o PR, inclusive com conflito', async () => {
  for (const pr of [prFalso(), prFalso({ mergeable: false })]) {
    const fetch = cenario({ prs: [pr] });
    const r = await enviar(4, { t: await tk4(), acao: 'descartar' }, fetch);
    assert.equal(r.status, 200);
    assert.match(await r.text(), /Artigo descartado\. O assunto não volta para a rotina\. Se mudar de ideia, peça ao Claude\./);
    const [patch] = mutacoes(fetch);
    assert.equal(patch.method, 'PATCH');
    assert.deepEqual(JSON.parse(patch.body), { state: 'closed' });
  }
});

test('ação desconhecida: 400 sem mexer em nada', async () => {
  const fetch = cenario();
  const r = await enviar(4, { t: await tk4(), acao: 'apagar' }, fetch);
  assert.equal(r.status, 400);
  assert.equal(mutacoes(fetch).length, 0);
});

async function webhook(evento, payload, { fetch, assinatura, host = HOST } = {}) {
  const corpo = JSON.stringify(payload);
  const request = new Request(`https://${host}/aprovar/aviso`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-github-event': evento,
      'x-hub-signature-256': assinatura ?? (await assinarWebhook(WH, corpo)),
    },
    body: corpo,
  });
  return tratarWebhook({ request, env: ENV, fetch });
}

const resendChamadas = (fetch) => fetch.chamadas.filter((c) => c.url.startsWith('https://api.resend.com/'));

test('webhook com assinatura errada: 401 e nenhum e-mail', async () => {
  const fetch = cenario();
  const r = await webhook('pull_request', { action: 'opened', pull_request: prFalso() }, { fetch, assinatura: 'sha256=00' });
  assert.equal(r.status, 401);
  assert.equal(resendChamadas(fetch).length, 0);
});

test('webhook de PR de artigo aberto: envia um e-mail com o link assinado', async () => {
  const fetch = cenario();
  const r = await webhook('pull_request', { action: 'opened', number: 4, pull_request: prFalso() }, { fetch });
  assert.equal(r.status, 200);
  const enviados = resendChamadas(fetch);
  assert.equal(enviados.length, 1);
  const [e] = enviados;
  assert.equal(e.url, 'https://api.resend.com/emails');
  assert.equal(e.headers.authorization, 'Bearer re');
  const corpo = JSON.parse(e.body);
  assert.deepEqual(corpo.to, ['a@x.com', 'b@x.com']);
  assert.equal(corpo.from, 'Blog ColaboRHa <onboarding@resend.dev>');
  assert.equal(corpo.subject, 'Artigo novo para aprovar: Fim da escala 6x1');
  assert.ok(corpo.html.includes(`https://blog.colaborha.com.br/aprovar/4?t=${await tk4()}`));
  assert.match(corpo.text, /Resumo do artigo/);
});

test('webhook: outros eventos e ações não enviam e-mail', async () => {
  const fetch = cenario();
  assert.equal((await webhook('ping', { zen: 'x' }, { fetch })).status, 200);
  assert.equal((await webhook('pull_request', { action: 'synchronize', pull_request: prFalso() }, { fetch })).status, 204);
  const outro = prFalso({ head: { ref: 'capa-pixabay', sha: 'x', repo: { full_name: 'Tryia/blog-colaborha' } } });
  assert.equal((await webhook('pull_request', { action: 'opened', pull_request: outro }, { fetch })).status, 204);
  assert.equal((await webhook('push', {}, { fetch })).status, 204);
  assert.equal(resendChamadas(fetch).length, 0);
  assert.equal((await webhook('pull_request', { action: 'opened', pull_request: prFalso() }, { fetch, host: 'blog-colaborha.pages.dev' })).status, 404);
});

test('webhook: falha no Resend vira 502 para o GitHub permitir reenvio', async () => {
  const fetch = cenario({ resend: { status: 500, json: { message: 'erro' } } });
  const r = await webhook('pull_request', { action: 'reopened', number: 4, pull_request: prFalso() }, { fetch });
  assert.equal(r.status, 502);
});
