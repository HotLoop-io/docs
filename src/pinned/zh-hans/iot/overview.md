---
title: "HotLoop IoT：单机自动化基础"
description: "在一台设备上运行实体、自动化、Glass 界面、报警、MQTT 发现和原生驱动。HotLoop IoT 可运行在 SQLite 或 Postgres 上。"
sidebar:
  label: "概览"
---

:::note[IoT 已发布，首个版本是 4.18.10]
镜像是 `ghcr.io/hotloop-io/hotloop-iot:{{hotloop}}`，为 amd64、arm64 和 arm/v7 构建，在 amd64 上约 63 MB，在低成本设备上约 58 MB。Chart 是 `https://hotloop.io/hotloop` 上的 `hotloop-iot`。两者都无需登录即可拉取。Quadlet 单元在 [Podman Quadlet](/zh-hans/install/quadlet/) 的 `iot/` 目录里。[安装它](/zh-hans/iot/install/)。本节的页面会说明每项功能是拿什么来运行验证的；页面如果跟随的是 `main` 而不是发布版本，也会说明。
:::

您想在一台小设备上保留每个读数、触发每条报警，并且没有任何东西被误动。IoT 就是这个基础，Edge 和 Gateway 都建立在它之上。它带有实体、规则、报警，以及一道谁也绕不过去的写入门。它是三个完整产品里最小的镜像。低成本 ARM 板、壁橱里的 NUC、智能插座和传感器，或者一台 PLC，就选 IoT。

[Edge](/zh-hans/edge/overview/) 是 IoT 加上设备层，[Gateway](/zh-hans/gateway/overview/) 是 Edge 加上站点层。更大的产品绝不会从 IoT 里拿走任何东西，所以这些页面里的一切，两者都有。

## IoT 里您能得到的一切

- **实体和工厂树。** 每个变量都有一个永不改变 ID 的实体，挂在同一棵 ISA-95 树上。[实体](/zh-hans/iot/entities/)、[工厂树](/zh-hans/iot/equipment/)。
- **自动化、规则蓝图、脚本和设定值配方。** 保存时编译的规则、命名的序列，以及经过写入关口的设定值集。[自动化](/zh-hans/iot/automations/)、[规则蓝图](/zh-hans/iot/blueprints/)、[脚本](/zh-hans/iot/scripts/)、[设定值配方](/zh-hans/iot/recipes/)。
- **辅助项、日志簿和太阳。** 属于你们自己人的数值、对发生的一切的统一时间线，以及在盒子上算出的日出时间。[辅助项](/zh-hans/iot/helpers/)、[日志簿](/zh-hans/iot/logbook/)、[太阳](/zh-hans/iot/sun/)。
- **Glass、通知和智能体访问。**Glass 界面按角色构建，报警会呼叫手机。智能体读取工厂，只碰您启用过的东西。[HotLoop Glass](/zh-hans/iot/dashboards/)、[通知](/zh-hans/iot/notifications/)、[智能体访问](/zh-hans/iot/mcp/)。
- **全部原生驱动（包括按符号名访问的 CODESYS 运行时，以及基于 UADP 的 OPC UA PubSub）、带发现功能的 MQTT 和内嵌代理。** [原生驱动](/zh-hans/iot/protocols/)、[代理](/zh-hans/iot/broker/)、[MQTT 发现](/zh-hans/iot/mqtt-discovery/)、[网络发现](/zh-hans/iot/network-discovery/)。
- **可以直接接入的设备，以及从您现在使用的系统导入。**串口和文本设备、Arduino 板、ONVIF 摄像头和 Shelly 设备，无需经过云就成为变量。Home Assistant 备份和 Ignition Perspective 项目，会以规则、脚本和 Glass 界面的形式导入。CODESYS PLC 自己的报警会进入报警列表。[串口和文本设备](/zh-hans/iot/serial-protocols/)、[Arduino](/zh-hans/iot/firmata/)、[ONVIF 摄像头](/zh-hans/iot/onvif/)、[Shelly](/zh-hans/iot/shelly/)、[家用包](/zh-hans/iot/home-pack/)、[Home Assistant 导入](/zh-hans/iot/home-assistant-import/)、[Perspective 导入](/zh-hans/iot/perspective-import/)、[CODESYS 报警](/zh-hans/iot/codesys-alarms/)。
- **UniFi 在您启用命令之前是只读的**，**历史数据写入您自己的数据库或 Kafka 代理。**UniFi 读取网络。少数属于命令的点（定位灯、重启、PoE 断电重启、无线网络开关、客户端封锁），在有人把该变量标记为可写之前什么都不做。[UniFi](/zh-hans/iot/unifi/)、[历史库目标](/zh-hans/iot/historian-targets/)。
- **天气、能源、可以带走的界面，以及另外十三种语言。**屋顶气象站是一个实体。电表是读作已用能量的变量，按 15 分钟一个区间保存，带有电价表和需量电费。Glass 界面可以导出为文件，并导入到另一个安装中。CODESYS 可视化可作为界面导入。网页界面支持英语和另外十三种语言。[能源](/zh-hans/iot/energy/)、[天气](/zh-hans/iot/weather/)、[界面文件](/zh-hans/iot/screen-file/)、[CODESYS 界面导入](/zh-hans/iot/codesys-screen-import/)、[语言](/zh-hans/iot/languages/)。
- **用户、备份，以及只增不减的迁移。** [认证](/zh-hans/iot/authentication/)、[备份](/zh-hans/iot/backup/)、[迁移](/zh-hans/iot/migrations/)和 [HTTP API](/zh-hans/iot/api/)。

[写入关口](/zh-hans/gateway/write-gate/)是真正的工厂看到这些内容之前必须读的一页。它适用于每个产品。

## IoT 保持小巧：设备层和站点层在 Edge 和 Gateway 里

Edge 和 Gateway 带有 OPC UA 服务器，以及带存储转发的 Sparkplug 发布，还有设备群、多站点和定时报表。这些在 IoT 里并不是被关闭了，而是根本不在二进制里，没有任何环境变量、任何糟糕的一天能把它们打开。API 仍保留所有路由，对 IoT 没有的功能，路由会返回 `404`，并指出有它的产品。

## 为您的设备选择 SQLite 或 PostgreSQL

IoT 可以运行在 SQLite 或 PostgreSQL 上。Chart 和 Quadlet 单元默认运行 PostgreSQL 17，保留 30 天的历史。`HOTLOOP_DB_TYPE=sqlite` 让全部内容放进一个文件，完全不需要数据库容器。在 Chart 里对应的是 `database.type`，对 IoT 的 Chart 要求 `timescaledb` 会导致安装失败。换到另一个数据库，就是一次备份加一次恢复。[产品阵容](/zh-hans/products/)里有对比表，[备份](/zh-hans/iot/backup/)里有恢复方法。

## 用 Helm 或 Podman Quadlet 安装

这两种方式和产品阵容里的其他产品一样。[IoT 安装页面](/zh-hans/iot/install/)有两种方式的命令。设备跟随 `:stable` 并自行更新，更新没有启动时会发生什么，见[该页面](/zh-hans/install/auto-update/)。

[设置免费演示](https://hotloop.io/free-demo/)，当天就能读取您的第一台设备。

在工厂里使用？[在企业中使用 HotLoop](/zh-hans/business/)介绍许可方式和联系我们的方法。
