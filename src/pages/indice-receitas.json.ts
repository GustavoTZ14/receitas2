import { receitas, nomeCategoria, ingredientesCompletos } from '../data/catalogo';

const indice = receitas.map(receita => ({
  slug: receita.slug, titulo: receita.titulo, categoria: nomeCategoria(receita.categoria),
  ingredientes: ingredientesCompletos(receita),
}));

export type ItemBusca = typeof indice[number];

export function GET() {
  return Response.json(indice);
}
