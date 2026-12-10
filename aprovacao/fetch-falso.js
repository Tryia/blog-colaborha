// Só para os testes: um fetch que registra as chamadas e devolve respostas preparadas.

/**
 * @param {(chamada: {url: string, method: string, headers: Record<string,string>, body: string|null}) =>
 *   ({status?: number, json?: unknown, text?: string} | undefined)} responder
 */
export function criarFetchFalso(responder) {
  const chamadas = [];
  async function fetchFalso(entrada, init = {}) {
    const req = entrada instanceof Request ? entrada : new Request(entrada, init);
    const headers = {};
    req.headers.forEach((v, k) => (headers[k] = v));
    const body = req.method === 'GET' || req.method === 'HEAD' ? null : await req.text();
    const chamada = { url: req.url, method: req.method, headers, body };
    chamadas.push(chamada);
    const r = responder(chamada) ?? { status: 404, json: { message: 'Not Found' } };
    const status = r.status ?? 200;
    if (r.json !== undefined) {
      return new Response(JSON.stringify(r.json), { status, headers: { 'content-type': 'application/json' } });
    }
    return new Response(r.text ?? null, { status });
  }
  fetchFalso.chamadas = chamadas;
  return fetchFalso;
}
