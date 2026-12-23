---
title: "CODESYS 0.3.13 发布说明"
description: "图表封装 HotLoop 4.27.1。摄像头录像卷绑定到节点自己的存储。镜像包含 amd64、arm64 和 arm/v7。"
sidebar:
  label: "0.3.13"
---

## 变更内容

- 图表封装 HotLoop 4.27.1,比 0.3.12 新三个次版本。

- 五个卷无需任何设置即绑定到 local-path:数据库、OPC UA 证书、转发队列、备份和摄像头录像。

- HotLoop 的镜像包含 amd64、arm64 和 arm/v7。

HotLoop 4.27.1 带着它的摄像头录像来到您的 CODESYS 节点。录像和其余四个卷一样绑定到节点自己的存储,所以没有任何东西在等一个没人创建的存储类。

0.3.13 已安装在真实集群上,紧挨着节点网络中的真实 CODESYS 运行时。Provisioner 无需任何手动步骤就创建了设备、它的告警和它的画面。PLC 的变量读取良好,两个 Pod 和运行时在删除后自行恢复。

从 hotloop.io/hotloop-codesys/ 或 EmberCORE App Store 安装。
