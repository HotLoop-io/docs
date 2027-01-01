---
title: "HotLoop Transmitter 概览"
description: "用一个 Structured Text 编写的 CODESYS 库，把 PLC 数值以 OPC UA PubSub (UADP) 发到网络上。无需其他库，也无需配置工具。"
---

HotLoop Transmitter 按第 14 部分把 PLC 数值以 OPC UA PubSub 发到网络上。它是一个直接放进 CODESYS 项目的库。它就像仪表回路里的变送器：把过程值送上线路，谁都能读取。

它用 Structured Text 写成，基于 `SysSocket` 的 UDP。不需要其他库，不需要额外许可证，也不需要配置工具。您添加这个库，并在每个周期调用一次功能块，之后每个发布间隔都会有一条 UADP NetworkMessage 发往单播地址或组播组。

只需几行 Structured Text，CODESYS PLC 就能为包括 HotLoop 在内的所有 OPC UA PubSub 订阅方供数。每条消息都带有来自 PLC 时钟的时间戳，用 `bTimestamp` 可以关闭。

## 在 PLC 自己的扫描周期内运行，用 Structured Text 编写

这个库在 PLC 自己的扫描周期内运行，位于 IEC 61131-3 运行时里，由项目引用。CODESYS 运行时执行 Structured Text，所以库就是用它写的。周边的测试和工具（抓包工具、校验工具）用 Go 编写。

## 两步发布您的第一批数值

1. 从 Tools, Library Repository, Install 安装 `HotLoopTransmitter-1.3.0.library`，或用 CODESYS Installer 安装 `HotLoopTransmitter-1.3.0.package`，然后把它添加到项目的 Library Manager。下载和详细说明见[安装页面](/zh-hans/transmitter/install/)。
2. 声明一个发布器，在启动时一次性添加要发布的变量，然后每个周期调用它：

```iecst
PROGRAM PLC_PRG
VAR
    pub : HLTX.FB_HLTX_Publisher;
    bInit : BOOL;
END_VAR

IF NOT bInit THEN
    bInit := TRUE;
    pub.sDestination := '239.0.0.22';        // a unicast host or a multicast group
    pub.uiPort := 4840;
    pub.uiPublisherId := 1;
    pub.uiWriterGroupId := 1;
    pub.uiDataSetWriterId := 1;
    pub.tPublishingInterval := T#100MS;
    pub.AddReal(ADR(GVL.rTemperature));
    pub.AddBool(ADR(GVL.bRunning));
    pub.AddArray(ADR(GVL.aValues), HLTX.E_HLTX_Type.REAL_T, 250);
END_IF
pub.bEnable := TRUE;
pub();
```

[API 页面](/zh-hans/transmitter/api/)列出每个输入、输出和方法。[报文格式页面](/zh-hans/transmitter/wire-format/)逐字节展示数据包，并标出规范中定义每个字节的章节。

## 您的扫描周期时间不受影响

* 它从不阻塞。套接字是非阻塞的，消息在固定缓冲区中构建。
* 一次调用的开销是构建一条消息，而且只在发送的周期里产生。在 20 ms 任务中，两个发布者、开启时间戳时，平均每个周期增加约 9.6 us。发送周期增加 10 到 100 us，这次运行中最长的周期是 81 us。负载很高的主机上，曾有单次发送被拉长到毫秒级。实测数字及其适用范围见[时序页面](/zh-hans/transmitter/timing/)。
* 套接字错误、地址错误或字段列表过大，都不会让应用出故障。功能块会报告 `eState` 和 `eError`，统计这次失败，程序继续扫描。
* 每条消息都装得进一个数据包，最大 1472 字节，所以不会分片。装不下的字段列表会让功能块进入 `ConfigError`，不发送任何内容。

## 实测：已在 CODESYS Control for Linux 和裸机上运行

已在 CODESYS Control for Linux SL 4.22.0.0 和裸机上运行（2026-11-17）。运行了什么、回读了什么，见[时序页面](/zh-hans/transmitter/timing/)和[实测页面](/zh-hans/transmitter/proof/)。

要在工厂里使用？[在企业中使用 HotLoop](/zh-hans/business/)介绍了许可以及如何联系我们。

## 许可

HotLoop Source License Agreement 1.0，与每一个 HotLoop 产品相同。根据 HotLoop Source License Agreement 1.0，它可免费使用且源码可用。每个版本在发布四年后转为 AGPL-3.0 或更高版本。第 5 条允许你把这个库构建进自己的 PLC 工程，并交付或销售编译后的成果，但不能交付或销售库本身。全文见[许可页面](https://hotloop.io/license/)。
