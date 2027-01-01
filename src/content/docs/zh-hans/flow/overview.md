---
title: "Flow：连线，像代码一样审查"
description: "面向工厂现场的可视化流程引擎，一个 Go 二进制文件即可运行，每个队列都有上限，部署可审阅，您现有的 Node-RED 流程原样加载。"
---

**为工厂接线，像审阅代码一样审阅它。**

您的流程引擎绝不该成为产线沉默的原因。HotLoop Flow 是用 Go 编写的可视化流程引擎。您在画布上把传感器、代理、PLC 和数据库连接起来，Flow 用一个静态二进制文件运行这些连线。这个二进制文件放得进低成本设备。即使传感器说话比读取它的一方更快，它的调度器也照样运转。

## Node-RED 替代方案与 LabVIEW 替代方案

### 一个可以直接上线的 Node-RED 替代方案

Node-RED 无序蔓延正在让您付出代价。HotLoop 把同样的连接带进一个属于您自己的系统，自带 19 个原生驱动，屏幕用 HotLoop Glass。[免费试用 HotLoop](https://hotloop.io/docs/flow/install/)。

### 可以直接上线的 Node-RED HMI

流程您已经建好了。现在您需要一个能在生产环境里扛得住的 Node-RED HMI。HotLoop Glass 就是这个 HMI。[免费试用 HotLoop](https://hotloop.io/docs/flow/install/)。

### 同样的活，在您自己的工厂里干

您想在车间里做 LabVIEW 的活。HotLoop 与 LabVIEW 兼容，做同样的事：连接机器、保存历史，并在浏览器里放一块屏幕。[免费试用 HotLoop](https://hotloop.io/docs/flow/install/)。

[Node-RED 替代方案](https://hotloop.io/node-red-alternative/)保留您的 `flows.json`，[LabVIEW 替代方案](https://hotloop.io/labview-alternative/)从您在 FlowLab 中的 VI 开始。两者读取的都是您已在运行的工厂。

在糟糕的夜晚，它给您带来这些：

- **每个队列都有上限，Flow 会统计每一条放不进去的消息。** 慢速历史库前面的快速传感器，会按您选定的策略积压、阻塞或丢弃。每个节点的队列长度、峰值和丢弃数都显示在图表上，所以您能提前看到。
- **历史库停机一小时，您的读数就在磁盘上等着。** 把一条连线标记为持久，当它后面的节点不再接收消息时，消息会按顺序写到磁盘上。`kill -9` 之后它们仍然在。节点健康时，不写任何内容。[存储转发](/zh-hans/flow/store-and-forward/)已经针对一个停止了十分钟的真实 InfluxDB 验证过。
- **每个节点各自运行。** 每个节点一个 goroutine，所以一个处理大负载的 Function 节点只会占用您一个核心。编辑器和设备上其他所有流程照常运行。
- **流程文件读起来像可以审查的代码。** 它逐字节加载和保存，所以改一个属性只是一行的 diff。每次保存都是原子的，背后有三份备份。每次部署都是[一条记录](/zh-hans/flow/deploys/)：谁、何时、为什么，以及确切的字节。任意两条都可以在 API、命令行和 `git diff` 中[逐节点比较](/zh-hans/flow/deploys/#对比读起来像一次评审)。任意一条都可以[回滚](/zh-hans/flow/deploys/#把它改回去)，包括凭据。
- **它以锁定状态启动。** 只有配置了身份验证，Flow 才会启动，所以开放的编辑器永远不是默认值。`exec` 节点出厂时是关闭的，而文件节点被限制在数据目录内。凭据使用 AES-256-GCM 加密，密钥由 Argon2id 派生。

您现有的 Node-RED 流程可以原样加载，所以 [Flow 导入](/zh-hans/flow/migrating-from-node-red/)会给它们同样的上限、可审查的部署和锁定式启动。把工厂连起来，像代码一样审查，并让它在历史库故障或传感器洪峰中持续运行。

当前版本是 `2.23.2`。镜像是适用于 amd64 和 arm64 的 `ghcr.io/hotloop-io/hotloop-flow:2.23.2`，Helm 仓库是 `https://hotloop.io/hotloop-flow/`，[部署 Flow](/zh-hans/flow/deploying/)涵盖 Kubernetes、Podman 和 Quadlet。它有 117 种用于消息的节点类型，以及 39 种用于 FlowLab 图表的节点类型。家庭使用免费，学校、非营利组织和政府机构也免费。通过 HotLoop 的首选部署平台 EmberNET 使用不受限制，包括商业使用，依据 HotLoop Source License Agreement。

## 数据

只给绝对数值，方便您在自己的硬件上核对。每项运行三次，打印的是范围。

| 指标 | 结果 |
|---|---|
| 二进制文件，linux/amd64，静态 | **41.7 MB** |
| 镜像，amd64 | **45.64 MB** |
| 从启动到响应第一个请求 | **0.05 s** |
| RSS，空闲 | **16.4 至 16.7 MiB** |
| RSS，下方 HTTP 负载下的峰值 | **26.4 至 28.5 MiB** |
| HTTP，五节点流程，8 个连接 | **13.0k 至 15.3k req/s** |
| HTTP 延迟 p50 / p99 | **0.39 至 0.41 ms / 1.78 至 4.03 ms** |
| 引擎，五节点链，无 I/O | **每条消息 2.20 至 3.11 µs**，分配 3.9 KB |

请明白这些数字不是什么。HTTP 数字特意穿过整个 HTTP 栈，因为这是您流程的客户端所看到的。而在饱和时，每个运行时都会排队，排队决定了尾部，所以不同次运行之间 p99 的波动比 p50 更大。

### 低成本 ARM64 开发板上的结果

同样的流程、同样的命令，2026-10-22，在一块低成本 ARM 开发板（8 GB，四个 Cortex-A76 核心）上，时钟限制在 2.0 GHz，以 Pod 方式运行已发布的 arm64 镜像 `2.2.0`，节点上除集群的 DaemonSet 外没有其他东西。运行三次，打印的是范围。

| 指标 | 结果 |
|---|---|
| 从启动到响应第一个请求 | **0.10 至 0.46 s** |
| RSS，空闲 | **88.0 至 88.3 MiB** |
| RSS，HTTP 负载下的峰值 | **40.3 至 40.5 MiB** |
| HTTP，五节点流程，8 个连接，30 s | **13.2k 至 13.4k req/s** |
| HTTP 延迟 p50 / p99 | **0.48 ms / 2.72 至 2.78 ms** |
| 引擎，五节点链，无 I/O | **每条消息 7.74 至 8.15 µs**，分配 4.0 KB |
| HTTP，同一条命令持续 600 s | **11.4k req/s**，p50 0.58 ms，p99 3.00 ms |

对于一直处于负载下的机器，最后一行才是实话。开发板不到一分钟就触及软温度上限，大约两分钟后开始降频，其余时间保持在 83 至 86 C，时钟 1.5 至 1.7 GHz。[基准测试页面](/zh-hans/flow/benchmarks/#低成本-arm64-开发板上的结果)有完整的低成本 ARM 开发板运行记录。

[基准测试页面](/zh-hans/flow/benchmarks/)有测试方法和实测的限制。

要在工厂里使用吗？[在企业中使用 HotLoop](/zh-hans/business/)说明了许可以及如何联系我们。
