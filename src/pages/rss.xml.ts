import type { APIRoute } from "astro";
import { articles, postUrl } from "../blog";
const xml = (value: string) => value.replace(/[<>&"']/g, c => ({"<":"&lt;", ">":"&gt;", "&":"&amp;", '"':"&quot;", "'":"&apos;"})[c]!);
export const GET: APIRoute = async ({ site }) => {
  const posts = await articles();
  const home = new URL(import.meta.env.BASE_URL, site!);
  const items = posts.map(p => {
    const url = new URL(postUrl(p), site!).href;
    return `<item><title>${xml(p.data.title)}</title><link>${xml(url)}</link><guid isPermaLink="true">${xml(url)}</guid><description>${xml(p.data.summary)}</description><pubDate>${p.data.date.toUTCString()}</pubDate>${p.data.tags.map(tag => `<category>${xml(tag)}</category>`).join("")}</item>`;
  }).join("");
  return new Response(`<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>vLLM Ascend Blog</title><link>${xml(home.href)}</link><description>昇腾推理工程实践与社区文章（独立演示站）</description><language>zh-CN</language>${items}</channel></rss>`, {headers: {"Content-Type":"application/rss+xml; charset=utf-8"}});
};
