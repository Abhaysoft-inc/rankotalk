import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const guides = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/guides' }),
  schema: z.object({
    title: z.string().max(60),
    description: z.string().max(160),
    published: z.string(),
    updated: z.string(),
    order: z.number(),
    // Short answer shown under the H1, above the calculator.
    lead: z.string().optional(),
    // Tool shown between the lead and the article.
    calculator: z.enum(['marks']).optional(),
    // Plain-text Q&A shown at the end of the guide and emitted as FAQPage schema.
    faq: z.array(z.object({ q: z.string(), a: z.string() })).optional(),
  }),
});

export const collections = { guides };
