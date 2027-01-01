---
title: "认证：登录、角色与用户"
description: "设置登录、角色、令牌和用户界面，并了解部署在受信任代理之后时，要声明什么才能省略这些设置。"
sidebar:
  label: "认证与用户"
---

:::note[包含即将推出的内容]
本页也涉及一些比最新版本 HotLoop core 4.33.1 更新的内容，其中一部分可能不在您已安装的版本里。改动了什么，请看[发布说明](/zh-hans/releases/)。
:::

工厂里的每一次写入都应该带着一个人的名字，HotLoop 自己的登录、角色和令牌就能做到这一点。它们从 4.4.0 起就是 HotLoop 的一部分，现在每个产品默认都要求登录。在 4.4.0 之前，EmberNET 仪表板的反向代理和一条 NetworkPolicy 就是全部边界。写入所记录的操作者来自代理设置的请求头，同一网段上凡是能连到该端口的其他设备，都可以伪造它。

单纯的 `helm install` 或 Podman Quadlet 单元，现在启动后就要求登录。对于隔离在仪表板之后的部署，不登录运行仍然可用，这是一个有意的选择：见[不登录运行](#不登录运行)。

## 简明版本：谁能登录，能做什么

- **本地用户、bcrypt 密码、服务器端会话。**目前还没有外部身份提供方。保护智能体接口的承载令牌边界是另一套机制，见[智能体访问](/zh-hans/iot/mcp/)，本页的内容并不取代它。
- **三个工厂角色：admin、operator 和 viewer；三个家庭角色：adult、kid 和 guest。**admin 可以做一切，包括管理用户。operator 可以读取一切，并写入变量、确认报警、触发自动化；viewer 可以读取一切，此外什么都不能做。需要更窄的权限时，也可以给用户一份明确的权限列表来代替角色。家庭角色见[家庭角色](#家庭角色)。
- **会话是一个 Cookie 或一个 Bearer 令牌**，客户端觉得哪个方便就用哪个。浏览器界面使用 Cookie，脚本或其他服务使用 `Authorization: Bearer <token>`。
- **共用面板用 PIN 或工牌登录，无人操作时自动退出。**那里的每一次写入都带着一个人的名字。见[触摸屏面板](#自助终端面板pin-或工牌以及空闲退出)。
- **会话会过期。** `HOTLOOP_AUTH_SESSION_TTL`，默认 12 小时。没有“记住我”，因为一个比工作班次还长的会话，就是没人看管的会话。

## 创建第一个账户

图表在首次安装时生成一个账号，并只在 `helm install` 的 NOTES 输出中显示一次：

```
helm install hotloop ./charts/hotloop \
  --namespace hotloop --create-namespace
```

直接运行二进制文件时，先生成哈希，再设置两个变量：

```sh
hotloop hash-password
# Password: ********
# Confirm password: ********
# $2a$10$....................................................

export HOTLOOP_AUTH_ENABLED=true
export HOTLOOP_ADMIN_USER=admin
export HOTLOOP_ADMIN_PASSWORD_HASH='$2a$10$....................................................'
```

`hash-password` 也可以直接接受 `-password`，供已经有密码的脚本使用：

```sh
hotloop hash-password -password 'something-long'
```

这样创建的 admin 账户是一个**引导账户**，不是重置开关。账户一旦存在，修改 `HOTLOOP_ADMIN_PASSWORD_HASH` 并重启，什么都不会发生。`EnsureAdminUser` 只在该用户名不存在时才创建账户，所以这里的值绝不会覆盖运维人员在界面里改过的密码。这一点在 Helm 升级时最重要：重新应用同一份 `values.yaml`，不能悄悄把某人的密码改回去。

## 角色决定每个人能做什么

| 角色 | 可以做什么 |
|---|---|
| **admin** | 一切：`*`。包括创建、停用和删除用户。 |
| **operator** | 读取每个画面。写入变量（`POST /api/write`）和向命令实体下达指令（`POST /api/services/...`），设置辅助项（`helpers.write`，见[辅助项](/zh-hans/iot/helpers/)），运行和停止脚本（`scripts.run`，见[脚本](/zh-hans/iot/scripts/)），应用配方（`recipes.apply`，见[设定值配方](/zh-hans/iot/recipes/)），从蓝图创建规则并升级规则（`blueprints.apply`，见[蓝图](/zh-hans/iot/blueprints/)），查看提供给该角色的 Glass 画面（`dashboards.read`，见[HotLoop Glass](/zh-hans/iot/dashboards/)），读取用电量及其成本（`energy.read`，见[能源](/zh-hans/iot/energy/)；创建电表或电价是 `energy.write`，属于 admin），重新排列看板，确认、搁置、取消搁置报警，触发自动化。不能编辑设备、变量、报警、自动化、脚本、配方、蓝图或 Glass 画面的*定义*，也不能管理用户。 |
| **viewer** | 读取每个画面。别的都不行。 |
| **adult** | 可以做 operator 能做的事，并能看到家庭成员在哪里（`presence.read`、`presence.report`，见[在场信息与家庭](/zh-hans/iot/presence/)）。不能管理用户。 |
| **kid** | 可以读取房间、实体和仪表板。只能控制灯、风扇和开关，其他都不行：没有锁、遮挡、阀门、气候、数值、场景或脚本，不能直接写标签，没有日志簿，没有用户。上报自己手机的位置。 |
| **guest** | 可以读取房间和仪表板，并控制灯。其他都不行：没有日志簿，没有在场信息，没有用户。 |

可以给用户一份明确的 `permissions` 列表来代替角色。这份列表会**完全取代**角色，绝不会叠加在角色之上。用户要么是“operator 角色”，要么是“恰好这些权限”，所以只需在一个地方就能看清某人能做什么。

权限字符串的形式是 `resource.action`，例如 `tags.write`、`alarms.ack`；也可以是资源通配符 `tags.*`，或全局通配符 `*`。所以它不会偏离代码实际检查的内容。

## 家庭角色

家庭里有三类人，而工厂的 operator 和 viewer 都不属于其中任何一类。区别在于这个人可以对哪几类实体下命令，这是 `values.write` 的一种限定范围的形式：

| 权限 | 允许一个人控制什么 |
|---|---|
| `values.write` | 所有类型的实体和直接写标签。家庭角色出现之前就存在的每个账号都拥有它。 |
| `values.write.<domain>` | 仅限该域的实体：`values.write.light`、`values.write.fan`、`values.write.switch`。 |
| `values.write.*` | 所有域，但不包括直接写标签。 |

kid 拥有 `light`、`fan` 和 `switch`；guest 拥有 `light`。两者对锁、遮挡、阀门或数值发出的调用会返回 `403` 并写明所缺的权限。拒绝会像其他拒绝一样记在该实体的记录上。

### 以说话人的身份调用

语音助手听到某个人的话，并代表他行动。它以一个服务账户登录，该账户的权限列表恰好只有 `users.actas`，并在每次调用时发送这个人的账户名：

```
Authorization: Bearer <the assistant's token>
X-HotLoop-Act-As: ben
```

这次调用就算在 Ben 名下，由他的权限来裁决。写入审计和日志簿里的操作者是他的名字，写入的来源是 `voice`。服务账户自己的名字只是入口，会被记录下来。这个账户不会扩大 Ben 能做的任何事情。

`users.actas` 绝不属于任何角色，通配符也不包含它，所以 admin 会话不可能靠一个请求头变成别人。任何其他账户发送 `X-HotLoop-Act-As` 都会被拒绝，返回 `403`；名字不是有效账户时也一样。调用绝不会悄悄地以错误的人的身份执行。请不要再给助手的账户任何其他权限。

## 选择安全级别

角色说明一个人在 HotLoop 里能做什么。**安全级别**则说明一个人可以对哪些设备写入，做法和 Ignition 一样。级别用路径命名，例如 `Authenticated/Roles/Maintenance`，人在角色之外还持有一份级别列表。在 **Settings, Users**（Edit, Security levels）里设置，或通过 `POST /api/users` 和 `PUT /api/users/{username}` 的 `securityLevels` 设置。省略该字段的 `PUT` 会保留这个人现有的级别；空列表则会取消它们。

变量可以要求级别（变量上的 `writeLevels`）。这个人一个都没有时，无论是哪个界面、客户端或令牌发出的写入，服务器都会拒绝，返回 `403`，并说明需要哪些级别。持有的级别等于所需级别，或位于它的路径之下时，就满足要求。所以持有 `Authenticated/Roles/Engineer` 的人，满足对 `Authenticated/Roles` 的检查。拥有 `*` 权限的账户（admin 角色）满足所有级别，所以没有 admin 会因此失去任何东西。维修技术员恰好只能做维修的写入。

保存时没带 `writeLevels` 的变量，会保留它已有的级别；空列表则清除它们。Perspective 导入会根据旧界面的保护设置来设定这些级别（[Perspective 导入](/zh-hans/iot/perspective-import/#安全级别)）。这些级别包含在登录的响应和 `GET /api/auth/session` 中，所以界面可以显示或隐藏某个控件。真正拒绝的是服务器。

## 自助终端面板：PIN 或工牌，以及空闲退出

共用面板绝不应该以它自己的名义写入。在您自己的电脑上，您输入过一次密码，写入直接经过 Safe writes，并记下您的名字，一向如此。而墙上的面板不是任何人的电脑。以 `panel-3` 登录，审计记录里就会写成“panel-3 opened the valve”，什么也说明不了。所以面板用 PIN 或工牌让人登录，每一次写入都是这个人的，无人操作时面板会让他退出。

### 操作员看到什么

面板是一块实体屏幕：用 `/?screen=<name>` 打开的 HotLoop（见 [HotLoop Glass](/zh-hans/iot/dashboards/#角色和屏幕)）。无人登录时，它只显示一个输入框“PIN or badge”，不显示工厂的任何内容。输入 PIN 并按回车，或者刷工牌。面板会打开它的 Glass 界面，显示是谁登录的，并在角落放一个 **Sign out** 按钮。写入按钮和其他地方一样，会要求确认并填写原因，写入记在这个人名下。

面板没有用来输入 PIN 的键盘，因为它的浏览器（Linux 触摸屏模式下的 Firefox）不绘制键盘。所以面板一提出要求，登录界面就会在屏幕底部显示一个 **PIN 键盘**。键盘把 PIN 显示为圆点，并保留每一位数字：以零开头的 PIN，和去掉零的 PIN 不是同一个 PIN。它的回车键负责登录。模拟键盘输入的读卡器仍然把内容输入到输入框里。对于不是数字的工牌值，键盘上有一个 **abc** 键，可把键盘切换成字母键盘。PIN 输错时，输入框会清空，键盘重新出现。在面板地址里加上 `keys=off`，可以关闭某个面板的键盘，见[屏幕键盘](/zh-hans/iot/dashboards/#角色和屏幕)。

超过空闲时限后，面板会让这个人退出，回到 PIN 输入框。服务器和页面一样执行这个时限，会删除空闲了这么久的触摸屏会话。之后带着它的 cookie 发出的写入会被拒绝，返回 `401`，所以页面关闭或卡死，也不会让某个人一直保持登录。想改用密码登录，就点输入框下面的“Use a password”。那是普通登录，沿用普通的 12 小时，没有空闲时限，因为那是这个人自己的登录。

“操作”指的是点按、点击、按键或写入。Glass 界面刷新数值和实时推送不算，因为不管有没有人在，它们都在运行。

### 设置方法

admin 在**设置，用户**中给每个人一个代码：在他们那一行点 **PIN 或工牌**，输入两次代码，**设置**。或者通过 API，签发工牌的脚本会这么用：

```sh
curl -X PUT -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' \
  -d '{"code":"482913"}' https://gateway/api/users/olga/pin

# Take it away (also signs them out of every panel)
curl -X DELETE -H "Authorization: Bearer $TOKEN" https://gateway/api/users/olga/pin
```

- **PIN 是一种凭据。**它以 bcrypt 哈希保存，成本与密码相同，绝不会以明文出现，也不会出现在系统日志或任何响应里。用户列表只显示 `hasPin`。备份里保存的哈希，与保存密码哈希的方式完全相同（[备份与恢复](/zh-hans/iot/backup/)）。
- **工牌是键盘模拟型读卡器输入的一个值。**没有硬件驱动。充当键盘的读卡器把工牌号码输入到面板唯一的输入框，再按回车。所以工牌就是一种和 PIN 一样的代码：读卡器输入什么就是什么，6 到 72 个字符，不含空格，设置在账户上。
- **一个代码对应一个账户。**读卡器不会输入用户名，所以面板只凭代码找到这个人。因此，设置另一个账户已有的代码会被拒绝。
- 代码会与每一个带代码的账户核对，成本与一个密码相同的 bcrypt，因为加盐的哈希无法按值查找。即使有几十个带代码的账户，最坏也只要几秒。无论代码对错，耗时都一样。
- **代码以该账户的角色登录。**请把它交给角色正好适合在面板上使用的人。触摸屏会话就是该账户自己的权限，不会更窄。viewer 的代码登录后就是 viewer，它的写入仍会被写入门照旧拒绝。
- **停用一个账户**，会连同它的面板会话一起结束，被停用账户的代码也无法登录。取消代码，会让这个账户从面板上退出。它的密码和它在自己电脑上的会话保持不变。

### 空闲退出时间

默认是十五分钟。这足够拿着记录板完成一次换产，或者走到阀门旁看它动作；又短到不会让一块在作业结束后被遗忘的面板，仍然挂着上一个人的名字。这是我的判断，不是代码或任何标准规定的数字。可在 **Settings, Plant, Kiosk idle sign-out (seconds)** 中修改，范围从 10 秒到 12 小时，无需重新部署。也可以用 `HOTLOOP_AUTH_KIOSK_IDLE`（时长，如 `15m`）设置默认值。在 Settings 里设置的值优先于这个变量。会话和其他会话一样，也会在 `HOTLOOP_AUTH_SESSION_TTL` 到期时结束。

### 密码和 PIN 输错后的锁定

输错的密码或 PIN 会计在被尝试的那个**账户**上。连续输错十次，就会把这个账户锁定五分钟，不影响任何其他人。在第十次之前输对了密码或 PIN，就重新开始计数。锁定期满后，重新得到十次机会。被锁定的账户无论输入什么，都会拒绝登录，返回 `429` 并说明要等多久。锁定只阻止新的登录，不影响其他任何东西：该账户已有的会话继续运行，包括它的请求和实时推送。所以别人的十次猜测，不会让产线上某位 operator 的屏幕变黑。锁定对密码登录和 PIN 登录同样适用。每一次锁定都会记入系统日志（类别 `auth`）。

- **这些数字的来源。**NIST SP 800-63B 规定，验证方要限制单个账户上连续失败的次数。第 3 版第 5.2.2 节和第 4 版第 3.2.2 节都把上限定为 100，都说运营方可以设得更低，第 4 版还允许在失败之后让申请人等待。这里做的就是这种等待，而不是永久停用。十次是 NIST 上限的十分之一，也比任何人失误输错的次数多。每五分钟十次猜测，六位 PIN 的一百万种可能，要试大约 350 天。同时它也足够短，操作员输错了密码，喝杯咖啡就能回来。PIN 至少六位，出自第 3 版第 5.1.1.2 节对分配型秘密的下限。管理员分发 PIN，就是在分配一个。十次和五分钟，是我在 NIST 限制之内做的选择，不是 NIST 给的数字。
- **两者都是设置项。** **Settings, Plant** 中的“Lock an account after this many wrong passwords or PINs”默认为 10，范围 1 到 100，0 表示关闭。“How long a locked account stays locked”默认 5 分钟，范围 10 秒到一天。对应的变量是 `HOTLOOP_AUTH_LOCKOUT_ATTEMPTS` 和 `HOTLOOP_AUTH_LOCKOUT_DURATION`（时长，如 `5m`）。Settings 中的值优先于变量。
- **admin 可以解锁账号。** **设置，用户**把被锁定的账号显示为 `locked`，并带一个**解锁**按钮，也可以用 `DELETE /api/users/{username}/lockout`。计数从零重新开始。
- **绝不锁面板。**在面板上输错的代码，绝不会计到面板头上，所以一个人的失误不会挡住下一个人。
- **单独的代码无法计数，所以改为让面板变慢。**读卡器只输入工牌，单独输错的 PIN 又对不上任何账户，没有账户可以计数。如果计到面板上，上一个人的失误就会把下一位工人挡在门外，所以面板绝不会被锁。取而代之的是，每连续输错一次，这个面板检查下一次输入之前就多等半秒：第一次错误后等 0.5 秒，第二次后等 1 秒，直到默认上限 3 秒。输对一次就重新开始，所以下一位工人最多等一个上限的时间就能进入。猜测者在每个面板上每个上限时间只能试一次，所以一百万个六位 PIN 要花一个多月。同时发来的尝试会排队，各自等待轮到自己。连同用户名输入的 PIN 不会变慢，因为它属于某个账户，会像输错密码一样锁定这个账户。最长等待时间在 **Settings, Plant, Longest a panel waits after wrong PINs (seconds)** 中设置，范围 0 到 30。`HOTLOOP_AUTH_PANEL_DELAY_CAP` 设置默认值（时长，如 `3s`），0 表示关闭。三秒是一个输错的工人还能忍受的停顿，对逐个试遍所有代码的人来说，又足够慢。半秒的步长是固定的。
- **哪个是哪块面板。**按客户端地址区分：代理设置了 `X-Forwarded-For` 时取它的第一跳，否则取连接本身的地址。会话列表记录的也是同一个地址。登录之前，没有更好的依据：此时没有会话，而且客户端可以丢掉 cookie 来重新开始计时。所以在设置 `X-Forwarded-For` 的代理之后，每块面板各等各的；在不设置它的代理之后，所有面板共用代理的地址，互相拖慢，最多拖慢一个上限的时间。另外，能直接连到该端口的客户端，可以自己发送一个 `X-Forwarded-For` 来躲过等待。所以这只是减速，真正的控制手段是对账户的锁定。对猜测有顾虑的地方，请使用带用户名的形式，或使用很长的随机工牌值。
- **它会说明账号存在。** `429` 只针对存在的账号，所以会告诉试名字的人哪些名字是存在的。锁定本来就是这样。

### 面板做什么

- **锁定跟随账号。** 密码，或带用户名的 PIN，按[锁定](#密码和-pin-输错后的锁定)所述被锁定。
- **时间到了就退出登录。** 面板回到 PIN 输入框。
- **用密码登录的面板**（以前面板只能这样运行）仍按原样工作，仍以该账号写入。对共用面板，请给使用它的人发 PIN，不要保留常驻的操作员登录。
- **像键盘一样工作的读卡器就是工牌读卡器。** 权限就是登录者本人的权限。

## 在用户界面管理用户

仅限 admin。在界面里是 **Settings, Users**。它列出每个账户，以及它的角色、是否启用和上次登录时间，并提供添加用户、Edit（角色，以及停用）、New password 和 Delete。没有 `users.manage` 的人，或认证关闭时，什么都不会显示。权限是逐项列出的账户显示为 `custom` 和项数。Edit 会保留这份列表，除非您选择了角色，选择角色会取代它。通过 REST API 也能做同样的事。

密码为 8 到 72 个字节：72 是 bcrypt 自己的上限，更长的会被拒绝，并说明原因。它在 OPC UA 上的表现完全相同（见 [OPC UA 服务器](/zh-hans/edge/opc-ua-server/#谁可以登录)）。在更早的版本里，超过 64 字节的密码能在这里登录，在 OPC UA 上却不行。

```sh
# List
curl -H "Authorization: Bearer $TOKEN" https://gateway/api/users

# Create
curl -X POST -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' \
  -d '{"username":"j.smith","password":"something-long","role":"operator"}' \
  https://gateway/api/users

# Disable (does not delete; also revokes every session that account holds)
curl -X PUT -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' \
  -d '{"role":"operator","disabled":true}' \
  https://gateway/api/users/j.smith

# Reset a password an operator forgot
curl -X POST -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' \
  -d '{"password":"a-new-one"}' \
  https://gateway/api/users/j.smith/password
```

有两种拒绝值得提前了解，免得让人意外：

- **你不能删除自己当前登录所用的账号。** 请先切换到另一个 admin 账号。
- **无法停用或删除最后一个已启用的 admin 账户。**在移除第一个之前，请先把第二个账户提升为 admin，或者保持它不动。没有这项检查，脚本同步用户时一个失误，就会把所有人锁在外面，连一个能撤销它的 admin 会话都不剩。

任何已登录的用户都可以修改自己的密码，不受以上两条限制：

```sh
curl -X POST -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' \
  -d '{"currentPassword":"old","newPassword":"new"}' \
  https://gateway/api/auth/password
```

修改密码会撤销该账号持有的每一个会话，包括发出请求的那个。客户端需要重新登录。

## 设备凭据只写不读

从 4.15.1 起加入。在此之前，`GET /api/devices` 和 `GET /api/devices/{id}` 会原样返回设备的 `config` 和 `address`，所以任何已登录的用户，包括 viewer，都能读到 MQTT 代理的密码、HTTP 和 MTConnect 的凭据，以及设备里保存的其他一切。4.15.0 只隐藏了 OPC UA 密码。从 4.15.1 起，设备的凭据无法被任何角色通过 API 读回，**包括 admin**。要修改，请发送新值。

### 什么算凭据

| 协议 | 在配置中被隐藏 | 同时被隐藏 |
|---|---|---|
| MQTT | `password` | 地址中的用户信息和机密查询值（`mqtt://user:pass@broker`） |
| HTTP | `password`；`headers` 中除少数普通项（`Accept`、`Accept-Encoding`、`Accept-Language`、`Cache-Control`、`Content-Type`、`User-Agent`）之外的每个值；提到凭据时的 `body` 和 `writeBody`（`password`、`token`、`apiKey` 之类）；`writeUrl` 中看起来像机密的查询值 | 地址和 `writeUrl` 中的用户信息和机密查询值 |
| MTConnect | `password`；`headers` 中的每个值，例外相同 | 地址中的用户信息和机密查询值 |
| OPC UA | `password` | 地址中的用户信息同样被隐藏，驱动也会忽略它，因为 OPC UA 端点 URL 不携带凭据 |
| Modbus、S7comm、EtherNet/IP | 它们的选项都不是凭据 | 地址中的用户信息被隐藏，驱动出于同样的原因忽略它 |

密钥文件的路径（`keyFile`）不是密钥材料，会显示出来。`allowInsecureCredentials` 这样的标志也一样。

上面的清单是在代码里检查的。一项测试会读取每个驱动的选项结构体，只要有选项既不在凭据清单里，也不在已知并非凭据的选项清单（`plainConfigKeys`）里，测试就会失败。自由格式条目的映射或自由文本字段不在凭据清单里时，以及任何一份清单列出了没有驱动读取的东西时，测试同样会失败。所以在有人决定一个新选项究竟属于哪一类之前，它无法发布。

作为清单之下的一道保险，任何协议里，设备配置中任意深度的键，都会按名称隐藏。键只要包含 `password`、`passwd`、`passphrase`、`pwd`、`secret`、`token`、`apikey`、`authorization`、`credential`、`private`、`bearer`、`cookie`、`basicauth`、`signature`、`jwt`、`oauth`、`sessionid` 或 `connectionstring` 就会被隐藏；以 `key` 结尾，或者包含 `pass`、`pw`、`pwd`、`passwd`、`auth`、`cred`、`creds`、`sig`、`signature`、`sas`、`jwt`、`otp`、`pin` 或 `psk` 中任何一个完整单词，也会被隐藏。单词在标点处，以及小写变大写的边界处切分，所以 `db_pass`、`smtp_pw`、`apiAuth` 和 `sasToken` 算，而 `bypass`、`compass`、`passive`、`authority` 和 `pinned` 不算。大小写和标点被忽略，`encoding/json` 仍会当作同一个键读取的写法（用长 s 代替 s，用开尔文符号代替 k）也一样。短单词规则比较粗：一个没有人审核过的键，比如 `authMode`，在被加入 `plainConfigKeys` 之前都是隐藏的。

按名称被隐藏的值，以及这种键之下的一切，无论是什么类型都会被替换（数字和字符串一样被隐藏），布尔值除外，因为它不可能是凭据。文本中带有凭据的字符串，无论在哪里都整体隐藏：带 `--password hunter2` 的命令行、`password=...` 键值对或连接字符串、`Authorization: Bearer ...`。没有设置凭据的设备什么也不显示，所以“没有密码”和“有一个我看不到的密码”可以区分开。无法解析为 JSON 的配置显示为 `{}`，而不是原样显示。

被隐藏的值显示为 `[redacted]`。在地址中，它替换密码并保留用户名（`http://svc:[redacted]@meter/api`），没有冒号时则替换整个用户信息，并替换查询和片段中每个看起来像机密的参数的值（`?fmt=json&token=[redacted]`、`#access_token=[redacted]`）。参数以 `&` 或 `;` 分隔，或以其百分号编码形式 `%26` 和 `%3B` 分隔，每个参数单独判断，所以 `?fmt=json` 仍可读。名为 `code` 的参数只在地址中算机密，用于 `?code=` 中的 Azure Functions 密钥，别处不算。无法干净解析的查询（无效的百分号转义、控制字符）会整体隐藏，而不是去猜。

### 保存设备

`POST /api/devices` 在 id 是新的时创建设备，在 id 已存在时替换它。没有单独的 `PUT`。对于地址和配置中的每个凭据：

| 请求发送什么 | 结果 |
|---|---|
| 新设备，带真实值 | 值按给定的原样存储。 |
| 新设备，带 `[redacted]` | 以 400 拒绝。占位符绝不会作为凭据存储。 |
| 已有设备，`[redacted]` | 保留已存储的值。 |
| 已有设备，省略该键 | 保留已存储的值。不了解机密的客户端无法意外清除它。 |
| 已有设备，新的字符串或数字 | 替换已存储的值。 |
| 已有设备，空字符串或 `null` | 清除已存储的值。这是移除凭据的唯一方式。 |
| `[redacted]`，但没有可保留的已存储值 | 以 400 拒绝。 |

占位符绝不会被存储，无论它出现在配置还是地址的哪个位置：它会被同一位置已存储的值替换，没有则被拒绝。

有两个细节。在 `headers`（其条目由用户选择的映射）内部，映射本身是一个单位：省略的条目会被移除，`{}` 清除全部，整个省略 `headers` 键则全部保留。键的匹配不区分大小写，与驱动的匹配方式一致。而所有不是凭据的内容，都照常替换：完全不带 `config` 保存的设备，保留它的凭据，其余都不保留。

网页界面的设备编辑器会按 API 返回的样子显示设备的配置，包括占位符，并保存它所显示的内容。所以编辑设备而不碰凭据，就会保留它。**要在界面中修改机密，请把配置（或地址）里的 `[redacted]` 替换为新值。** 旧值不会被预先填入，所以修改设备的人必须知道凭据才能修改。

### 移动设备不会带走它的机密

保留下来的凭据会被发送到设备所指向的任何地方。如果设备被迁移时凭据被保留下来，任何有权保存设备的人，都可以把它指向自己的监听端口，让网关把保存的凭据交出来，从而读到它。所以，当一次保存改变了地址里的主机或端口，或改变了 `writeUrl`，并且会保留已存的凭据（用占位符，或者干脆不写）时，就会被拒绝，返回 400 并指出是哪些凭据。请重新输入，或发送空字符串来清除。只改路径、协议方案或设备的其他内容，不算迁移；没有保存凭据的设备可以随意迁移。

### 凭据不会出现在哪里

对每一种协议的设备，在凭据可能出现的每一个位置都放上凭据，测试会在这些地方搜索它：面向 viewer、operator 和 admin 的每个设备端点（列表、获取、创建和更新的响应）；其他每个读取端点；`/api/diagnostics` 和 `/api/status`；`/api/sites` 以及它列出的对外 MCP 服务器；实时事件流；系统日志和写入审计；错误响应；每个 MCP 工具和资源；以及来自运行时和驱动的 debug 级别进程日志。驱动的错误文本，以及运行时的事件和日志，都会按值和按形态清除设备的凭据，因为错误信息可能重复地址或服务器的回复。一两个字符长的凭据，只在它作为独立单词出现的地方才被替换，因为到处替换会毁掉消息。

### 凭据仍是明文的地方

只写不读指的是 API。网关需要真实的值才能连接，这些地方按存储的原样保存它们：

- **数据库。** 设备凭据在 `config` 和 `address` 列中。设置 `HOTLOOP_SECRET_KEY_FILE` 后，`config` 中带键的内容（每个 `password`、请求头的值）会用保存在数据库之外的密钥加密，文本中写有凭据的地址或选项（`mqtt://user:pass@host`、`?token=`）也一样，整体密封。见[备份与恢复](/zh-hans/iot/backup/#设备凭据与密钥)。
- **备份。**备份里的 `devices.copy` 保存着它们，是否加密与数据库完全一致（见[备份与恢复](/zh-hans/iot/backup/#保护备份文件)）。
- **Relay 设备文件。**Relay 读取一个带有各设备凭据的 JSON 文件，说明见 [Relay 参考](/zh-hans/relay/reference/#设备文件中的凭据-4150)。
- **机群配置推送。** 推送给中继的设备文件会原样发布到一个 MQTT 主题，并被保留。见[机群管理](/zh-hans/gateway/fleet/)。

请相应地保护数据库、备份卷、中继的设备文件和代理。在 API 上隐藏，并不会改变其中任何一项。

### 如果不受信任的用户可以访问过 API

在 4.15.1 之前，任何已登录的用户都能通过 API 读到保存的设备凭据。如果您的网关可以被不该拥有这些凭据的人访问（比如把 viewer 账户给了承包商），就应该轮换它所保存的设备凭据：MQTT 代理、HTTP 和 MTConnect 端点，以及 OPC UA 账户。4.3.1 之后没有公开发布过版本，所以受影响的只是使用未发布构建的部署。

## 审计轨迹记录什么

每次写入本来就经过带有 `actor` 列的 `write_audit`，参见主 README 中的 Safe writes。该列现在来自会话，而不是请求头，在自助终端面板上，会话就是用 PIN 或工牌登录的那个人：

```
> write_tag tag=press-01/Zone1_Temp value=99 reason="testing"
```

`j.smith`，也就是发出这次调用的会话上的用户名，而不是 `X-Forwarded-User` 恰好写了什么。系统日志（`GET /api/events`，类别 `auth`）记录登录、触摸屏登录、登出、密码修改，以及每一次用户管理操作，包括设置或清除 PIN（绝不记录 PIN 本身）。它存在的理由与写入审计相同：半年后的一次变更，应当能够被解释，而不仅仅是被看到。

## 不登录运行

设置 `HOTLOOP_AUTH_INSECURE=true`（或图表的 `auth.insecure: true`），就能和 4.4.0 之前的每个版本一样运行：不需要会话，写入所记录的操作者来自 `X-EmberNET-User` 或类似的代理请求头，没有设置时回退为 `"operator"`。

对于以 EmberNET 仪表板自己的 NetworkPolicy 作为实际边界、且没有别的东西能到达该 Pod 的部署，这是一个真实、站得住脚的选择。但它不再是默认选项。这个前提容易相信，却很难从 Pod 内部验证。4.4.0 的全部意义在于：即使 NetworkPolicy 配错了，或者某个部署其实并不在仪表板之后，`actor(r)` 也绝不会返回攻击者选定的内容。

当认证既没有启用、也没有以这种方式确认时，`config.Validate` 拒绝启动，正是为了让“不认证”始终是某人做出的决定，写在部署自己的配置中，而不是一个没人选过的默认值。

## 从 EmberNET 仪表板登录

从 EmberNET App Store 安装 HotLoop 的租户，从 LAUNCH 进入应用时已经以自己的身份登录，无需分发任何密码。仪表板的应用主机会在它转发给此 Pod 的每个请求上加上 `X-Embernet-Assertion`：一个 ES256 令牌，有效期约一分钟，用只有仪表板持有的私钥签名。它写明了这个人（`email`）、租户、它为之生成的那一个应用（`aud`，`<tenant>/<Service name>`），以及租户把这个人的仪表板角色映射到的 HotLoop 角色（`role`：`admin`、`operator` 或 `viewer`）。

除非配置了公钥，否则它是关闭的，配置之后其他一切仍和以前一样工作：本地账号、Cookie、Bearer 令牌、自助终端面板。

| 变量 | 图表值 | 作用 |
|---|---|---|
| `HOTLOOP_AUTH_ASSERTION_PUBLIC_KEY` | `embernetSignin.publicKey` | 仪表板的公钥，PKIX PEM，ECDSA P-256。商店在部署时填入。 |
| `HOTLOOP_AUTH_ASSERTION_AUDIENCE` | 由命名空间和发行名推算 | `<tenant>/<Service name>`。与密钥一起必填；为另一个应用或租户生成的令牌会被拒绝。 |
| `HOTLOOP_AUTH_ASSERTION_ISSUER` | `embernetSignin.issuer` | `embernet-dashboard` |
| `HOTLOOP_AUTH_ASSERTION_HEADER` | `embernetSignin.header` | `X-Embernet-Assertion` |

有效的断言会做什么：仪表板第一次为某人担保时，这个人在这里得到一个用户（以其地址命名，没有密码，所以没有可猜的东西），用户的角色每次请求都跟随仪表板发来的内容，审计轨迹会记下他们的名字。无效的断言会怎样：401，而且不会悄悄改用碰巧存在的会话 Cookie。以下情况会被拒绝：签名错误，ES256 以外的任何算法，已过期或尚未生效的令牌，有效期超过十分钟的令牌，错误的签发方，另一个应用或租户的受众，与受众不一致的租户声明，不属于我们的角色，以及不含地址的名称。

本地 admin 对仪表板放进来的人有最终决定权：停用该用户，他们就进不来；给他们一份明确的权限列表，他们就保留它。写入仍然需要 Pod 自己的写入开关，断言绝不会扩大它们。从仪表板创建的会话中退出，并不会结束它：访问在仪表板停止签名的下一个请求时结束。
