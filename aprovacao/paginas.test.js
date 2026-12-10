import { test } from 'node:test';
import assert from 'node:assert/strict';
import { paginaArtigo, paginaConfirmarDescarte, paginaMensagem, emailAviso } from './paginas.js';

const MAU = '<script>x</script>';

const artigo = (extra = {}) =>
  paginaArtigo({
    numero: 4,
    titulo: 'Fim da escala 6x1',
    resumoHtml: '<p>Resumo</p>',
    revisarHtml: '<ul><li>Conferir prazo</li></ul>',
    urlPrevia: 'https://artigo-x.blog-colaborha.pages.dev/',
    token: 'TOK_123',
    sha: 'abc',
    ...extra,
  });

test('títulos são escapados em todas as saídas', () => {
  for (const html of [
    artigo({ titulo: MAU }),
    paginaConfirmarDescarte({ numero: 4, titulo: MAU, token: 't' }),
    paginaMensagem({ titulo: MAU, texto: MAU }),
    emailAviso({ titulo: MAU, resumoHtml: '', atencaoHtml: null, link: 'https://x' }).html,
  ]) {
    assert.doesNotMatch(html, /<script>x<\/script>/);
    assert.match(html, /&lt;script&gt;x&lt;\/script&gt;/);
  }
});

test('paginaArtigo traz o formulário de publicar com token e sha', () => {
  const html = artigo();
  assert.match(html, /<form method="post" action="\/aprovar\/4" onsubmit="this\.querySelector\('button'\)\.disabled=true">/);
  assert.match(html, /name="t" value="TOK_123"/);
  assert.match(html, /name="sha" value="abc"/);
  assert.match(html, /name="acao" value="publicar"/);
  assert.match(html, /<meta name="robots" content="noindex, nofollow">/);
  assert.match(html, /href="https:\/\/artigo-x\.blog-colaborha\.pages\.dev\/" target="_blank" rel="noopener noreferrer"/);
  assert.match(html, /href="\/aprovar\/4\?t=TOK_123&amp;descartar=1"/);
  assert.match(html, /<li>Conferir prazo<\/li>/);
});

test('textos sem jargão de GitHub e sem travessão', () => {
  const saidas = [
    artigo(),
    paginaConfirmarDescarte({ numero: 4, titulo: 'T', token: 't' }),
    emailAviso({ titulo: 'T', resumoHtml: '<p>R</p>', atencaoHtml: null, link: 'https://x' }).html,
  ];
  for (const html of saidas) {
    const texto = html.replace(/<[^>]*>/g, ' ');
    assert.doesNotMatch(texto, /\bmerge\b|pull request|\bbranch\b/i);
    assert.doesNotMatch(html, /—/);
  }
});

test('paginaConfirmarDescarte explica e pede confirmação por POST', () => {
  const html = paginaConfirmarDescarte({ numero: 7, titulo: 'T', token: 'tk' });
  assert.match(html, /O assunto sai da lista da rotina\. Se mudar de ideia, peça ao Claude\./);
  assert.match(html, /<form method="post" action="\/aprovar\/7">/);
  assert.match(html, /name="acao" value="descartar"/);
  assert.match(html, /Sim, descartar/);
});

test('paginaMensagem mostra o link quando houver', () => {
  const html = paginaMensagem({ titulo: 'Pronto', texto: 'Feito.', link: { href: 'https://blog.colaborha.com.br/blog/x/', rotulo: 'Ver artigo' } });
  assert.match(html, /<a [^>]*href="https:\/\/blog\.colaborha\.com\.br\/blog\/x\/"[^>]*>Ver artigo<\/a>/);
});

test('emailAviso monta assunto, html e texto', () => {
  const sem = emailAviso({ titulo: 'Fatura do plano', resumoHtml: '<p>Resumo curto</p>', atencaoHtml: null, link: 'https://blog.colaborha.com.br/aprovar/6?t=abc' });
  assert.equal(sem.subject, 'Artigo novo para aprovar: Fatura do plano');
  assert.match(sem.html, /Os pontos para conferir estão na página\./);
  assert.match(sem.html, /href="https:\/\/blog\.colaborha\.com\.br\/aprovar\/6\?t=abc"[^>]*>Ler e aprovar<\/a>/);
  assert.match(sem.text, /https:\/\/blog\.colaborha\.com\.br\/aprovar\/6\?t=abc/);
  assert.match(sem.text, /Resumo curto/);
  assert.doesNotMatch(sem.text, /<p>/);
  const com = emailAviso({ titulo: 'T', resumoHtml: '', atencaoHtml: '<ul><li>Olhar a data</li></ul>', link: 'https://x' });
  assert.match(com.html, /<li>Olhar a data<\/li>/);
  assert.doesNotMatch(com.html, /Os pontos para conferir estão na página\./);
});
