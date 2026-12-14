import { execFileSync } from "node:child_process";
import { appendFileSync, existsSync, rmSync, writeFileSync } from "node:fs";
import { build } from "astro";
import { verify } from "./check-dist.mjs";

const posts = "src/content/posts/";
const output = "dist-review";

function hasPost(slug) {
  return existsSync(posts + slug + ".md");
}

export function changedPosts(files, exists = hasPost) {
  const slugs = new Set();
  for (const file of files) {
    const post = file.match(/^src\/content\/posts\/([^/]+)\.md$/);
    const image = file.match(/^src\/content\/posts\/images\/([^/]+)\//);
    const cover = file.match(/^public\/images\/([^/]+)\.[^.]+$/);
    const asset = image?.[1] ?? cover?.[1];
    if (post) slugs.add(post[1]);
    if (asset && exists(asset)) slugs.add(asset);
  }
  return [...slugs];
}

async function review(args) {
  const pr = args.length === 1 && args[0] === "--pr";
  // pull_request checks out the test merge. Its first parent is the exact base.
  const slugs = pr ? changedPosts(execFileSync("git", [
    "diff", "--name-only", "--no-renames", "-z", "HEAD^1", "HEAD", "--", posts, "public/images/"
  ], { encoding: "utf8" }).split("\0")) : args;
  for (const slug of slugs) {
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) throw Error("Invalid post slug: " + slug);
    if (!pr && !hasPost(slug)) throw Error("Unknown post: " + slug);
  }
  const selected = slugs.filter(hasPost);
  const sha = pr ? process.env.REVIEW_HEAD : undefined;
  rmSync(output, { recursive: true, force: true });
  await build({
    outDir: output,
    vite: { define: { __BLOG_REVIEW__: JSON.stringify({ slugs: selected, sha }) } }
  });
  await verify(output, { portable: true });
  const lines = [];
  for (const slug of slugs) {
    const page = "posts/" + slug + "/index.html";
    const included = existsSync(output + "/" + page);
    if (included !== selected.includes(slug)) throw Error("Unexpected review output: " + page);
    if (!pr) continue;
    const state = existsSync("dist/" + page) ? "合入后发布" : "草稿，合入后不发布";
    lines.push("- `" + page + "` · " + (included ? state : "已移除"));
  }
  if (sha && process.env.GITHUB_STEP_SUMMARY) {
    if (!lines.length) lines.push("未改动文章或对应图片，本次仅预览正式稿。");
    writeFileSync(output + "/blog-preview.txt", sha + "\n");
    appendFileSync(process.env.GITHUB_STEP_SUMMARY, [
      "## 博客审稿预览", "", "投稿版本 `" + sha + "`，按与目标分支合并后的内容构建。",
      "", ...lines, ""
    ].join("\n"));
  }
  console.log("Open " + output + "/index.html");
}

if (import.meta.main) await review(process.argv.slice(2));
