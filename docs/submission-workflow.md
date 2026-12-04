# 博客投稿联调与 Agent 接入

## 确认投稿用途

文章 frontmatter 的 `draft` 决定文章是否生成静态页面。GitHub 的 Draft PR 状态阻止该 PR 被合并。

| 用途 | 文章的 `draft` | PR 操作 |
| --- | --- | --- |
| 正式发布 | `false` 或省略 | 提到 `vllm-ascend/blog:main`，按仓库要求通过检查和审阅后合并，随后核对 Pages。 |
| 定稿待发 | `true` | 可先合入 `main`，到发布窗口再提 PR 将 `draft` 改为 `false`。 |
| 只验证投稿链路 | 需要生成预览时设为 `false` | 开 GitHub Draft PR，验收预览后关闭。 |

## 从 fork 投稿

1. 先更新上游 `main`，从它开主题分支。按[投稿指南](../CONTRIBUTING.md)填写元数据，保留实际署名，把正文和对应配图提交到 fork。
2. 用与线上相同的 `/blog` 子路径构建和校验。项目使用 Node.js 24.13.0 至 24.x。

   ```bash
   export BASE_PATH=/blog SITE_URL=https://vllm-ascend.github.io
   npm ci
   npm run build
   npm run verify
   ```

3. 查看上游 `main` 到投稿分支的比较结果，并按 fork、分支和目标分支查询现有 PR。已有 PR 时继续用同一个 PR。下面以 `Henry-Avery` 的投稿分支为例。

   ```bash
   gh api --method GET repos/vllm-ascend/blog/pulls \
     -f head='Henry-Avery:post/ascend-community-resources' \
     -f base=main -f state=open --jq '.[].html_url'
   ```

4. 创建 PR 时选择上游 `vllm-ascend/blog` 的 `main` 为 base，个人 fork 的主题分支为 head。填写文章路径、发布意图和已跑过的检查。使用 `gh pr create` 时，通过 `--head '<fork-owner>:<branch>'` 指定来源，联调加 `--draft`。如果提示 `Resource not accessible by integration`，核对当前登录账号和 GitHub App 的仓库授权。作者也可以用自己的 GitHub 登录选择相同分支并发起 PR。 [GitHub 比较页面](https://github.com/vllm-ascend/blog/compare)

## 验收联调 PR

1. 用小样稿覆盖 frontmatter、封面、正文插图、二三级标题和相对站内链接。命令示例使用占位符，验证数据注明其性质。
2. 打开 PR 的 **Checks**，查看 **Build and publish the blog → build**。它运行 `npm ci`、`npm run build` 和 `npm run verify`。如果 GitHub 提示首次外部贡献需要批准，维护者可在 PR 上批准该次工作流。
3. 从 Actions 运行的 **Artifacts** 下载 `blog-preview`，有效期为 7 天。把解压出的站点放在静态服务根目录的 `blog/` 子目录，通过 `/blog/posts/<slug>/` 检查正文、图片、目录锚点和站内链接。也可以在同一提交下运行上述构建命令和 `npm run preview`。
4. 记录 PR、提交 SHA、Actions 运行链接和预览结果，然后关闭联调 Draft PR。准备发布的稿件另用正常投稿流程。

PR #7 从 fork 验证了封面、正文插图、标题锚点和相对站内链接，构建成功并生成了 `blog-preview`。测试稿当时设为 `draft: false`，合进 `main` 后随 Pages 公开。采用 Draft PR 可以保留同样的预览验收，并阻止测试稿直接合并。 [PR #7](https://github.com/vllm-ascend/blog/pull/7) · [联调构建](https://github.com/vllm-ascend/blog/actions/runs/46594022525)

## 核对发布和下线

正式稿合并后，在 [Pages 工作流](https://github.com/vllm-ascend/blog/actions/workflows/pages.yml)找到对应 `main` 提交的运行，确认 `build` 和 `deploy` 成功。打开线上文章深链接，检查首页入口和正文配图。

临时样稿误发时，从最新 `main` 提清理 PR，撤销该稿及其专用配图。部署成功后检查旧稿地址已下线、首页和搜索中已移除。处理已对外分享的正式文章时，按[投稿指南](../CONTRIBUTING.md#4-发起-pr审稿预览与上线核验)评估旧链。

## 交给另一个 Agent

> 请处理 `vllm-ascend/blog:main` 的博客投稿。稿件路径 `<Markdown 路径>`，个人 fork `<owner>/blog`，提交分支 `<branch>`。本次用途为 `<正式发布 / 定稿待发 / 只做联调>`。按 `CONTRIBUTING.md` 构建校验，检查是否已有 PR，再按用途提交。交付 PR 链接、实际提交 SHA、CI 结果和预览或文章链接。遇到权限或检查失败时，提供具体报错和需要维护者处理的操作。
