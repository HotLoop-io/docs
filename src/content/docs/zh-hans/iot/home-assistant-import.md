---
title: "导入 Home Assistant 备份"
description: "上传备份，阅读计划，确认。自动化、脚本和场景变成 HotLoop 的规则和脚本，每台设备都匹配到一个实体。"
---

把你建好的家带过来。上传 Home Assistant 做的备份，读一读 HotLoop 会怎样处理它，然后确认。你的自动化、脚本和场景会成为 HotLoop 的规则和脚本。Home Assistant 认识的每台设备都会匹配到 HotLoop 已有的对应实体。

这只是读取一个文件。备份里没有任何东西会运行。HotLoop 只保留它需要的几个配置文件。recorder 数据库和备份里的媒体在文件流过时被跳过。

## 流程

1. 在 Home Assistant 中创建备份（设置、系统、备份），并下载 `.tar`。带密码的备份也可以：请把密码准备好。
2. 无需先做任何事。备份中写明了 Home Assistant 是如何连接到它的设备的，导入会建立同样的连接（见下文“Home Assistant 曾连接的设备”）。通过桥接器加入的设备，或没有任何 HotLoop 驱动能识别的设备，会连同接入方法一起列出（[MQTT 发现](/zh-hans/iot/mqtt-discovery/)、[Shelly 设备](/zh-hans/iot/shelly/)、[ONVIF 摄像机](/zh-hans/iot/onvif/)）。
3. 在 HotLoop 中打开 Automation rules 或 Procedures，选择 Import from Home Assistant。选取 `.tar`，如果有密码就输入。通过 API 则是 `POST /api/import/home-assistant`，把 `.tar` 作为请求体（[HTTP API](/zh-hans/iot/api/)）。不会创建任何内容。你会得到一份计划和一个令牌。
4. 阅读计划。每条规则、脚本和场景都会说明将如何处理。每一个可以创建的项目都有一个已勾选的复选框。
5. 取消勾选想排除的项目并确认。通过 API 则是 `POST /api/import/home-assistant/{token}`，用 `skip` 达到同样的效果。

第一次导入之后，MQTT 代理后面的设备会自己报到，所以请把同一个备份再导入第二次：所有在等它们的规则都会变成就绪状态。每次添加设备，都可以再导入一次。第二次导入会替换第一次创建的内容，并且不去动任何人手写的内容。

## Home Assistant 曾连接的设备

Home Assistant 在备份中（`.storage/core.config_entries`）保存了它设置过的每个集成，以及它使用的地址和登录信息。对于 HotLoop 有驱动的那些，计划会列出一个要建立的连接，确认后就会建立：

| Home Assistant 集成 | 在 HotLoop 中 |
|---|---|
| MQTT | HotLoop 为发现而监听的代理（[MQTT 发现](/zh-hans/iot/mqtt-discovery/)），id 为 `ha-<host>`（点号换成短横线），使用相同的登录信息和发现前缀，Home Assistant 用过 TLS 的话也用 TLS，它公告的每台设备都会自行建立 |
| Shelly | 位于同一地址的 `shelly` 设备，如果有密码也一并带上（[Shelly 设备](/zh-hans/iot/shelly/)） |
| ONVIF | 位于同一地址的 `onvif` 设备，连同用户名和密码（[ONVIF 摄像机](/zh-hans/iot/onvif/)） |

每个登录信息在保存前都会用 HotLoop 的密钥封存，不会出现在任何计划或 API 响应中，也从不写入日志。没有密钥的 HotLoop 不会建立带登录信息的连接：计划会说明这一点以及要设置什么（`HOTLOOP_SECRET_KEY_FILE`）。HotLoop 已有的连接（同一个代理，或同一个地址）保持原样。连接最先建立，在规则之前。

HotLoop 只有在代理后面的设备自己报到之后才认识它们，这发生在连接建立之后。所以第二次导入会让等待中的规则变成就绪：它按 Home Assistant 给每个实体的 `unique_id` 来匹配，而设备会再次公告这个 id。Shelly 或摄像机会成为设备，它的标签在第一次轮询时出现。监视它们某个实体的规则，会匹配到实体 id 相同的 HotLoop 实体，计划会列出每个无法匹配的实体，以及该怎么办。

HotLoop 没有驱动的集成（ESPHome 自有协议、Hue、Zigbee、Z-Wave 以及没有桥接器的 Matter）和以前一样列出，并附上接入方法。

## 设备如何匹配

Home Assistant 的注册表给每个实体一个 `unique_id`。向 HotLoop 代理自我通告的设备带着同样的值。所以 HotLoop 先按它匹配，其次按相同的 `entity_id`。在 Home Assistant 里监视 `light.kitchen` 的规则，现在监视的是 HotLoop 对那盏灯所用的名称。

没有匹配的实体会连同处理办法一起列出。通过 MQTT 把设备接进来，或按地址添加 Shelly 或摄像机。对 Zigbee、Z-Wave、Matter 或 Thread 设备，请用它的 MQTT 桥接。也就是 Zigbee2MQTT、Z-Wave JS UI 或 Matter 桥接。

## 能转换的内容

| 备份中 | 在 HotLoop 中 |
|---|---|
| `automations.yaml` | 一条规则，id 为 `ha_<id>`，描述以 "Imported from Home Assistant" 开头 |
| `scripts.yaml` | 一个同 id 的脚本 |
| `scenes.yaml` | 一个脚本 `scene_<name>`，把每个实体设为场景所记录的值。打开该场景的规则会调用它 |
| 区域注册表 | 设备树上的一个区域，以及 Home Assistant 放在其中的设备，被放到那里 |
| 实体与设备注册表 | 匹配关系，以及“关闭厨房灯”这类动作展开到的区域 |

触发器：状态（带 `from`、`to` 和 `for`）、数值状态（一个限值，作为越过）、时钟时间。还有时间模式（小时和分钟）、带偏移的日出日落、Home Assistant 启动、MQTT 主题和 Webhook。

条件：状态、数值状态、一天中的时间和星期几、模板，以及它们的 `and`、`or` 和 `not`。

动作：对实体的服务调用，或对该域某区域内实体的调用。`homeassistant.turn_on`、`turn_off` 和 `toggle` 调用也可以用。按名称调用脚本也可以。`script.turn_on` 和 `scene.turn_on` 同样可以。延时和序列中间的条件也可以。调用需要 HotLoop 中该域的实体具备的服务。

## 名称和数据采用 HotLoop 的

Home Assistant 和 HotLoop 对某些服务及其数据的写法不同。每次调用在执行前都会被精确地转换。`cover.open_cover` 是 `cover.open`。`cover.set_cover_position` 是 `cover.set_position`。阀门服务同理。灯的亮度采用 HotLoop 的 0 到 100。`brightness_pct` 原样使用，`brightness`（0 到 255）换算并四舍五入。HotLoop 的服务没有对应字段的数据（颜色、色温、渐变）会让规则被拒绝。它们会改变灯的行为。场景是唯一把它们省略的地方。场景仍会设置亮度和开关。计划的 `notes` 会说明它没有设置哪些颜色。

## 区域

备份中的每个区域都会成为 HotLoop 设备树上的一个区域。Home Assistant 放在其中的设备在进入 HotLoop 后会被放到那里。家庭包（[家庭包](/zh-hans/iot/home-pack/)）会为每个区域生成一个仪表板。HotLoop 里已有的同名区域会被并入，而不是重复创建。已经有人放置过的设备，或跟随有人放置过的设备的设备，保持原位。暂时没有任何内容的区域也会创建，计划里会说明。设备到位后请再导入一次。

## 模板

写成单个 `{{ expression }}` 的条件或值，会在规则运行时计算。它使用 HotLoop 的表达式语言。导入器会读取：

- `states('light.kitchen')` 和 `is_state('light.kitchen', 'on')`（也可带状态列表）。另外还有 `has_value(...)`、`state_attr(...)`、`is_state_attr(...)` 和 `states.light.kitchen.state`
- `now()` 及其 `.hour`、`.minute`、`.day`、`.month`、`.year`、`.weekday()` 和 `.isoweekday()`
- `trigger.entity_id`、`trigger.to_state.state` 和 `trigger.from_state.state`
- `and`、`or`、`not`、比较、`in`、`not in`、`is none`、算术、`~` 和 `x if y else z`
- 过滤器 `float`（可带默认值）、`int`、`round`、`abs`、`lower`、`upper`、`string` 和 `length`

模板里的每个实体都是明文写出的。计划能说明每一个变成了哪个 HotLoop 实体。服务调用中的值可以整体就是一个模板（`brightness: "{{ states('sensor.lux') | int }}"`）。它会在该步骤运行时计算。

## Choose、if 和 repeat

HotLoop 的序列从上到下运行，所以分支是用它已有的东西构建的。条件在该步骤中只计算一次，顺序与 Home Assistant 计算它们的顺序相同。每个分支变成一个各自的小脚本，`<rule>_b1`、`<rule>_b2`。该步骤依次调用每一个并等待它。只有被选中的分支会被告知运行。如果某个分支改变了之后某个条件所读取的内容，它就不能再选第二个分支。这些脚本随规则一起创建，带有导入的标记。下一次导入会把它们与其他所有内容一起替换。

带次数的 `repeat` 会按次数展开，最多 20 次。

## 地理围栏

到达某个地理围栏，就是此人的状态变成该围栏。离开则是状态从该围栏变为别的（[在场信息与家庭](/zh-hans/iot/presence/)）。HotLoop 中的人处于包含其手机的最小围栏内。走进另一个围栏之内的围栏的人，按这种读法已经离开了较大的那个。计划里会说明。HotLoop 里还没有的围栏会让规则等待。

## 它不会猜的内容

只要有一件事 HotLoop 无法准确表达，就会拒绝整个条目，并在计划里指出。一条控制设备的规则可能只带着一半步骤到来。它可能带着一个触发对象与原来不同的触发器到来。它会运行并做错事，这比不来还糟。

所以下面这些会在计划里标为 `unsupported` 并写明原因。不是单个表达式的 Jinja 模板不支持。`choose` 和 `if` 会作为分支辅助脚本过来。带 1 到 20 的整数 `count` 的 `repeat` 会按该次数展开。带 `while`、`until` 或 `for_each` 的 `repeat` 不支持。模板次数、1 到 20 以外的次数以及 `repeat.index` 也不支持。嵌套超过脚本深度上限的 `choose` 或 `if` 会被拒绝。分支内的普通 `condition`，或不使运行失败的 `stop`，会被拒绝。`parallel` 和 `wait_for_trigger` 不支持。没有超时的 `wait_template` 不支持。属性触发器不在其内，设备、区域、事件、日历和模板触发器也不在其内。设备和标签目标同样不在其内。触发器或条件上导入器不读取的任何键都不在其内。像 `weekday` 这样的键会改变触发器的含义。

还有三种状态：

- **waiting**：能转换，但引用了 HotLoop 还没有的实体。添加设备后再导入一次。
- **exists**：HotLoop 里有一条同 id 的规则或脚本，不是导入创建的。它是你的，保持原样。
- **ready**：准确，所有实体都已找到。确认后即创建。

规则到达时是启用的，除非 Home Assistant 里它是关闭的。有几处差异不会中止导入，计划会在 `notes` 里说明。HotLoop 的状态触发器跟随状态而不是属性。计划任务按整分钟运行。Webhook 位于 HotLoop 的 `/api/webhook/<id>`。

## 受保护的备份

用密码创建的备份是加密的。HotLoop 用该密码读取。它支持 SecureTar 版本 1、2 和 3，即 Home Assistant 写出过的所有备份。把密码和文件一起发送。对话框里有对应字段。通过 API 则是 `X-Backup-Password` 请求头。密码用来打开文件，不会保存到任何地方。错误的密码会在读取任何内容之前被明确拒绝。

## 权限

创建规则需要 `automations.write`，创建脚本需要 `scripts.write`。导入两者都要，所以由管理员来做。每条规则和脚本都经过与人工保存相同的检查。规则先被编译。它写入的内容像其他规则一样经过写入门。

计划为上传的人保留 30 分钟，只能使用一次。
