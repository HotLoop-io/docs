---
title: "CODESYS 0.3.9 发布说明"
description: "一个配置文件可以带来多个画面，PLC 自己的报警会到达 HotLoop 的报警列表。这个 chart 运行 HotLoop 4.24.0 和 provisioner 0.4.1。"
sidebar:
  label: "0.3.9"
---

## 变更内容

- 这个 chart 包着 HotLoop 4.24.0。它在报警列表里显示 CODESYS PLC 自己的报警，并把画面绘制为 P&ID。

- provisioner 0.4.1 接受一个画面列表，所以有多个 WebVisu 页面的项目会完整回来。

- 示例配置文件的 tag 使用 OPC UA PubSub 的字段索引，所以它创建的设备立刻连上。

把每个 WebVisu 页面都带过来，并在你一直在看的列表里看到 PLC 的报警。0.3.10 带着 0.3.9 加入的一切，所以该安装的是它。
