---
title: "HotLoop 路线图"
description: "HotLoop core 今天提供什么、接下来做什么：驱动、Glass 画面、Edge、设备群管理和 OPC UA PubSub。"
---

HotLoop core 包括 IoT、Edge、Gateway 和 Edge Relay：一套代码、一个版本、四款产品同一次发布。「现已提供」下的一切今天就在产品里。「接下来」说明每一项到来后会做什么。

其他产品线有各自的路线图：<a href="/zh-hans/flow/roadmap/">Flow</a>、<a href="/zh-hans/cascade/roadmap/">Cascade</a>、<a href="/zh-hans/codesys/roadmap/">HotLoop for CODESYS</a> 和 <a href="/zh-hans/transmitter/roadmap/">Transmitter</a>。<a href="/zh-hans/products/">产品阵容</a>把八款并排列出。

## 现已提供

- **一个程序里的十九个原生驱动。** OPC UA、Modbus TCP/RTU、MQTT 与 Sparkplug B、EtherNet/IP、S7comm、MTConnect、HTTP 与 REST、UniFi Network、SNMP、BACnet/IP、CODESYS、OPC UA PubSub、Shelly、Firmata、ONVIF、UniFi Protect、UniFi Access、文本与串行协议和 Box health。无需安装插件，也无需购买驱动包。
- **每个变量都有实体的工厂树。** 一棵 ISA-95 树，永不改变的 ID，以及由它们真正对应的变量构成的电机、阀门和 PID 回路，让规则、画面和智能体读起来像工厂。
- **辅助量、脚本、设定值配方、规则蓝图和日志簿。** 保存时编译的规则、命名的序列、作为一个经过检查并读回的步骤应用的换产、一条记录所有发生之事的时间线，以及在盒子上算出的太阳。
- **面向面板、墙面和手机的 Glass 画面。** 按角色划分的画面、由管道连接的工艺符号、高性能视图、共享面板上的 PIN 或工牌登录、作为 Glass 画面导入的 CODESYS 画面，以及在安装之间迁移的画面文件。
- **引导式集成与发现。** MQTT 上的 ESPHome、Zigbee2MQTT、Tasmota 和 Shelly 设备，以及通过 mDNS、SSDP 和 DHCP 自报身份的设备。一切在您启用之前都以只读方式到来。
- **能源、天气和报警呼叫。** 按电价和需量电费读成能耗的电表、作为一个实体的屋顶气象站，以及呼叫手机的 ISA-18.2 报警。
- **UniFi 的读取与命令。** Network、Protect、Access 和供电。按 MAC 识别的客户端、对一切新增设备报警的 OT 监视、带冷却时间和受保护上联口的端口断电重启，以及对失联设备的端口重启一次然后报警的自愈蓝图。
- **历史库目标。** 历史写入您自己的数据库，或作为 Kafka 事件流送出。
- **OPC UA PubSub。** 通过 UADP 订阅和发布，支持签名和加密的消息，也能跨越组播路由器。
- **与 Ignition 互通。** 通过安全通道与 Ignition 8.3.9 双向读取的 OPC UA。
- **Edge。** 面向您已有 SCADA 的 OPC UA 服务器，以及带存储转发的 Sparkplug 发布，上联中断时让工厂照常运转。
- **Edge Relay 与设备群管理。** 没有数据库也没有界面的小型转发器，以及跟踪并指挥每个已注册 Relay 的 Gateway。
- **智能体访问。** 超过 170 个工具，让智能体读取工厂，并只操作您启用过的内容，全程经由 Safe writes。
- **Safe updates 与 Safe writes。** 设备跟随 `:stable`，更新无法启动时自动回退，每次写入都经过留有审计记录的同一道关口。

## 接下来

- **OPC UA PubSub 的轮换密钥。** 通过 Security Key Service，让签名和加密的 PubSub 密钥轮换，而不是一直固定。
- **与 Siemens 和 Beckhoff 的 PubSub。** HotLoop 所发布内容中的数组和结构字段、可发送并应答的发现请求，以及与 Siemens 和 Beckhoff 发布端的运行。
- **设置界面上的开关。** 在设置中开启或关闭 OPC UA 服务器、存储转发、MQTT 代理和备份，查看每一项是否在运行，并让选择在每次重启和升级后保持，覆盖全部 14 种语言。
- **与更多服务器的 OPC UA。** KEPServerEX、WinCC、Siemens 和 Beckhoff，每次运行的结果都会公布。
- **报告送到您阅读的地方。** 通过真实的邮件服务商投递，导入 Excel 和 Google Sheets，并在手机浏览器中查看。
