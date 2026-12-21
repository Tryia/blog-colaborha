import { test } from 'node:test';
import assert from 'node:assert/strict';
import { conferirArtigo, lerArtigo, ehPadraoNovo, contarPalavras, DATA_PADRAO } from './checar-artigos.mjs';

const palavras = (n) => Array.from({ length: n }, () => 'palavra').join(' ');

const CAMPOS = {
  title: '"Coparticipação no plano de saúde para o RH"',
  description: `"Coparticipação no plano de saúde: ${'d'.repeat(100)}"`,
  category: '"Saúde"',
  pubDate: '2026-12-11',
  cover: '../../assets/blog/x.jpg',
  coverAlt: '"Mesa com papéis"',
  draft: 'false',
};

// Corpo no padrão: primeiro parágrafo com a palavra-chave, um ## com ela, 2 links internos,
// 3 perguntas frequentes com resposta. O total de palavras é ajustado pelo enchimento.
function corpoPadrao({ total = 1800, perguntas = 3, links = ['a', 'b'], chaveNoParagrafo = true, chaveNoSubtitulo = true } = {}) {
  const abertura = chaveNoParagrafo ? 'A coparticipação no plano de saúde muda o desconto.' : 'O desconto muda.';
  const subtitulo = chaveNoSubtitulo ? '## Como funciona a coparticipação no plano de saúde' : '## Como funciona';
  const linksMd = links.map((s) => `[veja](/blog/${s}/)`).join(' ');
  const faq = Array.from({ length: perguntas }, (_, i) => `### Pergunta ${i + 1}?\n\nResposta ${i + 1}.`).join('\n\n');
  const base = `${abertura}\n\n${subtitulo}\n\n${linksMd}\n\n## Perguntas frequentes\n\n${faq}\n`;
  const falta = total - contarPalavras(base);
  return `${abertura}\n\n${subtitulo}\n\n${palavras(Math.max(0, falta))} ${linksMd}\n\n## Perguntas frequentes\n\n${faq}\n`;
}

function montarFm(campos) {
  return Object.entries(campos)
    .filter(([, v]) => v !== undefined)
    .map(([k, v]) => `${k}: ${v}`)
    .join('\n');
}

function artigo({ campos = {}, corpo = corpoPadrao(), slug = 'novo', publicados = new Set(['a', 'b', 'c']), imagensSemMarca } = {}) {
  return { slug, fm: montarFm({ ...CAMPOS, ...campos }), corpo, publicados, imagensSemMarca };
}
const conferir = (opcoes) => conferirArtigo(artigo(opcoes));
const NOVO = { pubDate: DATA_PADRAO, palavraChave: '"coparticipação no plano de saúde"' };
const algum = (problemas, re) => problemas.some((p) => re.test(p));

test('artigo anterior ao padrão novo dentro das regras de sempre não tem problemas', () => {
  assert.deepEqual(conferir(), []);
});

test('regras de sempre: mínimo de 1.500 palavras, sem máximo antes do padrão novo', () => {
  assert.ok(algum(conferir({ corpo: corpoPadrao({ total: 1499 }) }), /1499 palavras.*mínimo 1500/));
  assert.deepEqual(conferir({ corpo: corpoPadrao({ total: 2800 }) }), []);
});

test('regras de sempre: title, description, travessão, perguntas frequentes e links', () => {
  assert.ok(algum(conferir({ campos: { title: `"${'t'.repeat(61)}"` } }), /title com 61/));
  assert.ok(algum(conferir({ campos: { description: '"curta"' } }), /description com 5/));
  assert.ok(algum(conferir({ corpo: corpoPadrao() + '\nUm — travessão.\n' }), /travessão/));
  assert.deepEqual(conferir({ corpo: corpoPadrao() + '\n> Citação com — travessão.\n' }), []);
  assert.ok(algum(conferir({ corpo: corpoPadrao().replace('## Perguntas frequentes', '## Dúvidas') }), /falta a seção/));
  assert.ok(algum(conferir({ corpo: corpoPadrao({ links: ['a'] }) }), /1 link\(s\) interno\(s\).*mínimo 2/));
  assert.ok(algum(conferir({ corpo: corpoPadrao({ links: ['a', 'zz'] }) }), /inexistente ou em rascunho: zz/));
  assert.ok(algum(conferir({ corpo: corpoPadrao({ links: ['a', 'b', 'c', 'd', 'e', 'f'] }), publicados: new Set(['a', 'b', 'c', 'd', 'e', 'f']) }), /6 links internos.*máximo 5/));
});

test('ehPadraoNovo: véspera falso; o dia e com hora verdadeiros', () => {
  assert.equal(ehPadraoNovo('pubDate: 2026-12-21'), false);
  assert.equal(ehPadraoNovo(`pubDate: ${DATA_PADRAO}`), true);
  assert.equal(ehPadraoNovo(`pubDate: "${DATA_PADRAO}T09:00:00"`), true);
});

test('artigo do padrão novo completo não tem problemas', () => {
  assert.deepEqual(conferir({ campos: NOVO }), []);
});

test('padrão novo: de 1.500 a 2.500 palavras', () => {
  assert.ok(algum(conferir({ campos: NOVO, corpo: corpoPadrao({ total: 2501 }) }), /2501 palavras.*máximo 2500/));
  assert.ok(algum(conferir({ campos: NOVO, corpo: corpoPadrao({ total: 1499 }) }), /1499 palavras.*mínimo 1500/));
  assert.deepEqual(conferir({ campos: NOVO, corpo: corpoPadrao({ total: 2500 }) }), []);
  assert.deepEqual(conferir({ campos: NOVO, corpo: corpoPadrao({ total: 1500 }) }), []);
});

test('padrão novo: palavraChave no título, descrição, primeiro parágrafo e num ##, sem diferença de acento', () => {
  assert.ok(algum(conferir({ campos: { ...NOVO, palavraChave: undefined } }), /falta palavraChave/));
  assert.ok(algum(conferir({ campos: { ...NOVO, title: '"Outro título"' } }), /ausente do title e do seoTitle/));
  assert.deepEqual(conferir({ campos: { ...NOVO, title: '"Outro título"', seoTitle: '"Coparticipacao no plano de saude"' } }), []);
  assert.ok(algum(conferir({ campos: { ...NOVO, description: `"${'d'.repeat(130)}"` } }), /ausente da description/));
  assert.ok(algum(conferir({ campos: NOVO, corpo: corpoPadrao({ chaveNoParagrafo: false }) }), /ausente do primeiro parágrafo/));
  assert.ok(algum(conferir({ campos: NOVO, corpo: corpoPadrao({ chaveNoSubtitulo: false }) }), /ausente de todos os subtítulos/));
  assert.deepEqual(conferir({ campos: { ...NOVO, palavraChave: '"COPARTICIPACAO NO PLANO DE SAUDE"' } }), []);
});

test('padrão novo: de 3 a 5 perguntas frequentes, cada uma com "?" e resposta', () => {
  assert.ok(algum(conferir({ campos: NOVO, corpo: corpoPadrao({ perguntas: 2 }) }), /2 perguntas frequentes/));
  assert.ok(algum(conferir({ campos: NOVO, corpo: corpoPadrao({ perguntas: 6 }) }), /6 perguntas frequentes/));
  assert.deepEqual(conferir({ campos: NOVO, corpo: corpoPadrao({ perguntas: 5 }) }), []);
  assert.ok(algum(conferir({ campos: NOVO, corpo: corpoPadrao().replace('### Pergunta 1?', '### Pergunta 1') }), /sem "\?" no fim/));
  assert.ok(algum(conferir({ campos: NOVO, corpo: corpoPadrao().replace('Resposta 2.', '') }), /sem resposta: "Pergunta 2\?"/));
});

test('padrão novo: imagem sem marca é problema; no artigo anterior é ignorada', () => {
  const imagensSemMarca = ['../../assets/blog/x.jpg'];
  assert.ok(algum(conferir({ campos: NOVO, imagensSemMarca }), /sem a marca da ColaboRHa: \.\.\/\.\.\/assets\/blog\/x\.jpg/));
  assert.deepEqual(conferir({ imagensSemMarca }), []);
});

test('lerArtigo aceita CRLF, BOM, espaço depois do --- e fim sem quebra de linha', () => {
  const lf = lerArtigo('---\ntitle: "T"\n---\nCorpo.\n');
  assert.deepEqual(lerArtigo('\uFEFF---  \r\ntitle: "T"\r\n---\r\nCorpo.\r\n'), lf);
  assert.deepEqual(lerArtigo('---\ntitle: "T"\n---'), { fm: 'title: "T"', corpo: '' });
  assert.equal(lerArtigo('sem frontmatter'), null);
});

