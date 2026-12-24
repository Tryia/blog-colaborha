import { test } from 'node:test';
import assert from 'node:assert/strict';
import { medirArtigo, calcularNotas, linhaResumo, formatarNota, relatorio, lerArgumentos, CRITERIOS } from './avaliar-seo-geo.mjs';

// Artigo de exemplo que segue todas as regras medidas.
const FM_BOM = {
  title: 'Reajuste de planos PME em 2027, o que a corretora precisa saber antes da carta da operadora',
  seoTitle: 'Reajuste de planos PME em 2027 e o que fazer',
  description:
    'O reajuste de planos PME em 2027 deve ficar perto de 12%. Veja como a operadora calcula o índice e o que a corretora leva ao RH antes do aniversário.',
  palavraChave: 'reajuste de planos PME',
  pubDate: '2026-12-28',
  cover: '../../assets/blog/reajuste-de-planos-pme-2027.jpg',
  coverAlt: 'Mesa de escritório com calculadora, planilhas impressas e uma xícara de café ao lado do teclado',
};

const CORPO_BOM = `O reajuste de planos PME em 2027 deve ficar perto de 12%, segundo levantamento da consultoria Alfa publicado em 10 de dezembro de 2026. A [ANS](https://www.gov.br/ans) não fixa esse índice. Cada operadora calcula o seu.

Para a corretora, o número serve de base para a conversa com o RH. Vale mostrar a conta antes da carta da operadora chegar.

## Como funciona o reajuste de planos PME

Planos de até 29 vidas entram no agrupamento de contratos. A operadora soma a carteira pequena e aplica um índice único. A regra está na [RN 565](https://www.gov.br/ans/rn565) da ANS.

O agrupamento dilui o risco. Uma empresa com muitos casos graves não paga sozinha por eles. O índice costuma ficar acima da inflação medida pelo [IPCA do IBGE](https://www.ibge.gov.br/ipca).

## O que muda em 2027?

A tabela mostra os índices dos últimos anos, segundo o painel da ANS.

| Ano | Índice médio |
| --- | --- |
| 2025 | 11,2% |
| 2026 | 10,4% |

Os números vêm do painel de reajustes da ANS, consultado em dezembro de 2026.

## Como a corretora se prepara

- Peça à operadora a memória de cálculo.
- Compare o índice com o da carteira.
- Leve a conta ao RH antes do aniversário do contrato.

Como disse a diretora da agência, "o agrupamento protege as empresas pequenas de aumentos isolados". A frase está na nota oficial da ANS.

## O que levar para o RH

Veja também como [ler a sinistralidade](/blog/sinistralidade-na-pratica/), como [negociar com a operadora](/blog/negociacao-com-operadoras/) e o guia de [coparticipação](/blog/coparticipacao-inteligente/). Com isso, a conversa com o RH fica mais simples.

## Perguntas frequentes

### Quem define o reajuste de planos PME?

A operadora define o índice de cada agrupamento de contratos. A ANS não fixa o percentual, mas exige que a operadora divulgue o índice e a memória de cálculo. A corretora pode pedir esse documento para mostrar ao RH.

### Quando o reajuste entra no boleto?

O reajuste entra no mês de aniversário do contrato. A operadora precisa avisar a empresa com antecedência. Vale conferir a data no contrato e combinar a conversa com o RH um mês antes.

### O índice de 2027 já foi divulgado?

Ainda não há índice oficial para 2027. As operadoras divulgam os números ao longo do ano, conforme cada contrato faz aniversário. Até lá, as estimativas servem só como referência para o planejamento.

### A empresa pode trocar de operadora por causa do reajuste?

Pode, desde que respeite o contrato e as regras de portabilidade da ANS. Antes de trocar, vale comparar a rede, as carências e o reajuste da nova operadora, porque o preço menor no primeiro ano pode não durar.
`;

const PUBLICADOS = new Set(['sinistralidade-na-pratica', 'negociacao-com-operadoras', 'coparticipacao-inteligente']);

const HTML_BOM = `<!DOCTYPE html><html lang="pt-BR"><head>
<title>Reajuste de planos PME em 2027 e o que fazer | Blog ColaboRHa</title>
<meta name="description" content="${FM_BOM.description}">
<meta name="robots" content="index, follow">
<link rel="canonical" href="https://blog.colaborha.com.br/blog/reajuste-de-planos-pme-2027/">
<meta property="og:image" content="https://blog.colaborha.com.br/_astro/capa.jpg">
<script type="application/ld+json">{"@context":"https://schema.org","@graph":[{"@type":"BlogPosting","headline":"Reajuste","datePublished":"2026-12-28T00:00:00.000Z","image":"https://blog.colaborha.com.br/_astro/capa.jpg"},{"@type":"FAQPage","mainEntity":[{"@type":"Question"},{"@type":"Question"},{"@type":"Question"},{"@type":"Question"}]}]}</script>
</head><body><h1>Reajuste de planos PME</h1><img src="/logo.webp" alt="Tryia"></body></html>`;

const ROBOTS_BOM = 'User-agent: *\nAllow: /\n\nSitemap: https://blog.colaborha.com.br/sitemap.xml\n';

function montarFm(campos) {
  return Object.entries(campos)
    .filter(([, v]) => v !== undefined)
    .map(([k, v]) => `${k}: ${JSON.stringify(v)}`)
    .join('\n');
}

function medir({ fm = {}, corpo = CORPO_BOM, ...resto } = {}) {
  return medirArtigo({
    slug: 'reajuste-de-planos-pme-2027',
    fm: montarFm({ ...FM_BOM, ...fm }),
    corpo,
    publicados: PUBLICADOS,
    larguraCapa: 1600,
    html: HTML_BOM,
    robots: ROBOTS_BOM,
    ...resto,
  });
}

// Parágrafo de n palavras em frases curtas, para não mexer no índice de leitura.
const paragrafoLongo = (n) => Array.from({ length: n / 5 }, () => 'O plano cobre a consulta.').join(' ');

test('artigo bem feito tira 10 nos critérios medidos, menos citações, que tem só 2 domínios', () => {
  const m = medir();
  for (const c of [...CRITERIOS.seo, ...CRITERIOS.geo].filter((x) => x.tipo === 'medido')) {
    const esperado = c.id === 'citacoes' ? 9 : 10;
    assert.equal(m[c.id].nota, esperado, `${c.id}: ${JSON.stringify(m[c.id])}`);
  }
});

test('título: sem seoTitle e com mais de 60 caracteres perde 2 pontos (limite das ferramentas, não do Google)', () => {
  const m = medir({ fm: { seoTitle: undefined } });
  assert.equal(m.titulo.nota, 8);
  assert.match(m.titulo.melhorar.join(' '), /60/);
});

test('título: sem a palavra-chave fica com 4 ou menos', () => {
  const m = medir({ fm: { seoTitle: 'O que muda no próximo ano para as empresas pequenas' } });
  assert.ok(m.titulo.nota <= 4, String(m.titulo.nota));
});

test('título: palavra-chave só no fim perde 1,5', () => {
  const m = medir({ fm: { seoTitle: 'O que a corretora faz com o reajuste de planos PME' } });
  assert.equal(m.titulo.nota, 8.5);
});

test('descrição: com 100 caracteres perde 4 pontos', () => {
  const m = medir({ fm: { description: 'O reajuste de planos PME em 2027 deve ficar perto de 12%. Veja o que a corretora leva ao RH.' } });
  assert.equal(m.descricao.nota, 6);
});

test('descrição: sem a palavra-chave perde 4 pontos', () => {
  const m = medir({
    fm: {
      description:
        'O aumento dos contratos de empresas pequenas em 2027 deve ficar perto de 12%. Veja como a operadora calcula e o que a corretora leva ao RH.',
    },
  });
  assert.equal(m.descricao.nota, 6);
});

test('palavra-chave: repetida demais perde 3 pontos e pede menos repetição', () => {
  const repetida = Array.from({ length: 30 }, () => 'O reajuste de planos PME sobe.').join(' ');
  const m = medir({ corpo: CORPO_BOM.replace('## O que levar para o RH', `## O que levar para o RH\n\n${repetida}`) });
  assert.equal(m.palavraChave.nota, 7);
  assert.match(m.palavraChave.melhorar.join(' '), /repeti/);
});

test('palavra-chave: fora do primeiro parágrafo perde 3 pontos', () => {
  const corpo = CORPO_BOM.replace('O reajuste de planos PME em 2027 deve ficar', 'O aumento dos contratos pequenos em 2027 deve ficar');
  assert.equal(medir({ corpo }).palavraChave.nota, 7);
});

test('palavra-chave: slug sem as palavras da palavra-chave perde 1,5', () => {
  assert.equal(medir({ slug: 'aumento-dos-contratos-2027' }).palavraChave.nota, 8.5);
});

test('leitura: parágrafo com mais de 150 palavras perde 1 ponto', () => {
  const corpo = CORPO_BOM.replace('## O que levar para o RH', `## O que levar para o RH\n\n${paragrafoLongo(160)}`);
  const m = medir({ corpo });
  assert.equal(m.legibilidade.nota, 9);
  assert.match(m.legibilidade.melhorar.join(' '), /150/);
});

test('leitura: seção com mais de 300 palavras perde 1 ponto', () => {
  const blocos = Array.from({ length: 5 }, () => paragrafoLongo(70)).join('\n\n');
  const corpo = CORPO_BOM.replace('## O que levar para o RH', `## O que levar para o RH\n\n${blocos}`);
  const m = medir({ corpo });
  assert.equal(m.legibilidade.nota, 9);
  assert.match(m.legibilidade.melhorar.join(' '), /300/);
});

test('leitura: título de nível 1 no corpo perde 2 pontos', () => {
  const corpo = CORPO_BOM.replace('## Como a corretora se prepara', '# Como a corretora se prepara');
  assert.equal(medir({ corpo }).legibilidade.nota, 8);
});

test('leitura: informa o índice Flesch e a parte de frases longas', () => {
  const m = medir();
  assert.equal(typeof m.metricas.flesch, 'number');
  assert.equal(typeof m.metricas.frasesLongas, 'number');
});

test('links: "clique aqui" perde 1 ponto', () => {
  const corpo = CORPO_BOM.replace('[RN 565](https://www.gov.br/ans/rn565)', '[clique aqui](https://www.gov.br/ans/rn565)');
  const m = medir({ corpo });
  assert.equal(m.links.nota, 9);
  assert.match(m.links.melhorar.join(' '), /clique aqui/);
});

test('links: link interno para artigo que não está publicado perde 3 pontos', () => {
  const corpo = CORPO_BOM.replace('/coparticipacao-inteligente', '/artigo-em-rascunho');
  const m = medir({ corpo });
  // Fica com 2 internos válidos (nota cheia) e 1 quebrado (-3).
  assert.equal(m.links.nota, 7);
});

test('links: sem link externo perde 4 pontos', () => {
  const corpo = CORPO_BOM.replace(/\[([^\]]+)\]\(https:[^)]+\)/g, '$1');
  assert.equal(medir({ corpo }).links.nota, 6);
});

test('imagens: capa com menos de 1.200 px de largura perde 3 pontos', () => {
  assert.equal(medir({ larguraCapa: 800 }).imagens.nota, 7);
});

test('imagens: descrição da capa muito curta perde 2 pontos', () => {
  assert.equal(medir({ fm: { coverAlt: 'Escritório' } }).imagens.nota, 8);
});

test('imagens: imagem no corpo sem descrição perde 2 pontos', () => {
  const corpo = CORPO_BOM.replace('## O que levar para o RH', '## O que levar para o RH\n\n![](../../assets/blog/reajuste/grafico.jpg)');
  assert.equal(medir({ corpo }).imagens.nota, 8);
});

test('página: sem a página gerada não mede e pede o build', () => {
  const m = medir({ html: null });
  assert.equal(m.pagina.nota, null);
  assert.match(m.pagina.melhorar.join(' '), /build/);
});

test('página: noindex zera a nota', () => {
  assert.equal(medir({ html: HTML_BOM.replace('index, follow', 'noindex, nofollow') }).pagina.nota, 0);
});

test('página: perguntas no texto sem FAQPage perde 2 pontos', () => {
  const html = HTML_BOM.replace(/,\{"@type":"FAQPage".*?\]\}/, '');
  assert.equal(medir({ html }).pagina.nota, 8);
});

test('página: descrição com entidades HTML continua igual à do artigo', () => {
  const fm = { description: FM_BOM.description.replace('RH', '"RH"') };
  const html = HTML_BOM.replace(FM_BOM.description, fm.description.replace(/"/g, '&quot;'));
  assert.equal(medir({ fm, html }).pagina.nota, 10);
});

test('dados: número sem fonte derruba a nota de dados com fonte', () => {
  const corpo = CORPO_BOM.replace(
    'Para a corretora, o número serve de base',
    'Em média, 37,5% dos contratos mudam de operadora. Para a corretora, o número serve de base',
  );
  const m = medir({ corpo });
  assert.ok(m.dadosComFonte.nota < 10, String(m.dadosComFonte.nota));
  assert.match(m.dadosComFonte.melhorar.join(' '), /37,5%/);
});

test('dados: artigo sem nenhum dado fica com 3', () => {
  const corpo = 'Texto sem números.\n\n## Seção\n\nOutro parágrafo sem dados.\n';
  assert.equal(medir({ corpo }).dadosComFonte.nota, 3);
});

test('citações: sem citação literal perde 3 pontos', () => {
  const corpo = CORPO_BOM.replace('"o agrupamento protege as empresas pequenas de aumentos isolados"', 'que o agrupamento protege as empresas');
  assert.equal(medir({ corpo }).citacoes.nota, 6);
});

test('perguntas: sem a seção fica com 0', () => {
  const corpo = CORPO_BOM.split('## Perguntas frequentes')[0];
  assert.equal(medir({ corpo }).perguntas.nota, 0);
});

test('perguntas: resposta que depende do resto do texto perde 1 ponto', () => {
  const corpo = CORPO_BOM.replace('A corretora pode pedir esse documento', 'Como vimos acima, a corretora pode pedir esse documento');
  const m = medir({ corpo });
  assert.equal(m.perguntas.nota, 9);
  assert.match(m.perguntas.melhorar.join(' '), /sozinha/);
});

test('perguntas: resposta curta demais perde 1 ponto', () => {
  const corpo = CORPO_BOM.replace(
    'Ainda não há índice oficial para 2027. As operadoras divulgam os números ao longo do ano, conforme cada contrato faz aniversário. Até lá, as estimativas servem só como referência para o planejamento.',
    'Ainda não.',
  );
  assert.equal(medir({ corpo }).perguntas.nota, 9);
});

test('estrutura: sem tabela, com vários dados, perde 3 pontos', () => {
  const corpo = CORPO_BOM.replace(/\| Ano[\s\S]*?\| 2026 \| 10,4% \|\n/, 'Em 2025 foi 11,2%, segundo a ANS.\n\nEm 2026 foi 10,4%, segundo a ANS.\n');
  assert.equal(medir({ corpo }).estrutura.nota, 7);
});

test('estrutura: sem subtítulo em forma de pergunta perde 2 pontos', () => {
  const corpo = CORPO_BOM.replace('## O que muda em 2027?', '## Índices dos últimos anos');
  assert.equal(medir({ corpo }).estrutura.nota, 8);
});

test('frescor: robots que bloqueia o robô do ChatGPT perde 5 pontos', () => {
  const robots = `${ROBOTS_BOM}\nUser-agent: GPTBot\nUser-agent: OAI-SearchBot\nDisallow: /\n`;
  const m = medir({ robots });
  assert.equal(m.frescor.nota, 5);
  assert.match(m.frescor.melhorar.join(' '), /oai-searchbot/i);
});

test('frescor: texto sem nenhuma data perde 4 pontos', () => {
  const corpo = CORPO_BOM.replace(/ em 10 de dezembro de 2026/, '')
    .replace(/, consultado em dezembro de 2026/, '')
    .replace(/em 2027/g, 'no ano que vem')
    .replace(/para 2027/g, 'para o ano que vem');
  assert.equal(medir({ corpo }).frescor.nota, 6);
});

const JULGADOS_9 = Object.fromEntries(
  [...CRITERIOS.seo, ...CRITERIOS.geo].filter((c) => c.tipo === 'julgado').map((c) => [c.id, { nota: 9, motivo: 'ok' }]),
);

test('notas: média ponderada pelos pesos, com uma casa decimal', () => {
  const r = calcularNotas(medir(), JULGADOS_9);
  const esperado = (grupo) => {
    const cs = CRITERIOS[grupo];
    const soma = cs.reduce((s, c) => s + c.peso * (c.tipo === 'julgado' ? 9 : c.id === 'citacoes' ? 9 : 10), 0);
    return Math.round((soma / cs.reduce((s, c) => s + c.peso, 0)) * 10) / 10;
  };
  assert.equal(r.seo, esperado('seo'));
  assert.equal(r.geo, esperado('geo'));
});

test('notas: os pesos de SEO e de GEO somam 100 cada', () => {
  for (const g of ['seo', 'geo']) assert.equal(CRITERIOS[g].reduce((s, c) => s + c.peso, 0), 100);
});

test('notas: sem a nota de um critério julgado dá erro com o nome dele', () => {
  const { utilidade, ...resto } = JULGADOS_9;
  assert.throws(() => calcularNotas(medir(), resto), /utilidade/);
});

test('notas: nota julgada fora de 0 a 10 dá erro', () => {
  assert.throws(() => calcularNotas(medir(), { ...JULGADOS_9, confianca: { nota: 11 } }), /confianca/);
});

test('prioridades: o ganho é quanto a nota da frente subiria com o critério em 10', () => {
  // Utilidade tem peso 20 de 100 no SEO. De 4 para 10 são 6 pontos × 20/100 = 1,2 ponto na nota de SEO.
  const r = calcularNotas(medir(), { ...JULGADOS_9, utilidade: { nota: 4, motivo: 'fraco' } });
  const utilidade = r.criterios.find((c) => c.id === 'utilidade');
  assert.equal(utilidade.ganho, 1.2);
  assert.equal(r.prioridades[0].id, 'utilidade');
  assert.match(relatorio(r), /Utilidade e intenção de busca \(até \+1,2 na nota de SEO\)/);
});

test('notas: critério não medido fica fora da média', () => {
  const r = calcularNotas(medir({ html: null }), JULGADOS_9);
  const pesos = CRITERIOS.seo.filter((c) => c.id !== 'pagina');
  const soma = pesos.reduce((s, c) => s + c.peso * (c.tipo === 'julgado' ? 9 : 10), 0);
  assert.equal(r.seo, Math.round((soma / pesos.reduce((s, c) => s + c.peso, 0)) * 10) / 10);
});

test('resumo: traz as duas notas com vírgula e avisa que nota nenhuma garante posição', () => {
  const linha = linhaResumo({ seo: 8.6, geo: 8 });
  assert.match(linha, /Nota de SEO 8,6 e de GEO 8,0/);
  assert.match(linha, /nenhuma nota garante/);
  assert.doesNotMatch(linha, /[;—]|:\s/);
});

test('formatarNota usa vírgula e uma casa', () => {
  assert.equal(formatarNota(7), '7,0');
  assert.equal(formatarNota(8.25), '8,3');
});

test('relatório: tem as duas notas, uma linha por critério e onde a nota mais subiria', () => {
  const r = calcularNotas(medir({ larguraCapa: 800 }), JULGADOS_9);
  const md = relatorio(r);
  for (const c of [...CRITERIOS.seo, ...CRITERIOS.geo]) assert.ok(md.includes(c.nome), c.nome);
  assert.match(md, /Onde a nota mais subiria/);
  assert.match(md, /Imagens/);
});

test('linha de comando: lê o slug com e sem --julgamento', () => {
  assert.deepEqual(lerArgumentos(['meu-artigo']), { slug: 'meu-artigo', julgamento: null, json: false });
  assert.deepEqual(lerArgumentos(['meu-artigo', '--julgamento', '-', '--json']), { slug: 'meu-artigo', julgamento: '-', json: true });
  assert.deepEqual(lerArgumentos(['--julgamento', 'notas.json', 'meu-artigo']), { slug: 'meu-artigo', julgamento: 'notas.json', json: false });
});

test('página: imagem com alt vazio (decorativa) não conta como imagem sem alt', () => {
  const html = HTML_BOM.replace('<img src="/logo.webp" alt="Tryia">', '<img src="/logo.webp" alt="Tryia"><img src="/card.webp" alt sizes="100vw"><img src="/x.webp" alt="">');
  assert.equal(medir({ html }).pagina.nota, 10);
});

test('links e citações: a fonte do frontmatter, que a página mostra, conta como site externo', () => {
  const corpo = CORPO_BOM.replace(/\[([^\]]+)\]\(https:[^)]+\)/g, '$1');
  const m = medir({ corpo, fm: { sourceUrl: 'https://www.gov.br/ans/panorama' } });
  assert.equal(m.links.nota, 8);
  assert.equal(m.citacoes.nota, 7);
});

test('links: com 2 links internos já tem nota cheia, com 1 perde 3', () => {
  const dois = CORPO_BOM.replace(' e o guia de [coparticipação](/blog/coparticipacao-inteligente/)', '');
  assert.equal(medir({ corpo: dois }).links.nota, 10);
  const um = dois.replace(', como [negociar com a operadora](/blog/negociacao-com-operadoras/)', '');
  assert.equal(medir({ corpo: um }).links.nota, 7);
});

test('links: textos genéricos da lista do Lighthouse em português perdem ponto', () => {
  const corpo = CORPO_BOM.replace('[IPCA do IBGE]', '[mais informações]');
  assert.equal(medir({ corpo }).links.nota, 9);
});

test('links: link com a palavra-chave do próprio artigo como texto perde 1 ponto', () => {
  const corpo = CORPO_BOM.replace('[ler a sinistralidade]', '[reajuste de planos PME]');
  const m = medir({ corpo });
  assert.equal(m.links.nota, 9);
  assert.match(m.links.melhorar.join(' '), /palavra-chave/);
});

test('leitura: Flesch muito baixo tira só 1 ponto', () => {
  // Frases de 20 palavras longas, começando com maiúscula para serem contadas como frases.
  const frase = 'Responsabilidade ' + Array.from({ length: 19 }, () => 'responsabilidade').join(' ') + '.';
  const paragrafo = Array.from({ length: 5 }, () => frase).join(' ');
  const corpo = `## Seção A\n\n${paragrafo}\n\n## Seção B\n\n${paragrafo}\n`;
  const m = medir({ corpo });
  assert.ok(m.metricas.flesch < 25, String(m.metricas.flesch));
  assert.equal(m.legibilidade.nota, 9);
});

test('frescor: bloquear só robôs de treino (GPTBot, Google-Extended) não tira ponto', () => {
  const robots = `${ROBOTS_BOM}\nUser-agent: GPTBot\nUser-agent: Google-Extended\nDisallow: /\n`;
  assert.equal(medir({ robots }).frescor.nota, 10);
});

test('página: noarchive ou nosnippet tiram 3 pontos e limitam a nota de GEO a 3', () => {
  const html = HTML_BOM.replace('index, follow', 'index, follow, noarchive');
  const m = medir({ html });
  assert.equal(m.pagina.nota, 7);
  const r = calcularNotas(m, JULGADOS_9);
  assert.ok(r.geo <= 3, String(r.geo));
  assert.ok(r.seo > 3, String(r.seo));
  assert.match(relatorio(r), /noarchive/);
});

test('eliminatória: noindex limita as duas notas a 3', () => {
  const r = calcularNotas(medir({ html: HTML_BOM.replace('index, follow', 'noindex, follow') }), JULGADOS_9);
  assert.ok(r.seo <= 3 && r.geo <= 3, `${r.seo} ${r.geo}`);
  assert.equal(r.aprovado, false);
});

test('eliminatória: robots que bloqueia todos os robôs limita as duas notas a 3', () => {
  const r = calcularNotas(medir({ robots: 'User-agent: *\nDisallow: /\n' }), JULGADOS_9);
  assert.ok(r.seo <= 3 && r.geo <= 3, `${r.seo} ${r.geo}`);
});

// ---------------------------------------------------------------- próprios do ColaboRHa

test('colaborha: link /blog/<slug>/ conta como interno, com ou sem o endereço completo', () => {
  const corpo = CORPO_BOM.replace('](/blog/sinistralidade-na-pratica/)', '](https://blog.colaborha.com.br/blog/sinistralidade-na-pratica/)');
  const m = medir({ corpo });
  assert.equal(m.links.nota, 10, JSON.stringify(m.links));
  assert.match(m.links.observacoes.join(' '), /3 link\(s\) interno/);
});

test('colaborha: link para página do site que não é artigo não conta como externo nem como quebrado', () => {
  const corpo = CORPO_BOM.replace('Com isso, a conversa', 'Fale com a [equipe](/contato/) ou leia [quem somos](/sobre/). Com isso, a conversa');
  const m = medir({ corpo });
  assert.equal(m.links.nota, 10, JSON.stringify(m.links));
  assert.match(m.links.observacoes.join(' '), /2 site\(s\) externo/);
});

test('colaborha: link para artigo que não existe aponta o endereço /blog/<slug>/', () => {
  const corpo = CORPO_BOM.replace('](/blog/sinistralidade-na-pratica/)', '](/blog/artigo-que-nao-existe/)');
  const m = medir({ corpo });
  assert.match(m.links.melhorar.join(' '), /\/blog\/artigo-que-nao-existe\//);
});

test('colaborha: de 4 a 6 perguntas frequentes, 3 fica fora da faixa', () => {
  const tres = CORPO_BOM.split('\n### A empresa pode trocar')[0];
  const m = medir({ corpo: tres, html: HTML_BOM.replace(',{"@type":"Question"}]', ']') });
  assert.equal(m.perguntas.nota, 6);
  assert.match(m.perguntas.melhorar.join(' '), /4 a 6/);
  assert.equal(medir().perguntas.nota, 10);
});

test('dados: números de um exemplo de cálculo não pedem fonte, até o próximo subtítulo', () => {
  const exemplo = [
    '## Um exemplo com números',
    '',
    'Os números abaixo são um exemplo, para mostrar a mecânica. Uma empresa com 100 vidas paga R$ 50.000 por mês.',
    '',
    '| Item | Valor |',
    '| --- | --- |',
    '| Mensalidade | R$ 500 |',
    '| Coparticipação | 30% |',
    '',
    'São 58 horas por mês. Multiplicadas por R$ 40 a hora, dão R$ 2.320.',
    '',
  ].join('\n');
  const corpo = CORPO_BOM.replace('## O que levar para o RH', `${exemplo}\n## O que levar para o RH`);
  const m = medir({ corpo });
  assert.equal(m.dadosComFonte.nota, 10, JSON.stringify(m.dadosComFonte));
  assert.match(m.dadosComFonte.observacoes.join(' '), /exemplo/);
});

test('dados: "suponha" abre um exemplo, e o dado sem fonte da seção seguinte continua contando', () => {
  const corpo = CORPO_BOM.replace(
    '## O que levar para o RH',
    '## Na prática\n\nSuponha um contrato com coparticipação de 30% em consultas.\n\nNo fim do ano, a conta passa de R$ 1.200.\n\n## Outra seção\n\nMetade das empresas paga 40% do plano.\n\nQuase todas reajustam 15% ao ano.\n\nMuitas cobram 20% de coparticipação.\n\n## O que levar para o RH',
  );
  const m = medir({ corpo });
  assert.ok(m.dadosComFonte.nota < 10, JSON.stringify(m.dadosComFonte));
  assert.doesNotMatch(m.dadosComFonte.melhorar.join(' '), /30%|1\.200/);
});

test('dados: "por exemplo" no meio da frase não tira o dado da conta', () => {
  const corpo = CORPO_BOM.replace(
    '## O que levar para o RH',
    '## Custos\n\nMuitas empresas, por exemplo, pagam 40% do plano.\n\nOutras dividem 50% com o empregado.\n\nAlgumas chegam a 70% do valor.\n\n## O que levar para o RH',
  );
  const m = medir({ corpo });
  assert.ok(m.dadosComFonte.nota < 10, JSON.stringify(m.dadosComFonte));
  assert.match(m.dadosComFonte.melhorar.join(' '), /40%/);
});

test('dados: "últimos 12 meses" é período, não dado, e "em 30 dias" continua sendo prazo', () => {
  const periodo = CORPO_BOM.replace('## O que levar para o RH', '## Documentos\n\nJunte as faturas dos últimos 12 meses e as dos próximos 6 meses.\n\n## O que levar para o RH');
  assert.equal(medir({ corpo: periodo }).dadosComFonte.nota, 10);
  const prazo = CORPO_BOM.replace('## O que levar para o RH', '## Prazo\n\nA operadora responde em 30 dias.\n\nO RH tem 15 dias para contestar.\n\nO reembolso sai em 60 dias.\n\n## O que levar para o RH');
  assert.match(medir({ corpo: prazo }).dadosComFonte.melhorar.join(' '), /30 dias/);
});

test('dados: "um exemplo de como", sem número nem dois-pontos, não tira da conta os dados da seção', () => {
  const corpo = CORPO_BOM.replace(
    '## O que levar para o RH',
    '## Na operação\n\nEsse sistema é um exemplo de como a tecnologia ajuda a equipe.\n\nMetade das empresas paga 40% do plano.\n\nQuase todas reajustam 15% ao ano.\n\nMuitas cobram 20% de coparticipação.\n\n## O que levar para o RH',
  );
  const m = medir({ corpo });
  assert.ok(m.dadosComFonte.nota < 10, JSON.stringify(m.dadosComFonte));
  assert.match(m.dadosComFonte.melhorar.join(' '), /40%/);
});

test('dados: "veja um exemplo de cálculo:" abre o exemplo mesmo sem número', () => {
  const corpo = CORPO_BOM.replace(
    '## O que levar para o RH',
    '## A conta\n\nVeja um exemplo de cálculo:\n\n| Item | Valor |\n| --- | --- |\n| Mensalidade | R$ 500 |\n| Coparticipação | 30% |\n\n## O que levar para o RH',
  );
  assert.equal(medir({ corpo }).dadosComFonte.nota, 10);
});

test('dados: "os números abaixo são um exemplo." sozinho antes da tabela abre o exemplo', () => {
  const corpo = CORPO_BOM.replace(
    '## O que levar para o RH',
    '## A conta\n\nOs números abaixo são um exemplo.\n\n| Item | Valor |\n| --- | --- |\n| Mensalidade | R$ 500 |\n| Coparticipação | 30% |\n\n## O que levar para o RH',
  );
  assert.equal(medir({ corpo }).dadosComFonte.nota, 10);
});

test('dados: "imagine um sistema onde..." sem número é retórica e não tira da conta os dados da seção', () => {
  const corpo = CORPO_BOM.replace(
    '## O que levar para o RH',
    '## Na operação\n\nImagine um sistema onde o faturamento é automatizado.\n\nMetade das empresas paga 40% do plano.\n\nQuase todas reajustam 15% ao ano.\n\nMuitas cobram 20% de coparticipação.\n\n## O que levar para o RH',
  );
  const m = medir({ corpo });
  assert.ok(m.dadosComFonte.nota < 10, JSON.stringify(m.dadosComFonte));
  assert.match(m.dadosComFonte.melhorar.join(' '), /40%/);
});
