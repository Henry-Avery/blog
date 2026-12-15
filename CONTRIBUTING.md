# 向 vLLM Ascend Blog 投稿

投稿目标分支为 `vllm-ascend/blog:main`。正式稿随主分支部署到[博客首页](https://vllm-ascend.github.io/blog/)。示例稿与待发稿保留 `draft: true`，可以在审稿包中查看。公开仓库中的草稿源码和审稿包均可被他人读取，`public/` 中的文件也会随站点发布，请先脱敏。

从[文章模板](templates/post-template.md)起稿。首篇[社区资料指南](https://vllm-ascend.github.io/blog/posts/vllm-ascend-community-resources/)有表格、正文截图与外部参考资料，可对照[文章源文件](src/content/posts/vllm-ascend-community-resources.md)查看写法。

---

## 1. 从模板创建稿件

有仓库写入权限的作者从最新 `main` 创建主题分支；外部贡献者先 fork 本仓库，再在自己的 fork 中创建分支。

将 [templates/post-template.md](templates/post-template.md) 复制到 [src/content/posts/](src/content/posts/) 下，文件名使用小写英文字母或数字，单词间用短横线分隔（例如 `prefill-latency.md`）。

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
| `draft` | 否 | `false` | 模板中为 `true`，正式构建跳过该稿。审稿时可以保留，准备发布后再改为 `false` 或删除该行 |
| `cover` | 否 | — | 封面图路径（文件放 `public/images/`，此处填 `images/<slug>.png`，勿带前导 `/`） |
| `coverAlt` | 否 | — | 封面图的无障碍替代文本（配置 `cover` 时建议一并填写） |
| `featured` | 否 | `false` | 是否推荐展示；多个推荐稿中最新一篇占据首页头图位，侧栏“推荐阅读”最多列 5 篇（需要推荐时可在 PR 中说明） |

---

## 2. 正文排版、图片与技术口径规范

- **目录层级**：正文中的二级标题（`##`）与三级标题（`###`）会自动生成右侧悬浮目录。
- **图片路径**：
  - **封面图**：放入 `public/images/<slug>.png`，在 Frontmatter 中填写 `cover: "images/<slug>.png"`。
  - **正文插图**：与文章一同提交至 `src/content/posts/images/<slug>/`，正文中用相对路径 `![说明文字](./images/<slug>/diagram.png)` 引用。
- **站内文章互链（避免子路径断链）**：引用本博客的其他文章时，请统一使用相对路径 `../<other-slug>/`（例如 `[社区资料指南](../vllm-ascend-community-resources/)`），**不要**写 `/posts/...` 或 `/blog/posts/...`，以确保根路径 `/` 与正式站 `/blog/` 子路径都能通过链接校验器。
- **技术可复核与脱敏要求**：
  - 写明适用的模型、权重格式、昇腾硬件型号（如 Atlas 800I A3 / 950DT）及 `vLLM` / `vLLM-Ascend` 版本前提；
  - 区分数字性质：算账演示请注明“假设数值”，引用公开评测请链接原始出处，亲测数据请写明并行配置、输入输出长度、并发度、单位与统计口径；
  - 提交前检查所有命令、配置、截图与日志，将内部 IP、机器名、私有路径与凭据替换为 `<PROXY_IP>`、`<LOCAL_MODEL_PATH>` 等占位符并说明替换方式。

---

## 3. 本地预览与生产构建校验

环境要求 **Node.js 24.13.0 至 24.x**。保留模板中的 `draft: true`，用文章文件名去掉 `.md` 后的部分指定稿件。

```bash
npm ci
npm run review -- prefill-latency
```

打开 `dist-review/index.html`，从顶部审稿栏进入文章，检查标题、署名、表格、代码块、图片和目录。可用空格分隔多个稿件名。改稿后重新运行命令即可。审稿包包含正式文章和选中的草稿，独立于 `dist/`。常规 `npm run dev` 仅展示正式稿。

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

将文章与配套图片提交到主题分支并推送，向 `vllm-ascend/blog` 的 `main` 分支发起 Pull Request，按 [PR 模板](.github/pull_request_template.md) 标明发布意向。只提交源码文件，请勿提交 `dist/` 或 `dist-review/`。

**GitHub Draft PR** 控制评审和合入，转为 Ready 时不会改文章字段。**文章的 `draft`** 决定正式站是否生成网页。希望合入即发布时，先确认署名和日期，在同一个 PR 将 `draft` 改为 `false` 并复核最新预览。已上线的文章若改为草稿，下一次部署后原网址会返回 404。

**在线读稿**　打开 PR 的 **Conversation**，点击机器人评论里的「在线预览」读稿，点击「查看检查结果」了解构建进度和失败原因。每篇稿件有独立链接，推送后同一条评论会更新。重新打开链接即可读取最新提交，页面顶部显示版本和发布意向。关闭 PR 后预览结束。仅改站点或模板时不会新增稿件评论。

**核对构建效果**　在线预览用本站样式显示 PR 中的 Markdown 和仓库内图片，会转义原始 HTML。若 GitHub 访问受限，可通过评论中的「GitHub 原稿」查看。核对完整排版、代码高亮或站点改动时，请查看按 PR 与目标分支合并结果生成的审稿包。系统自动选择本次变更的 `src/content/posts/<slug>.md`、正文插图目录 `src/content/posts/images/<slug>/` 和同名封面 `public/images/<slug>.*` 对应的文章。

| 阶段 | 作者或维护者核验方式 |
| :--- | :--- |
| **PR 已提交** | 打开 **Checks → Build and publish the blog → build**，查看测试、正式构建、站内链接和审稿包校验。外部投稿可能需要维护者先批准工作流运行。 |
| **查看审稿包** | 登录 GitHub，从最新运行的 **Summary** 下载 `blog-preview`（保留 7 天），完整解压后用浏览器打开根目录的 `index.html`。顶部展示版本与稿件状态，`blog-preview.txt` 记录完整的 PR head SHA。每次推送后核对新版本。 |
| **PR 已合入 `main`** | 打开 [Pages 发布工作流](https://github.com/vllm-ascend/blog/actions/workflows/pages.yml)，确认 `build` 与 `deploy` 均成功，随后访问线上地址从首页点进文章、刷新深链接并检查标签与目录。 |
| **发布后勘误或撤稿** | 从最新 `main` 新开分支提修订 PR，保留原文件名以维持既有外链有效；如需下线已公开传播的文章，请先由维护者评估旧链接跳转或说明方案。 |

仓库目录结构、部署机制和日常维护检查见 [README.md](README.md)。
