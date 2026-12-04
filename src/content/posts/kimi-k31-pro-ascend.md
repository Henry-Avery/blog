---
title: "在昇腾上开箱 Kimi K3.1 Pro：第 4 层如何从长上下文中选出 2,048 个位置"
summary: "从一条会议纪要问答出发，跟踪第 4 层怎样选出 2,048 个历史位置，并对照 Atlas 800I A3 与 950DT 的两次跨卡合并。"
date: 2026-11-28
draft: true
author: "示例稿"
tags: ["Kimi K3.1 Pro", "稀疏注意力", "模型部署"]
---

一份会议纪要，上午写着“暂定杭州”，下午更新为“最终改到苏州”。要回答“最后在哪座城市发布”，模型得在前文里找到这次变更。假设当前查询能看到 65,536 个位置，Kimi K3.1 Pro 的第 4 层会先给这些位置打分，再对最多 2,048 个位置计算主注意力。在昇腾上，这段历史可以分散在多张卡上。如果最相关的线索恰好都在一张卡上，它们还能一起入选吗？

这是 K3.1 Pro 相对 K3 的一个重要变化。这个 2.8T 参数、每个 token 激活约 104B 参数的模型，保留了 69 个 Kimi Delta Attention（KDA）层，把其余 24 个全量注意力层换成了带索引器的稀疏注意力（Gated DSA）。第 4 层是其中第一个。下面从一条短请求开始，再把纪要拉长，看 Atlas 800I A3 和 A5（950DT）怎样完成同一次查询。[Moonshot 模型卡][card] · [vLLM 首发博客][blog]

## Quick start：先用两句话问出最终决定

A3 的基础参考部署使用 8 个节点，每节点 16 个设备。4 个预填充节点（Prefill）把模型分成四段，合力读完提示词。另有 4 个解码节点（Decode），其中一个接续这条请求，生成回答。按官方配方加载 A3 的 W4A8 权重、启动服务后，客户端只需把请求发给 Proxy。下面采用 A3 的普通解码配置。[A3 权重][a3w] · [部署配方][recipe]

```bash
PROXY_URL='http://<PROXY_IP>:<PROXY_PORT>'
curl -fsS "$PROXY_URL/v1/chat/completions" \
  -H 'Content-Type: application/json' \
  -d '{
    "model": "kimi-k3.1-pro",
    "messages": [{
      "role": "user",
      "content": "会议纪要：上午暂定在杭州发布。午后场地确认，最终决定改在苏州发布。请只回答最终的城市名。"
    }],
    "max_tokens": 1024
  }'
```

这道题的预期答案是“苏州”，可以在 `choices[0].message.content` 中检查。短请求很适合验证文本生成链路，却看不出稀疏注意力能少读多少历史：当可见位置还不到 2,048 个，“杭州”和“苏州”都可以入选。要理解稀疏选择的意义，可以设想它们来自一天会议的完整记录。[官方请求示例][request]

## 为什么先选位置，再读内容？

先看查询到达第 4 层之前发生了什么。前三个 KDA 层各自维护一份递归状态。读完“暂定杭州”后，后面的词会继续更新这份状态。开始生成时，各层从已保存的状态接着算。第 4 层提供了另一种访问前文的方式：当前查询可以回到具体的历史位置，读取那些位置上保留的压缩键值表示（KV latent）。[模型层配置][config] · [KDA 设计与实现说明](#实现与复核资料)

如果沿用 K3 的全量注意力，第 4 层需要在全部可见位置上计算主注意力。K3.1 Pro 为每个位置多存一条较小的**索引键**。索引器先用它们找出值得细读的位置，主注意力随后只取入选位置的 KV，并计算各位置对输出的贡献。对一个能看到 65,536 个 token 的查询，主注意力最多读取其中 **1/32** 的位置。索引器本身仍要给历史打分，这也是为什么这个比例不能直接换算成延迟收益。[稀疏注意力与缓存开销][blog]

这种设计也决定了预填充和解码要交接什么。新生成一个 token，就会产生新的查询，上一步落选的“暂定杭州”仍可能在这一步入选。因此，服务需要保留整段历史的索引键和压缩 KV。昇腾为覆盖同一段历史的两类缓存分配同一个逻辑块号，让它们各用适合自己的页宽。两份缓存一旦写好，本层就能通知连接器开始拉取，同时继续计算主注意力。[缓存布局与传输时机](#实现与复核资料)

## 历史分到多张卡后，为什么要合并两次？

解码上下文并行（DCP）让多张卡分担一条请求的历史缓存。下面跟踪目标模型第 4 层的一次解码查询，按两种基础配置各走一遍分片索引路径。假设位置 1,000 入选，位置和组内设备编号（rank）都从 0 起算。[A3 配置][a3cfg] · [950DT 配置][a5cfg]

| 一次查询 | Atlas 800I A3 | A5 · 950DT |
| --- | --- | --- |
| 历史放在哪 | 每 768 个连续位置换一张卡，16 卡轮转 | 每 1,536 个连续位置换一张卡，8 卡轮转 |
| 第一次合并，选位置 | 16 卡各自给本片的 INT8 索引键打分，交换候选，在全组取前 2,048 个位置 | 8 卡各自给本片的 FP8 索引键打分，以同样方式在全组取前 2,048 个位置 |
| 谁读位置 1,000 的 KV | rank 1 读本地下标 232（1,000 − 768） | rank 0 读本地下标 1,000，仍在第一段内 |
| 第二次合并，算输出 | 16 卡用各片的 softmax 统计量合并局部注意力输出 | 8 卡用同样的归一化方法合并各自的局部输出 |

**第一次合并回答“读哪里”。** 每张卡只能给自己持有的索引键打分。全局排名最高的两个位置可能都在同一张卡上，因此不能给每张卡平均分配入选名额。各卡先保留本地候选，在组内交换候选的**位置和索引分数**，再选出全组排名靠前的最多 2,048 个位置。这样能让不均匀分布的线索一同入选，也省去了为了选位置而搬动整段历史缓存的开销。[候选选择与交换](#实现与复核资料)

有了这份名单，每张卡就能找出归自己读取的 KV。表中位置 1,000 的例子只用到了分片规则。某次请求究竟会选中哪些位置，取决于当步的查询和各自部署算出的索引分数。[位置换算](#实现与复核资料)

**第二次合并回答“各处读到的内容占多少”。** 主注意力会为入选内容重新计算权重。各卡先算自己这一片的局部输出。假设只有两片有贡献，换到同一尺度后，注意力权重总量之比为 9∶1，直接平均两个局部输出，会把它们各算成 50%。因此各卡还要带上本地 softmax 的最大值与指数和，让全组能按 90% 和 10% 合成结果。这个向量经过输出门和投影，才交给后续计算。模型最终生成“苏州”，还要经过后面的层和词表预测。[跨卡归一与输出门](#实现与复核资料)

## 从 A3 换到 A5，哪些条件会变？

客户端可以沿用同一个请求。部署端要一起调整目标权重、解码组规模和缓存格式。这里的 A5 专指官方 K3.1 Pro 实验性教程覆盖的 **950DT Products**，该教程列明 950PR 当前不受支持。[官方支持范围][guide]

| 基础参考配置 | Atlas 800I A3 | A5 · 950DT |
| --- | --- | --- |
| 目标权重 | [W4A8][a3w] | [W4A8_MXFP][a5w] |
| 4 个预填充节点＋4 个解码节点 | 每节点 16 个设备 | 每节点 8 个设备 |
| 主注意力缓存 / 索引键缓存 | INT8 / INT8 | FP8 / FP8 |
| 基础模板最大序列长度 | 204,800 token | 140,000 token |
| DSpark 推测解码 | 可选 | 基础模板已启用，预填充与解码两侧都需兼容的草稿权重 |

**同为 8 位，索引缓存仍有一个小差别。** 两端每个位置都保存 128 字节的索引键。为还原它的数值，A3 的 INT8 路径另存一个 2 字节的缩放因子，950DT 的 FP8 路径另存一个 4 字节的缩放因子。对于 65,536 个有效位置，单个 DSA 层的一份索引数据由此分别为 **8.125 MiB 和 8.25 MiB**。这是从数据格式算出的逻辑大小。设备上的总占用还包括主 KV、递归状态和分页等开销。[索引缓存格式](#实现与复核资料)

950DT 基础模板还启用了 DSpark。草稿模型向前试写 3 个 token，交给目标模型验证。前面第 4 层选出的 2,048 个位置则来自已经读过的上下文。两端另有 1M 部署模板，输入和输出共用 1,048,576 token 的预算。[平台配方][recipe] · [长上下文配置][long]

## 公开评测

vLLM-Ascend 教程报告了以下生成式评测结果，两种平台均注明 **64 卡、预填充与解码分离**，数据集版本未披露。开头用于演示请求的 A3 基础模板使用 128 个设备，和这组精度结果采用的规模不同。[官方精度原表][eval]

| 平台（64 卡 PD） | GPQA accuracy | MMMU PRO accuracy |
| --- | ---: | ---: |
| Atlas 800I A3 | 92.42 | 80.75 |
| 950DT Products | 94.44 | 81.40 |

短纪要给出了一个容易核对的答案。换成长纪要，值得观察的则是从请求发出到首个 token 的等待时间，以及后续每个 token 的生成耗时。本文的设备分工和缓存用量来自公开配置与源码推导，未测量 A3 或 950DT 的端到端速度。[官方性能测量方法][perf]

## 实现与复核资料

以下昇腾实现链接固定在 vLLM-Ascend [PR #20878 的合入版本][pr]。部署参数另取自上表所引的公开教程。

- **层选择与 KDA。** [K3 架构报告](https://arxiv.org/abs/2607.24653) · [第 4 层的 DSA 分派][dispatch] · [KDA 的预填充与解码状态读写][kda]。
- **缓存布局与交接。** [主缓存与索引页按层配对][pair] · [物理布局与页步长][layout] · [A3 页宽单测][unit] · [索引写入、缓存可读通知及注意力计算顺序][notify]。
- **跨卡选择与归一化。** [本地候选与分支条件][idx] · [跨卡候选交换与全局 top-k][merge] · [全局位置到本地位置的映射][remap] · [局部稀疏注意力及输出合并][dcp] · [softmax 归一化][norm]。
- **两种缓存格式。** [INT8 与 FP8 的缩放因子类型][scale] · [每个位置的键和缩放因子写入][write] · [A3 Triton 与 A5 CANN 融合写入的适用条件][fused]。

[card]: https://huggingface.co/moonshotai/Kimi-K3.1-Pro/blob/d9e99b0792a5e93b78ea9bea62a68167e36ddd9e/README.md
[config]: https://huggingface.co/moonshotai/Kimi-K3.1-Pro/blob/d9e99b0792a5e93b78ea9bea62a68167e36ddd9e/config.json
[blog]: https://vllm.ai/blog/2026-11-04-kimi-k31-pro
[guide]: https://docs.vllm.ai/projects/ascend/en/main/tutorials/models/Kimi-K3.1-Pro.html
[a3w]: https://www.modelscope.cn/models/Eco-Tech/Kimi-K3.1-Pro-w4a8
[a5w]: https://www.modelscope.cn/models/Eco-Tech/Kimi-K3.1-Pro-w4a8-mxfp
[pr]: https://github.com/vllm-project/vllm-ascend/pull/20878
[recipe]: https://docs.vllm.ai/projects/ascend/en/main/tutorials/models/Kimi-K3.1-Pro.html#51-basic-multi-node-pd-separation-deployment
[request]: https://docs.vllm.ai/projects/ascend/en/main/tutorials/models/Kimi-K3.1-Pro.html#6-functional-verification
[long]: https://docs.vllm.ai/projects/ascend/en/main/tutorials/models/Kimi-K3.1-Pro.html#52-long-context-and-1m-pd-separation-deployment
[eval]: https://docs.vllm.ai/projects/ascend/en/main/tutorials/models/Kimi-K3.1-Pro.html#7-accuracy-evaluation
[perf]: https://docs.vllm.ai/projects/ascend/en/main/tutorials/models/Kimi-K3.1-Pro.html#8-performance-evaluation
[a3cfg]: https://github.com/vllm-project/vllm-ascend/blob/538e6320bb14df08d56bfd8e2c7edc51488cb6b3/docs/source/tutorials/models/Kimi-K3.1-Pro.md#L757-L784
[a5cfg]: https://github.com/vllm-project/vllm-ascend/blob/538e6320bb14df08d56bfd8e2c7edc51488cb6b3/docs/source/tutorials/models/Kimi-K3.1-Pro.md#L847-L865
[dispatch]: https://github.com/vllm-project/vllm-ascend/blob/8e07a81fc13d5a9c8e715738135fe09d0e5c12b0/vllm_ascend/models/kimi_k3/kimi_k3.py#L633-L720
[kda]: https://github.com/vllm-project/vllm-ascend/blob/8e07a81fc13d5a9c8e715738135fe09d0e5c12b0/vllm_ascend/ops/kimi_kda.py#L777-L831
[pair]: https://github.com/vllm-project/vllm-ascend/blob/8e07a81fc13d5a9c8e715738135fe09d0e5c12b0/vllm_ascend/models/kimi_k3/paired_sfa_cache.py#L100-L125
[layout]: https://github.com/vllm-project/vllm-ascend/blob/8e07a81fc13d5a9c8e715738135fe09d0e5c12b0/vllm_ascend/models/kimi_k3/paired_sfa_cache.py#L158-L202
[notify]: https://github.com/vllm-project/vllm-ascend/blob/8e07a81fc13d5a9c8e715738135fe09d0e5c12b0/vllm_ascend/attention/sfa_v1.py#L2102-L2168
[idx]: https://github.com/vllm-project/vllm-ascend/blob/8e07a81fc13d5a9c8e715738135fe09d0e5c12b0/vllm_ascend/attention/indexer.py#L834-L896
[merge]: https://github.com/vllm-project/vllm-ascend/blob/8e07a81fc13d5a9c8e715738135fe09d0e5c12b0/vllm_ascend/attention/context_parallel/sharded_indexer.py#L30-L65
[remap]: https://github.com/vllm-project/vllm-ascend/blob/8e07a81fc13d5a9c8e715738135fe09d0e5c12b0/vllm_ascend/ops/triton/sparse_index_remap.py#L56-L76
[dcp]: https://github.com/vllm-project/vllm-ascend/blob/8e07a81fc13d5a9c8e715738135fe09d0e5c12b0/vllm_ascend/attention/context_parallel/sfa_cp.py#L943-L1001
[norm]: https://github.com/vllm-project/vllm-ascend/blob/8e07a81fc13d5a9c8e715738135fe09d0e5c12b0/vllm_ascend/ops/triton/dcp/dcp_a2a.py#L204-L226
[scale]: https://github.com/vllm-project/vllm-ascend/blob/8e07a81fc13d5a9c8e715738135fe09d0e5c12b0/vllm_ascend/attention/indexer.py#L235-L245
[write]: https://github.com/vllm-project/vllm-ascend/blob/8e07a81fc13d5a9c8e715738135fe09d0e5c12b0/vllm_ascend/attention/indexer.py#L434-L459
[fused]: https://github.com/vllm-project/vllm-ascend/blob/8e07a81fc13d5a9c8e715738135fe09d0e5c12b0/vllm_ascend/attention/indexer.py#L313-L374
[unit]: https://github.com/vllm-project/vllm-ascend/blob/8e07a81fc13d5a9c8e715738135fe09d0e5c12b0/tests/ut/core/test_paired_sfa_cache.py#L204-L225

