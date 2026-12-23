---
title: "CODESYS 0.3.15 发布说明"
description: "你的 CODESYS 运行时的扫描时间无需修改配置文件就到达 EmberCORE。"
sidebar:
  label: "0.3.15"
---

## 变更内容

- 配置程序 0.5.0 保留 PLC 拥有的每个 HLTX_Task 变量，与配置文件自己的变量并列。

- EmberCORE 把任务列为该运行时的扫描时间：当前、平均和最长周期，以及抖动。

- 图表仍然包装 HotLoop 4.28.0。

看到你的 CODESYS 运行时的每个任务运行多久。调用 HotLoop Transmitter 的 FB_HLTX_TaskInfo 功能块的程序，现在无需编辑配置文件就能显示扫描时间。

无需手动添加。配置程序找到 PLC 导出的 HLTX_Task 变量并保留在设备上，EmberCORE 显示它们。它在 HotLoop 4.28.0 旁边针对真实的 CODESYS 运行时运行过。

从 hotloop.io/hotloop-codesys/ 或 EmberCORE App Store 安装。
