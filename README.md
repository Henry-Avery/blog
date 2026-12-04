# vLLM Ascend Blog

本仓库维护 vLLM Ascend 博客的文章内容、静态资源与 Astro 站点模板。主分支 `main` 的更新由 GitHub Actions 自动构建、校验并发布至 GitHub Pages。

- **线上预览地址**：https://vllm-ascend.github.io/blog/
- **如何写稿与提 PR**：[投稿指南（CONTRIBUTING.md）](CONTRIBUTING.md) · [文章起步模板](templates/post-template.md)
- [投稿联调与 Agent 接入](docs/submission-workflow.md) · [Agent 指引](AGENTS.md)
- **CI 与发布记录**：[Build and publish the blog 工作流](https://github.com/vllm-ascend/blog/actions/workflows/pages.yml)

> **当前阶段说明（筹备与内部预览期）**：站点目前尚未正式对外官宣导流，线上保留部分内部预览稿以便核对版式与阅读体验。正式对外上线并接入主文档导航前，请维护者按下方[正式上线前核对清单](#正式上线前核对清单)逐项确认。

---

## 目录结构

```text
├── .github/
│   ├── pull_request_template.md   # 投稿 PR 自检清单
│   └── workflows/pages.yml        # PR 构建校验与 main 自动部署工作流
├── public/
│   ├── favicon.(svg|png|ico)      # 浏览器标签页图标（放入后由 Shell.astro 自动识别挂载）
│   └── images/                    # 导航栏明暗 Logo 与文章封面图
├── scripts/
│   ├── clean-generated-pages.mjs  # 构建前清理已下线/改草稿的历史静态页
│   └── check-dist.mjs             # 产物级站内链接、图片资源与标题锚点校验器
├── src/
│   ├── content.config.ts          # 文章 Frontmatter Schema 定义
│   ├── content/posts/             # 博客 Markdown 正文（draft: true 的稿件不参与生成）
│   ├── components/                # 搜索弹窗、文章卡片与图标组件
│   ├── layouts/                   # 全站外框（Shell.astro）与明暗主题样式
│   └── pages/                     # 首页、文章详情页与标签聚合页路由
└── templates/
    └── post-template.md           # 新文章起步模板（位于 posts/ 外，不会被误构建）
```

---

## 本地开发与校验

环境要求 **Node.js 24.13.0 至 24.x** 与 `npm`：

```bash
npm ci
npm run dev        # 启动本地热更新预览
npm run build      # 生成静态产物至 dist/
npm run verify     # 校验 dist/ 内所有站内链接、资源文件与目录锚点
npm run preview    # 预览构建后的静态站点
```

若需在本地复现正式站点的 `/blog` 子路径行为，请在构建与预览时注入环境变量 `BASE_PATH=/blog` 与 `SITE_URL=https://vllm-ascend.github.io`（Bash 与 PowerShell 完整命令见 [CONTRIBUTING.md](CONTRIBUTING.md#3-本地预览与生产构建校验)）。

---

## 部署与运维说明

1. **自动构建与发布**：
   - `pull_request` 事件仅运行 `build` 任务（执行依赖安装、静态构建与 `npm run verify`），并上传保留 7 天的 `blog-preview` 静态产物包，不触发线上部署。
   - 合入 `main` 分支（`push`）或手动触发 `workflow_dispatch` 时，在校验通过后自动将同一份 `dist/` 发布至 `github-pages` 环境。
2. **路径与自定义域名切换**：
   - 当前默认按组织项目站路径发布（`SITE_URL=https://vllm-ascend.github.io`，`BASE_PATH=/blog`）。
   - 若后续切换至独立域名，可在仓库 `Settings → Secrets and variables → Actions → Variables` 中配置 `BLOG_SITE_URL=https://你的域名` 与 `BLOG_BASE_PATH=/`，并在 Pages 设置与 DNS 服务商处完成域名绑定及 HTTPS 强制跳转。
3. **浏览器标签页图标（Favicon）**：
   - [src/layouts/Shell.astro](src/layouts/Shell.astro) 在构建时按 `favicon.svg` → `favicon.png` → `favicon.ico` 的优先级自动检测 `public/` 目录；将透明底图标文件放入 `public/favicon.png`（或 `favicon.svg`）提交即可自动生效并通过资源校验。
4. **回退与撤稿**：
   - 需要回滚模板或撤回变更时，在 `main` 上 revert 对应提交即可触发重建发布。
   - 若文章链接已对外公开分享，修订时请保留原 Markdown 文件名以维持 URL 稳定。`vllm-project/vllm-ascend` 主文档仓仅提供外部导航入口，与本博客仓独立部署、互不阻塞。

---

## 正式上线前核对清单

对外公布博客地址或在 `vllm-project/vllm-ascend` 文档导航栏挂接入口前，建议维护者完成以下收口检查：

- [ ] **稿件与署名核查**：逐篇检查 `src/content/posts/` 下未标 `draft: true` 的公开文章，将内部预览期的占位署名（如 `author: "示例稿"`）替换为正式作者或团队署名；仅供排版的示例稿确认保留 `draft: true`。
- [ ] **品牌与标签页图标**：确认透明底 `public/favicon.png`（或 `favicon.svg`）已放入仓库，页眉明暗 Logo、顶部 `Docs` / `GitHub` 外链及页脚版权信息符合社区规范。
- [ ] **分支保护规则**：在仓库 `Settings → Rules → Rulesets`（或 `Branches`）中保护 `main` 分支——禁止强推与删除、要求通过 PR 合入，并将 **`build`** 设为必过状态检查（Required status check）。
- [ ] **外部投稿策略**：在 `Settings → Actions → General` 中确认外部贡献者 Fork PR 工作流策略设为 *Require approval for first-time contributors*。
- [ ] **线上端到端验收**：用桌面端与移动端视口访问 `https://vllm-ascend.github.io/blog/`，依次检查首页筛选与搜索、文章深链接直接刷新、右侧目录跳转、标签页及明暗主题切换。
