---
title: "core 4.34.8 发布说明"
description: "HotLoop core 4.34.8 包含什么、升级时有哪些变化,以及动手处理一个正在运行的工厂之前应该先读什么。"
sidebar:
  label: "4.34.8"
---

在 HotLoop 旁边运行的 Flux 隧道，在每次重启之后都保留它的后量子证书。它现在从自己的小卷上运行。签发给它的 ML-DSA 证书，在 Pod 重建时依然留在它身边。每条链路都用后量子密钥登录。

数据库收下连接却始终不回答的 historian 目标，最多只保留三次等待中的尝试。它保持 Down 状态并说明原因。以前工厂里的盒子在故障持续期间，大约每分钟多保留一个。

报警列表用平实的话来读。您看到的是“active, not acknowledged”和“cleared, not acknowledged”，不再是服务器的状态词。

HotLoop 新增了 Bambu Lab 打印机驱动，走打印机自己的本地 MQTT。它对照 Bambu 的 CA 检查打印机。每个状态、温度、作业和 AMS 槽位都是变量，另有五个按需放开的控制变量。打印机的作业、耗材和通知以文字显示在每张 Glass 卡片上。AMS 槽位用文字说明里面是什么。

运行一次普通的 `helm upgrade`，每项设置和每个读数都会保留。没有新的迁移。
