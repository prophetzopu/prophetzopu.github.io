import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const log = defineCollection({
  loader: glob({ pattern: '**/index.md', base: './src/content/log' }),
  schema: z.object({
    title: z.string(),
    date: z.date(),
    updated: z.date().optional(),
    summary: z.string(),
    type: z.enum(['game', 'tool', 'reference', 'post']),
    topic: z.string().optional(),
    tags: z.array(z.string()).optional(),
    versionOf: z.string().optional(),
    cover: z.string().optional(),
    playUrl: z.string().optional(),
    aiDraftPending: z.boolean().optional(),
    pendingDraftMeta: z
      .object({
        slug: z.string(),
        title: z.string().optional(),
        tag: z.string(),
        repo: z.string().optional(),
        commits: z.array(z.string()).optional(),
        readmeExcerpt: z.string().optional(),
        isUpdate: z.boolean().optional(),
        originalDate: z.string().optional(),
      })
      .optional(),
  }),
});

export const collections = { log };
