import { receitas, nomeCategoria } from '../data/catalogo';

const indice = receitas.map(({ slug, titulo, categoria, ingredientes, molho, acompanhamento }) => ({
  slug, titulo, categoria: nomeCategoria(categoria),
  ingredientes: [...ingredientes, ...(molho ?? []), ...(acompanhamento ?? [])],
}));

export type ItemBusca = typeof indice[number];

export function GET() {
  return Response.json(indice);
}
