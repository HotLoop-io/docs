---
title: "辅助项与现场数值"
description: "属于工厂人员自己的数值，比如批次目标或当前班次：开关、数字、选项、文本、计数器、定时器和计划。"
---

工厂运转所依据的东西，有一部分从来不存在于寄存器里：

* “2 号线正在换产。”
* “今天的批次目标是 1,250 kg。”
* “B 班在岗。”
* “自上次复位以来报废了十二个零件。”
* “吹扫还剩九分钟。”

这些值由工厂里的人掌握，而规则和界面同样需要它们。辅助项就是由工厂的人掌握的值，HotLoop 有七种辅助项。

辅助项是和其他实体一样的实体，有 `entity_id`、状态、属性和服务。它位于设备树上，出现在：

* `/api/states`。
* Entities 界面。
* 通过 MCP 的 `list_entities`。
* 自动化的状态触发器。

不同之处在于它的值存放在哪里。HotLoop 把它保存在数据库里，**辅助项的任何服务都绝不会写入变量。**

## 七种辅助项涵盖开关、数值、选择、文本、计数、计时器和时间表

| 域 | 状态 | 选项 | 服务 |
|---|---|---|---|
| `input_boolean` | `on` / `off` | `initial` (true/false)、`restore` | `turn_on`、`turn_off`、`toggle` |
| `input_number` | 数字，`"1250"` | `min`、`max` (两者必填)、`step` (默认 1)、`mode` (`slider` 或 `box`)、`initial`、`restore`，以及 `unit_of_measurement` | `set_value {value}`、`increment`、`decrement` |
| `input_select` | 所选项 | `choices` (必填，最多 100 个)、`initial`、`restore` | `select_option {option}`、`select_next {cycle}`、`select_previous {cycle}` |
| `input_text` | 文本 | `max_length` (默认值和上限均为 255)、`pattern`、`initial`、`restore` | `set_value {value}` |
| `input_counter` | 一个整数 | `initial` (默认 0)、`step` (默认 1)、`min`、`max`、`restore` | `increment`、`decrement`、`reset`、`set_value {value}` |
| `timer` | `idle` / `active` / `paused` | `duration_sec` (必填，1 秒到 7 天)、`restore` | `start {duration}`、`pause`、`cancel`、`finish` |
| `schedule` | `on` / `off` | `schedule` (必填) | 无：它跟随时钟 |

计数器是 `input_counter`，不是 `counter`。`counter` 已经是 PLC 复合实体，它的复位会写入变量，它保持原样不变。

HotLoop 在保存辅助项时检查每一个选项，并把 `initial` 与所有其他选项对照检查。一个从 0 到 100 的 `input_number` 如果从 150 开始，会被拒绝，而不是从 100 开始。某个域不接受的选项是错误，而不是被悄悄忽略的设置。辅助项的选项（`initial`、`restore`、`choices`、`duration_sec`、`mode`、`schedule`）出于同样的原因，在所有其他域上都会被拒绝。

## admin 一步就能创建辅助项

创建辅助项的是 admin（`entities.write`）。请使用 Entities 界面上的 **New helper**，或者 API：

```
POST /api/helpers
{"name": "Batch target", "domain": "input_number", "unit_of_measurement": "kg",
 "options": {"min": 0, "max": 5000, "step": 50, "initial": 1000}}
```

`entity_id` 由名称生成（`input_number.batch_target`），除非您自己指定。另有两条路由：

* `PUT /api/helpers/{entity_id}` 修改它的名称、图标、单位或选项。
* `DELETE /api/helpers/{entity_id}` 删除它和它的值。

完整的 API 见 [HTTP API](/zh-hans/iot/api/#辅助项)。

如果一次选项的修改会让辅助项的当前值落在选项之外，就会被拒绝。这包括把范围收窄到值之外，以及删除已被选中的选项。请先设定值，或者选择包含它的选项。值绝不会被挪动来迁就选项。

## operator 可以设定辅助项，而辅助项不会写入变量

任何拥有 `helpers.write` 的人都可以设定辅助项。operator 拥有它，因为切换班次选择器和统计废品属于操作而不是配置。viewer 没有它。它不是 `values.write`，因为辅助项不写入变量。

设定辅助项是一次实体服务调用，与其他所有实体接受的调用相同：

```
POST /api/services/input_counter/increment   {"entity_id": "input_counter.scrap", "reason": "short shot"}
POST /api/services/timer/start               {"entity_id": "timer.purge", "duration": "0:15:00"}
```

响应会说明辅助项现在是什么：`{"call_id": "...", "state": "13", "writes": []}`。`?dry_run=true` 同样可用，它用与真实调用相同的措辞作答，而不改变任何东西。

辅助项在 Entities 界面上有自己的磁贴。每一次变更都像其他所有命令一样，先带着原因确认。磁贴上带有给拥有 `helpers.write` 的人使用的控件。

MCP 方面没有新工具：

* `list_entities` 查找辅助项。
* `get_states` 读取它们。
* `call_service` 设定它们。

只有在 `HOTLOOP_ALLOW_WRITES` 打开时，智能体才能修改辅助项，这与写入变量所需要的是同一个开关。辅助项不会移动任何设备，但规则会对它作出反应。智能体拨动换产开关，就等于智能体启动了换产规则要做的一切。

## 辅助项不接受的值会被拒绝，绝不会被截断

被拒绝的值不会改变任何东西。以下情况会被拒绝：

* 超出 `min`..`max` 的数值，或不在 `step`（从 `min` 起算）上的数值。
* 会超过 `max` 的 `increment`，或会低于 `min` 的 `decrement`。它们被拒绝，而不是停在限值上，因为“停在限值上”是一个没有人要求的值。
* 不是选项之一的选项，以及在 `cycle: false` 时越过最后一个选项的 `select_next`。
* 长于 `max_length` 的文本，或不符合 `pattern` 的文本。整段文本都必须匹配。
* 不是整数的计数，或超出计数器 `min` 或 `max` 的计数。
* 在未运行时被暂停的计时器，或在空闲时被取消或完成的计时器。
* 启动时长不足一秒或超过七天的计时器。
* 已停用的辅助项、没有 `helpers.write` 的调用方，以及关闭了 MCP 写入的智能体。

每一次拒绝都会在系统日志（`GET /api/events`）里，以针对该辅助项的警告记录下来。它说明是谁提出的、为什么被拒绝，与被拒绝的报警确认完全一样。请求本身的错误是调用方的错误，返回 400，什么也不记录，比如服务不接受的字段，或在该放数值的地方放了 `"50"`。

## 每一次变更都留有记录：谁、做了什么、为什么

每一次变更，都是系统日志里针对该辅助项的一行。这一行说明是谁做的变更、从什么变成什么，以及调用 ID。如果给了原因，它还会说明变更来自哪里和原因。

```
otto   input_counter.increment: 12 -> 13; reason: short shot
system timer finished: active -> idle, due at 2026-09-27T21:10:00Z
```

这一行与值在同一个事务里写入。绝不会有没有记录的变更，也不会有没有变更的记录。

状态的变化同时也是[日志簿](/zh-hans/iot/logbook/)里的一行，在同一个事务里写入，带着同样的操作者、来源和调用 ID。它由做出变更的进程写入，无论是哪个进程。所以智能体通过 `--mcp-stdio` 做的变更同样被记录，而且只记录一次。辅助项的记录行绝不会被限速，因为每一行都是某个人做了某个决定。没有任何改变的调用出现在系统日志里，但不出现在日志簿里，比如把一个数值设成它已经有的值。

## 辅助项在重启后保持它的值

Gateway 回来时，班次仍然是 B，计数仍然是 13。对于每次都应该重新开始的辅助项，比如“自上次重启以来”的计数器，请设置 `restore: false`。Gateway 在启动时会把它放回初始值，并在日志里说明。

只有 Gateway 自己会这样做。智能体在一个运行中的 Gateway 旁边启动的 `--mcp-stdio` 进程，持有同样的辅助项，并听到每一次变更，它绝不会重置任何东西，因为智能体每连接一次就重置工厂的值，是荒唐的。

## 计时器按挂钟时间运行，所以重启不会拉长它

启动为十分钟的计时器，无论期间发生什么，都会在十分钟后结束。一次用了两分钟的重启，会让它还剩八分钟。暂停的计时器，在任意次数的重启中都保持暂停，并保留它剩余的时间，`start` 会让它继续。

一个在**没有 HotLoop 运行期间**到时的计时器，会在 HotLoop 下次启动时被放回 `idle`。`finished_late_at` 被设为它本该到时的时刻，日志里会有一条警告。**不会为它触发任何东西。**一条等待这个计时器变为空闲的规则不会运行。启动后引擎第一次看到它时，这是一个基线，而不是一次变化。它计时的东西，无论是吹扫还是固化，要么很久以前就发生了，要么根本没有发生。现在才去做，既晚了又没人要求，比说一声错过了更糟。请查看 `finished_late_at`，自己做决定。

计时器不是联锁。它运行在进程的时钟上，经过数据库和网络，精确到秒，通常精确到毫秒。任何必须准时停止的东西，都应放在 PLC 里。

## 时间表在它的时段内开启，在时段外关闭

```json
{"schedule": {
  "mon": [{"from": "06:00", "to": "14:00", "data": {"crew": "A"}},
          {"from": "14:00", "to": "22:00", "data": {"crew": "B"}}],
  "fri": [{"from": "22:00", "to": "06:00", "data": {"crew": "C"}}]
}}
```

* 日期是 `mon` 到 `sun`。时间是 `HH:MM` 或 `HH:MM:SS`，`24:00` 是一天的结束。
* `to` 早于 `from` 的时段会跨过午夜。周五 22:00 到 06:00，会一直开到周六 06:00。
* 相接的时段就是一段连续的开启。重叠的时段会被拒绝，因为适用哪一个的数据，只能是猜测。
* 时段开启期间，它的 `data` 在实体的属性里（`crew: "B"`）。`next_event` 始终说明时间表下一次变化的时间。
* 时间表按站点时区（`HOTLOOP_SITE_TIMEZONE`）的挂钟时间读取。在 06:00 开始的班次，在时钟变化的那一天也在 06:00 开始。时钟拨快的那天夜里，不存在的那一小时不开启；时钟拨慢的那天夜里，出现两次的那一小时两次都开启。

## 所有持有辅助项的进程保持一致

HotLoop 用 Postgres 的 `NOTIFY` 宣告每一次变更，所有持有辅助项的进程都在监听。在一个进程里设定的辅助项，在一个往返之内就会在其他每个进程里显示新值。在一个进程里创建或删除的辅助项，会在其他进程里出现或消失。通过 `PUT /api/helpers/{entity_id}` 做的变更，以同样的方式被接收。通过 `PUT /api/entities/{entity_id}` 做的变更，与任何实体的变更一样，在其他进程下一次注册表同步时到达。

每一次写入都以行的修订号为条件。两个进程同时对同一个计数器计数，绝不会丢失任何一次计数。两者都持有的计时器，恰好只有其中一个会让它结束。

## 辅助项会随每一份备份一起恢复

辅助项在每一份备份里。它们的配置和实体在一起，它们的值在 `helper_state` 里，修订号也包括在内。恢复出来的工厂，班次、目标和计数都和原来一样。正在运行的计时器仍按挂钟时间运行。如果它在此期间到时，就会像上文所说，以空闲状态并标记为迟到恢复。

## 规则会对辅助项作出反应，也可以设定辅助项

```json
{"triggers": [{"type": "state", "entityId": "input_boolean.changeover", "to": "on"}],
 "actions": [{"type": "call_service", "params": {"entityId": "number.line_2_speed_sp",
   "service": "number.set_value", "data": {"value": 0}}}]}
```

规则对变量的写入，与其他写入一样经过 Safe writes，以该规则作为操作者。`states['input_select.shift'] == 'B'` 可以用在条件里。规则也可以用 `call_service` 设定辅助项，方式与设定开关相同。
