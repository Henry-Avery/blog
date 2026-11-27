# VA Blog 静态站部署说明

这是独立的 vLLM Ascend Blog 演示仓库。[浏览演示站](https://henryavery12138-cpu.github.io/va-blog-demo/) · [查看发布进度](https://github.com/henryavery12138-cpu/va-blog-demo/actions)。站内文章为排版和发文流程示例。

## 本地开发与产物校验

使用 Node.js 24 和 npm。在本目录运行 npm ci、npm run dev，修改 src/content/posts/ 的 Markdown 可预览。每篇文章用唯一的稳定文件名作为 URL，封面放 public/images/。首页按日期排序，featured: true 选精选。替换精选时同时去掉上一条精选标记；多个标记时最新一篇优先。提交图片也要提交相应 Markdown 元数据。

生产模式依次执行 npm run build、npm run verify、npm run preview。验证器会检查 dist 内的页面链接、图片、样式及目录锚点。正式上线前把三篇本地示例稿、页脚预览字样、品牌和对外导航交内容负责人确认。

## GitHub 上部署

1. 使用团队有管理权限的目标仓库，默认分支为 main。Settings → Pages → Build and deployment → Source 选 GitHub Actions。管理员确认组织允许工作流及 github-pages 部署环境，按团队约定为 main 配置合入审批。
2. 普通项目站使用 https://OWNER.github.io/REPO/，工作流默认从仓库上下文计算站点和子路径。组织主页仓库 OWNER.github.io 设置 Actions 仓库变量 BLOG_BASE_PATH=/。独立域名则设置 BLOG_SITE_URL=https://你的域名 与 BLOG_BASE_PATH=/，另在 Pages 设置与 DNS 提供商处完成域名、HTTPS 配置。
3. 投稿 PR 跑 npm ci、构建及校验，上传 blog-preview 静态产物，保留 7 天。下载后按相同 base 挂到 HTTP 服务查看。这条工作流没有每个 PR 的独立网页地址。
4. 合入 main 后构建、校验、上传同一份 dist，部署 job 将它发布到 github-pages 环境。管理员首次启用后可在 main 手动运行该工作流。验收用实际 deployment URL，从首页点进文章、刷新深链接、查看封面、点击标签和目录。
5. 更正或撤稿时提交修订。回退博客发布时可 revert 对应内容或模板提交后重建；若曾公开分享过文章，保留原文件名或单独处理旧地址。VA 主仓可以单独更新或回退；它的作用仅是可选导航入口。

## 本次验证范围

首页和文章页布局参考 2026-11-27 在 1440 与 390 像素窗口查看的 [vLLM Blog](https://vllm.ai/blog)。本站的 Astro 模板、CSS、站内搜索和导航交互为本地实现。[上游内容仓库的工作流](https://github.com/vllm-project/vllm-project.github.io/blob/5e05c5db56272045c99d26a659f388df1fd8edec/.github/workflows/vercel-preview.yml#L3-L7) 指向实际前端仓库 vllm-project/vllm_website，公开访问未取得该仓源码。两份明暗导航标志取自 [vllm-project/vllm-ascend 的文档标志目录](https://github.com/vllm-project/vllm-ascend/tree/ebaaeeec5b50a5769cf665666072a0db62df8645/docs/source/logos)，按网页展示尺寸缩小。文内数字为示例。

2026-11-27 使用 Node 24.13.0、Astro 6.4.8。根路径 / 与项目子路径 /va-blog/ 各构建出 7 页，分别校验 55 处链接、锚点及资源。子路径的生产产物仅用普通静态 HTTP 服务试运行，Chrome 在 1440 和 390 像素下通过首页、文章、目录及标签深链接刷新检查。本机试跑尚未验证目标组织的 Pages 设置、GitHub 托管 runner 或实际公网地址。
