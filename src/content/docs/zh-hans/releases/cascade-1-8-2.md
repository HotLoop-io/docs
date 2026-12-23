---
title: "发布说明: Cascade 1.8.2"
description: "HotLoop Cascade 1.8.2 包含什么、升级时有哪些变化,以及动手改动一个运行中的工厂之前应该先读什么。"
sidebar:
  label: "1.8.2"
---

## 这是什么

1.8.2 就是 arm64 上的 1.8.1。Raspberry Pi 和其他所有 arm 设备现在拿到 amd64 设备已有的发布：以 ML-KEM-1024 与 P-384 作为唯一后量子交换的 MCP 客户端。

## 升级与回退

没有迁移。对 1.8.2 执行 `helm upgrade`，或让 `:stable` 滚动更新 Quadlet 单元。退回 1.8.1 是安全的，因为数据库没有变化。
