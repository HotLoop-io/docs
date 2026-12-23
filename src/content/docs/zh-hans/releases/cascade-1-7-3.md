---
title: "发布说明: Cascade 1.7.3"
description: "HotLoop Cascade 1.7.3 包含什么、升级时有哪些变化,以及动手改动一个运行中的工厂之前应该先读什么。"
sidebar:
  label: "1.7.3"
---

## 这是什么

1.7.3 就是 arm64 上的 1.7.1。Raspberry Pi 和其他所有 arm 设备现在拿到 amd64 设备已有的发布，其中 Cascade 作为 MCP 客户端：使用你所添加 MCP 服务器工具的智能体步骤、放在你所选工具前面的人工批准，以及 MCP: call a tool 步骤。代码是 1.7.1 的，图表只改了版本，每项设置、路由、屏幕和工具都与 1.7.1 一致。

## 升级与回退

没有迁移。对 1.7.3 执行 `helm upgrade`，或让 `:stable` 滚动更新 Quadlet 单元。退回 1.7.1 是安全的，因为数据库没有变化。
