import test from 'node:test';
import assert from 'node:assert/strict';

// Testes de integração somente contra o Wrangler local. Use npm run worker:dev.
const origin = 'http://127.0.0.1:' + Number(process.env.TEST_PORT || 8788);
const endpoint = origin + '/api/avaliacoes';
const receita = 'Receitas-Rápidas/ovos-com-camarão';
const rota = endpoint + '?receita=' + encodeURIComponent(receita);

function visitante() {
  let cookie = '';
  return async (method = 'GET', body, url = rota, origem = origin) => {
    const resposta = await fetch(url, {
      method, headers: { origin: origem, cookie, 'content-type': 'application/json' },
      body: body && JSON.stringify(body),
    });
    const sessao = resposta.headers.get('set-cookie');
    if (sessao) {
      assert.match(sessao, /HttpOnly/);
      cookie = sessao.split(';')[0];
    }
    return { status: resposta.status, dados: await resposta.json() };
  };
}

test('valida a receita, a nota, o comentário e a origem', async () => {
  const enviar = visitante();
  assert.equal((await enviar('GET', null, endpoint + '?receita=inexistente')).status, 404);
  for (const nota of [0, -1, 6, 1.5, '5', null]) {
    assert.equal((await enviar('POST', { nota })).status, 400);
  }
  assert.equal((await enviar('POST', { nota: 4, comentario: 'a'.repeat(1501) })).status, 400);
  assert.equal((await enviar('POST', { nota: 4, nome: 'a'.repeat(61) })).status, 400);
  assert.equal((await enviar('POST', { nota: 4 }, rota, 'https://example.org')).status, 403);
  assert.equal((await enviar('DELETE')).status, 403);
});

test('compartilha, edita, pagina e exclui avaliações por navegador', async t => {
  const leitores = Array.from({ length: 11 }, visitante);
  const [a,b] = leitores;
  t.after(async () => {
    for (const ler of leitores) await ler('DELETE');
  });
  const resumo = dados => dados.resumos.find(r => r.receita === receita);
  const antes = resumo((await a()).dados)?.total ?? 0;
  const publicado = await a('POST', { nome: 'Teste A', nota: 5, comentario: "Receita d'água" });
  assert.equal(publicado.status, 200, JSON.stringify(publicado.dados));
  const primeira = (await b()).dados;
  assert.equal(primeira.minha, null);
  assert.equal(primeira.itens[0].nome, 'Teste A');
  assert.equal(primeira.itens[0].comentario, "Receita d'água");
  assert.equal('autor' in primeira.itens[0], false);
  const segunda = (await b('POST', { nota: 3 })).dados;
  assert.equal(resumo(segunda).total, antes + 2);
  if (!antes) assert.equal(resumo(segunda).media, 4);
  const editada = (await a('POST', { nota: 2 })).dados;
  assert.equal(resumo(editada).total, antes + 2);
  if (!antes) assert.equal(resumo(editada).media, 2.5);
  assert.equal((await b()).dados.minha.nota, 3);
  for (const ler of leitores.slice(2)) await ler('POST', { nota: 4 });
  const pagina = (await a()).dados;
  assert.equal(pagina.itens.length, 10);
  const proxima = (await a('GET', null, rota + '&antes=' + pagina.antes)).dados;
  assert.equal(proxima.itens[0].id, segunda.minha.id);
  assert.equal((await b('DELETE')).dados.minha, null);
  assert.equal((await a()).dados.minha.nota, 2);
  assert.equal(resumo((await a('GET', null, endpoint)).dados).total, antes + 10);
});
