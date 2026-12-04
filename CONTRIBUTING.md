# 向 vLLM Ascend Blog 投稿

本仓库维护 vLLM Ascend 博客文章与静态站点源码，投稿目标分支为 `vllm-ascend/blog:main`。当前站点处于**正式上线前的内部筹备与预览阶段**，既有内部预览稿保留可见，尚未定稿或待定时发布的文章可通过 `draft: true` 暂存在仓库中。

你可以直接复制仓库预置的 [文章模板](templates/post-template.md) 起步，或参考 [Kimi K3.1 Pro 开箱稿](src/content/posts/kimi-k31-pro-unboxing.md)、[AgentX 评测示例稿](src/content/posts/agentx-kimi-serving.md) 了解典型技术文章的结构、命令脱敏方式与参考资料引用。

---

## 1. 从模板创建稿件

有仓库写入权限的作者从最新 `main` 创建主题分支；外部贡献者先 fork 本仓库，再在自己的 fork 中创建分支。

将 [templates/post-template.md](templates/post-template.md) 复制到 [src/content/posts/](src/content/posts/) 下，并用有意义的英文短横线名称命名（例如 `prefill-latency.md`）：

```bash
# Linux / macOS (Bash)
cp templates/post-template.md src/content/posts/prefill-latency.md
```

```powershell
# Windows (PowerShell)
Copy-Item templates/post-template.md src/content/posts/prefill-latency.md
```

> **URL 与文件名约定**：文件名直接决定上线后的固定路径 `posts/<slug>/`（如 `posts/prefill-latency/`）。后续勘误或更新文章时请保留原文件名，避免已分享出去的链接失效。

### Frontmatter 字段说明

完整校验逻辑定义在 [src/content.config.ts](src/content.config.ts)：

| 字段 | 必填 | 默认值 | 说明与约束 |
| :--- | :--- | :--- | :--- |
| `title` | 是 | — | 文章标题 |
| `summary` | 是 | — | 列表与搜索摘要，**最多 240 个字符** |
| `date` | 是 | — | 发布日期（格式 `YYYY-MM-DD`）；首页按日期倒序排列，未来日期同样会展示 |
| `author` | 是 | — | 对外展示的作者或团队署名（正式发布前请确认替换占位字样） |
| `tags` | 是 | — | 字符串数组，至少包含 1 个主题标签（如 `["性能分析", "模型部署"]`） |
| `draft` | 否 | `false` | 设为 `true` 时，首页、搜索、标签与归档均跳过该稿，也不会生成网页；**模板默认设为 `true` 防误发**，本地预览与正式发布时改为 `false` 或移除该行 |
| `cover` | 否 | — | 封面图路径（文件放 `public/images/`，此处填 `images/<slug>.png`，勿带前导 `/`） |
| `coverAlt` | 否 | — | 封面图的无障碍替代文本（配置 `cover` 时建议一并填写） |
| `featured` | 否 | `false` | 是否推荐展示；多个推荐稿中最新一篇占据首页头图位，侧栏“推荐阅读”最多列 5 篇（需要推荐时可在 PR 中说明） |

---

## 2. 正文排版、图片与技术口径规范

- **目录层级**：正文中的二级标题（`##`）与三级标题（`###`）会自动生成右侧悬浮目录。
- **图片路径**：
  - **封面图**：放入 `public/images/<slug>.png`，在 Frontmatter 中填写 `cover: "images/<slug>.png"`。
  - **正文插图**：与文章一同提交至 `src/content/posts/images/<slug>/`，正文中用相对路径 `![说明文字](./images/<slug>/diagram.png)` 引用。
- **站内文章互链（避免子路径断链）**：引用本博客的其他文章时，请统一使用相对路径 `../<other-slug>/`（例如 `[拆解首 token 延迟](../first-token/)`），**不要**写 `/posts/...` 或 `/blog/posts/...`，以确保根路径 `/` 与正式站 `/blog/` 子路径都能通过链接校验器。
- **技术可复核与脱敏要求**：
  - 写明适用的模型、权重格式、昇腾硬件型号（如 Atlas 800I A3 / 950DT）及 `vLLM` / `vLLM-Ascend` 版本前提；
  - 区分数字性质：算账演示请注明“假设数值”，引用公开评测请链接原始出处，亲测数据请写明并行配置、输入输出长度、并发度、单位与统计口径；
  - 提交前检查所有命令、配置、截图与日志，将内部 IP、机器名、私有路径与凭据替换为 `<PROXY_IP>`、`<LOCAL_MODEL_PATH>` 等占位符并说明替换方式。

---

## 3. 本地预览与生产构建校验

环境要求 **Node.js 24.13.0 至 24.x**。将你正在编写的文章设为 `draft: false` 后，在仓库根目录启动开发预览：

```bash
npm ci
npm run dev
```

打开终端提示的本地地址，从首页点进新文章，确认标题、摘要、表格、代码块、图片和右侧目录显示正常。

提交前请模拟正式项目站 `/blog` 子路径跑一次完整的生产构建与静态产物校验（`verify` 会逐页检查所有站内链接、图片资源和标题锚点）：

```bash
# Linux / macOS (Bash)
BASE_PATH=/blog SITE_URL=https://vllm-ascend.github.io npm run build
BASE_PATH=/blog SITE_URL=https://vllm-ascend.github.io npm run verify
BASE_PATH=/blog SITE_URL=https://vllm-ascend.github.io npm run preview
```

```powershell
# Windows (PowerShell)
$env:BASE_PATH = "/blog"; $env:SITE_URL = "https://vllm-ascend.github.io"
npm run build
npm run verify
npm run preview
```

> `npm run verify` 负责校验站内资源与锚点；正文中引用的外部文档、GitHub PR 或论文链接请手工点开核对一次。

---

## 4. 发起 PR、审稿预览与上线核验

将文章与配套图片提交到主题分支并推送，向 `vllm-ascend/blog` 的 `main` 分支发起 Pull Request（仓库已提供 PR 模板供逐项勾选；只需提交源码文件，请勿提交 `dist/`）。

只验证投稿流程时，使用 GitHub Draft PR，验收构建产物后关闭。操作步骤和交接模板见[投稿联调与 Agent 接入](docs/submission-workflow.md)。

- **立即发布 vs. 压稿待发**：常规稿件以 `draft: false`（或省略 `draft`）合入 `main` 后会自动上线；若需要在正式官宣前先把定稿沉淀进主干，可保留 `draft: true` 合入，待发布窗口到来时再提一个移除 `draft: true` 的轻量 PR 即可（注意：已上线过的文章若改回 `draft: true`，下次部署后原网页地址将返回 404）。

| 阶段 | 作者或维护者核验方式 |
| :--- | :--- |
| **PR 已提交** | 查看 PR 底部 **Checks** 中的 **Build and publish the blog → build**（自动执行 `npm ci`、`build` 与 `verify`）。若失败，展开对应步骤日志定位断链或字段格式错误。 |
| **下载 PR 静态预览包** | 进入该次 Actions 运行摘要页，在 **Artifacts** 下载 `blog-preview`（保留 7 天），按 `/blog/` 子路径挂载到本地静态 HTTP 服务查看，或直接在本地检出 PR 分支运行 `npm run preview`。 |
| **PR 已合入 `main`** | 打开 [Pages 发布工作流](https://github.com/vllm-ascend/blog/actions/workflows/pages.yml)，确认 `build` 与 `deploy` 均成功，随后访问线上地址从首页点进文章、刷新深链接并检查标签与目录。 |
| **发布后勘误或撤稿** | 从最新 `main` 新开分支提修订 PR，保留原文件名以维持既有外链有效；如需下线已公开传播的文章，请先由维护者评估旧链接跳转或说明方案。 |

仓库目录结构、部署机制与正式上线前检查项见 [README.md](README.md)。
