---
title: "core 4.32.16 发布说明"
description: "HotLoop core 4.32.16 包含什么、升级时有哪些变化,以及动手处理一个正在运行的工厂之前应该先读什么。"
sidebar:
  label: "4.32.16"
---

缓慢的数据库不会再像一台死机的设备，因为就绪检查两秒内应答，并说出原因。你的编排器读到的是“database not answering”，而不是一次超时的探测。数据库一应答，HotLoop 立刻就绪。

执行一次普通的 `helm upgrade`，每项设置和每个读数都会保留。
