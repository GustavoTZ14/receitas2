import originais from './receitas.json';

const fotos = import.meta.glob<ImageMetadata>('../assets/receitas/*.webp', {
  eager: true, import: 'default',
});

export const nomeCategoria = (nome: string) => nome.replaceAll('-', ' ');

export const receitas = originais.map(receita => {
  const id = receita.slug.split('/').pop()!.normalize('NFD').replace(/\p{M}/gu, '');
  const horas = Number(receita.tempoPreparo.match(/(\d+)h/)?.[1] ?? 0);
  const minutos = horas * 60 + Number(receita.tempoPreparo.match(/(\d+)min/)?.[1] ?? 0);
  const tempo = [minutos >= 60 && Math.floor(minutos / 60) + ' h', minutos % 60 && minutos % 60 + ' min']
    .filter(Boolean).join(' ');
  const foto = fotos['../assets/receitas/' + id + '.webp'];
  return {
    ...receita, id, minutos, tempo,
    imagem: foto?.src ?? receita.imagem,
    foto: foto ?? receita.imagem,
    titulo: receita.titulo[0] + receita.titulo.slice(1).toLowerCase(),
  };
});
export type Receita = typeof receitas[number];

export const categorias = [...new Set(receitas.map(r => r.categoria))];
export const porId = (id: string) => receitas.find(r => r.id === id)!;
export const doDia = porId('frango-ao-limao-no-forno');
export const destaques = [
  'macarrao-a-napolitana', 'espetinhos-com-damasco',
  'salada-de-frango-crocante', 'robalo-com-tomate-ao-vinho-branco',
].map(porId);
export const populares = [
  'frango-frito-no-forno', 'folhados-de-peru', 'fondue-de-queijo', 'salada-gazpacho',
  'sardinhas-grelhadas', 'batatas-recheadas-com-bacon-e-ovos', 'espaguete-com-cogumelos', 'porco-com-macas',
].map(porId);

export const ocasioes = {
  'Café da manhã': ['torradas-com-ovos-mexidos', 'ovos-com-camarao', 'folhado-de-queijo'],
  'Almoço de domingo': [doDia.id, 'frango-recheado-com-agriao', 'porco-com-macas', 'torta-de-peixe'],
  'Marmitas': ['frango-frito-no-forno', 'caril-de-legumes', 'macarrao-a-napolitana', 'batatas-com-paprica'],
  'Lanche da tarde': ['sanduiches-de-presunto-e-tomate', 'folhados-de-peru', 'pizza-frita', 'folhado-de-queijo'],
  'Jantar a dois': ['fondue-de-queijo', 'espaguete-com-cogumelos', 'robalo-com-tomate-ao-vinho-branco'],
  'Ceia de Natal': ['frango-recheado-com-agriao', 'porco-com-macas', 'salada-de-pera-e-beterraba'],
  'Para o fim de semana': ['espetinhos-com-damasco', 'hamburguer-de-linguica', 'aneis-de-cebola', 'pizza-frita'],
};
