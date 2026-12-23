---
title: "CODESYS 0.3.11 发布说明"
description: "OPC UA 服务器、store and forward、MQTT broker 和备份都已开启。SCADA、Sparkplug 主机和每日备份在安装后立刻就能用。"
sidebar:
  label: "0.3.11"
---

## 变更内容

- OPC UA 服务器已开启。SCADA、HMI 或历史数据库读取 HotLoop 的 tag，EmberNet 仪表板读取盒子的健康状况。需要登录，没有匿名会话。

- store and forward 已开启。给它一个 Sparkplug 主机，主机不在时每个读数都保存在磁盘上。主机回来后按顺序发送。

- MQTT broker 已开启，准备好接受你在 HotLoop 里创建的登录。

- 备份已开启：每 24 小时在 chart 自己的卷上做一次快照，保留最近 7 份。

- 从 hotloop.io/hotloop-codesys/ 或 EmberCORE App Store 安装它。从 0.3.10 升级会保留你的数据库。

把 HotLoop 读到的内容共享给你的 SCADA、Sparkplug 主机和每日备份。什么都不用设置。0.3.11 开启了工厂会用到的四个部分。每一个在你安装 chart 的那一刻就能用。

它安装在一个真实的集群上，旁边是一个真实的 CODESYS 运行时。每个 pod 都就绪起来了。一个客户端登录了 OPC UA 服务器并读取了 tag。broker 拒绝了没有登录的客户端，让有登录的客户端发布和接收。写出了一份备份，store and forward 在主机不在时把它的队列保存在磁盘上。从 0.3.10 升级保留了数据库，并启动了全部四项。
