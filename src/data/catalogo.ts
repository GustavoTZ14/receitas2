import { getCollection } from 'astro:content';

const fotos = import.meta.glob<ImageMetadata>('../assets/receitas/*.webp', {
  eager: true, import: 'default',
});

export const nomeCategoria = (nome: string) => nome.replaceAll('-', ' ');

const entradas = await getCollection('receitas');
entradas.sort((a, b) => a.data.ordem - b.data.ordem || a.id.localeCompare(b.id));
const slugs = new Set<string>();

export const receitas = entradas.map(entrada => {
  const { id, data: receita } = entrada;
  if (!entrada.body?.trim()) throw new Error('Falta a descrição em ' + id + '.md');
  if (slugs.has(receita.slug)) throw new Error('Slug de receita duplicado: ' + receita.slug);
  slugs.add(receita.slug);
  const horas = Number(receita.tempoPreparo.match(/(\d+)h/)?.[1] ?? 0);
  const minutos = horas * 60 + Number(receita.tempoPreparo.match(/(\d+)min/)?.[1] ?? 0);
  const tempo = [minutos >= 60 && Math.floor(minutos / 60) + ' h', minutos % 60 && minutos % 60 + ' min']
    .filter(Boolean).join(' ');
  const foto = fotos['../assets/receitas/' + id + '.webp'] ?? receita.imagem;
  if (!foto) throw new Error('Falta a foto da receita ' + id);
  const titulo = receita.titulo[0] + receita.titulo.slice(1).toLowerCase();
  const primeiraFrase = entrada.body.trim().split(/(?<=[.!?])\s+|\r?\n/, 1)[0]
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replaceAll('*', '');
  const chamada = `${titulo} em ${tempo}. ${primeiraFrase}`;
  const descricao = receita.resumo ?? (chamada.length <= 130 ? `${chamada} Rende ${receita.rendimento}.`
    : chamada.length <= 170 ? chamada
    : `Veja como preparar ${titulo.toLowerCase()} em ${tempo}, com ingredientes e passo a passo para ${receita.rendimento}.`);
  return {
    ...receita, id, entrada, minutos, tempo, titulo, descricao,
    imagem: typeof foto === 'string' ? foto : foto.src,
    foto,
  };
});
export type Receita = typeof receitas[number];

export function ingredientesCompletos({ ingredientes, molho, acompanhamento }: Receita) {
  return [...ingredientes, ...(molho ?? []), ...(acompanhamento ?? [])];
}

export const categorias = [...new Set(receitas.map(r => r.categoria))];
export function porId(id: string) {
  const receita = receitas.find(r => r.id === id);
  if (!receita) throw new Error('Receita não encontrada no catálogo: ' + id);
  return receita;
}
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
  'Café da manhã': [
    'torradas-com-ovos-mexidos', 'ovos-com-camarao', 'folhado-de-queijo', 'pao-de-queijo-mineiro',
    'panquecas-americanas-com-mel', 'vitamina-de-banana-com-aveia', 'crepioca-com-queijo', 'bolo-de-fuba-com-erva-doce',
    'pao-de-frigideira-com-iogurte', 'granola-caseira-com-mel', 'waffle-simples', 'vitamina-de-morango-com-banana',
  ],
  'Almoço de domingo': [
    doDia.id, 'frango-recheado-com-agriao', 'porco-com-macas', 'torta-de-peixe',
    'lasanha-a-bolonhesa', 'moqueca-baiana-de-peixe', 'farofa-de-banana-da-terra', 'pudim-de-leite-condensado',
    'galinhada-com-acafrao', 'feijao-tropeiro', 'frango-a-parmegiana', 'manjar-de-coco-com-calda-de-ameixa',
  ],
  'Marmitas': [
    'frango-frito-no-forno', 'caril-de-legumes', 'macarrao-a-napolitana', 'batatas-com-paprica',
    'estrogonofe-de-frango', 'arroz-de-forno-com-presunto-e-queijo', 'abobrinha-recheada-com-carne-moida', 'pure-de-abobora-cabotia',
    'frango-xadrez', 'almondegas-ao-molho-de-tomate', 'baiao-de-dois', 'couve-refogada-com-alho',
  ],
  'Lanche da tarde': [
    'sanduiches-de-presunto-e-tomate', 'folhados-de-peru', 'pizza-frita', 'folhado-de-queijo',
    'bolo-de-cenoura-com-ganache-de-chocolate', 'bolinho-de-chuva', 'pao-de-batata-com-requeijao', 'suco-de-abacaxi-com-hortela',
    'cuca-de-banana-com-farofa', 'empadinha-de-frango', 'bolo-de-mandioca-com-coco', 'cha-mate-gelado-com-pessego',
  ],
  'Jantar a dois': [
    'fondue-de-queijo', 'espaguete-com-cogumelos', 'robalo-com-tomate-ao-vinho-branco',
    'risoto-de-cogumelos', 'salada-caprese', 'mousse-de-maracuja',
    'salmao-grelhado-com-maracuja', 'risoto-de-limao-siciliano',
  ],
  'Ceia de Natal': [
    'frango-recheado-com-agriao', 'porco-com-macas', 'salada-de-pera-e-beterraba',
    'pave-de-creme-e-chocolate', 'batatas-rusticas-com-alecrim', 'torta-de-limao-com-base-de-biscoito',
    'arroz-a-grega', 'salpicao-de-frango',
  ],
  'Para o fim de semana': [
    'espetinhos-com-damasco', 'hamburguer-de-linguica', 'aneis-de-cebola', 'pizza-frita',
    'limonada-suica-cremosa', 'brownie-de-chocolate-com-nozes', 'homus-de-grao-de-bico', 'fricasse-de-frango-com-milho',
    'pizza-de-marguerita', 'esfiha-aberta-de-carne', 'guacamole-mexicano', 'banoffee-de-banana',
  ],
};
