---
title: "设定值配方"
description: "一次应用某个产品等级的全部设定值：整体检查、整体拒绝、按顺序写入，并从设备读回确认。"
---

每个工厂都有一张塑封的纸，放在某个地方，上面写着 A 级的数值：各区温度、线速度和模口间隙。操作员一个一个输入。每个工厂也都有一个故事，讲的是某一晚其中一个数值输错了。换产到 500 ml 瓶和夜间降温也是如此。

配方把这些数值保存在 HotLoop 里，并一起发送出去。它们先被整体检查，再按顺序发送。发送之后，每一个都会从设备读回，每一个都有记录。每个配方同时也是一个实体 `scene.<id>`。它是为可能伤到人的设备而建的，这就是本页大部分内容都在讲出问题时会发生什么的原因。

## 配方是一组有顺序的值，每个值都有检查

```json
{
  "id": "grade_a",
  "name": "Grade A",
  "description": "The 2pm run. Die at 210, line at whatever the order says.",
  "equipment_id": 7,
  "apply_permission": "recipes.apply",
  "params": [
    {"name": "speed", "label": "Line speed", "type": "number", "min": 0, "max": 400, "step": 10, "unit": "rpm", "required": true}
  ],
  "precondition": "states['input_boolean.line_ready'] == 'on'",
  "targets": [
    {"entity_id": "loop.line_02_die_tic", "service": "set_mode", "data": {"mode": "auto"}},
    {"entity_id": "loop.line_02_die_tic", "service": "set_setpoint", "data": {"value": 210}},
    {"entity_id": "number.line_02_speed", "service": "set_value", "data_expressions": {"value": "vars.speed"}},
    {"entity_id": "switch.line_02_heater", "service": "turn_on"},
    {"entity_id": "input_select.product", "service": "select_option", "data": {"option": "Grade A"}}
  ],
  "verify_sec": 10
}
```

* **`id`** 是小写字母、数字和下划线，以字母开头。它是它的实体的对象 id `scene.grade_a`，永不改变。
* **`equipment_id`** 是配方所属的设备树节点，用来查找它。Recipes 界面按它分组。整个工厂的配方可以省略它。
* **`params`** 是一次应用所接受的内容。它们和脚本里的带类型字段相同。类型有带 `min`、`max`、`step` 和 `unit` 的 `number`，以及 `text`、`boolean`、`select`、`entity`、`duration`、`alarm` 和 `tag`。目标在 `data_expressions` 条目里以 `vars.<name>` 读取其中一个。
* **`precondition`** 是自动化语言的表达式，配方要启动，它必须为真。省略则没有。
* **`targets`** 是这些值，**按发出的顺序排列**。每一项是一个实体、设置它的服务，以及该服务的数据。数据是一个值（`data`），或者由参数计算而来（`data_expressions`）。最多可以有 200 个。
* **`verify_sec`** 是每个写入的值出现在设备读数里的等待时间。范围是 1 到 600，默认是 10。

### 目标设定的是值，而不是动作

配方**设定值**。它接受那些让设备保持某个值的服务：

| 域 | 服务 |
|---|---|
| `switch`、`input_boolean` | `turn_on`、`turn_off` |
| `number`、`input_number`、`input_counter` | `set_value` |
| `text`、`input_text` | `set_value` |
| `select`、`input_select` | `select_option` |
| `valve` | `set_position` |
| `motor` | `set_speed` |
| `loop` | `set_setpoint`、`set_mode` |

按下按钮、启动电机、计数器复位和阀门停止，在保存时会被拒绝。它们是动作，不是值，属于[脚本](/zh-hans/iot/scripts/)。“应用 A 级”每次被应用时，都会按一下复位按钮，没有人想让配方做这种事，而它在运行中发生的那天，就是您发现它的那天。切换也会被拒绝，因为翻转开关的配方，隔一次就会做相反的事。

保存时 HotLoop 还会检查三件事：

* 目标的实体必须存在。
* 它的表达式必须能编译。
* 同一个实体不能被同一个服务设定两次。一个设定有两个值，会让赢家取决于没有人读的顺序。

回路的模式和它的设定值是两个设定，两者都可以设定。请先设模式，因为对于停在手动的回路来说，为自动准备的设定值没有意义。

## 从界面、磁贴、规则、脚本或智能体应用配方

您可以从下面任何一处应用，它们每一个所做的，都与下文完全一致：

* Recipes 界面。
* Entities 界面上配方的磁贴。
* 规则或脚本的 `apply_recipe` 步骤。
* MCP 的 `apply_recipe`。
* `POST /api/services/scene/turn_on`。

### 1. 整体检查，整体拒绝

在任何一个值被送往任何地方之前，HotLoop 会检查以下全部内容：

* 参数对照它们的字段检查。**值绝不会被挪动来迁就。**送往工厂的数值，恰好就是有人输入的那个，否则什么都不会送出：
  * 在最大值为 400 的字段上填 450，会被拒绝，而不是被限制为 400。
  * 给数值填 `"250"`，会被拒绝，而不是被解析。
  * 在步长为 10 的字段上填 255，会被拒绝，而不是被四舍五入。
* 配方自己的权限（如果它指定了，见下文），以及对智能体而言的 MCP 写入开关。
* 前置条件，按工厂此刻的状态求值。
* 每一个数据表达式。任何一个失败，配方就被拒绝，因为目标绝不会在缺少它本该有的值的情况下被发出。
* 这个进程里，没有别的东西正在向它的实体之一写入（见下文的重叠）。
* **每个目标，都对照它的写入将要遇到的同样的 Safe writes 检查，不写入也不审计。**这些检查是：
  * 写入已打开。
  * 变量可写。
  * 值在变量的范围内。
      * 实体已启用，并接受这个值。这包括它的步长、它的选项，以及对它的输出而言处于手动的回路。
  * 设备已连接。

**只要有任何一项失败，整个配方就被拒绝，什么都不会写入。**您不会先收到前十个目标，然后才被拒绝。您会得到每一条原因，而不只是第一条，所以操作员一次就能修好一个有四十个目标的配方。每个目标会说明是哪一种：`would_write`、带着写入门原话的 `refused`，或者 `not_sent`。

### 2. 在同一个调用 ID 之下按顺序写入，绝不回滚

然后目标按顺序发出，每一个都经过 Safe writes，没有旁门。每一次写入都带着这次应用的**调用 ID**。您可以通过 `GET /api/writes?call=<id>`，在审计记录里，和其他每一次写入一起，找到整次应用。

检查可以通过，而写入在片刻之后仍然失败。PLC 可能用异常来回应一次写入。网线可能被踢掉，或者有人在检查和写入之间停用了一个变量。**第一个没有成功的目标，会让这次应用停下。**它后面的不会发出，并显示 `skipped`。

**已经写入的内容不会被撤销。**这是有意的，也遵循 HotLoop 每次写入所遵循的规则，因为撤销本身就是一次写入：

* 它是在没有人要求的情况下做出的。
* 它落在已经动过的设备上。
* 它落在刚刚证明工厂没有按预期运行的那一刻。

这就是半应用的配方变成一条彻底混乱的产线的过程。怎么处理，是操作员的工作，而操作员得到的，正是做这件事所需要的信息：

```text
PARTIAL v3: 2 of 5 written before one failed, nothing undone
  1. set_mode loop.line_02_die_tic: written, verified
  2. set_setpoint loop.line_02_die_tic: written, verified
  3. set_value number.line_02_speed: failed: the device answered the write with an exception
  4. turn_on switch.line_02_heater: skipped
  5. select_option input_select.product: skipped
```

每个目标以四种状态之一结束：

* `written`。
* `failed`：发出去了，但设备拒绝了，或者什么也没说，所以不知道有没有生效。
* `not_sent`：最后一刻被写入门挡了回来。
* `skipped`。

当每个目标都已写入时，这次应用是 `applied`。当只有一部分写入时是 `partial`，当第一个没有写入时是 `failed`。

然后 Recipes 界面会提供 **Apply the remaining targets**。这是对尚未写入的目标的一次新应用，版本和参数相同。它会再次先做整体检查，并在它自己的调用 ID 下审计。它的父项是 `application:<id>`，所以这两次可以一起找到。它绝不会自动发生。有人看过发生了什么，修好了让它停下的原因，然后按下按钮。

### 3. 读回，因为写入不等于生效

PLC 可能接受一次写入，而它自己的逻辑在下一次扫描时把它覆盖。一个带缩放的寄存器可能接受 12.34 却保持 12.3。所以在最后一次写入之后，HotLoop 会把每个写入的值读回：

* 对设备上的目标，它只接受**写入之后取得的**读数。缓存里记着设备以前说过的话，不能确认任何东西。
* 它从实体的状态读取。对阀门、电机和回路，它读取服务所设定的属性，也就是下面之一：
  * `current_position`、`speed`、`setpoint` 或 `mode`。
* 数值在它自身的百万分之一以内算作吻合。浮点寄存器会把 0.1 返回为 0.10000000149，这是同一个设定值。其他一切必须完全吻合。

每个已写入的目标，一旦读回，就是 **`verified`**。如果在 `verify_sec` 内没有读回，就是 **`unconfirmed`**，这一行会说明读到的是什么。

```text
  3. set_value number.line_02_speed: written, unconfirmed (not confirmed within 10s: read back 240, not 250)
```

在 Recipes 界面上，unconfirmed 显示为**琥珀色**，绝不是绿色。它在日志簿和系统日志里是一条警告。它不是失败，因为值已经发出，设备已经接受，这次应用仍然是 `applied`。它是一个提示，让您去看一看，因为设备还没有显示出这个值。辅助项自己保存自己的值，所以辅助项目标直接从它那里得到 verified。

读回完成之后才会返回应答，所以应用一个配方最多需要 `verify_sec`。

## 两个配方绝不会同时写入同一个设定值

两个配方如果交错写入同一个设定值，结果就停在最后落下的那个上，那不属于任何人的配方。所以一次应用在写入和读回期间，会占住它所针对的每一个实体。另一次针对其中任何一个的应用，会被以 `409` 拒绝。拒绝的提示会说明是哪个配方挡在前面，所以请等它结束，然后再应用。

这种占用存在于进程里。Gateway 里的应用，和它旁边的 `--mcp-stdio` 进程里的应用，不会互相阻挡。请只用一个写入方，或者把智能体的配方和操作员的配方放在不同的设备上。

## 配方所写入内容的每一次变更都是新版本，而版本永不改变

配方的名称、说明、设备节点和权限属于配方本身，就地更改。**它写入的内容是一个版本，而版本永不改变。**保存不同的目标、参数、前置条件或 `verify_sec`，会存下下一个版本，并使它成为当前版本。版本 3 永远就是它被保存那天的样子。每一次应用都记录它所用的版本和参数。上周二送到工厂的是什么，永远答得出来。

* 只改名称，或只改备注，不会产生版本。
* 对一个已被别人替换的版本所做的保存，会被以 `409` 拒绝。他们的改动绝不会被悄悄丢掉。编辑器会发送它正在编辑的版本。
* 您可以在应用抽屉里选择一个较早的版本，或发送 `"version": 2` 来应用它。应用记录会说明它是版本 2。
* Versions 抽屉显示每个版本，以及保存者和他们的备注。它还逐个目标显示与前一版相比发生了什么变化。

删除配方会删除它的各个版本。它的应用记录会保留，因为那是发送到工厂的内容，这段历史比配方存在得更久。

## 捕获一条正在运行的产线，而不是输入四十个目标

当产线已经在按 A 级运行时，没有人会手工写一个有四十个目标的配方。**Capture** 取您选择的实体，起草一个配方。草稿按您选择的顺序，把每个实体设回它此刻的值：

* 数值的值。
* 开关的开或关。
* 选择器的选项。
* 阀门的位置。
* 电机的速度。
* 回路的模式，然后是它的设定值。

您给草稿命名，修剪，把每个订单都会变的数值改成参数，然后保存。

值未知或不被信任的实体，会被**拒绝，而不是被捕获**。这包括质量不是 good 的读数、`unknown`、`unavailable`，以及已停用的实体。用坏值读数做成的配方，每次被应用，都会把那个坏值读数写回工厂。

## operator 应用配方，工程师编写配方

operator 应用配方（`recipes.apply`），admin 编写配方（`recipes.write`），所有人都可以读取配方（`recipes.read`）。加载 A 级，是 operator 的工作。决定 A 级是什么，是工程师的判断。

配方可以指定自己更窄的权限，比如 `"apply_permission": "recipes.apply.night_setback"`。这样应用它就还需要这个权限，而 operator 角色没有它。请把它加到每个被允许应用该配方的人的权限列表里：

```json
["recipes.read", "recipes.apply", "recipes.apply.night_setback"]
```

`recipes.apply.*` 授予每个配方的权限，admin 拥有全部。

没有该权限的用户会被拒绝，而且**这次拒绝会留在记录里**。它和其他应用一样，带着他们的名字出现在配方的历史里。scene 实体的工作方式相同。

智能体不持有任何用户的权限，所以**智能体绝不会应用指定了自己权限的配方**。它可以读取配方，并询问是否可以应用，答复会说明为什么不行。

## 前置条件能挡住在错误的时刻应用了正确的数值

```json
"precondition": "states['input_boolean.line_ready'] == 'on' and float(states['sensor.line_02_die_temp']) < 250"
```

前置条件使用自动化语言。有人按下 Apply 时，HotLoop 会对它求值：

* 对照工厂那一刻的状态。
* 把参数作为 `vars`。

为假时，配方被拒绝，并如实说明。前置条件防止的是在错误的时刻应用了正确的数值，它不是联锁。联锁在 PLC 里，网络不通时它依然有效。

## 从规则、脚本或智能体应用配方

规则或脚本用 `apply_recipe` 步骤来应用（见[自动化](/zh-hans/iot/automations/)）：

```json
{"type": "apply_recipe", "params": {"recipeId": "grade_a", "params": {"speed": 250}}}
```

它以规则 `automation:<id>` 或脚本 `script:<id>` 的身份应用配方，每次写入都带着那次运行的来源。这次应用的父项是这次运行。除非每个目标都已写入，否则这一步会失败。未确认的值不会让它失败，追踪里会写 `NOT confirmed by read-back`。脚本的演练也会检查这个配方。

通过 MCP，三个工具覆盖了它：

* `list_recipes` 显示每个配方及其目标和参数。
* `validate_recipe` 询问某个配方现在能否应用。
* `apply_recipe` 应用它，并且**必须**带有原因。

智能体的写入带着来源 `mcp`，所以写入门对每一次都适用。写入关闭时（`HOTLOOP_ALLOW_WRITES`），`apply_recipe` 在检查任何内容之前就被拒绝。见[智能体访问](/zh-hans/iot/mcp/#配方)。

## 每个配方都是一个您可以查看、应用并用作触发的实体

每个配方都是一个 `scene` 实体。它的状态是最近一次写入过东西的应用的时间，在第一次应用之前是 `unknown`。它的属性说明最新一次应用进行得如何：

* `last_result`、`last_version`、`last_applied_by` 和 `last_application`。
* `unconfirmed`，表示已应用的值中有这么多没有读回。

它的磁贴上有一个 Apply 按钮，`scene.turn_on` 会应用它，数据里带 `params` 和 `version`。规则可以对它的状态设置触发器，每次写入过东西的应用，状态就变化一次。删除配方会让它的实体成为孤儿，就像删除脚本一样。

## 记录保存每一次应用，包括被拒绝的

每一次应用，包括被拒绝的，都是 `recipe_applications` 里的一行。这一行保存配方、版本和参数。它保存是谁、从哪里、为什么应用的。它还保存调用 ID、每个目标的结果，以及有没有读回。

这一行在第一次写入之前打开，在读回之后完成。因此，进程在中途死掉的应用，仍然会说明它已经开始。Gateway 下次启动时，会把它标记为 `failed`，`interrupted by restart`，并指向它在写入审计里的调用 ID。没有任何东西会恢复它。

每次应用，都是系统日志里挂在 scene 之下的一行。它也是[日志簿](/zh-hans/iot/logbook/)里类型为 `recipe` 的一条，紧挨着它所做的写入。配方的历史保留最新的 5000 次应用。

## 每个进程都能看到每一次变更

对配方的每一次变更和每一次应用，都会通知数据库上的每个进程。在一个 Pod 上保存的配方，就是另一个 Pod 所应用的配方。`--mcp-stdio` 进程做的应用，会让 Gateway 的 scene 实体发生变化。

## 配方、版本和应用记录随每一份备份一起恢复

配方、每一个版本和每一次应用都在备份里，恢复后和原来完全一样。备份时正处在中途的应用，会以 `applying` 的状态回来。它在第一次启动时被标记为 `failed`，就像崩溃一样。见[备份与恢复](/zh-hans/iot/backup/)。

## 每一条配方路由，一张表看完

[HTTP API](/zh-hans/iot/api/#配方) 列有每个路由。简述如下：

| <span class="sr-only">详情</span> | <span class="sr-only">详情</span> |
|---|---|
| `GET /api/recipes` | 每个配方，其当前内容和最近一次应用 |
| `POST /api/recipes` | 创建一个，作为版本 1 |
| `POST /api/recipes/capture` | 根据实体此刻持有的值生成的草稿 |
| `PUT /api/recipes/{id}` | 保存；新内容即新版本 |
| `GET /api/recipes/{id}/versions` | 每个版本，按保存时的样子 |
| `POST /api/recipes/{id}/validate` | 现在能应用吗？不写入任何内容 |
| `POST /api/recipes/{id}/apply` | 应用：`200` 已应用，`409` 被拒绝，`502` 部分或失败 |
| `GET /api/recipes/{id}/applications` | 每次应用，包括被拒绝的 |
