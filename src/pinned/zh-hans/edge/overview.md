---
title: "HotLoop Edge：边缘 HMI"
description: "用 HotLoop Glass、OPC UA 服务器和 Sparkplug B 发布，在机器旁部署边缘 HMI，WAN 中断时也保留每一个读数。"
sidebar:
  label: "概览"
---

:::note[Edge 从 4.18.10 版起提供]
拉取为 amd64、arm64 和 arm/v7 构建的镜像 `ghcr.io/hotloop-io/hotloop-edge:{{hotloop}}`，或来自 `https://hotloop.io/hotloop` 的图表 `hotloop-edge`。镜像在 amd64 上约 68 MB，在 arm 上为 64 MB，两者都无需登录即可拉取。Quadlet 单元在 [Podman Quadlet](/zh-hans/install/quadlet/) 的 `edge/` 目录中，[安装页面](/zh-hans/edge/install/)会带你走完每条路径。从 4.5.0 起，Gateway 就能从边缘向上游发布 Sparkplug。从 4.18.10 起，Edge 用自己的小镜像完成同样的工作。
:::

WAN 故障绝不该让机器旁的屏幕变黑，用了 Edge 就不会。Edge 是装在产线旁的一个盒子。它读取机器并在现场运行你的规则，所以产线始终可见。链路恢复后，它把所见告诉工厂的其余部分。每一次写入都经过与 HotLoop 其余部分相同的写入门。

它拥有 [IoT](/zh-hans/iot/overview/) 的一切，外加在边缘很重要的两样东西。

## 把边缘 HMI 放到操作员面前

你需要机器旁的一块屏幕，而且它必须一直运行。HotLoop Glass 是浏览器里的边缘 HMI，可以跑在机器旁任何低成本盒子上。它是带 HMI 展台模式的面板 PC HMI 软件。你把画面绑定到物理显示器，面板模式就全屏打开它。可以把它与 Ignition Edge 并排运行，也可以在无需许可证的现场把它作为 Ignition Edge 的替代方案。[在你的盒子上安装 HotLoop Edge](/zh-hans/edge/install/)。

## WAN 中断时也保留每一个读数

- **[Sparkplug 发布与存储转发](/zh-hans/edge/edge-publish/).** Edge 把读到的所有内容作为 Sparkplug B 边缘节点向上游发布。链路中断时，Edge 缓冲到磁盘，链路一恢复就按顺序回放。只要中断时长装得进队列，上游历史库收到的就是补齐的数据，而不是空洞。队列默认 64 MiB，约 248,000 个读数。这相当于每秒 100 个读数时约 41 分钟，每秒 2000 个时约两分钟。超出后最旧的读数先出，每一个都会计数，`edgePublish.queueMaxBytes` 可提高上限。读数在内存中等待代理确认，代理停止时转入磁盘。测试会在负载下切断上行链路，在中断中途杀掉进程，并清点每一个读数。链路正常时，强制终止最多损失大约一次轮询的读数。
- **[OPC UA 服务器](/zh-hans/edge/opc-ua-server/).** 服务器是受保护的。客户端通过安全写入写可写标签，与其他所有写入使用相同的上膛和审计。你已有的 SCADA 无需新驱动就能看到每个标签。Ignition 8.3.9 已端到端读取过它。它从首次启动就开启，端口为 4840。

上行链路中断时，本地画面和逻辑继续运行。一项测试让真实的二进制文件面对一条吞掉所有数据的链路启动，以此证明这一点。WAN 中断期间重启的盒子会带着画面和报警起来。在 4.18.10 之前，它会陷入崩溃循环，没有画面也没有报警，直到 WAN 恢复。HotLoop Glass 是画面所在之处，位于 [IoT](/zh-hans/iot/dashboards/)。共享面板用 PIN 或工牌让人登录，所以每次写入都带有姓名。空闲时它会让人退出登录。Glass 绘制用管道连接的工艺符号，旁边是电机和阀门的面板。它的高性能视图是面向操作员的 ISA-101 灰色页面。

## 在机器上用 Edge，在多个站点间用 Gateway

Edge 负责产线旁的一个盒子。机群管理、多站点汇总和定时报告属于 [Gateway](/zh-hans/gateway/overview/)，不包含在 Edge 二进制文件中。

## 选择适合盒子的数据库

Edge 用同一个二进制文件即可运行在 SQLite、PostgreSQL 或 TimescaleDB 上。图表和 Quadlet 单元默认使用 TimescaleDB，除非你修改，否则保留 90 天历史。在图表中是 `database.type`，而 `HOTLOOP_DB_TYPE=sqlite` 让盒子使用没有数据库容器的单个文件。[产品线](/zh-hans/products/)中有对照表。

## 安装 Edge，让产线始终可见

[Edge 安装页面](/zh-hans/edge/install/)提供 Helm 和 Podman Quadlet 以及命令。把站点升级到更大的产品，会保留每一台设备、标签、实体、自动化、报警、用户和每一小时的历史。步骤见[产品线](/zh-hans/products/)。现在安装 Edge，下一次 WAN 中断时，你的画面、报警和历史已经在盒子上运行。

在工厂里使用？[在企业中使用 HotLoop](/zh-hans/business/)介绍许可方式和联系我们的方法。
