---
title: "Relay 参考"
description: "无界面的 Sparkplug B 轮询转发节点：它做什么、每一项设置、磁盘队列、设备群配置以及如何部署。"
---

:::note[包含即将推出的内容]
本页的一部分比 HotLoop core 4.34.9 更新，所以您的安装里有什么，请看[发布说明](/zh-hans/releases/)。
:::

Edge Relay 现在叫 Relay，所以产品是 HotLoop Relay。HotLoop Edge 是另一个产品，保持原样。

已经在运行的安装继续工作，下面这些以前的标识符也仍然照旧起作用：

| <span class="sr-only">详细信息</span> | 现在 | 仍然可用 |
|---|---|---|
| 镜像 | `ghcr.io/hotloop-io/hotloop-relay` | `ghcr.io/hotloop-io/hotloop-edge-relay` 是同一个镜像，包括 `:stable` |
| Helm chart | `hotloop-relay` | `hotloop-edge-relay` 仍在发布。请用该 chart 升级现有发布，这样 Pod 选择器保持不变。新安装使用 `hotloop-relay` |
| 镜像中的二进制文件 | `/relay` | `/edge-relay` 是同一个文件 |
| 环境变量 | `HOTLOOP_RELAY_DEVICES_FILE`、`HOTLOOP_RELAY_PUSHED_FILE`、`HOTLOOP_RELAY_LISTEN_ADDR`、`HOTLOOP_RELAY_UPDATE_MODE` | 新名称未设置时会读取 `HOTLOOP_EDGE_RELAY_*`。两者都设置时以新名称为准 |
| Quadlet | `deploy/quadlet/relay.container` | `edge-relay.container` 仍会安装 `edge-relay.service` 并保留卷 `edge-relay-data`。不要同时安装两个单元 |
| App Store | 卡片“HotLoop Relay”，chart `hotloop-relay`，标签 `HotLoop-Relay` | chart `hotloop-edge-relay` 仍会升级以该名称安装的应用。它的卡片标题是 HotLoop Relay。它的标签仍是 `HotLoop-Edge-Relay`，以便应用商店找到图标 |
| 配置主题 | `hotloop/edge-relay-config/<group>/<node>` | 不变。已经部署的 Gateway 和 relay 使用的就是这个主题 |

Relay 在没有数据库的盒子上，在上行链路中断期间也继续转发您的读数。从 4.6.0 起，它是自己独立运行的第二个二进制文件。它是一个轮询并转发的 Sparkplug B 边缘节点，没有数据库、Web 界面、认证和写入路径。它运行在边缘的低成本盒子或小型工业电脑上。它从那里把读到的一切转发给拥有真正数据库的完整 Gateway。发布器就是 4.5.0 新增的 Sparkplug B 发布器。

4.5.0 的说明曾说，边缘发布是在完整 Gateway 进程内开启的功能。它把 Relay 称为“还不是独立的轻量版”，而 Relay 正是那个版本。

## Relay 只链接轮询和转发所需要的东西

**一个不同的二进制文件，依赖少得多。**它不带数据库、Web 界面、认证，也没有 MCP 服务器或客户端。它没有自动化引擎，也没有实体注册表。Gateway 里没有用来关闭功能的 `HOTLOOP_RELAY_MODE` 开关。一项测试会检查这一点。只要有任何这些包经由共享的包混进来，它就会失败。

**Relay 只读取和转发，别无其他。**提供界面、接受写入或应答 MCP 工具调用，都需要有人来承担这个操作的归属。这个二进制文件有意不带这些，因为 Relay 不做任何决定，也不向人确认任何东西。

**配置来自文件，Relay 没有自己的配置 API。**设备和变量来自启动时读取的本地 JSON 文件。它们也可以来自 Gateway 经由代理推送的文件，这种文件即时生效（见[配置推送](#配置推送-480)）。Relay 上没有任何东西监听新配置。唯一的入口，是它本来就向外拨出的代理连接。

## 各部分如何配合

在内部，Relay 复用 Gateway 实际的轮询引擎，没有重新实现。worker、重连、退避和轮询循环的代码，就像在 Gateway 里的生产环境中一样，在这里原样运行。不同的是*配置和历史去往何处*。这个二进制文件转发而不存储，所以写历史什么都不做。Gateway 会发往数据库表的系统日志调用，在这里变成一行结构化日志。

轮询之后的一切，都与设置了 `HOTLOOP_EDGE_PUBLISH_ENABLED` 时 Gateway 使用的代码完全相同。它涵盖驱动、变量总线、Sparkplug 发布器和磁盘上的转发队列。这个发布器做什么，见 Edge publish 页面。它涵盖 Birth、序列号、中断期间的缓冲和重连时的重放。这里这些都没有改变，因为这个二进制文件只是到达同一个 `Offer()` 调用的另一条路。

## 在一个文件里描述您的设备和变量

```json
{
  "devices": [
    {
      "id": "press-01",
      "name": "Press 1",
      "protocol": "opcua",
      "address": "opc.tcp://press-01.local:4840",
      "enabled": true,
      "pollIntervalMs": 1000
    }
  ],
  "tags": [
    {
      "deviceId": "press-01",
      "name": "Zone1_Temp",
      "address": "ns=2;s=Zone1.Temp",
      "dataType": "float",
      "enabled": true
    }
  ]
}
```

变量接受 Gateway 的变量所接受的一切，包括 `noData`。那是一个原始值的列表，这些值表示“没有测量”（比如记录仪的 0x8005），每个带有一个原因。这样，一个死掉的通道在 Relay 和 Sparkplug 流里就读作坏值，而不是一个数字。见[无数据值](/zh-hans/iot/protocols/#无数据值)。

这个文件使用 Gateway 自己的 API 所接受的同样的 `Device` 和 `Tag` JSON 形式。同样的规则会校验它，所以设备需要已知的协议，变量需要一个存在的设备。单个文件可能犯两种数据库本来会抓住的错误，所以 Relay 会检查这两种。它们是声明了两次的设备 id，以及指向从未声明过的设备的变量。

Gateway 全部二十一个协议驱动都已编译进来：

- OPC UA、Modbus、MQTT/Sparkplug B、EtherNet/IP、S7comm、MTConnect、HTTP、BACnet/IP、CODESYS 和 SNMP。
- OPC UA PubSub、Box health、Shelly、IEC 61850、ONVIF、Bambu Lab、文本和串口协议，以及 Firmata。
- UniFi Network、UniFi Protect 和 UniFi Access。

设备文件的格式就是 Gateway 自己的格式。

### 发现 (4.18.10)

Relay 可以像 Gateway 那样监听 MQTT 代理，寻找自行宣告的设备（见 [MQTT 发现](/zh-hans/iot/mqtt-discovery/)）。它读取并转发它听到的一切，所以请在设备文件里写明代理：

```json
{
  "devices": [],
  "tags": [],
  "discovery": [
    {
      "id": "yard",
      "broker": "10.0.0.5:1883",
      "username": "hotloop",
      "password": "...",
      "prefix": "homeassistant",
      "listenOnly": true,
      "tasmota": true,
      "shelly": true
    }
  ]
}
```

`id` 为 1 到 63 个小写字母、数字和 `-`，且不能是 `embedded`。`broker`、`username`、`password`、`useTls` 和 `insecureSkipVerify` 与 Gateway 的设置、MQTT 所接受的一致，并由同一份代码检查。`prefix` 默认为 `homeassistant`，`tasmota` 和 `shelly` 默认开启。没有写明任何代理的文件，不会改变 Relay 的运行方式。

Relay 听到的内容，由 Gateway 运行的代码变成设备和变量。那段代码读取 `homeassistant/` 格式、Tasmota 自己的格式和 Shelly 的状态。它们像其他设备一样被轮询，并通过 Sparkplug 转发。设备的 id 来自代理的 id 和设备自称的身份。每次都相同（`disc-<identity>-<hash>`），所以重启的 Relay 给它的指标起同样的名字。设备在宣告后几秒钟就会出现。被撤回的设备会在 Rebirth 里从节点的 Birth 中消失。两者都不会牺牲 Sparkplug 会话或转发队列。增加或移除代理的推送文件，同样即时生效。

**它发现的任何东西都不能被布防，原因并不是某项检查。**发现所生成的每个变量都是只读的，与 Gateway 上一样。它生成的每个设备都是未被接受的，因为 Relay 上没有人能接受设备。Relay 完全没有写入路径。对已发现点位或任何点位的命令，在接近设备之前就被拒绝。测试要求一个允许写入的 Relay 去切换一台已发现的水泵。然后它检查水泵的命令主题是否保持安静。

您能够下达命令的设备，以相反的方向到达 Relay。您在 Gateway 上接受它，把您打算操作的点位布防，然后推送文件。两个设备若共享同一个身份，以及同一个代理 id 或地址，就算同一个。文件里有其中一个时，它的那一份优先。Relay 不生成已发现的那一份，所以一个设备绝不会被转发两次。

`listenOnly` 默认开启，所以 Relay 不向那个代理发布任何东西：

- 没有会让发布方重新自我宣告的 Birth 消息。
- 没有 Shelly 的 `status_update`。
- 没有 Tasmota 的电力查询。

只在变化时才说话的设备，在它说话之前读作未知。关闭 `listenOnly`，Relay 发送的就只有这些，发往 DISCOVERY.md 点名的主题。

Relay 不保存它听到的任何东西。`homeassistant/` 和 Tasmota 的配置保留在它们的代理上，所以它启动时会回来。Shelly 每当有变化就报告它的状态。自 Relay 启动以来一直安静的设备，在它说话时出现。这一点，加上没有数据库来记住已接受的设备，就是它与 Gateway 的区别。

对每个代理，`/status` 在 `discovery` 下说明它是否在监听并已连接。它还给出收到、丢弃和拒绝的消息数、其上的问题，以及生成的设备和变量。报告里不包含代理所在的位置，也不包含问题出现在哪个主题上。

### 设备文件中的凭据 (4.15.0)

Relay 的 OPC UA 驱动就是 Gateway 的。设备可以在它的 `config` 块里带上 OPC UA 的 `username` 和 `password`。任何其他协议的设备也一样：MQTT 和 HTTP 的密码、HTTP 头，以及地址里的凭据。安全选项在[原生驱动](/zh-hans/iot/protocols/#opc-ua安全与凭据)里。凭据以明文放在设备文件里，而 Relay 没有可以把它们藏在后面的 API。4.15.1 给 Gateway 增加的 API 脱敏不适用于它（见[认证与用户](/zh-hans/iot/authentication/#凭据仍是明文的地方)）。所以文件放在哪里很重要：

- **在 Helm chart 里，使用 `devicesSecret`。**chart 把值里的设备和变量渲染进一个 ConfigMap。任何能读取该命名空间里 ConfigMap 的人都能读到它，Helm 还在发布记录里保留一份副本。对带凭据的设备，请把整个设备文件以键 `devices.json` 放进一个 Secret。在 `devicesSecret` 里指定那个 Secret 的名称，它就取代 ConfigMap 被挂载，ConfigMap 则不会被创建。
- **推送的设备文件也带着它们。**用 `POST /api/fleet/{id}/config` 推送的文件，会以保留消息的方式发布到一个 MQTT 主题。代理必须使用 TLS，并限制谁能读取 `hotloop/edge-relay-config/#`。否则，任何能订阅它的人，都能读到其中的每一项凭据。Relay 把推送的文件以 `0600` 模式写在它的数据卷上。在 chart 和 Quadlet 单元里，那就是 `/data/pushed-devices.json`。所以它也在 PVC 上，而不是在 Secret 里。
- **受保护的 OPC UA 设备保留一份证书和一个信任库。**它们放在 `/data/opcua-client-pki`（`HOTLOOP_OPCUA_CLIENT_PKI_DIR`）下，与转发队列在同一个持久卷上。chart 的持久化关闭时，它是一个 emptyDir，所以每个新 Pod 都会生成新证书。每个受保护的服务器都要重新信任它（见下面的“不使用持久卷运行”）。不安全通道上的匿名设备不在乎这一点。像在 Gateway 上那样批准服务器的证书，把它从 `rejected/` 移到 `trusted/`。请在 Relay 的卷上做这件事。

## 远程命令 (4.7.0)

Relay 接受三条 Sparkplug NCMD 命令。三条都经由它本来就向外拨出的连接到达，所以不需要任何入站连接：

- **重启**（`Node Control/Reboot`）从 4.7.0 起就有。Relay 发布自己的正常 NDEATH 并退出。它的监管者把它重新拉起：Quadlet 单元的 `Restart=always`，或 Deployment 默认的 `restartPolicy: Always`。

- **更新**（`Node Control/Update`）是操作员批准 Relay 正在扣留的镜像更新。它作用于设为扣留更新的 Relay。见[更新 Relay](#更新-relay)。

Relay 自己这一侧没有任何东西决定谁可以发送这些命令。发送它们的 Gateway 侧车队管理器，见 Fleet management 页面。它也写明了代理 ACL 的要求，那才是真正的授权边界。

## 更新 Relay

Gateway 不更新 Relay，因为它没有办法进入这个盒子。Relay 无法替换它自己的容器。所以“远程更新”对两种安装方式意味着不同的东西。本页会说明是哪一种，因为平台无法兑现的承诺，比没有承诺更糟。

**每个 HotLoop 盒子都遵循同一条规则：跟随 `:stable`，绝不固定。**固定在 `4.17.0` 的 Relay，和有人安装它的那天一样旧。没有人会记得回到工厂现场去升级它。所以 Relay 跟随的镜像是 `ghcr.io/hotloop-io/hotloop-relay:stable`，每个版本都会移动这个标签。不同的是，由谁把 Relay 重启到它上面。

### 低成本盒子或小型工业电脑上的 Quadlet：它自己更新

[`deploy/quadlet`](/zh-hans/install/quadlet/) 中的单元跟随 `:stable`，并带有 Podman 自动更新所查找的标签。每台机器只需打开一次定时器：

```sh
sudo systemctl enable --now podman-auto-update.timer
```

定时器触发时，Podman 拉取 `:stable`。如果摘要变了，就用新镜像重启单元。有三件事让它可以放心不管，而且三件都已实际运行验证过：

- **无法回来的 Relay 会被放回去。**单元有一个健康检查（`/relay --healthcheck`，因为镜像里没有可以运行它的 shell 或 curl）。在它通过之前，它告诉 systemd 自己还没起来。如果新镜像始终通不过，Podman 会把前一个镜像移回 `:stable` 之下并启动它。一个无法启动的版本只让一个盒子损失几分钟，Relay 不会一直停着。在 Podman 4.9（Ubuntu 24.04）上，光有 `Notify=healthy` 做不到这一点。Podman 把它读成普通的 `true`，容器一启动就把 Relay 当作已经起来。然后，在 Relay 已经死掉时，它仍把更新报告为成功。出于这个原因，单元明确设置了 `--sdnotify=healthy`。
- **Gateway 看得到每一次更新。**Relay 在每次 Birth 里带上它的版本和镜像摘要。Gateway 的车队列表为每个 Relay 显示两者。其中一个变化时，它会往系统日志写一行。这一行给出原来是什么、现在是什么，以及两个摘要。这就是审计记录，它涵盖任何原因引起的更新，包括盒子上的操作员所做的更新。
- **更新不触碰数据。**转发队列和推送的设备文件都在数据卷上，新镜像不会触碰它。代价是 Relay 重启期间的轮询，最多几秒钟。

Relay 报告的摘要，就是 `podman image inspect --format '{{.Digest}}'` 在那个盒子上打印出来的内容。自动更新跟随的就是这个摘要。Podman 可以用不止一个摘要来认识同一个镜像，并把它们列在 `RepoDigests` 下。当镜像仓库存储的清单格式与 Podman 使用的不同时，就会这样。请在每个 Relay 上用同样的方式比较摘要，不要与镜像仓库的头信息比较。

### Quadlet，暂挂更新直到操作员批准（可选）

有些站点更愿意自己说什么时候更新，比如一条在班次中间不能闪断的产线上的 Relay。这种选择就是 `relay-hold.conf`，一个 systemd drop-in，而且它绝不是默认值。有了它，Relay 报告 `"updateMode": "approve"`，定时器是关闭的。在管理员从 Gateway 发送 `POST /api/fleet/{id}/update` 之前，什么都不会更新。然后 Relay 以状态 75 退出，systemd 用它现有的镜像重新启动它。另一个作业等它变为健康，然后运行 `podman auto-update`。如果有新镜像，它就带来新镜像，并带有同样的回滚。如果没有，Relay 就白闪了一下。这已经用一次真实的更新验证过：Relay 不受干扰地运行，更新被扣留 30 秒，然后在批准后采用。

这个扣留有两项代价需要知道：

- 定时器必须对整台机器关闭。Podman 的自动更新作用于每个带标签的容器，无法让它跳过某一个。因为别的用途必须运行它的盒子，无法扣留这个 Relay。
- Gateway 列出每个 Relay 当前运行的版本，所以批准之前，请把车队列表与 `:stable` 现在是什么做比较。批准不带镜像，因为只能告诉 Relay 更新到它自己的单元所跟随的那个。

### Helm：由你运行 `helm upgrade`

Pod 无法替换自己，Deployment 由 Helm 来改。所以 chart 没有远程更新。chart 的 `image.tag` 默认是它的 `appVersion`，也就是版本，所以：

```sh
helm repo update
helm upgrade relay hotloop/hotloop-relay --reuse-values
```

这会让 Pod 换到新版本。chart 的策略是在启动新 Pod 之前先停掉旧 Pod（`maxSurge: 0`）。转发队列是一个卷上的单写入者文件，所以新 Pod 启动时会出现一段空档。Gateway 仍会在 Relay 的下一次 Birth 里看到新版本并记录这次变化。在 Helm 下，Relay 报告它的版本，但没有镜像摘要。容器看不到自己的摘要，Kubernetes 也不会把它传下来。`Node Control/Update` 在这里什么都不做，Relay 会在日志里说明这一点，因为 Helm 就是批准。

### Relay 留给 Gateway 的部分及原因

- **签名镜像和摘要白名单。**Gateway 对一个它无法进入的盒子，两者都无法强制执行。Relay 对自己做的检查，是被攻破的 Relay 会跳过的检查。Podman 在拉取时验证签名（`policy.json`），那才是行得通的地方。这个策略由您来设置，`:stable` 像任何标签一样被信任。
- **分阶段发布。**一个盒子上的每个 Relay 都按自己的定时器跟随同一个标签。所以车队是在定时器的离散范围内更新，而不是分批次。限制坏版本的是上面的回滚。要有意分阶段，请用扣留 drop-in 扣留应该等待的站点，并按您的顺序批准它们。

## 配置推送 (4.8.0)

新的设备文件可以推送到一个单独的、非 Sparkplug 的、保留的普通 MQTT 主题。Gateway 一侧，见 Fleet management 页面的“配置推送”一节。到 4.17 为止，推送只是暂存文件，所以 Relay 要到重启才会继续轮询旧列表。这使得对 Relay 所轮询内容的每一次更改，都成了 Relay 的一次重启。重启要付出它的代理会话和它持有的每个设备会话。这样的盒子本来应该一连几个月安然不动。现在，推送一到就生效。

- **在这个 Relay 运行时推送：**字节会按启动时 `LoadDeviceFile` 应用的同样规则校验。它们保存到 `HOTLOOP_RELAY_PUSHED_FILE`，未设置时覆盖 `HOTLOOP_RELAY_DEVICES_FILE`（见下文），并即时应用。Relay 先保存。运行过却从未保存的列表，会在下次启动时悄悄退回去。
- **坏的推送会被拒绝，旧列表继续运行。**无法解析、无法校验或无法保存的推送，什么都不会改变。运行中的设备和磁盘上的文件都保持原样。无效指的是重复的设备、指向无人声明的设备的变量，或未知的协议。日志会说明原因。`/status` 的 `config.rejected` 下也一样，Gateway 的车队界面就从那里读取。
- **在 Relay 离线时推送：**在下次启动之前，没有东西来接收它。那次启动时，Relay 会等几秒钟，看有没有保留的推送，然后加载它的本地设备文件。如果有推送到达，它就直接从中启动。在那几秒之后才出现的推送，像任何其他推送一样即时生效。
- **代理每次重连都会交还保留的推送。**Relay 通过 sha256 知道它正在运行的文件，所以同样的字节再次到达，不会改变任何东西。

### 实时应用保留什么，改变什么

Relay 逐个设备地算出它正在运行的文件和新文件之间的变化。它只触碰这一部分：

- **没有变化的设备保持它的会话。**它保持与 PLC 的同一个 TCP 连接和同一个 OPC UA 订阅。它的读数没有空档。
- **有变化的设备**（它的地址、协议、轮询间隔、超时、config 块或变量）会用新定义重新连接。
- **新设备**会被连接并开始轮询。
- **被移除的设备**（或现在是 `"enabled": false` 的设备）会被断开。
- **Sparkplug 会话保持连接。**没有 NDEATH，没有重连，bdSeq 相同，转发队列也不会被触碰。代理中断期间的重新加载，会让每条缓冲的读数都留在队列里。代理恢复后，它们照常排出，与没有重新加载时一样。

在线路上，Relay 是一个 Sparkplug B 边缘节点，每个变量都是名为 `device/tag` 的节点指标。变化的是节点的指标集合。Sparkplug 只给节点一种改变它的办法，即一次新的 NBIRTH，它整个取代上一次。所以：

- **消失的指标**是被移除的设备，或被移除或被禁用的变量。它们会在一次 NDATA 里以 null 再发送一次。然后节点在没有它们的情况下重新 Birth，会话相同，bdSeq 相同，seq 回到 0。这与 `Node Control/Rebirth` 得到的 Rebirth 相同。主机可以保留新 Birth 省去的指标的最后一个值。Gateway 自己的 Sparkplug 主机正是这样做的，所以才有这个 null。有了它，您从 Relay 上拿掉的阀门，就不会带着最后一次良好读数、一直看起来很健康。
- **新的指标**在它所属设备的第一次轮询时进入一次 Birth，就像启动时每个指标那样。Birth 绝不会点名一个背后没有读数的指标。
- **转发队列里仍有的、已移除变量的读数**在队列排空时被丢弃。一行日志会统计它们的数量。节点的 Birth 不再带有那个指标。Sparkplug 没有合法的办法为 Birth 没带的指标发送读数。发送它们，就意味着一个没有任何主机被告知过的别名。

手工编辑本地设备文件仍然需要重启。Relay 在启动时和推送被清除时读取它，不监视它。在 chart 下，更改 `devices` 的 `helm upgrade` 本来就会这样。

### 推送的文件放在哪里，以及哪个文件优先

两种受支持的安装都以只读方式挂载本地设备文件。chart 从 ConfigMap（或 Secret）挂载，Quadlet 单元用 `:ro` 绑定挂载。两者也都运行在只读根文件系统上。到 4.16.0 为止，Relay 把推送写在那个文件的旁边。在任一种安装上，这都意味着每一次推送都会以下面的错误失败：

```
a pushed config was rejected; keeping the current one and continuing to run
error="write /etc/relay/devices.json.tmp: open /etc/relay/devices.json.tmp: read-only file system"
```

而 Relay 继续轮询旧列表，尽管 Gateway 说了 `config pushed`，重启也通过了。修复给了推送它自己的位置：

- **`HOTLOOP_RELAY_PUSHED_FILE`** 是写入推送的地方。chart 把它设为 PVC 上的 `/data/pushed-devices.json`（values.yaml 里的 `pushedDevicesFile`）。Quadlet 单元在它的命名数据卷上设置同样的路径。两者都比容器活得久，PVC 比重新调度活得久，这是有意的。emptyDir 也可写，但 Pod 一迁移它就没了。一个在节点排空后悄悄退回旧设备列表的 Relay，有着同样的缺陷，只是需要更多步骤。
- **推送的文件优先。**启动时，Relay 如果存在推送的文件，就加载它，否则加载本地文件。这在重启之后、重新调度之后依然成立。在代理丢掉保留的推送之后也成立（没有持久化的 Mosquitto 重启）。在更改 `devices` 或 `tags` 的 `helm upgrade` 之后也成立。推送是更新的、有意的更改。代理无论如何都会在下次启动时把保留的副本原样交还。让本地文件优先，只能维持一次重启。日志的头几行会说明它从哪个文件启动。推送读作 `booting from the pushed device file; the local one is ignored until the push is cleared`。
- **回到本地文件**（chart 的 `devices`，或 Quadlet 下的 `/etc/relay/devices.json`）就是在 Gateway 上执行 `DELETE /api/fleet/{id}/config`。删除会清除代理上保留的推送，所以之后的启动不会应用它。当时已连接的 Relay 会加载它的本地文件，并删除它推送的文件。它记录 `the config push was cleared; the local device file takes over`。它即时应用本地文件，就像应用推送那样。如果本地文件无法加载，Relay 会让推送的文件继续运行，并留在磁盘上。它在日志和 `/status` 里这样说明。先删除，会留下一个在下次重启时从损坏文件启动的 Relay。请修好本地文件，再发送一次删除。请在 Relay **在线**时进行，因为清除不会被保留。当时离线的 Relay 永远不会听到它，并保留它推送的文件。请把它拉起来，再发送一次删除，重复是安全的。
- 存在但无法加载的推送文件，会被记为错误。这发生在磁盘故障，或规则更严格的后续版本时。Relay 从本地文件启动并保持运行。
- 未设置 `HOTLOOP_RELAY_PUSHED_FILE` 时，推送会覆盖 `HOTLOOP_RELAY_DEVICES_FILE` 本身，这是 4.8.0 的行为。它只适合带有可写设备文件的裸二进制文件。此时没有单独的副本供清除来丢弃。

如果推送“没生效”，请先看 Relay 的日志。它会说明它从哪个文件启动，或者说明推送为什么被拒绝。

## 通过 HTTP 读取 Relay 的健康状况

Relay 应答两个端点，两者都不需要认证，都是只读的：

- `GET /healthz` 说明进程在运行，仅此而已。设备断开，并不意味着这个进程不健康。
- `GET /status` 是 Relay 正在做什么的快照。它是监控界面，不是 Gateway 的 Glass 界面的缩小副本。它不带变量值、设备地址和配置。

`/status` 快照会告诉您：

- 按连接状态统计的设备数、变量数、转发队列的深度，以及编译进去的协议列表。
- `uplink`，说明代理是否已连接，重放是否在运行。它还说明转发队列里有什么、在磁盘上多重，以及在上限处丢弃了多少。见 Edge publish 页面的“上行链路中断时”。
- `version`、`imageDigest` 和 `updateMode`，说明它是哪个构建，以及它是否扣留更新。
- `config`，说明正在运行哪个设备文件：`source`（`local` 或 `pushed`）、`path`、它的 sha256 `digest`、`appliedAt` 和 `rejected`。`rejected` 字段是 Relay 最后拒绝的文件及原因，直到其后的推送生效为止。
- `discovery`，在文件指明了代理时出现。它说明每个代理的状况以及发现了多少设备（见[发现](#发现-41810)）。

`/status` 报告摘要而不是文件，这样 Gateway 就能把它与自己推送的内容比对。文件里的地址和凭据绝不会通过不需要认证的端口发出。

两个端点前面都没有认证。Relay 没有用户数据库、会话存储，也没有可以据以建立它们的身份系统。对两个不暴露任何敏感内容的端点，一个共享令牌只是作秀，不是安全。请把 Relay 运行在设备本身所处的网络边界之后。Gateway 自己的 `auth.insecure` 模式，对在受信任代理之后的部署，记录的也是同样的期望。

## 配置

| 变量 | 默认值 | <span class="sr-only">详情</span> |
|---|---|---|
| `HOTLOOP_RELAY_DEVICES_FILE` | 无 | 必需。上述设备文件的路径 |
| `HOTLOOP_RELAY_PUSHED_FILE` | 未设置 | 推送的设备文件保存的位置，只要它存在就优先于上面的文件。必须可写且持久；图表和 Quadlet 单元使用 `/data/pushed-devices.json`。见[推送的文件放在哪里](#推送的文件放在哪里以及哪个文件优先) |
| `HOTLOOP_RELAY_LISTEN_ADDR` | `:8081` | `/healthz` 和 `/status` 服务器 |
| `HOTLOOP_RELAY_UPDATE_MODE` | `auto` | `auto` 把更新交给守护者，并忽略来自 Gateway 的批准；`approve` 暂挂更新直到批准到达。见[更新 Relay](#更新-relay) |
| `HOTLOOP_IMAGE_DIGEST` | 未设置 | 这个 Relay 所运行镜像的摘要，由它的守护者得知。Quadlet 单元在每次启动前设置它。会在 `/status` 和每个 Birth 中报告；为空也没关系 |
| `HOTLOOP_LOG_LEVEL` | `info` | |
| `HOTLOOP_POLL_INTERVAL` | `5s` | 默认轮询间隔；设备自己的 `pollIntervalMs` 会覆盖它 |
| `HOTLOOP_MIN_POLL_INTERVAL` | `100ms` | 对每个设备强制执行的下限，不论它自己的设置如何 |
| `HOTLOOP_POLL_TIMEOUT` | `10s` | 默认的单次轮询超时；设备自己的 `timeoutMs` 会覆盖它 |
| `HOTLOOP_MAX_CONCURRENT_POLLS` | `32` | 可同时处于轮询中的设备 |
| `HOTLOOP_RECONNECT_MIN` / `HOTLOOP_RECONNECT_MAX` | `1s` / `60s` | 重连尝试之间的退避上下限，带随机抖动 |
| `HOTLOOP_RING_SIZE` | `120` | 为 `/status` 附近的诊断为每个变量保留的采样数 |
| `HOTLOOP_OPCUA_CLIENT_PKI_DIR` | `/data/opcua-client-pki` | OPC UA 驱动的证书，及其 `trusted/` 和 `rejected/` 存储；设备自己的 `pkiDir` 会覆盖它。只有启用安全的 OPC UA 设备会用到它 |

变量名和默认值与 Gateway 自己的 `RuntimeConfig` 相同。同样的设置以 Helm 值表示，见 k3s 和 Helm 页面里它的“Polling”一节。两个二进制文件通过同一个 `config.LoadRuntimeConfig()` 函数加载这份配置，所以不存在可能产生分歧的两份副本。

Edge publish 页面记录的每个 `HOTLOOP_EDGE_PUBLISH_*` 变量也都适用，只有一处不同。`HOTLOOP_EDGE_PUBLISH_ENABLED` 被忽略，转发始终开启，因为发布它所读取的内容，就是这个二进制文件存在的全部目的。它不像在 Gateway 上那样是需要主动选择的功能。

## 已运行的对象

HotLoop 已经在真实设备和真实服务器上运行过，并于 2026-11-17 在真实硬件上运行过。

## 用 Helm 或 Quadlet 部署

支持两条路径，都是容器，启动 Relay，并在启动它的 shell 消失之后继续运行它：

- **`charts/hotloop-relay`** 是 k3s 的 Helm chart，与 Gateway 自己的 chart（`charts/hotloop`）分开。Relay 是一个真正不同的产物。它常常运行在与它转发到的 Gateway 不同的、更小的集群里。您在 `values.yaml` 里声明设备和变量，chart 把它们渲染进一个 ConfigMap。转发队列放在一个小 PVC 上（在关掉它之前，请看下面的“不使用持久卷运行”）。
- **`deploy/quadlet`** 是一个 Podman Quadlet 单元。它适合 k3s 集群之外的低成本盒子或小型工业电脑。Quadlet 把容器变成真正的 systemd 服务，开机启动，失败时重启，并把日志写入 journald。安装步骤见那个目录自己的 README。

两者使用同一个镜像和上面记录的同一组环境变量。

每个版本从 4.16.0 起都会同时发布两者。镜像是 `ghcr.io/hotloop-io/hotloop-relay`：

- 标签：版本号，加上 `major.minor`、`major`、`latest` 和 `stable`。Quadlet 单元跟随 `stable`（见[更新 Relay](#更新-relay)）。
- 架构：amd64 和 arm64，另外从 4.17.0 之后的第一个版本起有 32 位 arm（arm/v7）。安装 32 位操作系统的盒子，正是 Relay 最终落脚的盒子。

chart 与 Gateway 的 chart 在同一个 Helm 仓库里：

```sh
helm repo add hotloop https://hotloop.io/hotloop/
helm install relay hotloop/hotloop-relay \
  --namespace hotloop --create-namespace \
  --set edgePublish.broker=tcp://gateway.example.local:1883 \
  --set edgePublish.group=Plant1
```

### 不使用持久卷运行

`persistence.enabled=false` 让您得到一个不带 PVC 运行的 Relay。在 4.16.0 上，它连运行都不行。`/data` 下什么都没有挂载，根又是只读的。Relay 在启动时死于 `open forward queue at /data/forward.db: no such file or directory`。现在 `/data` 是一个 emptyDir，以 `persistence.size` 为上限，Relay 写的一切都落在那里。

emptyDir 的寿命与 Pod 相同。同一个 Pod 里的容器重启会保留它，新 Pod 不会。节点排空、节点故障、驱逐或 `kubectl delete pod` 时，您会得到新 Pod。任何会滚动 Deployment 的 `helm upgrade` 也一样。每一次，您都会失去：

- **转发队列。** 代理宕机期间缓冲的每一条读数都没了，而 Gateway 一侧没有任何东西知道它缺失。
- **推送的设备文件。**Relay 不声不响地再次从 chart 的 `devices` 启动。这会持续到 Gateway 再次推送，或代理重放保留的推送。这正是 PVC 要防止的故障，关掉它就等于主动回到这个故障里。
- **OPC UA 客户端证书和信任库。** 每台启用安全的服务器都要信任新证书，操作员也必须重新批准每台服务器的证书。

无界队列（`queueMaxBytes: 0`，默认是 64 MiB）在足够长的中断里会填满上限。那会导致 Pod 被驱逐，三样东西一起丢失。这仍然比在节点上其他一切之下把节点磁盘填满要好。持久化关闭时，安装说明会打印一条警告。这适合试用。对于读数重要的 Relay，请给它 PVC。

### 来自 EmberNET App Store

商店把 Relay 列为 HotLoop Relay，每个节点一个。商店部署交给 chart 三样东西。它们是显示名称（发布名）、节点选择器和租户标签。商店没有表单去询问其他任何东西。Relay 没有代理和 Sparkplug 组就无法运行。所以 Relay 的商店部署停在渲染这一步。helm-install 作业日志里的错误会点名缺少什么，并打印修复它的确切命令。

chart 没有默认代理，因为没有哪个代理对每个工厂都成立。指向一个编造地址的 Relay 看起来像是部署好了，实际上什么都不转发。Relay 也无法等待推送的设备文件。推送通过它尚未建立的代理连接到达。

修复方法是把这两个值写进商店写入的内容里，安装会自行重试：

```sh
# a node on the local cluster: add them under spec.valuesContent
kubectl -n default edit helmchart hotloop-relay-<node>

# a tenant on its own cluster (Fleet): add them under spec.helm.values
kubectl -n fleet-default edit helmop hotloop-relay-<node>
```

```yaml
edgePublish:
  broker: tcp://<gateway-or-broker>:1883
  group: <sparkplug group id>
```

启动之后，它以商店给的名称显示在 Running Apps 里。它带有 HotLoop 图标，范围限于部署它的租户，没有 LAUNCH 按钮。chart 给它打上 `embernet.ai/gui-type: none` 标签。`/healthz` 和 `/status` 是给探针和操作员的 curl 用的，不是 iframe 里的页面。

Relay 和 Gateway 共用一个版本号。除非两个 chart 都带有这个标签的版本，否则版本不会开始发布。Relay 的 Quadlet 单元也必须跟随 `:stable`。所以无论 Relay 自己的代码有没有变化，它每个版本都会得到一个新版本号。您只需要问一个号码，也不会有 Relay chart 指向一个没人推送的 Relay 镜像。
