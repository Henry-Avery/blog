---
title: "用 AgentX 测昇腾 Kimi：同一个 Agent 回来时，还要等多久？"
summary: "从一次工具调用后的续轮请求出发，理解 AgentX 如何回放编码会话。以 Kimi K3.1 Pro 为例，配置一次 1M 上下文压测，并结合首 token 时延、交互速度与缓存命中解读结果。"
date: 2026-12-01
draft: true
author: "示例稿"
tags: ["AgentX", "Kimi K3.1 Pro", "性能分析"]
---

一个编码 Agent 刚读完仓库、跑完测试，把几百个 token 的测试输出追加到十几万 token 的对话历史中，又向 Kimi 发了一次请求。用户关心的是，多久能看到它的下一步。此时服务端要做多少工作，取决于上轮的状态保留在哪里、能恢复到哪个位置，以及这次请求要排多久队。

SemiAnalysis 的 AgentX 把这样的会话做成可重放的推理服务负载。下面用 vLLM-Ascend 的 Kimi K3.1 Pro 服务演示如何选配置、发起测量、解读一组结果。文中的性能数字来自标明配置的公开对照；昇腾部分给出待运行的测量步骤。

## AgentX 给服务发了什么

AgentX v1.0 的公开数据取自 393 个 Claude Code 会话，含 98,827 次模型请求。每次请求的中位输入约 14.2 万 token，中位输出为 444 token。回放器用确定生成的内容重建被脱敏的请求，保留同一会话内的共享前缀、轮间等待，以及主 Agent 派生子 Agent 时的分叉。因此它能测出长历史反复访问时的服务成本；判断模型是否修好了代码则需要有任务答案的能力测评。[AgentX 方法](https://inferencex.semianalysis.com/infx/agentx) · [数据集与统计](https://huggingface.co/datasets/semianalysisai/cc-traces-weka-062126)

回到开头的例子。若前缀仍可恢复，引擎可以从已有状态接着处理新增输入；若请求到了另一个实例，可能还要加载缓存；若某段状态已被回收，就需要重算。Kimi K3.1 Pro 同时维护注意力 latent、稀疏索引键和 KDA 循环状态。即使两轮共享很长的文本，实际能从哪里继续，也要看相应位置有没有可恢复的状态。这是测完以后值得比较的两个数：请求里**有多少历史相同**，引擎**实际少算了多少 token**。[vLLM 的 Kimi 缓存设计](https://vllm.ai/blog/2026-11-04-kimi-k31-pro)

## 准备一个能接完整轨迹的昇腾服务

以 Atlas 800I A3 为例，vLLM-Ascend 的 Kimi K3.1 Pro 教程提供了 8 节点 4P4D 部署。4 个 Prefill 节点通过流水线并行共同处理输入，Proxy 注册一个 Prefill 入口 P0 和四个 Decode 入口。客户端向 Proxy 发送请求。这里选教程 §5.2 的 1M 模板，并关闭 A3 上可选的 DSpark，以便先记录普通解码基线。[固定版部署教程](https://github.com/vllm-project/vllm-ascend/blob/538e6320bb14df08d56bfd8e2c7edc51488cb6b3/docs/source/tutorials/models/Kimi-K3.1-Pro.md)

开始前做三项核对：

1. 从 P、D 启动日志核实两侧的 `max_model_len` 都是 **1,048,576**，这是单次请求输入与输出合计的预算。A3 基础模板的 204,800 窗口会改变可回放的轨迹范围。受限窗口的结果应附窗口和过滤量，单独报告。
2. 从压测机访问 Proxy 的 `/v1/models`，确认服务别名。通过同一 Proxy 发一条流式聊天请求，检查能否收到首块、正常结束以及服务端的 token 计数。
3. 用专用测试服务，记录权重与 tokenizer 版本、vLLM 和 vLLM-Ascend 版本、P/D 拓扑、缓存精度和投机设置。独立并发点分别从重新启动的服务开始，让上一轮留下的缓存不影响下一轮。

## 运行一个并发 8 的测量点

以下命令在能访问 Proxy 的 Linux 客户端执行。使用独立的 Python 3.11–3.13 环境，把 `SERVER_URL` 设为实际 Proxy 基址，把 `TOKENIZER_DIR` 指向已核验、与服务匹配的 Kimi tokenizer 目录。服务别名以 `/v1/models` 的返回为准。[固定版运行说明](https://github.com/SemiAnalysisAI/InferenceX/blob/157e03f407919f125030130de75aff5ec7b36f32/inferencex-e2e/docs/agentx-standalone.md)

```bash
python3 -m venv .venv-agentx
source .venv-agentx/bin/activate
python -m pip install 'agentx-harness==1.0.14'

# 运行前设置 SERVER_URL 和 TOKENIZER_DIR
agentx profile \
  --url "${SERVER_URL:?set the proxy base URL}" \
  --endpoint /v1/chat/completions \
  --model kimi-k3.1-pro \
  --tokenizer "${TOKENIZER_DIR:?set the trusted Kimi tokenizer directory}" \
  --tokenizer-trust-remote-code \
  --concurrency 8 \
  --random-seed 42 \
  --public-dataset semianalysis_cc_traces_weka_062126 \
  --output-artifact-dir "./results/agentx-c8-$(date -u +%Y%m%dT%H%M%SZ)"
```

这里的 **8 指同时活跃的会话树数**。每棵树内部可能有并行子请求，因此 HTTP 在途请求数会变化。这个版本的 `agentx profile` 默认每路预热后测量 3,600 秒，数据准备、预热和排空还要额外留时间。要画曲线，可以先取 1、8、16 三个点，保持数据、测量窗口和服务配置一致，每次使用独立结果目录。短跑或缩小数据集适合检查接入，报告时写明实际参数。[AgentX Harness 固定版本](https://github.com/SemiAnalysisAI/agentx-harness/releases/tag/agentx-v1.0.14)

## 一条曲线要同时读三个数

| 指标 | 在一次测量中回答什么问题 |
| --- | --- |
| 首 token 时延（TTFT），看 P50 和 P90 | 用户等多久才看到第一个 token？这段时间包含排队、必要的缓存恢复和预填充。 |
| 用户交互速度，按榜单的 P90 TPOT 取倒数 | 首个 token 出现后，较慢一端的生成速度是多少？以秒/token 为单位的 P90 TPOT 取倒数，得到 token/s。 |
| 系统总吞吐与纯输出吞吐 | 前者把输入与输出都计入，输入包含命中缓存的前缀；后者只计生成的 token。每卡值应除以**整个 P/D 服务**占用的物理加速器数，并同时列出系统总量。 |

看一个公开的 Kimi K3.1 Pro 对照。vLLM 的 GB300 AgentX 图 7 使用 4 个投机 token、模拟接受长度 3.36。图上并发 80 的配置为 24 卡 1P2D，P90 交互速度约 103 tok/s，P90 TTFT 约 5.36 秒；并发 352 的配置为 32 卡 1P1D，交互速度约 54 tok/s，P90 TTFT 约 12.81 秒。假设业务要求交互速度至少 50 tok/s、P90 首 token 在 6 秒内，前一个点同时满足两项，后一个点只满足速度要求。两点的资源与拓扑也不同，不能把差异都归因于并发。[公开结果与图 7](https://vllm.ai/blog/2026-11-04-kimi-k31-pro#agentic-serving-agentx) · [逐点配置](https://vllm.ai/blog-assets/interactive_pages/kimi-k31-agentx-gb300.html)

## 昇腾首轮结果怎样定位到下一步

把首轮、续轮和子 Agent 分叉请求分开看。若续轮的首 token 仍慢，先选同一会话的相邻两次请求，对齐实际 prefill token、缓存加载、P 侧排队和 P→D 交接时间。启用教程 §5.3 的外部缓存池时，用请求关联的 lookup、load、save 日志确认经过哪一层；仅凭第二轮变快，无法区分本地前缀命中和外部池命中。[外部缓存池验收](https://github.com/vllm-project/vllm-ascend/blob/538e6320bb14df08d56bfd8e2c7edc51488cb6b3/docs/source/tutorials/models/Kimi-K3.1-Pro.md#L2068-L2091)

最后核对 Proxy 实际有几个 Prefill 服务可选。上述 A3 模板只注册 P0，所以在同一模板里切换 Prefill 会话亲和开关，无法检验跨 Prefill 副本的迁移成本。有多个独立 Prefill 副本时，才适合比较“回原实例热命中”和“去较空闲实例、重新加载前缀”两种路径。发布结果时附上逐点的请求成功数与总数、上下文窗口、拓扑、物理卡数、投机模式和上述三组指标，读者就能判断一次优化究竟减少了等待，还是提高了同一时延要求下能承载的会话数。[Proxy 注册方式](https://github.com/vllm-project/vllm-ascend/blob/538e6320bb14df08d56bfd8e2c7edc51488cb6b3/docs/source/tutorials/models/Kimi-K3.1-Pro.md#L743-L754)
