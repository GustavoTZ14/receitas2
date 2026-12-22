import { categorias, nomeCategoria, ocasioes, porId, receitas, type Receita } from './catalogo';

export interface Colecao {
  titulo: string;
  descricao: string;
  itens: Receita[];
  categoria?: string;
}

const introducoes: Record<string, string> = {
  Acompanhamentos: 'Escolha entre batatas rústicas com alecrim e farofa de banana-da-terra para acompanhar carnes assadas, peixes ou um prato de arroz e feijão.',
  Bebidas: 'Faça sucos de frutas, vitaminas e limonada para os dias quentes ou prepare um chocolate quente cremoso para o lanche da tarde.',
  Bolos: 'Do bolo de fubá com erva-doce ao de cenoura com ganache, escolha a massa, a calda ou a cobertura que combina com o seu café.',
  Carnes: 'Veja como preparar frango assado, bifes com molho e carne de porco com maçãs. Compare os tempos antes de escolher entre o forno e a frigideira.',
  Cozidos: 'Aproveite o caldo no risoto de cogumelos, faça bolinhos para o cozido de carne ou transforme arroz cozido em um prato de forno.',
  Ensopados: 'Aprenda a fazer carne à flamenga com cerveja preta e cebola. O cozimento lento encorpa o molho, servido com torradas de mostarda.',
  Lanches: 'Prepare pão de queijo, bolinhos de chuva, crepioca ou sanduíches. Use o filtro de tempo para escolher o que cabe no intervalo.',
  'Legumes-e-Verduras': 'Experimente abobrinhas recheadas, repolho gratinado e batatas com páprica. Há opções para acompanhar a refeição ou servir como prato principal.',
  Massas: 'Escolha entre macarrão à napolitana, lasanha à bolonhesa, nhoque de batata e folhados de peru. Confira os molhos e as etapas de montagem.',
  Peixes: 'Compare preparos de peixe no forno, na grelha e na panela, das sardinhas com limão à moqueca baiana com leite de coco.',
  'Purês e Cremes': 'Veja como acertar a textura do purê de cabotiá, combinar raízes no purê colorido e transformar grão-de-bico em homus.',
  'Receitas-Rápidas': 'Explore sanduíches, fritadas, espetinhos e outras ideias práticas. Confira o tempo de cada receita, incluindo o preparo no forno.',
  Saladas: 'Combine folhas, frutas, legumes e grãos em saladas como a caprese, a de pera com beterraba e a de grão-de-bico com pepino.',
  Sobremesas: 'Escolha um doce de colher, um pudim, um pavê ou docinhos de festa. Confira o tempo de geladeira antes de planejar a sobremesa.',
  Sopas: 'Escolha entre caldo verde, sopa de lentilha e sopas de legumes. Veja quando acrescentar cada ingrediente para acertar a textura do caldo.',
  Tortas: 'Prepare uma torta salgada de peixe com legumes, molho feito com o leite do cozimento e uma camada de purê de batata gratinada no forno.',
};

export const porCategoria = categorias.map(categoria => {
  const nome = nomeCategoria(categoria).toLowerCase();
  const titulo = categoria === 'Receitas-Rápidas' ? 'Receitas rápidas e práticas' : 'Receitas de ' + nome;
  const itens = receitas.filter(r => r.categoria === categoria);
  const descricao = introducoes[categoria] ?? `Explore as receitas de ${nome} com ingredientes, rendimento e modo de preparo passo a passo.`;
  return { slug: categoria, categoria, titulo, descricao, itens };
});

function ocasiao(nome: keyof typeof ocasioes, slug: string, titulo: string, descricao: string) {
  return { nome, slug, titulo, descricao, itens: ocasioes[nome].map(porId) };
}

export const selecoes = [
  ocasiao('Café da manhã', 'receitas-para-cafe-da-manha', 'Receitas para o café da manhã',
    'Combine uma vitamina de banana com crepioca nos dias corridos ou reserve a manhã para fazer pão de queijo, bolo de fubá e panquecas com mel.'),
  ocasiao('Almoço de domingo', 'receitas-para-almoco-de-domingo', 'Receitas para o almoço de domingo',
    'Monte o almoço de domingo com frango assado, lasanha ou moqueca. Para servir o pudim bem gelado, comece pela sobremesa.'),
  ocasiao('Marmitas', 'receitas-para-marmitas', 'Receitas para marmitas',
    'Varie as marmitas da semana com frango, abobrinha recheada e legumes ao curry. Combine um prato com molho e um acompanhamento, como o purê de cabotiá.'),
  ocasiao('Lanche da tarde', 'receitas-para-lanche-da-tarde', 'Receitas para o lanche da tarde',
    'Escolha um salgado, como pão de batata ou folhado de queijo, e complete o lanche com bolo de cenoura e suco de abacaxi com hortelã.'),
  ocasiao('Jantar a dois', 'receitas-para-jantar-a-dois', 'Receitas para um jantar a dois',
    'Comece com salada caprese e escolha entre risoto, peixe ou massa. Para a sobremesa, prepare a mousse de maracujá com antecedência.'),
  ocasiao('Ceia de Natal', 'receitas-para-ceia-de-natal', 'Receitas para a ceia de Natal',
    'Planeje a ceia de Natal com frango recheado ou porco com maçãs, salada de pera e batatas rústicas. Termine com pavê ou torta de limão.'),
  ocasiao('Para o fim de semana', 'receitas-para-fim-de-semana', 'Receitas para o fim de semana',
    'Sirva homus e anéis de cebola para dividir, prepare espetinhos ou hambúrgueres e reserve um espaço para o brownie com nozes.'),
  {
    nome: 'Até 30 minutos', slug: 'receitas-em-30-minutos', titulo: 'Receitas em até 30 minutos',
    descricao: 'Tem meia hora ou menos? Escolha entre massas, saladas, lanches e bebidas pelo tempo total de preparo, das opções mais rápidas às de 30 minutos.',
    itens: receitas.filter(r => r.minutos <= 30).sort((a, b) => a.minutos - b.minutos),
  },
];
