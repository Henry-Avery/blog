import { previewSlugs } from "../src/lib/changed-posts.mjs";

const marker = "<!-- vllm-ascend-blog:post-preview -->";

function matchesRun(pr, run) {
  if (pr.base.ref !== "main") return false;
  if (run.event === "push") {
    return pr.state === "closed" && pr.merged_at && pr.merge_commit_sha === run.head_sha;
  }
  return pr.state === "open" && pr.head.sha === run.head_sha &&
    pr.head.ref === run.head_branch && pr.head.repo?.id === run.head_repository.id;
}

async function resolvePR(github, repo, run) {
  if (run.path !== ".github/workflows/pages.yml" || !run.head_sha || !run.head_branch) return;
  let candidates;
  if (run.event === "pull_request" && ["success", "failure"].includes(run.conclusion) && run.head_repository?.id) {
    // GitHub can omit pull_requests on runs from forks. Match all three fields on the live PR.
    candidates = await github.paginate(github.rest.pulls.list, { ...repo, state: "open", base: "main", per_page: 100 });
  } else if (run.event === "push" && run.head_branch === "main" && run.conclusion === "success") {
    // Retire an existing comment only after the exact merge has been deployed.
    candidates = await github.paginate(github.rest.repos.listPullRequestsAssociatedWithCommit,
      { ...repo, commit_sha: run.head_sha, per_page: 100 });
  } else return;
  const matches = candidates.filter(pr => matchesRun(pr, run));
  if (matches.length === 1) return matches[0].number;
}

export async function updatePreview(github, repo, number, site, run) {
  if (run) {
    number = await resolvePR(github, repo, run);
    if (!number) return;
  }
  if (!Number.isSafeInteger(number) || number < 1) throw Error("Invalid PR number");
  const { pulls, issues, repos } = github.rest;
  const pr = { ...repo, pull_number: number };
  const issue = { ...repo, issue_number: number };
  // Read current state even for a delayed event or a manual refresh.
  const current = async () => (await pulls.get(pr)).data;
  const initial = await current();
  const { state, head, base } = initial;
  if (base.ref !== "main" || (run && !matchesRun(initial, run))) return;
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
    ? [...links, "", "[查看检查结果](" + checks + ") · 预览随提交更新，PR 关闭后结束。构建通过后，可在运行摘要下载 `blog-preview`。"].join("\n")
    : state === "open" ? "本次变更已不含可预览的稿件。" : "PR 已关闭，审稿预览已结束。";
  const body = `${marker}\n### 博客审稿 · \`${head.sha.slice(0, 8)}\`\n\n${message}`;
  if (previous?.body === body) return;
  const latest = await current();
  if (latest.head.sha !== head.sha || latest.state !== state || latest.base.ref !== "main" ||
      (run && !matchesRun(latest, run))) return;
  if (previous) await issues.updateComment({ ...repo, comment_id: previous.id, body });
  else await issues.createComment({ ...issue, body });
}
