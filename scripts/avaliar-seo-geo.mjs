// Nota de SEO e de GEO de um artigo, de 0 a 10. Mede o que dá para medir sempre do mesmo jeito
// (título, descrição, palavra-chave, leitura, links, imagens, página gerada, dados com fonte,
// citações, perguntas frequentes, estrutura, datas e robots) e junta com as notas que o Claude dá
// nos critérios de julgamento. Regras e réguas: .claude/skills/avaliar-seo-geo/
//
// Uso: npm run avaliar -- <slug>                            critérios medidos e o que falta julgar
//      npm run avaliar -- <slug> --julgamento <arquivo|->   nota final e relatório (JSON das notas julgadas)
//      acrescente --json para a saída em JSON
// Rode depois do npm run build: o critério "Página e dados estruturados" lê dist/blog/<slug>/index.html.

import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { campo, contarPalavras, lerArtigo, normalizar, primeiroParagrafo } from './checar-artigos.mjs';
import { readFaq } from '../src/lib/faq.mjs';

// Mesma leitura da página (schema FAQPage) e da conferência, com os nomes usados aqui.
const extrairPerguntas = (corpo) => readFaq(corpo).map(({ question, answer }) => ({ pergunta: question, resposta: answer }));

export const NOTA_MINIMA = 8;

export const CRITERIOS = {
  seo: [
    { id: 'utilidade', nome: 'Utilidade e intenção de busca', peso: 20, tipo: 'julgado' },
    { id: 'confianca', nome: 'Confiança e fontes (E-E-A-T)', peso: 15, tipo: 'julgado' },
    { id: 'titulo', nome: 'Título para o Google', peso: 10, tipo: 'medido' },
    { id: 'descricao', nome: 'Descrição para o Google', peso: 8, tipo: 'medido' },
    { id: 'palavraChave', nome: 'Palavra-chave no lugar certo', peso: 10, tipo: 'medido' },
    { id: 'legibilidade', nome: 'Estrutura e leitura', peso: 12, tipo: 'medido' },
    { id: 'links', nome: 'Links internos e externos', peso: 10, tipo: 'medido' },
    { id: 'imagens', nome: 'Imagens', peso: 7, tipo: 'medido' },
    { id: 'pagina', nome: 'Página e dados estruturados', peso: 8, tipo: 'medido' },
  ],
  geo: [
    { id: 'respostaDireta', nome: 'Resposta direta no começo', peso: 15, tipo: 'julgado' },
    { id: 'dadosComFonte', nome: 'Dados com fonte e data', peso: 15, tipo: 'medido' },
    { id: 'citacoes', nome: 'Citações e fontes nomeadas', peso: 10, tipo: 'medido' },
    { id: 'trechosAutonomos', nome: 'Trechos que se sustentam sozinhos', peso: 12, tipo: 'julgado' },
    { id: 'perguntas', nome: 'Perguntas frequentes', peso: 10, tipo: 'medido' },
    { id: 'estrutura', nome: 'Estrutura fácil de extrair', peso: 10, tipo: 'medido' },
    { id: 'definicoes', nome: 'Definições e termos precisos', peso: 10, tipo: 'julgado' },
    { id: 'informacaoPropria', nome: 'Informação própria e autoridade', peso: 13, tipo: 'julgado' },
    { id: 'frescor', nome: 'Datas e acesso dos robôs', peso: 5, tipo: 'medido' },
  ],
};

// Limites das réguas medidas. A origem de cada um está em .claude/skills/avaliar-seo-geo/references/criterios.md.
// Faixa de perguntas frequentes do ColaboRHa, a mesma da conferência (scripts/checar-artigos.mjs).
const PERGUNTAS = { min: 4, max: 6 };

const LIMITE = {
  tituloMax: 60,
  tituloMin: 30,
  descricaoMin: 120,
  descricaoMax: 160,
  densidadeMax: 3,
  palavrasPorSecao: 300,
  palavrasPorParagrafo: 150,
  palavrasPorFrase: 25,
  frasesLongasMax: 25,
  larguraCapa: 1200,
  altMin: 20,
  altMax: 150,
  respostaMin: 25,
  respostaMax: 90,
};

export const TEXTO_NOTA =
  'Nota a partir de 8,0 indica que o artigo segue as boas práticas recomendadas pelo Google, pelo Bing e pelas principais ferramentas de análise de SEO, o que aumenta a chance de ele aparecer bem na busca e de ser citado por IAs como ChatGPT, Gemini e Perplexity. A posição no Google também depende de fatores fora do texto, como a concorrência pelo tema e a autoridade do site, por isso nenhuma nota garante o ranqueamento.';

const STOP = new Set('a o as os de da do das dos e em no na nos nas para por com entre um uma ao aos que'.split(' '));
const MESES = 'janeiro|fevereiro|março|abril|maio|junho|julho|agosto|setembro|outubro|novembro|dezembro';
const DATA = new RegExp(`\\b\\d{1,2}º? de (?:${MESES})(?: de \\d{4})?|\\b(?:${MESES}) de \\d{4}|\\bem \\d{4}\\b`, 'giu');
// Dado que pede fonte: percentual, valor em reais, número com casa decimal ou milhar, grandeza e prazo.
// Prazo ("em 30 dias") conta como dado. Período ("nos últimos 12 meses") não.
const DADO =
  /\d+(?:[.,]\d+)?\s?(?:%|por cento)|R\$\s?\d|\b\d{1,3}(?:\.\d{3})+\b|\b\d+,\d+\b|\b\d+(?:[.,]\d+)?\s(?:mil|milhão|milhões|bilhão|bilhões)\b|(?<!(?:últimos|próximos)\s)\b\d+\s(?:dias|meses)\b/iu;
// Sinal de fonte no mesmo trecho: atribuição ("segundo a ANS"), documento citado ou link externo.
// "segundo" só vale seguido de artigo ou nome ("segundo semestre" não é fonte).
const FONTE =
  /\bsegundo (?:o|a|os|as|dados|levantamento|pesquisa|relatório)\b|\b(?:de acordo com|conforme|dados d[aoe]s?|levantamento|pesquisa|relatório|painel|panorama|anuário|boletim|estudo|divulg\w*|publicad[oa]s?|publicou|norma|resolução|lei|RN\s?\d+|ANS|IBGE|Susep|IPCA|Ministério|fonte)\b|\]\(https?:/iu;
// Exemplo de cálculo com números inventados de propósito ("Suponha um contrato com 30% de coparticipação").
// Vale do bloco que o anuncia até o próximo subtítulo, e esses números não pedem fonte. O anúncio é um subtítulo
// com a palavra, ou um bloco com a palavra e com número, com "números" ou "cálculo" ou terminado em dois-pontos.
// Assim "Por exemplo" no meio da frase, "é um exemplo de como a tecnologia ajuda" e o "Imagine um sistema onde..."
// retórico não tiram da conta os dados reais da seção.
const EXEMPLO = /(?<!\bpor\s)\bexemplos?\b|\b(?:suponha|suponhamos|imagine|digamos|hipot[eé]tic[oa]s?|simula[çc][aã]o|ilustrativ[oa]s?|fict[ií]ci[oa]s?)\b/iu;
function abreExemplo(b) {
  if (b.tipo === 'titulo') return EXEMPLO.test(b.bruto);
  const texto = textoPuro(b.bruto);
  if (!EXEMPLO.test(texto)) return false;
  return DADO.test(b.bruto) || /\b(?:n[uú]meros?|num[eé]ric[oa]s?|c[aá]lculos?)\b/iu.test(texto) || /:\s*$/.test(texto);
}
// Inclui a lista do Lighthouse para português (clique aqui, ir, mais, mais informação, veja mais).
const ANCORA_GENERICA = new Set(['aqui', 'clique aqui', 'ir', 'mais', 'mais informacao', 'mais informacoes', 'neste link', 'este link', 'link', 'saiba mais', 'leia mais', 'veja mais', 'acesse', 'neste site', 'site', 'nesta pagina', 'pagina']);
const AUTORREFERENCIA = /\b(?:como vimos|vimos acima|citad[oa] acima|acima|abaixo|neste artigo|deste artigo|ao longo do texto|mencionad[oa])\b/iu;
// Só robôs de busca. GPTBot, ClaudeBot e Google-Extended são de treino e não tiram o site das respostas.
const ROBOS = ['*', 'googlebot', 'bingbot', 'oai-searchbot', 'perplexitybot'];
const ROBOS_ESSENCIAIS = ['*', 'googlebot', 'bingbot'];
const TETO_ELIMINATORIA = 3;

// ---------------------------------------------------------------- texto

/** Texto que o leitor vê, sem marcação Markdown nem HTML, numa linha só. */
function textoPuro(md) {
  return md
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/^\s*(?:>\s*)*(?:[-*+]\s+|\d+[.)]\s+)?/gm, '')
    .replace(/\*\*|__|[*_`]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Blocos do corpo separados por linha em branco; cada subtítulo vira um bloco próprio. */
function blocos(corpo) {
  return corpo
    .replace(/\r\n/g, '\n')
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/^(#{1,6}\s.*)$/gm, '\n$1\n')
    .split(/\n\s*\n/)
    .map((b) => b.trim())
    .filter(Boolean)
    .map((bruto) => {
      let tipo = 'paragrafo';
      if (/^#{1,6}\s/.test(bruto)) tipo = 'titulo';
      else if (/^\|/.test(bruto)) tipo = 'tabela';
      else if (/^(?:[-*+]|\d+[.)])\s/.test(bruto)) tipo = 'lista';
      else if (/^>/.test(bruto)) tipo = 'citacao';
      else if (/^!\[[^\]]*\]\([^)]*\)$/.test(bruto)) tipo = 'imagem';
      return { tipo, bruto, nivel: tipo === 'titulo' ? bruto.match(/^#+/)[0].length : 0 };
    });
}

/** Itens de texto corrido: parágrafos, citações e cada item de lista. */
function itensDeTexto(bs) {
  return bs.flatMap((b) => {
    if (b.tipo === 'paragrafo' || b.tipo === 'citacao') return [b.bruto];
    if (b.tipo === 'lista') return b.bruto.split('\n').filter((l) => /^\s*(?:[-*+]|\d+[.)])\s/.test(l));
    return [];
  });
}

function frases(texto) {
  return texto
    .split(/(?<=[.!?])\s+(?=[A-ZÁÉÍÓÚÂÊÔÃÕÇ"“(])/u)
    .map((f) => f.trim())
    .filter((f) => contarPalavras(f) > 0);
}

/** Sílabas aproximadas: grupos de vogais, com hiato quando há vogal com acento agudo junto de outra. */
function silabas(palavra) {
  const grupos = palavra.toLowerCase().match(/[aeiouyáéíóúâêôãõàü]+/g) ?? [];
  const hiatos = grupos.filter((g) => g.length > 1 && /[áéíóú]/.test(g)).length;
  return Math.max(1, grupos.length + hiatos);
}

/** Índice de Flesch adaptado ao português (Martins e outros, 1996). */
export function fleschPt(itens) {
  const fs = itens.flatMap((i) => frases(textoPuro(i)));
  const palavras = fs.flatMap((f) => f.match(/[\p{L}]+/gu) ?? []);
  if (!fs.length || !palavras.length) return null;
  const sil = palavras.reduce((s, p) => s + silabas(p), 0);
  return Math.round((248.835 - 1.015 * (palavras.length / fs.length) - 84.6 * (sil / palavras.length)) * 10) / 10;
}

function links(corpo) {
  return [...corpo.matchAll(/(?<!!)\[([^\]]+)\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g)].map((m) => ({ ancora: m[1], href: m[2] }));
}

// Link do próprio site: caminho relativo (/...) ou endereço completo do blog. Fora disso, é externo (null).
// Artigo é /blog/<slug>/ e devolve o slug. Outra página do site (/, /sobre/, /blog/) devolve '',
// que não conta como externo nem como artigo.
function slugInterno(href) {
  const m = href.match(/^(?:https?:\/\/blog\.colaborha\.com\.br)?\/(?!\/)([^#?]*)/);
  if (!m) return null;
  const artigo = m[1].match(/^blog\/([a-z0-9-]+)\/?$/);
  return artigo ? artigo[1] : '';
}

function dominio(href) {
  try {
    return new URL(href).hostname.replace(/^www\./, '');
  } catch {
    return null;
  }
}

/** Sites externos citados: links do corpo e a fonte do frontmatter, que a página mostra no começo e no fim. */
function dominiosExternos({ corpo, fm }) {
  const hrefs = [...links(corpo).map((l) => l.href), campo(fm, 'sourceUrl') ?? ''];
  return [...new Set(hrefs.filter((h) => /^https?:/.test(h) && slugInterno(h) === null).map(dominio).filter(Boolean))];
}

const palavrasSignificativas = (texto) => normalizar(texto).split(/[\s-]+/).filter((p) => p && !STOP.has(p));

function ocorrencias(texto, trecho) {
  if (!trecho) return 0;
  let n = 0;
  for (let i = texto.indexOf(trecho); i >= 0; i = texto.indexOf(trecho, i + trecho.length)) n++;
  return n;
}

// ---------------------------------------------------------------- régua

/** Régua que começa em 10 e perde pontos com o motivo e o que fazer. */
function regua() {
  let nota = 10;
  const observacoes = [];
  const melhorar = [];
  let eliminatoria = null;
  return {
    tirar(pontos, observacao, conselho) {
      nota -= pontos;
      observacoes.push(observacao);
      if (conselho) melhorar.push(conselho);
    },
    ver(observacao) {
      observacoes.push(observacao);
    },
    fixar(valor, observacao, conselho) {
      nota = valor;
      observacoes.push(observacao);
      if (conselho) melhorar.push(conselho);
    },
    eliminar(grupos, motivo) {
      eliminatoria = { grupos, motivo };
    },
    fim() {
      return { nota: Math.max(0, Math.round(nota * 10) / 10), observacoes, melhorar, ...(eliminatoria && { eliminatoria }) };
    },
  };
}

const limitar = (lista, por, max) => Math.min(lista.length * por, max);

// ---------------------------------------------------------------- critérios medidos

function medirTitulo({ fm, chave }) {
  const r = regua();
  const titulo = campo(fm, 'seoTitle') || campo(fm, 'title') || '';
  const n = titulo.length;
  r.ver(`título no Google com ${n} caracteres`);
  const pos = normalizar(titulo).indexOf(chave);
  if (!chave || pos < 0) r.tirar(6, 'sem a palavra-chave', 'Coloque a palavra-chave inteira no seoTitle, de preferência no começo.');
  else if (pos > normalizar(titulo).length / 2)
    r.tirar(1.5, 'palavra-chave na segunda metade', 'Traga a palavra-chave para o começo do título, onde o Google e o leitor olham primeiro.');
  if (n > LIMITE.tituloMax)
    r.tirar(2, `mais de ${LIMITE.tituloMax} caracteres`, `Escreva um seoTitle de até ${LIMITE.tituloMax} caracteres para o Google não cortar o título.`);
  else if (n < LIMITE.tituloMin) r.tirar(2, `menos de ${LIMITE.tituloMin} caracteres`, 'O título está curto demais para descrever o artigo. Use de 30 a 60 caracteres.');
  return r.fim();
}

function medirDescricao({ fm, chave }) {
  const r = regua();
  const d = campo(fm, 'description') ?? '';
  r.ver(`descrição com ${d.length} caracteres`);
  if (d.length < LIMITE.descricaoMin || d.length > LIMITE.descricaoMax)
    r.tirar(4, 'fora da faixa', `Deixe a description entre ${LIMITE.descricaoMin} e ${LIMITE.descricaoMax} caracteres, para o trecho aparecer inteiro na busca.`);
  if (!chave || !normalizar(d).includes(chave)) r.tirar(4, 'sem a palavra-chave', 'Coloque a palavra-chave na description. O Google costuma destacar o termo buscado.');
  return r.fim();
}

function medirPalavraChave({ slug, fm, corpo, chave, palavras }) {
  const r = regua();
  if (!chave) {
    r.fixar(0, 'sem palavraChave no frontmatter', 'Escolha uma palavraChave de 2 a 4 palavras e preencha no frontmatter.');
    return r.fim();
  }
  if (!normalizar(primeiroParagrafo(corpo)).includes(chave))
    r.tirar(3, 'fora do primeiro parágrafo', 'Use a palavra-chave no primeiro parágrafo, na resposta direta.');
  const subtitulos = corpo.replace(/\r\n/g, '\n').split('\n').filter((l) => /^##\s/.test(l));
  if (!subtitulos.some((s) => normalizar(s).includes(chave))) r.tirar(2, 'em nenhum subtítulo ##', 'Use a palavra-chave em um subtítulo ##.');
  const faltam = palavrasSignificativas(campo(fm, 'palavraChave')).filter((p) => !slug.split('-').includes(p));
  if (faltam.length) r.tirar(1.5, `endereço sem "${faltam.join(', ')}"`, 'O endereço do artigo deveria ter as palavras da palavra-chave (só vale para artigo novo, nunca mude o endereço de um publicado).');
  const vezes = ocorrencias(normalizar(textoPuro(corpo)), chave);
  const densidade = palavras ? (vezes / palavras) * 100 : 0;
  r.ver(`palavra-chave ${vezes} vez(es) no texto, densidade de ${formatarNota(densidade)}%`);
  if (densidade > LIMITE.densidadeMax)
    r.tirar(3, 'repetição em excesso', `A palavra-chave aparece demais (${formatarNota(densidade)}%). Troque parte das repetições por sinônimos. Repetição forçada é vista como spam.`);
  return r.fim();
}

function medirLegibilidade({ corpo, bs, metricas }) {
  const r = regua();
  const secoes = [];
  let atual = { titulo: 'introdução', palavras: 0 };
  for (const b of bs) {
    if (b.tipo === 'titulo' && b.nivel >= 2 && b.nivel <= 3) {
      secoes.push(atual);
      atual = { titulo: textoPuro(b.bruto.replace(/^#+\s*/, '')), palavras: 0 };
    } else if (b.tipo !== 'titulo') atual.palavras += contarPalavras(textoPuro(b.bruto));
  }
  secoes.push(atual);
  const longas = secoes.filter((s) => s.palavras > LIMITE.palavrasPorSecao);
  if (longas.length)
    r.tirar(
      limitar(longas, 1, 3),
      `${longas.length} seção(ões) com mais de ${LIMITE.palavrasPorSecao} palavras`,
      `Divida com um subtítulo as seções longas (${longas.map((s) => `"${s.titulo}", ${s.palavras} palavras`).join('; ')}). O Yoast recomenda até ${LIMITE.palavrasPorSecao} palavras entre subtítulos.`,
    );
  const paragrafos = bs.filter((b) => b.tipo === 'paragrafo').map((b) => contarPalavras(textoPuro(b.bruto)));
  const grandes = paragrafos.filter((n) => n > LIMITE.palavrasPorParagrafo);
  if (grandes.length)
    r.tirar(limitar(grandes, 1, 2), `${grandes.length} parágrafo(s) com mais de ${LIMITE.palavrasPorParagrafo} palavras`, `Quebre os parágrafos com mais de ${LIMITE.palavrasPorParagrafo} palavras.`);
  if (metricas.frasesLongas > LIMITE.frasesLongasMax + 10)
    r.tirar(3, `${metricas.frasesLongas}% de frases longas`, `Encurte frases. ${metricas.frasesLongas}% têm mais de ${LIMITE.palavrasPorFrase} palavras (ideal até ${LIMITE.frasesLongasMax}%).`);
  else if (metricas.frasesLongas > LIMITE.frasesLongasMax)
    r.tirar(2, `${metricas.frasesLongas}% de frases longas`, `Encurte frases. ${metricas.frasesLongas}% têm mais de ${LIMITE.palavrasPorFrase} palavras (ideal até ${LIMITE.frasesLongasMax}%).`);
  const f = metricas.flesch;
  if (f !== null) {
    r.ver(`índice Flesch ${formatarNota(f)}`);
    // O índice não é fator de ranqueamento (o Yoast tirou da nota). Só pesa quando a leitura fica muito difícil.
    if (f < 25) r.tirar(1, 'leitura muito difícil', 'Use frases mais curtas e palavras mais simples onde der, sem perder a precisão.');
  }
  if (/^#\s/m.test(corpo.replace(/\r\n/g, '\n')))
    r.tirar(2, 'título de nível 1 no corpo', 'Troque o "# " do corpo por "## ". A página já tem um título principal.');
  return r.fim();
}

function medirLinks({ slug, fm, corpo, publicados, chave }) {
  const r = regua();
  const todos = links(corpo);
  const internos = [...new Set(todos.map((l) => slugInterno(l.href)).filter((s) => s && s !== slug))];
  const validos = internos.filter((s) => publicados.has(s));
  const quebrados = internos.filter((s) => !publicados.has(s));
  const dominios = dominiosExternos({ corpo, fm });
  r.ver(`${validos.length} link(s) interno(s) e ${dominios.length} site(s) externo(s)`);
  if (validos.length === 0) r.tirar(6, 'sem link interno', 'Ponha de 2 a 3 links para artigos publicados do blog.');
  else if (validos.length === 1) r.tirar(3, 'só 1 link interno', 'Ponha de 2 a 3 links para artigos publicados do blog.');
  if (quebrados.length)
    r.tirar(limitar(quebrados, 3, 6), `link para artigo não publicado`, `Tire ou troque os links para ${quebrados.map((s) => `/blog/${s}/`).join(', ')}, que não estão publicados.`);
  if (dominios.length === 0) r.tirar(4, 'sem link externo', 'Link para as fontes originais (órgão, pesquisa, norma). Fonte linkada dá confiança ao leitor e ao Google.');
  else if (dominios.length === 1) r.tirar(2, 'só 1 site externo', 'Link para mais uma fonte original de outro site.');
  const genericas = todos.filter((l) => ANCORA_GENERICA.has(normalizar(l.ancora)) || /^(?:https?:|www\.)/.test(l.ancora));
  if (genericas.length)
    r.tirar(limitar(genericas, 1, 3), 'texto de link genérico', `Troque o texto dos links ${genericas.map((l) => `"${l.ancora}"`).join(', ')} por palavras que digam o que há no destino.`);
  const concorrentes = chave ? todos.filter((l) => normalizar(l.ancora).includes(chave)) : [];
  if (concorrentes.length)
    r.tirar(1, 'link com a palavra-chave como texto', 'Não use a palavra-chave do próprio artigo como texto de link. O link manda o leitor e o buscador para outra página que disputa o mesmo termo.');
  const http = todos.filter((l) => l.href.startsWith('http://'));
  if (http.length) r.tirar(limitar(http, 0.5, 1), 'link sem https', 'Use o endereço com https nos links.');
  return r.fim();
}

function medirImagens({ fm, corpo, larguraCapa }) {
  const r = regua();
  if (larguraCapa === null) r.tirar(5, 'capa não encontrada', 'Confira o caminho da capa no frontmatter.');
  else {
    r.ver(`capa com ${larguraCapa} px de largura`);
    if (larguraCapa < LIMITE.larguraCapa)
      r.tirar(3, `capa com menos de ${LIMITE.larguraCapa} px`, `Use capa com pelo menos ${LIMITE.larguraCapa} px de largura. O Google recomenda esse tamanho para mostrar a imagem grande no Discover e nos resultados.`);
  }
  const alt = campo(fm, 'coverAlt') ?? '';
  if (!alt) r.tirar(4, 'capa sem descrição', 'Escreva o coverAlt descrevendo o que aparece na imagem.');
  else if (alt.length < LIMITE.altMin) r.tirar(2, 'descrição da capa curta', 'Descreva a capa com mais detalhe, o que aparece e onde, em uma frase.');
  else if (alt.length > LIMITE.altMax) r.tirar(1, 'descrição da capa longa', `Encurte o coverAlt para até ${LIMITE.altMax} caracteres.`);
  if (/^(?:imagem|foto|fotografia|figura)\s+(?:de|do|da|mostra)/i.test(alt))
    r.tirar(0.5, 'descrição começa com "imagem de"', 'Tire o "imagem de" ou "foto de" do começo do coverAlt e descreva direto.');
  const semAlt = [...corpo.matchAll(/!\[([^\]]*)\]\(([^)]*)\)/g)].filter((m) => !m[1].trim());
  if (semAlt.length) r.tirar(limitar(semAlt, 2, 4), 'imagem do corpo sem descrição', 'Escreva a descrição de cada imagem do corpo entre os colchetes.');
  return r.fim();
}

function atributos(tag) {
  return Object.fromEntries([...tag.matchAll(/([\w:-]+)\s*=\s*"([^"]*)"/g)].map((m) => [m[1].toLowerCase(), decodificar(m[2])]));
}

function decodificar(s) {
  return s
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&#x27;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&amp;/g, '&');
}

// O campo() lê o YAML cru: aspas escapadas (\\") e apóstrofo dobrado ('') voltam ao normal para comparar.
const semEscape = (s) => s.replace(/\\"/g, '"').replace(/''/g, "'").trim();

function medirPagina({ fm, corpo, html }) {
  const r = regua();
  if (!html) {
    r.fixar(null, 'página gerada não encontrada', 'Rode o npm run build antes da avaliação, para medir a página e os dados estruturados.');
    return { nota: null, observacoes: r.fim().observacoes, melhorar: r.fim().melhorar };
  }
  const metas = [...html.matchAll(/<meta\b[^>]*>/gi)].map((m) => atributos(m[0]));
  const meta = (k, v) => metas.find((a) => a[k]?.toLowerCase() === v);
  const diretivas = ['robots', 'googlebot', 'bingbot'].map((n) => meta('name', n)?.content ?? '').join(',').toLowerCase();
  if (/noindex/.test(diretivas)) {
    r.fixar(0, 'página marcada como noindex', 'Tire o noindex. Com ele, o Google e o Bing não mostram a página.');
    r.eliminar(['seo', 'geo'], 'a página está marcada como noindex e não aparece na busca nem nas respostas de IA');
    return r.fim();
  }
  const bloqueio = diretivas.match(/nosnippet|noarchive|nocache|max-snippet\s*:\s*0\b/)?.[0];
  if (bloqueio) {
    r.tirar(3, `diretiva ${bloqueio}`, `Tire o ${bloqueio}. Ele impede o uso do texto nas respostas de IA do Google e do Copilot.`);
    r.eliminar(['geo'], `a página tem a diretiva ${bloqueio}, que tira o texto das respostas de IA`);
  }
  const h1 = (html.match(/<h1\b/gi) ?? []).length;
  if (h1 !== 1) r.tirar(2, `${h1} títulos h1`, 'A página deve ter um único título principal (h1).');
  const titulo = decodificar(html.match(/<title>([\s\S]*?)<\/title>/i)?.[1] ?? '').trim();
  if (!titulo) r.tirar(2, 'sem title', 'A página precisa de um title.');
  else if (titulo.length > 70) r.tirar(1, `title com ${titulo.length} caracteres`, 'Encurte o seoTitle. Com o nome do blog, o title passou de 70 caracteres.');
  const desc = meta('name', 'description')?.content;
  if (!desc) r.tirar(3, 'sem meta description', 'A página precisa da meta description.');
  else if (semEscape(desc) !== semEscape(campo(fm, 'description') ?? '')) r.tirar(1, 'meta description diferente da description do artigo', 'Rode o build de novo depois de mudar a description.');
  const links = [...html.matchAll(/<link\b[^>]*>/gi)].map((m) => atributos(m[0]));
  if (!links.some((a) => a.rel === 'canonical' && a.href)) r.tirar(2, 'sem canonical', 'A página precisa do link canonical.');
  if (!meta('property', 'og:image')) r.tirar(1, 'sem og:image', 'A página precisa da imagem de compartilhamento (og:image).');
  if (!/<html[^>]*\blang="pt-BR"/i.test(html)) r.tirar(1, 'idioma não declarado', 'Declare lang="pt-BR" na página.');

  const nos = [...html.matchAll(/<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)].flatMap((m) => {
    try {
      const j = JSON.parse(m[1]);
      return j['@graph'] ?? [j];
    } catch {
      return [];
    }
  });
  const tipo = (n, t) => [].concat(n['@type']).includes(t);
  const artigo = nos.find((n) => tipo(n, 'BlogPosting') || tipo(n, 'Article') || tipo(n, 'NewsArticle'));
  if (!artigo || !artigo.headline || !artigo.datePublished || !artigo.image)
    r.tirar(2, 'dados estruturados do artigo incompletos', 'O BlogPosting precisa de headline, datePublished e image.');
  const perguntas = extrairPerguntas(corpo).length;
  const faq = nos.find((n) => tipo(n, 'FAQPage'));
  if (perguntas && (!faq || (faq.mainEntity ?? []).length !== perguntas))
    r.tirar(2, 'perguntas frequentes fora dos dados estruturados', 'A página deveria publicar as perguntas frequentes como FAQPage. Rode o build de novo.');
  // alt vazio (alt ou alt="") é imagem decorativa, e está certo. Só conta imagem sem o atributo.
  const imgsSemAlt = (html.match(/<img\b(?![^>]*\balt(?=[\s=>/]))[^>]*>/gi) ?? []).length;
  if (imgsSemAlt) r.tirar(Math.min(imgsSemAlt, 2), `${imgsSemAlt} imagem(ns) sem alt na página`, 'Toda imagem da página precisa de alt.');
  return r.fim();
}

function medirDadosComFonte({ bs, palavras }) {
  const r = regua();
  const candidatos = [];
  let emExemplo = false;
  let deExemplo = 0;
  bs.forEach((b, i) => {
    // Subtítulo fecha o exemplo anterior, e um subtítulo como "Um exemplo com números" abre outro.
    if (b.tipo === 'titulo') emExemplo = abreExemplo(b);
    else if (abreExemplo(b)) emExemplo = true;
    if (b.tipo !== 'titulo' && emExemplo) {
      if (DADO.test(b.bruto)) deExemplo++;
      return;
    }
    if (b.tipo === 'tabela') {
      const vizinhos = [bs[i - 1], bs[i + 1]].filter((v) => v && v.tipo !== 'titulo').map((v) => v.bruto);
      if (DADO.test(b.bruto)) candidatos.push({ texto: 'tabela', comFonte: [b.bruto, ...vizinhos].some((t) => FONTE.test(t)) });
    } else if (b.tipo === 'paragrafo' || b.tipo === 'citacao') {
      if (DADO.test(b.bruto)) candidatos.push({ texto: b.bruto, comFonte: FONTE.test(b.bruto) });
    } else if (b.tipo === 'lista') {
      for (const item of itensDeTexto([b])) if (DADO.test(item)) candidatos.push({ texto: item, comFonte: FONTE.test(item) || FONTE.test(bs[i - 1]?.bruto ?? '') });
    }
  });
  if (!candidatos.length) {
    r.fixar(3, 'nenhum dado com número', 'Acrescente dados com fonte e data (percentual, valor, prazo). Estatísticas aumentam a chance de o texto ser citado por IA.');
    return r.fim();
  }
  const semFonte = candidatos.filter((c) => !c.comFonte);
  const parte = 1 - semFonte.length / candidatos.length;
  r.ver(`${candidatos.length} trecho(s) com dado, ${candidatos.length - semFonte.length} com fonte`);
  if (deExemplo) r.ver(`${deExemplo} trecho(s) de exemplo de cálculo fora da conta`);
  const nota = parte >= 0.9 ? 10 : parte >= 0.8 ? 9 : parte >= 0.7 ? 8 : parte >= 0.6 ? 7 : parte >= 0.5 ? 6 : 4;
  if (nota < 10) {
    const exemplos = semFonte.slice(0, 3).map((c) => `"${textoPuro(c.texto).match(DADO)?.[0] ?? ''}" em "${textoPuro(c.texto).slice(0, 60)}..."`);
    r.tirar(10 - nota, 'dado sem fonte no mesmo trecho', `Diga a fonte e a data junto do dado (${exemplos.join('; ')}).`);
  }
  if ((candidatos.length / Math.max(palavras, 1)) * 1000 < 1.5)
    r.tirar(2, 'poucos dados para o tamanho do texto', 'Traga mais números concretos com fonte. Texto com estatística é mais citado por IA.');
  return r.fim();
}

function medirCitacoes({ fm, corpo, bs }) {
  const r = regua();
  const texto = textoPuro(corpo);
  const aspas = [...texto.matchAll(/[“"]([^”"]{20,})[”"]/g)].filter((m) => contarPalavras(m[1]) >= 6).length;
  const blocosCitacao = bs.filter((b) => b.tipo === 'citacao' && contarPalavras(textoPuro(b.bruto)) >= 6).length;
  const citacoes = aspas + blocosCitacao;
  const dominios = dominiosExternos({ corpo, fm }).length;
  r.ver(`${citacoes} citação(ões) literal(is) e ${dominios} site(s) de fonte`);
  const base = dominios >= 3 ? 7 : dominios === 2 ? 6 : dominios === 1 ? 4 : 1;
  const conselhos = [];
  if (dominios < 3) conselhos.push('Cite e linke mais fontes originais, de sites diferentes.');
  if (!citacoes) conselhos.push('Traga uma citação literal, entre aspas e com o autor, tirada de uma fonte que você abriu. Citações aumentam a chance de o texto ser citado por IA. Nunca invente citação.');
  r.fixar(Math.min(10, base + (citacoes ? 3 : 0)), 'pontuação por fontes e citações', conselhos.join(' ') || null);
  return r.fim();
}

function medirPerguntas({ corpo }) {
  const r = regua();
  const itens = extrairPerguntas(corpo);
  if (!itens.length) {
    r.fixar(0, 'sem perguntas frequentes', 'Termine com "## Perguntas frequentes", de 4 a 6 perguntas em ### com resposta de 2 a 4 frases.');
    return r.fim();
  }
  r.ver(`${itens.length} pergunta(s)`);
  if (itens.length < PERGUNTAS.min || itens.length > PERGUNTAS.max)
    r.tirar(4, `fora de ${PERGUNTAS.min} a ${PERGUNTAS.max} perguntas`, `Use de ${PERGUNTAS.min} a ${PERGUNTAS.max} perguntas frequentes, como pede a conferência do blog.`);
  const tamanho = itens.filter((i) => {
    const n = contarPalavras(i.resposta);
    return n < LIMITE.respostaMin || n > LIMITE.respostaMax;
  });
  if (tamanho.length)
    r.tirar(limitar(tamanho, 1, 3), 'resposta com tamanho fora da faixa', `Deixe cada resposta entre ${LIMITE.respostaMin} e ${LIMITE.respostaMax} palavras (${tamanho.map((i) => `"${i.pergunta}"`).join(', ')}).`);
  const dependentes = itens.filter((i) => AUTORREFERENCIA.test(i.resposta));
  if (dependentes.length)
    r.tirar(limitar(dependentes, 1, 2), 'resposta que depende do texto', `Cada resposta precisa se sustentar sozinha, sem "como vimos" ou "acima" (${dependentes.map((i) => `"${i.pergunta}"`).join(', ')}).`);
  const subtitulos = new Set(blocos(corpo).filter((b) => b.tipo === 'titulo' && b.nivel === 2).map((b) => normalizar(b.bruto.replace(/^#+\s*/, ''))));
  const repetidas = itens.filter((i) => subtitulos.has(normalizar(i.pergunta)));
  if (repetidas.length) r.tirar(limitar(repetidas, 1, 2), 'pergunta igual a subtítulo', 'Use perguntas diferentes dos subtítulos do artigo.');
  return r.fim();
}

function medirEstrutura({ bs, dados }) {
  const r = regua();
  const fimFaq = bs.findIndex((b) => b.tipo === 'titulo' && /^##\s+perguntas frequentes/i.test(b.bruto));
  const antes = fimFaq >= 0 ? bs.slice(0, fimFaq) : bs;
  const secoes = antes.filter((b) => b.tipo === 'titulo' && b.nivel === 2).length;
  const emPergunta = antes.filter((b) => b.tipo === 'titulo' && b.nivel >= 2 && /\?\s*$/.test(b.bruto)).length;
  const tabelas = bs.filter((b) => b.tipo === 'tabela').length;
  const listas = bs.filter((b) => b.tipo === 'lista').length;
  const paragrafos = bs.filter((b) => b.tipo === 'paragrafo').map((b) => contarPalavras(textoPuro(b.bruto)));
  const media = paragrafos.length ? paragrafos.reduce((s, n) => s + n, 0) / paragrafos.length : 0;
  r.ver(`${secoes} seções, ${emPergunta} subtítulo(s) em pergunta, ${tabelas} tabela(s), ${listas} lista(s)`);
  if (!tabelas) {
    if (dados >= 3) r.tirar(3, 'sem tabela', 'Organize os números em uma tabela em Markdown. Tabela é lida pelo leitor, pelo Google e pelas IAs.');
    else r.tirar(1, 'sem tabela', 'Se houver números para comparar, organize em uma tabela.');
  }
  if (!listas) r.tirar(2, 'sem lista', 'Use uma lista para passos ou itens. Listas são fáceis de extrair por IA.');
  if (!emPergunta) r.tirar(2, 'sem subtítulo em pergunta', 'Escreva pelo menos um subtítulo em forma de pergunta, do jeito que as pessoas perguntam à IA.');
  if (secoes < 4) r.tirar(2, `só ${secoes} seções`, 'Divida o artigo em pelo menos 4 seções com subtítulo ##.');
  if (media > 80) r.tirar(1, 'parágrafos longos em média', 'Use parágrafos mais curtos, com uma ideia cada.');
  return r.fim();
}

function bloqueiosRobots(robots) {
  const bloqueados = new Set();
  let agentes = [];
  let lendoAgentes = false;
  for (const bruta of robots.split(/\r?\n/)) {
    const linha = bruta.replace(/#.*/, '').trim();
    if (!linha) continue;
    const i = linha.indexOf(':');
    const chave = linha.slice(0, i).trim().toLowerCase();
    const valor = linha.slice(i + 1).trim();
    if (chave === 'user-agent') {
      if (!lendoAgentes) agentes = [];
      agentes.push(valor.toLowerCase());
      lendoAgentes = true;
    } else {
      lendoAgentes = false;
      if (chave === 'disallow' && valor === '/') agentes.forEach((a) => bloqueados.add(a));
    }
  }
  return ROBOS.filter((b) => bloqueados.has(b));
}

function medirFrescor({ corpo, robots }) {
  const r = regua();
  const datas = (textoPuro(corpo).match(DATA) ?? []).length;
  r.ver(`${datas} data(s) explícita(s) no texto`);
  if (datas === 0) r.tirar(4, 'sem data no texto', 'Diga no texto quando cada dado foi publicado ("em 22 de dezembro de 2026"). IA prefere informação com data.');
  else if (datas === 1) r.tirar(2, 'só 1 data no texto', 'Diga a data dos principais dados no texto.');
  if (robots === null) r.tirar(1, 'robots.txt não encontrado', 'Confira o public/robots.txt.');
  else {
    const bloqueados = bloqueiosRobots(robots);
    if (bloqueados.length) r.tirar(5, 'robots bloqueia buscador ou IA', `O robots.txt bloqueia ${bloqueados.join(', ')}. Sem acesso, o buscador ou a IA não lê o artigo. Fale com o Thiago.`);
    if (bloqueados.some((b) => ROBOS_ESSENCIAIS.includes(b))) r.eliminar(['seo', 'geo'], `o robots.txt bloqueia ${bloqueados.join(', ')}`);
    if (!/^sitemap:/im.test(robots)) r.tirar(1, 'robots sem sitemap', 'Inclua a linha Sitemap no robots.txt.');
  }
  return r.fim();
}

// ---------------------------------------------------------------- juntando

/**
 * Mede os critérios objetivos de um artigo. larguraCapa em pixels (null se a capa não existe),
 * html é a página gerada pelo build (null se não houver) e robots o conteúdo do robots.txt.
 */
export function medirArtigo({ slug, fm, corpo, publicados, larguraCapa = null, html = null, robots = null }) {
  const chave = normalizar(campo(fm, 'palavraChave') ?? '');
  const bs = blocos(corpo);
  const palavras = contarPalavras(corpo);
  const itens = itensDeTexto(bs);
  const todasFrases = itens.flatMap((i) => frases(textoPuro(i)));
  const longas = todasFrases.filter((f) => contarPalavras(f) > LIMITE.palavrasPorFrase).length;
  const metricas = {
    palavras,
    flesch: fleschPt(itens),
    frasesLongas: todasFrases.length ? Math.round((longas / todasFrases.length) * 100) : 0,
    palavrasPrimeiroParagrafo: contarPalavras(textoPuro(primeiroParagrafo(corpo))),
  };
  const dados = medirDadosComFonte({ bs, palavras });
  const nDados = Number(dados.observacoes.find((o) => /trecho\(s\) com dado/.test(o))?.match(/^\d+/)?.[0] ?? 0);
  return {
    metricas,
    titulo: medirTitulo({ fm, chave }),
    descricao: medirDescricao({ fm, chave }),
    palavraChave: medirPalavraChave({ slug, fm, corpo, chave, palavras }),
    legibilidade: medirLegibilidade({ corpo, bs, metricas }),
    links: medirLinks({ slug, fm, corpo, publicados, chave }),
    imagens: medirImagens({ fm, corpo, larguraCapa }),
    pagina: medirPagina({ fm, corpo, html }),
    dadosComFonte: dados,
    citacoes: medirCitacoes({ fm, corpo, bs }),
    perguntas: medirPerguntas({ corpo }),
    estrutura: medirEstrutura({ bs, dados: nDados }),
    frescor: medirFrescor({ corpo, robots }),
  };
}

/**
 * Junta os critérios medidos com as notas julgadas ({ id: { nota, motivo, melhorar } }) e calcula as
 * notas de SEO e de GEO: média ponderada pelos pesos, sem os critérios que não puderam ser medidos.
 */
export function calcularNotas(medidos, julgados = {}) {
  const faltam = [];
  const invalidos = [];
  const criterios = [];
  for (const [grupo, lista] of Object.entries(CRITERIOS)) {
    for (const c of lista) {
      if (c.tipo === 'medido') {
        criterios.push({ grupo, ...c, ...medidos[c.id] });
        continue;
      }
      const j = julgados[c.id];
      if (!j || typeof j.nota !== 'number' || Number.isNaN(j.nota)) faltam.push(c.id);
      else if (j.nota < 0 || j.nota > 10) invalidos.push(c.id);
      else criterios.push({ grupo, ...c, nota: j.nota, observacoes: [j.motivo].filter(Boolean), melhorar: [j.melhorar].filter(Boolean) });
    }
  }
  if (faltam.length) throw new Error(`Faltam as notas dos critérios julgados ${faltam.join(', ')}.`);
  if (invalidos.length) throw new Error(`Nota fora de 0 a 10 nos critérios ${invalidos.join(', ')}.`);

  const eliminatorias = criterios.filter((c) => c.eliminatoria).map((c) => c.eliminatoria);
  const notas = {};
  for (const grupo of Object.keys(CRITERIOS)) {
    const cs = criterios.filter((c) => c.grupo === grupo && c.nota !== null);
    const peso = cs.reduce((s, c) => s + c.peso, 0);
    notas[grupo] = Math.round((cs.reduce((s, c) => s + c.peso * c.nota, 0) / peso) * 10) / 10;
    // Falha eliminatória (página fora da busca ou das respostas de IA) limita a nota, por melhor que seja o texto.
    if (eliminatorias.some((e) => e.grupos.includes(grupo))) notas[grupo] = Math.min(notas[grupo], TETO_ELIMINATORIA);
    // Ganho: quantos pontos a nota da frente subiria com este critério em 10, com duas casas.
    for (const c of cs) c.ganho = Math.round(((10 - c.nota) * c.peso * 100) / peso) / 100;
  }
  const prioridades = criterios
    .filter((c) => c.nota !== null && c.nota < 10)
    .sort((a, b) => b.ganho - a.ganho)
    .slice(0, 5);
  return { seo: notas.seo, geo: notas.geo, aprovado: notas.seo >= NOTA_MINIMA && notas.geo >= NOTA_MINIMA, eliminatorias, criterios, prioridades };
}

export const formatarNota = (n) => (Math.round(n * 10) / 10).toFixed(1).replace('.', ',');

/** Linha que vai no Resumo do pull request e, por ele, no e-mail de aprovação. */
export function linhaResumo({ seo, geo }) {
  return `Nota de SEO ${formatarNota(seo)} e de GEO ${formatarNota(geo)}, numa escala de 0 a 10. ${TEXTO_NOTA}`;
}

const celula = (t) => String(t).replace(/\|/g, '/').replace(/\s+/g, ' ').trim();

/** Relatório em Markdown para a seção "## Nota de SEO e GEO" do pull request. */
export function relatorio(r) {
  const linhas = [`**Nota de SEO ${formatarNota(r.seo)} e de GEO ${formatarNota(r.geo)}** (de 0 a 10, mínimo para enviar ${formatarNota(NOTA_MINIMA)})`, '', TEXTO_NOTA, ''];
  for (const e of r.eliminatorias ?? [])
    linhas.push(`**Falha grave.** A nota de ${e.grupos.map((g) => g.toUpperCase()).join(' e de ')} ficou limitada a ${formatarNota(TETO_ELIMINATORIA)} porque ${e.motivo}.`, '');
  for (const [grupo, titulo] of [
    ['seo', 'SEO'],
    ['geo', 'GEO'],
  ]) {
    linhas.push(`### ${titulo}`, '', '| Critério | Peso | Nota | Observações |', '| --- | --- | --- | --- |');
    for (const c of r.criterios.filter((x) => x.grupo === grupo)) {
      const nome = `${c.nome}${c.tipo === 'julgado' ? ' (julgado)' : ''}`;
      const nota = c.nota === null ? 'não medido' : formatarNota(c.nota);
      linhas.push(`| ${celula(nome)} | ${c.peso} | ${nota} | ${celula([...(c.observacoes ?? [])].join(', ') || '-')} |`);
    }
    linhas.push('');
  }
  linhas.push('### Onde a nota mais subiria', '');
  if (!r.prioridades.length) linhas.push('Nada a melhorar nos critérios avaliados.');
  r.prioridades.forEach((c, i) => {
    const conselho = (c.melhorar ?? []).join(' ') || 'Veja as observações.';
    linhas.push(`${i + 1}. ${c.nome} (até +${formatarNota(c.ganho)} na nota de ${c.grupo.toUpperCase()}). ${conselho}`);
  });
  return linhas.join('\n');
}

// ---------------------------------------------------------------- linha de comando

const DIR = 'src/content/blog';

async function larguraDaCapa(fm) {
  const capa = campo(fm, 'cover');
  if (!capa) return null;
  const caminho = join(DIR, capa);
  if (!existsSync(caminho)) return null;
  const { default: sharp } = await import('sharp');
  return (await sharp(readFileSync(caminho)).metadata()).width ?? null;
}

/** Slug, arquivo das notas julgadas (ou "-" para ler da entrada) e --json. */
export function lerArgumentos(argv) {
  const iJ = argv.indexOf('--julgamento');
  const julgamento = iJ >= 0 ? (argv[iJ + 1] ?? null) : null;
  const slug = argv.find((a, i) => !a.startsWith('--') && !(iJ >= 0 && i === iJ + 1)) ?? null;
  return { slug, julgamento, json: argv.includes('--json') };
}

async function main(argv) {
  const { slug, julgamento: fonteJ, json } = lerArgumentos(argv);
  if (!slug) throw new Error('Informe o slug do artigo: npm run avaliar -- <slug>');
  const arquivo = join(DIR, `${slug}.md`);
  if (!existsSync(arquivo)) throw new Error(`Não achei ${arquivo}.`);
  const artigo = lerArtigo(readFileSync(arquivo, 'utf8'));
  if (!artigo) throw new Error(`Frontmatter não encontrado em ${arquivo}.`);

  const publicados = new Set(
    readdirSync(DIR)
      .filter((f) => f.endsWith('.md'))
      .filter((f) => campo(lerArtigo(readFileSync(join(DIR, f), 'utf8'))?.fm ?? '', 'draft') !== 'true')
      .map((f) => f.replace(/\.md$/, '')),
  );
  const paginaGerada = join('dist', 'blog', slug, 'index.html');
  const medidos = medirArtigo({
    slug,
    ...artigo,
    publicados,
    larguraCapa: await larguraDaCapa(artigo.fm),
    html: existsSync(paginaGerada) ? readFileSync(paginaGerada, 'utf8') : null,
    robots: existsSync('public/robots.txt') ? readFileSync('public/robots.txt', 'utf8') : null,
  });

  if (!fonteJ) {
    if (json) return console.log(JSON.stringify(medidos, null, 2));
    console.log(`Critérios medidos de ${slug}\n`);
    for (const c of [...CRITERIOS.seo, ...CRITERIOS.geo].filter((x) => x.tipo === 'medido')) {
      const m = medidos[c.id];
      console.log(`${m.nota === null ? ' -- ' : formatarNota(m.nota).padStart(4)}  ${c.nome} (peso ${c.peso})  ${m.observacoes.join(', ')}`);
      for (const conselho of m.melhorar) console.log(`        melhorar: ${conselho}`);
    }
    const { palavras, flesch, frasesLongas, palavrasPrimeiroParagrafo } = medidos.metricas;
    console.log(`\n${palavras} palavras, Flesch ${flesch === null ? '-' : formatarNota(flesch)}, ${frasesLongas}% de frases longas, primeiro parágrafo com ${palavrasPrimeiroParagrafo} palavras.`);
    const julgar = [...CRITERIOS.seo, ...CRITERIOS.geo].filter((x) => x.tipo === 'julgado');
    console.log(`\nAgora dê as notas julgadas (réguas em .claude/skills/avaliar-seo-geo/references/rubrica.md) e rode com --julgamento:`);
    console.log(JSON.stringify(Object.fromEntries(julgar.map((c) => [c.id, { nota: 0, motivo: '', melhorar: '' }])), null, 2));
    return;
  }

  const julgados = JSON.parse(readFileSync(fonteJ === '-' ? 0 : fonteJ, 'utf8'));
  const resultado = calcularNotas(medidos, julgados);
  if (json) return console.log(JSON.stringify({ ...resultado, resumo: linhaResumo(resultado) }, null, 2));
  console.log(relatorio(resultado));
  console.log(`\nLinha para o Resumo:\n${linhaResumo(resultado)}`);
  console.log(
    resultado.aprovado
      ? `\nAs duas notas estão em ${formatarNota(NOTA_MINIMA)} ou mais.`
      : `\nAbaixo de ${formatarNota(NOTA_MINIMA)}. Melhore os pontos de "Onde a nota mais subiria" e avalie de novo.`,
  );
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  main(process.argv.slice(2)).catch((erro) => {
    console.error(erro.message ?? erro);
    process.exitCode = 1;
  });
