import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { CATEGORIES } from './consts';

const link = z.object({ name: z.string().min(1), url: z.string().url() });

const blog = defineCollection({
  // Cada arquivo .md em src/content/blog/ é um artigo.
  loader: glob({ base: './src/content/blog', pattern: '**/*.md' }),
  schema: ({ image }) =>
    z
      .object({
        title: z.string(),
        // Título para o Google quando o title passa de 60 caracteres (opcional).
        seoTitle: z.string().max(60, 'seoTitle deve ter até 60 caracteres.').optional(),
        description: z.string(),
        pubDate: z.coerce.date(),
        updatedDate: z.coerce.date().optional(),
        category: z.enum(CATEGORIES),
        audience: z.enum(['RH', 'Colaborador', 'Todos']).default('Todos'),
        author: z.string().default('Equipe ColaboRHa'),
        // Todo artigo tem capa (topo, cards e compartilhamento), com licença livre e crédito.
        cover: image(),
        coverAlt: z.string().min(1, 'Toda capa precisa de coverAlt.'),
        coverCredit: link.extend({ license: z.string().default('Unsplash License') }),
        // Ponto de corte da capa nos cards (16:9), em object-position do CSS, ex.: '50% 35%'.
        coverFocus: z.string().regex(/^[\d.]+% [\d.]+%$/, 'Use o formato "50% 35%".').optional(),
        // Palavra-chave principal (padrão a partir de 22/12/2026). A conferência exige que ela apareça
        // no title ou no seoTitle, na description, no primeiro parágrafo e num subtítulo ##.
        palavraChave: z.string().optional(),
        // Fonte do artigo (quando adaptado de conteúdo externo).
        sourceName: z.string().optional(),
        sourceUrl: z.string().url().optional(),
        // "Em resumo": 2 ou 3 frases com a resposta, mostradas logo abaixo da data.
        summary: z.array(z.string().min(1)).min(2).max(3).optional(),
        tags: z.array(z.string()).default([]),
        // Rascunhos aparecem em `npm run dev`, mas nunca entram no site publicado.
        draft: z.boolean().default(false),
      })
      .refine((d) => !d.updatedDate || d.updatedDate >= d.pubDate, {
        message: 'updatedDate não pode ser anterior a pubDate.',
      }),
});

export const collections = { blog };
