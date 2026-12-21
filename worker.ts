import { onRequest, type Ambiente } from './functions/api/avaliacoes';

export default {
  fetch(request: Request, env: Ambiente) {
    if (new URL(request.url).pathname === '/api/avaliacoes') {
      return onRequest({ request, env });
    }
    return new Response('Página não encontrada.', { status: 404 });
  },
};
