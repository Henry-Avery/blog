import {getCollection, type CollectionEntry} from "astro:content";
export type Post = CollectionEntry<"posts">;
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
  const published = await getCollection("posts", ({data}) => !data.draft);
  return published.sort((a,b) => +b.data.date - +a.data.date || a.id.localeCompare(b.id));
}
