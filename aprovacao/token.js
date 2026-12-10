// Token do link de aprovação e assinatura do webhook do GitHub.
// Só Web Crypto (crypto.subtle): roda igual no Node e no Cloudflare Workers.

const codificador = new TextEncoder();

async function hmac(segredo, mensagem) {
  const chave = await crypto.subtle.importKey(
    'raw',
    codificador.encode(segredo),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  return new Uint8Array(await crypto.subtle.sign('HMAC', chave, codificador.encode(mensagem)));
}

function base64url(bytes) {
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

const hex = (bytes) => Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');

/** Comparação em tempo constante de duas strings. */
function iguais(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let dif = 0;
  for (let i = 0; i < a.length; i++) dif |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return dif === 0;
}

/** Token do link de aprovação de um PR: HMAC-SHA256(segredo, "pr:<n>") em base64url. */
export async function assinarPr(segredo, pr) {
  return base64url(await hmac(segredo, `pr:${pr}`));
}

export async function conferirToken(segredo, pr, token) {
  if (!token) return false;
  return iguais(await assinarPr(segredo, pr), token);
}

/** Valor do cabeçalho X-Hub-Signature-256 para um corpo. */
export async function assinarWebhook(segredo, corpo) {
  return `sha256=${hex(await hmac(segredo, corpo))}`;
}

export async function webhookValido(segredo, corpo, cabecalho) {
  if (!cabecalho) return false;
  return iguais(await assinarWebhook(segredo, corpo), cabecalho);
}
