import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const log = defineCollection({
  loader: glob({ pattern: '**/index.md', base: './src/content/log' }),
  schema: z.object({
    title: z.string(),
    date: z.date(),
    updated: z.date().optional(),
    summary: z.string(),
    tags: z.array(z.string()).optional(),
    versionOf: z.string().optional(),
    cover: z.string().optional(),
    playUrl: z.string().optional(),
  }),
});

export const collections = { log };
