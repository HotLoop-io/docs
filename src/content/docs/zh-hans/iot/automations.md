---
title: "自动化：十种触发器的规则"
description: "用十种触发器、条件和序列编写规则，保存时即完成编译，每一次写入都经过写入门。"
sidebar:
  label: "自动化"
---

:::note[包含即将推出的内容]
本页也涉及一些比最新版本 HotLoop core 4.33.1 更新的内容，其中一部分可能不在您已安装的版本里。改动了什么，请看[发布说明](/zh-hans/releases/)。
:::

规则每次都以同样的方式运行您工厂的逻辑：某件事发生，某个条件成立，动作随之运行。规则可以给设备下命令，所以有两条性质不容商量。

**条件在保存规则时编译，而不是在触发时编译。**作者在看着编辑器的时候，就能看到语法错误。没有规则会悄悄地永远不运行，也没有规则会在凌晨 3 点，在一个已经执行了一半的序列中途抛出异常。编辑器在您输入时就会校验，编译不通过的规则在保存时会被拒绝。

**条件在沙箱里求值。**[expr-lang](https://expr-lang.org) 没有 I/O，无法访问文件系统或网络，并在编译时做类型检查。它保证一定会终止，这一点在这里最重要：条件是在通向写入的路径上求值的，一个可能无限循环的表达式语言，会让握着写入锁的引擎卡死。

## 十种触发器可以启动一条规则

任何一个触发器触发，规则就会运行。

| 类型 | 触发时机 | 关键字段 |
|---|---|---|
| `tag_change` | 变量的值发生变化 | `deviceId`, `tagName` |
| `threshold` | 某个值**越过**限值 | `deviceId`, `tagName`, `threshold`, `direction`, `hysteresis` |
| `state` | 实体的状态变化，或某个状态保持了一段时间，或其某个属性变化 | `entityId`, `from`, `to`, `forSec`, `attribute` |
| `schedule` | cron 表达式到点 | `cron` |
| `interval` | 每 N 秒 | `intervalSec` |
| `alarm` | 报警进入某个状态 | `alarmId`, `alarmState` |
| `device_state` | 设备连接或掉线 | `deviceId`, `toState` |
| `webhook` | 收到一个入站 POST | `webhookPath` |
| `mqtt` | 某个主题上来了一条消息 | `topic` |
| `startup` | 进程启动 | n/a |
| `sun` | 现场的黎明、日出、正午、日落或黄昏，可加偏移 | `event`, `offsetSec` |

### 阈值在越过时触发

`threshold` 在一个值*越过*上限时触发，而不是在它停留在上限之上时触发。如果按“值高于 200”来触发，值保持在高位期间，规则会在每次扫描时都触发。对于一条给设备下命令的规则来说，那就是命令风暴。

`hysteresis` 防止在上限附近徘徊的值每次抖动都重新进入待触发状态。值一旦越过之后，必须先回落到 `threshold - hysteresis` 以下，触发器才能再次触发。

```json
{
  "type": "threshold",
  "deviceId": "press-01", "tagName": "Zone1_Temp",
  "threshold": 200, "direction": "rising", "hysteresis": 5
}
```

`direction` 是 `rising`、`falling` 或 `either`。启动后的第一个读数只用来建立基线，不会触发。否则每条阈值规则都会在开机时触发一次，不管值是多少。

### 状态触发器跟随实体

`state` 在实体的状态字符串变化时触发：从 `off` 到 `on`，从 `212.5` 到 `213`，从 `on` 到 `unavailable`。`from` 和 `to` 可以缩小范围。两个都省略，则每一次变化都会触发，包括进出 `unavailable` 的变化。对于“通知某人”，这通常正是您想要的，而对于“给设备下命令”则绝不是，所以请写上 `to`。

```json
{
  "type": "state",
  "entityId": "binary_sensor.press_01_run",
  "from": "off", "to": "on"
}
```

它只对状态触发，别的都不算。属性变化，或者状态保持最后一个好值而质量变差，都不算状态变化。

这里准确说明它何时触发，因为一条给设备下命令的规则，应该知道这一点。触发器依据的是实体引擎自己对变化的记录，而不是变量总线。引擎在读数到达时计算实体的状态。它每秒重新计算一切，作为对来不及处理的批次的兜底。它计算出的每一次变化都只报告一次，并按顺序报告，触发器会看到每一次。所以：

- **每次变化只触发一次。**每秒一次的重新计算只报告自引擎上次查看以来发生变动的内容，所以不可能把同一次变化报告两次。重新加载规则，不会重置状态触发器所依赖的任何东西。
- **引擎看到的变化不会漏掉。** 总线慢只会多花一秒延迟，不会丢掉变化。
- **没人看到的变化它也看不到。** 一个线圈在两次轮询之间变成 off、on、off，对工厂来说就是从没变过。状态触发器的好坏取决于它背后的扫描，不会更好。如果你需要快速信号的每一个边沿，请在 PLC 里锁存。
- **MQTT 设备不是被扫描的。** 设备发布的内容在消息到达的那一刻就被读取，而不是等到下一次轮询。这适用于发现的运动传感器、Sparkplug 节点和主题变量。只亮一秒的传感器每次都会触发规则。落在下限 `HOTLOOP_MIN_POLL_INTERVAL`（100 ms）之内的两条消息，按其中较新的一条读取。
- **启动是基线。** Gateway 启动时出现的每个实体，或启用某个实体时出现的实体，都不算变化，也不触发。

如果数据库太慢，来不及记录规则所启动的运行，规则落后了 10,000 次变化，最旧的变化会被丢弃，并计数和记入日志。`GET /api/diagnostics` 在 `automations` 下显示 `stateChangesPending` 和 `stateChangesDropped`。

给实体改名后，所有写着它旧 `entity_id` 的规则都会停止触发。这是用有意义的名字所付出的代价；改名要深思熟虑，并先搜索一遍规则。

### 保持一个状态：forSec

"水泵已经运行五分钟"是带 `forSec` 的状态触发器。变化会启动一个计时器，而不是直接触发规则；当它变成的那个状态保持了这么多秒，规则才触发。

```json
{
  "type": "state",
  "entityId": "binary_sensor.press_01_run",
  "from": "off", "to": "on",
  "forSec": 300
}
```

- **任何状态变化都会取消它。** 五分钟内从 on 到 off 再回到 on 是两次变化：第一次结束保持，第二次从零开始新的保持。时间不会累加。变为 `unavailable` 也是状态变化，所以保持期间突然没了声息的设备会取消保持。
- **只有状态算数。**属性变化不会中断保持。状态不变而质量变差，也不会中断。这两种情况都不会触发普通的状态触发器。跟随属性的是下面带 `attribute` 的触发器。如果保持不能在坏值读数之后继续，请在规则的条件里对 `qualities` 做保护。
- **每次保持只触发一次。** 保持一个小时，五分钟的规则只在第五分钟触发一次，而不是每五分钟触发一次。
- **每条规则有自己的计时器**，每个触发器一个。同一个实体上 `forSec` 不同的两条规则，各自在自己的时间触发。
- **跟踪记录会说明。** 由保持触发的运行会显示为 `binary_sensor.press_01_run changed from off to on and held for 300s`，`fromState`、`toState` 和 `entity` 是开启这次保持的那次变化的。
- **保持无法跨越重启。**它保存在内存里，没有任何东西会重新启用它，所以重启之前压机已经保持的那几分钟，在重启之后不算数。进程会看到每个实体回来时重新出现（这是基线，不是变化），通常是 `unknown`。然后设备的第一个读数把它移到读到的状态。带着 `"from": "off"` 时，这不算匹配，所以重启前就在运行的压机不会开始任何保持，规则要等压机下一次从关变为开并运行五分钟后才触发。没有 `from` 时，结果取决于一个您无法控制的竞争：如果第一个读数在规则开始监听之后到达，它就是一次变化，从 `unknown` 到 `on`，保持从零开始，规则在五分钟之后触发，它的追踪记录写着 `changed from unknown to on`。如果设备在 Gateway 起来之前就应答了，压机从一开始就是 `on`，所以什么都没有变化，直到它下一次变化之前什么也不会触发。当重启不能算作一次启动时，请写上 `from`，不要写需要靠重启才能生效的规则。编辑、停用或删除这条规则，也会丢弃它的保持；保存另一条规则则不会。
- **保持期间消失的实体**（被停用，或随设备一起删除）永远不会触发它。

`forSec` 最长一天（86400），而且只有 `state` 触发器接受它。它和其他一切一样在保存时检查。

### 跟随属性

“恒温器的目标变了”和“灯换了新颜色”都是带 `attribute` 的状态触发器。触发器跟随该属性的值而不是实体的状态。值变化时触发。仅状态变化不会触发。`from` 和 `to` 写出它离开和变成的值。它们和状态一样写成字符串（`"21.5"`、`"true"`、`"hs"`）。

```json
{
  "type": "state",
  "entityId": "climate.hall",
  "attribute": "temperature",
  "to": "21"
}
```

实体没有的属性读作 `""`。针对一个后来才出现的属性的触发器，会在它第一次有值时触发。属性不接受 `forSec`。追踪里会这样写：`climate.hall attribute temperature changed from 20 to 21`。`entity` 和任何状态触发器一样是那个实体。

### 太阳触发器

场院灯、伴热、停车场，以及任何关心外面是否天黑的东西，用 `sun`：它在本站点的 `dawn`、`sunrise`、`noon`、`sunset` 或 `dusk` 触发。`offsetSec` 用来偏移，负数表示提前，所以这个例子是日落前半小时。

```json
{"type": "sun", "event": "sunset", "offsetSec": -1800}
```

- **在设备本机计算。** 根据站点的纬度和经度（`HOTLOOP_SITE_LATITUDE`、`HOTLOOP_SITE_LONGITUDE`），使用 NOAA 的太阳方程，不需要任何服务，也不需要互联网。上行链路断了的工厂，黄昏时照样开灯。参见[太阳](/zh-hans/iot/sun/)。
- **没有位置就不会武装。** 在没有纬度和经度的站点上，带太阳触发器的规则不会武装，系统日志会告诉你要设置哪两个变量。过去这是那种永远武装着却一声不响的东西，等到庭院一片漆黑才有人发现。
- **每个当天的事件触发一次，** 在当天的时刻。十月的日落每晚大约早一分钟，触发器会跟着走。
- **黎明和黄昏是民用晨昏蒙影**，太阳中心位于地平线下 6 度。这就是户外照明所围绕的"天黑到该开灯"那条线。
- **在极昼的午夜太阳下没有日落可触发**，所以日落触发器会等下一次，不管还有几周，到时再触发。
- `offsetSec` 在前后各最多六小时（21600）。再远就是 `schedule` 了。

跟踪记录会说明是什么触发的、什么时间：`30m before sunset at 2026-10-01T22:38:00Z`，条件里的 `trigger` 是 `sun`。

## 条件决定规则是否继续

返回布尔值的表达式。为空表示无条件。

表达式能看到的内容：

| 名称 | 含义 |
|---|---|
| `value`, `string`, `quality` | 触发规则的那次读数 |
| `previous` | 它之前的读数 |
| `tag`, `device` | 触发它的对象 |
| `tags["device/tag"]` | 所有当前的数值读数 |
| `strings["device/tag"]` | 所有当前的文本读数 |
| `qualities["device/tag"]` | 所有当前的质量 |
| `states["sensor.x"]` | 每个已启用实体的状态，字符串形式 |
| `attrs["sensor.x"]["unit_of_measurement"]` | 每个已启用实体的属性 |
| `qualities["sensor.x"]` | 每个实体的质量，与变量的质量并列（变量的键里有 `/`，entity_id 里永远没有） |
| `entity`, `fromState`, `toState` | 触发规则的状态变化 |
| `alarm`, `alarmState` | 触发规则的报警 |
| `deviceState` | 触发它的设备状态 |
| `now`, `hour`, `minute`, `weekday` | 时钟；weekday 为 0 是星期日 |
| `trigger` | 哪个触发器触发了 |
| `vars` | 前面步骤绑定的值 |

```
value > 200
value > 200 and quality == 'good'
tags['press-01/Zone1_Temp'] > 200 and tags['press-01/Pressure'] < 50
hour >= 6 and hour < 18 and weekday != 0 and weekday != 6
qualities['press-01/Zone1_Temp'] == 'good'
strings['cnc-01/Program'] == 'PART_4471.NC'
value > previous
states['switch.press_01_pump'] == 'off' and toState == 'on'
float(states['sensor.press_01_zone1_temp']) > 200 and qualities['sensor.press_01_zone1_temp'] == 'good'
attrs['switch.press_01_pump']['armed'] == true
```

**用质量把关。** `value > 200` 对 250 这个坏读数也为真，而坏读数就是系统在告诉你它不知道的读数。凡是控制设备的，请写 `value > 200 and quality == 'good'`。实体也一样：坏实体仍然显示它最后一个好值，规则靠 `qualities['sensor.x']` 来分辨。

**状态是字符串。** 它是 `"212.5"`、`"on"` 或 `"unavailable"`，从来不是数字，所以 `states['sensor.x'] > 200` 在保存时会作为类型错误被拒绝，而不是被保存成一个悄悄永远为假的比较。请写 `float(states['sensor.x']) > 200`，并加以把关：`float('unavailable')` 是错误，报错的条件会让这次运行失败。

`string` 是触发规则的那次读数，这意味着它不同时是 expr-lang 的 `string()` 函数。要把数字放进字符串，请用 `toJSON(value)`。

条件必须返回布尔值。返回数字或字符串的条件会在保存时被拒绝，而不是被强行转成没人想要的真假值。

## 动作说明规则要做什么

动作按顺序运行。失败的步骤会让规则停下，除非它设置了 `continueOnError`；本该关阀却没关上的步骤，后面不应该跟着假定阀门已关的步骤。

### write_tag

```json
{
  "type": "write_tag",
  "params": {
    "deviceId": "press-01", "tagName": "Cooling",
    "value": true
  }
}
```

或者用计算：

```json
{
  "type": "write_tag",
  "params": {
    "deviceId": "press-01", "tagName": "Setpoint",
    "expression": "tags['press-01/Zone1_Temp'] - 10"
  }
}
```

**它和其他一切走同一个闸门。** 自动化得到的权限不会比一个人多：必须启用写入，变量必须标记为可写，值必须在范围内，这次尝试会以 `automation:<rule-id>` 记入审计。

### call_service

通过实体的服务向它下命令，方式和 `POST /api/services/...` 以及 MCP 的 `call_service` 工具相同，每个域接受哪些，见[实体](/zh-hans/iot/entities/#每个域接受什么)。

```json
{
  "type": "call_service",
  "params": {
    "entityId": "switch.press_01_pump",
    "service": "switch.turn_on"
  }
}
```

带数据，字面值或计算值均可：

```json
{
  "type": "call_service",
  "params": {
    "entityId": "number.press_01_zone1_sp",
    "service": "number.set_value",
    "dataExpressions": {"value": "float(states['sensor.press_01_zone1_temp']) - 10"}
  }
}
```

`service` 是 `domain.service`，它的域必须是该实体的域，所以用开关的服务去操作一个数值的规则，在保存时会被拒绝。该域不接受的服务同样会被拒绝。每个域接受哪些服务，由实体层提供清单，所以当某个域在那里新增了服务，规则无需在这里做任何改动就能使用。`data` 是原样的服务数据，`dataExpressions` 在运行时求值，并合并到它上面。

它就是带名字的 `write_tag`。调用会变成经过同一个写入门的变量写入，以 `automation:<rule-id>` 记入审计，每一行都带有实体、服务和调用 ID。一次拒绝（写入已关闭、变量已停用、值不符合实体的步长）会让这一步和整次运行失败，与被拒绝的 `write_tag` 完全一样。拒绝记在追踪里，调用已经完成或被拒绝的每一次写入都在这一步的输出里。调用绝不会回滚：一个三项中只写入了两项的复合实体就停在那里，并如实说明。

### condition

序列中间的一个条件。它为假时序列到此结束，而这次运行**成功**：规则做了它被写出来要做的事，也就是停下。该步骤的输出写着 `false; the steps after this one did not run`。

```json
{
  "type": "condition",
  "params": {
    "expression": "states['binary_sensor.press_01_run'] == 'on' and qualities['binary_sensor.press_01_run'] == 'good'"
  }
}
```

它不是规则的 `condition`。那一个在任何东西运行之前检查一次，针对触发器触发时的工厂状态，为假则把这次运行记为跳过。条件步骤读取的是**步骤运行时**的工厂状态，这正是把一个条件放在 `delay` 或 `wait` 之后的意义："三十秒后压机还在运行吗？" `entity`、`toState`、`value` 以及触发规则的其余内容保持原样，`vars` 也一样。

无法求值的条件（`float('unavailable')`）会让步骤和运行失败，与规则的条件一样。`continueOnError` 在条件上保存时会被拒绝：越过一个条件继续执行，就意味着它永远拦不住任何东西。

### wait

让序列停住，直到某个表达式为真，最多等 `timeoutSec`。

```json
{
  "type": "wait",
  "params": {
    "expression": "states['binary_sensor.press_01_valve_closed'] == 'on'",
    "timeoutSec": 30
  }
}
```

它立刻看一次，在**表达式中提到的实体每次变化时**（状态、质量或某个属性）再看一次，并且无论如何每秒看一次。它盯着的实体是那些在 `states['...']`、`attrs['...']` 和 `qualities['...']` 中以字面值写出的；变量读数、时钟，或以其他方式指代的实体，则由每秒一次的查看捕获。所以对 Modbus 线圈的 wait 和它背后的轮询一样快，不会晚一秒。

一旦为真，下一步就运行，之后的步骤看到的是 wait 最后一次看到的工厂状态。如果超时先到，该步骤**失败**，连同这次运行一起，并写着 `still false after 30s`，除非 wait 指明继续：

```json
{
  "type": "wait",
  "params": {
    "expression": "float(states['sensor.press_01_zone1_temp']) < 60",
    "timeoutSec": 240,
    "continueOnTimeout": true
  }
}
```

无论哪种情况，之后 `vars.wait.completed` 为真或假，`vars.wait.waitedSec` 是等了多久，所以继续型 wait 之后的条件步骤可以据此判断：`vars.wait.completed == true`。

`timeoutSec` 必填，最长一小时。没有终点的 wait 会一直占着运行名额，直到运行的预算把它收走，在 `skip` 下这意味着规则不再触发。它也必须放得进运行的预算（`maxRuntimeSec`，默认五分钟）：十分钟的 wait 需要在它的规则上写 `"maxRuntimeSec": 900` 左右，否则规则在保存时就会被拒绝，而不是在运行中超时。表达式在等待期间报错会让步骤失败。

### stop

结束序列。`reason` 必填，并支持 `{{ expression }}` 替换；跟踪记录会显示它。

```json
{
  "type": "stop",
  "params": {"reason": "pump already running, nothing to do"}
}
```

没有 `error`，这次运行成功。带 `"error": true`，这次运行失败，原因作为它的错误，并像其他失败一样被记入日志并计数：

```json
{
  "type": "stop",
  "params": {"reason": "valve did not close in time", "error": true}
}
```

`continueOnError` 在 stop 上保存时会被拒绝。

### call_script

运行一个[脚本](/zh-hans/iot/scripts/)：一个有名字的序列，由某人写一次，这样每条需要 CIP 清洗周期或管线吹扫的规则都调用同一个，而不是各带一份自己的副本。`fields` 是它的输入，`fieldExpressions` 在步骤运行时求值并合并覆盖其上，脚本会对照自己的字段检查整体，与从界面运行时完全一样。它拒绝的值会让这个步骤失败，永远不会为了迁就而被改动。

```json
{
  "type": "call_script",
  "params": {
    "scriptId": "cip_cycle",
    "fields": {"circuit": "tank_2"},
    "fieldExpressions": {"minutes": "states['input_number.cip_minutes']"},
    "wait": true
  }
}
```

带 `"wait": true` 时，步骤会一直等到脚本的运行结束，并采用它的结果：失败的脚本让步骤失败，规则在那里停下，除非步骤写了 `continueOnError`。脚本的运行是这次运行的一部分：如果这次运行被取消或用尽预算，脚本也一样。没有 `wait` 时，脚本启动后规则继续往下走，脚本自己结束。

脚本以 `script:<id>` 运行，它做的每一次写入都带有这条规则的来源 `automation`，它的运行记录写明 `automation_run:<id>` 是它的父级。一个忙碌的、其模式拒绝再运行一次的脚本，会让等待型步骤失败（`script busy`），而对不等待的步骤只做记录，不算失败。脚本调用脚本最多嵌套五层，会调用自己的脚本在保存时就会被拒绝。

### apply_recipe

应用一个[配方](/zh-hans/iot/recipes/)：一组一起下发的设定值，一个产品牌号或一次换产。`params` 是它的参数，`paramExpressions` 在步骤运行时求值并合并覆盖其上；`version` 会应用较旧的版本，省略则表示当前版本。

```json
{
  "type": "apply_recipe",
  "params": {
    "recipeId": "grade_a",
    "params": {"line_speed": 120},
    "paramExpressions": {"batch": "states['input_number.next_batch']"}
  }
}
```

配方做的事与在配方界面里做的一样，由这条规则作为应用者。它会先被整体检查，只要有任何一个目标会被拒绝，就一个都不写，步骤带着所有原因失败。然后它的目标按顺序在同一个调用 id 下发出，作为带来源 `automation` 的 `automation:<id>`，第一个失败的会终止其余的并让步骤失败；已经写入的保持已写入。只有每个目标都写入时步骤才成功。一个已发出但没有从设备读回的值不算失败，因为它确实发出了，但跟踪记录会写 `NOT confirmed by read-back`，应用记录也一样。这次应用的父级是这次运行，`automation_run:<id>`。

### 其余动作

| 动作 | 作用 |
|---|---|
| `mqtt_publish` | 在 MQTT 设备已有的连接上发布 |
| `http_request` | 调用一个端点；`bindTo` 把响应体存入 `vars` |
| `raise_alarm` / `clear_alarm` | 驱动引擎自己看不到的报警 |
| `log_event` | 写入系统日志 |
| `set_variable` | 为后面的步骤绑定一个值 |
| `delay` | 暂停，最长一小时 |
| `mcp_call` | 调用已配置的 MCP 服务器上的工具 |

`mqtt_publish`、`http_request`、`log_event` 和 `stop` 在它们的字符串中支持 `{{ expression }}` 替换。

```json
{
  "type": "mcp_call",
  "params": {
    "server": "maintenance",
    "tool": "create_work_order",
    "args": {"priority": "high"},
    "argExpressions": {"note": "'Zone 1 reached ' + toJSON(value)"},
    "bindTo": "workOrder"
  }
}
```

## 选择规则再次触发时怎么办

规则在上一次运行仍在进行时被触发，会发生什么。

| 模式 | 行为 |
|---|---|
| `skip` | 丢弃新的触发，**这是默认值**，也是靠近设备时的正确答案 |
| `queue` | 在之后运行，最多排一个 |
| `restart` | 放弃当前运行并重新开始 |
| `parallel` | 两个一起运行 |

`queue` 被限制为最多一个待运行。跟不上的规则否则会攒下一堆命令，全部砸向一个状态早已变化的工厂。

`minIntervalSec` 不管触发频率如何都限制速率，防止抖动的变量把设备折腾坏。从界面或 MCP 手动运行会绕过速率限制（有人是故意的），但不会绕过运行模式（两次并发运行同样危险，不管是谁启动的）。

`maxRuntimeSec` 限定整次运行；默认是五分钟。没有它，卡在一个不可达端点上的规则会永远占着运行名额，在 `skip` 下这意味着它再也不会触发。用尽它的运行会被记为超时，不管它当时是在步骤之间，还是在 `delay` 或 `wait` 中间。

### Wait、delay 与运行模式

停在 `wait` 或 `delay` 里的运行就是一次进行中的运行，运行模式决定触发会对它做什么：

| 模式 | 运行在等待时来的触发 |
|---|---|
| `skip` | 被丢弃，记为跳过。正在等待的运行继续。 |
| `queue` | 等正在等待的运行结束后再运行，不管它是怎么结束的。 |
| `restart` | 就地取消正在等待的运行并启动新的。旧的运行记为**已取消**，`a newer trigger restarted the rule`。这就是"感应灯"模式：每次触发都把结束时间往后推。 |
| `parallel` | 再启动一次运行，各自独立等待。 |

运行会在原地被取消，包括正在 wait 或 delay 的，并连同原因记为**已取消**，在以下情况：

- **它的规则被停用或删除**：`the rule was disarmed or deleted`。它排队的运行和它的 `forSec` 保持也会被丢弃。
- **它的规则被编辑**：`the rule was edited`。一个等着作者刚改过的条件的运行，不会若无其事地继续；编辑后的规则从头干净地开始。保存*别的*规则则什么都不动：每条未改动规则的运行、保持、排队运行、运行名额和间隔计时器都照常继续。
- **进程停止时**：`the process is stopping`。关闭时不会等一个等待结束。下次启动时不会有任何东西恢复这次运行；下次启动时，进程没能记录的运行（崩溃、断电）会被标记为已取消。

被取消或用尽预算的步骤，即使带有 `continueOnError` 也会停止运行：那个标志是给失败的步骤用的，不是给被人停掉的运行用的。步骤已经做过的事保持已做：取消之前发出的写入不会被撤销，并且会出现在跟踪记录里。

## 在运行历史里查看每条规则做了什么

每次运行都会记录逐步骤的跟踪：**已解析**的输入、输出、耗时和错误。不是模板：规则在凌晨 3 点出错时，值得知道的是 `wrote 212.5 to press-01/Setpoint`，而不是 `wrote {{expression}}`。

在自动化界面展开一次运行即可看到它的步骤。进程停止时仍在进行的运行会在停止时被取消，进程没来得及记录的运行（崩溃）会在下次启动时被标记为已取消，而不会看起来像是从上周二一直在运行。

## 一个完整示例

当某个区域在班次期间过热时启动冷却，最多每十分钟一次，并通知某人。

```json
{
  "id": "cool-zone-1",
  "name": "Cool zone 1 when hot",
  "enabled": true,
  "mode": "skip",
  "minIntervalSec": 600,
  "triggers": [{
    "type": "threshold",
    "deviceId": "press-01", "tagName": "Zone1_Temp",
    "threshold": 200, "direction": "rising", "hysteresis": 5
  }],
  "condition": "quality == 'good' and hour >= 6 and hour < 18",
  "actions": [
    {"type": "write_tag", "params": {
      "deviceId": "press-01", "tagName": "Cooling", "value": true}},
    {"type": "delay", "params": {"seconds": 30}},
    {"type": "log_event", "params": {
      "severity": "warning",
      "message": "Cooling started, zone 1 at {{ value }}"}}
  ]
}
```

按顺序读这些保护：它在越过时触发，而不是持续触发；迟滞让它不会在抖动时重新武装；条件拒绝对它无法信任的读数采取行动，并且只在班次期间运行；速率限制意味着即使其他一切都错了，它也不可能每十分钟控制工厂多于一次。

对实体也是同样的思路：压机开始运行时启动排风扇，但只有在没有人停用这台风扇时才启动。

```json
{
  "id": "fan-with-press",
  "name": "Extraction fan follows the press",
  "enabled": true,
  "mode": "skip",
  "triggers": [{
    "type": "state",
    "entityId": "binary_sensor.press_01_run",
    "from": "off", "to": "on"
  }],
  "condition": "qualities['binary_sensor.press_01_run'] == 'good' and attrs['switch.press_01_fan']['armed'] == true",
  "actions": [
    {"type": "call_service", "params": {
      "entityId": "switch.press_01_fan", "service": "switch.turn_on"}},
    {"type": "log_event", "params": {
      "message": "{{ entity }} went {{ toState }}, fan started"}}
  ]
}
```

`from` 和 `to` 的作用是重新连接（`unavailable` 变 `on`）不会自己启动风扇；条件的作用是被停用的风扇只是一次被跳过的运行，而不是压机每次启动时在审计记录里留下一条被拒绝的写入。

再来一个用到序列步骤的：压机运行十分钟后，如果冷却阀还没开就打开它，等它的限位开关，如果始终没有动作就大声地失败。

```json
{
  "id": "cool-after-warmup",
  "name": "Open cooling after ten minutes of running",
  "enabled": true,
  "mode": "restart",
  "maxRuntimeSec": 120,
  "triggers": [{
    "type": "state",
    "entityId": "binary_sensor.press_01_run",
    "from": "off", "to": "on",
    "forSec": 600
  }],
  "actions": [
    {"type": "condition", "params": {
      "expression": "states['valve.press_01_cooling'] != 'open'"}},
    {"type": "call_service", "params": {
      "entityId": "valve.press_01_cooling", "service": "valve.open"}},
    {"type": "wait", "params": {
      "expression": "states['valve.press_01_cooling'] == 'open'",
      "timeoutSec": 60, "continueOnTimeout": true}},
    {"type": "condition", "params": {
      "expression": "vars.wait.completed == false"}},
    {"type": "stop", "params": {
      "reason": "cooling valve did not open within 60s, it is {{ states['valve.press_01_cooling'] }}",
      "error": true}}
  ]
}
```

从上往下读：保持意味着两分钟就跳闸的压机永远不会打开阀门，`from` 意味着 Gateway 重启不算压机启动；第一个条件让已经打开的阀门成为一次不控制任何东西的成功运行；wait 在阀门实体变化的那一刻就醒来；而当它始终没打开时，第二个条件让运行继续走到一个让它失败的 stop，原因里写着阀门的实际状态，系统日志里也有一条警告。阀门打开时，同一个条件为假，运行就在那里成功结束。

## 用 Webhook 启动规则

`webhook` 触发器会注册 `POST /api/webhook/<path>`。请求体可用作 `vars.body`。没有任何规则认领的路径返回 404，而不是默默接受；往空处发送的 webhook 看起来和正常工作的 webhook 一模一样。

两条规则不能认领同一个路径；第二条在加载时被拒绝，日志里有一行同时写出两者的名字。

## 修复无法启用的规则

已启用但没有编译通过的规则会在自动化界面显示为 **NOT ARMED**，带有红点和说明，系统日志里也有一条错误。这是最值得大声提醒的状态：作者以为它在运行。

一条坏规则不会让其他规则失效。重新加载会丢掉失败的那条，并武装其余所有规则。
