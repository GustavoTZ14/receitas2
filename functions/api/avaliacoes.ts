import type { D1Database, D1PreparedStatement } from '@cloudflare/workers-types';
import esquemaInicial from '../../migrations/0001_avaliacoes.sql';

export interface Ambiente {
  DB: D1Database;
  ASSETS: { fetch(url: string): Promise<Response> };
}

// Workers e Pages leem o mesmo índice estático produzido pelo Astro.
let slugs: Set<string> | undefined;
async function existeReceita(slug: string, url: URL, env: Ambiente) {
  if (!slugs) {
    const resposta = await env.ASSETS.fetch(new URL('/indice-receitas.json', url).href);
    if (!resposta.ok) throw new Error('Índice de receitas indisponível');
    const indice: { slug: string }[] = await resposta.json();
    slugs = new Set(indice.map(r => r.slug));
  }
  return slugs.has(slug);
}
const tamanhoPagina = 10;
const cookie = 'receitaria_autor';
const campos = 'id, nome, nota, comentario, data';

function json(dados: unknown, status = 200) {
  return Response.json(dados, { status, headers: { 'Cache-Control': 'private, no-store' } });
}

function erro(mensagem: string, status: number) {
  return json({ erro: mensagem }, status);
}

async function executar(db: D1Database, consultas: D1PreparedStatement[]) {
  try {
    return await db.batch<Record<string, unknown>>(consultas);
  } catch (falha) {
    // Um D1 provisionado no primeiro deploy ainda não tem a tabela de avaliações.
    if (!(falha instanceof Error) || !/no such table: (main\.)?avaliacoes\b/i.test(falha.message)) throw falha;
    const criacao = esquemaInicial.split(';').filter(sql => sql.trim()).map(sql => db.prepare(sql));
    const resultados = await db.batch<Record<string, unknown>>([...criacao, ...consultas]);
    return resultados.slice(criacao.length);
  }
}

// O identificador privado não faz parte dos dados públicos nem é gravado em claro.
async function identificar(token: string) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token));
  return Array.from(new Uint8Array(digest), n => n.toString(16).padStart(2, '0')).join('');
}

async function publicar(request: Request, db: D1Database, receita: string, autor: string) {
  if (request.headers.get('content-type')?.split(';')[0].trim() !== 'application/json') {
    return erro('Envie a avaliação em JSON.', 415);
  }
  const tamanho = Number(request.headers.get('content-length') ?? Infinity);
  if (tamanho > 12000) return erro('Avaliação muito longa.', 413);

  const dados = await request.json().catch(() => null);
  if (!dados || !Number.isInteger(dados.nota) || dados.nota < 1 || dados.nota > 5) {
    return erro('Escolha uma nota de 1 a 5.', 400);
  }
  const { nota, nome = '', comentario = '' } = dados;
  if (typeof nome !== 'string' || nome.length > 60 || /[\u0000-\u001f]/.test(nome) ||
      typeof comentario !== 'string' || comentario.length > 1500 || comentario.includes('\0')) {
    return erro('Confira o nome e o comentário.', 400);
  }

  // A restrição UNIQUE mantém apenas a última avaliação do autor por receita.
  return db.prepare(
    'INSERT OR REPLACE INTO avaliacoes (receita, autor, nome, nota, comentario) VALUES (?, ?, ?, ?, ?)'
  ).bind(receita, autor, nome.trim() || 'Anônimo', nota, comentario.trim());
}

export async function onRequest({ request, env }: { request: Request; env: Ambiente }) {
  const db = env.DB;
  const url = new URL(request.url);
  const receita = url.searchParams.get('receita');
  const metodo = request.method;
  if (!['GET', 'POST', 'DELETE'].includes(metodo)) return erro('Método não permitido.', 405);
  if (metodo !== 'GET' && request.headers.get('Origin') !== url.origin) {
    return erro('Origem inválida.', 403);
  }
  if (!receita && metodo !== 'GET') return erro('Informe a receita.', 400);
  if (!db) return erro('Banco de avaliações indisponível.', 503);

  try {
    if (receita !== null && !await existeReceita(receita, url, env)) return erro('Receita não encontrada.', 404);
    const resumo = db.prepare(
      'SELECT receita, COUNT(*) AS total, ROUND(AVG(nota), 1) AS media FROM avaliacoes GROUP BY receita'
    );
    if (!receita) {
      const [totais] = await executar(db, [resumo]);
      return json({ resumos: totais.results });
    }

    const anterior = url.searchParams.get('antes');
    const cursor = anterior === null ? Number.MAX_SAFE_INTEGER : Number(anterior);
    if (!Number.isSafeInteger(cursor) || cursor <= 0 || (anterior && metodo !== 'GET')) {
      return erro('Página inválida.', 400);
    }

    const atual = request.headers.get('Cookie')?.split(';')
      .map(v => v.trim()).find(v => v.startsWith(cookie + '='))?.slice(cookie.length + 1);
    const token = atual && /^[a-f0-9-]{36}$/.test(atual) ? atual : null;
    const novo = metodo === 'POST' && !token ? crypto.randomUUID() : null;
    const autor = token || novo ? await identificar((token || novo)!) : '';
    const consultas: D1PreparedStatement[] = [];
    if (metodo === 'POST') {
      const escrita = await publicar(request, db, receita, autor);
      if (escrita instanceof Response) return escrita;
      consultas.push(escrita);
    } else if (metodo === 'DELETE') {
      if (!token) return erro('Avaliação não encontrada neste navegador.', 403);
      consultas.push(db.prepare('DELETE FROM avaliacoes WHERE receita = ? AND autor = ?').bind(receita, autor));
    }

    consultas.push(
      resumo,
      db.prepare('SELECT ' + campos + ' FROM avaliacoes WHERE receita = ? AND autor = ?').bind(receita, autor),
      db.prepare('SELECT ' + campos + ' FROM avaliacoes WHERE receita = ? AND id < ? ORDER BY id DESC LIMIT ?')
        .bind(receita, cursor, tamanhoPagina + 1)
    );
    const [totais, minha, recentes] = (await executar(db, consultas)).slice(-3);
    const itens = recentes.results.slice(0, tamanhoPagina);
    const resposta = json({
      resumos: totais.results,
      minha: minha.results[0] ?? null,
      itens,
      antes: recentes.results.length > tamanhoPagina ? itens.at(-1)!.id : null,
    });
    if (novo) {
      const seguro = url.protocol === 'https:' ? '; Secure' : '';
      resposta.headers.set('Set-Cookie', cookie + '=' + novo +
        '; Path=/api/avaliacoes; Max-Age=31536000; HttpOnly; SameSite=Strict' + seguro);
    }
    return resposta;
  } catch {
    return erro('Não foi possível acessar as avaliações. Tente novamente.', 503);
  }
}
