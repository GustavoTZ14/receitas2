import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const texto = z.string().trim().min(1);
const lista = z.array(texto).min(1);

const receitas = defineCollection({
  loader: glob({
    base: './src/content/receitas',
    pattern: '*.md',
    // O nome do arquivo identifica a foto e os destaques. O slug é o endereço público.
    generateId: ({ entry }) => entry.replace(/\.md$/, ''),
  }),
  schema: z.object({
    ordem: z.number().int().positive(),
    slug: texto.regex(/^[\p{L}\d -]+\/[\p{L}\d-]+$/u),
    titulo: texto,
    resumo: texto.optional(),
    dica: texto.optional(),
    titulosPreparo: lista.optional(),
    imagem: z.url({ protocol: /^https?$/ }).optional(),
    fonte: z.object({
      nome: texto,
      url: z.url({ protocol: /^https?$/ }),
    }).optional(),
    imagemIA: z.boolean().optional(),
    categoria: texto,
    tempoPreparo: texto.regex(/^(?:\d+h(?: e \d+min)?|\d+min)$/),
    rendimento: texto.regex(/^[1-9]\d*(?: a [1-9]\d*)? porções$/),
    nivel: z.enum(['Fácil', 'Médio', 'Difícil']),
    ingredientes: lista,
    molho: lista.optional(),
    acompanhamento: lista.optional(),
    preparo: lista,
  }).refine(r => r.slug.startsWith(r.categoria + '/'), {
    message: 'O slug deve iniciar com a categoria seguida de uma barra.',
    path: ['slug'],
  }).refine(r => !r.titulosPreparo || r.titulosPreparo.length === r.preparo.length, {
    message: 'Informe um título para cada etapa do preparo.',
    path: ['titulosPreparo'],
  }),
});

export const collections = { receitas };
