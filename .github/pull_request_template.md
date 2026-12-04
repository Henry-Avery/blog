## 文章概述

- **目标读者与问题**：
- **文章路径**：`posts/<slug>/`

选择发布用途。

- [ ] 立即发布（`draft: false` 或未设置）
- [ ] 暂存草稿待发（`draft: true`）
- [ ] 仅做投稿联调。创建 Draft PR 并在验收后关闭。 [投稿联调指南](https://github.com/vllm-ascend/blog/blob/main/docs/submission-workflow.md#验收联调-pr)

## 提交前核对

- [ ] Frontmatter 必填项（`title`、`summary` ≤ 240 字、`date`、`author`、`tags`）已填写，署名已确认为正式对外名称（非占位符）
- [ ] 文中命令、日志与截图已脱敏（无内部 IP、私有域名、账号或密钥），环境变量与路径占位符已说明
- [ ] 性能/精度数字已标明性质（示例推演 / 公开引用附链接 / 实测附软硬件版本与统计口径）
- [ ] 本地已按 `/blog` 子路径执行 `npm run build && npm run verify` 且校验通过
