---
title: "从排队到预填充：拆解 vLLM Ascend 推理请求的首 token 延迟"
summary: "一次请求要等 120 毫秒才拿到首个 token。如果预填充耗时缩短 20%，用户能少等多久？本文沿着一条请求穿过 vLLM Ascend 的三个阶段算清这笔账，再把服务端指标、客户端观测与调优抓手对齐。"
date: "2026-11-26"
draft: true
author: "vLLM Ascend 团队"
tags: ["性能分析", "工程手记"]
cover: "images/first-token.png"
coverAlt: "请求的排队、预填充与输出时间示意"
featured: false
---

一次请求要等 120 毫秒才拿到首个 token。如果通过算子优化把预填充（Prefill）耗时缩短 20%，用户能少等多久？

直觉容易给出“20%”的答案，但线上服务的首 token 延迟（TTFT, Time To First Token）并不是单个算子的耗时，而是一条请求穿过队列、计算和流式返回的总账。我们先沿着一条请求把时间拆开，再看在 vLLM Ascend 上做性能优化时应该盯住哪些指标。

## 沿着一条请求算清三段账

假设服务端从收到 HTTP 请求到发出首个 token，依次记录了下面三个阶段。图中数值仅用于算账演示，不代表昇腾设备的实测性能。

<figure class="va-timeline" aria-label="120 ms">
  <div class="va-bars" aria-hidden="true"><i></i><i></i><i></i></div>
  <figcaption>35 毫秒 · 排队 &nbsp; / &nbsp; 75 毫秒 · 预填充 &nbsp; / &nbsp; 10 毫秒 · 输出</figcaption>
</figure>

在 vLLM Ascend 的引擎链路上，这三段时间分别对应不同的硬件与软件开销：

1. **排队与调度（35 毫秒）**：API Server 完成分词（Tokenization）并通过进程间通信把请求送入 `EngineCore` 的等待队列。调度器需要检查前缀缓存（Prefix Caching）命中率、分配物理 KV 块，并等待当前 step 凑够可用的批处理预算（受 `--max-num-seqs` 与 `--max-num-batched-tokens` 约束）。
2. **预填充前向（75 毫秒）**：昇腾 NPU 对输入序列执行前向计算，生成并写入各层 KV 缓存。多卡或多机部署下，这一段既包含 Cube/Vector 计算，也包含张量并行（TP）或上下文并行（PCP）的 HCCL 集合通信。
3. **首 token 采样与写出（10 毫秒）**：模型对末位 Logits 采样得出首个输出 token，经增量反分词（Detokenization）封装为首个流式 SSE 数据块并发往客户端。

现在来算开头的账：预填充占了 120 毫秒中的 75 毫秒（62.5%）。如果预填充缩短 20%（从 75 毫秒降到 60 毫秒），其余两段不变，首个 token 会在第 **105 毫秒**发出——整条请求节省 15 毫秒，端到端等待时间缩短 **12.5%**，而非 20%。

更常见的一个线上陷阱是**“单段变快、总账变慢”**。例如为了压榨吞吐而调大单批 token 上限，虽然单 token 的分摊计算更快，但新到达的请求需要等待更大的在途批次跑完。只要排队时间从 35 毫秒涨到 55 毫秒，哪怕预填充省下 15 毫秒，最终的首 token 延迟也会反升到 125 毫秒。

## 把服务端指标与客户端观测对齐

用户在业务端感受到的等待时间，往往比引擎内部记录的 120 毫秒更长。压测客户端（如 `vllm bench serve`）记录的 `TTFT` 是从发出请求到读出首个非空流式响应块的完整墙钟时间；除了上图的三段，它还包含客户端到服务端的网络往返、网关或 Proxy 转发，以及多模态请求中的图像拉取与解码。

排查“慢在哪里”时，建议同时采集客户端压测结果与服务端 `/metrics` 暴露的 Prometheus 指标，按三层口径逐段对账：

| 观测位置 | 关注指标 / 工具 | 覆盖的时间范围 | 常见异常信号 |
| :--- | :--- | :--- | :--- |
| **客户端端到端** | `vllm bench serve` 输出的 `Mean / P99 TTFT` | 网络传输 ＋ Proxy 转发 ＋ API 前后处理 ＋ 引擎耗时 | 客户端 TTFT 明显高于引擎侧 TTFT |
| **引擎内部拆分** | `vllm:request_queue_time_seconds`<br>`vllm:request_prefill_time_seconds`<br>`vllm:time_to_first_token_seconds` | 请求在调度队列的停留时间 vs. 实际前向预填充耗时 | 并发稍涨，`queue_time` 斜率远陡于 `prefill_time` |
| **NPU 设备执行** | 昇腾服务级 Profiling / Torch Profiler | Host 下发、算子执行与 HCCL 通信在设备时间轴上的分布 | NPU Stream 存在下发空泡，或通信占比失衡 |

若采用预填充与解码分离（PD 分离）架构，还需留意跨实例交接的一段隐性开销：请求在 Prefill 节点算完后，需要通过 `MooncakeConnectorV2` 等连接器将 KV 缓存同步至 Decode 节点，客户端收到的首个或第二个 token 延迟会受到跨机缓存传输与 Proxy 调度的共同影响。

## 定位瓶颈后，下一步改哪里

算清各段占比之后，优化方向就不再盲目：

- **排队段占比高（调度受限）**：优先检查并发度与 `--max-num-seqs`、`--max-num-batched-tokens` 是否匹配当前流量；有公共系统提示词或多轮对话前缀时开启 `--enable-prefix-caching` 直接跳过重复预填充；长上下文与高并发解码混跑时，评估使用 PD 分离拆开两类负载的互相抢占。
- **预填充段占比高（计算或通信受限）**：对齐输入序列长度分布后，检查并行切分（如单机内优先收敛 TP、长序列启用 PCP）与权重量化配置（如 `--quantization ascend` 下的 W8A8 / W4A8 方案），再结合昇腾 Profiling 区分是算子计算耗时还是集合通信等待。
- **客户端与引擎差值大（外围链路受限）**：重点排查反向代理缓冲策略（确认未关闭流式透传）、多模态预处理缓存（如 `--mm-processor-cache-gb`），以及跨节点网络拓扑。

比较两组实现或两个版本的首 token 延迟时，请务必固定输入/输出长度、并发度、随机种子、预热轮次与缓存初始状态，并同时保留排队与预填充的分段记录。关于如何在昇腾环境抓取完整的服务与设备侧时间线，可以从 [vLLM Ascend 服务性能采集指南](https://docs.vllm.ai/projects/ascend/en/latest/developer_guide/performance_and_debug/service_profiling_guide.html) 与 [性能压测指南](https://docs.vllm.ai/projects/ascend/en/latest/developer_guide/performance_and_debug/performance_benchmark.html) 开始。
