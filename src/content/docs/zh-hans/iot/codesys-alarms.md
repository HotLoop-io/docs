---
title: "CODESYS PLC 报警"
description: "在 HotLoop 的报警列表里查看 CODESYS PLC 自身的报警。在 HotLoop 里确认一条，PLC 的报警管理器就会收到。"
---

:::note[包含即将推出的内容]
本页也涉及一些比最新版本 HotLoop core 4.33.1 更新的内容，其中一部分可能不在您已安装的版本里。改动了什么，请看[发布说明](/zh-hans/releases/)。
:::

您的 CODESYS PLC 早就知道哪些报警是活动的，哪些在等待确认。HotLoop 把它们和其他所有报警一起放进报警列表，操作员就在一份列表里工作。在 HotLoop 里做的确认，会回到 PLC 的报警管理器。CODESYS 设备从连接的那一刻起就读取它的 PLC 报警，所以没有什么需要打开。没有报警可给的 PLC，保持原样。

CODESYS 项目可以保存一份报警配置：监视变量的组、类和报警。报警管理器保存活动报警、等待确认的报警，以及在条件仍然成立时已被确认的报警。

## 给项目添加一个块，PLC 的报警就能到达 HotLoop

项目需要 HotLoop Alarms 库（`hotloop-transmitter/alarms`，安装在 CODESYS 库仓库中）。它还需要来自该库的一个功能块：

```iecst
// a global variable list, with the symbol attributes already in the library's block
VAR_GLOBAL
    {attribute 'symbol' := 'readwrite'}
    Alarms : HLAL.FB_HLAL_Alarms;
END_VAR

// PLC_PRG, once per cycle
GVL_HLAL.Alarms(bEnable := TRUE);
```

把这个全局变量列表加入符号配置，和 HotLoop 读取的任何变量一样。这个块是报警管理器的客户端，读取报警管理器自己的接口。不涉及生成的代码，也不需要 OPC UA 报警连接器库。它把活动报警复制到一张由普通变量组成的表里（`aAlarms`，64 行）。运行时的 OPC UA 服务器像导出其他任何东西一样导出这张表。

HotLoop 按这个块所含的内容找到它：同一个对象里的变量 `aAlarms` 和变量 `udiAckRequest`。它在应用程序的全局变量列表和程序之下查找。在大型项目里，您可以在设备选项里指定这个块的名字，这样就不必搜索：

```json
{ "alarmSymbol": "GVL_HLAL.Alarms" }
```

## HotLoop 为每一个报警创建一条报警，并把您的确认送回去

报警同步每秒一次向每台 CODESYS 设备要它的表。只有当 PLC 报告有变化时（`udiChanges`），驱动才读取它。所以安静的 PLC 只消耗两个变量。HotLoop 第一次看到每一个报警时，就为它创建一条自己的报警。它的条件是 `plc`，和其他报警一起列出，也可以像其他报警一样被搁置和通知。它以报警管理器的消息命名。项目没有给出消息时，就以组和报警编号命名。

| PLC 的报警管理器说 | HotLoop 显示 |
|---|---|
| 活动（2） | 活动，未确认 |
| 活动且已确认（4） | 活动，已确认 |
| 等待确认（3），或不活动且未确认（5） | 已恢复正常，等待被确认，无论活动期间是否已被确认 |
| 不在表中 | 正常 |

在 HotLoop 里做的确认，会写入这个块的命令变量。它可以来自报警列表、通知按钮或 MCP 工具。这个块通过报警管理器执行它：对按内部编号找到的报警调用 `SetAcknowledge`。在 PLC 里做的确认或应答，以上面的状态到达。WebVisu 的报警表就是会发生这种情况的一个地方。HotLoop 把它记录为由 `plc` 确认。

确认属于操作员，所以不经过 Safe writes。它需要确认报警的权限，并且这个块的命令变量在符号配置里以读写方式导出。否则运行时会拒绝写入，HotLoop 会记录原因。

报警类决定存在哪些状态。不需要确认任何东西的类，会在条件消失的那一刻，让报警回到正常。这是手工创建的类的默认情况，所以 PLC 没有什么需要确认。带确认方式的类（`ACK_REP_ACK`）会给出上面的状态。

## 任何单位的时间戳都会变成正确的时间

报警管理器使用 CODESYS TIMESTAMP 打时间戳，它的帮助里没有给出单位。它和系统时间是同一种数值。4.22 运行时按 100 纳秒为步长，从 1601 年起计，与 Windows 文件时间一样。HotLoop 根据数值的大小来判断单位。所以自 1970 年起的秒、毫秒、微秒和纳秒也都能读取。

## 已运行的对象

在一台真实的 CODESYS Control for Linux SL 4.22.0.0 运行时上，运行了两个数字量报警，所在的类采用 `ACK_REP_ACK` 方式。HotLoop Alarms 库按客户的方式安装。第一个报警走完了整条路径。它的变量跳变时，HotLoop 触发了报警，在 HotLoop 里的确认，在 PLC 的表里读回为活动且已确认。复位之后，HotLoop 显示它在等待应答。在 HotLoop 里应答，清空了 PLC 的表，而 HotLoop 显示为正常。第二个报警按相反的顺序运行。
