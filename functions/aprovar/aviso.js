// Cloudflare Pages Function: webhook do GitHub (/aprovar/aviso). Envia o e-mail de aprovação
// quando a rotina abre um PR de artigo. A lógica está em aprovacao/handlers.js.
import { tratarWebhook } from '../../aprovacao/handlers.js';

export const onRequestPost = ({ request, env }) => tratarWebhook({ request, env, fetch: globalThis.fetch.bind(globalThis) });
