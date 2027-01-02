---
title: "导入 Home Assistant 备份"
description: "上传备份，阅读计划，确认。自动化、脚本和场景变成 HotLoop 的规则和脚本，每台设备都匹配到一个实体。"
---

您已经做好了一整个家的自动化、脚本和场景，它们无需重建就能过来。上传 Home Assistant 做的备份，读一读 HotLoop 会怎么处理，然后确认。您的自动化、脚本和场景会作为 HotLoop 的规则和脚本到达。Home Assistant 认识的每台设备，都会与 HotLoop 已有的对应实体匹配。

导入只是读取一个文件，所以备份里的任何东西都不会运行。HotLoop 只保留它需要的少数几个配置文件。文件流过时，记录器数据库和媒体会被跳过。

## 五步导入备份并确认方案

1. 在 Home Assistant 里做一次备份（Settings、System、Backups），并下载 `.tar`。带密码的备份没有问题，请把密码备在手边。
2. 无需先做任何事。备份中写明了 Home Assistant 是如何连接到它的设备的，导入会建立同样的连接（见下文“Home Assistant 曾连接的设备”）。通过桥接器加入的设备，或没有任何 HotLoop 驱动能识别的设备，会连同接入方法一起列出（[MQTT 发现](/zh-hans/iot/mqtt-discovery/)、[Shelly 设备](/zh-hans/iot/shelly/)、[ONVIF 摄像机](/zh-hans/iot/onvif/)）。
3. 在 HotLoop 里，打开 Automation rules 或 Procedures，选择 Import from Home Assistant。选中 `.tar`，如果有密码，就输入密码。通过 API 是 `POST /api/import/home-assistant`，以 `.tar` 作为请求体（[HTTP API](/zh-hans/iot/api/)）。此时还没有创建任何东西，您会得到一个方案和一个令牌。
4. 阅读计划。每条规则、脚本和场景都会说明将如何处理。每一个可以创建的项目都有一个已勾选的复选框。
5. 取消勾选您想排除的内容，然后确认。通过 API 是 `POST /api/import/home-assistant/{token}`，用 `skip` 来做同样的事。

第一次导入之后，MQTT 代理背后的设备会自报家门。把同一份备份再导入一次，所有等待它们的规则都会以就绪状态出现。每添加一台设备，都可以再导入一次。第二次导入会替换第一次创建的内容，并且不碰任何人手工写的东西。

## Home Assistant 连接的设备也一起过来

Home Assistant 在备份里保存着它设置过的每一个集成（`.storage/core.config_entries`），也保存着它用过的地址和登录信息。对 HotLoop 有驱动的那些，方案会列出要建立的连接，确认之后就会建立：

| Home Assistant 集成 | 在 HotLoop 中 |
|---|---|
| MQTT | HotLoop 为发现而监听的代理（[MQTT 发现](/zh-hans/iot/mqtt-discovery/)），id 为 `ha-<host>`（点号换成短横线），使用相同的登录信息和发现前缀，Home Assistant 用过 TLS 的话也用 TLS，它公告的每台设备都会自行建立 |
| Shelly | 位于同一地址的 `shelly` 设备，如果有密码也一并带上（[Shelly 设备](/zh-hans/iot/shelly/)） |
| ONVIF | 位于同一地址的 `onvif` 设备，连同用户名和密码（[ONVIF 摄像机](/zh-hans/iot/onvif/)） |

每个登录信息在存储之前，都用 HotLoop 的密钥封存。它不会出现在任何方案或 API 的答复里，也绝不会写进日志。没有密钥的 HotLoop 不会建立带登录信息的连接。方案会说明这一点，并说明要设置什么（`HOTLOOP_SECRET_KEY_FILE`）。HotLoop 已经有的连接，到同一个代理或同一个地址的，保持原样。连接在规则之前建立。

代理背后的设备，要等它们自报家门之后，HotLoop 才知道。这发生在连接建立之后，这就是为什么第二次导入会让等待中的规则变为就绪。它用 Home Assistant 给每个实体的 `unique_id` 来匹配，设备会再次宣告它。Shelly 或摄像头会成为设备，它的变量在第一次轮询时出现。监视它们某个实体的规则，会与具有相同实体 id 的 HotLoop 实体匹配。方案会列出每一个没有匹配上的实体，以及该怎么办。

HotLoop 没有驱动的集成（ESPHome 自有协议、Hue、Zigbee、Z-Wave 以及没有桥接器的 Matter）和以前一样列出，并附上接入方法。

## 每台设备都先按 unique_id 匹配

Home Assistant 的注册表给每个实体一个 `unique_id`。向 HotLoop 的代理自报家门的设备，带着同一个。HotLoop 先按它匹配，再按相同的 `entity_id` 匹配。在 Home Assistant 里监视 `light.kitchen` 的规则，现在监视的是 HotLoop 对这盏灯的称呼。

没有匹配的实体会连同该怎么办一起列出。您可以：

* 通过 MQTT 把设备带进来。
* 按地址添加 Shelly 或摄像头。
* 对于 Zigbee、Z-Wave、Matter 或 Thread 设备，通过它的 MQTT 桥接加入。这些桥接是 Zigbee2MQTT、Z-Wave JS UI 和 Matter 桥接。

## 规则、脚本、场景和区域连同它们的触发器和动作一起过来

| 备份中 | 在 HotLoop 中 |
|---|---|
| `automations.yaml` | 一条规则，id 为 `ha_<id>`，描述以 "Imported from Home Assistant" 开头 |
| `scripts.yaml` | 一个同 id 的脚本 |
| `scenes.yaml` | 一个脚本 `scene_<name>`，把每个实体设为场景所记录的值。打开该场景的规则会调用它 |
| 区域注册表 | 设备树上的一个区域，以及 Home Assistant 放在其中的设备，被放到那里 |
| 实体与设备注册表 | 匹配关系，以及“关闭厨房灯”这类动作展开到的区域 |

过来的触发器有：

* 状态，带 `from`、`to` 和 `for`。
* 对属性的状态触发器（`attribute`，带 `from` 和 `to`）。
* 数值状态，带一个限值，作为越过。
* 钟点时间，以及时间模式（小时和分钟）。
* 太阳，带偏移。
* 某人到达或离开一个区域。
* Home Assistant 启动、一个 MQTT 主题，以及一个 Webhook。

过来的条件有状态、数值状态、一天中的时间和星期几，以及模板。这些条件的 `and`、`or` 和 `not` 也会过来。

过来的动作有：

* 对实体，或者对某个区域里该域的实体的服务调用。
* 通过 `homeassistant.turn_on`、`turn_off` 和 `toggle` 的调用。
* `script.turn_on`，以及按名称调用脚本。
* `scene.turn_on`。
* 延时。
* 序列中间的一个条件。
* `choose` 和 `if`。
* 带次数的 `repeat`。
* 带超时的 `wait_template`。
* `stop`。

这个调用需要 HotLoop 中该域的实体所具有的服务。

## 名称和数据以 HotLoop 为准，所以每次调用都被精确地转换

Home Assistant 和 HotLoop 对某些服务及其数据的写法不同。每次调用在发出之前，都会被精确地转换：

* `cover.open_cover` 是 `cover.open`。
* `cover.set_cover_position` 是 `cover.set_position`。
* 阀门的服务遵循同样的模式。
* 灯的亮度在 HotLoop 里是 0 到 100。它从 `brightness_pct` 原样而来，从 `brightness`（0 到 255）换算并取整而来。

HotLoop 的服务没有对应字段的数据，会让规则被拒绝，因为它会改变灯的行为。颜色、色温和渐变就是例子。场景是唯一把它略去的地方：场景仍然设定亮度和开或关。方案的 `notes` 会说明它没有设定哪些颜色。

## 区域落到设备树上

备份里的每个区域，都会成为 HotLoop 设备树上的一个区域。Home Assistant 放在其中的设备，在进入 HotLoop 之后就被放到那里。家用包（[家用包](/zh-hans/iot/home-pack/)）为每个区域构建一个仪表板。HotLoop 已有的同名区域会被合并，而不是重复创建。已经有人放置过的设备，或者跟随有人放置过的设备的那些，留在原处。还没有任何内容的区域也会创建，方案会说明。设备进来之后，请再导入一次。

## 模板以表达式的形式过来

HotLoop 在规则运行时，计算写成一个 `{{ expression }}` 的条件或值。它使用自己的表达式语言。导入器能读取：

* `states('light.kitchen')`，以及带状态列表的 `is_state('light.kitchen', 'on')`。
* `has_value(...)`、`state_attr(...)`、`is_state_attr(...)` 和 `states.light.kitchen.state`。
* `now()`，以及 `.hour`、`.minute`、`.day`、`.month`、`.year`、`.weekday()` 和 `.isoweekday()`。
* `trigger.entity_id`、`trigger.to_state.state` 和 `trigger.from_state.state`。
* `and`、`or`、`not`、比较、`in`、`not in`、`is none`、算术、`~` 和 `x if y else z`。
* 过滤器 `float`（带默认值）、`int`、`round`、`abs`、`lower`、`upper`、`string` 和 `length`。

模板里的每个实体都以原名出现。这样，方案就能说明每一个变成了哪个 HotLoop 实体。服务调用里整个是一个模板的值，在这一步运行时计算。例如 `brightness: "{{ states('sensor.lux') | int }}"`。

## choose、if 和 repeat 变成小脚本

HotLoop 的序列从上到下运行，所以分支是用它已有的东西构造的。条件在这一步只计算一次，按 Home Assistant 计算它们的顺序。每个分支成为它自己的小脚本，`<rule>_b1`、`<rule>_b2`。这一步调用每一个并等待它，只通知被选中的分支开始。一个会改变后面条件所读内容的分支，不能选出第二个分支。这些脚本随规则一起创建，带着导入的标记。下一次导入会把它们与其他所有东西一起替换。

带次数的 `repeat` 会按次数展开，最多 20 次。

## 到达和离开区域

到达一个区域，就是这个人的状态变成该区域。离开，就是状态从它变走（[在家状态与家庭成员](/zh-hans/iot/presence/)）。HotLoop 的人位于包含手机的最小区域里。所以一个走进另一个区域内部的区域的人，按这种读法，就已经离开了较大的那个区域。方案会说明这一点。HotLoop 还没有的区域，会让规则等待。

## 它不会猜的内容

只要有一件事 HotLoop 不能准确表达，整个条目就会被拒绝，方案会点出那一件事。一条给设备下命令的规则，如果只带着一半步骤到达，就会运行，并做错事。一个触发在别的东西上、而不是它原本触发的东西上的触发器，也是如此。这比不到达更糟。

下面这些是 `unsupported`，方案里有原因：

* 不是单个表达式的模板。
* 使用了上述清单之外的函数、过滤器或变量的模板。
* `choose` 或 `if` 里面的 `condition` 或 `stop`（让运行失败的除外）。Home Assistant 会在那里结束整个运行，而分支是只会结束它自己的脚本。
* 带 `while`、`until` 或 `for_each` 的 `repeat`。
* 带模板化 `count`、1 到 20 之外的次数，或 `repeat.index` 的 `repeat`。
* 嵌套超过脚本深度限制的 `choose` 或 `if`。
* `parallel` 和 `wait_for_trigger`。
* 没有超时的 `wait_template`。
* 带保持时间的属性触发器。
* 设备、事件、日历和模板触发器。
* 设备和标签目标。
* 触发器或条件上导入器不读取的任何键。像 `weekday` 这样的键，会改变触发器的含义。

还有三种状态：

* **waiting**：可以转换，但它点名了一个 HotLoop 还没有的实体。添加设备，然后再导入一次。
* **exists**：HotLoop 里有一条 id 相同、并非由导入创建的规则或脚本。它是您的，保持原样。
* **ready**：精确，每个实体都找到了。确认后就会创建。

规则到达时是启用的，除非它在 Home Assistant 里是关闭的。有几处不同，不会中止导入，方案会在 `notes` 里说明：

* 不带 `attribute` 的状态触发器，跟随的是状态，而不是属性。
* 时间表按分钟运行。
* Webhook 位于 HotLoop 的 `/api/webhook/<id>`。

## 受保护的备份用您发送的密码打开

带密码做的备份是加密的，HotLoop 用那个密码读取它。它能读取 SecureTar 的第 1、2、3 版，也就是 Home Assistant 写过的每一种备份。把密码和文件一起发送。对话框里有一个字段，通过 API 则是 `X-Backup-Password` 请求头。密码用来打开文件，不会保存在任何地方。错误的密码会在读取任何内容之前，明确地被拒绝。

## 权限：导入属于 admin

创建规则需要 `automations.write`，创建脚本需要 `scripts.write`。导入两者都需要，所以它属于 admin。每条规则和脚本，都经过与人保存的规则和脚本相同的检查。规则先被编译，它所写入的内容，和其他任何规则一样经过写入门。

方案为上传它的人保留 30 分钟，并且只使用一次。
