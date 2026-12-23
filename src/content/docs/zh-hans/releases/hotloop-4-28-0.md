---
title: "core 4.28.0 发布说明"
description: "HotLoop core 4.28.0 包含什么、升级时有哪些变化,以及动手处理一个正在运行的工厂之前应该先读什么。"
sidebar:
  label: "4.28.0"
---

统一命名空间。EmberCORE 的命名空间设计器保存工厂的一个模型（企业、站点、区域、产线和单元），并把它发送给租户的每个 HotLoop。拥有该模型的 edge 节点会按标签在树上的地址为它放置的每个标签命名，并带上标签的单位和质量，所以代理、历史和 Glass 用同一个名字称呼同一个点。InfluxDB 历史库把这个地址写成 `uns` 标签，放在 `device_id` 和 `tag_name` 旁边。

- **无需开启任何东西。** 没有收到模型的节点发布方式与以前完全相同。无法解析的模型会被忽略并记入日志，空的 retained 消息会撤掉模型。
- **模型从哪里来。** EmberCORE 把它以 retained 方式发布在 `<tenant>/_uns/model`；节点连接时订阅，所以重启的节点会立刻拿到最新的模型。标签按设计器保存的绑定放置，绑定写成 `device/tag` 过滤器。
- **OPC UA 服务器干净地重启。** 它在 Stop 返回之前释放端口，所以在同一个端口上重启不再以 address already in use 失败。
- **从 4.27.1 升级。** 一次普通的 `helm upgrade`。没有迁移，没有新密钥，没有 API 变更。参见 [Edge publish](/zh-hans/edge/edge-publish/)。
