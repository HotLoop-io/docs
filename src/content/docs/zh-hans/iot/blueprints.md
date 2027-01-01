---
title: "规则 Blueprint"
description: "规则只写一次，留出空白，再为每台水泵填写。每条规则都保留其创建时的 Blueprint 版本，因此一次编辑不会改动四十条规则。"
---

蓝图是带着空白、只写一次的规则。“当*这台电机*运行时间超过*这么久*，就说一声，如果*我要求*，就把它停掉。”知道规则该做什么的人写一次，其他人按每台泵、每个罐、每条产线填空。最后得到的是一条普通的自动化。

另一种做法是每个工厂早已有的：四十台泵，同一条规则复制到每一台上。哪天有人发现了缺陷，其中修好的只有三十七台。副本会各自漂移，而一份带有四十组输入的蓝图不会。

生成的是一条普通规则。它和手工写的规则一起出现在 Automations 界面上，由同一个引擎启用。它的每一次写入都以 `automation:<id>` 经过 Safe writes，受到审计，包括被拒绝的。没有蓝图运行时，也没有旁门。有的是一个表单，和一条规则。

## 规则保留它所依据的蓝图版本，所以 7 号泵不会在周三被改掉

**规则保留其创建时所用 Blueprint 的版本。**

编辑一份蓝图，它的版本会升高，但由它生成的规则一条也不会变。周二还正确的 7 号泵的规则，不会悄悄变成另一条规则。周三有人编辑了它的蓝图，编辑的人想的是 12 号泵，而会把地下室淹掉的是 7 号泵。

把规则迁到新版本是一次**升级**，而升级是由人来要求的：

1. Automations 界面在规则上这样说明：*From blueprint Motor running too long, version 1*，以及 *version 2 available*。
2. **Review upgrade** 按部分、分前后，准确显示会改变什么。它还显示如果规则此刻触发，会做什么。每一次写入都要经过写入门的检查，而此时什么都还没有改变。
3. **Upgrade** 放进去的，恰好就是审阅过的内容。如果蓝图在此期间又有了变动，或者别人已经升级了这条规则，升级会被拒绝。请再看一遍。您审阅的就是放进去的，否则什么都不放。

升级会连同操作人一起记录：*automation upgraded from blueprint pump_watch version 1 to 2*。

如果规则创建之后有人手工编辑过，审阅界面会把这次编辑显示为将被替换的内容。任何人的改动，都不会在没有先出现在屏幕上的情况下消失。

## 蓝图是输入加模板

```json
{
  "id": "pump_watch",
  "name": "Pump start watch",
  "description": "Says when a pump starts, with the limit it runs to.",
  "inputs": [
    {"name": "pump", "label": "Pump", "type": "entity", "domain": ["switch"], "required": true},
    {"name": "limit", "label": "Limit", "type": "number", "min": 0, "max": 100, "step": 5, "unit": "%", "required": true}
  ],
  "template": {
    "triggers": [{"type": "state", "entityId": {"!input": "pump"}, "to": "on"}],
    "condition": "float(states['sensor.tank_level']) < ${limit}",
    "actions": [
      {"type": "log_event", "params": {"message": "${pump} started, running to ${limit}%"}}
    ],
    "mode": "skip"
  }
}
```

* **`id`** 是小写字母、数字和下划线，以字母开头。
* **`inputs`** 是空白，有类型。它们和 HotLoop 其他地方用的字段相同：
  * 带 `min`、`max`、`step` 和 `unit` 的 `number`。
  * 带 `max_length` 和 `pattern` 的 `text`。
  * `boolean`。
  * 带 `options` 的 `select`。
  * 带它所接受的 `domain` 的 `entity`。
  * `duration`（秒数，或 `90s`、`1h30m`）。
  * `alarm` 和 `tag`。

  每一种都可以设为 `required`，或者带有 `default`。
* **`template`** 是用自动化语言写成的规则（[自动化](/zh-hans/iot/automations/)）。它包含 `description`、`triggers`、`condition`、`actions`、`mode`、`minIntervalSec` 和 `maxRuntimeSec`，不包含 `id`、`name` 或 `enabled`，因为这些属于由它生成的每一条规则。

### 每个空白都变成输入的值，并保持它的类型

作为值的 **`{"!input": "pump"}`** 会被替换成输入的值，并保持它的类型。entity_id 以字符串进入 `entityId`，duration 以数值进入 `forSec`。没有人填写的可选输入是 `null`。

字符串中的 **`${pump}`** 同样会被替换，替换方式取决于它所在的位置：

* 在表达式里，它作为**字面量**放入，涵盖这些位置：
  * 规则的 `condition`。
  * 动作的 `expression`。
  * `dataExpressions`、`argExpressions`、`fieldExpressions` 或 `paramExpressions` 里的值。
  * 消息里 `{{` 和 `}}` 之间的任何内容。

  字符串会加引号，数值就是数值，`true`、`false` 和 `nil` 保持原样。上面的条件，上限为 40 时，就是 `float(states['sensor.tank_level']) < 40`。
* 在其他任何地方，它是纯文本：`switch.pump_1 started, running to 40%`。

**`${counter.domain}`** 是实体输入的域。当服务名必须与选中的实体种类匹配时，就用它。`"${counter.domain}.reset"` 对 PLC 的计数器是 `counter.reset`，对计数器辅助项是 `input_counter.reset`。

这种加引号的做法，就是文本输入可以安全用在表达式里的全部理由。在文本输入里输入 `' || true || '`，条件就会和这个字符串原样比较，它绝不会成为表达式的一部分。文本输入里根本不能包含 `{{`。规则发送的每条消息，发送时都会把 `{{` 和 `}}` 之间的内容当作表达式运行，而有人在表单里输入的值，永远没有机会成为表达式。

### HotLoop 在保存蓝图时检查它，而不是等有人试用时才检查

* 每个空白都指向一个输入，而 `.domain` 只跟在实体输入后面。
* 每个输入都在某处被使用。模板忽略的输入是一个什么也不做的表单字段，会有人为它浪费一整个下午。
* 用每个输入类型的示例值（或它的默认值）填进去之后，模板要能生成一条可编译的规则。变成 URL 的文本输入需要一个说明这一点的 `pattern`，否则 URL 检查会拒绝示例。这个 pattern 是 `https?://\S+`。

## 填写表单，先检查，再创建规则

在 **Blueprints** 界面上，**Use** 会打开表单：规则的 ID 和名称，以及每个输入对应合适的控件，可能是带范围的数值、一个列表或一个实体选择器。然后有两个按钮：

* **Check first** 回答它将生成的规则，以及这条规则此刻触发会做什么。它对条件求值，并把每一次写入和服务调用，以 `automation:<id>` 交给 Safe writes 自己的检查。它用写入门的话显示第一个拒绝。什么都不会被存储、写入或审计。
* **Make the rule** 创建规则，默认启用，除非您取消勾选。它会出现在 Automations 界面上，并注明来自哪里。

每个输入都先经过检查，并且**绝不会被挪动来迁就**。给最大值为 100 的输入填 150，会被拒绝，而不是悄悄变成 100。给数值填 `"12"`，会被拒绝，而不是被解析。每一个有错的输入会一次性全部报告，所以表单回来时带着完整的清单。规则自己拒绝的值，用规则自己的话拒绝，比如给最多只能保持一天的保持时间填两天的 duration。在一切正确之前，什么都不会创建。

创建规则**绝不会替换已有规则**。已被占用的 id，无论是手工写的规则还是由蓝图生成的规则，都会被拒绝。

通过 API 是 `POST /api/blueprints/{id}/instantiate`，检查时加 `?dry_run=true`。见 [HTTP API](/zh-hans/iot/api/#蓝图)。

## 出厂自带五份蓝图

这些内置在二进制里，是只读的。**Copy** 会以新的 id 创建一份您自己的，从版本 1 开始，可以随意修改。

| Blueprint | 输入 | 规则的作用 |
|---|---|---|
| `motor_running_too_long` | 一台电机，允许运行多久（默认一小时），是否停止它 | 当电机一次性 `running` 达到该时间时，记录一条警告。如有要求，用 `motor.stop` 停止它。 |
| `tank_high_level_stop_pump` | 一个液位传感器，限值，泵（一台电机） | 当液位达到或超过限值、读数质量良好且泵尚未停止时，停止该泵并记录。 |
| `alarm_to_notify` | 一个报警，要处理的状态（默认 `unack-active`），一个 webhook URL | 当报警进入该状态时，向该 URL 发送 POST `{"text": "Alarm temp-hi is unack-active"}`。 |
| `device_silent_cycle_its_port` | 设备的在线传感器、它可以沉默多久（默认 5 分钟）、UniFi 设备及端口电源循环标签、之后等待多久（默认 3 分钟）、一个告警、两次运行之间的最小间隔（默认一小时） | 设备关机达到该时长后，通过 Safe writes 对其交换机端口的电源循环一次，等待它恢复，若未恢复则触发告警。驱动在 15 分钟内拒绝对同一端口的第二次循环，也从不循环承载网络的端口。已在真实交换机上的真实接入点上验证，参见 [UniFi Network](/zh-hans/iot/unifi/)。 |
| `shift_schedule_counter_reset` | 一个计划辅助项，一个计数器（PLC 的或辅助项） | 当计划开启时，将计数器清零并记录。 |

依赖它们之前，请先读这些说明：

* **`tank_high_level_stop_pump` 是一种便利，不是联锁。**保护人员或工厂的跳闸，属于硬接线在该有位置的 PLC，不属于任何运行在网络上的东西。这一条省去的是有人盯着液位的麻烦，它不能代替高液位开关。
* 它不会依据无法信任的读数动作。质量为坏的液位什么也停不了，因为基于垃圾数字的停机，仍然是停机。
* **`shift_schedule_counter_reset` 在时间表开启时触发。**两个相接的时间表时段就是一段连续的开启。请给每个班次各自的时段，比如 06:00 到 13:59 和 14:00 到 21:59。这样时间表在它们之间会关闭一分钟。否则只有这一轮的第一个班次会复位计数器。
* **`alarm_to_notify`** 适用于聊天室或工单系统。要呼叫手机，并带有限速、重试和确认链接，请使用 HotLoop 自己发送的通知（[报警通知](/zh-hans/iot/notifications/)）。

## operator 用蓝图创建规则，工程师编写蓝图

| <span class="sr-only">详情</span> | 查看者 | 操作员 | 管理员 |
|---|---|---|---|
| 查看 Blueprint（`blueprints.read`） | 是 | 是 | 是 |
| 用某个 Blueprint 创建规则，升级规则（`blueprints.apply`） | 否 | 是 | 是 |
| 编写、编辑、复制、删除 Blueprint（`blueprints.write`） | 否 | 否 | 是 |

operator 可以创建规则，因为规则做什么，是工程师在蓝图里决定的。选择它监视哪台泵，恰好就是 operator 一整天都在做的判断。危险的部分，也就是规则对什么下命令，在编写蓝图时，就由持有 `blueprints.write` 的人决定了。之后删除或手工编辑规则，仍然是 `automations.write`，属于 admin。

任何规则所依据的蓝图，删除时都会被拒绝，拒绝的提示会列出这些规则。请先删除它们。内置蓝图不能编辑或删除。

## 智能体先预览，再创建规则

智能体可以使用 `list_blueprints`、`preview_blueprint` 和 `instantiate_blueprint`，还有 `upgrade_blueprint_automation`、`create_blueprint`、`update_blueprint` 和 `delete_blueprint`。它找到合适的蓝图，确定输入，展示规则会做什么，然后创建它。它走的是界面所用的同一条路径，带着同样的输入检查。日志簿里会记着这个智能体的名字。

规则是一条长期有效的指令，每次触发器触发都会给设备下命令，所以预览先行。规则之后做的每一次写入，都要遇到 Safe writes。见[智能体访问](/zh-hans/iot/mcp/#蓝图)。

## 蓝图及其规则存放在哪里

* 工厂编写的**蓝图**在 `blueprints` 表里。内置的在二进制里，不会被存储。
* **由蓝图生成的规则**是 `automations` 里的一行，和其他规则一样。它带有 `blueprint_id`、`blueprint_version` 和 `blueprint_inputs`，说明它来自哪里。`GET /api/automations` 把它们返回为 `blueprintId`、`blueprintVersion` 和 `blueprintInputs`。
* **每一次变更**都会连同操作人记在系统日志和日志簿里：
  * *blueprint created*。
  * *blueprint saved, now version 2*。
  * *automation made from blueprint motor_running_too_long version 1*。
  * *automation upgraded from blueprint pump_watch version 1 to 2*。
  * *blueprint deleted*。
* **备份**同时包含蓝图和每条规则的版本固定信息，所以恢复出来的工厂，提供的升级与原来完全一样。在蓝图出现之前做的备份，会把每条规则恢复为手工编写的。
* 蓝图已经不在的规则，会原样继续运行，比如后来的版本去掉了一份内置蓝图，只是没有可以升级到的目标。
