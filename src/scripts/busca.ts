import Fuse from 'fuse.js';
import receitas from '../data/receitas.json';

const indice = receitas.map(({ slug, titulo, categoria, ingredientes, molho, acompanhamento }) => ({
  slug, titulo, categoria: categoria.replaceAll('-', ' '),
  ingredientes: [...ingredientes, ...molho ?? [], ...acompanhamento ?? []],
}));
const opcoes = { ignoreDiacritics: true, ignoreLocation: true, threshold: 0.25 };
const geral = new Fuse(indice, {
  ...opcoes,
  keys: [{name: 'titulo', weight: 3}, {name: 'categoria', weight: 2}, 'ingredientes'],
});
const porIngrediente = new Fuse(indice, { ...opcoes, keys: ['ingredientes'] });
export const buscar = (termo: string, ingrediente = false) =>
  (ingrediente ? porIngrediente : geral).search(termo).map(resultado => resultado.item);
