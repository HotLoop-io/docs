---
title: "高性能 HMI 与 Web HMI"
description: "在浏览器里使用的高性能 HMI 与 Web HMI 软件。HotLoop Glass 可在面板、墙屏和手机上运行。免费，无需许可证密钥。"
sidebar:
  label: "Glass"
---

HotLoop Glass 是工厂画面所在之处，Glass 画面是某个人搭建的一页卡片。可以放仪表盘、趋势、实体列表、启动水泵的按钮，还有把各区温度摆在对应位置的平面图。工厂需要多少就建多少，把每一个交给需要它的角色，或交给它所在的那块屏幕，原来的 Board 只是其中之一。

It is in HotLoop IoT, Edge and Gateway. The Edge Relay has no UI and no Glass screens. Glass panel mode is built out of this page and nothing else, which is the reason the rest of it is the way it is.

## 为 ISA-101 而建的高性能 HMI

杂乱的画面会拖慢操作员。HotLoop Glass 为你提供符合 ISA-101 的高性能操作画面，产线再忙也保持清爽。[与工程师聊聊](https://hotloop.io/talk-to-an-engineer/)。

## 操作员一眼就能读懂的 ISA-101 HMI

ISA-101 HMI 是保持画面干净的方法。HotLoop Glass 遵循这套做法，让团队看到产线的状态，而不是一面色彩墙。[免费试用 HotLoop](/zh-hans/iot/install/)。

## 浏览器里的 Web HMI 与基于 Web 的 HMI 软件

别再为每个工位单独做一个客户端。HotLoop Glass 是在浏览器中打开的 Web HMI，也是基于 Web 的 HMI 软件。[免费试用 HotLoop](/zh-hans/iot/install/)。

## 用现成设备就能用的移动 HMI 与浏览器 HMI

移动 HMI 与浏览器 HMI，意味着同一个画面出现在手机、平板或面板上。HotLoop Glass 就是这个画面，也是自适应的 HMI 软件：同一套布局从面板 PC 一直适配到手机。[下载 HotLoop](/zh-hans/iot/install/)，在手机上打开 Glass。

## 为什么这样设计

**A card commands nothing.** The first design question for any page of buttons is whether the page is a second way to run the plant. It isn't. A card names a tag, an entity, a script or a recipe, and the browser does what every other screen does with them. A write button posts to `POST /api/write`. An entity's controls call `POST /api/services`. A script button opens the Scripts screen's run prompt and a recipe card opens the Recipes screen's apply drawer. Every one of those has its own permission and meets Safe writes, so a Glass screen can't be a way round either. What `dashboards.write` guards is who decides what the buttons are, which is an engineer's call and is admin-only for the same reason writing a script is.

结果是：管理员保存的 Glass 画面在操作员按下东西之前什么都不会做，而按下之后发生的事，与在其他任何屏幕上按下完全一样，连审计记录的那一行也一样。

**A layout is a flow, not coordinates.** Cards go in reading order. Each says how wide it is out of twelve columns and how tall in rows, and knows nothing about where it lands. Twelve columns on a panel PC, six on a laptop with another window beside it, two on a tablet, one on a phone. A layout of pixel positions is right on exactly the screen it was drawn on, and Glass panel mode has to be right on whichever screen the machine has.

结果是：没有人需要搭建手机版。根本没有手机版。

**保存要注明版本。** 交接班时两个人同时编辑一个 Glass 画面，是会发生的事。保存时带着打开时的 `version`，过期的保存会被 `409` 拒绝，并说明是谁先保存的。否则第二个按下保存的人，就会在双方都没看见的情况下，删掉第一个人一下午的工作。

## 模型

```json
{
  "id": "line-2",
  "name": "Line 2",
  "description": "The extruder, for the floor.",
  "kind": "cards",
  "roles": ["operator", "admin"],
  "homeFor": ["operator"],
  "screens": ["line-2-panel"],
  "position": 1,
  "version": 3,
  "cards": [
    {"id": "temp", "type": "gauge", "title": "Zone 1", "w": 3, "h": 3,
     "config": {"tag": "press-01/Zone1_Temp"}},
    {"id": "go", "type": "button", "w": 3, "h": 1,
     "config": {"tag": "line-02/Speed", "value": 250, "label": "Run at 250", "confirm": true}}
  ]
}
```

- **`id`** 由小写字母、数字、连字符和下划线组成，以字母开头。它在地址里，永不改变。`wall` 是墙面看板的 id。
- **`kind`** 是 `cards`，墙面看板则是 `wall`。
- **`roles`** 是可以使用该 Glass 画面的角色。为空表示所有角色。持有 `dashboards.write` 的人无论如何设置都能看到所有 Glass 画面，因为他们必须能修好别人打不开的那个。未获提供的角色按名称请求时会得到 `404`，所以查看者无法通过询问得知有哪些 Glass 画面。
- **`homeFor`** 是角色在不指定地址进入时打开的 Glass 画面。一个角色最多一个，该 Glass 画面必须提供给把它当作主页的角色。
- **`screens`** 是它所属的物理屏幕。一个屏幕名只属于一个 Glass 画面。
- **`position`** 决定切换栏的顺序。新建的排在最后。
- **`cards`** 按阅读顺序，每个 Glass 画面最多 60 张，全部合计 2 MB。
- **`version`** 每保存一次加一。

一张卡片包含 `id`（在 Glass 画面内唯一，由页面生成）、`type`、可选的 `title`、`w`（1 到 12）、`h`（1 到 8），以及随类型而变的 `config`。省略 `w` 和 `h` 时使用该类型的默认值。config 会被严格检查：类型中没有的键是错误，存储的内容会补全所有默认值。卡片所指的变量、实体、脚本或配方不存在时，保存 Glass 画面会被拒绝。按钮所指的变量没有标记为可写，或者按钮的数值超出变量的范围，同样被拒绝：闸门会拒绝每一次按下，这件事应该让搭建的人听到，而不是让按按钮的人听到。

## 卡片

| 类型 | 说明 | 配置 | 默认大小 |
|---|---|---|---|
| `status` | 在线设备、上报的变量、报警、历史数据库、运行时间：Board 的状态条 | 无 | 12 x 1 |
| `gauge` | 把一个变量显示成 Board 的表盘，标出量程和报警限值 | `tag` | 3 x 3 |
| `value` | 把一个变量显示成大数字，按报警状态着色 | `tag`, `decimals` | 3 x 2 |
| `trend` | 最多六个变量，范围从 15 分钟到一周 | `tags`, `minutes`, `labels` | 6 x 3 |
| `entities` | 您选的实体，以各自带控件的磁贴显示 | `entities` (最多 30 个) | 6 x 3 |
| `alarms` | 报警列表，有权限的人可以确认 | `outstanding`, `limit`, `devices`, `equipment` | 6 x 3 |
| `button` | 经确认后，向一个变量写入一个值 | `tag`, `value`, `label`, `confirm` | 3 x 1 |
| `script` | 通过脚本屏幕的确认框运行一个脚本 | `script`, `label` | 3 x 1 |
| `recipe` | 在最多八个配方中选一个，并打开它的应用抽屉 | `recipes` | 4 x 2 |
| `markdown` | 文本：标题、列表、粗体、斜体、代码、http(s) 链接 | `text` | 4 x 2 |
| `camera` | 定时刷新的快照，或动态 JPEG 流 | `url`, `stream`, `refreshSec` | 6 x 4 |
| `map` | 放有实时变量的平面图 | `image`, `markers` | 6 x 5 |
| `setpoint` | 为一个变量输入的数值，带限值、单位和确认，并显示设备回报的值 | `tag`, `label`, `min`, `max`, `step`, `unit`, `decimals`, `confirm` | 3 x 3 |
| `symbols` | 一台机器或一个工艺过程的图：符号按像素放在背景上，由管道连接，根据其变量绘制 | `image`、`width`、`height`、`symbols`、`pipes`、`view` | 8 x 5 |

几个不太直观的卡片，有些事值得了解：

- **`button`** 按保存时的类型发送 `value`。数字就是数字，`true` 是布尔值，字符串是文本。在 PLC 上 `1` 和 `1.0` 是不同的写入，闸门按 JSON 类型判断，所以卡片不会把其中一个变成另一个。`confirm` 默认开启，除非关掉。开启时会询问“这会命令真实设备”，并显示当前值和一条进入审计记录的原因（留空则记为 `Glass screen <id> / <card>`）。关掉它适用于按住按钮本身就是目的的面板，这是工程师的决定，设置屏幕里的“写入前确认”会把它重新覆盖为开启。
- **`alarms`** 默认列出整个工厂的报警，除非您指定了范围。`devices` 是设备 id 的列表。`equipment` 是来自 `GET /api/equipment` 的设备节点 id 列表，任何层级都可以（厂区、区域、产线、单元），一个节点代表放在它位置及其下面的所有设备，所以某个区域的页面可以只显示该区域的报警。两者都填时，只要报警属于其中任何一个就会列出。省略或留空，这张卡片就是整个工厂，这些字段出现之前保存的所有卡片都是这样。数量上限计算的是过滤之后剩下的。`outstanding` 仍然会去掉已恢复正常并已确认的报警。限定在一个没有报警的地方的卡片会写“此处无”，这样没人会把它读成工厂很安静；设备被删除之后的卡片会说明这一点，而不是显示一个空列表。设备以节点的 id 存储，所以重命名或移动节点不会破坏卡片。设备或节点不存在时，保存 Glass 画面会被拒绝。在构建器里您输入路径（`Plant 2 / Scrubbers / Kettle 3`），它保存 id。这张卡片读取设备树，所以角色需要 `equipment.read`（操作员和查看者有）。

  ```json
  {
    "id": "kettle-alarms", "type": "alarms", "title": "Scrubber alarms", "w": 6, "h": 3,
    "config": { "outstanding": true, "limit": 10, "equipment": [14], "devices": ["oven-1"] }
  }
  ```
- **`trend`** 画出您请求的时间窗口，终点是现在，而不只是读数碰巧覆盖的那一段。`minutes: 480` 是最近八小时的坐标轴，每个整点有一个刻度，按查看者所在的时区显示。没有变化的变量是停在最后一个有效读数上的一条水平线，因为停转的磨机或关闭的阀门看起来就是这样；而历史数据库只在数值越过死区时才记录一个读数，所以窗口内可能只有一个读数，也可能一个都没有。线上没有任何编造的东西。窗口开始时变量保持的值，是它之前最后一个有效读数（`GET /api/history` 用 `carry=true` 说明这一点），线从窗口开始到窗口内的第一个读数，都是这个值。最后一个读数之后，线延续到最后一次收到该变量消息的时间，绝不超过现在。第一个有人拿到的读数之前没有线，而窗口之前最后一个读数是无效的变量完全没有延续的值，因为它当时保持什么值是不知道的。一段无效读数就是一个缺口，和以前一样。只有一个读数时，是一条延伸到现在的线，没有地方可画时则是一个点。

  图例用变量自己的名称标注每条线，与数字卡片显示的名称相同，前面不带设备。来自不同设备的两条同名线会保留完整 id，以便区分。`labels` 是一个可选对象，从 `tags` 中的变量映射到您想显示的文本，1 到 80 个字符，对没有绘制的变量设置标签会被拒绝。悬停提示里始终在标签旁边显示完整的 id。

  ```json
  {
    "id": "mills", "type": "trend", "title": "Mill temperatures", "w": 6, "h": 3,
    "config": {
      "tags": ["plant-5-temperatures/Large Sand Mill Temperature", "plant-5-temperatures/Small Sand Mill Temperature"],
      "minutes": 480,
      "labels": { "plant-5-temperatures/Large Sand Mill Temperature": "Large mill" }
    }
  }
  ```
- **`camera`** 在浏览器里而不是在服务器上加载该地址。卡片的 config 对每个打开 Glass 画面的角色都是可读的，所以带有登录信息或令牌的地址在保存 Glass 画面时会被拒绝。请使用工厂网络中不需要登录的地址，或者使用代为添加登录的代理。静态画面每隔 `refreshSec` 秒用一个 `_hl` 查询参数重新获取，这样浏览器就不会一直显示第一张。
- **`map`** 是一张图片加上标记。图片是 http(s) 地址，或上传到卡片里的文件（png、jpeg、webp 或 gif，最大 500 KB，存在卡片里）。标记是变量，按图片宽度和高度的百分比放置，所以在任何大小下都停在放置的位置。这是平面图，不是街道地图：瓦片地图需要互联网上的瓦片服务器，而工厂的面板电脑通常连不上。
- **`setpoint`** is for a number somebody types: a temperature, a speed, a   level. The field knows the tag's unit (or the card's `unit`) and its limits:   `min` and `max` together, or the tag's own range when the card gives none. A   card can only narrow the tag's range, never widen it, because Safe writes   refuses a value outside the tag's range whatever a card says; a card that   offers more is refused when the Glass screen is saved, and so is a card on a tag   that holds text or a switch (use a `button` for those). Outside the limits, off   the `step`, or not a number, the entry says so under the field and **Set** stays   off. **Set** asks first, with the current value and a reason for the audit   trail, unless the card was built with `confirm` off and Settings does not   override it, then it goes through `POST /api/write`: the master write switch,   the tag's writable flag, the role's permission and the audit row are the same as   for every other write. The card then waits for the device's reading to show the   value and watches it for two seconds more, and says what the device holds:   "Read back 70 C from the device: it is the value sent"; or, if the PLC took the   write and brought it back to its own limit, "The device took 70 C and then   changed it to 60 C"; or, if the reading never showed it, "The device reports   60 C, not 70 C". The "in the device now" line is the live reading all the time,   so it also shows a PLC program overwriting the value later. While the device has no good reading (a PLC that is   off or unreachable) the field and Set are off and the card says the device is not   answering, because a write could only be refused.
- **`symbols`** 是一台机器的图。`width` 和 `height` 是页面自己的尺寸，以像素计（省略时为 800 x 450），`image` 是可选的背景（http(s) 地址，或像 `map` 一样上传到卡片中的图片），`symbols` 是从左上角起按像素放置的内容列表：`{"id": "p1", "type": "pump", "x": 120, "y": 300, "tag": "plc/bPumpRun"}`。页面作为一幅缩放的图像绘制，所以每个符号在任何卡片尺寸下以及手机上都保持其位置。类型有 `pump`、`motor` 和 `fan`（变量开启时转动）、`valve`（打开或关闭）、`tank`（在 `min` 和 `max` 之间填充，或变量的范围，或 0 到 100）、`heater` 和 `lamp`（开启时点亮）、`pipe`（其可选变量开启时，里面的东西会流动）、`readout`（数字，带 `unit` 和 `decimals`）以及 `label`（固定文本）。`invert` 将变量反过来读，指示灯的 `tone`（`ok`、`warn`、`bad` 或 `info`）是点亮时的颜色：运行灯是绿色，故障灯是红色，变量只决定它是否点亮。任何符号都可以带两条读取变量的规则。`show` 让它只在规则成立时出现（`"show": {"tag": "plc/bDoorOpen", "op": "off"}`）：规则不成立时符号不会绘制，构建器会将其显示为淡色，以便仍可选中。`colors` 最多四条规则，每条带一个 `tone`（`ok`、`warn`、`bad` 或 `info`）：第一条成立的规则用该色调给符号着色，无论其自身变量怎么说，而当没有一条成立时，则照原样绘制。规则由 `tag`、一个 `op` 以及（对需要的比较而言）一个 `value` 组成：`on`（变量不为 0，默认）、`off`、`eq`、`ne`、`gt`、`ge`、`lt` 和 `le`。变量没有有效读数的规则不成立，也不会隐藏任何东西，所以连接丢失绝不会让符号消失。规则也可以改为组合规则：`{"all": [...]}` 在其中每一条都成立时成立，`{"any": [...]}` 在其中一条成立时成立（PLC 的 AND 和 OR），最多三层深、八个部分，并且没有自己的变量。丢失变量会让 `all` 不成立，而 `any` 凭其他规则仍然成立。指示灯也可以用 `lit` 规则代替它的变量，用于由比较或组合点亮的指示灯（`"lit": {"tag": "plc/Mode", "op": "eq", "value": 3}`）；这时它不需要变量。规则中的变量是界面所指明的变量，所以界面文件会列出它们并和其他内容一起移动。符号除了颜色，还用文字说明状态（说明文字和标题），变量处于报警或刚从报警恢复时画成红色或暖色，变量没有有效读数时变淡并显示“no reading”。当人们要求系统减少动态效果时，动画会停止。这些符号是 HotLoop 为 HotLoop 画的，没有借用任何别人的。带变量的符号被点击时会打开该变量，就像平面图上的图钉。它不下任何命令：要下命令，请在旁边放一张 `setpoint` 或 `button` 卡片。在构建器里，可以用指针拿起并移动符号，或用方向键（Shift 一次移动十个像素），也可以直接输入像素数值。

  **工艺符号和管道。**symbols 卡片同时也是 P&ID。除上述类型外，它还可放置 `controlvalve`、`checkvalve`、`compressor`、`heatexchanger`、`filter`、`vessel`、`flowmeter`、`instrument`（ISA 气泡：其 `label` 是字母，并显示其变量的数值）、`junction`、`source` 和 `sink`。符号有 `rot`（`90`、`180` 或 `270`），可绕其中心每次转四分之一圈；文字不会转动。大多数符号有连接点：泵的 `in` 和 `out`，罐的 `top`、`bottom`、`left-1` 到 `left-3` 以及 `right-1` 到 `right-3`，阀门的 `w` 和 `e`，等等。管道连接其中两个：

  ```json
  "pipes": [
    { "id": "tank-out", "from": { "symbol": "tank-1", "port": "bottom" },
      "to": { "symbol": "p1", "port": "in" }, "medium": "water", "tag": "plc/Flow" }
  ]
  ```

  只存储被连接的内容。页面在绘制管道的任何地方都会计算路径：直角，留出间隙绕开页面上的每个符号，拐角尽量少，从符号出来的管道朝其连接点所面向的方向出去。移动符号时，其管道会在移动过程中重新规划路径，在构建器中和已保存的文件中都是如此。T 形是带有三根管道的 `junction` 符号（其点 `n`、`e`、`s` 和 `w` 都在其中心），在构建器中把一根管道放到另一根管道上，会为您用一个连接点把那根管道分开。`medium` 是以下之一：`process`（默认）、`water`、`wastewater`、`fuel`、`oil`、`air`、`steam`、`gas`、`chemical`、`coolant`、`hydraulic`、`vacuum`、`nitrogen`、`power` 或 `signal`。每种都有自己的颜色，signal 和 power 还有各自的线型，所以管道绝不会仅靠颜色来区分。`tag`（配合 `invert`）说明介质何时在管道中从 `from` 流向 `to`，`flow` 则用规则来说明，即符号的 `show` 和 `colors` 所用的同一类规则。两者都没有的管道会画成充满且静止。`label` 沿管道最多 24 个字符。一根管道带一个变量或一条规则，不能两者都带。一个页面最多容纳 120 个符号和 240 根管道。

  **工具栏。**每张 symbols 卡片在查看和构建时，右上角都有一个工具栏：放大、缩小、适应页面、小地图和高性能视图。缩放也可以用 Ctrl 加滚轮（单独滚动滚轮仍会滚动 Glass 画面）、页面上的 `+`、`-` 和 `0`；拖动页面可平移。放大后，小地图会显示整个页面，并用一个框标出您所在的位置，在其上按下或拖动即可前往那里。高性能视图是 ISA-101 的灰色页面：灰色设备和灰色管道，运行或打开用更深的填充代替绿色，管道的介质以旁边的简短代码表示（W 表示水，S 表示蒸汽，SIG 表示信号），只有处于报警或被规则着色的内容才有颜色。把 `view` 设为 `hp` 会让页面以该视图打开；工具栏可为查看者双向切换，且不会因此存储任何东西。只有在人们没有要求系统减少动态效果时，流动才会有动画。
- **`markdown`** 构建为 DOM 节点，从不构建为 HTML，所以输入的任何内容都不可能变成标记或脚本。
- **`gauge`、`value`、`map`、`setpoint`** 在 Glass 画面保存之后其变量被删除时，会显示“此网关上已不存在”，而不是一个永远不动的表盘。

## The panel card

A `panel` card is a whole operator screen drawn the way an engineer laid it out: elements placed in a box (text, buttons, toggles, entries, bars, pictures, other boxes), each with the colors, text and visibility that follow the plant, and presses, releases and entries that do things. It is what a Perspective project comes across as ([Perspective import](/zh-hans/iot/perspective-import/)), and it is still a card: a screen file carries it, the roles that may open the Glass screen see it, and a card commands nothing of its own. Every write a button makes is a `POST /api/write` as the person who pressed it, and meets the same gate.

The config keeps the text people wrote, so a screen file reads like the screen it came from:

* `width`, `height`: the box the elements are placed in, scaled to the screen.
* `root`: a box. A box places its children by fraction (`mode` percent, `pos` x, y,   w, h from 0 to 1) or by pixel (`fixed`). Element types: `box`, `text`, `button`,   `toggle`, `input`, `number`, `image`, `bar`, `alarms`, `alarmlog`, `view`, `spark`,   `flow`, `alarmbanner`.
* `props`: what the element shows (`text`, `enabled`, `style`, and so on). A style is   an allowlist of CSS properties with no address in it.
* `bind`: a property and the expression that drives it, for example   `"style.backgroundColor": "if(tag(\"[edge]M1/Sts_Run\"), \"#D7E5DC\", \"#E1E5E7\")"`.   The language has `tag`, `if`, `isGood`, `getBit`, `numberFormat`, `toStr`,   `replace`, `now`, `dateExtract`, `dateFormat`, `upper`, `isAuthorized` and a few   more, the operators `+ - * / % = != < <= > >= && || !`, and `{view.params.x}`,   `{view.custom.x}`, `{page.props.path}` and `{session.props.auth.user.userName}`   references. A tag with no good reading is a bad value, and `isGood` tells it apart.
* `on`: an event (`action`, `press`, `release`, `cancel`, `leave`, `startup`,   `shutdown`) and the handler, a small Python: assignment, `if`, `for`, `def`,   calls, lists, dicts, slices, the arithmetic and bit operators. It reads and writes   tags, opens and closes popups, navigates, checks the person's security levels and   queries alarms. A handler that calls anything else cannot be saved.
* `params`, `custom`: the panel's parameters and its own values, each with an   expression that keeps it current. A faceplate takes its parameters from whatever   opened it.
* `path`, `route`, `hidden`, `popup`, `docks`: how the others open it, the address it   is a page at, whether the switcher lists it, how a popup opens, and the panels   drawn along its top and bottom.
* `spark`: a small trend of one tag from the history (`props.tag` or a binding on   `tag`, `minutes`, `step`, `min`, `max`, `threshold`, `color`, `unit`, `format`), ending   at the reading the page holds now. `flow`: a track that moves while its `active`   binding is true (`direction` 1 or -1, `thickness`, `color`), still when it is not,   and still for a person who asks their device for less motion. `alarmbanner`: the   worst alarm standing, its priority by number and shape as well as color, the count   at each priority, and Acknowledge for whoever holds `alarms.ack` (`readOnly: true`   leaves the button off, for a wall board).
* `themes`: the CSS custom properties a panel's styles read as `var(--name)`, one set   for `light` and one for `dark`, applied as the person switches theme. A panel with   one set draws it in both. `phone`: the `path` of the panel a screen under 700   pixels wide draws in its place, laid out for a phone at its natural size.
* `tags`: which device each tag provider is. `[edge]A/B` is the tag `A/B` on the   device `tags.edge` names, so moving a panel to another PLC is one entry   (`remap.devices`).

Saving parses everything and names every problem by element. A panel screen can be 4 MiB with its pictures inside.

## 墙面看板

墙面看板是 Glass 画面 `wall`，kind 为 `wall`。它始终存在，不能删除，也没有卡片：它的仪表盘是固定在 Board 屏幕上的变量，保存在看板自己一直以来的设置里。`GET` 和 `PUT /api/board`、`#board` 地址、固定变量的选择器和拖动排列都保持不变。

成为 Glass 画面带来的好处，是切换栏（它是每个 Glass 画面上的第一个标签，Board 上也有这个栏）和分配：它可以提供给部分角色，可以成为某个角色的主页，也可以属于某块物理屏幕。墙上的电视打开 `/?screen=wall-tv`，得到的是没有页眉和标签页的 Board。

## 角色和屏幕

**按角色。** `roles` 决定向谁提供 Glass 画面。`homeFor` 决定角色落在哪里。主页为 `line-2` 的操作员打开 HotLoop 时看到的是 2 号线。地址中带有 URL 片段（`#alarms`）时，页面会打开到地址指定的位置。

**按屏幕。** 屏幕是一台物理显示器。用 `/?screen=<name>` 打开 HotLoop，就会显示 `screens` 中带有该名称的 Glass 画面，没有页眉，没有标签页，触控目标更大，因为走过面板电脑的人用不着一个退出页面的入口。没有任何 Glass 画面使用的名称，会明确说明这一点，而不是显示别的东西。

**A panel signs people in, not itself.** With nobody signed in it shows a single "PIN or badge" field. An operator types their PIN, or scans their badge (a keyboard-wedge reader types it into the field), and the panel opens the Glass screen. Their name and a **Sign out** button sit in the corner, since the header that would show them is gone. Every write a button on that Glass screen makes goes through Safe writes as that person, and the audit trail and the Logbook name them: "olga wrote 250 to line-02/Speed", not "panel-3". After fifteen minutes of nobody touching the screen (a setting) the panel signs them out and goes back to the field, and a write sent after that is refused. An admin gives each person a code under **Settings, Users**. The whole of it, what a badge is, how the code is stored and what it does not do, is in [Authentication and users](/zh-hans/iot/authentication/#自助终端面板pin-或工牌以及空闲退出).

在您自己的电脑上，这些都不适用：您用密码登录，按钮的写入直接通过闸门并记在您名下，也没有空闲退出。以前在有 PIN 之前不得不采用的做法，即用一个固定的操作员账号登录的面板，仍然可用，并且仍以该账号写入。不要给共享面板这样的登录。

This is what Glass panel mode is: a Glass screen with `screens` set, on a machine that opens that address, with the people at it signing in by PIN or badge.

## 搭建

持有 `dashboards.write` 的人（管理员）会在 Glass 画面上看到 **编辑**，在栏里看到 **新建 Glass 画面**。编辑时：

- 卡片是惰性的，所以抓住按钮去移动它不会按下它；
- 把一张卡片拖到另一张上就放到那里，或使用卡片工具栏上的箭头，手机用的就是这个，因为触摸屏不会启动拖动；
- 拖动角落来调整大小：宽度吸附到十二列中的一列，高度吸附到一行；
- 齿轮编辑卡片，复制按钮复制它，叉号删除它；
- **设置** 是名称、提供给谁、对谁首先打开、它的物理屏幕以及在切换栏里的位置。

点击 **保存** 之前什么都不会保存。**放弃** 会丢弃更改。保存时出现 `409` 表示有人先保存了：页面会提议载入他们的版本。

**导出**（在编辑旁边）把屏幕上的 Glass 画面保存为文件，**导入**（在栏里新建 Glass 画面旁边，供持有 `dashboards.write` 的人使用）把文件载入这个安装，所以一块屏幕就是客户的数据，可以在不同安装之间移动，无需任何人重新搭建。见[屏幕文件](/zh-hans/iot/screen-file/)。

## 布局

| 宽度 | 列数 | `w` 的卡片占用 |
|---|---|---|
| 超过 1100 px | 12 | `w` |
| 700 到 1100 px | 6 | `w` 的一半，向上取整 |
| 480 到 700 px | 2 | 一列，`w` 超过 4 时占两列 |
| 低于 480 px | 1 | 全部 |

宽布局上行高 76 px，间距 16 px。在手机上，卡片的高度由内容决定，并有一个来自行数的下限，所以不会有东西被截掉。切换栏在自身内部横向滚动，页面永远不会横向滚动。

## 在手机上

网页界面可以安装到手机上，没有连接时也能打开。它是同一个页面，加上清单文件、图标和 service worker，由 HotLoop 自己提供，所以服务器上不用构建任何东西，也不用安装任何东西。

**安装。** 在 Android 上，Chrome 菜单里有 **安装应用**。在 iPhone 上，Safari 的分享菜单里有 **添加到主屏幕**。它以全屏打开，显示工厂的名称，在 Android 上长按图标可以直接进入报警和 Glass。浏览器只会在 **https** 或 `localhost` 上安装页面并运行 service worker。在工厂普通的 `http://` 地址上，HotLoop 仍然像以前一样在标签页里打开，但不能安装，也不能离线工作。请在手机前面放一个证书（用您已有的入口或反向代理）。浏览器无法安装时会告诉您原因：Chrome 开发者工具，Application，Manifest。

**它保存什么。** 页面本身，以及人们查看的各类读取的最后一次回应：报警列表、Glass 画面、读数和实体状态、设备和变量、状态、设备树和看板。页面打开并连接期间，它每分钟请求一次这些内容，这样打开时就有东西可看，手机放在口袋里时则不请求。没有连接时打开，页面会加载，报警列表和 Glass 画面显示手机上次看到的内容，底部有一条横栏说明这一点，并附上时间：

```
Offline. This is what this phone last saw as of 10/22/2026, 05:42:23. Nothing you
do here is sent until the connection is back.
```

连接恢复后几秒内，这条横栏消失，屏幕用实时回应刷新，实时推送重新连接。

**离线且从未登录。** 装了应用但没有登录的手机（从没登录过，或已退出登录，这会清空它保存的内容），在没有连接时没有东西可显示，所以它显示登录屏幕并说明原因：从这里 HotLoop 没有应答，而它会不断重试。HotLoop 一应答，页面就自动重新加载进入真正的登录。它绝不会显示一个什么内容都没有的应用。

**它绝不做的事。** 任何会改变东西的操作，都不会从离线页面发出。写入，无论是向变量写值、脚本、配方还是确认，都会在离开页面之前被拒绝，并附上原因：

```
You are offline, so nothing was sent. Everything here is as of 10/22/2026, 05:42:23.
Try again when the connection is back.
```

service worker 不会应答、保存或排队任何写入，其中也没有后台同步。给设备的命令，只会由看着实时回应的人发出，没有连接时按下的按钮不会在某处等着以后发出去。从通知里确认是另一回事，同样需要网络：ntfy 应用按的是它自己的按钮。

**它不保存什么。** 实时推送、趋势和历史、日志簿、设置、用户、升级策略，以及与通知有关的一切。有些太大，而且每次都不同，不值得保存，有些包含不该放在手机缓存里的东西（人们的 ntfy 主题、账号），所以这些屏幕需要 HotLoop 应答。

**在手机上。** 保存的内容放在那部手机的浏览器缓存存储里，最多 200 条回应，最旧的先丢弃。**退出登录会清空它**，会话过期或被撤销也会（第一个 `401` 就清空）。只有已登录的会话才会被保存，所以离线的手机绝不会打开别人的数据。新的 HotLoop 版本有自己的页面缓存，旧的会被删除；有连接时页面总是实时获取，所以新版本或改名后的工厂在下次打开时就会显示。

同一项测试会把服务器拿掉，页面和 worker 都一样，然后重新加载：页面能打开，报警列表和 Glass 画面显示保存的内容，对变量的写入和确认都被拒绝，连接恢复后报警仍是未确认状态、写入审计为空，退出登录会清空保存的内容。在裸机上运行（2026-11-17），包括安装到真实的手机、iPhone 上的 Safari，以及真实工厂 Wi-Fi 掉线的情况。

## 权限

| 权限 | 查看者 | 操作员 | 管理员 |
|---|---|---|---|
| `dashboards.read` | 是 | 是 | 是 |
| `dashboards.write` | 否 | 否 | 是 |

读取是每个角色都有的，按 `roles` 过滤。写入归管理员。按下卡片时能做什么，取决于按下者自己的权限：查看者看到的写入按钮是禁用的，即使绕过了这一点，服务器也会拒绝。

## API

| 方法 | 路由 | 权限 |
|---|---|---|
| `GET` | `/api/dashboards` | `dashboards.read` |
| `POST` | `/api/dashboards` | `dashboards.write` |
| `GET` | `/api/dashboards/{id}` | `dashboards.read` |
| `PUT` | `/api/dashboards/{id}` | `dashboards.write` |
| `DELETE` | `/api/dashboards/{id}` | `dashboards.write` |
| `GET` | `/api/dashboards/{id}/export` | `dashboards.read` |
| `POST` | `/api/dashboards/import` | `dashboards.write` |

带请求体和错误的参考在 [HTTP API](/zh-hans/iot/api/#glass) 中。每一次创建、保存和删除，都会作为对主体 `dashboard:<id>` 的 `config` 事件记录在案，所以日志簿能说明是谁改了面板上显示的内容。

这张表是 `dashboards`，在 PostgreSQL、TimescaleDB 和 SQLite 的迁移 0023 中添加。它只增不减（[迁移只增不减](/zh-hans/iot/migrations/)）。墙面看板的行不是由迁移创建的，而是应用程序在第一次被请求时创建的，所以从 Glass 画面出现之前的备份恢复的数据库，也会重新得到它。

## 这里没有的

- **Pixel-exact layouts.** See above. If a machine's HMI really needs a   control at a fixed spot, that is a screen built for that machine, and it is not   what this is.
- **按卡片设置可见性。** Glass 画面提供给角色，卡片不是。两类读者要看不同的卡片，就是两个 Glass 画面。
- **瓦片地图。** 见 `map` 卡片。
- **Edge Relay 中的 Glass 画面。** 它没有界面。
