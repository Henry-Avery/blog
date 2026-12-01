# 向 vLLM Ascend Blog 投稿

文章以 Markdown 提交到 `vllm-ascend/blog:main`。从 [AgentX 示例稿](src/content/posts/agentx-kimi-serving.md) 可以看到一篇技术文章怎样组织摘要、可复用命令和来源。

## 1. 在分支上准备稿件

有仓库写入权限的作者从最新 `main` 创建主题分支。外部作者先 fork 本仓库，在自己的 fork 中创建分支。每篇稿件在 [src/content/posts/](src/content/posts/) 下使用一个独有的 Markdown 文件，例如 `prefill-latency.md`。文件名决定站点路径 `posts/prefill-latency/`；更正文章时保留文件名，原有链接就能继续使用。

```markdown
---
title: "如何测量一次请求的首 token 时延"
summary: "沿一条流式请求解释计时起点、首块到达时间和测量单位。"
date: 2026-12-01
author: "作者署名"
tags: ["性能分析"]
---

## 测量时先固定哪些条件

从读者要解决的问题写起，并给出可核对的步骤或来源。
```

- `title`、`summary`、`date`、`author`、`tags` 为必填字段。摘要最多 240 个字符，标签至少一项。将示例日期和署名换为实际值。首页按日期倒序收录文章，未来日期也会显示；待发稿可保留在分支或草稿 PR。[字段定义](src/content.config.ts)
- 要把稿件留在仓库待发，在 Markdown 开头的字段中添加 `draft: true`。首页、搜索、标签和归档会跳过该稿，也不会生成文章页。已经发布过的稿件改为草稿后，下一次部署会让旧文章链接返回 404。仓库中的 Markdown 仍然公开可读。
- 在自己的分支上移除 `draft: true` 或改为 `draft: false` 即可本地预览。准备发布时，确认署名，按下方流程提交该改动；合入并部署后，文章会出现在原文件名对应的地址。未填写 `draft` 的稿件默认发布。
- 封面可选。将文件放在 `public/images/`，元数据填写 `cover: images/prefill-latency.png` 和相应的 `coverAlt`。正文插图可与文章一起提交到 `src/content/posts/images/prefill-latency/`，用 `![请求时间线](./images/prefill-latency/timeline.png)` 引用。
- 二、三级标题会进入文章目录。普通稿件沿用默认的 `featured: false`；需要推荐时可在 PR 中说明。多个推荐稿中最新一篇占首页头图，侧栏最多列五篇。[首页展示逻辑](src/pages/index.astro)
- 技术稿写清适用的模型、软硬件版本与前提。引用公开结果请链接原始资料；亲测数字请注明配置、单位和统计口径；示例命令需说明读者应替换的参数。发布前检查命令、截图和日志，使用可公开的地址、示例值与数据。

## 2. 预览提交内容

使用 Node.js 24.13.0 至 24.x，在仓库根目录运行：

```sh
npm ci
npm run dev
```

从终端给出的地址打开首页，点进新文章。确认标题、图片、代码块和目录可读。结束开发服务器后，用生产构建再核一次：

```sh
npm run build
npm run verify
npm run preview
```

默认的本地预览使用根路径。需要复现正式项目站的路径时，在同一个 shell 给上述三个命令设置 `BASE_PATH=/blog` 和 `SITE_URL=https://vllm-ascend.github.io`。从首页打开文章，刷新深链接，再点标签和目录。站内资源由 `verify` 检查，文中外部参考资料需另行打开核对。

## 3. 向正式仓库发起 PR

把文章与所需图片提交到同一分支并推送。在 GitHub 的 **Compare & pull request** 中，确认 **base repository** 为 `vllm-ascend/blog`、**base** 为 `main`，**head** 为自己的主题分支。普通投稿只需提交源文件，构建会生成 `dist/`。

PR 标题写明文章主题，正文简述目标读者、要回答的问题、可预览的文章路径以及已完成的验证。若稿件含未上机执行的示例，可直接注明。审稿意见在同一分支上修订并推送，已有 PR 会自动更新。

## 4. 查看审稿预览与上线结果

| 阶段 | 作者或维护者如何核验 |
| --- | --- |
| PR 已提交 | 打开 PR 的 **Checks**，进入 **Build and publish the blog → build**。其中依次运行依赖安装、构建和产物校验；失败时展开对应步骤查看日志。 |
| PR 构建成功 | 进入本次 GitHub Actions 运行的摘要，在 **Artifacts** 下载 `blog-preview`，保留 7 天。将解压内容作为 `/blog/` 子目录挂到本地 HTTP 服务，或直接检出 PR 按上节预览。PR 阶段提供的是静态包。 |
| PR 已合入 `main` | 打开该提交触发的 [Pages 工作流](https://github.com/vllm-ascend/blog/actions/workflows/pages.yml)，确认 `build` 和 `deploy` 均成功。沿部署记录的实际地址，从首页进入文章，并刷新文章、检查标签、目录与图片。 |
| 发布后需修订 | 从当前 `main` 新开修订 PR，保留原文章文件名。若需撤稿，先考虑已分享的链接是否要留说明，再由维护者按同一发布流程处理。 |

工作流配置与站点部署设置分别见 [pages.yml](.github/workflows/pages.yml) 和 [README](README.md)。
