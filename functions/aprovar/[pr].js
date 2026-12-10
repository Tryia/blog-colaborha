// Cloudflare Pages Function: página de aprovação de um artigo (/aprovar/<número>).
// A lógica está em aprovacao/handlers.js (testada com `npm test`).
import { tratarPagina, tratarAcao } from '../../aprovacao/handlers.js';

const contexto = ({ request, env, params }) => ({ request, env, params, fetch: globalThis.fetch.bind(globalThis) });

export const onRequestGet = (ctx) => tratarPagina(contexto(ctx));
export const onRequestPost = (ctx) => tratarAcao(contexto(ctx));
