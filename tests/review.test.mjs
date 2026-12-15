import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import test from "node:test";
import { verify } from "../scripts/check-dist.mjs";
import { changedPosts } from "../src/lib/changed-posts.mjs";

function fixture(t) {
  const dir = mkdtempSync(path.resolve(".review-test-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
}

test("collect changed posts once, including image-only edits and deletions", () => {
  assert.deepEqual(changedPosts([
    "src/content/posts/new.md", "src/content/posts/images/new/fig.png",
    "public/images/cover.png", "src/content/posts/images/draft/fig.jpg",
    "src/content/posts/removed.md", "public/images/logo.png", "templates/post-template.md"
  ], slug => ["new", "cover", "draft"].includes(slug)), ["new", "cover", "draft", "removed"]);
});

test("rewrite only local HTML attributes for offline use and check anchors", async t => {
  const root = fixture(t);
  const index = path.join(root, "index.html");
  mkdirSync(path.join(root, "图"));
  writeFileSync(path.join(root, "图/index.html"), '<p id="标题">文本</p>');
  writeFileSync(index, `<a href="/blog/图/?x=1#标题">文章</a><a href="https://example.org/">外链</a>
    <code>src="/blog/example.png"</code>`);
  await verify(root, { base: "/blog", portable: true });
  const html = readFileSync(index, "utf8");
  assert.ok(html.includes(encodeURI("图/index.html?x=1#标题")));
  assert.ok(html.includes('href="https://example.org/"'));
  assert.ok(html.includes('src="/blog/example.png"'));
  await verify(root, { base: "/" });
  for (const [url, error] of [["/blog/图/#bad", /missing anchor/], ["/blog/bad.png", /missing local file/], ["/posts/", /outside site/]]) {
    writeFileSync(index, '<a href="' + url + '">check</a>');
    await assert.rejects(verify(root, { base: "/blog" }), error);
  }
});

test("a review includes only selected drafts and cannot leak into a production build", t => {
  const cwd = fixture(t);
  for (const item of ["astro.config.mjs", "public", "src"]) {
    cpSync(item, path.join(cwd, item), { recursive: true, filter: file => file !== path.join("src", "content") });
  }
  const posts = path.join(cwd, "src/content/posts");
  mkdirSync(posts, { recursive: true });
  for (const name of ["published", "selected", "unrelated"]) {
    writeFileSync(path.join(posts, name + ".md"), [
      "---", "title: " + name, "summary: test", "date: 2026-01-01", "tags: [test]",
      "author: Team", "draft: " + (name !== "published"), "---", "## Heading", "Text"
    ].join("\n"));
  }
  const run = (...args) => execFileSync(process.execPath, args, { cwd, env: { ...process.env, BASE_PATH: "/blog" } });
  run("../scripts/review.mjs", "selected");
  run("--input-type=module", "-e", 'import { build } from "astro"; await build({})');
  const preview = readFileSync(path.join(cwd, "dist-review/index.html"), "utf8");
  const production = readFileSync(path.join(cwd, "dist/index.html"), "utf8");
  assert.deepEqual(readdirSync(path.join(cwd, "dist-review/posts")).sort(), ["published", "selected"]);
  assert.deepEqual(readdirSync(path.join(cwd, "dist/posts")), ["published"]);
  assert.match(preview, /posts\/selected\/index.html/);
  assert.match(preview, /草稿，合入后不发布/);
  assert.doesNotMatch(preview, /posts\/unrelated/);
  assert.match(production, /\/blog\/posts\/published\//);
  assert.doesNotMatch(production, /posts\/(selected|unrelated)|审稿预览|noindex/);
});
