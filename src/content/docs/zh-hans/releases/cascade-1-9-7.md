---
title: "发布说明: Cascade 1.9.7"
description: "HotLoop Cascade 1.9.7 包含什么、升级时有哪些变化,以及动手改动一个运行中的工厂之前应该先读什么。"
sidebar:
  label: "1.9.7"
---

## 这是什么

1.9.7 就是也能在 arm64 上运行的 1.9.6。现在每台 arm 设备都获得 amd64 设备已有的功能。Cascade 在 EmberNet 仪表盘内以你已登录的身份打开，没有人需要输入两次密码。

## 升级与回退

没有迁移。对 1.9.7 执行 `helm upgrade`，或让 `:stable` 滚动更新 Quadlet 单元。退回 1.9.6 是安全的，因为数据库没有变化。
