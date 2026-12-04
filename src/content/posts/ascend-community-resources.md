---
title: "vLLM Ascend 社区资料：从入门到生产，这份指南请收好"
summary: "社区资料在哪、怎么找、长什么样。从资料总览，到近半年资料体系内容演进与亮点，再到最新模型教程，帮你三分钟摸清这座资料库。"
date: 2026-12-04
author: "liqian79"
tags: ["社区资料", "模型教程"]
draft: false
---

![vLLM 与 Ascend 标识](./images/ascend-community-resources/project-logo.png)

<p>本文不讲"vLLM Ascend 是什么"，只讲一件事：<strong>社区资料在哪、怎么找、长什么样</strong>。 从资料总览，到近半年资料体系内容演进与亮点，再到最新模型教程，帮你三分钟摸清这座资料库。</p>

## 社区资料总览

<p>vLLM Ascend 社区的资料分布在几个入口，先记住这张"资料地图"：</p>

| **资料类型**        | **入口（可直接访问）**                                           | **适合谁**                                                        |
|---------------------|------------------------------------------------------------------|-------------------------------------------------------------------|
| 官方文档站          | <https://docs.vllm.ai/projects/ascend/en/v0.30.0/>               | 所有人（截止11月最新<mark>Release</mark>版 v0.30.0） |
| 开发预览文档        | <https://docs.vllm.ai/projects/ascend/en/latest/>                | 追新/二次开发                                                     |
| GitHub 仓库         | <https://github.com/vllm-project/vllm-ascend>                    | 看源码、提 Issue/PR                                               |
| DeepWiki 深度知识库 | <https://deepwiki.com/vllm-project/vllm-ascend>                  | 深入架构、读源码                                                  |
| 用户论坛            | <https://discuss.vllm.ai/c/hardware-support/vllm-ascend-support> | 使用提问                                                          |
| hw-ascend 频道      | [https://slack.vllm.ai](https://slack.vllm.ai/) （#SIG-Ascend）  | 实时交流                                                          |
| 每周例会            | <https://tinyurl.com/vllm-ascend-meeting> （周三 15:00 UTC+8）   | 跟进度、提需求                                                    |
| 在线算力申请        | <https://hidevlab.huawei.com/online-develop-intro>               | 没卡想试                                                          |

**资料规模速览**（截至 2026/11）：

| **指标**                                | **数值**                     |
|-----------------------------------------|------------------------------|
| GitHub Stars                            | 3.2k                         |
| Commits                                 | 7,100+                       |
| 模型教程                                | 55+ 篇                       |
| 特性指南                                | 30+ 篇                       |
| 设计文档                                | 18+ 篇                       |
| 最新<mark>Release</mark>版 | v0.30.0（对齐 vLLM v0.30.0） |

**找资料三步走**：

- 跑起来 → 社区文档 Getting Started（快速上手 / 安装）→Model Tutorials（模型教程）

- 查支持情况 → User Guide → Features and Models（模型/特性/硬件支持矩阵）

- 想深挖 →：

  - User Guide → Feature Guide（30+ 项特性指南）+ DeepWiki

  - Developer Guide（设计文档/评测/调优）+ DeepWiki

![vLLM Ascend 文档导航](./images/ascend-community-resources/docs-navigation.png)

## 内容演进与资料亮点

近半年（2026年5月截至11月），资料体系伴随版本快速迭代，每个优化点都能在对应<mark>Release</mark>分支直接获取：

### 1. 版本节奏加速，文档随版本锁版

<p><strong>演进：</strong>社区保持约 <mark>3 个月左右一个Release</mark>版的节奏，每个版本都有<strong>独立锁版的文档站</strong>，版本间不串味：</p>

<table>
<colgroup>
<col style="width: 20%" />
<col style="width: 11%" />
<col style="width: 39%" />
<col style="width: 28%" />
</colgroup>
<thead>
<tr class="header">
<th><strong><mark>Release</mark>分支</strong></th>
<th><strong>发布</strong></th>
<th><strong>文档（可直接访问）</strong></th>
<th><strong>说明</strong></th>
</tr>
</thead>
<tbody>
<tr class="odd">
<td>releases/v0.18.0</td>
<td>2026/05</td>
<td><a href="https://docs.vllm.ai/projects/ascend/en/v0.18.0/">https://docs.vllm.ai/projects/ascend/en/v0.18.0/</a></td>
<td rowspan="3"><p>1、生产部署用最新<mark>Release</mark>版 <strong>v0.30.0</strong>；</p>
<p>2、追新/二次开发用 <strong>latest</strong> 预览文档；</p>
<p>3、跑老模型先查支持矩阵，再按对应<mark>Release</mark>分支文档取用，不要混用版本。</p></td>
</tr>
<tr class="even">
<td>releases/v0.23.0</td>
<td>2026/08</td>
<td><a href="https://docs.vllm.ai/projects/ascend/en/v0.23.0/">https://docs.vllm.ai/projects/ascend/en/v0.23.0/</a></td>
</tr>
<tr class="odd">
<td>releases/v0.30.0</td>
<td>2026/10</td>
<td><a href="https://docs.vllm.ai/projects/ascend/en/v0.30.0/">https://docs.vllm.ai/projects/ascend/en/v0.30.0/</a></td>
</tr>
</tbody>
</table>

<p><strong>亮点</strong>：升级或回退时，对应版本的文档与代码严格一致，不会出现"文档写的是新版、你跑的是旧版"的错位。主线 main 持续对齐 vLLM main，预览文档：<a href="https://docs.vllm.ai/projects/ascend/en/latest/">https://docs.vllm.ai/projects/ascend/en/latest/</a></p>

![vLLM 和 vLLM Ascend 发布分支与时间线](./images/ascend-community-resources/release-timeline.png)

### 2. Model Tutorials（模型教程） 独立成区，扩至 55+ 篇

<p><strong>演进：</strong>文档导航重构后，<strong>Model Tutorials</strong> 从零散说明升级为独立专区，半年内从几篇扩到 55+ 篇。</p>

- 获取：https://docs.vllm.ai/projects/ascend/en/v0.30.0/tutorials/models/

- 对应<mark>Release</mark>分支：releases/v0.18.0 起教程区显著成形，v0.30.0 完善至现有规模

**亮点**：几乎每款热门模型都有保姆级指南——硬件/软件前置、权重获取、启动命令、推荐并行策略、性能调优建议一应俱全。

### 3. Feature Guide（特性指南）扩至 30+ 篇

**演进**：与模型教程并行，User Guide → Feature Guide 区把各项特性逐一写成独立指南。

- 获取：<https://docs.vllm.ai/projects/ascend/en/v0.30.0/user_guide/feature_guide/index.html>

- 对应<mark>Release</mark>分支：releases/v0.18.0 起持续扩充，v0.30.0 达到现有规模

**亮点**：覆盖性能算子（HiSparse/FlashAttention）、调度稳定性（Sleep Mode/Runtime Guard）、大规模并行（EP/PD 分离/Context Parallel/Pipeline Parallel）、量化、LoRA、投机解码、KV Cache 卸载等。是生产部署时排查与调优的高频入口。

### 4. Support Matrix（支持矩阵）体系化

**演进**：User Guide → Features and Models 下提供三张矩阵表：supported_models.md / supported_features.md / feature_matrix.md。

- 获取：<https://docs.vllm.ai/projects/ascend/en/v0.32.0rc/user_guide/support_matrix/supported_models.html>

- 对应<mark>Release</mark>分支：releases/v0.18.0 起持续完善，v0.32.0rc 完成优化

**亮点**：不是散乱的模型列表，而是结构化的 **模型 × 特性 × 硬件** 矩阵。你的卡（A2/A3/300I Duo/950 DT&PR）+ 想跑的模型 + 想用的特性（EP/LoRA/量化…）能否组合，查表即知，省掉大量试错。

![支持矩阵中各模型的硬件与图模式支持状态](./images/ascend-community-resources/support-matrix.png)

### 5. DeepWiki 深度知识库上线

**演进**：随主线动态更新，不绑定特定版本分支。

- 获取：<https://deepwiki.com/vllm-project/vllm-ascend>

- 性质：随主线动态更新，不绑定特定版本分支

<p><strong>亮点</strong>：定位为"官方文档管快速上手，DeepWiki 管深度理解"——它把核心架构设计、关键源码走读、技术决策背景都沉淀下来——做性能调优或二次开发时，这里比 Issue 区高效得多。</p>

![vLLM Ascend 的 DeepWiki Overview 页面](./images/ascend-community-resources/deepwiki.png)

### 6. release notes fragments 变更可追溯

<p><strong>演进</strong>：引入"每个引入用户可见变更的 PR，须在同一 PR 加 YAML 片段"的规范，发版时聚合。</p>

- 机制说明：<https://github.com/vllm-project/vllm-ascend/tree/main/release_notes>

- 对应分支：main（机制本身在主线落地，各 releases 分支的 fragment 随版本归档至 release_notes/archive/\<version\>/）

<p><strong>亮点</strong>：每个用户可见变更都有对应 fragment，分类明确（feature/breaking/performance/bugfix/documentation…）。升级时看 release notes 就知道"这次变了什么、我要不要动"，不用翻几百条 commit。</p>

![v0.30.0 发布说明与页面目录](./images/ascend-community-resources/release-notes.png)

## 模型教程资料库（重头戏）

**Model Tutorials 区现有 55+ 篇**，按模型家族覆盖：稠密 LLM、MoE、多模态(VL/Omni)、Embedding、Reranker、ASR 语音、OCR、奖励模型。几乎涵盖当下所有热门开源模型。教程区虽有 55+ 篇，但不少老模型已逐步日落。这里只挑**当下最新一代**讲——其余老模型可在支持矩阵查询后按需取用。

### 重点：最新一代旗舰模型教程

| **家族**     | **最新一代（教程可直接查阅）**                                                         | **类型**        |
|--------------|----------------------------------------------------------------------------------------|-----------------|
| **DeepSeek** | DeepSeek-V4-Pro、DeepSeek-V4.1-Flash、DeepSeek-V4-Flash                                | MoE 推理旗舰    |
| **Qwen**     | Qwen3.8-2.4T-A95B、Qwen3.8-27B、Qwen3.8-Flash-Next、Qwen3.6-35B-A3B、Qwen3.5-397B-A17B | 稠密/MoE        |
| **GLM**      | GLM-5.2 & GLM-5.3、GLM5.3-Flash、GLM5                                                  | MoE             |
| **Kimi**     | Kimi-K3.1-Pro、Kimi-K3                                                                 | MoE             |
| **MiniMax**  | MiniMax-M3.1-Flash、MiniMax-M3                                                         | MoE             |
| **腾讯混元** | Hy4、HY4-Flash、Hy4-preview                                                            | MoE             |
| **其他新锐** | gpt-oss-120b、Gemma4、Step-5-Preview、InternVL3.5、PaddleOCR-VL、Dots3-Note            | 多模态/OCR/通用 |

### 教程入口与怎么找

- 教程总入口：<https://docs.vllm.ai/projects/ascend/en/v0.30.0/tutorials/models/index.html>

- 查支持情况再下手：<https://docs.vllm.ai/projects/ascend/en/v0.30.0/user_guide/support_matrix/supported_models.html>

- 文档站左侧导航：Getting Started → Model Tutorials

每篇教程通常含：硬件/软件前置、权重获取、启动命令、推荐并行策略、性能调优建议及精度数据。像 DeepSeek-V4.x、GLM-5.2/5.3、Kimi-K3、Qwen3.8 等大参数 MoE，都有专门的并行与显存配置指引。

![DeepSeek-V4-Flash 模型教程与章节导航](./images/ascend-community-resources/model-tutorial.png)

### 预告：往主社区 recipes 迁移

后续模型教程会逐步往 vLLM 主社区 [recipes](https://github.com/vllm-project/vllm/tree/main/examples/production) 迁移，与主社区部署范例统一收敛。届时文档站会同步更新入口指引，具体迁移节奏请关注对应版本的 release notes或Model Tutorials。

## 一句话总结

<p>vLLM Ascend 用半年时间，把"能跑"升级成了"<strong>有地图、有矩阵、有深度知识库、有特性文档、有标准化贡献流程</strong>"的成熟资料体系。无论你想跑通最新旗舰，还是做大规模部署调优，资料都备齐了——现在正是上手的好时机。</p>

仓库：<https://github.com/vllm-project/vllm-ascend> 

文档：<https://docs.vllm.ai/projects/ascend/en/v0.30.0/> 

深度知识库：<https://deepwiki.com/vllm-project/vllm-ascend>
