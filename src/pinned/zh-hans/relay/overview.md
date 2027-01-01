---
title: "HotLoop Relay：补上上行中断"
description: "用一台小设备轮询您的机器，通过 Sparkplug B 转发每个读数，上行断开时排队到磁盘，无需运行数据库。"
sidebar:
  label: "概览"
---

凌晨 3 点断掉的上行，绝不该在您的历史里留下空洞。HotLoop Relay 是补上这个空洞的无界面节点。它放在机器旁边的低成本设备或小型工业 PC 上。它用与 Gateway 相同的驱动轮询机器，再通过 Sparkplug B 把每个读数转发给拥有真正数据库的 Gateway。上行一断，Relay 就排队到磁盘，链路恢复后重放。只要中断能装进队列，上游的历史库就能收到补齐的中断时段。队列默认上限为 64 MiB。Relay 不链接数据库、Web 服务器、自动化引擎和实体注册表，并且有一项测试检查二进制文件的依赖。

当前版本是 {{hotloop}}。镜像是 `ghcr.io/hotloop-io/hotloop-relay:{{hotloop}}`，为 amd64、arm64 和 arm/v7 构建，约 20 MB，无需登录即可拉取。低成本的 32 位 ARM 设备或 32 位 Debian 安装，正是 Relay 最终落脚的设备。chart 是来自 `https://hotloop.io/hotloop` 的 `hotloop-relay`。4.16.0 是第一个发布它的版本，arm/v7 随 4.18.10 到来。

Relay 与 Gateway 共用一个版本号。除非两个 chart 都带有标签的版本，否则发布不会出去。Quadlet 单元也必须跟随 `:stable`。所以无论代码是否改变，Relay 在每次发布都会得到新版本。您只需问一个版本号，Relay 的 chart 也绝不会指向没人推送过的镜像。[安装 HotLoop Relay](/zh-hans/relay/install/)。

在升级 Relay？[从 4.18.10 升级](/zh-hans/gateway/upgrading/#quadlet-和-relay)有 Relay 的部分。

## Relay 只链接轮询和转发所需的东西

Relay 是独立的二进制文件，而不是关掉选项的缩小版 Gateway。它从不链接数据库、Web 界面及其认证、自动化引擎、实体注册表或 MCP。测试 `TestEdgeRelayDoesNotImportGatewayOnlyPackages` 向 `go list -deps` 询问二进制文件链接了什么，只要其中任何一个通过共享包混进来就会失败。Gateway 里没有藏着 Relay 模式。模式是一个开关，无人看管的设备上一个错误的环境变量就可能拨动开关。从未被链接的包，无法被打开。

写入、画面和代理的回答，都需要一个已登录的人来归属这个操作。Relay 没有用户，所以它只读取和转发，这就是它的全部工作。

配置来自设备上的一个 JSON 文件，里面有设备和变量。Gateway 还能通过 Relay 本来就向外拨出的代理连接推送一个设备文件。这次推送实时生效。Relay 从不监听来自网络的新配置。

## 用一台小设备完成轮询、转发和扛住中断

- **轮询**用 Gateway 自己的引擎。也就是同样的 worker、同样的重连和退避，以及 Gateway 的全部二十个驱动，从 OPC UA 和 Modbus 到 BACnet/IP、CODESYS、SNMP 和 UniFi 系列。从 4.18.10 起，它还监听您在设备文件中指明的 MQTT 代理，读取其中自行宣告的设备（ESPHome、Zigbee2MQTT、Tasmota、Shelly）。它发现的任何东西都不能被布防，因为 Relay 完全没有写入路径。从 4.17.0 起，它也轮询 UniFi 控制台，只读。它读取设备文件声明的变量和各网络的客户端数量，没有 OT 监控。在 Gateway 里修复的驱动缺陷，在这里也已修复。
- **转发**以 Sparkplug B 边缘节点的身份，按规范使用 birth、序号和 death，所以一次重连只会宣告节点一次。
- **链路断了也能扛住。** 读数排入磁盘上的一个文件。代理恢复后，队列先排空，然后才有实时读数发出，最旧的先走。每个重放的读数都带有 `is_historical`，所以上游的主机绝不会把重放当成变量的当前值。投递至少一次，所以消费它的一方要能容忍重放过程中崩溃后的重复。
- **按您的中断时长确定队列大小。** 默认上限是 64 MiB，约 248,000 个读数，按每秒 2,000 个读数约为两分钟。请按您自己的速率估算。变量名较短时，一个读数约占 240 字节，这是在 Edge 4.21.1 中同一队列上测得的。超过上限后，最旧的读数会被丢弃并计数。设为 `0` 表示不设上限，足够长的中断会把卷填满。设置方法见[安装](/zh-hans/relay/install/)。
- **在 8081 端口提供两个只读端点**，让监控无需登录就能看到设备：`/healthz`（进程在运行）和 `/status`（按连接状态的设备数、变量数、队列深度、已编译的协议、代理连接、版本、镜像摘要、更新模式，以及哪个设备文件在运行、哪个被拒绝）。它们不返回变量值、地址或配置。两者都不需要认证。没有可挂登录的用户数据库，一个共享令牌也增加不了真正的保护。请把它们放在与设备相同的边界之内。
- **接受 Gateway 的指令。** 通过 API 或 MCP，在 Gateway 的设备群管理里登记一台 Relay。Gateway 通过它的 birth 和 death 来跟踪它。它可以发送 rebirth、重启、新的设备文件，或对它暂存的更新的批准。推送的设备文件实时生效，无需重启。重启是单独的命令。它会断开 Relay 的代理会话和它持有的每个设备会话，而一台要运行数月的设备不该为了接受一个配置变更而这样做。

## 谁能指挥它

Gateway 在它的 API 上检查权限。`fleet.rebirth` 涵盖 rebirth，`fleet.restart`、`fleet.update` 和 `fleet.config` 涵盖重启、更新批准和推送，全部仅限管理员。之后命令经由代理传送。任何能向 Relay 的 Sparkplug NCMD 主题或 `hotloop/edge-relay-config/#` 发布的人，都能做 Gateway 所做的一切。

所以请锁紧代理。它的 ACL 只允许 Gateway 自己的凭据发布 NCMD 和配置主题。在推送带有密码的设备文件之前，先给代理启用 TLS。推送以 retained 方式发布，所以任何能订阅该主题的人，都能读到文件里的每一项凭据。

## 已对真实代理和真实设备验证

Relay 已对照真实的 Mosquitto 代理端到端运行。一个读数穿过整个二进制文件，以取值正确的 Sparkplug B NDATA 到达普通的 MQTT 订阅方。设备群命令和配置推送已对照真实代理运行，包括在 Relay 启动之前就已 retained 的推送。

实时应用已对照真实的 Modbus TCP 和 OPC UA 设备运行。一次推送添加一台设备、移除一台、修改另一台，并让第四台保持不动。没有变化的设备看不到 NDEATH，也不会掉会话。在代理被切断期间应用的变更，事后会排空整个队列，即使读数不断堆积。

更新也运行过了。这包括 Quadlet 单元的回滚和可选的暂缓，一次真实的更新在 Relay 不受干扰地运行时被暂缓，然后经批准后被采用。在 Podman 4.9 上，单元自己设置 `--sdnotify=healthy`，所以失败的更新绝不会被报告为成功。

这个二进制文件已在裸机上运行过（2026-11-17）。它的 OPC UA、Modbus、EtherNet/IP 和 S7comm 驱动，与 Gateway 运行的是同一份代码。

安装 HotLoop Relay，您下一次上行中断留下的将是补齐的记录，而不是空洞：[把它安装到机器旁边的设备上](/zh-hans/relay/install/)。在工厂里运行它？[在企业中使用 HotLoop](/zh-hans/business/)涵盖许可和联系我们的方式。

## 在 HotLoop Source License 下免费使用 Relay

Relay 和每个 HotLoop 产品一样，使用 HotLoop Source License Agreement 1.0。根据 HotLoop Source License Agreement 1.0，它可免费使用且源码可用。每个版本在发布四年后转为 AGPL-3.0 或更高版本。家庭使用免费，学校、非营利组织和政府机构为自身运营使用也免费。全文见[许可页面](/zh-hans/license/)。
