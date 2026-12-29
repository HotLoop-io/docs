---
title: "每次 Modbus 写入都留下记录"
description: "流程的每次 Modbus 写入都要过写入门：总开关、可写标志、范围检查，以及值发送前的一行审计记录。"
---

流程做的每一次 Modbus 写入都经过 HotLoop Gateway 使用的写入门。没有记录，任何值都到不了你的设备。写入门先检查总开关，再检查目标的可写标志和范围。它在值发送前写下一行审计记录，发送后完成，并把拒绝记为拒绝。一次写入请求就是一行审计记录，不管它带多少个寄存器。这一行写明设备和单元、目标（例如 `holding:100:float32`）以及值或列表。它也写明发出请求的流程和节点。

目标在流程第一次向它写入时启用，所以之前写过的每个流程都照常写入。状态数据库里有两张表，`write_tag` 和 `write_audit`。在 `write_tag` 里把 `writable` 设为 0，就能关闭某个目标。设置 `has_range`、`min_value` 和 `max_value`，就能拒绝超出范围的数字。总开关是 `writes.enabled`，默认开启。写入节点上的 Write through HotLoop 仍然把值送过 HotLoop 自己的门。
