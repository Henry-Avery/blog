import { load, JSON_SCHEMA } from "js-yaml";
import { micromark } from "micromark";
import { gfm, gfmHtml } from "micromark-extension-gfm";
import { previewSlugs } from "./lib/changed-posts.mjs";

export function parsePost(source) {
  const match = /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/.exec(source);
  if (!match) throw Error("Missing frontmatter");
  const meta = load(match[1], { schema: JSON_SCHEMA, maxDepth: 8 });
  if (![meta?.title, meta?.author, meta?.date].every(v => typeof v === "string" && v.trim()) ||
      !Array.isArray(meta.tags) || !meta.tags.every(tag => typeof tag === "string") ||
      (meta.draft !== undefined && typeof meta.draft !== "boolean")) throw Error("Invalid frontmatter");
  // Keep raw HTML and dangerous protocols disabled for untrusted submissions.
  const html = micromark(source.slice(match[0].length), {
    extensions: [gfm()], htmlExtensions: [gfmHtml()]
  });
  return { meta, html };
}

export async function fetchPost(repo, number, slug, request = fetch) {
  if (!/^[1-9]\d*$/.test(number) || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) {
    throw Error("Invalid preview URL");
  }
  const api = `https://api.github.com/repos/${repo}/pulls/${number}`;
  const response = await request(api, { cache: "no-store" });
  if (!response.ok) throw Error("Cannot read PR");
  const { state, head, changed_files } = await response.json();
  if (state !== "open") return null;
  // Resolve the live PR once, then pin the Markdown and every image to that revision.
  if (!/^[a-f0-9]{40}$/.test(head.sha)) throw Error("Invalid revision");
  for (let page = 1; ; page++) {
    const files = await request(`${api}/files?per_page=100&page=${page}`, { cache: "no-store" });
    if (!files.ok) throw Error("Cannot read changed files");
    if (previewSlugs(await files.json()).includes(slug)) break;
    if (page * 100 >= changed_files || page >= 30) throw Error("Post not in this PR");
  }
  const root = `https://raw.githubusercontent.com/${repo}/${head.sha}/`;
  const posts = root + "src/content/posts/";
  const text = await request(posts + slug + ".md");
  if (!text.ok) throw Error("Cannot read post");
  return { ...parsePost(await text.text()), root, posts, sha: head.sha };
}

export function imageURL(relative, directory) {
  if (typeof relative !== "string" || !relative) return null;
  const url = new URL(relative, directory);
  return url.href.startsWith(directory + "images/") ? url.href : null;
}
