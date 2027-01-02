---
title: "HotLoop 网络发现"
description: "HotLoop 通过 mDNS、SSDP 和 DHCP 监听并显示工厂网络上有什么，除非您列出要探测的网络，否则不会发送任何内容。"
---

有人插上就忘了的设备，就是会在凌晨三点咬您一口的那个。HotLoop 监听工厂网络，并告诉您上面有什么：

* 院子里的 ESPHome 节点。
* 压缩机上的 Shelly。
* 3 号线上的 OPC UA 服务器。
* 没有人记得的 UPnP 盒子。
* 刚刚来要地址的那个东西。

每一个都会显示在 Devices 的 Discovered 里，位于通过 MQTT 自报家门的设备之下（[MQTT 发现](/zh-hans/iot/mqtt-discovery/)）。它会带着它是什么，以及 HotLoop 怎样与它通信。

然后由人来决定。在网络上听到的任何东西，都绝不会被自动添加，也绝不会被启用。

## 只监听，不扫描：在您列出网络之前，HotLoop 什么都不发送

在只读的 OT 网络上，您不会去扫描。端口扫描已经让不止一台 PLC 因为应答了一个它从未预料的数据包而宕机。“这只是发现”，在凌晨三点一点也不能让人安心。所以默认情况下 HotLoop 什么都不发送：

* **mDNS**（开启）：设备在启动时宣告它们的服务。对任何人的提问的每一个回答，都会组播到整个网段。手机打开一个应用，或笔记本找打印机，就会提问，HotLoop 听到了。
* **SSDP**（开启）：UPnP 设备在加入时，以及之后每隔几分钟，会组播 `NOTIFY ssdp:alive`。HotLoop 同样能听到。
* **DHCP**（关闭，见下文）：加入网络的设备会广播一个索要地址的请求。这个请求带着它的 MAC，通常还带着它的名称。

主动询问就是**探测**。由部署按网络开启它，按钮绝不会开启：

| 变量 | 默认值 | <span class="sr-only">详情</span> |
|---|---|---|
| `HOTLOOP_NETDISC_MDNS` | `true` | 监听 mDNS |
| `HOTLOOP_NETDISC_SSDP` | `true` | 监听 SSDP |
| `HOTLOOP_NETDISC_DHCP` | `false` | 监听 UDP 67 上的 DHCP 请求 |
| `HOTLOOP_NETDISC_PROBE_NETWORKS` | 空 | 启用探测的网络，以 CIDR 表示：`10.20.0.0/24,192.168.7.0/24` |
| `HOTLOOP_NETDISC_PROBE_INTERVAL` | `15m` | 在那里多久运行一次探测 |

在列出的网络上，一次探测做四件事：

* 它针对每种服务类型发送 mDNS 提问，包括 HotLoop 有名字的那些类型。
* 它对出现过的每种类型再问一遍。
* 它发送一次 SSDP `M-SEARCH`。
* 它从设备上读取每台 UPnP 设备的描述（名称、厂商和型号）。

在其他所有网络上，它什么都不发送，在没有列出任何网络的地方，Probe now 按钮会被拒绝。请列出您要探测的网络。一个 /8 有一千六百万个地址，如果您这么要求，HotLoop 会去问。

## 它知道如何与什么通信

| 听到的 | 它是 | 接受后 |
|---|---|---|
| mDNS `_opcua-tcp._tcp` | 一个 OPC UA 服务器（OPC 10000-12 附录 C：endpoint 是 SRV 的地址和端口加上 TXT 的 `path`） | 在该 endpoint 创建一个 OPC UA 设备，起初匿名且无安全设置，没有变量。用 Discover tags 浏览它，并在它承载任何重要内容之前设置其安全性 |
| mDNS `_shelly._tcp`，或带有 `gen` 的 `_http._tcp` | 一个 Shelly，Gen2 或更新（其 TXT 中的 `gen`、`app` 和 `ver`） | 创建一个读取 `http://<it>/rpc/Shelly.GetStatus` 的 HTTP 设备，即 Shelly 自己的状态调用，只读，没有变量。Discover tags 会列出每个值。开启了登录的 Shelly 需要 digest 认证，而 HTTP 驱动不支持 |
| mDNS `_esphomelib._tcp` | 一个 ESPHome 节点（其 TXT：`friendly_name`、`version`、`mac`、`platform`、`board`、`network`） | 把它记为已知，不创建任何内容。HotLoop 通过 MQTT 读取 ESPHome：给节点一个指向 HotLoop 的 broker 的 `mqtt:` 块，它就会自我宣告，卡片会说明这一点（按 MAC 匹配） |
| mDNS `_mqtt._tcp` | 一个 MQTT broker | 记录它。在 Settings、MQTT 下添加它，就能听到上面宣告了什么 |
| mDNS `_http._tcp`，其他任何 | 一个网页，或 HotLoop 不认识的服务 | 记录它 |
| SSDP | 一个 UPnP 设备，按其 uuid：设备类型、`SERVER`，以及在开启探测时的描述 | 记录它 |
| DHCP | 一个请求地址的设备：MAC、主机名、厂商类别 | 记录它 |
| 对 48899 端口的 UDP 搜索（开启探测时） | 串口服务器：USR IoT USR-W610（关键字 `www.usr.cn`，以 IP、MAC、MID 和版本应答，依据 USR-W610 手册的 Search in LAN）或 Elfin EW11 这类 Hi-Flying 模块（`HF-A11ASSISTHREAD`，以 `ip,mac,model` 应答，与其他项目的发现方式相同） | 记录下来，不创建设备：HotLoop 无法知道适配器的串口线上接的是什么。卡片会说明如何添加设备（协议 `serialdef`，`tcp://` 或 `rfc2217://` 地址，以及设备的定义，见[串口与文本协议设备](/zh-hans/iot/serial-protocols/)） |

“记录下来”仍然值得点一下。在工厂网络上，每一台设备都应该是有人知道的。被接受的发现，是一个带着名字和时间的决定。下一个陌生的东西就会显得突出。

卡片会说明两个发现什么时候是同一台设备。例如 ESPHome 节点的 mDNS MAC 和它的 MQTT 宣告，又如同一个地址上的 DHCP 请求和 mDNS 主机。

接受不会启用任何东西。接受所创建的设备，在有人挑选之前没有变量。它上面的每个点，在有人在变量编辑器里启用之前都是只读的。启用经过与其他一切相同的 Safe writes。建议中的地址来自设备自己的宣告。接受对话框会显示它，所以您可以核对那是不是您以为的那台设备。

**Ignore** 会隐藏一个发现，并在再次听到时仍保持隐藏。**Un-ignore** 把它找回来。

## 每个数据包都不可信，所以每个字符串都要清理

任何能把数据包放到网段上的人，都可以自称是任何东西。所以 HotLoop 把这一切都当作不可信的：

* 每个字符串都会被截短，并去掉控制字符。界面把它作为文本放到页面上，绝不作为 HTML。
* UPnP 描述只从宣告来源的地址读取，只在探测网络上读取，绝不经过重定向，而且绝不超过 64 KiB。一个伪造的 `NOTIFY`，把 `LOCATION` 指向 PLC 的网页或 HotLoop 本身，什么也取不到。
* 每个监听器每秒接收 500 个数据报，其余的丢弃并计数。
* 记录最多保存 1,024 个发现。超出之后的新发现会被丢弃并计数，直到有人处理掉一些，界面会说明这一点。
* 线路上的一次提问是某个人的提问，不是宣告。它所携带的已知答案，是提问者的想法，不会据此生成任何东西。

## HotLoop 必须位于工厂网段上才能听到任何东西

组播和广播不会穿过路由器、NAT 或容器网络。HotLoop 只能听到它所在的那个网段，听不到别的：

* **工厂网络上的一台设备**（二进制，或带 `--network host` 的 Podman）能听到一切。
* **使用 Pod 网络的 Kubernetes** 听不到工厂里的任何东西。Discovered 界面会显示它正在监听的接口，您就是这样发现的。给 Pod 设置 `hostNetwork: true`，或者在工厂网段上给它第二个接口，它就能听到工厂。第二个接口是带 macvlan 的 Multus。Chart 两样都不替您做。让 Pod 使用主机的网络，是关于节点的决定，不是默认行为。

mDNS（5353）和 SSDP（1900）是 1024 以上的普通端口，所以不需要特权。HotLoop 与已经占用它们的任何东西共享，包括主机上的 avahi-daemon。

## DHCP 需要容器默认得不到的两样东西

监听 DHCP 是可行的，默认关闭，因为它需要两样东西：

1. **工厂的广播。**DHCP 请求发往 255.255.255.255，所以 HotLoop 必须在这个网段上。这意味着主机网络，或者该网段上的一个接口，与上文相同。
2. **UDP 端口 67**，它低于 1024。HotLoop 的镜像以 uid 65532 运行。要么用 `setcap cap_net_bind_service=+ep /hotloop` 给二进制 `CAP_NET_BIND_SERVICE`，要么把主机的 `net.ipv4.ip_unprivileged_port_start` 设为 67 或更低。在 Kubernetes 里，给非 root 容器的 capabilities 加上 `NET_BIND_SERVICE`，本身并不会让它生效，生效的是文件 capability 或 sysctl。

HotLoop 从不需要原始套接字或特权容器。端口 67 上的普通 UDP 套接字就能接收广播。它从不应答，从不提供地址，也从不发送一个字节。它共享这个端口，所以同一台主机上同样共享它的 DHCP 服务器会继续工作。独占这个端口的服务器，会让 HotLoop 的监听器失败，界面会说明原因，而服务器不受影响。

监听 DHCP 看不到续租，续租是以单播发给服务器的。HotLoop 会在设备加入时听到它，而不是之后每小时一次。

## 多个副本共用一个监听器

只有持有网络发现锁的副本会监听和探测。其他副本每 30 秒重试一次，所以持有者消失时，有一个会接手。两个同时探测，会让每台设备被问两遍。

## 备份保存了谁接受或忽略了什么

`net_finds` 和 `net_finds_adapters` 在每一份备份里，串口服务器有它自己的表。两者都保存听到的内容，以及谁接受或忽略了什么。这些决定，是网络不会再说第二遍的部分。

## 发现功能已在真实网络上，针对真实的宣告方运行过

发现功能已经在真实网络上，针对真实的宣告方运行过。这些宣告方包括 ESPHome、Shelly 和 OPC UA 节点、一台 UPnP 媒体服务器，以及 DHCP 客户端。它也在裸机上运行过，时间是 2026-11-17。
