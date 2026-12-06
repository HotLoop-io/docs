---
title: "core 4.25.4 发布说明"
description: "HotLoop core 4.25.4 包含什么、升级时有哪些变化,以及动手处理一个正在运行的工厂之前应该先读什么。"
sidebar:
  label: "4.25.4"
---

这是 [4.25.3](/zh-hans/releases/hotloop-4-25-3/) 的多架构构建。产品代码与 4.25.3 相同：Entities 画面在一万一千点的工厂里也能很快打开，一个有九十个 Glass 画面的工厂，两步就能找到其中任何一个，报警在手机上读得清楚，HotLoop 关闭的交换机端口会一直保持关闭。

4.25.4 构建完整的一套：Gateway 面向 amd64 和 arm64，Edge、IoT 和 Edge Relay 面向 amd64、arm64 和 arm/v7。所有变化请阅读 [4.25.3 的说明](/zh-hans/releases/hotloop-4-25-3/)。

- 四个 chart（`hotloop`、`hotloop-iot`、`hotloop-edge`、`hotloop-edge-relay`）都在 4.25.4，所有更早的版本仍在索引里。
