import { defineCollection, z } from "astro:content";
import { glob } from "astro/loaders";
const posts = defineCollection({
  loader: glob({ pattern: "*.md", base: "./src/content/posts" }),
  schema: z.object({
    title: z.string(), summary: z.string().max(240), date: z.coerce.date(),
    author: z.string(), tags: z.array(z.string()).min(1), cover: z.string().optional(),
    coverAlt: z.string().optional(), featured: z.boolean().default(false),
    draft: z.boolean().default(false)
  })
});
export const collections = { posts };
