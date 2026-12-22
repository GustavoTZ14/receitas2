import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

// Execute após o build para conferir o HTML que será publicado.
const indice = JSON.parse(readFileSync('dist/indice-receitas.json', 'utf8'));
const sitemap = readFileSync('dist/sitemap-0.xml', 'utf8');
const inicio = new URL('/', sitemap.match(/<loc>([^<]+)<\/loc>/)[1]).href;
const urls = new Set([...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]));
const selecoes = [
  'receitas-para-cafe-da-manha', 'receitas-para-almoco-de-domingo', 'receitas-para-marmitas',
  'receitas-para-lanche-da-tarde', 'receitas-para-jantar-a-dois', 'receitas-para-ceia-de-natal',
  'receitas-para-fim-de-semana', 'receitas-em-30-minutos',
];

function lerPagina(slug) {
  const html = readFileSync(`dist/${slug ? slug + '/' : ''}index.html`, 'utf8');
  const url = new URL('/' + slug, inicio).href;
  const blocos = [...html.matchAll(/<script[^>]*type="application\/ld\+json"[^>]*>(.*?)<\/script>/gs)];
  assert.equal(blocos.length, 1, url);
  const pagina = JSON.parse(blocos[0][1]);
  assert.equal(pagina['@context'], 'https://schema.org');
  assert.equal(pagina.url, url);
  assert.ok(html.includes(`rel="canonical" href="${url}"`), url);
  return { pagina, html };
}

test('a página inicial e os documentos identificam o site e a organização responsável', () => {
  for (const slug of ['', 'termos-de-uso', 'politica-de-privacidade', 'sobre']) {
    const { isPartOf } = lerPagina(slug).pagina;
    assert.equal(isPartOf['@type'], 'WebSite');
    assert.equal(isPartOf.publisher['@type'], 'Organization');
    assert.ok(isPartOf.publisher.name);
  }
});

test('receitas têm ingredientes, imagem, tempo, passos e caminho de navegação', () => {
  for (const item of indice) {
    const { pagina, html } = lerPagina(item.slug);
    const receita = pagina.mainEntity;
    assert.equal(receita['@type'], 'Recipe');
    assert.equal(receita.name, item.titulo);
    assert.equal(receita.recipeCategory, item.categoria);
    assert.deepEqual(receita.recipeIngredient, item.ingredientes);
    assert.ok(receita.description && receita.recipeYield);
    assert.match(receita.totalTime, /^PT\d+M$/);
    assert.equal(receita.aggregateRating, undefined);
    const foto = html.match(/<img class="photo" src="([^"]+)"/)[1];
    assert.equal(receita.image, new URL(foto, inicio).href);
    assert.ok(receita.recipeInstructions.length);
    for (const passo of receita.recipeInstructions) {
      assert.equal(passo['@type'], 'HowToStep');
      assert.ok(passo.text);
      assert.ok(html.includes(`id="${new URL(passo.url).hash.slice(1)}"`), passo.url);
    }
    assert.equal(pagina.breadcrumb['@type'], 'BreadcrumbList');
    assert.equal(pagina.breadcrumb.itemListElement.at(-1).item, pagina.url);
  }
});

test('as listas correspondem aos cartões na ordem de exibição', () => {
  const categorias = new Set(indice.map(item => item.slug.split('/')[0]));
  for (const slug of ['receitas', ...categorias, ...selecoes]) {
    const { pagina, html } = lerPagina(slug);
    assert.equal(pagina['@type'], 'CollectionPage');
    const cards = [...html.matchAll(/data-slug="([^"]+)"/g)];
    if (cards.length < 2) {
      assert.ok(!selecoes.includes(slug), slug);
      assert.equal(pagina.mainEntity, undefined);
      continue;
    }
    assert.equal(pagina.mainEntity['@type'], 'ItemList');
    assert.deepEqual(pagina.mainEntity.itemListElement, cards.map(([, caminho], i) => ({
      '@type': 'ListItem', position: i + 1, url: new URL('/' + caminho, inicio).href,
    })));
  }
});

test('cada página do sitemap tem título, descrição, imagem e links internos válidos', () => {
  const titulos = new Set();
  const descricoes = new Set();
  const links = new Map();
  for (const url of urls) {
    const slug = decodeURIComponent(new URL(url).pathname.slice(1));
    const { html, pagina } = lerPagina(slug);
    assert.equal(pagina.url, url);
    assert.equal(html.match(/<h1\b/g)?.length, 1, url);
    assert.equal(html.match(/<title>/g)?.length, 1, url);
    assert.equal(html.match(/<meta name="description"/g)?.length, 1, url);
    const titulo = html.match(/<title>([^<]+)<\/title>/)?.[1];
    const descricao = html.match(/<meta name="description" content="([^"]+)"/)?.[1];
    assert.ok(titulo && !titulos.has(titulo), url);
    assert.ok(descricao && !descricoes.has(descricao), url);
    titulos.add(titulo);
    descricoes.add(descricao);
    assert.ok(html.includes('name="robots" content="max-image-preview:large"'), url);
    assert.ok(html.includes('property="og:url" content="' + url + '"'), url);
    assert.ok(html.includes('property="og:description" content="' + descricao + '"'), url);
    assert.ok(html.includes('property="og:title" content="' + titulo + '"'), url);
    const imagem = new URL(html.match(/property="og:image" content="([^"]+)"/)[1]);
    assert.equal(imagem.protocol, 'https:');
    if (imagem.origin === new URL(inicio).origin) assert.ok(existsSync('dist' + imagem.pathname), url);
    if (pagina.mainEntity?.['@type'] === 'Recipe') assert.equal(imagem.href, pagina.mainEntity.image);
    const destinos = new Set();
    for (const [, href] of html.matchAll(/<a\b[^>]*\bhref="([^"]+)"/g)) {
      const destino = new URL(href, url);
      if (destino.origin !== new URL(inicio).origin) continue;
      const caminho = destino.origin + destino.pathname;
      assert.ok(urls.has(caminho), url + ' → ' + caminho);
      destinos.add(caminho);
    }
    links.set(url, destinos);
  }
  const visitadas = new Set([inicio]);
  for (const url of visitadas) for (const link of links.get(url)) visitadas.add(link);
  assert.deepEqual(visitadas, urls);
});

test('as seleções são acessíveis sem JavaScript e respeitam o tempo de preparo', () => {
  const home = lerPagina('').html;
  for (const slug of selecoes) {
    assert.ok(home.includes('href="/' + slug + '"'), slug);
    assert.ok(urls.has(new URL(slug, inicio).href), slug);
  }
  const cards = slug => [...lerPagina(slug).html.matchAll(/data-slug="([^"]+)" data-tempo="(\d+)"/g)];
  const esperadas = cards('receitas').filter(m => Number(m[2]) <= 30).map(m => m[1]);
  const rapidas = cards('receitas-em-30-minutos').map(m => m[1]);
  assert.ok(rapidas.length > 0);
  assert.deepEqual(rapidas.sort(), esperadas.sort());
});
