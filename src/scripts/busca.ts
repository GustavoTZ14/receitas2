import Fuse from 'fuse.js';
import type { ItemBusca } from '../pages/indice-receitas.json';

async function carregarIndice() {
  const resposta = await fetch('/indice-receitas.json');
  if (!resposta.ok) throw new Error('Índice de receitas indisponível');
  const indice: ItemBusca[] = await resposta.json();
  const opcoes = { ignoreDiacritics: true, ignoreLocation: true, threshold: 0.25 };
  return {
    geral: new Fuse(indice, {
      ...opcoes,
      keys: [{ name: 'titulo', weight: 3 }, { name: 'categoria', weight: 2 }, 'ingredientes'],
    }),
    porIngrediente: new Fuse(indice, { ...opcoes, keys: ['ingredientes'] }),
  };
}

let carregando: ReturnType<typeof carregarIndice> | undefined;

export async function buscar(termo: string, ingrediente = false) {
  carregando ??= carregarIndice().catch(erro => {
    carregando = undefined;
    throw erro;
  });
  const { geral, porIngrediente } = await carregando;
  return (ingrediente ? porIngrediente : geral).search(termo).map(resultado => resultado.item);
}
