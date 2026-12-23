---
title: "CODESYS 0.3.12 发布说明"
description: "这个 chart 包着 HotLoop 4.24.7。HotLoop 运行在节点自己的网络上。OPC UA 在 4840 上，什么都不用设置。"
sidebar:
  label: "0.3.12"
---

## 变更内容

- 这个 chart 包着 HotLoop 4.24.7。每个功能只有一个名字。OPC UA Service 在 4840 上。

- HotLoop 默认运行在节点自己的网络上。它能在节点的网卡上听到 OPC UA PubSub 发布者的多播。

- OPC UA 服务器监听 4850，Service 发布 4840。运行时在节点上保留它自己的 4840。

- Gotify 和 Discord 通道已开启，pod 不再等待一个没人创建的 secret。

你的运行时在节点上保留它自己的 4840。你的客户端通过 HotLoop 的 Service 在 4840 上读取 PLC 的变量。HotLoop 在节点自己的网卡上听到你的发布者的多播。

0.3.12 安装在一个真实的集群上，旁边是节点网络上的一个真实的 CODESYS 运行时。provisioner 创建了设备、它的报警和它的画面，无需任何手动步骤。一个客户端通过 4840 上的 Service 读取了 PLC 的变量。broker、备份和 store and forward 运行时没有重启。运行时自己的 OPC UA 服务器始终在节点的 4840 上应答。

从 hotloop.io/hotloop-codesys/ 或 EmberCORE App Store 安装它。节点上已经在 1883 运行着 broker？再把 `hotloop-edge.broker.port` 设成一个空闲端口。
