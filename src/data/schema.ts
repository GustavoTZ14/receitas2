import { ingredientesCompletos, nomeCategoria, type Receita } from './catalogo';
import { site } from './site';

export interface Pagina {
  title: string;
  descricao: string;
  receita?: Receita;
  itens?: Receita[];
}

export function caminhoReceita(receita: Receita) {
  return [
    { nome: 'Início', caminho: '/' },
    { nome: 'Receitas', caminho: '/receitas' },
    { nome: nomeCategoria(receita.categoria), caminho: '/' + receita.categoria },
  ];
}

function dadosReceita(receita: Receita, url: URL) {
  const { titulo, descricao, imagem, minutos, rendimento, categoria, preparo, titulosPreparo } = receita;
  return {
    '@type': 'Recipe',
    '@id': url.href + '#receita',
    url: url.href,
    name: titulo,
    inLanguage: 'pt-BR',
    description: descricao,
    image: new URL(imagem, url).href,
    author: { '@id': new URL('/#organizacao', url).href },
    isBasedOn: receita.fonte?.url,
    recipeCategory: nomeCategoria(categoria),
    totalTime: `PT${minutos}M`,
    recipeYield: rendimento.replace(/^(\d+) porções$/, '$1'),
    recipeIngredient: ingredientesCompletos(receita),
    recipeInstructions: preparo.map((text, i) => ({
      '@type': 'HowToStep',
      name: titulosPreparo?.[i],
      text,
      url: url.href + '#passo-' + (i + 1),
    })),
  };
}

export function dadosEstruturados({ title, descricao, receita, itens }: Pagina, url: URL) {
  const inicio = new URL('/', url).href;
  const pagina = {
    '@context': 'https://schema.org',
    '@type': itens ? 'CollectionPage' : 'WebPage',
    url: url.href,
    name: title,
    description: descricao,
    inLanguage: 'pt-BR',
    isPartOf: {
      '@type': 'WebSite',
      '@id': inicio + '#site',
      url: inicio,
      name: site,
      publisher: { '@type': 'Organization', '@id': inicio + '#organizacao', name: site, url: inicio, mainEntityOfPage: inicio + 'sobre' },
    },
  };
  if (receita) {
    const caminho = [...caminhoReceita(receita), { nome: title, caminho: url.pathname }];
    return {
      ...pagina,
      mainEntity: dadosReceita(receita, url),
      breadcrumb: {
        '@type': 'BreadcrumbList',
        itemListElement: caminho.map(({ nome, caminho }, i) => ({
          '@type': 'ListItem', position: i + 1, name: nome, item: new URL(caminho, url).href,
        })),
      },
    };
  }
  if (itens && itens.length >= 2) {
    return {
      ...pagina,
      mainEntity: {
        '@type': 'ItemList',
        itemListElement: itens.map(({ slug }, i) => ({
          '@type': 'ListItem', position: i + 1, url: new URL('/' + slug, url).href,
        })),
      },
    };
  }
  return pagina;
}
