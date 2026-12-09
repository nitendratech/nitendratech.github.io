import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

// Every blog post is one Markdown file in src/content/blog/.
// The fields below (frontmatter) are the only "info block" a post needs —
// the blog index, sitemap and RSS feed are generated from them.
const blog = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/blog' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    pubDate: z.coerce.date(),
    updatedDate: z.coerce.date().optional(),
    author: z.string().optional(),
    category: z.string(),
    subcategory: z.string().optional(),
    draft: z.boolean().default(false),
    tags: z.array(z.string()).optional(),
    image: z.string().optional(),
    imageAlt: z.string().optional(),
  }),
});

export const collections = { blog };
