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

早期本地验证（2026-11-27）：使用 Node 24.13.0、Astro 6.4.8。根路径 / 与项目子路径 /va-blog/ 各构建出 7 页，分别校验 55 处链接、锚点及资源。子路径的生产产物用普通静态 HTTP 服务试运行，Chrome 在 1440 和 390 像素下通过首页、文章、目录及标签深链接刷新检查。该次早期试跑没有覆盖目标组织 Pages 设置、GitHub 托管 runner 或实际公网地址；后续部署见本文开头的演示站及发布进度链接。

## 社区栏目与功能预留（2026-11-28）

在本仓库基线 `f91c167fca0b5a02d9f52908bd3cfab284aaab3e` 上新增：

| 入口 | 当前行为 | 后续维护位置 |
| --- | --- | --- |
| Events | 无已确认活动时显示空状态，有数据时展示活动时间、地点和详情链接 | `src/site.ts` 的 `events`；时间必须带时区，页面标注北京时间 |
| Office Hours | 独立排期待公布、回放空状态、现有项目例会和上游答疑的外部入口 | `src/site.ts` 的 `sessions` 维护历史回放/Slides；首次排期确认后修改页面的下一场说明 |
| Contact | 技术缺陷、使用交流、博客修订和投稿按已有入口分流；专属联系人未公布 | `src/pages/contact.astro` 和 `src/site.ts` |
| Community | 项目文档、Ascend 论坛、vLLM Slack、代码贡献和投稿入口 | `src/pages/community.astro` 和 `src/site.ts` |
| 投稿指南 | Markdown 元数据、图片、PR 与发布前核对说明 | `src/pages/contribute.astro` |
| 文章归档 | 自动按年份列出文章，提供标签入口 | 根据原文章集合自动生成 |
| RSS | 自动生成标题、摘要、日期、标签及稳定文章地址，可用阅读器订阅 | 根据原文章集合生成；部署时正确设置 `SITE_URL` 与 `BASE_PATH` |

桌面和移动端使用同一份导航；小于 1024 像素时收进菜单，当前栏目高亮。文章归档、RSS 与投稿指南放在首页工具行及页脚，所有新页面也可直接访问。

来源边界：Events、Office Hours、Contact、Community 的栏目设置借鉴 [vLLM Blog](https://vllm.ai/blog)、[Events](https://vllm.ai/events)、[Office Hours](https://vllm.ai/office-hours) 和 [Contact](https://vllm.ai/contact) 在 2026-11-28 的公开页面。没有取得其前端仓库固定源码；本站 Astro 页面、空状态、数据维护方式，以及投稿指南、归档与 RSS，均是本仓库新增实现。外部社区渠道核对自 [vllm-project/vllm-ascend@1b511fd 的 README](https://github.com/vllm-project/vllm-ascend/blob/1b511fd09850e10b20e2a1b7206cdd9f0b5f960b/README.md)。不复制上游的嘉宾、排期、合作邮箱或统计数字；当前没有新增报名、邮件订阅或在线投稿服务。博客仓库尚未开启 Issues，因此站点反馈复用 Pull Requests。

本地验证：根路径 `/` 和生产子路径 `/va-blog-demo/` 各构建出 13 个 HTML 页面与一份 RSS；静态校验各通过 358 处链接、锚点与资源。Chrome 在 1440、1024、820、390、320 像素下通过新页面直达、导航、当前栏目状态、无横向溢出、搜索跳转、文章刷新及主题持久化检查；已查看桌面和手机截图。RSS 通过 XML 解析、3 条文章计数与根路径/生产子路径 URL 检查。当前样例文章和空栏目不代表正式内容已发布，真实活动、排期、回放与专属联系人仍待内容负责人提供。
