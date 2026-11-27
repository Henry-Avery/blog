---
title: "从排队到预填充：拆解 vLLM Ascend 推理请求的首 token 延迟"
summary: "一次请求要等 120 毫秒才拿到首个 token。如果预填充耗时缩短 20%，用户能少等多久？这篇示例用一条请求的时间线，分别计算排队、预填充和输出的贡献，再把服务端记录和客户端观测对齐。"
date: "2026-11-26"
author: "示例稿 · 作者待填：xxx"
tags: ["性能分析"]
cover: "images/first-token.png"
coverAlt: "请求的排队、预填充与输出时间示意"
featured: true
---
一次请求要等 120 毫秒才拿到首个 token。如果预填充耗时缩短 20%，用户能少等多久？我们用一条请求的三个时间段来算这笔账。


## 沿着一条请求看时间

假设服务端从接收请求到发出首个 token，依次记录了下面三个时间段。图中数值均为讲解用的假设数据，不代表昇腾设备的实测性能。

<figure class="va-timeline" aria-label="120 ms">
  <div class="va-bars" aria-hidden="true"><i></i><i></i><i></i></div>
  <figcaption>35 毫秒 · 排队 &nbsp; / &nbsp; 75 毫秒 · 预填充 &nbsp; / &nbsp; 10 毫秒 · 输出</figcaption>
</figure>

预填充占了 120 毫秒中的 75 毫秒。如果把预填充耗时缩短 20%，另外两段保持不变，首个 token 会在第 105 毫秒发出。整条请求节省了 15 毫秒，等待时间缩短 12.5%。

## 下一步该测哪里

如果想知道用户实际等了多久，可以在客户端记录发出请求和收到首个 token 的时刻。客户端的这段时间，除了图中的服务端处理，还包括请求和响应在网络上的传输。

比较两种实现时，应对齐输入长度、并发量和预热条件，同时记录排队与预填充耗时。即使预填充变快，请求也可能因为排队变长而更晚返回。

要采集实际数据，可以从[服务性能采集指南](https://docs.vllm.ai/projects/ascend/en/latest/developer_guide/performance_and_debug/service_profiling_guide.html)开始。
