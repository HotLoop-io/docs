---
title: "报警通知与升级"
description: "把报警发送到 ntfy、Gotify、Discord、Webhook 和邮件，并用一次性签名链接在手机上确认。"
---

凌晨三点没有人看着屏幕，所以 HotLoop 会呼叫能够处理的人。报警**触发**时，它通过每个启用的通道发送通知，只要该报警达到这个通道的优先级下限。报警呼叫从 4.10.0 起提供，从 4.23.6 起在 Helm 图表里默认开启（`HOTLOOP_NOTIFY_ENABLED`）。在您给通道指定目标之前，它什么都不发送。没有人要呼叫的部署，没有任何需要配置的。

## 为什么只有“触发”才呼叫手机

报警引擎在 ISA-18.2 的每一次转换时都会触发：触发、恢复、确认、搁置和取消搁置。这个包监听所有这些转换，但只对其中一个采取行动。如果每次转换都呼叫，操作员确认自己的报警时，手机就会震动。报警恢复时、有人搁置它时，又会震动。这会让人养成不读就划走呼叫的习惯，就像抖动的报警让人习惯忽略报警一样。触发是唯一需要不在屏幕前的人的事件。所以只有它才呼叫。

另一个呼叫是升级。没有人确认报警，而策略规定要通知下一个人，于是同一个报警到达另一个人。见“升级”。

有一种情形看起来像取消搁置，其实是触发。如果报警被搁置期间条件成立，没有人被通知过。搁置因超时或手动而结束时，引擎先记录取消搁置，再记录一次触发。这次触发会呼叫。搁置时处于报警状态、现在仍然如此的报警，会以未确认的状态回来，不会有第二次呼叫。它第一次已经呼叫过了。

## 六个通道呼叫手机，不需要厂商 SDK，也不需要付费账号

提供六个通道，这就是全部清单。我们不做什么以及原因，见 [HotLoop 路线图](/zh-hans/roadmap/)里的“通知”。每一个都不需要厂商 SDK，也不需要付费账号。云集成是操作员配置的、可选的出站连接，应用运行从不需要它们。

- **ntfy**：发到手机的推送，带一个 **Acknowledge** 按钮，直接把确认送回 HotLoop。它免费，服务器可以在完全没有互联网的工厂网络里运行。见“设置带 Acknowledge 按钮的 ntfy 推送”。
- **Gotify**：免费、自托管的推送，没有互联网也能用。它没有按钮，也没有 iPhone 应用，所以只呼叫，不接收回复。见“在没有互联网的工厂里设置 Gotify 推送”。
- **短信**：通过您的 EmberNET 电话系统（Rung）发送的 SMS。您列出的每个号码都会收到一条短信，包含报警的优先级、名称、消息和来源。它没有按钮，所以只呼叫。见“用您已有的电话系统发送报警短信”。
- **Discord webhook**：Discord 频道里的嵌入消息，按优先级着色，带有变量、数值、限值、区域和产线。粘贴一个 URL 就能用，Critical 报警可以提及一个角色。它没有按钮。见“Discord 呼叫频道，并接收 Acknowledge 和 Shelve 的按压”。
- **Discord 机器人**：同一条消息，带有 **Acknowledge** 和 **Shelve** 按钮，按钮作用于报警，并记录是谁按的。按压通过 HotLoop 向 Discord 打开的连接返回，所以工厂不需要公网地址。见“Discord 呼叫频道，并接收 Acknowledge 和 Shelve 的按压”。
- **Webhook**：向配置的 URL POST HotLoop 自己的 JSON 正文。字段是 `alarmId`、`name`、`priority`、`priorityLabel`、`message`、`deviceId`、`tagName`、`raisedAt` 和 `event`。`event` 是 `raised`，升级时是 `escalated`。任何接收您所发 JSON 的东西都能用，比如小型 HTTP 监听器后面的您自己的脚本、Node-RED，或工作流工具里“接收任意 webhook”的触发器。指向 ntfy 主题时，它会把原始 JSON 当作文字来呼叫，所以请改用 ntfy 通道。摘要（见“速率限制与摘要”）的 `event` 是 `summary`，带有一个 `alarms` 列表，点出其中的每个报警。

Webhook 不适合要求自己格式的正文的服务。Discord 会返回 400，因为没有 `content` 或 `embeds`。Slack、Teams 和 Google Chat 要求它们自己的文本字段。Pushover 要求它的 `token`、`user` 和 `message` 字段，PagerDuty 的 Events API 要求 `routing_key`、`event_action` 和 `payload`。对 Discord，请使用 Discord 通道，它们会构建 Discord 期望的正文。

- **SMTP 邮件**：通过您已有的中继发送，无论是企业邮件服务器、服务商的 SMTP 端点，还是自托管的中继。它不需要 API 密钥，也不需要厂商库，只需要 HotLoop 自己构建的纯文本消息。许多手机会把邮件直接作为推送显示。许多呼叫工具也接受邮件转短信的桥接地址作为联系方式，所以这一个通道，不用买任何东西，就涵盖了“呼叫手机”的大部分需求。

## 报警发往何处：设置

每个通道默认开启，在有地方可发之前处于空闲。没有目标的启用通道绝不会阻止 HotLoop 启动，它会等待并如实说明。管理员在 Settings 的“Where alarms and readings go”里为每个通道指定目标：

- webhook URL
- 邮件中继和收件人
- ntfy 服务器和主题
- Gotify 服务器和令牌
- Discord webhook URL
- Discord 机器人的令牌和频道
- 边缘发布器的代理和 Sparkplug 组

每个通道都显示它在做什么（发送中、等待目标、关闭），以及它缺什么。

- 报警渠道在设置保存的那一刻生效：分发器就地重建，旧渠道扣留的内容先发出去，Discord 机器人的连接在打开新连接之前关闭。随后**发送测试**（`POST /api/notify/test`）会到达刚保存的渠道。
- 边缘发布器拥有一个队列文件和一个 Sparkplug 节点，所以它的目的地在 HotLoop 启动时读取。界面显示“Saved, applies when HotLoop restarts”。
- 那里保存的内容优先于 chart 或环境变量，后者只是提供初始值。留空的值会保留已存储的内容；清除会将其移除。密钥（Webhook URL、ntfy 主题、令牌、密码）绝不会再次显示，只显示是否已设置，并且在 HotLoop 有密钥时会在数据库中加密封存。
- 目的地在存储任何内容之前，会按启动时检查环境变量的方式检查，错误的目的地会被拒绝并说明哪里不对（绝不包含值）。
- 每个渠道有一个开关可将其彻底关闭：关闭意味着没有渠道，不发送。
- `GET /api/destinations` 和 `PUT /api/destinations/{kind}` 是相关路由；PUT 需要 `settings.write`。参见 [HTTP API](/zh-hans/iot/api/)。

## 不让 webhook URL 出现在任何日志里

对许多接收方来说，URL 就是密码。Discord 把令牌放在路径里（`/api/webhooks/{id}/{token}`），ntfy 以 `?auth=` 接收，Google Chat 用 `?key=` 和 `?token=`。持有这个 URL 的人都能向您的频道发帖。所以发送失败时，错误只写出协议和主机，别的都不写：

```
webhook request to https://discord.com failed: context deadline exceeded
webhook https://ntfy.example.com returned 401 Unauthorized
```

同样的文字出现在日志、审计事件和 `POST /api/notify/test` 的响应里。主机足以判断是哪个接收方出了问题，而路径和查询绝不离开这个进程。启动时校验失败的 URL，在那条错误里也不会重复。要看这个 URL，请读您设置它的地方的 `HOTLOOP_NOTIFY_WEBHOOK_URL`。

## 设置带 Acknowledge 按钮的 ntfy 推送

[ntfy](https://ntfy.sh) 是一个发布/订阅推送服务器。HotLoop 把每个报警发布到一个主题，手机上的 ntfy 应用订阅它。

1. 运行一个服务器，或使用 ntfy.sh。在工厂网络里，请自己运行（`binwiederhier/ntfy`，一个容器）并锁紧它。设置 `auth-default-access: deny-all`，为 HotLoop 创建一个能写这个主题的用户，再为每个人创建一个能读它的用户。在 ntfy.sh 或任何人都能访问的服务器上，**主题名就是密码**，因为谁猜到它，谁就能读到您的报警。请把它设得长而随机。
2. 给 HotLoop 一个访问令牌（`ntfy token add hotloop`），或该用户的用户名和密码。
3. 把 `HOTLOOP_PUBLIC_URL` 设为手机访问 HotLoop 的地址，例如 `https://hotloop.plant.example`。没有它，通知仍会到达，但没有 Acknowledge 按钮，也不能点按打开，因为手机没有地方可发送。
4. 配置并重启：

```
HOTLOOP_NOTIFY_ENABLED=true
HOTLOOP_NOTIFY_NTFY_ENABLED=true
HOTLOOP_NOTIFY_NTFY_URL=https://ntfy.plant.example
HOTLOOP_NOTIFY_NTFY_TOPIC=boiler-house-alarms
HOTLOOP_NOTIFY_NTFY_TOKEN=tk_...
HOTLOOP_PUBLIC_URL=https://hotloop.plant.example
```

5. `POST /api/notify/test` 发送一条测试通知。它没有 Acknowledge 按钮，因为背后没有可确认的报警。

URL 只是服务器。主题放在它自己的设置里，绝不放进 URL。这样 HotLoop 就知道哪一部分是机密，让它不出现在任何错误、日志行和审计事件里。

收到的内容：

| <span class="sr-only">详情</span> | <span class="sr-only">详情</span> |
|---|---|
| 标题 | 报警的名称 |
| 正文 | 报警的消息、它的优先级、来源（`device/tag`）以及触发时间 |
| 优先级 | 严重 5（最高：在 Android 上，如果您允许，它可以突破勿扰模式），高 4，中 3，低 2 |
| 标签 | 按严重程度选择的表情符号，以及用文字表示的优先级，方便在手机上快速浏览列表 |
| 点按 | 设置了 `HOTLOOP_PUBLIC_URL` 时，打开 HotLoop 的报警列表 |
| 按钮 | **确认**，设置了 `HOTLOOP_PUBLIC_URL` 时出现。参见“确认链接” |

### 没有互联网的工厂里的 iPhone 和 ntfy

Android 在完全没有互联网时也能用。ntfy 应用与您的服务器保持自己的连接，通过工厂 Wi-Fi 即时收到每条消息。

iPhone 多一步。Apple 只允许推送经过它自己的服务器（APNs），而只有 ntfy.sh 能和 APNs 对话。请给自托管服务器配置 `upstream-base-url: https://ntfy.sh`。它随后会向 ntfy.sh 转发一个不含消息内容的轮询请求，只说“这个主题上有东西到了”。ntfy.sh 唤醒手机，手机再从您的服务器取回消息。在没有互联网的工厂里，iPhone 在打开应用时才会看到自托管 ntfy 的消息。在物理隔离的工厂里，您的人带的是 iPhone 吗？请通过中继发邮件呼叫，或者，如果工厂能访问 Discord，就通过 Discord。Gotify 根本没有 iPhone 应用。

Acknowledge 按钮是手机发往 `HOTLOOP_PUBLIC_URL` 的请求。手机需要有通往这个地址的路线，通过工厂 Wi-Fi 或您的 VPN。两个平台上的工作方式相同。

## 在没有互联网的工厂里设置 Gotify 推送

[Gotify](https://gotify.net) 是一个小型自托管推送服务器，带有 Android 应用。它不需要互联网，也不需要任何地方的账号。

1. 运行 `gotify/server` 并登录它的 Web 界面。
2. 在 **Apps** 下创建一个名为 HotLoop 的应用。复制它的令牌。
3. 完成配置并重启：

```
HOTLOOP_NOTIFY_ENABLED=true
HOTLOOP_NOTIFY_GOTIFY_ENABLED=true
HOTLOOP_NOTIFY_GOTIFY_URL=https://gotify.plant.example
HOTLOOP_NOTIFY_GOTIFY_TOKEN=A...
HOTLOOP_PUBLIC_URL=https://hotloop.plant.example
```

令牌放在 `X-Gotify-Key` 头里。它绝不会以 `?token=` 的形式放进 URL，否则它会出现在每个代理的访问日志里。

优先级对应 Android 应用对它们的处理。Critical 的 10 和 High 的 8 是高重要性，带声音和悬浮弹窗。Medium 的 5 是带声音的普通通知，Low 的 2 是静音。消息是 Markdown，报警名称加粗，详情是一个列表。报警自己的文字会被转义，所以名称里带星号也照原样显示。设置了 `HOTLOOP_PUBLIC_URL` 时，点按它会打开 HotLoop 的报警列表。

**在 HotLoop 里确认。**Gotify 通知没有操作按钮，我们也不用一个会在普通 GET 上就确认的链接来假冒按钮。链接预览器和安全扫描器会自己打开链接。机器人绝不能确认报警。Gotify 也**没有 iPhone 应用**。

## 用您已有的电话系统发送报警短信

HotLoop 通过您已有的电话系统 Rung 发送短信，自己从不与运营商对话。在 **Settings > Where alarms and readings go** 下，打开 **Text message** 并填写三项：

- **Phone system endpoint**：您的 Rung 的短信端点。在 EmberNET 上，Pod 没有 Flux 名称的 DNS，所以 HotLoop 在应用旁边运行 EmberNET 的 Flux 隧道（图表的 Flux 边车，默认开启，在 Store 生成该发布的 Flux 身份后启动）。没有身份的安装照常启动和运行，只是没有隧道，也没有短信。
- **Token**：Rung 为这个部署生成的令牌。它是机密，不会再次显示。
- **Phone numbers**：以逗号分隔，美国或加拿大号码，写法不限（`216-555-0100`、`+1 216 555 0100`）。

每个达到或超过通道优先级（默认 High）的报警，会向每个号码发一条短信。例如 `Critical: Battery voltage very low, Battery at 41.20 V, below 42 V (shunt/battery_voltage)`。短信在 450 个字符处截断，摘要会点出前三个报警，并统计其余的数量。Rung 拒绝的一个号码不会拖住其他号码。错误说明失败了多少个，从不说是哪个号码。图表在 `notify.sms`（`url`、`token` 或 `existingSecret`、`to`、`minPriority`）下接收同样的设置。环境变量是 `HOTLOOP_NOTIFY_SMS_URL`、`_TOKEN`、`_TO`、`_MIN_PRIORITY` 和 `_ENABLED`。

## Discord 呼叫频道，并接收 Acknowledge 和 Shelve 的按压

Discord 有两种方式。webhook 是寻呼机，您粘贴一个 URL，报警就落在频道里。机器人是双向的，发送同样的消息，再加上 **Acknowledge** 和 **Shelve** 按钮，审计记录会说明是哪个人按的。两者都需要工厂通过互联网访问 Discord。也就是出站 HTTPS 到 `discord.com`，机器人还需要到 `*.discord.gg` 的 WebSocket。两者都不需要 Discord 访问工厂。

### Discord 频道里收到什么

| <span class="sr-only">详情</span> | <span class="sr-only">详情</span> |
|---|---|
| 文本 | `[Critical] Boiler Trip`，即手机推送通知显示的内容。严重报警时，前面会加上对所配置角色的提及 |
| 嵌入标题 | 同上，设置了 `HOTLOOP_PUBLIC_URL` 时链接到 HotLoop 的报警列表 |
| 颜色 | 严重为红色，高为橙色，中为黄色，低为蓝色 |
| 描述 | 报警的消息 |
| 字段 | 变量（`device/tag`）、值（触发报警的读数）、限值（定义中的 `hi 90`）、区域 / 产线（来自设备）、触发时间（按每位读者各自的时区） |
| 页脚 | `HotLoop | <HOTLOOP_PLANT_NAME>`，这样包含多个工厂的服务器可以区分它们（未设置工厂名称时只有 `HotLoop`） |
| 按钮（仅机器人） | 确认、搁置 1 小时、在 HotLoop 中打开 |

大量触发会变成摘要，与其他每个通道一样。前五个照常发出。然后一条消息列出其余的，并给出其他的数量，所以数量永远不会被截掉。

Discord 会拒绝过长的消息：文本 2000 个字符，标题 256，描述 4096，25 个字段，总共 6000。被拒绝的消息就是一次没有发出的呼叫。所以 HotLoop 在字符边界处截断以适应，并用 `...` 标出截断处。

### 不会有人被误提及

每条消息发出时都带有 `allowed_mentions: {"parse": []}`。没有它，Discord 会通知文本里提到的任何对象，所以有人把报警命名为“@everyone tank overflow”，就会吵醒整个服务器。有了它，文本里的任何内容都不会通知任何人。唯一的例外是您为 Critical 配置的角色（`..._CRITICAL_ROLE`）。它是唯一允许的提及，并且只在 Critical 报警或包含一个 Critical 的摘要上提及。测试通知从不通知任何人。报警自己的文字也做了 Markdown 转义。名称里带 `*`，就照原样显示，名称里的 `<@&role>` 只显示，绝不会起作用。

要让提及生效，这个角色必须可以被提及。在服务器的角色设置里，打开 **Allow anyone to @mention this role**。或者给机器人 **Mention @everyone, @here, and All Roles** 权限。

### Discord 的速率限制与封禁

Discord 用 429 回答“太快了”，并说明要等多久。它在正文（`retry_after`，精确到毫秒）和 `X-RateLimit-Reset-After` 里给出时间。HotLoop 在通常的三次尝试和 30 秒之内，重试前等待那么久（见“重试”）。当 Discord 在拒绝之前说预算已用完（`X-RateLimit-Remaining: 0`）时，下一次发送会等待重置，绝不会收到 429。

Discord 会封禁在十分钟内累积 10,000 次被拒绝请求（401、403、429）的地址。这个封禁会把该地址上的每个 Discord 集成一并带走。所以当 Discord 回答 **401、403 或 404** 时，HotLoop 在那一次请求之后**关闭该通道**。这些回答意味着 webhook 错误或已删除、机器人令牌有误，或机器人看不到的频道。HotLoop 只记录一次日志。此后的每个报警都不发请求就被拒绝，并审计为未发送。所以“有没有人被通知”仍然有答案。该通道会连同原因和时间出现在 `GET /api/diagnostics` 的 `notify.channels` 下：

```json
{"channel": "discord-webhook", "broken": true,
 "reason": "discord webhook https://discord.com returned 404 Not Found: Unknown Webhook (Discord error 10015)",
 "since": "2026-09-27T03:00:01Z"}
```

修正设置并重启 HotLoop。500 或根本没有应答不会关闭任何东西，HotLoop 会像对其他通道那样重试这些情况。

### 设置 Discord webhook

1. 在 Discord 里，打开频道的设置（齿轮），然后选择 **Integrations**、**Webhooks**、**New Webhook**。命名为 HotLoop，选择 **Copy Webhook URL**。
2. 可选：选一个在 Critical 时要提及的角色。打开 **Developer Mode**（User Settings、Advanced），在 Server Settings、Roles 里右键点击该角色，选择 **Copy Role ID**。它是数字，不是名称。
3. 配置并重启：

```
HOTLOOP_NOTIFY_ENABLED=true
HOTLOOP_NOTIFY_DISCORD_WEBHOOK_ENABLED=true
HOTLOOP_NOTIFY_DISCORD_WEBHOOK_URL=https://discord.com/api/webhooks/1234.../AbCd...
HOTLOOP_NOTIFY_DISCORD_WEBHOOK_CRITICAL_ROLE=123456789012345678
HOTLOOP_PUBLIC_URL=https://hotloop.plant.example
```

4. `POST /api/notify/test` 会发送一条测试消息。

**整个 URL 就是密码。**持有它的人都能以这个 webhook 的身份向您的频道发帖。HotLoop 从不打印它，所以它不会出现在日志、任何错误、任何审计事件和任何 API 响应里。启动时校验失败的 URL，在那条错误里也不会重复。在 Helm 图表里它放进 Secret。如果泄露，请在 Discord 里删除这个 webhook，再新建一个。

webhook 无法携带会做事的按钮，所以它没有 Acknowledge。标题链接到 HotLoop 里的报警列表。需要按钮，请使用机器人。

### 为 Acknowledge 和 Shelve 按钮设置 Discord 机器人

1. 前往 [Discord developer portal](https://discord.com/developers/applications)，选择 **New Application**，命名为 HotLoop。General Information 页面上的 **Application ID** 是邀请链接所需要的。
2. 在 **Bot** 标签页上，选择 **Reset Token** 并复制它，因为 Discord 只显示一次。那就是 `HOTLOOP_NOTIFY_DISCORD_BOT_TOKEN`。在同一页面关闭 **Public Bot**，这样只有您能把它添加到服务器，并让三个 **Privileged Gateway Intents** 都保持关闭。HotLoop 完全不向 Discord 请求任何事件（intents 0），按钮按压无论如何都会到达。
3. 以它所需的最低权限邀请它进入您的服务器：View Channels、Send Messages 和 Embed Links（权限 `19456`），除 `bot` 之外没有其他范围：

```
https://discord.com/oauth2/authorize?client_id=<APPLICATION ID>&scope=bot&permissions=19456
```

   当 Critical 角色不可被提及，而您想保持这样时，加上 **Mention @everyone, @here, and All Roles**（`permissions=150528`）。按压之后编辑它自己的消息不需要权限，因为那是通过按压本身完成的。
4. 复制频道 id。打开 Developer Mode，右键点击频道，选择 **Copy Channel ID**。如果频道是私有的，把机器人的角色加进去。
5. 指定可以按按钮的角色。创建一个角色，比如“Alarm ack”，把它给可以在 Discord 里确认的人，并复制它的 id。搁置会让报警离开列表一小时，所以它有自己的设置。它可以是同一个角色，也可以是范围更窄的角色。
6. 配置并重启：

```
HOTLOOP_NOTIFY_ENABLED=true
HOTLOOP_NOTIFY_DISCORD_BOT_ENABLED=true
HOTLOOP_NOTIFY_DISCORD_BOT_TOKEN=MTIz...
HOTLOOP_NOTIFY_DISCORD_BOT_CHANNEL=223456789012345678
HOTLOOP_NOTIFY_DISCORD_BOT_ACK_ROLES=323456789012345678
HOTLOOP_NOTIFY_DISCORD_BOT_SHELVE_ROLES=423456789012345678
HOTLOOP_NOTIFY_DISCORD_BOT_CRITICAL_ROLE=323456789012345678
HOTLOOP_PUBLIC_URL=https://hotloop.plant.example
```

7. 日志里会出现 `connected to the Discord Gateway; Discord buttons work`，`GET /api/diagnostics` 在 `discord` 通道下显示 `"gateway": {"connected": true}`。`POST /api/notify/test` 发送一条没有按钮的测试消息，因为背后没有报警。

**在您设置角色之前，没有人能按任何东西。**`HOTLOOP_NOTIFY_DISCORD_BOT_ACK_ROLES` 或 `_SHELVE_ROLES` 为空时，这个按钮的每次按压都会被拒绝。按按钮的人会被告知哪个设置是空的，HotLoop 在启动时也会这样说明：

```
WARN NOBODY can acknowledge alarms from Discord, because HOTLOOP_NOTIFY_DISCORD_BOT_ACK_ROLES is empty...
```

服务器里任何人都能按的按钮，不是可以默认发出的东西，因为服务器里会聚集各种人。

**谁按的。**来自 Discord 的确认，记录在 `discord:<username>#<user id>` 之下，附注为“acknowledged from Discord by alice (1010...)”。它使用 id，因为 Discord 用户名可以改，id 不会。要改为记在 HotLoop 用户名下，请做映射：`HOTLOOP_NOTIFY_DISCORD_BOT_USERS=101010101010101010=alice,202020202020202020=bob`。映射只决定操作者的名字。它不检查 HotLoop 用户的权限，因为谁能按由 Discord 角色决定。

**Shelve** 按 `HOTLOOP_NOTIFY_DISCORD_BOT_SHELVE` 搁置，默认一小时，最长 24 小时，与任何搁置一样。这是固定的时间，不是菜单。凌晨三点，一个只做一件已知的事的按钮，胜过一个下拉菜单。它拒绝已经恢复正常的报警，因为搁置它会隐藏下一次跳闸。它也拒绝已经被搁置的报警。

按压之后，消息会说明谁在何时做了什么，两个按钮变灰。下一个打开频道的人看到它已处理。被拒绝的按压只会连同原因回复给按压的那个人。HotLoop 也会把它记在系统日志里。

### 按钮按压如何获得授权

按压使用与 ntfy 的 确认链接相同的机制（见“确认链接”），再加上 Discord 自己关于谁按下的说法：

- **按钮是签名的。**每个按钮带有一个令牌，用与确认链接相同的机密签名，针对那个动作、那个报警、在那一刻的触发。动作（确认或搁置）被签进去，所以不能把一个当作另一个重放。Discord 允许一个按钮携带 100 个字符的数据，而报警 id 可长达 64 个字符，所以这是同一个声明的紧凑形式：8 字节的触发时间、4 字节的过期时间和 96 位的 HMAC。伪造一个，就得猜 96 位，每猜一次需要一次 Discord 按压，而且要从拥有正确角色的服务器内部发出。
- **这个人持有您指定的角色。**Discord 通过机器人自己的已认证连接，随按压把按压者的角色告诉机器人。能在您的服务器里分发角色的人，也能分发这个角色，所以请把这些角色当作它们实际代表的权限来对待。
- **这次触发仍是当前的。**引擎在自己的锁下检查，报警当前的这次触发就是按钮上的那一次，所以昨天的消息不能确认今天的跳闸。
- **只有一次。**任何通知（ntfy 或 Discord）对一次触发的第一个动作会被记录，之后的每一个都被拒绝。两个人同时按时，一个成功，另一个会被告知。
- **有期限。**`HOTLOOP_NOTIFY_ACK_TTL`（12 小时）之后，按钮失效，您改在 HotLoop 里处理。

机器人令牌是整个机器人的凭据。HotLoop 从不把它写进日志，也从不把它放进错误或 API 响应。在 Helm 图表里它放进 Secret。每次按压自己的交互令牌也一样，Discord 给机器人十五分钟来回应它。如果机器人令牌泄露，请在 developer portal 里重置它。

### 承载按压的 Discord Gateway 连接

按压通过 Discord Gateway 到达，这是 HotLoop 向 Discord 打开并保持打开的 WebSocket。客户端是 HotLoop 自己的，建立在 [gorilla/websocket](https://github.com/gorilla/websocket)（v1.5.3，固定版本）之上。它本来就在这个模块的依赖图里，体积小，是 Go 里使用最广的 WebSocket 库。我们没有用 discordgo 这样的 Discord 库，因为整个 Discord SDK 比我们需要的那一个事件要大得多。这个项目不带任何厂商 SDK。客户端做这些事：

- 它以 intents 0 进行标识，所以 Discord 除了按压什么都不发给它。
- 它按 Discord 给出的间隔发送心跳，并立即回应心跳请求。没有被确认的心跳算作连接已死。
- 在掉线、Reconnect（op 7）或可恢复的 Invalid Session（op 9）之后，它恢复会话。重新连接期间发生的按压会被重放，绝不丢失。无法恢复的会话等待一到五秒，再开始新的会话。
- 它每五秒最多标识一次。当 Discord 说当天的会话启动次数已用完时，它等待重置。
- 它以从一秒加倍到一分钟的退避重新连接。
- 令牌被拒绝或 intents 被拒绝时，它彻底停止，关闭该通道，并显示在 `/api/diagnostics` 里。它绝不会永远重连。

Discord 给机器人三秒来回应一次按压。HotLoop 先回答“收到”（延迟更新），然后再做事。这个回答还能防止两个 HotLoop 副本都对同一次按压采取行动。两者都会收到它，Discord 采纳第一个回答并拒绝第二个，被拒绝的副本就停下。作为 MCP 辅助进程（`--mcp-stdio`）运行时，HotLoop 完全不打开 Gateway 连接，由真正的那个处理按压。

## 速率限制和摘要，防止大量触发把关键的那一个报警埋掉

电源瞬降或 PLC 重启，会在一秒内触发四十个报警。每个报警发一次，会让 Discord webhook 的 IP 被封，并触发 ntfy 按 IP 的限制。它还会把关键的那一个报警，埋在三十九个不重要的报警底下。所以每个通道都有一个预算，也就是令牌桶。突发一次发出，然后每次补充再多发一个。

| 渠道 | 默认突发量 | 之后每隔 |
|---|---|---|
| ntfy | 10 | 5 s（低于 ntfy.sh 自身 60 的限制，之后按 IP 每 5 s 一条） |
| Gotify | 10 | 5 s |
| 短信 | 5 | 30 秒（用一条摘要代替一连串报警） |
| Webhook | 10 | 5 s |
| SMTP | 5 | 12 s |
| Discord webhook | 5 | 2 s（Discord 允许一个 webhook 约每 2 s 发 5 个请求，一个频道每分钟 30 条消息） |
| Discord 机器人 | 5 | 2 s |

可以按渠道用 `HOTLOOP_NOTIFY_<CHANNEL>_BURST` 和 `HOTLOOP_NOTIFY_<CHANNEL>_REFILL` 修改（`WEBHOOK`、`SMTP`、`NTFY`、`GOTIFY`、`DISCORD_WEBHOOK`、`DISCORD_BOT`）。

预算允许的部分会立即原样发出。HotLoop 扣留其余的，等到下一次发送到期，所有被扣留的会作为**一条**摘要发出：

```
7 more alarms raised in the last 12 s:
- [High] Line 3 Stopped
- [Critical] Boiler Trip
...
```

没有任何报警被丢弃。摘要最多点出 25 个，并统计其余的（“...and 13 more”）。它的严重程度与其中最严重的报警相同。它的审计事件列出它所代表的每个报警 id。它没有 Acknowledge 按钮，因为没有哪个单独的报警可供它确认。如果只扣留了一个报警，它就以自己的身份发出，按钮也在。报警被扣留期间，即使预算已经恢复，新的报警也会加入这一批。摘要绝不会晚于其中任何一个之后才触发的报警到达。关闭时，仍被扣留的一切会立即发出，超出预算也照发。多发一次，胜过没人知道的报警。

预算按通道计算，所以一场让 SMTP 中继排队的大量触发，不会拖住 ntfy。每个通道的下限依然适用。Low 报警绝不会出现在设为 High 及以上的通道的摘要里。

## 重试在 30 秒内结束并报告失败

收到 429、5xx 或根本没有应答（被拒绝、被重置、超时）的发送会被重试。最多三次尝试，全部在第一次之后的 30 秒之内。接收方可以说明要等多久（`Retry-After`，以秒或日期表示）。HotLoop 恰好等那么久。否则它先等一秒，再等两秒。接收方要求等待的时间超过剩余的 30 秒时，HotLoop 不会等。它立即报告失败并说明原因。30 秒之后，仍没有发出的呼叫，会在日志和审计记录里报告为失败。这胜过在报警一直挂在那里的同时，默默重试好几分钟。

任何其他 4xx（令牌错误、用户不能写入的主题、格式错误的请求）都不会重试。在有人修正配置之前，每次都会得到同样的答复。Discord 也会封禁不断发送已被拒绝请求的地址。

`POST /api/notify/test` 对每个通道只尝试一次。测试是在问这个通道此刻会怎么做，而重试会让一个不稳定的接收方看起来没问题。

## 确认链接

ntfy 通知上的 Acknowledge 按钮，是发往 `HOTLOOP_PUBLIC_URL` 上 `POST /api/notify/ack/{token}` 的请求。凌晨三点按它的人没有登录任何东西，所以**令牌就是全部授权**。这之所以行得通，是因为令牌不可伪造、范围狭窄、只能用一次、且寿命很短，HotLoop 对其中每一条都强制执行：

- **不可伪造。**令牌是一份声明（哪个报警、何时触发、哪个通道、链接何时过期），加上用服务器机密对它做的 HMAC-SHA256。改动一个字节，或用任何其他密钥签名，都会被拒绝。机密如果您设置了，就是 `HOTLOOP_NOTIFY_ACK_SECRET`（至少 32 个字符；`openssl rand -hex 32`）。否则 HotLoop 在第一次需要时生成 32 个随机字节，并保存在它的数据库里（`settings` 表，键 `notify.ackSecret`）。链接在重启后仍然有效，所有副本都一致。它绝不会显示在设置界面或任何 API 响应里。它和数据库里的其他一切一样，在数据库备份里。要让它不进数据库，请从 Kubernetes Secret 设置这个变量（图表里的 `notify.ackSecret.existingSecret`）。更改机密会使所有已发出的链接失效，这也是一次性全部撤销它们的办法。
- **范围狭窄。**声明点名一个报警**以及它触发的那一刻**。同一个报警昨天那次跳闸的按钮，不能确认今天那次还没有人看过的。引擎在与确认相同的锁下，检查报警当前的这次触发就是声明里的那一次（`alarm.Engine.AckOccurrence`）。链接只能确认，别的什么都不能做。它不能搁置、清除、写入变量或读取任何东西，所以泄露的链接所能做的，恰好就是按下按钮本来会做的。
- **只能用一次。**一次触发上链接的第一次使用会记入数据库（`notify_ack_links`），之后的每次使用都被拒绝。即使报警没有新的触发、却需要再次确认时也一样。这发生在报警处于报警状态时被搁置、然后取消搁置，并以未确认的状态回来的时候。报警自己的状态不足以判断这一点，所以由记录来决定。
- **寿命很短。**默认在发送后 12 小时过期（`HOTLOOP_NOTIFY_ACK_TTL`，最多 168h）。这足够长，能容纳“我到了再看”，也足够短，使一张截图不会成为长期有效的凭据。

一次成功的按压，是经由报警引擎的一次普通的 ISA-18.2 确认。它的审计方式与从报警界面发出的完全一样，有一个报警事件和一条系统日志条目。操作者是 `notify:ntfy`，备注写着“acknowledged from the ntfy notification”。ntfy 不会说明是哪部手机按的按钮。几个人共用一个主题时，审计记录写的是手机，不是人。Discord 机器人认识用户，并记录那个人（见“Discord 呼叫频道，并接收 Acknowledge 和 Shelve 的按压”）。

每一次拒绝都会回答出了什么问题。它也会记在系统日志里，写在 `notify:<channel>` 之下，令牌坏到说不出是哪个通道发的，就写在 `notify:ack-link` 之下。一个悄悄什么都没做的按钮，看起来和没人按过的按钮一样，所以每次拒绝都会说明原因：

| 响应 | 原因 |
|---|---|
| 403 | 被伪造、被篡改，或用了不同的密钥签名 |
| 410 | 真实但已过期 |
| 409 | 已被使用，或此后报警再次触发，或已没有可确认的内容 |
| 404 | 报警已不存在，或确认链接已关闭 |

令牌在有效期内就是凭据。HotLoop 绝不把它写进日志，绝不放进审计事件，也绝不从任何 API 返回。它必然存在于 ntfy 消息里，所以能读到您的 ntfy 主题的人，都能按这个按钮。请把主题锁紧。

这个端点以 `Access-Control-Allow-Origin: *` 应答。这使按钮在 ntfy 网页应用里也能用，网页应用从它自己的源发出这个请求。这不会泄露任何东西，因为这条路由上没有任何东西会读取 cookie 或会话。

## 升级

如果 N 分钟内没有人确认报警，下一个人就会收到它。第一次呼叫照旧发出，发到报警达到下限的每一个通道。升级是在那之后、报警仍然未确认挂在那里时发生的事。呼叫发到了没人拿着的手机上，正是它要防止的失败。凌晨三点，值班的人在睡觉，而报警不会等他们。

您在 **Settings、Alarm escalation** 里设置它，或通过 API（`GET` 和 `PUT /api/notify/escalation`）。它仅限管理员，因为它保存着人们的 ntfy 主题，并决定谁被叫醒。HotLoop 启动时从环境读取通道。策略是您编辑的数据，保存时生效。它使用部署已经配置好的通道，也就是四个推送通道，加上 webhook 和邮件。

### 策略

| 字段 | <span class="sr-only">详情</span> |
|---|---|
| `enabled` | 在您打开之前为关闭。关闭的策略不会升级任何内容 |
| `minPriority` | 会升级的最轻的报警：`critical`、`high`、`medium` 或 `low`。默认 `high`。一个挂了一小时的中级报警是工单，不是 03:00 的电话 |
| `contacts` | 联系人。每个有一个 `name`，以及 `ntfyTopic`、`emails`，或两者都有。最多 50 个 |
| `steps` | 最多 10 步。每步有 `afterMinutes`（1 到 1440）以及要通知的对象：按名称指定的 `contacts`、按名称指定的 `channels`，或两者都有 |
| `repeatEveryMinutes`、`repeatTimes` | 最后一步之后，按这个间隔再发送，再重复这么多次（最多 20）。两者都为零表示不重复 |

**人员**会收到自己的通知。他们的 `ntfyTopic` 是这个 HotLoop 已经在发布的 ntfy 服务器上的一个主题，用同一个登录。他们的手机订阅只属于他们的主题。他们的 `emails` 经由 HotLoop 已有的 SMTP 中继。有主题的人需要配置好 ntfy，有地址的人需要配置好邮件。任何一个缺少时，HotLoop 都会拒绝这个策略并说明。在任何人都能访问的服务器上，主题就是密码，所以请把它设得长而随机。API 只向管理员显示主题，别人看不到。它们绝不出现在日志簿、系统日志或错误里。

一个步骤里的**通道**是部署自己的通道之一（`ntfy`、`gotify`、`smtp`、`webhook`、`discord-webhook`、`discord`）。它会到达其中的所有人。例如共享的 Discord 频道、一个班组共用的 Gotify 应用，或者指向某个呼叫系统的 webhook。步骤点名一个它没有配置的通道时，HotLoop 会拒绝这个策略。答复里会列出它已有的通道。

### 每个升级步骤何时发出

一个步骤在它前一个步骤之后 `afterMinutes` 到期。第一个步骤在报警触发之后 `afterMinutes` 到期。这是从触发起算的总和，不是从上一次发送结束起算。缓慢的中继或一次重启，绝不会拉长您写下的时间表。步骤为 5 和 10，重复间隔 15 分钟、重复两次时：

```
 0 min  alarm raised: the first page, as always
 5 min  step 1
15 min  step 2
30 min  step 2 again (repeat 1)
45 min  step 2 again (repeat 2), and that is the last
```

### 什么会让升级停止

这条链只覆盖一个报警的一次触发。发生下列任何一种情况时，它会停止，并留下一行说明原因：

- **有人确认了它。**无论从哪里：报警界面、ntfy 或 Discord 上的 Acknowledge 按钮、API 或自动化。它们都终结于报警引擎，每个步骤发出之前，升级器都会询问引擎，这次触发是否仍未确认。迟到的钩子不能去呼叫一个已经有人应答的报警。
- **它恢复正常。**报警会一直留在报警列表上，直到有人确认，不会为一件自己好了的事叫醒任何人。这个决定是我们做的，想要不同的，请更改下限或步骤。
- **它被搁置。**
- **它再次跳闸。**这是一次新的触发，有它自己的链，从它自己的触发起算，所以昨天的链绝不会为今天的报警呼叫。

在步骤 1 到期之前就有人应答的报警，不会在升级记录里留下任何痕迹。这说明系统在正常工作。

### 升级在手机上是什么样子

一次升级就是报警自己的通知，标题有所改动，并多了一行：

```
NOT ACKNOWLEDGED 15 min: Boiler Trip
Nobody has acknowledged this alarm in 15 minutes (step 2 of 4). boiler/Pressure hi 90 (now 95)
```

它保留报警的优先级，所以 Critical 报警在 Android 上仍是最高优先级。在 ntfy 和 Discord 上，它带着与第一次呼叫相同的签名 Acknowledge 按钮（见“确认链接”）。被叫醒的人在收到通知的地方确认。Gotify 和邮件没有按钮。webhook 收到 HotLoop 惯常的 JSON，其中 `event` 设为 `escalated`。

共享通道与其他通道一样受到节奏控制（见“速率限制与摘要”）。一次让四十个报警都未确认的电源瞬降，会作为一条摘要升级，“40 alarms nobody has acknowledged”。它绝不会变成四十次呼叫和一次封禁。个人自己的通知是它自己的一次发送。

### 每次升级的审计记录

每次升级都是报警自己记录里的一行，也就是[日志簿](/zh-hans/iot/logbook/)读取的内容。它不需要任何额外设置就会出现在那里，归在报警之下，操作者是 `escalation`：

```
alarm Boiler Trip escalated: boiler/Pressure hi 90 (now 95) (note: step 1 of 2: nobody acknowledged it in 5 min; notified Ana (email), Ana (ntfy))
alarm Boiler Trip escalation-ended: boiler/Pressure hi 90 (now 95) (note: escalation stopped after 1 sent: acknowledged by notify:ntfy)
```

`GET /api/alarms/events` 和日志簿的 `alarm` 类型，以 `escalated` 和 `escalation-ended` 类型带有同样的行。一个没有到达任何人的步骤，会用大写字母说明（`NOBODY WAS REACHED`），后面跟着每次失败。链条无论如何都会继续到下一个步骤。一个失效的中继，绝不会拦住以另一种方式发出的呼叫。保存策略会记入系统日志，但不含主题。

### 升级在重启后依然继续

这些链条存在内存里，凌晨三点在其中一条进行到一半时重启，不能丢失它。HotLoop 启动时，会查看每一个仍未确认的报警。它读取审计行所说的、这次触发已发出的步骤数。它从那里继续，所以绝不会再发一次步骤 1，也绝不会跳过步骤 2。HotLoop 停机期间到期的步骤，会在它恢复后的头几秒内发出。进程被杀死时正在发送的步骤，可能会发出两次。对报警来说，这是出错时正确的方向。

保存的策略适用于保存之后触发的报警。重启会接管每个仍未确认的报警，无论它是何时触发的。

Gateway 运行升级。`--mcp-stdio` 辅助进程不运行，所以两个进程绝不会对同一个报警升级。

## SMTP 邮件会自动升级到 TLS

只要中继声明了这个扩展，无论下面的设置怎么写，通道都会通过 STARTTLS 自动升级到 TLS。Go 自带的邮件库拒绝在尚未使用 TLS 的连接上发送用户名和密码。它也拒绝名称字面上是 `localhost` 的服务器。几乎每个要求认证的真实服务商，都要求 587 端口上的 STARTTLS，或 465 上的隐式 TLS（见下文）。其中包括 Gmail、SendGrid、Mailgun 和运营商的中继。隔离网络上不需要认证的中继可以跳过 STARTTLS，这个通道在那里不做要求。

`HOTLOOP_NOTIFY_SMTP_TLS` 不会开启升级。它把升级的*缺席*变成硬性失败。设置了它而没有声明 STARTTLS 时，`Send` 在尝试 `AUTH` 之前就会拒绝。HotLoop 绝不会对一个碰巧以 `localhost` 应答的中继用明文认证。`HOTLOOP_NOTIFY_SMTP_TLS_SKIP_VERIFY` 跳过升级时的证书校验，用于出示自签名证书的中继。`HOTLOOP_EDGE_PUBLISH_TLS_SKIP_VERIFY` 和 `HOTLOOP_FLEET_TLS_SKIP_VERIFY` 对各自的 MQTT 连接做同样的事。

### 隐式 TLS，465 端口

465 端口的中继从第一个字节起就期待 TLS（RFC 8314），没有明文问候，也没有升级。HotLoop 以前只做升级。在 465 上，它对一个等待 TLS 握手的中继说明文，发送就失败了。现在 **465 端口是隐式 TLS**，其他每个端口仍和以前一样是 STARTTLS，没有需要改动的设置：

```
HOTLOOP_NOTIFY_SMTP_PORT=465
```

在自己端口上做隐式 TLS、或在 465 上说 STARTTLS 的中继，使用 `HOTLOOP_NOTIFY_SMTP_IMPLICIT_TLS`。在那里设置 `true` 或 `false`，它优先于端口。在 Helm 图表里，把它设在 `extraEnv` 下。其余一切在两者上都相同。用户名和密码走加密连接。`HOTLOOP_NOTIFY_SMTP_TLS` 由它满足，所以没有什么需要要求。`HOTLOOP_NOTIFY_SMTP_TLS_SKIP_VERIFY` 跳过它握手时的证书检查，除非您关闭，否则会检查中继的证书。定时报告使用同样的中继设置和同样的规则。

如果握手失败，错误会说明这一点，并点出 `HOTLOOP_NOTIFY_SMTP_IMPLICIT_TLS=false`。以明文开始的中继需要这个设置。

已对照一个带有仅限 TLS 监听器的真实 SMTP 服务器库验证。也已对照以 `--smtp-require-tls` 运行的 Mailpit 验证，固定的实验室版本是 v1.31.2。没有对照商业服务商的 465 端点验证。

## 报警邮件和定时报告共用一条 SMTP 代码路径

自 4.14.0 起，报警通道通过一个共用的邮件函数发送。它向一个收件人列表发送一封邮件，可带可选附件。定时报告（见[定时报告](/zh-hans/gateway/reports/)）通过同一个函数发送它们的 CSV 和 HTML 文件。它们使用同样的中继设置（`HOTLOOP_NOTIFY_SMTP_HOST`、`_PORT`、`_USERNAME`、`_PASSWORD`、`_FROM`、`_TLS`、`_TLS_SKIP_VERIFY`）。拨号、用 STARTTLS 升级、认证，以及决定头部能包含什么，都在一个地方完成。只有中继是共用的。`HOTLOOP_NOTIFY_ENABLED`、`HOTLOOP_NOTIFY_SMTP_ENABLED` 和 `HOTLOOP_NOTIFY_SMTP_TO` 针对的是报警，为报告配置的中继不会开启报警通道。

报警邮件的两个行为发生了变化，都朝着更安全的方向。HotLoop 在拨号之前，会把发件人和每个收件人都按普通地址校验。格式错误的地址，以前是在中继处失败。带有非 ASCII 字符的主题，现在以 RFC 2047 编码词发送，不再是原始 UTF-8。带有控制字符的报警名称会被展平为空格，绝不会被拒绝。无论报警叫什么名字，呼叫都必须发出去。

## 优先级下限让每个通道关注不同的报警集合

每个通道有自己的 `MinPriority`。它是这个通道仍会触发的最不严重的优先级。报警优先级从 1（Critical，最严重）到 4（Low），所以“High 及以上”是 `MinPriority = 2`。当报警自己的优先级数字小于或等于下限时，它就达到了这个通道的下限。一个只设为 Critical 的 webhook，和一个设为 Medium 及以上的 SMTP 中继，关注的是同一个报警引擎。它们对不同的报警集合触发，没有任何东西让它们一致。

## 报警呼叫留给您的部分

**在 Settings 里保存的通道立即生效。**管理员在 Settings 里保存一个目标，报警通道就地重建。下一个报警无需重启就使用新目标。`HOTLOOP_NOTIFY_*` 在启动时给这些通道设初值，Settings 里保存的内容优先。更改环境变量仍需要重启。在 `HOTLOOP_NOTIFY_ENABLED` 为 false 的情况下启动，之后再开启通知，也需要重启。HotLoop 只有在启动时通知是开启的，才会构建调度器。边缘发布器的目标在重启时生效，因为它拥有一个队列文件和一个 Sparkplug 节点。升级策略是您编辑的数据，保存时生效（见“升级”）。

**没有自己的表。**HotLoop 把每一次通知尝试，无论成功还是失败，都写成一个审计事件。这与每个报警和车队操作已经使用的记录机制相同。这种规模的功能不需要专门的 `notifications` 表。系统日志已经回答了“是否发送了通知，有没有成功”。

**没有持久队列。**重试有上限（三次尝试，30 秒，见“重试”），被扣留的报警在内存里，直到它们的摘要发出。仍然失败的呼叫会被记录和审计，调度器继续往下走。没有人确认的报警，无论呼叫是否到达过，都会一直显示在报警界面和报警事件历史里。通知是建在报警系统之上的便利，绝不是它的替代。

## 配置

| 变量 | 默认值 | <span class="sr-only">详情</span> |
|---|---|---|
| `HOTLOOP_NOTIFY_ENABLED` | `false` | 在设置它之前，该功能处于关闭状态 |
| `HOTLOOP_NOTIFY_WEBHOOK_ENABLED` | `false` | |
| `HOTLOOP_NOTIFY_WEBHOOK_URL` | n/a | 启用 webhook 渠道时必填。必须是 `http://` 或 `https://` |
| `HOTLOOP_NOTIFY_WEBHOOK_MIN_PRIORITY` | `high` | `critical`、`high`、`medium`、`low`，或 `1`-`4` |
| `HOTLOOP_NOTIFY_SMTP_ENABLED` | `false` | |
| `HOTLOOP_NOTIFY_SMTP_HOST` | n/a | 启用 SMTP 渠道时必填 |
| `HOTLOOP_NOTIFY_SMTP_PORT` | `25` | |
| `HOTLOOP_NOTIFY_SMTP_USERNAME` / `_PASSWORD` | n/a | 可选。匿名中继请两者都省略 |
| `HOTLOOP_NOTIFY_SMTP_FROM` | n/a | 启用 SMTP 渠道时必填 |
| `HOTLOOP_NOTIFY_SMTP_TO` | n/a | 启用 SMTP 渠道时必填。以逗号分隔的地址 |
| `HOTLOOP_NOTIFY_SMTP_TLS` | `false` | 要求中继提供 STARTTLS；参见上面的“SMTP 邮件会自动升级到 TLS”，只要提供就会自动使用 STARTTLS，与此设置无关 |
| `HOTLOOP_NOTIFY_SMTP_TLS_SKIP_VERIFY` | `false` | 在 STARTTLS 升级时或隐式 TLS 握手时跳过证书验证。按部署选择启用；绝不要默认设置 |
| `HOTLOOP_NOTIFY_SMTP_IMPLICIT_TLS` | 465 端口为 `true`，否则为 `false` | 从第一个字节起使用 TLS，而不是 STARTTLS；参见“隐式 TLS，465 端口”。设置它可覆盖端口判断 |
| `HOTLOOP_NOTIFY_SMTP_MIN_PRIORITY` | `high` | 取值与 webhook 的相同 |
| `HOTLOOP_NOTIFY_SMS_ENABLED` | `true` | 在有 URL、令牌和号码之前，该渠道保持空闲 |
| `HOTLOOP_NOTIFY_SMS_URL` | 无 | 必填。电话系统的短信端点，`http://` 或 `https://` |
| `HOTLOOP_NOTIFY_SMS_TOKEN` | 无 | 必填。电话系统为这个部署生成的 bearer 令牌 |
| `HOTLOOP_NOTIFY_SMS_TO` | 无 | 必填。用逗号分隔的电话号码 |
| `HOTLOOP_NOTIFY_SMS_MIN_PRIORITY` | `high` | 与 webhook 的取值相同 |
| `HOTLOOP_NOTIFY_NTFY_ENABLED` | `false` | |
| `HOTLOOP_NOTIFY_NTFY_URL` | none | 必填。仅服务器，`https://ntfy.example.com`，不带路径 |
| `HOTLOOP_NOTIFY_NTFY_TOPIC` | none | 必填。1 到 64 个字母、数字、`-` 和 `_`。在公共服务器上它就是密码 |
| `HOTLOOP_NOTIFY_NTFY_TOKEN` | none | ntfy 访问令牌（`tk_...`），以 bearer 令牌发送 |
| `HOTLOOP_NOTIFY_NTFY_USERNAME` / `_PASSWORD` | none | 用 Basic 认证代替令牌。不能两者都用 |
| `HOTLOOP_NOTIFY_NTFY_ACK` | `true` | 在每个报警上放置确认按钮（需要 `HOTLOOP_PUBLIC_URL`） |
| `HOTLOOP_NOTIFY_NTFY_MIN_PRIORITY` | `high` | 取值与 webhook 的相同 |
| `HOTLOOP_NOTIFY_GOTIFY_ENABLED` | `false` | |
| `HOTLOOP_NOTIFY_GOTIFY_URL` | none | 必填。`https://gotify.example.com` |
| `HOTLOOP_NOTIFY_GOTIFY_TOKEN` | none | 必填。Gotify 为 HotLoop 提供的应用令牌 |
| `HOTLOOP_NOTIFY_GOTIFY_MIN_PRIORITY` | `high` | 取值与 webhook 的相同 |
| `HOTLOOP_NOTIFY_DISCORD_WEBHOOK_ENABLED` | `false` | |
| `HOTLOOP_NOTIFY_DISCORD_WEBHOOK_URL` | none | 必填。Discord 的 Copy Webhook URL 给出的 URL。它的全部都是密码 |
| `HOTLOOP_NOTIFY_DISCORD_WEBHOOK_CRITICAL_ROLE` | none | 严重报警时要提及的角色 id |
| `HOTLOOP_NOTIFY_DISCORD_WEBHOOK_MIN_PRIORITY` | `high` | 取值与 webhook 的相同 |
| `HOTLOOP_NOTIFY_DISCORD_BOT_ENABLED` | `false` | |
| `HOTLOOP_NOTIFY_DISCORD_BOT_TOKEN` | none | 必填。机器人的令牌，单独一个，前面不带 `Bot ` |
| `HOTLOOP_NOTIFY_DISCORD_BOT_CHANNEL` | none | 必填。要发帖的频道 id |
| `HOTLOOP_NOTIFY_DISCORD_BOT_ACK_ROLES` | none | 以逗号分隔的角色 id，其成员可以按确认。**为空表示没有人** |
| `HOTLOOP_NOTIFY_DISCORD_BOT_SHELVE_ROLES` | none | 搁置的同样设置。**为空表示没有人** |
| `HOTLOOP_NOTIFY_DISCORD_BOT_USERS` | none | `discordUserId=hotloopUser`，以逗号分隔：其操作记录在他们的 HotLoop 名称之下的人 |
| `HOTLOOP_NOTIFY_DISCORD_BOT_SHELVE` | `1h` | 搁置会搁置多久。最长 `24h` |
| `HOTLOOP_NOTIFY_DISCORD_BOT_CRITICAL_ROLE` | none | 严重报警时要提及的角色 id |
| `HOTLOOP_NOTIFY_DISCORD_BOT_MIN_PRIORITY` | `high` | 取值与 webhook 的相同 |
| `HOTLOOP_NOTIFY_DISCORD_API_URL` | `https://discord.com/api/v10` | 仅用于让机器人的请求经过代理发送 |
| `HOTLOOP_NOTIFY_<CHANNEL>_BURST` / `_REFILL` | 按渠道 | 速率限制；参见“速率限制与摘要”。`<CHANNEL>` 是 `WEBHOOK`、`SMTP`、`NTFY`、`GOTIFY`、`DISCORD_WEBHOOK` 或 `DISCORD_BOT` |
| `HOTLOOP_PUBLIC_URL` | none | 手机访问 HotLoop 所用的地址，包含基础路径。点按打开和确认按钮需要它 |
| `HOTLOOP_NOTIFY_ACK_SECRET` | 自动生成 | 为确认链接签名。至少 32 个字符。未设置时：生成一次并保存在数据库中 |
| `HOTLOOP_NOTIFY_ACK_TTL` | `12h` | 确认链接有效多久。最长 `168h` |

在 Helm 图表里，这些放在 `notify.ntfy`、`notify.gotify`、`notify.discordWebhook`、`notify.discordBot`、`notify.ackSecret`、`notify.ackTtl` 和顶层的 `publicUrl` 之下。令牌、密码和 Discord webhook URL 放进图表管理的 Secret，或者您用 `existingSecret` 指定自己的。

## API

| 路由 | 权限 | <span class="sr-only">详情</span> |
|---|---|---|
| `POST /api/notify/test` | `notify.test` | 立即通过每个已配置的渠道发送一条合成的测试通知 |
| `POST /api/notify/ack/{token}` | 无；令牌即授权 | 确认该令牌所签发的那次报警触发。参见“确认链接” |
| `GET /api/notify/escalation` | `notify.escalation` | 升级策略、某个步骤可以指定的渠道，以及此刻打开的链。参见“升级” |
| `PUT /api/notify/escalation` | `notify.escalation` | 替换整个策略。如果某一步没有指定任何人，或指定了未配置的渠道，会被拒绝并说明原因 |
| `GET /api/diagnostics` | `status.read` | 在 `notify.channels` 下，每个渠道的状态：Discord 是否拒绝了它（以及原因和起始时间），以及 Discord 机器人的 Gateway 连接 |

`notify.escalation` 同样仅限管理员，读取策略也需要它，因为策略里保存着人们的 ntfy 主题。

`notify.test` 仅限管理员。管理员角色已经带有的通配符授予它，它被有意地排除在操作员角色的权限列表之外。发送真正的外部消息，会消耗呼叫服务或 SMTP 中继所允许的额度。这使它更接近 `fleet.restart` 和 `fleet.config`，而不是一次读取。这两个也仅限管理员，而且都是此刻就对外部世界做出改变。

响应报告每个通道自己的结果，而不是对这个请求给出一个通过或失败：

```json
{
  "results": [
    {"channel": "webhook", "success": true},
    {"channel": "smtp", "success": false, "error": "dial smtp server mail.example.com:587: i/o timeout"}
  ]
}
```

## 已运行的对象

HotLoop 已针对真实设备和真实服务器运行，并于 2026-11-17 在裸机上运行。
