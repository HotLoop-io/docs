---
title: "core 4.25.7 发布说明"
description: "HotLoop core 4.25.7 包含什么、升级时有哪些变化,以及动手处理一个正在运行的工厂之前应该先读什么。"
sidebar:
  label: "4.25.7"
---

这是 [4.25.6](/zh-hans/releases/hotloop-4-25-6/) 的多架构构建。产品代码与 4.25.6 相同：在有九十个画面的工厂里，面板电脑几秒钟就能打开它的 Glass 画面，画面连同底部的栏完整地放进显示屏，重启也不再等待走失的 MQTT 客户端。

4.25.7 构建完整的一套：Gateway 面向 amd64 和 arm64，Edge、IoT 和 Edge Relay 面向 amd64、arm64 和 arm/v7。所有变化请阅读 [4.25.6 的说明](/zh-hans/releases/hotloop-4-25-6/)。

- 四个 chart（`hotloop`、`hotloop-iot`、`hotloop-edge`、`hotloop-edge-relay`）都在 4.25.7，所有更早的版本仍在索引里。
