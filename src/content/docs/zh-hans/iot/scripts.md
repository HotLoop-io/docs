---
title: "脚本 Script"
description: "把一个周期只写一次，起个名字，再从规则、屏幕或 MCP 运行。试运行会先经过真正的写入闸门，然后才会有任何东西动起来。"
---

每个工厂都有几项每次都要以完全相同方式执行的流程。CIP 清洗、产线吹扫和换产到产品 B，就是其中三项。哪天第四个自动化里有了一份副本，而修复只落在三处，那天就会出事。所以您把流程写一次，给它起个名字，所有需要它的东西都用这个名字来调用：

* operator，在 Scripts 界面上。
* 规则，用 `call_script` 步骤。
* 智能体，用 `run_script`。
* 其他任何东西，通过 `POST /api/services/script/turn_on`。

脚本使用自动化语言，运行在与规则的动作相同的序列运行器上。它的每一次写入都经过 Safe writes。它没有旁门，也从来没有过。

## 脚本是带有类型化输入的命名序列

```json
{
  "id": "cip_cycle",
  "name": "CIP cycle",
  "description": "Caustic wash, rinse, done. Tank must be empty.",
  "fields": [
    {"name": "minutes", "label": "Wash time", "type": "number", "min": 5, "max": 60, "step": 5, "unit": "min", "required": true},
    {"name": "circuit", "type": "select", "options": ["tank_1", "tank_2"], "default": "tank_1"}
  ],
  "sequence": [
    {"type": "condition", "params": {"expression": "float(states['sensor.cip_tank_level']) < 5"}},
    {"type": "call_service", "params": {"entityId": "switch.cip_pump", "service": "switch.turn_on"}},
    {"type": "delay", "params": {"seconds": 5}},
    {"type": "wait", "params": {"expression": "float(states['sensor.cip_return_temp']) > 70", "timeoutSec": 900}},
    {"type": "log_event", "params": {"message": "CIP on {{ vars.circuit }} for {{ vars.minutes }} minutes"}},
    {"type": "call_service", "params": {"entityId": "switch.cip_pump", "service": "switch.turn_off"}}
  ],
  "mode": "skip",
  "maxRuntimeSec": 1800
}
```

* **`id`** 是小写字母、数字和下划线，以字母开头。它也是它的实体的对象 id，所以这个脚本是 `script.cip_cycle`，永不改变。
* **`fields`** 是一次运行所接受的内容。它们是 HotLoop 各处通用的带类型输入：
  * 带 `min`、`max`、`step` 和 `unit` 的 `number`。
  * 带 `max_length` 和 `pattern` 的 `text`。
  * `boolean`。
  * 带 `options` 的 `select`。
  * 带它所接受的 `domain` 的 `entity`。
  * `duration`（秒数，或 `90s`、`1h30m`）。
  * `alarm` 和 `tag`。

  每个字段可以设为 `required`，或者带有 `default`。字段自己会拒绝的默认值，在保存时就被拒绝。步骤以 `vars.<name>` 读取字段。
* **`sequence`** 是完整的自动化语言，每种步骤见[自动化](/zh-hans/iot/automations/)。步骤类型有：
  * `call_service`、`write_tag`、`condition`、`wait` 和 `stop`。
  * `call_script`、`set_variable`、`delay`、`log_event` 等等。
* **`mode`** 和 **`maxRuntimeSec`** 见下文。

脚本和规则一样，在保存时编译。以下情况在保存时都会被拒绝：

* 无法解码的步骤。
* 无法编译的表达式。
* 比一次运行所能承受的更长的等待。
* 没有意义的字段。

您是在编辑器里发现这些，而不是在凌晨 3 点，泵洗到一半的时候。

## 字段只检查、不修正，所以值就是有人输入的那个值

在第一个步骤运行之前，HotLoop 会对照字段检查这次运行所得到的内容。每个值都必须是它的字段所接受的，每个必填的都必须在。脚本里没有的字段是错误，不会被悄悄忽略。

**值绝不会被挪动来迁就。**以下情况被拒绝，而不是被纠正：

* 在最大值为 60 的字段上填 70 分钟，会被拒绝，而不是被截成 60。
* 给数值填 `"12"`，会被拒绝，而不是被解析。
* 在步长为 5 的字段上填 12.5，会被拒绝，而不是被四舍五入。

最终去给设备下命令的值，恰好就是有人输入的那个，否则什么都不运行。被拒绝的运行不会留下运行记录，因为什么都没有开始。

## 可以从界面、磁贴、API、规则或智能体运行脚本

| 来源 | 方式 | 需要 |
|---|---|---|
| 脚本屏幕 | 点击其卡片上的**运行**，填写表单 | `scripts.run` |
| 它的实体 | 点击其磁贴上的**运行**，或以字段为数据调用 `POST /api/services/script/turn_on` | `scripts.run` |
| API | `POST /api/scripts/{id}/run`，带 `{"fields": {...}, "reason": "..."}` | `scripts.run` |
| 规则 | 一个 `call_script` 步骤 | 规则自身的权限 |
| 代理 | 通过 MCP 的 `run_script` | 已开启 MCP 写入 |

operator 运行脚本，admin 编写脚本。运行 CIP 清洗，是按钮的用途。决定 CIP 清洗要打开哪些阀门，是工程师的判断，以后也仍然如此。

一次运行在启动后立即应答，并附上它的 id。要求它 `wait`，它会在结束时应答。应答里带有结果，以及每个步骤的追踪。**Stop** 会在所有进程里，把这个脚本的每一次运行就地取消，包括正在等待或延时的。用 `POST /api/scripts/{id}/stop` 或 `script.turn_off`。步骤已经写入的内容仍然保持写入。撤销同样是一次写入，而且是在没有人要求的情况下，对已经动过的设备做的。那是 operator 的决定，不是我们的。

## 每一次写入都经过闸门

脚本以 **`script:<id>`** 的身份运行。它的每一次写入、每一次服务调用和每一行日志，都把它当作操作者。每一次写入，无论被拒绝与否，都针对它记在 `GET /api/writes` 的审计里。**来源**是启动这次运行的一方：从界面启动是 `ui`，从规则启动是 `automation`，从智能体启动是 `mcp`。

这很重要，因为写入门按来源作决定，所以智能体启动的脚本，是以 `mcp` 来写入的。`HOTLOOP_ALLOW_WRITES` 关闭时，它的每一次写入都会被拒绝，智能体自己的 `write_tag` 同样会被拒绝。在这种情况下，`run_script` 和智能体的 `script.turn_on` 一开始就拒绝，不会去运行一个每一次写入都会被弹回的脚本。

一次运行记录着是谁要求的（`actor`）、怎么要求的（`source`），以及是什么调用了它（`parent`：`automation_run:812`、`script_run:77`）。您可以顺着一次写入，找回规则、脚本，以及背后的人或智能体。

## 运行之前，先对照正在运行的工厂检查脚本

使用 `POST /api/scripts/{id}/run?dry_run=true`、运行抽屉里的 **Check first**，或者带 `dryRun` 的 `run_script`。字段以同样的方式检查。然后，每个步骤都对照工厂此刻的状态走一遍：

* 每一个 `write_tag` 和 `call_service` 都交给 Safe writes 自己的检查，那和真实写入运行的是同一份代码。所以演练不可能对真实写入会拒绝的事情说“可以”。什么都不会写入，也不会被审计。
* `condition` 在此刻求值，为假时，演练会在真实运行会结束的地方结束。
* `set_variable` 会被绑定，所以它之后的步骤看到的就是它们会看到的内容。
* `call_script` 会走一遍它所调用的脚本，那些步骤在调用之下编号（`3.1`、`3.2`）。
* `wait`、`delay`，以及任何不向设备写入的步骤，都是 `not_checked`，比如一条消息、一次 HTTP 调用和一个被触发的报警。演练不会等十五分钟，来告诉您那时水箱会读到什么。

第一个会被拒绝的写入，会结束这次演练，因为它会结束真实运行。应答会用写入门的话说明：`step 2 (call_service): cip/pump: this tag is not marked writable`。

一次干净的演练是建议，不是承诺。设备可能掉线，有人可能停用一个变量。一次等待，会给工厂在您检查和步骤之间改变主意所需要的全部时间。

## 运行模式决定第二次运行怎么办

模式说明，当同一个脚本的另一次运行正在进行时，被请求的运行怎么处理。它使用与规则相同的词，只有一处不同。

| 模式 | 第二次运行 |
|---|---|
| `skip` | 被拒绝，返回 `409`，并在历史中留下一条说明原因的 `skipped` 运行。**默认值**，也是任何控制设备的内容的正确做法 |
| `queue` | 排队等待，在前一次结束后开始。只排一层：第三次会被拒绝 |
| `restart` | 在当前位置取消正在进行的那次，待其停止后再开始。两次运行绝不重叠 |
| `parallel` | 并行运行 |

规则的队列会悄悄丢掉较旧的等待运行，脚本的队列则会明确拒绝较新的那个。规则由不在乎结果的触发器触发。而脚本是某个人或某个东西请求的，可能正在等答复。“您的运行悄悄地没有发生”不算答复。

一个等待忙碌脚本的 `call_script` 步骤会失败（`script busy`）。不等待的步骤会在追踪里记一笔，然后继续往下走，它本来要做的，只是启动脚本。

`maxRuntimeSec` 限制一次运行，为零时是五分钟。用完它的运行是 `timed_out`。无论是在步骤之间，还是在等待中途，都是如此。

## 脚本调用脚本，不会形成循环

`call_script` 步骤从规则或另一个脚本里运行脚本。带 `wait` 时，这个步骤把脚本的结果当作自己的结果。脚本是调用它的那次运行的一部分：取消调用方，或让它超时，它所等待的脚本也会停止。不带 `wait` 时，脚本被启动，然后由它自己跑完。

两条限制避免脚本循环：

* **会调用自己的脚本，在保存时就被拒绝，**无论是直接调用，还是经由任何一串其他脚本。拒绝的提示是 `script b would call itself: b calls a calls b`。形成环路的编辑也一样。
* **运行时最多五层。**一条链里的第六个脚本，会让想要调用它的那一步失败，整条链也随之失败。如果两个进程在同一时刻各保存了环路的一半，环路可能会通过保存这一关，运行时会把它抓住。已经在自己的链中运行的脚本会被拒绝，而不是再运行第二次。

## 每个脚本都是一个您可以查看、运行并用作触发的实体

每个脚本都是一个实体 `script.<id>`，平台为 `script`。只要有一次运行在进行，无论在哪个进程里，它的状态就是 `on`，没有则是 `off`。它的属性里带有它的 `mode`、它的 `fields`，以及正在进行的运行数（`current`），还会说明它上次何时启动、怎样结束。

这个实体在 Entities 界面上带有 **Run** 按钮，也出现在 MCP 的 `list_entities` 和 `/api/states` 里。规则可以对它设置状态触发器：“CIP 清洗一关闭，就记录这个批次”。删除脚本，会让它的实体成为孤儿，就像删除报警定义一样。当没有东西再引用它时，admin 再删除这个孤儿。

## 运行历史显示谁运行了什么，以及怎样结束

每次运行都是 `script_runs` 里的一行。这一行记录着是谁、怎样运行的，以及检查之后它所得到的字段。它包含每个步骤的追踪，是解析后的输入，而不是模板。它还记录这次运行怎样结束、为什么结束。

您可以通过 `GET /api/scripts/{id}/runs` 和运行抽屉来读取。[日志簿](/zh-hans/iot/logbook/)把脚本的运行显示为 `script` 类。可以通过脚本的实体，或者运行写入过的任何东西找到它们。历史为每个脚本保留最新的 500 次运行，与自动化运行的上限相同。

一次运行的行在第一个步骤之前打开，在最后一个步骤之后完成。进程停止时，会把所有进行中的运行就地取消，并记录 `cancelled: interrupted by restart`。崩溃可能把一次运行截断，而没有人来完成它的行。Gateway 会在下次启动时以同样的方式标记这次运行。

**没有任何东西会恢复一次运行。**在一个小时之后，没有人要求，就从 CIP 清洗的第四步继续，比说一声它停了更糟。工厂早已往前走了。

## 不止一个进程在运行脚本，而且每一个都保持一致

Gateway 和它旁边的 `--mcp-stdio` 进程（或者滚动发布中的两个 Pod）都会运行脚本。一次运行的状态保存在数据库里，每个进程都监听 `hotloop_script` 上的变化。所以：

* 在一个进程里启动的脚本，在每个进程的实体里都显示 `on`。
* 在一个 Pod 上保存的脚本，就是另一个 Pod 上的脚本。如果它的步骤变了，那里的运行会被取消。
* **Stop** 会在每个进程里，停止它的每一次运行。

运行模式是按进程保存的。两个进程可以在同一时刻，各自启动一次 `skip` 脚本的运行。当智能体的辅助进程和 operator 的界面在同一秒运行同一个流程时，由您的团队决定会发生什么，不是我们的某把锁来裁定。

## 脚本及其运行记录随每一份备份一起恢复

`scripts` 和 `script_runs` 在每一份备份里，恢复时连同历史一起回来。备份时正处在中途的一次运行，会以 `running` 的状态回来。和其他运行一样，它在第一次启动时被标记为 `interrupted by restart`。见[备份与恢复](/zh-hans/iot/backup/)。

## 每条脚本路由的权限，按角色列出

每个路由、它的权限和它的答复都在 [HTTP API](/zh-hans/iot/api/#脚本) 中。

| 权限 | 查看者 | 操作员 | 管理员 |
|---|---|---|---|
| `scripts.read`：列出脚本及其运行 | 是 | 是 | 是 |
| `scripts.run`：运行、试运行、停止、`script.turn_on`/`turn_off` | 否 | 是 | 是 |
| `scripts.write`：创建、编辑、删除 | 否 | 否 | 是 |
