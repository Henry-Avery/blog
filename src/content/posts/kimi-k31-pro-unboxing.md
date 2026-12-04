---
title: "在昇腾上开箱 Kimi K3.1 Pro：从混合稀疏架构到 8 机 PD 分离上线"
summary: "总参数 2.8T、支持 1M 上下文的 Kimi K3.1 Pro 如何跑在昇腾集群上？本文基于 vLLM-Ascend 0.30.0，拆解其 69+24 层混合稀疏架构、Atlas 800I A3 与 950DT 的 4P4D 非对称部署逻辑及全链路开箱验证。"
date: 2026-11-30
draft: true
author: "vLLM Ascend 团队"
tags: ["Kimi K3.1 Pro", "模型部署", "稀疏注意力"]
featured: false
---

把一个总参数 **2.8T**、单 token 激活约 **104B**、原生支持图像理解与 **1M（1,048,576）token** 上下文的旗舰开源模型装进推理集群，最棘手的往往不是“能不能跑通第一句对话”，而是长上下文下陡增的 KV 缓存占用与跨机通信成本。

随着 Moonshot AI 开源 **Kimi K3.1 Pro**，**vLLM-Ascend 0.30.0** 同步推出了面向 **Atlas 800I A3** 与 **A5（950DT Products）** 的实验性支持方案，涵盖基础版与 1M 长上下文的预填充/解码分离（PD 分离）及池化部署。这篇开箱笔记把官方长篇部署手册浓缩为三条主线：**模型改了什么、8 机 4P4D 为什么采用非对称并行、服务拉起后怎样做功能与性能验活**。[Moonshot 模型卡][card] · [vLLM-Ascend 官方部署指南][guide]

## 开箱先看骨架：69 层递归状态 ＋ 24 层动态稀疏回看

在动手配环境之前，先看一眼 Kimi K3.1 Pro 相比前代 K3 的核心变化——它直接决定了推理引擎需要管理哪些状态。

除了多模态视觉编码器（MoonViT）和稀疏激活的 Latent MoE 专家层，K3.1 Pro 的 93 层语言主干采用了非对称混合注意力设计：

- **69 个 KDA（Kimi Delta Attention）层**：每层维护一份固定维度的递归状态（Recurrent State）。处理长文时，新 token 不断更新这份状态，解码阶段无需随序列变长而线性扩张该层的历史缓存。
- **24 个 Gated DSA（带门控的动态稀疏注意力）层**：将前代 K3 的全量注意力层替换为“轻量索引器 + 稀疏主注意力”。每个历史位置除了保存压缩 KV 表示外，还额外存一条 128 字节（外加缩放因子）的**索引键（Indexer K）**。查询到来时，索引器先对可见历史打分并选出最多 **Top-2,048** 个关键位置，主注意力随后只读取入选位置的 KV 完成精确回溯。

这种“多数层靠递归状态省显存、少数层靠稀疏索引抓细节”的分工，让百万级上下文在工程上变得可负担，但也给推理引擎出了三道题：

1. 同时管理 **KDA 递归状态、主注意力压缩 KV、DSA 索引键缓存**三类异构状态；
2. 在多卡分担长历史时，支持跨卡候选交换与全局 Top-2,048 归一化；
3. 在预填充与解码分离时，把生成好的多层缓存高效移交给下游节点。

vLLM-Ascend 通过 **Model Runner V2**（`VLLM_USE_V2_MODEL_RUNNER=1`）、配对稀疏缓存管理以及 `MooncakeConnectorV2` 把这三件事串成了标准流水线。

## 硬件与权重对照：Atlas 800I A3 vs. 950DT

当前实验性教程已完成验证的平台为 **Atlas 800I A3**（单机 16 卡，64 GB × 16）与 **950DT Products**（单机 8 卡）；A2 系列与 950PR 暂不在支持范围内。两套平台客户端接口完全一致，但底层权重格式、缓存精度与通信算子路径各有侧重：

| 对照维度 | Atlas 800I A3（8 机 × 16 卡） | A5 · 950DT Products（8 机 × 8 卡） |
| :--- | :--- | :--- |
| **量化权重（`--quantization ascend`）** | [`Eco-Tech/Kimi-K3.1-Pro-w4a8`][a3w] | [`Eco-Tech/Kimi-K3.1-Pro-w4a8-mxfp`][a5w] |
| **容器镜像（Ubuntu 示例）** | `quay.io/ascend/vllm-ascend:kimi-k3.1-pro-a3` | `quay.io/ascend/vllm-ascend:kimi-k3.1-pro-a5` |
| **主注意力 KV / 索引器 K 精度** | `int8` / `int8` | `fp8` / `fp8` |
| **缓存块与 CP 交错粒度** | `768` / `768` | `1536` / `1536` |
| **Prefill 并行与层切分（共 93 层）** | `DP1 · PP4 · PCP4 · TP4`（切分 `25,25,24,19`） | `DP1 · PP4 · PCP8 · TP1`（切分 `24,24,24,21`） |
| **Decode 并行配置** | `DP4 · TP16 · DCP16`（单机 16 卡成组） | `DP4 · TP8 · DCP8`（单机 8 卡成组） |
| **基础模板最大长度 / 1M 模板** | `204,800` / `1,048,576` | `140,000` / `1,048,576` |
| **DSpark 推测解码（试写 3 token）** | 可选开启（草稿 TP 随角色设为 4 / 16） | 基础与 1M 模板默认开启（草稿 TP 设为 1 / 8） |

*注：openEuler 宿主环境可在上述镜像标签末尾加上 `-openeuler`。所有节点挂载相同的权重路径，服务对外统一暴露 `--served-model-name kimi-k3.1-pro`。*

## 读懂 8 机 4P4D：为什么预填充和解码不用同一套并行？

初次翻看官方启动脚本时，最容易疑惑的是：同样 4 台机器组成一组，为什么 **Prefill（4P）** 和 **Decode（4D）** 的并行参数截然不同？顺着两阶段的计算特征看，这套非对称设计其实非常直观：

```
客户端请求 ──▶ Proxy ──▶ Prefill 组（4 机串联 PP4 + PCP，吃透长提示词）
                            │
                            │ MooncakeConnectorV2 跨机移交压缩 KV + 索引键
                            ▼
客户端流式输出 ◀── Decode 组（4 机独立 DP4，单机内 TP + DCP + 图捕获低延迟吐字）
```

- **Prefill 阶段算力密集，重在“合力读完一本书”**：4 台节点通过流水线并行（`PP=4`）把 93 层模型切成四段（如 A3 按 `25,25,24,19` 切分），仅 `P0` 暴露 API，`P1–P3` 以 `--headless` 协同工作；同时开启预填充上下文并行（A3 为 `PCP4`，950DT 为 `PCP8`）分摊长序列计算，并以 `--enforce-eager` 适应动态输入长度。
- **Decode 阶段访存密集，重在“每步少等跨机通信”**：每生成一个 token 都要跑完全部 93 层，如果保留跨机流水线，微小步长会放大气泡与网络延迟。因此 4 台解码节点切换为 `PP=1`、每机独立承接一路数据并行实例（`DP=4`），并在单机内开启**全量解码图捕获**（`FULL_DECODE_ONLY`）、MLAPO 与共享专家多流掩盖（`multistream_overlap_shared_expert`）。至于单条长请求的历史缓存，则通过**解码上下文并行（DCP）**按块轮转铺在整机 16 张（A3）或 8 张（950DT）卡上共同分担。
- **需要跨请求复用外部缓存池时**：可将连接器升级为 `MultiConnector`，在 `MooncakeConnectorV2` 旁并联 `AscendStoreConnector`（基于 MemCache 后端），让重复长前缀直接命中外部 DRAM 缓存池。[池化部署章节][pool]

> **生产部署提示**：官方教程中的轻量 Proxy 与脚本用于演示 PD 分离参考流程；面向客户生产环境上线时，官方推荐采用 **MindIE Motor ＋ vLLM-Ascend** 组合方案进行服务编排与高可用治理。

## 三步开箱验活：从首条请求到基准压测

按官方模板在 8 台节点拉起容器、依次启动 `P0–P3`、`D0–D3` 与 Proxy 后，可以用下面三步快速确认整条多模态、推理与工具调用链路正常工作。

### 1. 检查模型注册与基础文本问答

确认启动参数中已同时配置 `kimi_k3` 分词与解析四件套（`--tokenizer-mode kimi_k3`、`--reasoning-parser kimi_k3`、`--tool-call-parser kimi_k3`、`--enable-auto-tool-choice`），随后向 Proxy 发起探活请求：

```bash
PROXY_URL='http://<PROXY_IP>:<PROXY_PORT>'

# 1) 确认 kimi-k3.1-pro 已注册就绪
curl -fsS "$PROXY_URL/v1/models"

# 2) 验证文本生成与逻辑追踪
curl -fsS "$PROXY_URL/v1/chat/completions" \
  -H 'Content-Type: application/json' \
  -d '{
    "model": "kimi-k3.1-pro",
    "messages": [
      {"role": "user", "content": "用一句话介绍你自己，并说明你擅长的三类任务。"}
    ],
    "max_tokens": 1024
  }'
```

### 2. 验证原生多模态图像理解

Kimi K3.1 Pro 原生集成了视觉理解通路（启动参数中通过 `--mm-encoder-tp-mode data` 并行处理视觉编码）。将 `<IMAGE_URL_OR_DATA_URL>` 替换为可访问的图片地址或 Base64 Data URL 即可测试图文联合推理：

```bash
curl -fsS "$PROXY_URL/v1/chat/completions" \
  -H 'Content-Type: application/json' \
  -d '{
    "model": "kimi-k3.1-pro",
    "messages": [{
      "role": "user",
      "content": [
        {"type": "image_url", "image_url": {"url": "<IMAGE_URL_OR_DATA_URL>"}},
        {"type": "text", "text": "请提取图中的关键信息并总结核心结论。"}
      ]
    }],
    "max_tokens": 1024,
    "temperature": 1.0,
    "top_p": 0.95
  }'
```

若开启深度思考模式，思维链会消耗一部分输出预算；遇到回复在半途截断（`finish_reason: length`）时，适当上调 `max_tokens` 即可。

### 3. 跑通最小性能冒烟与精度对标

服务链路打通后，可用 `vllm bench serve` 发送 16 条固定种子的随机请求做一次端到端冒烟，确认吞吐、首 token 延迟（TTFT）与解码步耗时（TPOT）采集链路畅通：

```bash
vllm bench serve \
  --base-url "http://<PROXY_IP>:<PROXY_PORT>" \
  --endpoint /v1/completions \
  --model kimi-k3.1-pro \
  --tokenizer "<LOCAL_MODEL_PATH>" \
  --tokenizer-mode kimi_k3 \
  --trust-remote-code \
  --dataset-name random \
  --random-input-len 1024 \
  --random-output-len 128 \
  --num-prompts 16 \
  --max-concurrency 1 \
  --request-rate inf \
  --ignore-eos \
  --seed 0 \
  --save-result \
  --result-dir "<BENCHMARK_RESULT_DIR>"
```

在精度表现上，vLLM-Ascend 官方文档公布了 **64 卡 PD 分离**配置下的生成式评测参考值（通过 AISBench 经 Proxy 接口实测）：

| 部署平台（64 卡 PD 分离） | GPQA (accuracy) | MMMU PRO (accuracy) |
| :--- | ---: | ---: |
| **Atlas 800I A3**（W4A8 + INT8 缓存） | 92.42 | 80.75 |
| **950DT Products**（W4A8_MXFP + FP8 缓存） | 94.44 | 81.40 |

复测精度或对比不同并行/推测解码参数的性能时，请固定模型与分词器修订号、采样温度、输入输出长度分布及缓存初始状态，确保每次改动都有据可查。

## 延伸阅读与参考链接

- **快速上手与完整启动脚本**：[vLLM-Ascend Kimi K3.1 Pro (Experimental) 部署指南][guide]（含 5.1 基础 4P4D、5.2 1M 长上下文、5.3 池化 PD 完整模板）
- **模型权重下载**：[ModelScope A3 W4A8 权重][a3w] · [ModelScope 950DT W4A8_MXFP 权重][a5w] · [Hugging Face Moonshot 原仓][card]
- **微观机制深潜**：若想进一步追踪第 4 层 Gated DSA 如何在多卡分片历史中完成两次跨卡归并，可继续阅读站内姊妹篇[《在昇腾上开箱 Kimi K3.1 Pro：第 4 层如何从长上下文中选出 2,048 个位置》](../kimi-k31-pro-ascend/)。

[card]: https://huggingface.co/moonshotai/Kimi-K3.1-Pro
[guide]: https://docs.vllm.ai/projects/ascend/en/main/tutorials/models/Kimi-K3.1-Pro.html
[pool]: https://docs.vllm.ai/projects/ascend/en/main/tutorials/models/Kimi-K3.1-Pro.html#53-pooled-pd
[a3w]: https://www.modelscope.cn/models/Eco-Tech/Kimi-K3.1-Pro-w4a8
[a5w]: https://www.modelscope.cn/models/Eco-Tech/Kimi-K3.1-Pro-w4a8-mxfp
