import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// Execute após o build para conferir o HTML que será publicado.
const indice = JSON.parse(readFileSync('dist/indice-receitas.json', 'utf8'));
const sitemap = readFileSync('dist/sitemap-0.xml', 'utf8');
const inicio = new URL('/', sitemap.match(/<loc>([^<]+)<\/loc>/)[1]).href;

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
  for (const slug of ['', 'termos-de-uso', 'politica-de-privacidade']) {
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
  for (const slug of ['receitas', ...categorias]) {
    const { pagina, html } = lerPagina(slug);
    assert.equal(pagina['@type'], 'CollectionPage');
    const cards = [...html.matchAll(/data-slug="([^"]+)"/g)];
    if (cards.length < 2) {
      assert.equal(pagina.mainEntity, undefined);
      continue;
    }
    assert.equal(pagina.mainEntity['@type'], 'ItemList');
    assert.deepEqual(pagina.mainEntity.itemListElement, cards.map(([, caminho], i) => ({
      '@type': 'ListItem', position: i + 1, url: new URL('/' + caminho, inicio).href,
    })));
  }
});
