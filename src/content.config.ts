import { defineCollection, z } from "astro:content";
import { glob } from "astro/loaders";
const requiredText = z.string().regex(/\S/, "不能留空");
const posts = defineCollection({
  loader: glob({ pattern: "*.md", base: "./src/content/posts" }),
  schema: z.object({
    title: requiredText, summary: requiredText.max(240), date: z.coerce.date(),
    author: requiredText, tags: z.array(requiredText).min(1),
    cover: z.string().regex(/^images\/(?!.*\.\.\/).+\.(avif|gif|jpe?g|png|svg|webp)$/i,
      "请使用 public/images/ 下的图片，路径写作 images/<slug>.png").optional(),
    coverAlt: z.string().optional(), featured: z.boolean().default(false),
    draft: z.boolean().default(false)
  }).refine(post => post.draft || !/^(作者或团队署名|示例稿(?:\s*·.*)?)$/.test(post.author.trim()),
    { path: ["author"], message: "发布前请将模板或示例署名替换为实际作者或团队" })
});
export const collections = { posts };
