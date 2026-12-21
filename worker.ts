import type { D1Database } from '@cloudflare/workers-types';
import { onRequest } from './functions/api/avaliacoes';

export default {
  fetch(request: Request, env: { DB: D1Database }) {
    if (new URL(request.url).pathname === '/api/avaliacoes') {
      return onRequest({ request, env });
    }
    return new Response('Página não encontrada.', { status: 404 });
  },
};
