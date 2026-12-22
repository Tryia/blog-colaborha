// Cliente mínimo da API REST do GitHub para a aprovação de artigos.

import { REPO } from './regras.js';

const API = `https://api.github.com/repos/${REPO}`;

export class ErroGithub extends Error {
  /** `operacao` diz, em português, o que a aprovação tentava fazer ("publicar", "ler o artigo"). */
  constructor(status, mensagem, operacao) {
    super(`GitHub ${status}: ${mensagem}`);
    this.name = 'ErroGithub';
    this.status = status;
    this.operacao = operacao;
  }
}

// Base64 de texto em UTF-8, nos dois sentidos (atob e btoa só lidam com bytes).
function deBase64(b64) {
  const bytes = Uint8Array.from(atob(String(b64).replace(/\s/g, '')), (c) => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}
function paraBase64(texto) {
  let binario = '';
  for (const byte of new TextEncoder().encode(texto)) binario += String.fromCharCode(byte);
  return btoa(binario);
}

const caminhoNaApi = (caminho) => caminho.split('/').map(encodeURIComponent).join('/');

/**
 * @param {{ token: string, fetch: typeof fetch }} opcoes
 */
export function criarGithub({ token, fetch }) {
  async function chamar(caminho, { method = 'GET', accept = 'application/vnd.github+json', corpo, operacao } = {}) {
    const resposta = await fetch(`${API}${caminho}`, {
      method,
      headers: {
        Accept: accept,
        Authorization: `Bearer ${token}`,
        'X-GitHub-Api-Version': '2022-11-28',
        'User-Agent': 'blog-colaborha-aprovacao',
        ...(corpo ? { 'Content-Type': 'application/json' } : {}),
      },
      body: corpo ? JSON.stringify(corpo) : undefined,
    });
    if (!resposta.ok) {
      let mensagem = resposta.statusText;
      try {
        mensagem = (await resposta.json()).message ?? mensagem;
      } catch {}
      throw new ErroGithub(resposta.status, mensagem, operacao);
    }
    return resposta.json();
  }

  return {
    lerPr: (n) => chamar(`/pulls/${n}`, { accept: 'application/vnd.github.html+json', operacao: 'ler o artigo' }),

    async listarArquivos(n) {
      const nomes = [];
      for (let page = 1; ; page++) {
        const lote = await chamar(`/pulls/${n}/files?per_page=100&page=${page}`, { operacao: 'listar os arquivos do artigo' });
        // Arquivo renomeado conta pelos dois nomes: mover um arquivo técnico para a pasta de
        // artigos também é mudança técnica.
        nomes.push(...lote.flatMap((a) => [a.filename, a.previous_filename].filter(Boolean)));
        if (lote.length < 100) return nomes;
      }
    },

    mesclar: (n, sha) => chamar(`/pulls/${n}/merge`, { method: 'PUT', corpo: { merge_method: 'merge', sha }, operacao: 'publicar' }),

    fechar: (n) => chamar(`/pulls/${n}`, { method: 'PATCH', corpo: { state: 'closed' }, operacao: 'descartar' }),

    /** Mensagem de um commit (primeira linha e corpo). */
    async lerCommit(sha) {
      const { commit } = await chamar(`/commits/${encodeURIComponent(sha)}`, { operacao: 'ler o commit' });
      return { message: commit?.message ?? '' };
    },

    /** Texto de um arquivo num ramo; null quando o arquivo não existe. */
    async lerArquivo(caminho, ref) {
      try {
        const arquivo = await chamar(`/contents/${caminhoNaApi(caminho)}?ref=${encodeURIComponent(ref)}`, { operacao: 'ler o pedido de ajuste' });
        return deBase64(arquivo.content);
      } catch (e) {
        if (e instanceof ErroGithub && e.status === 404) return null;
        throw e;
      }
    },

    /** Cria um arquivo num ramo com um commit. O GitHub recusa (422) se o arquivo já existir. */
    async gravarArquivo({ caminho, branch, conteudo, mensagem }) {
      await chamar(`/contents/${caminhoNaApi(caminho)}`, {
        method: 'PUT',
        corpo: { message: mensagem, branch, content: paraBase64(conteudo) },
        operacao: 'gravar o pedido de ajuste',
      });
    },
  };
}
