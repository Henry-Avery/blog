# vLLM Ascend Blog 的 Agent 指引

投稿目标为 `vllm-ascend/blog:main`。开始前阅读[投稿指南](CONTRIBUTING.md)和[投稿联调与 Agent 接入](docs/submission-workflow.md)。

- 从上游最新 `main` 开主题分支。提交前对比目标分支，确认稿件、插图和其他改动都属于本次任务。
- 正文放在 `src/content/posts/<slug>.md`，正文插图放在 `src/content/posts/images/<slug>/`。保留作者署名和已使用的文章路径。
- 使用 Node.js 24.13.0 至 24.x。按投稿指南在 `/blog` 子路径运行 `npm ci`、`npm run build` 和 `npm run verify`。
- 流程联调使用 GitHub Draft PR，验收 `blog-preview` 后关闭。正式稿按发布意图设置文章的 `draft` 字段，合并后检查 Pages 部署和线上文章。
- 交接时给出 PR 链接、提交 SHA、构建结果及预览或上线地址。遇到权限或检查阻塞时，写明失败的操作和需要维护者处理的步骤。
