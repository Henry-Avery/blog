import {getCollection, type CollectionEntry} from "astro:content";
export type Post = CollectionEntry<"posts">;
// Only the review build defines this constant. Production and RTD never opt in.
declare const __BLOG_REVIEW__: { slugs: string[], sha?: string };
export const review = typeof __BLOG_REVIEW__ === "undefined" ? null : __BLOG_REVIEW__;
export const href = (path = "") => import.meta.env.BASE_URL.replace(/\/$/, "") + "/" + path;
export const postUrl = (p: Post) => href("posts/" + p.id + "/");
export const tagUrl = (tag: string) => href("tags/" + encodeURIComponent(tag) + "/");
export const displayDate = (p: Post, month: "short" | "long" = "short") =>
  new Intl.DateTimeFormat("en-US", { month, day: "numeric", year: "numeric", timeZone: "UTC" }).format(p.data.date);
export function minutes(post: Post) {
  const body = post.body || "";
  const units = (body.match(/[\u3400-\u9fff]|[a-z0-9]+/gi) || []).length;
  return Math.max(1, Math.ceil(units / 280));
}
export async function articles() {
  const visible = await getCollection("posts", ({id, data}) => !data.draft || !!review?.slugs.includes(id));
  return visible.sort((a,b) => +b.data.date - +a.data.date || a.id.localeCompare(b.id));
}
