import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, rmSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import sharp from 'sharp';
import { marcarImagem, temMarca, caixaDoLogo } from './marcar-imagem.mjs';

// Cortes centralizados que o blog usa (fixos aqui, independentes das constantes do script):
// 1200 x 630 no topo do artigo e no compartilhamento, 16:9 nos cards e 3:2 no destaque da página inicial.
const CORTES_DO_BLOG = [1200 / 630, 16 / 9, 3 / 2];

const CENTRO = { left: 700, top: 400, width: 200, height: 200 };

let pasta;
let CANTO;
before(async () => {
  pasta = mkdtempSync(join(tmpdir(), 'marca-'));
  CANTO = await caixaDoLogo(1600, 1000);
});
after(() => rmSync(pasta, { recursive: true, force: true }));

async function criar(nome, cor, formato = 'jpeg', largura = 1600, altura = 1000) {
  const arquivo = join(pasta, nome);
  await sharp({ create: { width: largura, height: altura, channels: 3, background: cor } })
    .toFormat(formato)
    .toFile(arquivo);
  return arquivo;
}

// Média dos canais RGB (0 a 255) de uma região. Lê do buffer para não pegar cache do sharp.
// O stats() do sharp mede a imagem de entrada e ignora o extract(), por isso o recorte vai antes para um buffer.
async function media(arquivo, regiao) {
  const recorte = await sharp(readFileSync(arquivo)).extract(regiao).png().toBuffer();
  const { channels } = await sharp(recorte).stats();
  return channels.slice(0, 3).reduce((soma, c) => soma + c.mean, 0) / 3;
}

test('o logo fica discreto: até 16% da largura e no canto inferior direito', () => {
  assert.ok(CANTO.width <= 1600 * 0.16, `logo com ${CANTO.width} px`);
  assert.ok(CANTO.left > 1600 / 2 && CANTO.top > 1000 / 2, 'logo fora do canto inferior direito');
});

test('marca imagem clara com o logo colorido', async () => {
  const arquivo = await criar('clara.jpg', { r: 240, g: 240, b: 240 });
  const antes = { canto: await media(arquivo, CANTO), centro: await media(arquivo, CENTRO) };
  const { escuro } = await marcarImagem(arquivo);
  assert.equal(escuro, false);
  assert.ok((await media(arquivo, CANTO)) < antes.canto - 10, 'o canto deveria ficar mais escuro');
  assert.ok(Math.abs((await media(arquivo, CENTRO)) - antes.centro) < 2, 'o centro deveria ficar igual');
  assert.equal(await temMarca(arquivo), true);
});

test('marca imagem escura com o logo branco', async () => {
  const arquivo = await criar('escura.jpg', { r: 20, g: 30, b: 40 });
  const antes = await media(arquivo, CANTO);
  const { escuro } = await marcarImagem(arquivo);
  assert.equal(escuro, true);
  assert.ok((await media(arquivo, CANTO)) > antes + 10, 'o canto deveria ficar mais claro');
  assert.equal(await temMarca(arquivo), true);
});

test('usa o logo branco quando só o canto é escuro', async () => {
  const arquivo = join(pasta, 'canto-escuro.jpg');
  const escuroNoCanto = await sharp({ create: { width: 600, height: 350, channels: 3, background: { r: 15, g: 15, b: 20 } } })
    .png()
    .toBuffer();
  await sharp({ create: { width: 1600, height: 1000, channels: 3, background: { r: 245, g: 245, b: 245 } } })
    .composite([{ input: escuroNoCanto, left: 1000, top: 650 }])
    .jpeg()
    .toFile(arquivo);
  const antes = await media(arquivo, CANTO);
  const { escuro } = await marcarImagem(arquivo);
  assert.equal(escuro, true);
  assert.ok((await media(arquivo, CANTO)) > antes + 10, 'o canto deveria ficar mais claro');
});

test('recusa marcar duas vezes', async () => {
  const arquivo = await criar('duas.jpg', { r: 200, g: 210, b: 220 });
  await marcarImagem(arquivo);
  const marcada = readFileSync(arquivo);
  await assert.rejects(marcarImagem(arquivo), /já tem a marca/);
  assert.ok(readFileSync(arquivo).equals(marcada), 'o arquivo não deveria mudar');
});

test('temMarca é falso em imagem sem marca', async () => {
  assert.equal(await temMarca(await criar('sem.jpg', { r: 120, g: 120, b: 120 })), false);
});

test('funciona em WebP', async () => {
  const arquivo = await criar('foto.webp', { r: 235, g: 240, b: 245 }, 'webp');
  const antes = await media(arquivo, CANTO);
  await marcarImagem(arquivo);
  assert.equal((await sharp(readFileSync(arquivo)).metadata()).format, 'webp');
  assert.ok((await media(arquivo, CANTO)) < antes - 10);
  assert.equal(await temMarca(arquivo), true);
});

test('a conferência acha as imagens locais sem marca do artigo (capa e corpo)', async () => {
  const { procurarImagensSemMarca } = await import('./checar-artigos.mjs');
  const raiz = mkdtempSync(join(tmpdir(), 'artigo-'));
  try {
    const dir = join(raiz, 'src', 'content', 'blog');
    mkdirSync(dir, { recursive: true });
    mkdirSync(join(raiz, 'src', 'assets', 'blog'), { recursive: true });
    const capa = join(raiz, 'src', 'assets', 'blog', 'capa.jpg');
    const corpoImg = join(raiz, 'src', 'assets', 'blog', 'grafico.webp');
    for (const [arquivo, formato] of [[capa, 'jpeg'], [corpoImg, 'webp']])
      await sharp({ create: { width: 1600, height: 1000, channels: 3, background: { r: 230, g: 230, b: 230 } } })
        .toFormat(formato)
        .toFile(arquivo);
    await marcarImagem(capa);

    const fm = 'pubDate: 2026-12-22\ncover: ../../assets/blog/capa.jpg';
    const corpo = 'Texto.\n\n![Gráfico](../../assets/blog/grafico.webp "título")\n\n![Externa](https://exemplo.com/x.jpg)\n\n![Sumiu](../../assets/blog/nao-existe.jpg)\n';
    assert.deepEqual(await procurarImagensSemMarca({ fm, corpo, dir }), ['../../assets/blog/grafico.webp']);

    await marcarImagem(corpoImg);
    assert.deepEqual(await procurarImagensSemMarca({ fm, corpo, dir }), []);
  } finally {
    rmSync(raiz, { recursive: true, force: true });
  }
});

// O logo precisa aparecer inteiro em todos os cortes centralizados que o blog usa: do mais baixo
// (1200 x 630, topo do artigo e compartilhamento) ao mais estreito (3:2, destaque da página inicial).
async function logoVisivelEmTodosOsCortes(largura, altura) {
  const arquivo = await criar(`proporcao-${largura}x${altura}.jpg`, { r: 240, g: 240, b: 240 }, 'jpeg', largura, altura);
  await marcarImagem(arquivo);
  const pixels = await sharp(readFileSync(arquivo)).raw().toBuffer({ resolveWithObject: true });
  // Menor valor de pixel de uma região: qualquer traço do logo (azul ou verde) derruba o mínimo.
  const minimo = (r) => {
    let m = 255;
    for (let y = r.top; y < r.top + r.height; y++)
      for (let x = r.left; x < r.left + r.width; x++)
        for (let c = 0; c < 3; c++) m = Math.min(m, pixels.data[(y * pixels.info.width + x) * 3 + c]);
    return m;
  };
  for (const proporcao of CORTES_DO_BLOG) {
    const sw = Math.min(largura, Math.round(altura * proporcao));
    const sh = Math.min(altura, Math.round(largura / proporcao));
    const left = Math.round((largura - sw) / 2);
    const top = Math.round((altura - sh) / 2);
    const fora = [];
    if (left > 0) fora.push({ left: left + sw, top: 0, width: largura - left - sw, height: altura });
    if (top > 0) fora.push({ left: 0, top: top + sh, width: largura, height: altura - top - sh });
    for (const r of fora) assert.ok(minimo(r) > 225, `pedaço do logo fora do corte ${proporcao.toFixed(2)}`);
  }
  const caixa = await caixaDoLogo(largura, altura);
  assert.ok(minimo(caixa) < 200, 'o logo deveria estar na caixa calculada');
}

test('capa 16:10: o logo aparece inteiro em todos os cortes do blog', async () => {
  await logoVisivelEmTodosOsCortes(1600, 1000);
});

test('capa 16:9: o logo aparece inteiro em todos os cortes do blog', async () => {
  await logoVisivelEmTodosOsCortes(1920, 1080);
});

test('capa 4:3: o logo aparece inteiro em todos os cortes do blog', async () => {
  await logoVisivelEmTodosOsCortes(1600, 1200);
});

test('capa do Pixabay (1280 x 853): o logo aparece inteiro em todos os cortes do blog', async () => {
  await logoVisivelEmTodosOsCortes(1280, 853);
});

test('recusa formato que não guarda a marca (GIF, TIFF) e deixa o arquivo como estava', async () => {
  for (const formato of ['gif', 'tiff']) {
    const arquivo = await criar(`foto.${formato}`, { r: 200, g: 200, b: 200 }, formato);
    const antes = readFileSync(arquivo);
    await assert.rejects(marcarImagem(arquivo), /formato .* não aceito.*JPEG, PNG ou WebP/);
    assert.ok(readFileSync(arquivo).equals(antes), `o ${formato} não deveria mudar`);
  }
});

test('funciona em PNG', async () => {
  const arquivo = await criar('foto.png', { r: 235, g: 240, b: 245 }, 'png');
  await marcarImagem(arquivo);
  assert.equal(await temMarca(arquivo), true);
});
