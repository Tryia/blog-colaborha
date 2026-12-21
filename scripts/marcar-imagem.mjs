// Grava o logo da ColaboRHa, discreto, no canto inferior direito de uma imagem de artigo.
// Em canto escuro usa a versão branca do logo. A imagem marcada leva "colaborha-marca" no EXIF
// (ImageDescription), que a conferência lê para saber que a marca está lá e que o script
// usa para recusar marcar a mesma imagem duas vezes.
// Mesmo fluxo do Blog Tryia (docs/superpowers/specs/2026-12-21-ajuste-padrao-marca-design.md).
//
// Uso: npm run marcar -- src/assets/blog/<arquivo>.jpg [outros arquivos]

import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import sharp from 'sharp';

const LOGO = fileURLToPath(new URL('../src/assets/marca-colaborha.png', import.meta.url));
const MARCA = 'colaborha-marca';

// O blog corta a capa de jeitos diferentes, sempre centralizado: 1200 x 630 no topo do artigo e na
// imagem de compartilhamento (o corte mais baixo), 16:9 nos cards e cerca de 3:2 no destaque da
// página inicial no computador (o corte mais estreito). O logo vai no canto inferior direito da
// área que aparece em todos eles, para não ser cortado.
export const PROPORCAO_MAIS_LARGA = 1200 / 630;
export const PROPORCAO_MAIS_ESTREITA = 3 / 2;
export const LARGURA = 0.16; // do logo, em relação à largura da área visível
export const MARGEM = 0.04; // até a borda da área visível, em relação à largura dela
const OPACIDADE = 0.85;
const LIMITE_ESCURO = 0.45; // luminância média do canto abaixo disso pede o logo branco

// Só formatos que guardam o EXIF da marca e que o blog usa. GIF e TIFF perdem a marca, e o AVIF
// aparece no sharp como heif: o script recusa, com mensagem clara, em vez de marcar pela metade.
const QUALIDADE = { jpeg: { quality: 88, mozjpeg: true }, png: {}, webp: { quality: 85 } };

// Lê do buffer, e não do caminho, porque o sharp guarda em cache o que leu de um arquivo.
const comMarca = (meta) => Boolean(meta.exif && meta.exif.includes(MARCA));

/** A imagem já tem a marca da ColaboRHa? */
export async function temMarca(arquivo) {
  return comMarca(await sharp(readFileSync(arquivo)).metadata());
}

/** Caixa do logo (left, top, width, height) numa imagem de largura w e altura h. */
export async function caixaDoLogo(w, h) {
  const { width: lw, height: lh } = await sharp(LOGO).metadata();
  const larguraArea = Math.min(w, Math.round(h * PROPORCAO_MAIS_ESTREITA));
  const alturaArea = Math.min(h, Math.round(w / PROPORCAO_MAIS_LARGA));
  const fimX = Math.round((w + larguraArea) / 2);
  const fimY = Math.round((h + alturaArea) / 2);
  const width = Math.max(1, Math.round(larguraArea * LARGURA));
  const height = Math.max(1, Math.round((width * lh) / lw));
  const margem = Math.round(larguraArea * MARGEM);
  return { left: Math.max(0, fimX - margem - width), top: Math.max(0, fimY - margem - height), width, height };
}

/** Logo em pixels RGBA na largura e altura pedidas, com a opacidade da marca. Branco mantém só o desenho (alfa). */
async function logo(width, height, branco) {
  const { data, info } = await sharp(LOGO)
    .resize({ width, height, fit: 'fill' })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  for (let i = 0; i < data.length; i += 4) {
    if (branco) data[i] = data[i + 1] = data[i + 2] = 255;
    data[i + 3] = Math.round(data[i + 3] * OPACIDADE);
  }
  return { data, largura: info.width, altura: info.height };
}

/** Grava a marca no próprio arquivo. Lança erro se a imagem já tiver a marca. */
export async function marcarImagem(arquivo) {
  const original = readFileSync(arquivo);
  const meta = await sharp(original).metadata();
  if (comMarca(meta)) throw new Error(`${arquivo} já tem a marca da ColaboRHa`);
  const formato = meta.format === 'jpg' ? 'jpeg' : meta.format;
  if (!QUALIDADE[formato]) throw new Error(`${arquivo}: formato ${meta.format} não aceito. Salve a imagem em JPEG, PNG ou WebP`);

  // Dimensões depois de aplicar a orientação do EXIF (fotos de celular podem vir deitadas).
  const deitada = (meta.orientation ?? 1) >= 5;
  const w = deitada ? meta.height : meta.width;
  const h = deitada ? meta.width : meta.height;
  const caixa = await caixaDoLogo(w, h);

  // Luminância média do canto onde o logo vai ficar. O stats() do sharp ignora o extract(),
  // então a conta é feita nos pixels do recorte.
  const canto = await sharp(original)
    .autoOrient()
    .extract({ left: caixa.left, top: caixa.top, width: Math.min(caixa.width, w - caixa.left), height: Math.min(caixa.height, h - caixa.top) })
    .removeAlpha()
    .toColourspace('srgb')
    .raw()
    .toBuffer();
  let soma = 0;
  for (let i = 0; i < canto.length; i += 3) soma += 0.2126 * canto[i] + 0.7152 * canto[i + 1] + 0.0722 * canto[i + 2];
  const escuro = soma / (canto.length / 3) / 255 < LIMITE_ESCURO;

  const marca = await logo(caixa.width, caixa.height, escuro);
  const saida = await sharp(original)
    .autoOrient()
    .composite([{ input: marca.data, raw: { width: marca.largura, height: marca.altura, channels: 4 }, left: caixa.left, top: caixa.top }])
    .withExif({ IFD0: { ImageDescription: MARCA } })
    .toFormat(formato, QUALIDADE[formato])
    .toBuffer();
  writeFileSync(arquivo, saida);
  return { escuro };
}

async function main(arquivos) {
  if (arquivos.length === 0) {
    console.error('Uso: npm run marcar -- src/assets/blog/<arquivo>.jpg');
    process.exitCode = 1;
    return;
  }
  for (const arquivo of arquivos) {
    try {
      const { escuro } = await marcarImagem(arquivo);
      console.log(`✓ ${arquivo} (logo ${escuro ? 'branco, canto escuro' : 'colorido, canto claro'})`);
    } catch (erro) {
      console.error(`✗ ${erro.message}`);
      process.exitCode = 1;
    }
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main(process.argv.slice(2));
