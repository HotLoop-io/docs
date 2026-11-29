---
title: "Transmitter 路线图"
description: "HotLoop Transmitter 今天提供什么，按版本列出，从第一个发布器块到 Delta 帧。"
---

HotLoop Transmitter 今天提供什么，按版本列出。

## 1.3.0 中已发布

* 取自时钟高分辨率时间的毫秒级时间戳。`bHighResTimestamp` 可切回整秒。
* WSTRING 字段,以 UTF-8 在 Variant 和 RawData 中发送(`AddWString`)。
* 每个字段的状态,使 Bad 值以 Bad 发送(`SetStatus`)。
* 一个 NetworkMessage 中包含多个 DataSetMessage,配合 Sizes 数组,使一个数据报可承载多个 writer(`AddDataSet`)。
* Data Delta Frame 与 KeepAlive 消息,用于减少基本稳定的数据集的字节数。用设置 `bDeltaFrames` 开启。

## 1.2.0 中已发布

* HotLoop Alarms (`alarms/`)，一个把 CODESYS 报警管理器中处于激活、等待和已确认状态的报警读入普通变量，并执行 HotLoop 写回的确认的库。它在真实的 4.22.0.0 运行时上运行过，HotLoop 的报警列表读到了它。

## 1.1.0 中已发布

* DataSetMessage 和 NetworkMessage 的时间戳取自 PLC 的实时时钟，默认开启，`bTimestamp` 可关闭。
* 库以 CODESYS `.package` 形式提供，通过 CODESYS Installer 安装。

## 1.0.0 中已发布

* 一个发布器功能块 `FB_HLTX_Publisher`：每个发布间隔一条 NetworkMessage，一条 DataSetMessage，一个 Data Key Frame，通过 SysSocket 上的 Structured Text 实现 UDP 上的 UADP。
* Variant 和 RawData 两种字段编码。
* BOOL、SINT、USINT、INT、UINT、DINT、UDINT、LINT、ULINT、REAL、LREAL、STRING 和 TIME 字段，以及除 STRING 外各类型的数组，两种编码都支持。
* 单播和组播目标、publisher id、writer group id、dataset writer id、发布间隔、组版本和配置版本，全部作为功能块的输入设置。
* 非阻塞发送，每次调用的开销有上限，已发送、被拒绝和被跳过的计数器，以及永远不会让应用出现故障的错误状态。

## 接下来

- **ARM64 CODESYS 运行时。** Transmitter 将作为应用运行在 CODESYS Control for Linux ARM64 运行时上，由 IDE 下载到 arm64 设备。
- **更多 CODESYS 运行时和 CPU。** 发布器将运行在更多 CODESYS 运行时和处理器系列上，与它今天运行的 Control for Linux SL 4.22.0.0 运行时并列。
- **大端 CPU。** Transmitter 将从大端处理器发布正确的数值。
- **跨工厂网络的组播。** 发布器将向一个组播组发送，其他主机和其他网段上的接收端读取。
- **客户自己的节点。** Transmitter 将运行在客户的 PLC 节点上，把该工厂的数值发布给 HotLoop。
