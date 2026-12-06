---
title: "CODESYS PLC 报警"
description: "在 HotLoop 的报警列表里查看 CODESYS PLC 自身的报警。在 HotLoop 里确认一条，PLC 的报警管理器就会收到。"
---

CODESYS 项目可以带有报警配置：报警组和报警类，以及监视某个变量的报警。PLC 的报警管理器保存着活动的报警。它保存着等待确认的报警。它保存着在条件仍然成立时已被确认的报警。HotLoop 在它的报警列表里显示这些。在 HotLoop 里做的确认会回到 PLC 的报警管理器。不需要打开任何开关。CODESYS 设备从连接的那一刻起就读取其 PLC 的报警。没有报警可给的 PLC 则不受影响。

## PLC 需要什么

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

把全局变量列表加入符号配置，和 HotLoop 读取的任何变量一样。这个功能块是报警管理器的客户端。它读取报警管理器自己的接口，所以不涉及生成代码。也不需要 OPC UA 报警连接器库。它把报警管理器中的活动报警复制到一张由普通变量组成的表里（`aAlarms`，64 行）。运行时的 OPC UA 服务器像导出其他变量一样导出这张表。

HotLoop 通过功能块包含的内容找到它：同一个对象里有变量 `aAlarms` 和变量 `udiAckRequest`。它在应用的全局变量列表和程序之下查找。项目大到不该运行搜索时，可以用设备选项指定它的名称：

```json
{ "alarmSymbol": "GVL_HLAL.Alarms" }
```

## HotLoop 怎样处理它们

报警同步每秒一次向每台 CODESYS 设备索取它的表。只有 PLC 说表变了（`udiChanges`）时，驱动才读取表。所以安静的 PLC 只占用两个变量。对每条报警，HotLoop 在第一次看到时创建它自己的报警。它的条件为 `plc`，和其他报警列在一起，和任何报警一样可以搁置和通知。名称取自报警管理器的消息。项目没有提供时，取自报警组和报警编号。

| PLC 的报警管理器说 | HotLoop 显示 |
|---|---|
| 活动（2） | 活动，未确认 |
| 活动且已确认（4） | 活动，已确认 |
| 等待确认（3），或不活动且未确认（5） | 已恢复正常，等待被确认，无论活动期间是否已被确认 |
| 不在表中 | 正常 |

在 HotLoop 里做的确认会写入功能块的命令变量。这包括报警列表、通知按钮和 MCP 工具。功能块通过报警管理器执行：对该报警调用 `SetAcknowledge`，按其内部编号找到。在 PLC 里做的确认或批准（WebVisu 报警表）则反方向到来。它成为上面的状态，HotLoop 把它记录为由 `plc` 确认。

确认是操作员的事，所以不经过 Safe writes。它需要确认报警的权限。它还需要功能块的命令变量在符号配置中以读写方式导出。否则运行时会拒绝写入，HotLoop 会记录原因。

报警类决定存在哪些状态。不确认任何内容的类在条件消失的那一刻就让报警回到正常。手工创建的类默认就是这样。PLC 里没有什么可确认的。带确认方法的类（测试中为 `ACK_REP_ACK`）则给出上面的状态。

## 时间

报警管理器使用 CODESYS TIMESTAMP 打时间戳。它的帮助说这与系统时间是同一类数字，并且没有给出单位。4.22 运行时打的是自 1601 年起每 100 纳秒一步的戳，和 Windows 文件时间一样。HotLoop 根据数字的大小判断单位。所以自 1970 年起的秒、毫秒、微秒和纳秒也能读取。

## 已运行的对象

一台真实的 CODESYS Control for Linux SL 4.22.0.0 运行时，带有由两条数字报警组成的报警配置。它有一个使用 `ACK_REP_ACK` 方法的报警类。HotLoop Alarms 库按客户的方式安装。第一条报警走完了全过程。变量跳变时 HotLoop 将其触发。在 HotLoop 里的确认在 PLC 的表中读回为活动且已确认。复位后 HotLoop 显示它在等待批准。在 HotLoop 里批准后 PLC 的表清空，HotLoop 显示正常。第二条报警按相反的顺序走了一遍。
