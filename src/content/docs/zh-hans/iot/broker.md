---
title: "内置 MQTT broker"
description: "与主程序在同一进程中的 broker，一台小设备就能是完整安装，包括监听器、账户和启用它的设置。"
---

:::note[也涵盖即将推出的内容]
本页也涉及一些比最新版本 HotLoop core 4.33.1 更新的内容，其中一部分可能不在您已安装的版本里。具体改了什么，请看[发布说明](/zh-hans/releases/)。
:::

小型安装不该为了 MQTT 再多买一台设备。所以从 4.11.0 起，HotLoop 在同一个进程里运行自己的 MQTT 代理。它在二进制和 Helm chart 里都默认开启（`HOTLOOP_BROKER_ENABLED`），监听 :1883。

Helm chart 的 Service 始终发布 1883，开启 TLS 时还发布 8883。端口由 `broker.service.port` 和 `broker.tls.service.port` 控制，二者都指向容器的命名端口。您的节点上已经有代理占用 1883 了吗？设置 `broker.port`，让 Pod 监听别的端口。它仍然可以通过 `<release>-broker:1883` 访问。

如果另一个代理占着端口，内置代理会保持空闲，并在日志里说明。HotLoop 照常启动。把 `HOTLOOP_BROKER_LISTEN_ADDR` 设成一个空闲地址，或者关掉它。您自己指定、却无法绑定的端口仍然是错误。已经在跑 Mosquitto 或 EMQX 的部署，没有什么需要把它指向的地方。在现有代理旁再凭空造出第二个代理，并不是安全的默认做法。

## 为什么 HotLoop 自己运行代理

边缘发布和设备群管理都通过 `BrokerAddress` 向外连接到一个 MQTT 代理。边缘发布是 Gateway 充当 Sparkplug 边缘节点，设备群管理则跟踪已注册的 relay。两者自己都从未运行过代理，部署里已经有代理时这没有问题，它可以是现有的 Mosquitto 实例，也可以是出于别的原因与 HotLoop 并排运行的代理。但只有这一种选择不行。HotLoop 的存在，就是为了减少工厂现场所依赖的活动部件。仅仅为一台 Gateway 的 Sparkplug 枢纽再加一套基础设施，等于从后门把一个活动部件又请了回来。

设置 `HOTLOOP_BROKER_ENABLED=true` 后，同一个进程会在自己的地址上监听 MQTT 连接。把边缘发布、设备群管理或外部 relay 的 `HOTLOOP_EDGE_PUBLISH_BROKER` 改为指向 `localhost:1883`。在集群内，则使用 Gateway 自己的 Service 地址。

## 在内置代理和专用代理之间选择

**适合使用内置代理**的情形：一台 Gateway、少量 relay，以及内置代理能吃下的流量。它与历史库、报警引擎和 HTTP API 共用一个进程。这正是整个项目瞄准的常见场景：一座工厂，一台设备，基础设施降到最少。

需要真正的规模时，**请使用专用代理**。这意味着多个相互独立的 Sparkplug 主机应用、很高的扇出、站点之间的桥接、集群或水平扩展；也意味着代理自带的运维工具：详细指标、动态 ACL、插件生态。运行 Mosquitto、EMQX 或其他专用代理，并像其他部署一样，把 Gateway 自己的 `EdgePublishConfig` 和 `FleetConfig` 指向它。内置代理是为那些否则根本没有代理的部署准备的。

## 登录，以及每个登录能访问什么

有三种登录可以接入，它们并不相同。

**在 HotLoop 中创建的登录**（Settings、MQTT，或 [HTTP API](/zh-hans/iot/api/) 中的 `/api/broker/logins`）带有规则：该登录可以发布的主题和可以订阅的主题。规则中的 `%u` 是登录自己的名称，`%p` 是发现前缀。它们从一个配置文件开始，之后可以由您编辑：

| 配置文件 | 发布 | 订阅 | 适用于 |
|---|---|---|---|
| `shelly` | `%u/#`, `shellies/announce` | `%u/#`, `shellies/command`, `%p/status` | Shelly Gen2 或更新的型号，登录名按其 MQTT 主题前缀命名 |
| `esphome` | `%u/#`, `%p/+/%u/+/config`, `esphome/discover/%u` | `%u/#`, `%p/status`, `esphome/discover` | ESPHome 节点，登录名按节点命名 |
| `tasmota` | `tele/%u/#`, `stat/%u/#`, `tasmota/discovery/+/config`, `tasmota/discovery/+/sensors` | `cmnd/%u/#`, `cmnd/tasmotas/#` | Tasmota 设备，登录名按其主题命名 |
| `zigbee2mqtt` | `%u/#`, `%p/#` | `%u/#`, `%p/status` | Zigbee2MQTT 桥接，登录名按其基础主题命名 |
| `integration` | 无 | `#` | 仪表板、历史库，或使用 MQTT Explorer 的您 |
| `full` | `#` | `#` | 任何用途，整个工厂 |

把 Shelly 的登录名取成它的主题前缀，它就会以自己的名义宣告和上报。它不能发布到 `cmnd/boiler/POWER`，不能以别人的名义宣告设备，也不能订阅 `#` 去读取整座工厂。代理会检查每一次发布、每一次订阅和每一条外发消息，所以再巧妙的通配符也撑不开一条规则。客户端连接时，它还会检查 last will。代理库发布 will 时不会询问任何人。因此，如果某个登录的 will 指向一个它无权发布的地方，这个登录就进不来。否则，一个廉价插座会在锅炉上留下一条 retained 的 `ON`，再自己拔掉自己的电源线。

对登录的更改会在该客户端的下一个数据包生效。收窄它，已连接的设备会立刻失去那些主题。删除它，仍挂在上面的客户端什么也做不了，也无法再次连接。密码以 bcrypt 哈希存放在 `broker_logins` 中，每次备份都包含它，API 从不返回这两者。

Zigbee2MQTT 是个特例。一个网桥会宣告它无线网络里的每台设备，所以它的配置文件可以在前缀之下的任何位置发布。这是网桥的职责，也是 Discovered 画面会显示谁宣告了什么的原因。

**`HOTLOOP_BROKER_USERS`** 是旧的 `user:password` 配对列表。只有第一个冒号起分隔作用，所以密码里可以含有冒号。每一条都可以在所有主题上做任何事，和 4.16、4.17 完全一样，因为没有人愿意升级到一座 Sparkplug 流量突然撞上一条自己从未写过的 ACL 的工厂。这也让每个这样的登录都成了通向整座工厂的钥匙。请把设备迁到在 HotLoop 中创建的登录，环境变量里的登录只留给确实需要全部权限的对象：设备群、relay、边缘发布者。HotLoop 以恒定时间校验它们，并拒绝密码错误的用户名。

**匿名**允许任何能连到端口的人做任何事。对应设置是 `HOTLOOP_BROKER_ALLOW_ANONYMOUS`，默认 `false`。您按部署逐个开启，用于可信的局域网或测试环境。HotLoop 从不自行判定这样没问题，开启期间 Discovered 画面会用红色提示。对发送用户名的客户端，它什么也不放宽：错误的密码依然是错误的密码。

没有 `HOTLOOP_BROKER_USERS` 且关闭匿名的 broker 也能正常启动。在有人于 HotLoop 中创建登录之前，唯一能连接的就是 HotLoop 自己。

其他代理执行各自的 ACL，这与[设备群管理](/zh-hans/gateway/fleet/)划出的界线相同。在 Mosquitto 或 EMQX 上，[MQTT 发现](/zh-hans/iot/mqtt-discovery/)里有一份给 HotLoop 自身登录用的 ACL。

## 用 HotLoop 自己的登录在代理上发现设备

代理开启后，HotLoop 会在上面监听自行宣告的设备（见 [MQTT 发现](/zh-hans/iot/mqtt-discovery/)）。代理会记下每条发现配置是由哪个登录和哪个客户端发布的，Discovered 画面会显示出来。如果某台设备是从一个登录接受的、却由另一个登录来宣告，它会被扣下，等人来处理。日志里会有一条警告：“Kitchen re-announced by login garage-node; it was accepted from kitchen-node”。要么有人把设备迁到了新的登录，要么某个登录在冒充不属于它的设备，由人来判断是哪一种。

在这个代理上，HotLoop 自己的客户端是发现监听器，以及被发现设备的驱动。它使用代理每次启动时创建、只保存在内存里的登录来接入，可以做任何事。它没有任何需要配置的东西，磁盘上没有，备份里也没有。每次重启之后，它都是一个不同的登录。

## 用 TLS 加密代理连接

代理开启后，未加密的 TCP 监听（`HOTLOOP_BROKER_LISTEN_ADDR`，默认 `:1883`）始终可用。设置 `HOTLOOP_BROKER_TLS_ENABLED=true` 可以再加一个独立的监听。把 `HOTLOOP_BROKER_TLS_CERT_FILE` 和 `HOTLOOP_BROKER_TLS_KEY_FILE` 指向它的证书和密钥。监听地址是 `HOTLOOP_BROKER_TLS_LISTEN_ADDR`，默认 `:8883`。开启 TLS 后两个监听同时运行，没有任何东西会关掉明文那个。想只允许 TLS，请在网络层强制，用 NetworkPolicy 或防火墙规则。更大范围的网络暴露，chart 同样交给 `networkPolicy.ingress` 处理。

只接受明文凭据的代理，和这样做的 SMTP 通道有同样的问题。在这里问题更直接，因为索要密码的正是这个进程。TLS 监听是第二个独立的套接字。Mosquitto、EMQX 和大多数 MQTT 代理，都用同样的方式在明文端口旁再开一个 TLS 端口。这也适合 MQTT，因为它没有自己被广泛实现的带内升级机制。

HotLoop 不会自己生成证书，无论自签名还是别的类型，因为下游不会信任它自己编出来的证书。请提供一份真实的证书，来自内部 CA、`cert-manager` 或任何其他来源。

## 无需重启即可关闭和开启代理

管理员在 Settings、Built-in services 里关闭或重新开启代理。MCP 的 `save_settings` 通过 `ui.brokerEnabled`（true 或 false）也能做同样的事。关闭会关掉 MQTT 端口并断开所有客户端；经由代理接入的设备会读成 bad，并提示它们的代理没有在这里运行。开启则用一个新的内部登录重新打开端口，发现功能重新监听，这些设备无需重启就会重连。在 HotLoop 中创建的登录会保留。这个选择保存在数据库中，优先于 `HOTLOOP_BROKER_ENABLED`，重启和升级后依然有效。这个变量只是从未做过选择的安装的默认值。该条目会显示代理是否在运行；如果已开启却没有运行，会说明原因，比如设备上的另一个代理占用了它的端口。每一次更改都会连同操作人一起记入系统日志。

## 控制代理的设置

| 变量 | 默认值 | <span class="sr-only">详情</span> |
|---|---|---|
| `HOTLOOP_BROKER_ENABLED` | `true` | 在二进制和图表中开启；`false` 关闭代理。在设置中做出的选择优先 |
| `HOTLOOP_BROKER_LISTEN_ADDR` | `:1883` | 明文 TCP 监听器 |
| `HOTLOOP_BROKER_TLS_ENABLED` | `false` | 增加第二个独立的 TLS 监听器 |
| `HOTLOOP_BROKER_TLS_LISTEN_ADDR` | `:8883` | 仅在启用 TLS 时使用 |
| `HOTLOOP_BROKER_TLS_CERT_FILE` / `_KEY_FILE` | n/a | 启用 TLS 时必填 |
| `HOTLOOP_BROKER_ALLOW_ANONYMOUS` | `false` | 按部署选择启用；切勿默认设置 |
| `HOTLOOP_BROKER_USERS` | 无 | `user:password,user2:password2`。每一个都可以做任何事；见上文。带规则的登录在 HotLoop 中创建 |
| `HOTLOOP_BROKER_DISCOVERY` | `true` | 监听自我宣告的设备；参见 [MQTT 发现](/zh-hans/iot/mqtt-discovery/) |
| `HOTLOOP_BROKER_DISCOVERY_PREFIX` | `homeassistant` | 宣告所使用的主题前缀 |

## 已运行的对象

HotLoop 已经在真实设备和真实服务器上运行过，并于 2026-11-17 在真实硬件上运行过。
