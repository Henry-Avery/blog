import { previewSlugs } from "../src/lib/changed-posts.mjs";

const marker = "<!-- vllm-ascend-blog:post-preview -->";

export async function updatePreview(github, repo, number, site) {
  if (!Number.isSafeInteger(number) || number < 1) throw Error("Invalid PR number");
  const { pulls, issues, repos } = github.rest;
  const pr = { ...repo, pull_number: number };
  const issue = { ...repo, issue_number: number };
  // Read current state even for a delayed event or a manual refresh.
  const current = async () => (await pulls.get(pr)).data;
  const { state, head, base } = await current();
  if (base.ref !== "main") return;
  const comments = await github.paginate(issues.listComments, { ...issue, per_page: 100 });
  const previous = comments.find(c => c.user?.login === "github-actions[bot]" && c.body?.startsWith(marker));
  let links = [];
  if (state === "open") {
    const files = await github.paginate(pulls.listFiles, { ...pr, per_page: 100 });
    const candidates = previewSlugs(files);
    if (candidates.length) {
      const { data } = await repos.getContent({ ...repo, path: "src/content/posts", ref: head.sha });
      const posts = new Set(data.filter(f => f.type === "file").map(f => f.name));
      const root = site.href.replace(/\/+$/, "");
      links = candidates.filter(s => posts.has(s + ".md")).map(slug => {
        const preview = root + "/preview/?pr=" + number + "&post=" + slug;
        const source = `https://github.com/${repo.owner}/${repo.repo}/blob/${head.sha}/src/content/posts/${slug}.md`;
        return `- [在线预览 · ${slug}](${preview}) · [GitHub 原稿](${source})`;
      });
    }
  }
  if (!links.length && !previous) return;
  const checks = "https://github.com/" + repo.owner + "/" + repo.repo + "/pull/" + number + "/checks";
  const message = links.length
    ? [...links, "", "[查看检查结果](" + checks + ") · 预览随提交更新。构建通过后，可在运行摘要下载 `blog-preview`。"].join("\n")
    : state === "open" ? "本次变更已不含可预览的稿件。" : "PR 已关闭，审稿预览已结束。";
  const body = `${marker}\n### 博客审稿 · \`${head.sha.slice(0, 8)}\`\n\n${message}`;
  if (previous?.body === body) return;
  const latest = await current();
  if (latest.head.sha !== head.sha || latest.state !== state) return;
  if (previous) await issues.updateComment({ ...repo, comment_id: previous.id, body });
  else await issues.createComment({ ...issue, body });
}
