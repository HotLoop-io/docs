---
title: "HotLoop Relay：补上上行中断"
description: "用一台小设备轮询您的机器，通过 Sparkplug B 转发每个读数，上行断开时排队到磁盘，无需运行数据库。"
sidebar:
  label: "概览"
---

凌晨三点掉线的上行链路，绝不该在您的历史里留下空洞。HotLoop Relay 是负责补上它的无头节点。它运行在机器旁边的低成本盒子或小型工业电脑上。它用 Gateway 自己的驱动轮询机器。然后它把每条读数通过 Sparkplug B 转发给拥有真正数据库的 Gateway。上行链路断开时，Relay 把数据排队存到磁盘，链路恢复后重放。只要中断能装进队列，上游的历史库就会得到补齐的中断时段。队列默认上限是 64 MiB。Relay 不链接数据库、Web 服务器、自动化引擎和实体注册表。一项测试会检查二进制文件的依赖。

当前版本是 {{hotloop}}。镜像是 `ghcr.io/hotloop-io/hotloop-relay:{{hotloop}}`，为 amd64、arm64 和 arm/v7 构建，约 20 MB，无需登录即可拉取。低成本的 32 位 ARM 盒子或 32 位 Debian 安装，正是 Relay 最终落脚的地方。chart 是来自 `https://hotloop.io/hotloop` 的 `hotloop-relay`。4.16.0 是第一个发布它的版本，arm/v7 随 4.18.10 到来。

Relay 与 Gateway 共用一个版本号。除非两个 chart 都带有标签的版本，否则发布不会出去。Quadlet 单元也必须跟随 `:stable`。所以无论代码是否改变，Relay 在每次发布都会得到新版本。您只需问一个版本号，Relay 的 chart 也绝不会指向没人推送过的镜像。[安装 HotLoop Relay](/zh-hans/relay/install/)。

在升级 Relay？[从 4.18.10 升级](/zh-hans/gateway/upgrading/#quadlet-和-relay)有 Relay 的部分。

## Relay 只链接轮询和转发所需的东西

Relay 是独立的二进制文件，不是关掉选项的缩小版 Gateway。它从不链接数据库、Web 界面及其认证、自动化引擎、实体注册表或 MCP。每次构建都会检查，所以这些包不会经由共享的包混进来。Gateway 里没有藏着 Relay 模式。模式就是开关，无人看管的盒子上一个错误的环境变量就可能拨动开关。从未链接进来的包，无法被打开。

写入、画面和代理的回答，都需要一个已登录的人来归属这个操作。Relay 没有用户，所以它只读取和转发，这就是它的全部工作。

配置来自设备上的一个 JSON 文件，里面有设备和变量。Gateway 还能通过 Relay 本来就向外拨出的代理连接推送一个设备文件。这次推送实时生效。Relay 从不监听来自网络的新配置。

## 用一台小设备完成轮询、转发和扛住中断

- **轮询**用 Gateway 自己的引擎。也就是同样的 worker，同样的重连和退避。这也意味着 Gateway 全部二十一个驱动，从 OPC UA 和 Modbus 到 BACnet/IP、CODESYS、SNMP 和 UniFi 系列。从 4.18.10 起，它还监听您在设备文件中指明的 MQTT 代理。它读取其中自行宣告的设备（ESPHome、Zigbee2MQTT、Tasmota、Shelly）。它发现的任何东西都不能被布防，因为 Relay 完全没有写入路径。从 4.17.0 起，它也轮询 UniFi 控制台，只读。它读取设备文件声明的变量和各网络的客户端数量，没有 OT 监控。在 Gateway 里修复的驱动缺陷，在这里也已修复。
- **转发**以 Sparkplug B 边缘节点的身份进行。Birth、序列号和 Death 遵循规范，所以重连时节点恰好宣告一次。
- **链路断了也能扛住。** 读数排入磁盘上的一个文件。代理恢复后，队列先排空，然后才有实时读数发出，最旧的先走。每个重放的读数都带有 `is_historical`，所以上游的主机绝不会把重放当成变量的当前值。投递至少一次，所以消费它的一方要能容忍重放过程中崩溃后的重复。
- **按您的中断时长确定队列大小。** 默认上限是 64 MiB，约 248,000 个读数，按每秒 2,000 个读数约为两分钟。请按您自己的速率估算。变量名较短时，一个读数约占 240 字节，这是在 Edge 4.21.1 中同一队列上测得的。超过上限后，最旧的读数会被丢弃并计数。设为 `0` 表示不设上限，足够长的中断会把卷填满。设置方法见[安装](/zh-hans/relay/install/)。
- **应答两个只读端点**，端口 8081，所以监控无需登录就能看到这个盒子。`/healthz` 说明进程在运行。`/status` 给出按连接状态统计的设备数、变量数、队列深度和编译进去的协议。它还给出代理连接、版本、镜像摘要和更新模式。它说明正在运行哪个设备文件，以及哪个被拒绝。它们不返回变量值、地址和配置。两者都不需要认证。没有用户数据库可以挂登录，一个共享令牌也不会增加真正的保护。请把它们放在与这个盒子相同的边界之后。
- **接受 Gateway 的指令。**通过 API 或 MCP，把 Relay 登记到 Gateway 的 Fleet management。Gateway 根据它的 Birth 和 Death 来跟踪它。它可以发送 Rebirth、重启、新的设备文件，或它正在扣留的更新的批准。推送的设备文件会即时生效，无需重启。重启是单独的命令。它会断开 Relay 的代理会话和它持有的每个设备会话。一个要运行数月的盒子，不该为了一次配置更改这样做。

## 谁能指挥它

Gateway 在它的 API 处检查权限，其中 `fleet.rebirth` 涵盖 Rebirth。`fleet.restart`、`fleet.update` 和 `fleet.config` 涵盖重启、更新批准和推送，全都仅限管理员。然后命令经由代理传输。任何能向 Relay 的 Sparkplug NCMD 主题发布的人，都能做 Gateway 所做的一切。能向 `hotloop/edge-relay-config/#` 发布的人也一样。

所以请锁紧代理。它的 ACL 只允许 Gateway 自己的凭据发布 NCMD 和配置主题。在推送带有密码的设备文件之前，先给代理启用 TLS。推送以 retained 方式发布，所以任何能订阅该主题的人，都能读到文件里的每一项凭据。

## 已对真实代理和真实设备验证

Relay 已对照真实的 Mosquitto 代理端到端运行。一个读数穿过整个二进制文件，以取值正确的 Sparkplug B NDATA 到达普通的 MQTT 订阅方。设备群命令和配置推送已对照真实代理运行，包括在 Relay 启动之前就已 retained 的推送。

实时应用已对照真实的 Modbus TCP 和 OPC UA 设备运行。一次推送添加一台设备、移除一台、修改另一台，并让第四台保持不动。没有变化的设备看不到 NDEATH，也不会掉会话。在代理被切断期间应用的变更，事后会排空整个队列，即使读数不断堆积。

更新也已运行过。这涵盖 Quadlet 单元的回滚和需要主动选择的扣留。一次真实的更新在 Relay 不受干扰地运行时被扣留，然后在批准后采用。在 Podman 4.9 上，单元自己设置 `--sdnotify=healthy`，所以失败的更新绝不会被报告为成功。

这个二进制文件已在裸机上运行过（2026-11-17）。它的 OPC UA、Modbus、EtherNet/IP 和 S7comm 驱动，与 Gateway 运行的是同一份代码。

在机器旁边[安装 HotLoop Relay](/zh-hans/relay/install/)，您下一次上行链路中断留下的，就是一份补齐的记录，而不是一个空洞。要在工厂里运行吗？[在企业中使用 HotLoop](/zh-hans/business/)涵盖许可和联系方式。

## 在 HotLoop Source License 下免费使用 Relay

Relay 和每个 HotLoop 产品一样，使用 HotLoop Source License Agreement 1.0。根据 HotLoop Source License Agreement 1.0，它可免费使用且源码可用。每个版本在发布四年后转为 AGPL-3.0 或更高版本。家庭使用免费，学校、非营利组织和政府机构为自身运营使用也免费。全文见[许可页面](/zh-hans/license/)。
