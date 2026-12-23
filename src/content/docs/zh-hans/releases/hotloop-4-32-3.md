---
title: "core 4.32.3 发布说明"
description: "HotLoop core 4.32.3 包含什么、升级时有哪些变化,以及动手处理一个正在运行的工厂之前应该先读什么。"
sidebar:
  label: "4.32.3"
---

Gateway 和 Edge 的图表以 HostToContainer 传播方式挂载主机。当节点释放另一个应用用过的卷，比如 Pod 已迁走的 Longhorn 卷，HotLoop 也会释放它，于是卷被分离，应用在它的新节点上启动。用一次普通的 `helm upgrade` 升级。没有迁移，没有新密钥。
