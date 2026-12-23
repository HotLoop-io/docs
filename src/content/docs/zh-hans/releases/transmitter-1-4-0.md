---
title: "Transmitter 1.4.0 发布说明"
description: "用程序中的一个功能块，看到每个 CODESYS 运行时的每个任务运行多久。当前、平均、最长和抖动，直接显示在 EmberCORE 屏幕上。"
---

## 新功能

- FB_HLTX_TaskInfo 把任务自身的统计读入普通变量，就是 CODESYS 任务监视器显示的数字。

- 把实例命名为 `HLTX_Task<name>`，HotLoop for CODESYS 无需修改配置文件就会保留它。

- EmberCORE 在各运行时的扫描时间下列出每个任务：当前、平均和最长周期，以及抖动。

- 1.3.0 上的项目行为和以前一样。功能块只在你声明时才存在。

现在无需跟踪会话，就能看到每个 CODESYS 运行时的每个任务运行多久。一个功能块把运行时自己的任务统计放进普通变量，HotLoop 和 EmberCORE 读取它们。1.3.0 上的项目发送的字节和以前一样。

安装新的 `.library`，或者用 CODESYS Installer 打开 `.package`。把项目 Library Manager 里的库版本改成 1.4.0.0 并编译。HotLoop Alarms 1.0.0.0 原样随附。

下载 Transmitter 的 `.library`、`.compiled-library` 或 `.package`。再加上 HotLoop Alarms 的 `.library` 或 `.compiled-library`。两者都在： [hotloop.io/hotloop-transmitter/1.4.0/](https://hotloop.io/hotloop-transmitter/1.4.0/HotLoopTransmitter-1.4.0.library). 用同一文件夹里的 `SHA256SUMS` 核对这些文件。 其余内容在[安装页面](https://hotloop.io/docs/transmitter/install/)。
