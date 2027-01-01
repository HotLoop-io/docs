---
title: "安装 HotLoop Transmitter"
description: "把库装进 CODESYS 库仓库，添加到项目里，再对照表格排除功能块的任何错误。"
---

您需要 CODESYS 3.5 SP22 或更高版本，以及目标带有 SysSocket 和 SysTimeRtc 组件的运行时。适用于 Linux SL 的 CODESYS Control 运行时两者都有。SysTimeRtc 是 1.1.0 新增的，用来提供时间戳。

## 用 CODESYS Installer 一次装好

从 1.1.0 起，发布包里还带有 `HotLoopTransmitter-1.3.0.package`，下载地址如下：https://hotloop.io/hotloop-transmitter/1.3.0/HotLoopTransmitter-1.3.0.package.在 IDE 里用 CODESYS Installer 安装：Tools, CODESYS Installer。也可以不开窗口，直接用它的命令行：`PackageManagerCLI.exe --profile="<your profile>" --install=<file>.package --targetProfiles="<your profile>"`。Installer 会把库放进该配置文件的库仓库，公司名为 HotLoop。然后转到下面的第 3 步。这个包和 `.library` 文件是同一个库，只是装进了 Installer 能读取的 ZIP，所以两种方式得到的库完全一样。

## 用库文件一步步安装

1. 从 https://hotloop.io/hotloop-transmitter/1.3.0/HotLoopTransmitter-1.3.0.library 下载 `HotLoopTransmitter-1.3.0.library`，并用同一文件夹中的 `SHA256SUMS` 校验（`sha256sum -c SHA256SUMS`）。
2. 在 CODESYS IDE 中：Tools, Library Repository, Install，选择该文件。它现在位于仓库中的 HotLoop 公司名下。
3. 在你的工程中，打开应用的 Library Manager，Add Library，选择 HotLoop Transmitter。SysSocket、SysTimeRtc 及其接口库会作为依赖一起带入，无需你操作。
4. 声明一个 `HLTX.FB_HLTX_Publisher`，添加你的字段，每个周期调用它（示例见 README）。
5. 下载到控制器。目标地址必须能从控制器所在网络访问；组播的话，网络中的交换机必须转发该组。

`.compiled-library` 文件是不带源码的同一个库。想让 Structured Text 在 Library Manager 里保持隐藏，就安装这个文件。它和其他文件在同一个文件夹里，名为 `HotLoopTransmitter-1.3.0.compiled-library`。

目标端口上的任何 UDP 监听程序都能显示收到的内容。一个小小的 Go 程序就很好用，因为它监听一个端口或加入一个组播组。它把每个数据报连同十六进制内容打印成一行 JSON。

## 添加 HotLoop Alarms，处理 PLC 自身的报警

从 1.2.0 起，同一个文件夹里还有 `HotLoopAlarms-1.0.0.0.library` 和 `HotLoopAlarms-1.0.0.0.compiled-library`，这是用于 PLC 自身报警的库。任选其一，安装方式和 Transmitter 库相同，再把它添加到应用的 Library Manager。项目里需要有 Alarm Configuration，HotLoop 4.23.6 及更高版本会读取这个功能块。

## 对照表格排除功能块错误

| `eError` | 含义 | 处理 |
|---|---|---|
| `NoFields` | 没有添加任何字段 | 启用前先调用一个 `Add` 方法 |
| `BadInterval` | `tPublishingInterval` 小于 1 ms | 设置它 |
| `BadAddress` | `sDestination` 不是点分 IPv4 地址 | 修正它 |
| `SocketCreate`, `SocketOption` | 运行时拒绝了一次套接字调用；`diLastSocketResult` 中有其错误码 | 功能块在 `tRetry` 之后自行重试 |
| `TooBig` | 字段放不进 1472 字节 | 发布更少的字段，或使用两个 writer id 不同的发布器 |
| `BadField` | 已保存的地址被清除 | 调用 `Clear()` 并重新添加字段 |
