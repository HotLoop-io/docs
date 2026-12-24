---
title: "发布说明: Cascade 1.9.5"
description: "HotLoop Cascade 1.9.5 包含什么、升级时有哪些变化,以及动手改动一个运行中的工厂之前应该先读什么。"
sidebar:
  label: "1.9.5"
---

## 这是什么

1.9.5 让挂载在 /data 的卷直接可用。镜像把数据放在 /data，所以数据库、密钥和文件都落在你提供的卷上，没有需要记住的设置。

## 变更内容

- **数据默认放在 /data。** 镜像为非特权用户拥有 /data，所以那里的命名卷或挂载文件夹无需 HOTLOOP_CASCADE_DATA_DIR 就能保存一切。
- **现有安装保留自己的数据。** 数据库或密钥在主目录下旧文件夹里的安装会继续读取它们，设置 HOTLOOP_CASCADE_DATA_DIR 时仍以它为准。
- **身份页面。** SCIM 发现文档指向 hotloop.io/docs 上的身份页面，该页面返回 200。

## 升级与回退

没有迁移。对 1.9.5 执行 `helm upgrade`，或让 `:stable` 滚动更新 Quadlet 单元。退回 1.9.4 是安全的，因为数据库没有变化。
