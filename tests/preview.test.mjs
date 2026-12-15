import assert from "node:assert/strict";
import test from "node:test";
import { updatePreview } from "../scripts/preview-comment.mjs";
import { fetchPost, imageURL, parsePost } from "../src/preview.mjs";

const sha = "a".repeat(40);
const post = { filename: "src/content/posts/hello.md", status: "added" };
const image = { filename: "src/content/posts/images/hello/fig.png", status: "modified" };
const repo = { owner: "example", repo: "blog" };

function workflow() {
  const pr = { state: "open", base: { ref: "main" }, head: { sha } };
  const files = [post, image];
  const comments = [];
  const writes = [];
  const github = {
    paginate: fn => fn(),
    rest: {
      pulls: { get: () => ({ data: pr }), listFiles: () => files },
      repos: { getContent: ({ ref }) => {
        assert.equal(ref, pr.head.sha);
        return { data: [{ type: "file", name: "hello.md" }] };
      } },
      issues: {
        listComments: () => comments,
        createComment: ({ body }) => {
          writes.push("create");
          comments.push({ id: 4, user: { login: "github-actions[bot]" }, body });
        },
        updateComment: ({ body, comment_id }) => {
          writes.push(comment_id);
          comments.find(c => c.id === comment_id).body = body;
        }
      }
    }
  };
  return { pr, files, comments, writes, github,
    run: () => updatePreview(github, repo, 12, new URL("https://example.github.io/blog/")) };
}

test("one bot comment follows the latest revision, image-only edits and closure", async () => {
  const { pr, files, comments, writes, run } = workflow();
  await run();
  const bot = comments[0];
  assert.equal(bot.body.split("/preview/?pr=12&post=hello").length, 2);
  assert.ok(bot.body.includes("[查看检查结果](https://github.com/example/blog/pull/12/checks)"));
  comments.unshift({ id: 9, user: { login: "reviewer" }, body: bot.body });
  await run();
  files.shift();
  pr.head = { sha: "b".repeat(40) };
  await run();
  assert.ok(bot.body.includes(pr.head.sha));
  pr.state = "closed";
  await run();
  assert.doesNotMatch(bot.body, /\/preview\/|\/checks/);
  assert.deepEqual(writes, ["create", 4, 4]);
});

test("skip site changes and removed posts, and never publish an outdated run", async () => {
  const { files, writes, github, run } = workflow();
  files.splice(0, 2, { ...post, status: "removed" }, { filename: "public/images/logo.png" },
    { filename: "src/content/posts/[untrusted].md" });
  await run();
  files.push(post);
  github.rest.issues.listComments = () => {
    github.rest.pulls.get = () => ({ data: { head: { sha: "c".repeat(40) }, state: "open" } });
    return [];
  };
  await run();
  assert.deepEqual(writes, []);
});

const source = `---
title: Title
author: Team
date: 2026-01-01
tags: [demo]
draft: true
---
## Section
<b>raw</b>

| item | value |
| ---- | ----- |
| A | 2 |`;

test("resolve an open PR, limit the preview to changed posts and pin images to the same SHA", async () => {
  const urls = [];
  const request = async url => {
    urls.push(url);
    if (url.endsWith("/12")) return Response.json({ head: { sha }, state: "open", changed_files: 101 });
    if (url.includes("/files?")) return Response.json(url.endsWith("page=1") ? [] : [image]);
    return new Response(source);
  };
  const read = slug => fetchPost("example/blog", "12", slug, request);
  const result = await read("hello");
  assert.equal(result.meta.draft, true);
  assert.match(result.html, /<table>/);
  assert.doesNotMatch(result.html, /<b>/);
  assert.equal(urls.at(-1), `https://raw.githubusercontent.com/example/blog/${sha}/src/content/posts/hello.md`);
  assert.equal(imageURL("./images/hello/fig.png", result.posts), result.posts + "images/hello/fig.png");
  assert.equal(imageURL("https://example.org/fig.png", result.posts), null);
  await assert.rejects(read("unrelated"), /not in this PR/);
  await assert.rejects(read("../other"), /Invalid preview/);
  assert.equal(urls.filter(url => url.endsWith(".md")).length, 1);
  assert.equal(await fetchPost("example/blog", "12", "hello", () => Response.json({ state: "closed" })), null);
  assert.throws(() => parsePost(source.replace("true", '"true"')), /Invalid frontmatter/);
});
