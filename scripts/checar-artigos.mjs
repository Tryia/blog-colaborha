// Confere as regras editoriais que o schema do Astro não alcança (o corpo do texto).
// Roda antes de todo build: um artigo publicado fora do padrão derruba o build
// e não chega ao ar. Rascunhos (draft: true) só geram aviso.
// Artigo com pubDate a partir de DATA_PADRAO segue também o padrão de 2026-12-22: até 2.500
// palavras, palavra-chave, de 3 a 5 perguntas frequentes e imagens com a marca da ColaboRHa.
// Spec: docs/superpowers/specs/2026-12-21-ajuste-padrao-marca-design.md
//
// Uso: npm run checar            (todos os artigos)
//      npm run checar -- <slug>  (só os slugs informados)

import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { readFaq } from '../src/lib/faq.mjs';
import { temMarca } from './marcar-imagem.mjs';

export const DATA_PADRAO = '2026-12-22';

const DIR = 'src/content/blog';
const MIN_PALAVRAS = 1500;
const MAX_PALAVRAS = 2500; // só no padrão novo
const PERGUNTAS = { min: 3, max: 5 }; // só no padrão novo
const MIN_LINKS = 2;
const MAX_LINKS = 5;

/**
 * Separa frontmatter e corpo. Tão tolerante quanto o Astro: aceita CRLF, BOM, linhas em branco
 * antes, espaço depois do --- e arquivo que termina no --- de fechamento.
 */
export function lerArtigo(bruto) {
  const texto = bruto.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n');
  const m = texto.match(/^\s*---[ \t]*\n([\s\S]*?)\n---[ \t]*(?:\n|$)([\s\S]*)$/);
  return m ? { fm: m[1], corpo: m[2] } : null;
}

/** Valor de um campo simples do frontmatter, sem aspas. */
export function campo(fm, nome) {
  const m = fm.match(new RegExp(`^${nome}:\\s*(.*)$`, 'm'));
  if (!m) return undefined;
  return m[1].trim().replace(/^["']|["']$/g, '');
}

/** Palavras que o leitor vê: sem HTML, sem URLs de links e imagens, sem marcação. */
export function contarPalavras(corpo) {
  const texto = corpo
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\]\([^)]*\)/g, ']');
  return (texto.match(/[\p{L}\p{N}]+(?:[-'’.,/][\p{L}\p{N}]+)*/gu) ?? []).length;
}

/** Artigo do padrão novo: pubDate a partir de DATA_PADRAO. */
export function ehPadraoNovo(fm) {
  return (campo(fm, 'pubDate') ?? '').slice(0, 10) >= DATA_PADRAO;
}

// Para comparar a palavra-chave: sem marcação, sem acento, minúsculas e espaços simples.
function normalizar(texto) {
  return texto
    .replace(/\]\([^)]*\)/g, ']')
    .replace(/[*_`[\]]/g, '')
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

/** Primeiro bloco de texto corrido do corpo (pula subtítulos, imagens, HTML, citações e tabelas). */
function primeiroParagrafo(corpo) {
  return (
    corpo
      .replace(/<!--[\s\S]*?-->/g, ' ')
      .split(/\n\s*\n/)
      .map((b) => b.trim())
      .find((b) => b && !/^(#|!\[|<|>|\|)/.test(b)) ?? ''
  );
}

/** Checagens do padrão novo: palavra-chave, perguntas frequentes e marca nas imagens. */
function conferirPadraoNovo({ fm, corpo, imagensSemMarca }) {
  const problemas = [];

  const original = campo(fm, 'palavraChave') ?? '';
  const chave = normalizar(original);
  if (!chave) problemas.push('falta palavraChave (palavra-chave do artigo)');
  else {
    const tem = (texto) => normalizar(texto ?? '').includes(chave);
    if (!tem(campo(fm, 'title')) && !tem(campo(fm, 'seoTitle')))
      problemas.push(`palavra-chave "${original}" ausente do title e do seoTitle`);
    if (!tem(campo(fm, 'description'))) problemas.push(`palavra-chave "${original}" ausente da description`);
    if (!tem(primeiroParagrafo(corpo))) problemas.push(`palavra-chave "${original}" ausente do primeiro parágrafo`);
    const subtitulos = corpo.split('\n').filter((l) => /^##\s/.test(l));
    if (!subtitulos.some(tem)) problemas.push(`palavra-chave "${original}" ausente de todos os subtítulos ##`);
  }

  const perguntas = readFaq(corpo);
  if (perguntas.length < PERGUNTAS.min || perguntas.length > PERGUNTAS.max)
    problemas.push(`${perguntas.length} perguntas frequentes (de ${PERGUNTAS.min} a ${PERGUNTAS.max})`);
  for (const { question, answer } of perguntas) {
    if (!question.endsWith('?')) problemas.push(`pergunta frequente sem "?" no fim: "${question}"`);
    if (!answer) problemas.push(`pergunta frequente sem resposta: "${question}"`);
  }

  for (const imagem of imagensSemMarca)
    problemas.push(`imagem sem a marca da ColaboRHa: ${imagem} (rode npm run marcar -- <arquivo da imagem>)`);

  return problemas;
}

/** Problemas do artigo em português; vazio quando está no padrão. */
export function conferirArtigo({ slug, fm, corpo, publicados, imagensSemMarca = [] }) {
  const problemas = [];
  const novo = ehPadraoNovo(fm);

  const palavras = contarPalavras(corpo);
  if (palavras < MIN_PALAVRAS) problemas.push(`${palavras} palavras no corpo (mínimo ${MIN_PALAVRAS})`);
  else if (novo && palavras > MAX_PALAVRAS) problemas.push(`${palavras} palavras no corpo (máximo ${MAX_PALAVRAS})`);

  const title = campo(fm, 'title') ?? '';
  const seoTitle = campo(fm, 'seoTitle');
  if (title.length > 60 && !seoTitle) problemas.push(`title com ${title.length} caracteres e sem seoTitle (até 60)`);

  const description = campo(fm, 'description') ?? '';
  if (description.length < 120 || description.length > 160)
    problemas.push(`description com ${description.length} caracteres (de 120 a 160)`);

  // Travessão só é aceito dentro de citação (linha começando com ">").
  const travessoes = [fm, ...corpo.split('\n').filter((l) => !l.trimStart().startsWith('>'))]
    .join('\n')
    .split('\n')
    .filter((l) => l.includes('—'));
  if (travessoes.length) problemas.push(`${travessoes.length} linha(s) com travessão (—) fora de citação`);

  if (!/^## Perguntas frequentes\s*$/m.test(corpo)) problemas.push('falta a seção "## Perguntas frequentes"');

  // Links internos: mínimo de 2 (ou todos os outros publicados, se houver menos), máximo de 5,
  // e nenhum link para artigo inexistente ou em rascunho.
  const alvos = [...new Set([...corpo.matchAll(/\]\(\/blog\/([a-z0-9-]+)\/?(?:#[^)]*)?\)/g)].map((x) => x[1]))].filter((s) => s !== slug);
  const quebrados = alvos.filter((s) => !publicados.has(s));
  if (quebrados.length) problemas.push(`link interno para artigo inexistente ou em rascunho: ${quebrados.join(', ')}`);
  const outros = [...publicados].filter((s) => s !== slug).length;
  const minimo = Math.min(MIN_LINKS, outros);
  const validos = alvos.length - quebrados.length;
  if (validos < minimo) problemas.push(`${validos} link(s) interno(s) para outros artigos (mínimo ${minimo})`);
  if (validos > MAX_LINKS) problemas.push(`${validos} links internos para outros artigos (máximo ${MAX_LINKS})`);

  if (novo) problemas.push(...conferirPadraoNovo({ fm, corpo, imagensSemMarca }));

  return problemas;
}

/**
 * Imagens locais do artigo (capa e imagens do corpo) que ainda não têm a marca da ColaboRHa, como
 * estão escritas no artigo. Imagem externa (http) fica de fora. Imagem que não existe também,
 * porque o build do Astro já para com um erro claro nesse caso.
 */
export async function procurarImagensSemMarca({ fm, corpo, dir = DIR }) {
  const caminhos = [
    campo(fm, 'cover'),
    ...[...corpo.matchAll(/!\[[^\]]*\]\(\s*<?([^)\s>]+)>?(?:\s+["'][^)]*)?\)/g)].map((m) => m[1]),
  ].filter((c) => c && !/^[a-z]+:\/\//i.test(c));

  const semMarca = [];
  for (const caminho of new Set(caminhos)) {
    const arquivo = caminho.startsWith('/') ? join(dir, '..', '..', '..', 'public', caminho) : join(dir, caminho);
    if (existsSync(arquivo) && !(await temMarca(arquivo))) semMarca.push(caminho);
  }
  return semMarca;
}

async function main(slugs) {
  const lidos = readdirSync(DIR)
    .filter((f) => f.endsWith('.md'))
    .map((f) => ({ slug: f.replace(/\.md$/, ''), ...lerArtigo(readFileSync(join(DIR, f), 'utf8')) }));
  const publicados = new Set(lidos.filter((a) => a.fm && campo(a.fm, 'draft') !== 'true').map((a) => a.slug));

  let erros = 0;
  for (const a of lidos.filter((x) => slugs.length === 0 || slugs.includes(x.slug))) {
    if (!a.fm) {
      console.error(`✗ ${a.slug}.md: frontmatter não encontrado.`);
      erros++;
      continue;
    }
    // A marca nas imagens só é exigida no padrão novo, então só nele as imagens são lidas.
    const imagensSemMarca = ehPadraoNovo(a.fm) ? await procurarImagensSemMarca(a) : [];
    const problemas = conferirArtigo({ ...a, publicados, imagensSemMarca });
    const rascunho = campo(a.fm, 'draft') === 'true';
    const status = problemas.length === 0 ? 'ok' : rascunho ? 'aviso' : 'erro';
    if (status === 'erro') erros += problemas.length;
    console.log(`${{ ok: '✓', aviso: '!', erro: '✗' }[status]} ${String(contarPalavras(a.corpo)).padStart(5)} palavras  ${a.slug}.md`);
    for (const p of problemas) console.log(`      ${p}`);
  }

  if (erros) {
    console.error(`\n${erros} problema(s) em artigos publicados. Corrija antes do build (regras na skill produzir-artigo).`);
    process.exitCode = 1;
    return;
  }
  console.log(`\nArtigos dentro do padrão editorial (mínimo de ${MIN_PALAVRAS} palavras; padrão de ${DATA_PADRAO} a partir dessa data).`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  main(process.argv.slice(2)).catch((erro) => {
    console.error(erro);
    process.exitCode = 1;
  });
