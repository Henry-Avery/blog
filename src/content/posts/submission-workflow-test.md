---
title: "【投稿流程联调】vLLM Ascend 博客端到端投递与构建校验测试"
summary: "本文为外部贡献者 Fork 投稿流程的端到端联调测试稿，用于验证模板创建、Frontmatter 校验、相对路径插图、站内互链及 PR 预览构建流水线。"
date: 2026-12-01
author: "Henry-Avery"
tags: ["工程手记", "社区"]
cover: "images/submission-workflow-test.png"
coverAlt: "从 Fork 分支写稿到本地构建校验与 GitHub Actions 预览产物的三段联调示意"
featured: false
draft: false
---

当社区贡献者准备将一篇昇腾推理调优实践投递到 `vllm-ascend/blog` 时，最关心的是本地排版、图片路径与站内链接能否一次性通过自动化校验。本文作为**投稿流程联调测试稿**，基于 `templates/post-template.md` 起步，逐项覆盖仓库要求的排版与脱敏规范（示例环境说明：`vLLM-Ascend 0.11.x`、Atlas 800I A3，`BF16` 权重格式）。[官方参考资料][doc]

## 核心机制与投递链路

博客采用 Astro 静态构建与 GitHub Actions 自动校验机制。外部贡献者通过 Fork 仓库发起 Pull Request 时，工作流会在 `/blog` 子路径下执行完整的静态构建与产物级链接扫描。

### 脱敏命令与占位符规范

正文中涉及服务端地址、挂载目录或鉴权参数时，统一使用尖括号占位符替代真实内网信息。读者复现时请将 `<PROXY_IP>`、`<PROXY_PORT>` 与 `<LOCAL_MODEL_PATH>` 替换为自身环境的实际配置：

```bash
PROXY_URL='http://<PROXY_IP>:<PROXY_PORT>'
LOCAL_MODEL_DIR='<LOCAL_MODEL_PATH>'
curl -fsS "$PROXY_URL/v1/models"
```

### 正文插图与资源打包

按投稿规范，封面图存放于 `public/images/`，而正文插图存放在 `src/content/posts/images/<slug>/` 并通过相对路径引用：

![投稿构建与校验三阶段示意](./images/submission-workflow-test/pipeline.png)

## 验证方法与结果对照

以下表格仅用于验证 Markdown 表格渲染与指标口径标注规范，表中数字均为**讲解演示用的假设数值，仅作示例，不代表昇腾设备实测性能**：

| 对照项 | 配置说明（假设示例） | 观测指标（假设数值） |
| :--- | :--- | :--- |
| 基线配置 | Atlas 800I A3 · TP=4 · 输入 2048 / 输出 256 · 并发 16 | Mean TTFT: 120 ms（示例） |
| 对照配置 | 开启 `--enable-prefix-caching`（其余参数固定不变） | Mean TTFT: 85 ms（示例） |

## 小结与延伸阅读

本测试稿覆盖了 Frontmatter 必填与选填项、二/三级标题目录锚点、封面图与正文相对路径插图、脱敏代码块以及假设数值说明。站内文章互链统一采用 `../<other-slug>/` 相对路径，例如参考 [从排队到预填充：拆解 vLLM Ascend 推理请求的首 token 延迟](../first-token/)，以确保本地根路径与线上 `/blog/` 子路径构建均无断链。

[doc]: https://docs.vllm.ai/projects/ascend/en/latest/index.html
