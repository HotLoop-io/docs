---
title: "MQTT 发现"
description: "把 ESPHome、Zigbee2MQTT、Tasmota 或 Shelly 指向代理，设备就会出现，在 admin 接受并逐点启用之前一律只读。"
---

:::note[也涵盖即将推出的内容]
本页也涉及一些比最新版本 HotLoop core 4.33.1 更新的内容，其中一部分可能不在您已安装的版本里。具体改了什么，请看[发布说明](/zh-hans/releases/)。
:::

把设备指向 HotLoop 的代理，它就会出现。它的传感器会读数，它的开关会显示状态，它的实体带有它声明的名称、单位和类别。没有人需要手敲变量列表。

发现功能从不自己下发命令。它创建的每个点都是只读的，直到管理员接受该设备为止。之后由管理员逐个手动启用这些点，并核对命令将发往的确切主题。设备自己宣告，只是在告诉您它是什么，这很有用，但并不因此获得切换您工厂里一个继电器的权利。

这是工厂的规则，也是默认设置。住宅是唯一把它反过来的地方：参见[家庭配置](#家庭配置)。

## 家庭配置

家庭安装（chart 中的 `profile: home`，`HOTLOOP_PROFILE=home`）不遵循上面的规则。它会接受找到的每一台设备，并启用每一个能接收命令的点，包括门锁和门，同时打开写入（那里 `HOTLOOP_ALLOW_WRITES` 默认为 true；明确设为 false 的部署保持 false）。

原因。这条规则适用于工厂里有人知道设备哪个点会推动钢材的地方。在住宅里，插上灯的人，就是会对每台设备的每个点点击接受并启用的人，而一个必须先找到某个界面才能让“关灯”生效的房主，并没有得到一个家。所以家庭安装控制它找到的每一台设备。

具体做法如下：

- 每个已经成为设备的被发现设备（带有 `autoCreate` 的来源，内置代理就是），会在首次公告后的几秒内，以执行者 `home profile` 的身份被接受。
- 具有命令主题的组件的每个点都会被启用，调用的存储接口与标签编辑器相同，并出现它的控制实体。没有命令主题的传感器没有可启用的内容，保持只读。
- 每个标签只启用一次。被人关掉的点保持关闭，人自己接受的设备则交给那个人处理。
- 每一项都会在设备上记一行审计，“home profile armed N point(s)”，写入本身也经过同一个写入门，使用与其他写入相同的范围检查和审计。

不变的是：工厂、Edge 设备，以及所有没有该配置文件的安装，都保持上面的规则，也保持 `safety.allowWrites: false`。一个人被允许下什么命令，仍然由 HotLoop 的角色决定。孩子照样开不了门锁，因为这个角色只包含 `light`、`fan` 和 `switch`（[身份验证与用户](/zh-hans/iot/authentication/)）。配置文件负责启用这些点，谁能使用它们，则由这个人的角色决定。

## 哪些设备会自行宣告

这种格式使用形如 `homeassistant/sensor/kitchen/power/config` 的主题，名称里带着定义它的项目的名字。HotLoop 支持它，只是因为各厂商都在发布这种格式，两者的关系仅此而已。

| 发布方 | 如何到达这里 | 我们用什么来测试 |
|---|---|---|
| **ESPHome**（它的 `mqtt:` 组件） | 按组件，默认开启，retained | 真实节点的录制输出（见下文） |
| **Zigbee2MQTT** | 按组件，几乎处处用模板 | 真实安装的录制输出 |
| **Tasmota** | 它自己的格式，见下文 | 九台真实设备的录制输出 |
| **Shelly**（Gen2、Gen3、Gen4） | 完全没有声明；从它发布的状态中学习，见下文 | 十五组真实消息的录制输出和厂商文档 |
| 其他任何发布这种格式的设备 | 同上 | 格式本身的规则 |

ESPHome 与 Zigbee2MQTT 一样，以真实节点的录制内容为准。

这些录制内容是某个真实安装发布的消息。由运行它的人抓取，并记下发布方、版本和设备，除了 JSON 的空白字符之外没有改动任何内容。

## Tasmota

当前的 Tasmota 不再发布 `homeassistant/` 格式，因为它的文档说该格式已从所有构建中移除。它以 retained 方式发布的，是它自己的格式：

- `tasmota/discovery/<MAC>/config`：设备本身（它的主题、完整主题模式、继电器和灯、开与关的词、遗嘱词）；
- `tasmota/discovery/<MAC>/sensors`：它的传感器当时读到的内容。

这两种都由 Tasmota 的 `xdrv_12_discovery.ino` 里的 `TasDiscovery` 写出（读自 arendst/Tasmota `development` 5c295fb，2026-10-12）。HotLoop 把两者转成与其他发布方相同的组件。此后的一切都是同一条代码路径：Discovered 画面、接受、启用、Safe writes 和读取。MAC 就是设备的身份。同时以 `homeassistant/` 格式宣告的设备（带 SetOption19 的旧固件）仍是同一台设备。

| Tasmota 说 | HotLoop 创建 |
|---|---|
| 一个继电器（`rl` 1） | 一个开关：读取 `stat/<topic>/POWER`（有多个时为 `POWER1`、`POWER2` 等），用设备自己的开和关的词；用 ON 或 OFF 向 `cmnd/<topic>/POWER[n]` 发命令 |
| 一盏灯（`rl` 2） | 一盏灯：开和关方式相同。有一个调光器时，它的亮度是 `tele/<topic>/STATE` 的 `Dimmer` 键，0 到 100，用 `cmnd/<topic>/Dimmer` 设置 |
| 传感器消息中的每个数字 | 各自一个传感器，按路径（`ENERGY` `Power`、`SCD40` `CarbonDioxide`）从 `tele/<topic>/SENSOR` 读取，使用 Tasmota 赋予该名称的单位和类别。三相电表的数组是每相一个传感器 |
| 它的遗嘱 | 可用性：`tele/<topic>/LWT`，用设备自己的 Online 和 Offline 词 |

主题的构造方式与 Tasmota 相同：把完整主题里的 `%prefix%` 和 `%topic%` 填上。设备的主人改过完整主题的，就在它实际使用的主题上读取和发命令。例如 `tasmota/35D7A0/%prefix%/` 和 `bi/test/%topic%/%prefix%`。

HotLoop 会在来源的问题列表里说明它不读取什么，绝不沉默带过。这包括卷帘、开关输入、按钮、iFan 和摄像头，也包括彩色灯的颜色，以及带多盏灯的设备的亮度。录制数据中没有任何一项显示出它们在工作，所以这里不声称能读取它们。

**主动询问。**Tasmota 在继电器变化时报告它，并每五分钟报告一次全部状态。所以开始读取一台设备时，HotLoop 会向 `cmnd/<topic>/POWER` 发一条空消息。Tasmota 以每个继电器的状态作答，不会让任何东西动作。没有这一步，没有变化过的设备在 HotLoop 启动后最多五分钟内读为未知。消息是空的，发往以 `POWER` 结尾的主题。只监听的来源什么都不发送。

**灯的亮度**随 Tasmota 的遥测到达，每五分钟一次，除非设备的 `TelePeriod` 更短。它不会在变化的瞬间到达。开和关则立即到达。

**在每个代理上**，这种格式有一个开关（在代理上的 `tasmota`，位于设置、MQTT）。现在新增的代理默认开启，内置代理则始终开启。已经存在的代理保持原样继续监听，所以在有人开启之前它是关闭的。关闭意味着 HotLoop 在那里连 `tasmota/discovery/#` 都不订阅。

配置和其他内容一样不被信任。遇到下面任何一种情况，HotLoop 都会说明原因并拒绝，不创建任何东西：

- 发布时使用的 MAC 与消息中声称的 MAC 不一致；
- 完整主题里没有 `%topic%`，或带有通配符；
- 主题里带有斜杠；
- 表示开的词里带有引号；
- 不认识的版本。

 带引号的传感器名称绝不会进入模板。

**用什么测试过。** 九台设备的真实消息，从 Tasmota 自己的控制台捕获：

| 录制 | 设备 | 来源 |
|---|---|---|
| esp32-8relay-13.4.0 | ESP32 板，8 个继电器，Tasmota 13.4.0 | github.com/arendst/Tasmota/issues/20953 |
| esp32-zigbee-gateway-reboots-15.3.0.1 | 无继电器的 ESP32，三次启动 | github.com/arendst/Tasmota/issues/24487 |
| esp8266-sps30-scd40-airsensor-14.1.0 | CO2 和颗粒物传感器，14.1.0 | github.com/arendst/Tasmota/issues/24780 |
| esp8266-sps30-scd40-airsensor-15.4.0-invalid-json | 同一台设备在 15.4.0 上，其固件发布了末尾带逗号的 JSON | 同一个问题 |
| nous-a1t-energy-plug-14.5.0 | 带电能计量的 NOUS A1T 插座 | github.com/arendst/Tasmota/issues/23094 |
| olimex-esp32-poe-counter-custom-fulltopic-14.5.0 | 计数器和一台三相电表，完整主题已修改 | github.com/arendst/Tasmota/issues/23775 |
| shelly-dimmer2-15.3.0.3 | 运行 Tasmota 的 Shelly Dimmer 2 | github.com/arendst/Tasmota/issues/24560 |
| tuyamcu-energy-meter-custom-fulltopic-14.5.0 | TuyaMCU 电能表，完整主题已修改 | github.com/arendst/Tasmota/issues/23165 |
| wemos-2relay-15.1.0.1 | 两个继电器，来自 Tasmota 作者自己的控制台日志 | github.com/arendst/Tasmota/issues/24006 |

目前，这些功能是对真实设备的录制输出做的验证。录制里缺了两样东西。一是亮度，因为调光器自己的 `tele/STATE` 行在原始日志里是乱码。它的 `Dimmer` 键在同一份录制的 `STATUS11` 里，而 Tasmota 用同一个函数生成两者。二是电源查询得到回应：录制里有来自 Tasmota 控制台的提问和回答，但没有 HotLoop 发起提问的部分，所以这一步在这里没有得到验证。

## Shelly

Shelly Gen2、Gen3 或 Gen4 不发出任何公告，没有配置主题可等。开启 MQTT 和状态通知后，设备每次变化都会把各组件的完整状态发布到 `<prefix>/status/<component>`。组件有 `switch:0`、`cover:0`、`light:0`、`input:0` 和虚拟的 `boolean:200`。它的遗嘱消息发布在 `<prefix>/online`。所以 HotLoop 根据设备自己说的话来认识它：它发布过的组件、每个组件携带过的字段，以及来自 `sys` 状态的 MAC。前缀默认是设备的 ID（`shellyplus2pm-485519968144`），也就是它的型号加 MAC。使用默认前缀的设备不必等 `sys`。使用人工输入前缀（`ShellyLichtGarten`）的设备，必须先发布 `sys`。在此之前 HotLoop 无法把它和其他设备区分开，所以来源的问题列表里会点出它，HotLoop 不创建任何东西。

学到的内容按前缀保存，只增不减。安静下来的组件并没有被移除，内容比上一次少的状态也不会拿走任何东西。所以重启不会让设备丢失部件。之后的一切，都和其他所有发布者走的路径相同：Discovered 界面、批准、逐点启用、Safe writes，以及读取。

| Shelly 说 | HotLoop 创建 |
|---|---|
| 带 `output` 的 `switch:n` | 一个开关：从 `<prefix>/status/switch:n` 读取 `output`；用 `on` 或 `off` 向 `<prefix>/command/switch:n` 发命令 |
| `light:n` | 同样的一盏灯，用 `set,true` 和 `set,false`；状态里带 `brightness` 时，一个 0 到 100 的亮度，以 `set,true,<level>` 发送 |
| `cover:n` | 一个遮蔽器：读取 `state`（open、closed、opening、closing、stopped），并发送 `open`、`close` 和 `stop`。说出 `pos_control` 的遮蔽器是已校准的，所以它还读取 `current_pos`，并接收 `pos,<n>`；没有的只能打开和关闭 |
| switch、light 或 cover 上的 `apower`、`voltage`、`current`、`freq`、`pf`、`aenergy.total`、`temperature.tC` | 各自一个传感器，单位为 W、V、A、Hz、Wh 和摄氏度，类别取自 Shelly 文档 |
| `input:n` | 其 `state` 的一个二进制传感器 |
| `devicepower:n`、`voltmeter:n`、`illuminance:n`、`presencezone:n` | 电池、外部电源、电压、光照水平、人员存在和物体数量的传感器与二进制传感器 |
| `boolean:n`、`number:n`、`enum:n`（虚拟组件） | 只读传感器。设置虚拟组件是 RPC 调用，这里不做，并且每一个都会在数据源的问题里说明 |
| 它的 `online` 遗嘱 | 可用性，用 Shelly 自己的 `true` 和 `false` |

厂商的 MQTT 页面在 MQTT Control 下列出了这些命令，测试会按这份清单核对 HotLoop。开关接受 `on`、`off` 和 `toggle`。灯接受 `set,<bool>,<brightness>`，卷帘接受 `open`、`close`、`stop` 和 `pos,<n>`。每一条都是经过写入门的写入，由人来启用。

**主动询问。**Shelly 在组件变化时才发布它，所以没有变化过的设备在那之前会读为未知。开始读取一台设备时，HotLoop 向 `<prefix>/command` 发送 `status_update`。同一页面写明，这会让设备发布各组件的状态，不会让任何东西动作。发出的就是这一个词，发往以 `/command` 结尾的主题，而只监听的来源什么都不发送。每次设备开始读取时都会发生，所以连续启用几个点，就会询问几次。

**设备上需要打开的选项。**打开 MQTT 并填入代理的地址，打开状态通知（`status_ntf`），需要命令时再打开控制（`enable_control`）。HotLoop 自己的代理有一个以设备前缀命名的 `shelly` 登录配置，它只允许设备发布自己的状态并接收 `<prefix>/command`，其他一概不允许。

**不读取什么。**来源的问题列表会说明，HotLoop 绝不沉默带过。这包括没有见过的组件类型，比如带 LoRa 扩展的 Gen4 上的 `lora:100`、`pm1` 和 `em`；也包括缺少读取所需字段的开关或卷帘，以及虚拟组件的设置。输入事件（双击、长按）通过 RPC 通知主题 `<prefix>/events/rpc` 到达，HotLoop 不读取它们，只读取输入的 `state`。超过两级的前缀（`home/garage/boiler`）收不到，一级或两级可以。通过 RPC 不发送任何内容。

**在每个代理上**，它是一个开关（在代理上的 `shelly`，位于设置、MQTT）。现在新增的代理默认开启，内置代理则始终开启。已经存在的代理保持原样继续监听，所以在有人开启之前它是关闭的。之所以做成开关，是因为它监听的主题 `+/status/+` 范围很宽。在 `*/status/*` 下还承载着其他内容的代理，应当把它关闭。关闭意味着 HotLoop 不在那里订阅这些主题。

它和其他主题一样不被信任。HotLoop 会忽略下面每一种情况：

- 前缀里含有字母、数字和 `_.-` 以外的字符；
- 组件不是 `kind:number` 的形式；
- 载荷不是对象，或超过 64 KiB；
- 设备声称有超过 64 个组件；
- 同时学习超过 512 台设备。

它会拒绝保存在某个前缀下、却声称自己属于另一个前缀的结构。

**用什么测试过。** 十五组真实消息，以及厂商自己的文档。

| 录制 | 设备 | 来源 |
|---|---|---|
| plus-1-fw1.4.2-switch-rpc | Plus 1，固件 1.4.2 | github.com/iobroker-community-adapters/ioBroker.shelly/issues/1055 |
| plus-2pm-cover-mode | 作为卷帘使用的 Plus 2PM，已校准 | 同一个仓库，issues/1088 |
| 1pm-mini-gen3-fw2.0.0-switch | 1PM Mini Gen3，2.0.0 | 同上，issues/1592 |
| 2pm-gen3-fw2.0.1-beta3-switch | 2PM Gen3，2.0.1-beta3，两个通道 | 同上，issues/1627 |
| 2pm-gen4-lora-addon | 带 LoRa 附加件的 2PM Gen4 | 同上，issues/1349 |
| plug-s-gen3-fw2.0.1-beta1-switch | Plug S Gen3 | 同上，issues/1594 |
| pro4pm-gen2-fw2.0.1-switch-set | Pro 4PM，2.0.1，发帖人的 MAC 已涂抹 | 同上，issues/1640 |
| pro-dimmer-2pm-fw1.3.0-light | Pro Dimmer 2PM | 同上，issues/974 |
| dimmer-gen3-light-sys | Dimmer Gen3 | github.com/enesbcs/shellyteacher4domo/issues/65 |
| pill-gen3-fw1.8.99 | Pill，1.8.99，带电压表 | ioBroker 仓库，issues/1232 |
| presence-gen4-fw2.1.99-dev | Presence Gen4，三个区域 | 同上，issues/1228 |
| frankever-sprinkler-virtual-components | 使用自己前缀的灌溉控制器，虚拟组件 | 同上，issues/1207 |
| official-docs-component-status | 厂商的组件示例：Plus 1PM、Plus 2PM、H&T、Pro 1、WDUS | shelly-api-docs.shelly.cloud |
| official-docs-mqtt-control | 厂商的 MQTT Control 命令 | 同上 |
| official-docs-mqtt-page, official-docs-notifications | 厂商的 MQTT 页面及其通知示例 | 同上 |

其中两台无法建成设备，测试也是这样判定的。Pro 4PM 的前缀里有发帖人打码的部分（`xxxx`），而且没有 `sys`。花园灯用的是它自己的前缀，同样没有 `sys`。和真机一样，两者都在等待它们的 MAC。

**这些是对照录制数据和文档验证的，不是在工作台上的 Shelly 实机上验证的。**目前还没有实机，所以这些状态是真实设备发布过的内容，HotLoop 读取的主题是这些设备用过的主题，命令采用的是厂商文档给出的形式。录制里没有出现命令让继电器动作，或卷帘走到某个位置，也没有出现 `status_update` 的应答。等工作台上有了 Shelly，先试的就是这三件事。

## 有设备声明自己时会发生什么

1. **它出现。**在内置代理上，一台自我介绍的设备会直接成为 HotLoop 设备。协议是 `mqtt`，不放进树里。名称取自它的自称（`kitchen-plug`，重名时加 `-2`），并且开始读取。变量名取自它宣告的内容（`power`、`relay`）。实体会得到配置给出的名称、设备类别、状态类别、单位、分类和图标。配置里默认关闭的实体，一开始就是禁用状态。
2. **没有任何东西被启用。**每个变量都以只读方式创建。开关、数值和文本会立即得到控制实体，处于未启用状态（`armed: false`）。界面或自动化从第一天起就可以引用 `switch.kitchen_plug_relay`，它在有人启用该点的那一刻开始工作，在那之前不会。
3. **由管理员决定。**设备页的 Discovered。页面会显示是谁宣告的（在内置代理上，是发布该配置的登录账号和客户端 ID），列出该设备将建立的每个组件和读取的每个主题，完整给出每一个命令主题，并说明该看什么：

   - 位于组件所读主题之外的命令主题（一盏“灯”的命令却发往 `cmnd/boiler/POWER`）；
   - 位于发现前缀之内的命令主题，或另一台设备也声称拥有的命令主题；
   - 要求 retained 命令的配置，因为 retained 命令会在设备每次重连时重放；
   - HotLoop 无法求值的模板，以及格式没有定义的配置键。

   **Accept** 让它继续读取，并使它的各个点可以在变量编辑器里逐个启用，但不会启用任何东西。如果设备建议了一个区域，而树里恰好有同名的节点，批准对话框会预先填好。发布者不能自己把自己归到 Boiler Room 下，批准要由人点击。**Ignore** 会丢弃该设备、变量和实体（历史记录保留，和任何设备一样），并且在它再次宣告时依然保持丢弃。删除一台已发现的设备等同于忽略它，因为一台不停宣告的设备会直接回来。

## 设备改变宣告内容时会怎样

**换了登录账号，不论内容如何，一律先搁置等待审核。**在内置代理上，设备会记住已批准的登录账号。另一个登录账号宣告同一台设备时，会并排显示两个账号，搁置等待审核。即使配置一字不差也是如此，日志里还会记一条警告。要么是有人把设备换到了新的登录账号，要么是某个账号在宣告不属于它的设备。选择 Apply，新账号成为批准来源；选择 Reject，宣告同样内容的那个账号会一直被拒绝。

**已批准设备的配置发生变化，会先搁置等待审核。**已批准的配置继续运行。Discovered 界面会逐字段显示变化，把运行中的值与宣告的值并排对照，由管理员应用或拒绝。单位从 °C 变成 °F，错误的数字就有了可信的外表；状态主题指向别处，也是一样。应用一项变更，不会改变某个点是否已启用：那是人做的决定，今后仍然由人决定。

固件更新、新的设备名称、新的型号或不同的图标会自动应用。不该有人为一次版本号变化去点击。

在没有人接受设备之前，最新的声明总是生效：还没有人在它之上构建任何东西。

**空配置表示撤回组件。**它的点会读为坏值，显示“withdrawn by the publisher at 14:02”，什么都不会被删除。该点上的报警保留它的目标，并说明它为什么是坏值。如果同一个组件回来，就恢复。在它送来新值之前，它读为“announced again after a withdrawal; waiting for its next value”，绝不会把离开之前的值冒充为当前值。一台没人批准的设备如果撤回了它的所有组件，就会消失，因为没有人在它上面建立任何东西。

**Zigbee2MQTT 重命名设备时**，会清除旧的配置主题，并用相同的唯一 ID 宣告新的主题。HotLoop 以唯一 ID 作为组件的键，所以这只是相隔一秒的一次撤回和一次恢复，什么都不会丢。

## 已发现设备如何读取

状态先经过组件的值模板（如果有），再经过组件自己的匹配：二元传感器使用 `payload_on`/`payload_off`（默认 `ON`/`OFF`）；开关使用 `state_on`/`state_off`；数值读为数字，选择器读为它的某一个选项。**任何对不上的，都会成为带原因的坏值读数**，显示在磁贴上：

- `"CLOSE" is neither payload_on "CLOSED" nor payload_off "OPEN"`
- `value_json has no key 'temperature'`
- `"unavailable" is not a number`
- `the publisher sent no value`（它发送了 `None`、`null`、空，或 `unknown`）
- `no update for 300 s (expire_after)`

第一种是真实案例：Zigbee2MQTT 1.41.0 就是这样宣告 Avatto TRV07 的窗户传感器的。捕获它的人提了一个问题单，因为窗户始终没有显示出来。HotLoop 把它显示为坏值并说明原因，而不是去猜。

**可用性**指的是设备的链路，不是读数。设备在可用性主题上说自己离线时，它显示为已断开，并用它自己的话说明：“the device says it is offline (plug/status = offline)”。它的实体变为不可用。在第一条可用性消息到达之前，配置了可用性的设备是不可用的。这是该格式的规则，而且是正确的规则。这不会拆掉代理会话，因为该会话与这个代理上的其他所有设备共用。

`expire_after` 让一个值在超过该秒数没有更新后变为坏值。`off_delay` 让二元传感器在该秒数之后变为关闭，适用于配置声明设备从不发送“关”的情况。JSON 属性会落到实体上，最多 64 个键、8 KiB。HotLoop 自己的属性（`friendly_name`、`source`、`armed` 等）始终优先。

没有状态主题的组件永远读取为不良。HotLoop 绝不会从命令推断状态。

## 逐点启用命令

在三件事按此顺序成立之前，不会命令任何东西：

1. **有人批准了该设备。**在此之前，变量编辑器不会启用它上面的任何点，并提示“accept the device first”。Safe writes 同样会拒绝它的命令，所以手工改过的行，或一份旧的已启用备份，都不会有任何效果。
2. **有人启用了该点**，在变量编辑器里，一次一个。在复选框之前，编辑器会说明命令发往哪里、发送什么：“Commands go to `plug/relay/set`, sending ON or OFF.”
3. **Safe writes 放行命令**，和其他所有写入一样。这要求写入已打开，对于智能体还要打开 MCP 开关，同时还要通过变量的范围、实体自己的检查，以及一个有效的会话。每次调用无论被拒绝与否，都带着调用 ID 记入审计，演练（dry run）问的也是完全相同的问题。

发出的内容就是配置所写的内容。开关发送 `payload_on` 和 `payload_off`，按钮发送 `payload_press`，选择器发送所选的选项，数值和文本发送它们的值。整数按整数发送（`5` 而不是 `5.0`），配置里有命令模板的就套用它。按钮只按一次：它的“松开”会是设备从未要求过的第二条命令，所以已发现的按钮是单次触发。

灯发送 `payload_on`/`payload_off`，JSON 模式的灯发送 `{"state":"ON"}`。亮度发往它的亮度命令主题，按百分比，并按灯自己的 `brightness_scale` 换算后取整。JSON 模式的灯发送 `{"state":"ON", "brightness":128}`。卷帘发送 `payload_open`、`payload_close` 或 `payload_stop`，也发送位置，经 `set_position_template` 把百分比换算到它自己的 `position_closed`..`position_open`。阀门发送它的开和关载荷。会报告位置的阀门，还会收到 `position_open` 和 `position_closed`、命令主题上的位置，以及一次 `payload_stop`。已发现阀门的停止和按钮一样是单次触发。配置用 `null` 关掉的载荷，是写入门会带着原因拒绝的命令；没有停止功能的卷帘就是这种情况。

在下列情况下，关口会带着原因拒绝命令：

- 没有人接受该设备；
- 它所在的代理是只监听的；
- 发布方撤回了该组件；
- 它的命令模板超出了子集范围（“command template not supported: filter `regex_replace` is not supported at column 12”）。绝不会是“改为发送原始值”；
- 它的配置没有命令主题；
- 它的配置里没有与所请求操作对应的载荷。例如对配置为 `payload_stop: null` 的卷帘执行停止，选择器里没有的选项，或高于 100% 的亮度。载荷在检查时就会被生成，所以演练同样会拒绝。

**保留命令（retained）遵循配置。**如果配置要求 `retain: true`，HotLoop 会以保留方式发布该组件的命令，并在每个需要人做决定的地方说明这一点：Discovered 界面会标出来，变量编辑器也会用直白的话讲明。启用之前请理解它的含义：代理会保存最后一条命令，并在设备每次重新连接时交给它，这可能发生在凌晨三点，没有任何人碰过任何东西。这条命令仍然经过写入门，审计记录里仍然有一个人的名字，只是它会再次发生。

任何地方都没有“把这个发布到那个主题”的功能：自动化里没有，脚本里没有，MCP 里也没有。那等于绕过写入门的一道侧门，只是名字好听一点。在代码里，发现功能里只有两处会发布：驱动的写入（只有写入门能到达它），以及 birth。一项守卫测试会对驱动包做类型检查，只要有别的东西调用其中任何一个，构建就会失败；我们还植入了一个绕过来证明这项测试确实有效。

## 模板

没有 Python，没有 Jinja 引擎。它涵盖查找、一个条件语句、作为查找表的字典和几个过滤器。没有循环，所以模板的开销只取决于它的长度。

支持 `{% set name = value %}`，而且只支持这一种形式。Zigbee2MQTT 用 `{% set values = {'manual':'heat', ...} %}` 写每个温控器的模式，然后去查它。模式读不出来的温控器，是不能信任的。没有命名空间、解包和块形式。支持 `.keys()`，但只能出现在 `in` 的右侧，因为那些模板就是这样用它的。

| <span class="sr-only">详情</span> | <span class="sr-only">详情</span> |
|---|---|
| 结构 | 文本、`{{ expr }}`、`{% if %}` / `{% elif %}` / `{% else %}`、`{% set name = value %}`、`{# comments #}`、`-` 空白控制 |
| 变量 | 取值模板：`value`、`value_json`（仅当负载是 JSON 时）、`entity_id`、`name`；命令模板：`value`、`entity_id`、`name` |
| 表达式 | 字面量、`.attr`、`['key']`、`[0]`、切片、`+ - * / // % **`、`~`、比较、`and or not`、`in`、`x if c else y`、映射上的 `.get(key, default)`、`in mapping.keys()` |
| 测试 | `defined`、`undefined`、`none`、`number`、`integer`、`float`、`boolean`、`string`、`mapping`、`sequence`、`true`、`false`、`eq`、`ne`、`lt`、`le`、`gt`、`ge`、`in`、`odd`、`even`、`divisibleby` |
| 过滤器 | `float`、`int`、`round`、`bool`、`default`/`d`、`string`、`lower`、`upper`、`capitalize`、`title`、`trim`、`replace`、`truncate`、`abs`、`length`/`count`、`min`、`max`、`tojson`、`to_json`、`from_json`、`is_defined`、`iif` |
| 函数 | `float()`、`int()`、`bool()`、`iif()`、`min()`、`max()` |

格式对过滤器的文档说明与标准 Jinja 不同时，HotLoop 遵循格式。要紧的只有一条：**不带默认值的 `float` 和 `int`，遇到不是数字的内容时会失败。**标准 Jinja 会悄悄返回 `0`，传感器不再应答时，这个零就会告诉您水箱是空的。

值按 Python 的 `str()` 的方式渲染，因为每个发布方的配置都是照着它写的：`True`、`None`，`21.0` 仍是 `21.0`。这不是装饰。Zigbee2MQTT 的接触传感器声明 `payload_on: false`，并与渲染出的 `False` 匹配。

**缺失的键，除非您处理了，否则就是错误。**载荷里没有 `temperature` 时，`{{ value_json.temperature }}` 是一个说明这一点的坏值读数，绝不会是空字符串。要处理它，可以用 `default`、`is defined`，或单独一个 `{% if value_json.x %}`。

**超出子集的内容，在配置到达时就被拒绝，**并指出位置：“value template not supported: filter `regex_findall_index` is not supported at column 12”。组件仍会创建，您能看到它存在，并且带着这个原因读为坏值。没有尽力而为的部分渲染，也没有“改用原始载荷”。有两个真实的模板被拒绝：一个是 `now()`，因为它的值取决于 HotLoop 计算它的时刻，而不是设备；另一个是 Zigbee2MQTT 的事件模板，它用命名空间和 `regex_findall` 构造正则表达式。

限制是：模板 4 KiB，嵌套 32 层，输出 64 KiB，64 位整数。溢出是错误，绝不会回绕。

格式自己的过滤器不属于标准 Jinja，有手写的用例，引用了每个过滤器要求我们遵守的文档化行为。录制内容中的每个模板都必须能解析。

## HotLoop 用什么构建什么

| 组件 | 变量 | 实体 |
|---|---|---|
| `sensor` | 有单位、状态类别或数值设备类别时为 `float`，否则为 `string` | sensor |
| `binary_sensor` | `bool` | binary_sensor |
| `switch` | `bool` | binary_sensor，以及一个未启用的 switch 控制实体 |
| `number` | `float`，以配置的 `min`/`max` 作为变量的范围 | sensor，以及一个未启用的 number 控制实体，带最小值、最大值和步长 |
| `text` | `string` | sensor，以及一个未启用的 text 控制实体 |
| `select` | `string`，只读取它的某一个选项 | sensor，以及一个带配置选项的未启用 select |
| `button` | `string`，接受一次按下，不读取任何内容 | 一个未启用的单发按钮（变量自己的读取实体创建为隐藏） |
| `light` | `bool` 开/关；有亮度时为 `float` 0 到 100 % | 一盏未启用的灯 |
| `cover` | `string` 状态，同时接受 `open`、`close` 和 `stop`；有位置时为 `float` 0 到 100 % | 一个未启用的遮蔽器 |
| `valve` | `string` 状态；若上报位置则为 `float` 0 到 100 %；`bool` 命令（打开或关闭）和 `bool` 停止，只被命令、从不被读取 | 一个未启用的阀门，其停止为单发 |
| `event` | `string`，事件类型 | 一个事件 |
| `device_automation`（触发器） | `string`，其负载到达时为 `<type>_<subtype>` | 一个事件，每个触发器一个 |
| `lock` | `string`，以它自己的词读取，并接受 `lock`、`unlock`、`open` | 一把未启用的锁 |
| `fan` | `bool` 开/关；`float` 速度 0 到 100 %；`string` 预设和方向；`bool` 摆动，各自在有时 | 一个未启用的风扇 |
| `siren` | `bool` | 一个未启用的警报器 |
| `scene` | `bool`，一次按下 | 一个未启用的单发按钮 |
| `notify` | `string`，一条消息，只被命令、从不被读取 | 一个未启用的通知器 |
| `update` | 已安装版本和最新版本的 `string` | 一个更新：两者不同时为开。它的安装命令从不发送 |
| `device_tracker` | `string`，`home`、`not_home` 或一个区域 | 一个追踪器 |
| `tag` | `string`，扫描到标签时为标签的 id | 一个事件 |
| `climate` | `string` 模式；`float` 设定值、下限和上限设定值以及湿度设定值，各自以配置的 `min_temp`/`max_temp`（或 `min_humidity`/`max_humidity`）作为范围；`float` 室温和湿度；`string` 风扇、摆动和预设模式以及动作；`bool` 电源，只被命令、从不被读取；各自在有时 | 一个未启用的温控器 |
| `humidifier` | `bool` 开/关；其范围内的 `float` 湿度设定值；`string` 模式和动作；`float` 室内湿度 | 一个未启用的加湿器 |
| `water_heater` | `string` 模式；其范围内的 `float` 设定值和当前温度；`bool` 电源，只被命令、从不被读取 | 一个未启用的热水器 |
| `alarm_control_panel` | `string` 状态，以格式的词读取，并接受其 `supported_features` 列出的动作，各自带自己的负载 | 一个未启用的报警面板 |
| `vacuum` | `string` 状态，接受其 `supported_features` 列出的动作；`float` 电量；`string` 风扇速度，各自来自其 JSON 状态 | 一个未启用的吸尘器 |
| `lawn_mower` | `string` 活动；`bool` 开始修剪、暂停和回站，各自是自己主题上的一次按下，只被命令、从不被读取 | 一个未启用的割草机 |
| `camera` | `string`，最新图片的短哈希；图片本身保存在内存中 | 一个摄像头 |
| `image` | 同上，针对 `image_topic` 上的图片；或 `string`，来自 `url_topic` 的 URL | 一个图像 |

灯、卷帘、阀门、事件、触发器及其后的各行，会隐藏变量自己的实体，在界面上它们是一个实体。每个变量仍然单独启用，所以一个您信任其位置、却不信任其开关动作的卷帘，就可以配成那样。被批准之后又多出值的设备，属于需要审核的变更，比如固件开始报告亮度。人应用这项变更时，实体会随变量一起获得这个角色。

JSON 模式灯的状态消息会叠加合并，因为该模式只发送变化的部分。只含亮度的消息，或单独一条 Zigbee2MQTT 的 `last_seen`，不会让灯熄灭。它的颜色、色温和特效作为属性显示，不发命令；开、关和亮度会发命令。对于带颜色的灯，Discovered 界面会这样说明。默认模式灯的颜色主题也一样：不读取、不发命令，并列出来。模板模式不受支持，界面会如实说明。卷帘的倾角同样不读取、不发命令，并如实说明。

设备触发器只在它自己的 `payload` 上触发：Zigbee2MQTT 把按钮的每个动作放在一个主题上，每个触发器就是其中之一。没有 `payload` 的触发器会在其主题上的任何内容上触发。

风扇的速度按格式的做法，以配置自己的 `speed_range_min`..`speed_range_max` 读取。关闭之上的第一级是第一个百分点。配置里不可能出现的档位，是一个说明这一点的坏值读数：一台宣告四档却报告 25 的 ESPHome 风扇就是如此，它绝不会读成 625%。

Discovered 界面会列出组件的命令可能发往的每一个主题，除了主主题，也包括灯的亮度主题和风扇的速度主题。对于超出该组件读取范围、落在前缀之内，或被另一台设备声称占用的主题，都会逐个标出。

温控器或热水器的设定值范围取自配置本身。配置没有给出时，采用格式的默认值：温控器 7 到 35 °C，热水器 43.3 到 60 °C。配置写着 `temperature_unit: F` 时则用 °F。这就是该变量的范围。所以向最高只到 30 的散热器阀门发送 31 °C，写入门会在任何内容发出之前拒绝。它的模式取自配置的列表，列表里没有的模式同样会被拒绝。界面提供的恰好就是这些模式，应用的变更带来新模式时，界面也会随之更新。

报警面板的 `code`，是消费端界面在发送任何内容之前要求输入的东西。在 HotLoop 里，由写入门决定谁可以布防或撤防。人启用变量，每条命令都有审计，所以动作按配置所写发出。命令模板要求代码本身（`{{ code }}`）的面板无法被命令：HotLoop 没有代码可填，Discovered 界面也会这样说明。吸尘器的 `send_command_topic` 不被使用，因为任意命令正是 HotLoop 无法对照配置检查的东西。

摄像头或图像的画面保存在内存中，每个组件只留最新一张，最大 4 MiB，通过 `GET /api/entities/{entity_id}/image` 提供。无论配置的 `content_type` 声称什么，只有字节确实是 JPEG、PNG、GIF 或 WebP 时，HotLoop 才会保留。SVG 会运行脚本，一张会在打开 Glass 界面的人那里运行脚本的“图片”就是一个漏洞。它的变量里存的是一个短哈希，所以历史记录能说明画面何时变化，而不必用数据库存满 JPEG。以 URL 宣告的图像是一个链接，HotLoop 只在它是 http 或 https 时显示，而且从不去获取。一个会去获取设备所指任意地址的服务器，可以被指向网络上的任何东西。两者都不写入日志簿：摄像头每秒都在变，而 tag_history 里已经有每一次变化。

格式定义的每个组件都会变成某种东西。它没有定义的组件（`kettle`）会连同它声明的内容一起保存，并被列为不创建任何东西。该格式没有日期、时间或 datetime 组件，所以这个列表里也没有。

实体 ID 归 HotLoop 所有，由设备和变量生成。HotLoop 忽略配置里的 `object_id` 和 `default_entity_id`，因为配置不能自己挑名字。一份恶意的配置会在 HotLoop 的命名空间里挑 `switch.boiler_main`。

## 在有人批准之前，每一条宣告都不被信任

配置所说的一切都来自任何能在该前缀上发布的人。因此：

- 名称和文字有长度上限，并去除控制字符，界面一律把它们显示为文本，绝不当作 HTML；
- HotLoop 拒绝带通配符的主题、`$` 主题，以及没有基础可以代入的 `~`，并说明原因；
- HotLoop 拒绝超过 64 KiB 的配置。一台设备最多 512 个组件，一个代理上最多 256 台设备等待决定。每秒超过 200 条的配置消息会被丢弃并计数。每一次拒绝都会被计数并显示在 Discovered 界面上，绝不会悄无声息地丢掉；
- HotLoop 订阅 `<prefix>/+/+/config` 和 `<prefix>/+/+/+/config`，绝不订阅前缀下的 `#`，所以一个走错路的深层主题无法让它解析任何东西；
- 超过 256 KiB 或不是 UTF-8 的状态负载是不良读数。

内置代理允许匿名连接时，网络上任何人都可以宣告设备，并向任何命令主题发布。Discovered 界面会用红色说明这一点。请在 HotLoop 里为每台设备单独创建登录，从它的配置文件里，以它的主题命名（[内置 MQTT 代理](/zh-hans/iot/broker/)）。这样它只能宣告自己，碰不到其他设备的命令主题。

## 设置代理一侧

发现功能运行在内置代理上（见[内置 MQTT 代理](/zh-hans/iot/broker/)），只要代理在就默认开启。HotLoop 自己的客户端用每次启动时生成、只保存在内存里的登录账号登录。没有需要配置的东西，备份里也没有可泄露的内容。它只自己发布一条消息，就是 birth（`<prefix>/status` = `online`），正在监听它的发布者会再次宣告。

| 变量 | 默认值 | <span class="sr-only">详情</span> |
|---|---|---|
| `HOTLOOP_BROKER_DISCOVERY` | `true` | 在内置代理上监听声明 |
| `HOTLOOP_BROKER_DISCOVERY_PREFIX` | `homeassistant` | 它们到达时所用的主题前缀 |

每个代理只有一个客户端，`hotloop-disc-embedded`，由监听器和每个已发现设备的驱动共用。`--mcp-stdio` 辅助进程一个也不打开。同一个 ID 的第二个客户端，会每隔几秒就把 Gateway 的客户端踢下代理。同一个数据库上有多个副本时，只有持有发现锁的那一个在监听。

## 使用 HotLoop 自带代理之外的代理

很多工厂已经有自己的代理：作为 UNS 的 Mosquitto，或者 Zigbee2MQTT 那台机器自带的那个，HotLoop 也会监听它们。进入设置、MQTT，添加一个代理。它需要一个 ID，这个 ID 会标明每台来自该代理的设备属于哪个代理；还需要代理的地址、一个登录账号，以及它的发布者宣告时使用的前缀。代理本身不必运行在 HotLoop 上，这项功能也不需要内置代理。

有三点与 HotLoop 自己的代理不同，是：

- **设备在收件箱里等待。**繁忙的工厂代理，午饭前就可能冒出三百台新设备。所以宣告的设备会列在 Discovered 界面上，在有人批准之前不创建任何东西，也不读取任何东西。批准之后才会创建并开始读取，它的点可以像其他任何点一样启用。对于您信得过、愿意让它把一切都倒进来的代理，可以切换为“devices appear on their own”。
- **没有遗嘱消息。**HotLoop 连接时不带遗嘱消息。共享代理上的 `offline` 遗嘱消息，会告诉该代理上的其他所有发布者有东西消失了，而消失的其实只是 HotLoop。测试会检查 CONNECT 数据包本身，并强行断开连接，以证明什么都没有发出。
- **ACL 由它自己管理。**HotLoop 看不到别人的代理上是谁发布了什么，所以那里没有“由哪个账号宣告”这一项。每个账号被允许碰什么，是那个代理自己的事。请给 HotLoop 一个账号，让它能读取前缀，以及您批准的设备的主题。它写入 birth 和命令主题，其他一概不写。以 Mosquitto 为例：

  ```
  user hotloop
  topic read homeassistant/+/+/config
  topic read homeassistant/+/+/+/config
  topic write homeassistant/status
  # the devices you accept, for example a Zigbee2MQTT bridge:
  topic read zigbee2mqtt/#
  topic write zigbee2mqtt/+/set
  ```

**仅监听（Listen-only）**适用于 HotLoop 不能在上面发声的代理：生产环境的 UNS，或别人的工厂。HotLoop 绝不在那里发布任何内容，birth 和命令都不发。这是会话自身的规则，不是界面的规则，因为它的发布会被拒绝。Safe writes 会以“the broker plant-uns is listen-only”拒绝发往它那些设备的每一条命令，包括演练，即使设备已被人批准、点已被人启用也一样。它的登录账号只需要 `topic read` 这几行。

密码与 UniFi 控制台一样，用设备凭据密钥（`HOTLOOP_SECRET_KEY_FILE`）加密封存，绝不会从 API 再取出来。没有密钥时，带密码的代理会被拒绝，而不是明文保存。备份里带着它的加密形式，恢复时遵循与设备凭据相同的规则（[备份与恢复](/zh-hans/iot/backup/)）。密码无法解开的代理会被列出，但不会连接，并说明原因。

更改一个代理，监听器和来自它的每台设备都会以新设置重新连接。关闭一个，它的设备保留，读取为不良，并说明它们的代理没有在这里运行。移除一个会连同它的收件箱一起带走，并且只要有人从它那里接受的设备仍然存在，就会被拒绝，并点出这些设备的名字。

## 在 Relay 上运行发现

Relay 也用同一套代码做发现。它没有用来保存决定的数据库，也没有用来做决定的界面，所以它接收听到的一切，读取并通过 Sparkplug 转发。它发现的任何东西都不能启用，因为它的变量是只读的，它的设备从不被批准，Relay 也根本没有写入路径。请在它的设备文件里写明代理，见 [Relay 参考](/zh-hans/relay/reference/#发现-41810)。想要下发命令的设备走另一条路：在 Gateway 上批准并启用，放进 Gateway 推送的文件里。Relay 停止时会忘记听到的内容，再从代理那里重新听到。

## 重启与重放

已接受的设备从它们的设备行运行。HotLoop 不需要任何一条 retained 消息就能随它的工厂一起恢复。

内置代理在重启之后不保留任何内容，所以重启后每份配置都是“缺失”。**缺失的配置不是撤回**：只有明确的空配置才是。否则设备每次重启，整个工厂都会被撤回。在设备发来下一条状态之前，它的实体读为未知，绝不会把重启前的值装成当前值。

代理一次重放几百条保留配置，算作一个批次。HotLoop 等待两秒的安静，然后一次处理、一次重新加载。重放的内容如果已在记录中，就什么都不改变，也不重新加载。

## 备份

每份备份都包含三张表：

- `mqtt_devices` 记录谁批准了什么、忽略了什么。
- `mqtt_configs` 逐字节保存每份配置的原样。
- `mqtt_discovered` 保存规范化之后的每个组件。

这些决定是任何设备都无法重新宣告出来的部分。

## API

位于 `/api/discovery` 之下。见 [HTTP API](/zh-hans/iot/api/#mqtt-发现)。

## 在网络上发现

同一个界面还会列出 HotLoop 在工厂网络上通过 mDNS、SSDP 和 DHCP 听到的设备，决定的方式相同。见[网络发现](/zh-hans/iot/network-discovery/)。
