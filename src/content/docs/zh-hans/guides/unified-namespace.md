---
title: "Sparkplug B 统一命名空间"
description: "在 MQTT Sparkplug B 上搭建统一命名空间：Relay 从机器发布，代理做枢纽，Gateway 担任 primary host。"
sidebar:
  label: "统一命名空间"
---

统一命名空间是一个统一的位置，通常是一个 MQTT 代理，每台机器都以一致的名称把数据发布到这里。任何需要某个数值的系统都在这里读取，从不直接去找设备。HotLoop 用现成的组件为您补齐每个角色。

| 角色 | HotLoop 组件 | 作用 |
|---|---|---|
| 边缘节点 | [Relay](/zh-hans/relay/overview/) | 轮询机器并以 Sparkplug B 发布，带有应对中断的磁盘队列。 |
| 枢纽 | [内置代理](/zh-hans/iot/broker/)，或您自己的代理 | 承载命名空间。 |
| primary host | [Gateway](/zh-hans/gateway/overview/) | 跟踪 birth 和 death，保存历史，触发报警，并把读数写入您的数据库。 |

## 由 20 个原生驱动供数的统一命名空间软件

别再让数据散落在各自的数据流里，HotLoop 会把它们写进一个归您所有的命名空间。[设置免费演示](https://hotloop.io/free-demo/)。

## 严格按规范实现的 MQTT Sparkplug B primary host

HotLoop 做到了规范要求、而多数集成都会跳过的那些事。它发布带有对应 will 的 retained STATE birth，所以边缘节点无需等待超时就能看到主机掉线。它跟踪每个节点的序号，当节点跳号或主机重新连接时，要求该节点重新上报。它把每个 death 对应到正确的 birth，所以过期的 death 证书永远不会拉垮当前会话。

[设置免费演示，连接您的第一个节点。](https://hotloop.io/free-demo/)

## 用今天就能交付的组件搭建统一命名空间

每台机器的数据都落在同一个地方，带着名称和状态。HotLoop 为您提供每一个组件：Relay 从机器发布，MQTT 代理做枢纽，Gateway 担任 Sparkplug primary host，保存历史和报警。可以运行内置代理，也可以把一切指向 Mosquitto、EMQX 或其他代理。用 Helm 或 Podman Quadlet 安装。

[一步步搭建您的统一命名空间。](https://hotloop.io/unified-namespace/)

## 第 1 步：选择适合您工厂的代理

只有少数几个 relay 的工厂，用默认开启的内置代理（端口 1883）就够了。要独立的 Sparkplug 主机、很高的扇出、站点间桥接或集群，就选 Mosquitto、EMQX 或其他专用代理，并把 Gateway 和各个 relay 指向它。界线划在哪里，见[代理页面](/zh-hans/iot/broker/)。

## 第 2 步：给每台机器装一个 Relay，并为命名空间命名

[安装 relay](/zh-hans/relay/install/)，设置 `edgePublish.broker`、代表工厂的 `edgePublish.group`，以及每台机器固定不变的 `edgePublish.node`。分组名和节点名会成为每个主题的开头部分，请按您希望命名空间呈现的样子来起名。

每个 relay 都用 Gateway 自己的驱动轮询，包括 OPC UA、Modbus、EtherNet/IP、S7comm、MTConnect 和 HTTP，并把每个值作为 Sparkplug B 边缘节点转发。设备文件见 [Modbus 转 MQTT](/zh-hans/guides/modbus-to-mqtt/) 和 [OPC UA 转 MQTT](/zh-hans/guides/opc-ua-to-mqtt/)。

## 第 3 步：让 Gateway 担任 primary host，并读取命名空间

把代理添加为 MQTT 设备，用 `spb:` 地址读取命名空间。

```
spb:Plant|press-line-3||Node/Uptime       a node-level metric
spb:Plant|press-line-3|press-01|Zone1_Temp   a device metric
```

它的 retained `STATE` birth 带有对应的 will，所以边缘节点无需等待超时就能看到主机掉线。它跟踪每个节点滚动递增的序号，发现缺号就请求 rebirth。详情见[协议页面](/zh-hans/iot/protocols/#mqtt-与-sparkplug-b)。

## 网络中断时保持命名空间完整

relay 会把读数排进磁盘队列。代理恢复后，它按顺序重放这些读数，并逐条标上 `is_historical`，命名空间就把缺口补上了。队列默认最多容纳 64 MiB。

## 在 Gateway 上添加下一台机器，不必跑到现场

从 Gateway 推送的设备文件会在 relay 上直接生效，无需重启。添加设备只需在 Gateway 上做一次更改，不用跑到设备旁。注册 relay 和推送文件的方法见[设备群管理](/zh-hans/gateway/fleet/)。

## 买家最先问的几个问题

### 什么是 MQTT Sparkplug B？

Sparkplug B 给 MQTT 的主题和负载定了结构。birth 宣告节点拥有什么，death 宣告节点已经离开。序号让主机能发现缺口并请求 rebirth。HotLoop 实现了两端。

### HotLoop 能作为 Sparkplug B primary host 使用吗？

可以。HotLoop 能作为完整的 primary host application 运行：它发布带有对应 will 的 retained STATE birth，并跟踪每个节点的序号，还会请求 rebirth，并把每个 death 对应到正确的 birth。

### HotLoop 是统一命名空间软件吗？

是的。Relay 是 Sparkplug B 边缘节点，MQTT 代理是枢纽，Gateway 是保存历史和报警的 primary host。
