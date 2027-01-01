---
title: "高性能 HMI 与 Web HMI"
description: "在浏览器里使用的高性能 HMI 与 Web HMI 软件。HotLoop Glass 可在面板、墙屏和手机上运行。免费，无需许可证密钥。"
sidebar:
  label: "Glass"
---

每个工位一个界面的工厂，最后会有四十个没有工程师就没人能改的界面。HotLoop Glass 用卡片页面取代它们，这些页面由现场的人一次建好。仪表、趋势、实体列表、启动水泵的按钮，以及把温度放在各区域位置上的平面图。工厂需要多少就建多少。把每一个交给需要它的角色，或交给它所在的那一块屏幕。旧的 Board 也只是其中之一。

Glass 在 HotLoop IoT、Edge 和 Gateway 里，Relay 没有界面，也没有 Glass 界面。Glass 面板模式完全由本页构成，所以本页的其余部分照常阅读。

## 为 ISA-101 而建的高性能 HMI

杂乱的画面会拖慢操作员。HotLoop Glass 为你提供符合 ISA-101 的高性能操作画面，产线再忙也保持清爽。[与工程师聊聊](https://hotloop.io/talk-to-an-engineer/)。

## 操作员一眼就能读懂的 ISA-101 HMI

ISA-101 HMI 是保持画面干净的方法。HotLoop Glass 遵循这套做法，让团队看到产线的状态，而不是一面色彩墙。[免费试用 HotLoop](/zh-hans/iot/install/)。

## 浏览器里的 Web HMI 与基于 Web 的 HMI 软件

别再为每个工位单独做一个客户端。HotLoop Glass 是在浏览器中打开的 Web HMI，也是基于 Web 的 HMI 软件。[免费试用 HotLoop](/zh-hans/iot/install/)。

## 用现成设备就能用的移动 HMI 与浏览器 HMI

移动 HMI 与浏览器 HMI，意味着同一个画面出现在手机、平板或面板上。HotLoop Glass 就是这个画面，也是自适应的 HMI 软件：同一套布局从面板 PC 一直适配到手机。[下载 HotLoop](/zh-hans/iot/install/)，在手机上打开 Glass。

## 为什么 Glass 界面从不指挥工厂，也从不需要手机版布局

**卡片不发出任何指令。**对任何一页按钮来说，第一个设计问题是，这一页是否是运行工厂的第二种方式。它不是。卡片点名一个变量、实体、脚本或配方，浏览器对它做的，与其他每个界面做的一样。写入按钮提交到 `POST /api/write`。实体的控件调用 `POST /api/services`。脚本按钮打开 Scripts 界面的运行提示，配方卡片打开 Recipes 界面的应用抽屉。它们各有自己的权限，并且都经过 Safe writes，所以 Glass 界面也不可能成为绕过的办法。`dashboards.write` 把守的是谁来决定按钮是什么。那是工程师的决定，与编写脚本同样的原因，只有管理员可以。

所以管理员保存的 Glass 界面，在操作员按下什么之前，什么都不做。按下之后发生的事，与在其他任何界面上按下完全相同，连审计行都一样。

**布局是流，不是坐标。**卡片按阅读顺序排列。每张卡片只说明它占十二列中的几列、几行高，并不知道自己落在哪里。面板电脑上是十二列，旁边开着另一个窗口的笔记本上是六列，平板上是两列，手机上是一列。按像素定位的布局，只在恰好一块屏幕上是对的。Glass 面板模式必须在机器拥有的任何屏幕上都是对的。

所以没有人需要去做手机版，因为根本没有手机版。

**保存会标明版本。**两个人编辑同一个 Glass 界面，发生在交接班的时候。保存会带上它打开时的 `version`。过期的保存会被拒绝，返回一个说明谁先保存的 `409`。没有这一点，第二个按下 Save 的人，会删掉第一个人一下午的工作，而双方都看不到。

## 每个 Glass 界面背后的模型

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

- **`id`** 是小写字母、数字、连字符和下划线，以字母开头。它在地址里，永不改变，`wall` 属于墙面看板。 - **`kind`** 是 `cards`，墙面看板则是 `wall`。 - **`roles`** 是可以看到这个 Glass 界面的角色。为空表示每个角色。持有 `dashboards.write` 的人无论它怎么写，都能看到每个 Glass 界面，因为他们需要修复别人都打不开的那个。没有被提供该界面的角色，按名称访问会得到 `404`。查看者无法通过询问得知有什么存在。 - **`homeFor`** 是在没有地址指定任何内容时，它为哪些角色打开。一个角色最多有一个，而且这个 Glass 界面必须提供给它作为主页的角色。 - **`screens`** 是它所对应的物理屏幕。一个屏幕名属于一个 Glass 界面。 - **`position`** 决定切换器的顺序，新界面排在最后。 - **`cards`** 按阅读顺序排列，每个 Glass 界面最多 60 张，全部合计 2 MB。 - **`version`** 每次保存加一。

卡片有一个 `id`，在它的 Glass 界面里唯一，由页面生成。它有 `type`、可选的 `title`、`w`（1 到 12）和 `h`（1 到 8）。它的 `config` 取决于类型。省略 `w` 和 `h`，就使用该类型的默认值。config 会被严格检查。类型没有的键是错误，保存下来的内容会填满每个默认值。卡片点名的变量、实体、脚本或配方如果不存在，保存 Glass 界面时会被拒绝。对没有标为可写的变量的按钮，或数字超出变量范围的按钮，也一样。关卡会拒绝每一次按下，而该听到这一点的，应当是构建它的人，不是按下它的人。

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
| `machine` | 一台机器一个磁贴：它的状态、阶段、循环用时、两到四个读数和一条小趋势线，点按一下即可打开它的屏幕 | `running`, `fault`, `online`, `stage`, `clock`, `readings`, `trend`, `screen` | 3 x 3 |
| `bits` | 把报警或状态位显示为由命名单元格组成的紧凑网格 | `bits`, `tone` | 4 x 2 |
| `symbols` | 一台机器或一个工艺过程的图：符号按像素放在背景上，由管道连接，根据其变量绘制 | `image`、`width`、`height`、`symbols`、`pipes`、`view` | 8 x 5 |

关于那些不太明显的卡片，这里是值得了解的内容：

- **`button`** 按保存时的类型发送 `value`。数字就是数字，`true` 是布尔值，字符串是文本。`1` 和 `1.0` 对 PLC 来说是不同的写入，而关卡按 JSON 类型判断，所以卡片绝不会把其中一个变成另一个。`confirm` 默认开启，除非关闭，此时卡片会带着当前值和一个写入审计记录的理由，询问“this commands real equipment”（留空则为 `Glass screen <id> / <card>`）。关闭它是工程师为那种按住按钮本身就是目的的面板所做的决定。Settings 界面的“Confirm before writing”会把它改回开启。 - **`alarms`** 列出整个工厂的报警，除非您把它指向某处。`devices` 是设备 id 列表。`equipment` 是来自 `GET /api/equipment` 的设备树节点 id 列表。节点可以在任何层级：站点、区域、产线或单元。一个节点代表放在它位置及其之下的每台设备，所以一个区域的页面显示该区域的报警，不显示别人的。两者都给时，只要报警属于其中任何一个就会列出。省略它们或留空，卡片就是整个工厂，这也是这些字段出现之前保存的每张卡片的行为。数量上限按过滤后剩下的来计，`outstanding` 仍会去掉已恢复正常且已确认的。限定在一个没有报警的位置的卡片会写“here”，所以没人会把它当成一个平静的工厂。所属设备树节点后来被删除的卡片，会如实说明，而不是显示一个空列表。设备树节点以节点的 id 保存，所以重命名或移动节点绝不会破坏卡片。设备或节点不存在时，HotLoop 在保存时会拒绝这个 Glass 界面。在构建器里您输入路径（`Plant 2 / Scrubbers / Kettle 3`），它保存 id。这张卡片读取设备树，所以角色需要 `equipment.read`，操作员和查看者都有。

```json { "id": "kettle-alarms", "type": "alarms", "title": "Scrubber alarms", "w": 6, "h": 3, "config": { "outstanding": true, "limit": 10, "equipment": [14], "devices": ["oven-1"] } } ```

- **`trend`** draws the window you asked for, ending now, and not only the span the readings happened to cover. `minutes: 480` is an axis of the last eight hours, with a tick on each round hour in the time zone of whoever is looking. A tag that has not moved is a flat line at its last good reading. That is what a stopped mill or a closed valve looks like. The historian keeps a reading only when a value moves past its deadband, so a window can hold one reading, or none. Nothing on the line is made up. What the tag held when the window began is its last good reading before it (`GET /api/history` says so with `carry=true`). The line is that value from the start of the window to the first reading inside it. After the last reading, it is held to the last time the tag was heard from and never past now. There is no line before the first reading anybody has. A tag whose last reading before the window was bad has no carry at all, because what it held is not known. A stretch of bad readings is a gap, the same as it always was. One reading on its own is a line to now, or a dot if there is nowhere to draw it to.

The legend names each line by the tag's own name, the same name the number card shows, without the device in front. Two lines with the same name from different devices keep their full ids, so you can tell them apart. `labels` is an optional object from a tag in `tags` to the text you want instead, 1 to 80 characters. HotLoop refuses a label for a tag that is not plotted. The hover tooltip always has the full id next to the label.

```json { "id": "mills", "type": "trend", "title": "Mill temperatures", "w": 6, "h": 3, "config": { "tags": ["plant-5-temperatures/Large Sand Mill Temperature", "plant-5-temperatures/Small Sand Mill Temperature"], "minutes": 480, "labels": { "plant-5-temperatures/Large Sand Mill Temperature": "Large mill" } } } ```

- **`camera`** 在浏览器里加载这个地址，而不是在服务器上。打开这个 Glass 界面的每个角色都能读到卡片的 config。所以保存 Glass 界面时，HotLoop 会拒绝带有登录信息或令牌的地址。请使用工厂网络里不需要登录的地址，或者加上登录信息的代理。静态图每隔 `refreshSec` 秒带着 `_hl` 查询参数重新获取一次，所以浏览器不会永远显示第一张。 - **`map`** 是带标记的图片。图片是一个 http(s) 地址，或上传到卡片里的文件（png、jpeg、webp 或 gif，最大 500 KB，存放在卡片里）。标记是变量，按图片宽度和高度的百分比放置，所以无论什么大小，它们都留在放置的位置。这是平面图，不是街道地图。瓦片地图需要互联网上的瓦片服务器，而工厂的面板电脑通常连不上。 - **`setpoint`** 用于有人输入的数字，例如温度、速度或液位。输入框知道变量的单位（或卡片的 `unit`）和它的限值。限值是 `min` 和 `max` 一起给出，卡片没给时就是变量自己的范围。卡片只能缩小变量的范围，不能放宽。无论卡片怎么说，Safe writes 都会拒绝超出变量范围的值。保存 Glass 界面时，HotLoop 会拒绝提供更多的卡片。它也拒绝用在存放文本或开关的变量上的卡片，那些用 `button`。超出限值、偏离 `step` 或不是数字时，输入框下面会这样说明，**Set** 保持关闭。****Set** 会先询问，带上当前值和一个写入审计记录的理由。只有当卡片建立时 `confirm` 已关闭、而且 Settings 没有把它改回来时，它才会跳过询问。然后它经过 `POST /api/write`，带着与其他每次写入相同的总写入开关、可写标志、角色权限和审计行。卡片随后等待设备的读数显示这个值。它再观察两秒，并说明设备里是什么： - “Read back 70 C from the device: it is the value sent”。 - “The device took 70 C and then changed it to 60 C”，这是 PLC 接受了写入、又把它拉回自己的限值时的情况。 - “The device reports 60 C, not 70 C”，这是读数始终没有显示它时的情况。

“in the device now”这一行始终是实时读数。它也会显示 PLC 程序之后覆盖这个值。当设备没有良好读数时，比如 PLC 关机或连不上，输入框和 Set 会关闭。卡片会说明设备没有应答。写入只会被拒绝。 - **`symbols`** 是一台机器的图。`width` 和 `height` 是页面自己的像素尺寸（省略时为 800 × 450）。`image` 是可选的背景，一个 http(s) 地址，或上传到卡片里的图片，与 `map` 相同。`symbols` 是一个列表，列出从左上角起按像素放置的东西：`{"id": "p1", "type": "pump", "x": 120, "y": 300, "tag": "plc/bPumpRun"}`。页面作为一幅缩放的图来绘制，所以无论卡片多大、在手机上，每个符号都保持在原来的位置。类型有： - `pump`、`motor` 和 `fan`，变量为开时旋转。 - `valve`，开或关。 - `tank`，在 `min` 和 `max` 之间填充，或按变量的范围，或 0 到 100。 - `heater` 和 `lamp`，开时亮起。 - `pipe`，可选的变量为开时，里面的东西流动。 - `readout`，数字，带 `unit` 和 `decimals`。 - `label`，固定文字。

`invert` 把变量反过来读。指示灯的 `tone`（`ok`、`warn`、`bad` 或 `info`）是它亮起的颜色。运行灯是绿色，故障灯是红色，变量只说明它是否亮。

任何符号都可以带两条读取变量的规则。`show` 让符号只在规则成立时出现（`"show": {"tag": "plc/bDoorOpen", "op": "off"}`）。不成立时，符号不绘制。构建器会把它淡化显示，所以仍可选中。`colors` 最多四条规则，每条带一个 `tone`（`ok`、`warn`、`bad` 或 `info`）。第一条成立的规则会用那个色调给符号上色，不管它自己的变量怎么说。都不成立时，按原样绘制。规则包含 `tag`、`op`，以及需要的比较所用的 `value`。op 有 `on`（变量不为 0，默认）、`off`、`eq`、`ne`、`gt`、`ge`、`lt` 和 `le`。变量没有良好读数的规则不使任何东西成立，也不隐藏任何东西，所以连接丢失绝不会让符号消失。规则也可以组合规则。`{"all": [...]}` 在它们全部成立时成立，`{"any": [...]}` 在其中一个成立时成立，就像 PLC 的 AND 和 OR。它们最多嵌套三层、八个部分，本身没有变量。变量丢失会使 `all` 不成立，而 `any` 靠其他规则仍成立。指示灯可以用 `lit` 规则代替变量。用在由比较或组合点亮的指示灯上（`"lit": {"tag": "plc/Mode", "op": "eq", "value": 3}`），这时它不需要变量。规则里的变量是界面点名的变量，所以界面文件会列出它们，并与其余内容一起移动。

符号除了用颜色，还用文字说明它的状态，有说明文字和标题。变量处于报警或刚从报警恢复时，它画成红色或暖色。变量没有良好读数时，它淡化并标出“no reading”。当用户要求系统减少动态效果时，动画会停止。HotLoop 的符号是为 HotLoop 自己绘制的，没有借用任何东西。带变量的符号被点击时会打开那个变量，就像平面图上的图钉。它不发出任何指令，所以要指令，请在旁边放一张 `setpoint` 或 `button` 卡片。在构建器里，您用指针或方向键移动符号（Shift 移动十个像素），或直接按数字给出它的像素。

**工艺符号和管线。**符号卡片也是一张 P&ID。除了上面的类型，它还能放置 `controlvalve`、`checkvalve`、`compressor`、`heatexchanger`、`filter`、`vessel`、`flowmeter`、`instrument`、`junction`、`source` 和 `sink`。`instrument` 是 ISA 气泡：它的 `label` 是那些字母，它显示它的变量的数值。符号有 `rot`（`90`、`180` 或 `270`），围绕它的中心每次转四分之一圈。文字不转。大多数符号有连接点。水泵有 `in` 和 `out`。储罐有 `top`、`bottom`、`left-1` 到 `left-3`，以及 `right-1` 到 `right-3`。阀门有 `w` 和 `e`。管线把其中两个连起来：

  ```json
  "pipes": [
    { "id": "tank-out", "from": { "symbol": "tank-1", "port": "bottom" },
      "to": { "symbol": "p1", "port": "in" }, "medium": "water", "tag": "plc/Flow" }
  ]
  ```

  只有连接起来的内容会被保存。页面在绘制管线的地方算出路径。它使用直角，在每个符号周围留出间隙，并尽可能少拐弯。管线按连接点朝向的方向离开符号。移动符号时，它的管线会随着移动重新走线，在构建器里和已保存的文件里都一样。T 形是一个带有三条管线的 `junction` 符号（它的点 `n`、`e`、`s` 和 `w` 都在它的中心）。在构建器里，把一条管线放到另一条管线上，会替您用一个 junction 把那条管线拆开。

`medium` 是 `process`（默认）、`water`、`wastewater`、`fuel`、`oil`、`air`、`steam`、`gas`、`chemical`、`coolant`、`hydraulic`、`vacuum`、`nitrogen`、`power` 或 `signal` 之一。每种都有自己的颜色。信号和电力还有自己的线型，所以绝不会只靠颜色区分两条管线。`tag`（可带 `invert`）说明介质何时在管线里从 `from` 流向 `to`。`flow` 用规则说明这一点，规则与符号的 `show` 和 `colors` 所用的相同。两者都没有的管线画成充满且静止。`label` 沿管线最多 24 个字符。一条管线只带一个变量或一条规则，不能两者都带，一个页面最多容纳 120 个符号和 240 条管线。

**工具栏。**每张符号卡片的右上角都有一个工具栏，查看时和构建时都有。它有放大、缩小、适应页面、小地图和高性能视图。缩放也可以用 Ctrl 加滚轮，或页面上的 `+`、`-` 和 `0`。单独滚动滚轮仍是滚动 Glass 界面。拖动页面可以平移。放大之后，小地图显示整个页面，并用一个框标出您所在的位置。按住或拖动它就能到那里。

高性能视图是 ISA-101 的灰色页面。它用灰色画设备和灰色画管线。运行或打开用更深的填充，而不是绿色。管线的介质以旁边的一个短代码显示（W 表示水，S 表示蒸汽，SIG 表示信号）。只有处于报警或被规则上色的东西才有颜色。把 `view` 设为 `hp`，页面就以它打开。工具栏为查看的人在两者之间切换，不会保存任何东西。只有当用户没有要求系统减少动态效果时，流动才有动画。 - **`machine`** 是一张卡片上的一台机器，所以四十台机器是四十个磁贴，不是四百张卡片。卡片的标题是机器的名称。它的状态是按这个顺序第一个符合的。`fault` 规则成立时是 **fault**，给定的 `online` 规则不成立时是 **offline**。`running` 规则成立时，或没有 `running` 规则而阶段大于零时，是 **running**。否则是 **idle**。一台还没有任何消息的机器是 idle，画得很平静，不是错误。没有良好读数的变量绝不会让机器变成 fault 或 offline。规则就是符号的规则：`tag`、`op`、`value`，以及它们的 `all` 或 `any`。所以让指示灯亮起的那条规则，也说明一台机器正在运行。

`stage` 是一个变量，`names` 把阶段号（作为文本）映射到它的名称。例如 `{"tag": "dryer-5/stage", "names": {"1": "Freeze"}}`。没有名称的数字，按用户的语言读作“Stage 3”，零读作没有阶段。`clock` 是循环中的时间，来自 `hours`、`minutes` 和 `seconds` 变量（任意几个），循环进行时显示为 `3:25`。空闲机器的寄存器保存着它上一个循环，所以它什么也不显示。

`readings` 最多六个数字。每个带有 `tag`、`label`（绝不是原始变量名）以及可选的 `unit` 和 `decimals`。否则适用变量自己的单位。`invalid` 列出设备为“没有传感器”而发送的值，例如在某些 PLC 上，读到开路的热电偶发送的 2519。`min` 和 `max` 给出可信的范围，所以超出任何一端的读数显示为破折号。没有良好读数的也一样，哨兵值绝不会被当作温度。

`trend` 是读数下面某个变量的一条小线。它接受 `tag` 和 `minutes`（5 到 10080，省略时为 60）。`screen` 是点按后打开的 Glass 界面的 id。保存界面时，HotLoop 不查找它，因为界面可以按任意顺序保存。界面缺失，或没有提供给这个人时，磁贴没有链接。在墙面显示屏上（见下文），磁贴不是链接。

磁贴不发出任何指令，所以它不点名任何写入变量。它的字号根据磁贴自己的宽度确定，在墙面显示屏上还根据高度确定。所以磁贴在手机上和电视上读起来一样。下面是一张完整的机器卡片：

```json
{
  "id": "d5", "type": "machine", "title": "Dryer 5", "w": 3, "h": 3,
  "config": {
    "running": { "tag": "dryer-5/cycle_running" },
    "fault": { "tag": "dryer-5/fault" },
    "stage": { "tag": "dryer-5/stage", "names": { "1": "Freeze", "2": "Dry" } },
    "clock": { "hours": "dryer-5/cycle_02", "minutes": "dryer-5/cycle_01" },
    "readings": [
      { "tag": "dryer-5/ice_bank_01", "label": "Ice bank 1", "unit": "°F", "decimals": 0, "invalid": [2519] },
      { "tag": "dryer-5/chamber_vac", "label": "Vacuum", "decimals": 2 }
    ],
    "screen": "dryer-5"
  }
}
```

- **`bits`** 是以命名位表示的报警或状态字，最多 64 位。每一项有 `tag` 和 `label`。标签是它的全名，是单元格的提示文字，也是屏幕阅读器读出的内容。最多六个字符的可选 `short` 是单元格显示的内容，省略时显示编号。变量为开时，单元格按卡片的 `tone` 亮起：`bad`（默认）、`warn`、`ok` 或 `info`。单元格除了颜色，还用文字说明“on”或“off”。`invert` 把一位反过来读。没有良好读数的位呈暗色，带虚线边缘，它既不是亮起，也不是错误。在网格下面，卡片说明有多少位为开，并点出前三个的名称。 - **数字绝不会被截断。**`value` 卡片按卡片宽度调整它的数字大小。所以 `-1234.56` 和 `12345` 在窄卡片里也完整可读，单位也计入宽度。 - **`markdown`** 构建为 DOM 节点，绝不构建为 HTML，所以输入的任何内容都不会变成标记或脚本。链接是 `[text](https://...)` 或 `[text](screen:dryer-5)`。第二种在 HotLoop 内打开另一个 Glass 界面，`screen:` 后面的 id 是界面 id。只有这个人被提供了该界面时，它才是链接，在墙面显示屏上则不是。其他任何地方，它只读作它的文字。 - **`gauge`、`value`、`map`、`setpoint`** 在 Glass 界面保存之后，如果它们的变量被删除，就显示“not on this gateway any more”。您绝不会看到一个永远不动的表盘。

## 面板卡片

`panel` 卡片是按工程师布置的样子绘制的整个操作员界面。元素放在一个框里（文字、按钮、开关、输入框、条形图、图片、其他框），每个元素的颜色、文字和可见性都跟随工厂。按下、松开和输入都会做事。Perspective 项目导入后就是这个样子（[Perspective 导入](/zh-hans/iot/perspective-import/)），它仍然是一张卡片。界面文件带着它，能打开这个 Glass 界面的角色能看到它，而卡片自己不发出任何指令。按钮所做的每次写入，都是以按下它的人的身份发出的 `POST /api/write`，并经过同一道关卡。

配置会保留人写下的文本，所以画面文件读起来就像它来源的那张画面：

* `width`、`height`：放置元素的框，会按屏幕缩放。 * `root`：一个框。框按比例（`mode` 为 percent，`pos` 的 x、y、w、h 取 0 到 1）或按像素（`fixed`）放置它的子元素。元素类型有 `box`、`text`、`button`、`toggle`、`input`、`number`、`image`、`bar`、`alarms`、`alarmlog`、`view`、`spark`、`flow` 和 `alarmbanner`。 * `props`：元素显示的内容（包括 `text`、`enabled` 和 `style`）。style 是不含地址的 CSS 属性白名单。 * `bind`：一个属性以及驱动它的表达式，例如 `"style.backgroundColor": "if(tag(\"[edge]M1/Sts_Run\"), \"#D7E5DC\", \"#E1E5E7\")"`。表达式语言有 `tag`、`if`、`isGood`、`getBit`、`numberFormat`、`toStr`、`replace`、`now`、`dateExtract`、`dateFormat`、`upper`、`isAuthorized` 等。运算符有 `+ - * / % = != < <= > >= && || !`。它读取 `{view.params.x}`、`{view.custom.x}`、`{page.props.path}` 和 `{session.props.auth.user.userName}`。没有良好读数的变量是坏值，`isGood` 能把它区分出来。 * `on`：一个事件（`action`、`press`、`release`、`cancel`、`leave`、`startup`、`shutdown`）和处理程序。处理程序是一小段 Python，支持赋值、`if`、`for`、`def`、调用、列表、字典、切片，以及算术和位运算符。它读写变量，打开和关闭弹窗，导航，检查这个人的安全级别，并查询报警。调用其他任何东西的处理程序无法保存。 * `params`、`custom`：面板的参数和它自己的值，每个都有让它保持最新的表达式。面板会从打开它的地方取得参数。 * `path`、`route`、`hidden`、`popup`、`docks`：面板作为页面所在的地址、切换器是否列出它、弹窗如何打开、其他面板如何打开它，以及沿它顶部和底部绘制的面板。 * `spark`：来自历史的一个变量的小趋势线，终点是页面当前持有的读数。它取 `props.tag` 或 `tag` 上的绑定，加上 `minutes`、`step`、`min`、`max`、`threshold`、`color`、`unit` 和 `format`。 * `flow`：当它的 `active` 绑定为真时移动的轨道（`direction` 为 1 或 -1、`thickness`、`color`）。绑定为假时静止，对要求设备减少动态效果的人也静止。 * `alarmbanner`：当前最严重的报警，用编号和形状以及颜色显示优先级，带每个优先级的数量，以及给持有 `alarms.ack` 的人用的 Acknowledge。`readOnly: true` 会去掉这个按钮，用于墙面看板。 * `themes`：面板样式以 `var(--name)` 读取的 CSS 自定义属性，`light` 一套，`dark` 一套，随着用户切换主题而应用。只有一套的面板，在两种主题下都用它。 * `phone`：宽度小于 700 像素的屏幕用来代替的那个面板的 `path`，按手机的自然大小布局。 * `tags`：每个变量提供方对应哪台设备。`[edge]A/B` 是 `tags.edge` 所指设备上的变量 `A/B`，所以把面板移到另一台 PLC，只需一条（`remap.devices`）。

保存时会解析全部内容，并按元素指出每一个问题。一个面板画面连同其中的图片可以达到 4 MiB。

## 墙面看板保留您已经固定的每一个仪表

墙面看板是 Glass 界面 `wall`，类型 `wall`。它始终存在，不能删除，没有卡片。它的仪表是固定在 Board 界面上的变量，保存在看板自己原来的设置里。`GET` 和 `PUT /api/board`、`#board` 地址、固定选择器和拖动排列，都原样不动。

作为 Glass 界面，它有切换器和分配。它是每个 Glass 界面上的第一个胶囊，Board 也有这个栏。它可以提供给一些角色，可以是某个角色的主页，也可以属于某块物理屏幕。墙上的电视打开 `/?screen=wall-tv`，得到去掉标题栏和标签的 Board。

## 角色和屏幕

**按角色。**`roles` 决定谁能看到某个 Glass 界面，`homeFor` 决定角色落在哪里。主页是 `line-2` 的操作员，会在 Line 2 上打开 HotLoop。地址里带有 URL 片段（`#alarms`）时，页面就在地址所指的位置打开。

**按屏幕。**屏幕是一块物理显示器。用 `/?screen=<name>` 打开 HotLoop，它就显示 `screens` 里有该名称的那个 Glass 界面。它没有标题栏和标签，触摸目标更大。走过面板电脑的人不需要退出页面的办法。没有任何 Glass 界面使用的名称会如实说明，绝不会显示别的东西。

**墙面显示屏会适应它的屏幕。** 以这种方式打开的屏幕上，卡片共享显示屏的整个高度，所以为 1920 x 1080 电视做的看板，在 3840 x 2160 的电视上还是同一块看板，无需滚动：行是屏幕的等分切片，卡片的 `h` 说明它占几片，机器磁贴、位网格和数字卡片里的字号由卡片决定，所以一张卡片在房间后排也和旁边那张一样好读。把报警卡片放在第一个，它就在最上面。在地址后加上 `&theme=dark`（`/?screen=wall-tv&theme=dark`）就得到高对比度的深色显示；显示屏会记住它，所以地址只需要写一次，`&theme=light` 可以改回来。墙面显示屏上没有任何链接或按钮，所以那里的磁贴不会打开另一个屏幕。

**面板让人登录，不是自己登录。**没有人登录时，它显示一个“PIN or badge”输入框。操作员输入 PIN 或刷工牌，面板就打开这个 Glass 界面。键盘模拟式读卡器会把工牌输入到输入框里。他们的名字和一个 **Sign out** 按钮放在角落，因为本来显示它们的标题栏已经没有了。那个 Glass 界面上按钮所做的每次写入，都以这个人的身份经过 Safe writes。审计记录和日志簿写的是他们的名字：“olga wrote 250 to line-02/Speed”，而不是“panel-3”。十五分钟没有人触碰屏幕（可设置）后，面板会让他们退出登录，回到输入框。之后发出的写入会被拒绝。管理员在 **Settings、Users** 里给每个人一个代码。什么是工牌、代码如何存储、以及它不做什么，见[认证与用户](/zh-hans/iot/authentication/#自助终端面板pin-或工牌以及空闲退出)。

在您自己的电脑上，这些都不适用。您用密码登录，按钮的写入直接通过关卡并记录您，也没有空闲退出登录。在有 PIN 之前面板只能这样运行的方式，即用常驻的操作员账号登录的面板，仍然可用，并且仍以该账号写入。共用的面板不要给这样的登录。

这就是 Glass 面板模式。它是设置了 `screens` 的 Glass 界面，位于打开该地址的机器上，那里的人用 PIN 或工牌登录。

**面板不用键盘也能输入。**面板电脑上的浏览器是 Linux 上处于展台模式的 Firefox，它自己不绘制键盘。没有插任何东西的触摸屏无法输入 PIN 或设定值。所以当您点按一个输入框时，HotLoop 会沿屏幕底部绘制一个键盘：

- 登录时的 **PIN 键盘**，面板一要求 PIN 就出现（输错代码会让它重新出现）。PIN 以圆点显示，每一位数字，包括开头的零，都按输入保留 - 用于设定值、数字框和任何取数字的输入框的**数字键盘**，在允许负数的地方有符号键，在允许小数的地方有小数点。它把数字限制在输入框的最小值和最大值之内。会让数字超过最大值的数字被拒绝，键盘会说明限值是多少。在范围之外的数字上按 Enter 会保持打开并说明。键盘打开之后的第一个键会替换那个数字，所以设定值就是点按、输入、Enter - 用于文字的**键盘**，带有页面语言的字母。德语、法语、西班牙语、意大利语、挪威语、越南语、保加利亚语和希腊语有各自的键盘。它增加了一个用于变量名和地址的数字和符号页、Shift 键以及按住不放的 Backspace

键盘不会盖住正在输入的输入框。对话框或登录界面会缩小到它上方的空间里。页面会把输入框滚动到不被遮挡。不滚动的面板，只被抬高到刚好够用。Enter 做键盘上 Enter 做的事（对话框按它的主按钮，表单提交），然后关闭键盘。Escape、隐藏键和点按外面也一样，再点按输入框它会重新出现。键盘弹出时，实体键盘照常工作，键盘会跟随它所输入的内容。

键盘出现在每个面板上，以及任何没有鼠标的触摸屏上。在手机或平板上，它只用于数字和 PIN，因为文字输入用手机自带的键盘更好。在带鼠标的电脑上，它不出现。它默认开启，除非您关闭，并且是**按屏幕**设置。**Settings、On-screen keyboard** 为您眼前的屏幕选择 Automatic、Always（鼠标也会调出它）或 Off。面板的地址可以直接说明，这就是每个面板彼此区分的方式：`/?screen=press&keys=off`，或 `keys=always`。地址优先于保存的选择。永远不该出现键盘的输入框带上 `data-osk="off"`，对页面绘制的输入框，`data-osk="pin"` 或 `data-osk="number"` 选择对应的键盘。

键盘有拉丁、西里尔和希腊字母。在阿拉伯语、印地语、日语、韩语或中文的面板上，按键仍是拉丁字母。用那种文字书写的人使用实体键盘。数字和 PIN 在每种语言里都相同。

## 在浏览器里构建 Glass 界面，不用编辑任何文件

持有 `dashboards.write` 的人（管理员）会在 Glass 画面上看到 **编辑**，在栏里看到 **新建 Glass 画面**。编辑时：

- 卡片是惰性的，所以抓住按钮来移动它，不会按下它 - 把一张卡片拖到另一张上就能放到那里，也可以用它工具栏上的箭头，手机需要这些，因为触摸屏不会开始拖动 - 拖动角落来调整大小，宽度会吸附到十二列中的某一列，高度吸附到某一行 - 齿轮编辑卡片，复制按钮复制它，叉号删除它 - **Settings** 是名称、提供给谁、首先为谁打开、它的物理屏幕，以及它在切换器里的位置

在按 **Save** 之前什么都不会保存，**Discard** 会丢弃更改。保存时出现 `409`，表示有人先保存了，页面会提供加载他们的版本。

**Export**（在 Edit 旁边）把屏幕上的 Glass 界面保存为文件。**Import**（在 New Glass screen 旁边的栏里，给持有 `dashboards.write` 的人）把一个文件加载到这个安装里。界面是客户的数据，所以它能在安装之间移动，不需要任何人重建。见[界面文件](/zh-hans/iot/screen-file/)。

## 布局：十二列折叠成一列

| 宽度 | 列数 | `w` 的卡片占用 |
|---|---|---|
| 超过 1100 px | 12 | `w` |
| 700 到 1100 px | 6 | `w` 的一半，向上取整 |
| 480 到 700 px | 2 | 一列，`w` 超过 4 时占两列 |
| 低于 480 px | 1 | 全部 |

在宽布局上，行高 76 px，间距 16 px。在手机上，卡片与它的内容一样高，并有由它的行数决定的下限，所以什么都不会被截掉。切换器在它自己内部横向滚动，页面从不横向滚动。

## 在手机上

网页界面可以安装到手机上，在没有连接时也能打开。它是同一个页面，加上清单文件、图标和 service worker，由 HotLoop 自己提供。没有什么需要构建，也没有什么需要安装到服务器上。

**安装方法。**在 Android 上，Chrome 的菜单里有 **Install app**。在 iPhone 上，Safari 的分享菜单里有 **Add to Home Screen**。它带着工厂的名称全屏打开，在 Android 上长按它的图标会提供 Alarms 和 Glass。浏览器只在 **https** 或 `localhost` 下才会安装页面并运行 service worker。在工厂普通的 `http://` 地址上，HotLoop 像一直以来那样在标签页里打开。它在那里不能安装，也不能离线工作。为手机在前面放一个证书，放在您已有的入口或反向代理上。浏览器不安装它时，浏览器会在 Chrome 开发者工具的 Application、Manifest 下说明原因。

**它保存什么。**页面本身，以及人们查看的读取的最后一次回答：报警列表、Glass 界面、读数和实体状态、设备和变量、状态、设备树和看板。页面打开且已连接时，它每分钟请求一次这些，让打开时有东西可看。手机放在口袋里时，它会停止。没有连接时打开，页面照样加载。报警列表和 Glass 界面显示手机上次看到的内容。底部有一个横条，带着时间这样说明。

```
Offline. This is what this phone last saw as of 10/22/2026, 05:42:23. Nothing you
do here is sent until the connection is back.
```

连接恢复后几秒内，这条横栏消失，屏幕用实时回应刷新，实时推送重新连接。

**离线且从未登录。**装了应用但没有登录的手机，在没有连接时没有东西可显示。它从未登录过，或者已经退出登录，退出登录会清空保存的内容。所以它显示登录界面并说明原因：HotLoop 在这里没有应答，它还在继续尝试。HotLoop 一应答，页面就自动重新加载进真正的登录界面。它绝不会显示一个空无一物的应用。

**它绝不做什么。**离线页面不会发送任何会改变东西的内容。无论是对变量的值、脚本、配方还是确认，HotLoop 都会在写入离开页面之前拒绝它。并且会说明原因：

```
You are offline, so nothing was sent. Everything here is as of 10/22/2026, 05:42:23.
Try again when the connection is back.
```

service worker 不应答、不保存也不排队任何写入，也没有后台同步。只有看着实时回答的人，才会向设备发送指令。没有连接时按下的按钮，不会在某处等着稍后发出。从通知里确认是另一回事，同样需要网络，因为 ntfy 应用按的是它自己的按钮。

**它不保存什么。**实时信息流、趋势和历史、日志簿、设置、用户、升级策略，以及任何与通知有关的内容。有些太大、每次都不同，不值得保存。有些包含不该放进手机缓存的东西，比如人们的 ntfy 主题和账号。这些界面需要 HotLoop 应答。

**在手机上。**它保存的内容放在那部手机浏览器的缓存存储里，最多 200 个回答，最旧的先丢弃。**退出登录会清空它**，会话过期或被撤销也一样（第一个 `401` 就会清空）。只有已登录的会话才会被保存，所以离线的手机绝不会打开别人的数据。新的 HotLoop 版本有自己的页面缓存，旧的会被删除。只要有连接，页面就是实时获取的，所以新版本或改了名的工厂，在下次打开时就会显示。

**测试的地方。**我们请 Chrome 自己判断清单文件能否解析、页面能否安装。检查项是没有清单错误、没有可安装性错误，以及图标是清单所说大小的真正的 PNG。同一个测试随后对页面和 worker 都撤掉服务器，并重新加载。页面能打开，报警列表和一个 Glass 界面显示保存的内容。对变量的写入和 Acknowledge 都被拒绝。连接恢复后，报警仍未确认，写入审计为空。退出登录会清空保存的内容。第二个测试用上面的规则检验 worker 的源码。已在实机上运行（2026-11-17），包括在真实手机上安装、iPhone 上的 Safari，以及一个真实工厂的 Wi-Fi 掉线。

## 权限：人人可读，管理员构建，写入由按下者自己的权限决定

| 权限 | 查看者 | 操作员 | 管理员 |
|---|---|---|---|
| `dashboards.read` | 是 | 是 | 是 |
| `dashboards.write` | 否 | 否 | 是 |

读取属于每个角色，按 `roles` 过滤，写入属于管理员。卡片被按下时能做什么，由按下者自己的权限决定。查看者看到写入按钮是禁用的，即使绕过这一点，服务器也会拒绝。

## 读取、保存和删除 Glass 界面的 API

| 方法 | 路由 | 权限 |
|---|---|---|
| `GET` | `/api/dashboards` | `dashboards.read` |
| `POST` | `/api/dashboards` | `dashboards.write` |
| `GET` | `/api/dashboards/{id}` | `dashboards.read` |
| `PUT` | `/api/dashboards/{id}` | `dashboards.write` |
| `DELETE` | `/api/dashboards/{id}` | `dashboards.write` |
| `GET` | `/api/dashboards/{id}/export` | `dashboards.read` |
| `POST` | `/api/dashboards/import` | `dashboards.write` |

带请求体和错误的参考见 [HTTP API](/zh-hans/iot/api/#glass)。每次创建、保存和删除，都会作为主体 `dashboard:<id>` 上的 `config` 事件记录在案。日志簿说明谁更改了面板显示的内容。

表是 `dashboards`，在迁移 0023 中为 PostgreSQL、TimescaleDB 和 SQLite 添加。它只做添加（[迁移只做添加](/zh-hans/iot/migrations/)）。墙面看板的行在第一次被请求时由应用创建，迁移不创建。所以从 Glass 界面出现之前做的备份恢复出来的数据库，也会重新有它。

## Glass 留给其他工具的部分

- **精确到像素的布局。**这是有意为之，如上所述。如果一台机器的 HMI 需要某个控件在固定位置，那就是为那台机器专门构建的界面。 - **逐卡片的可见性。**Glass 界面提供给角色，卡片不是。需要不同卡片的两类受众，就是两个 Glass 界面。 - **瓦片地图。**见 `map` 卡片。 - **Relay 里的 Glass 界面。**它没有界面。
