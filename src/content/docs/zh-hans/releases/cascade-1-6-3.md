---
title: "发布说明: Cascade 1.6.3"
description: "HotLoop Cascade 1.6.3 包含什么、升级时有哪些变化,以及动手改动一个运行中的工厂之前应该先读什么。"
sidebar:
  label: "1.6.3"
---

## 这是什么

1.6.3 就是也能在 arm64 上用的 1.6.2。Raspberry Pi 和其他所有 arm 设备现在拿到的，正是 amd64 设备已有的版本，每个界面和每种语言里都叫 Credential vault 和 Safe writes。代码是 1.6.2 的，chart 只改了版本号，每项设置、路由、界面和工具都与 1.6.2 相同。

## 升级与回退

没有迁移。对 1.6.3 执行 `helm upgrade`，或让 `:stable` 滚动更新 Quadlet 单元。换回 1.6.2 是安全的，因为数据库里什么都没变。
