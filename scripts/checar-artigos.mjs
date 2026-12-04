// Confere as regras editoriais que o schema do Astro não alcança (o corpo do texto).
// Roda antes de todo build: um artigo publicado fora do padrão derruba o build
// e não chega ao ar. Rascunhos (draft: true) só geram aviso.
//
// Uso: npm run checar            (todos os artigos)
//      npm run checar -- <slug>  (só os slugs informados)

import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const MIN_PALAVRAS = 1500;
const DIR = 'src/content/blog';

const so = process.argv.slice(2);
const arquivos = readdirSync(DIR)
  .filter((f) => f.endsWith('.md'))
  .filter((f) => so.length === 0 || so.includes(f.replace(/\.md$/, '')));

// Lê só os campos simples do frontmatter que interessam aqui.
function campo(fm, nome) {
  const m = fm.match(new RegExp(`^${nome}:\\s*(.*)$`, 'm'));
  if (!m) return undefined;
  return m[1].trim().replace(/^["']|["']$/g, '');
}

// Palavras que o leitor vê: sem HTML, sem URLs de links e imagens, sem marcação.
function contarPalavras(corpo) {
  const texto = corpo
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\]\([^)]*\)/g, ']');
  return (texto.match(/[\p{L}\p{N}]+(?:[-'’.,/][\p{L}\p{N}]+)*/gu) ?? []).length;
}

let erros = 0;
const linhas = [];

for (const arquivo of arquivos) {
  const bruto = readFileSync(join(DIR, arquivo), 'utf8').replace(/\r\n/g, '\n');
  const m = bruto.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (!m) {
    console.error(`✗ ${arquivo}: frontmatter não encontrado.`);
    erros++;
    continue;
  }
  const [, fm, corpo] = m;
  const rascunho = campo(fm, 'draft') === 'true';
  const problemas = [];

  const palavras = contarPalavras(corpo);
  if (palavras < MIN_PALAVRAS) problemas.push(`${palavras} palavras no corpo (mínimo ${MIN_PALAVRAS})`);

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

  const status = problemas.length === 0 ? 'ok' : rascunho ? 'aviso (rascunho)' : 'ERRO';
  if (problemas.length && !rascunho) erros += problemas.length;
  linhas.push({ arquivo, palavras, status, problemas });
}

for (const { arquivo, palavras, status, problemas } of linhas) {
  console.log(`${status === 'ok' ? '✓' : status === 'ERRO' ? '✗' : '!'} ${String(palavras).padStart(5)} palavras  ${arquivo}`);
  for (const p of problemas) console.log(`      ${p}`);
}

if (erros) {
  console.error(`\n${erros} problema(s) em artigos publicados. Corrija antes do build (regras na skill produzir-artigo).`);
  process.exit(1);
}
console.log(`\nArtigos dentro do padrão editorial (mínimo de ${MIN_PALAVRAS} palavras).`);
