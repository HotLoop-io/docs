---
title: "Modbus TCP 网关转 MQTT"
description: "面向 PLC、变频器和电表的 Modbus TCP 网关：支持四种字序、40001 编号，一步完成 Modbus 转 MQTT。免费，无需许可证密钥。"
sidebar:
  label: "Modbus 转 MQTT"
---

您的电表、变频器或 PLC 使用 Modbus，而上游系统想通过 MQTT 获取这些数值。HotLoop 是最短的路径，网络中断时依然照常工作。按这台设备的用途，在三种方式中选一种。

| 方式 | 适用场景 |
|---|---|
| [Relay](/zh-hans/relay/overview/) | 您想在机器旁放一台无界面的设备，只负责轮询和转发，没有数据库，也没有屏幕。 |
| [Gateway、Edge 或 IoT](/zh-hans/gateway/overview/) | 您想在轮询之外再配上画面、报警和历史库，并让代理运行在同一个进程里。 |
| [Flow](/zh-hans/flow/overview/) | 您想自己编排，在寄存器和主题之间加一道转换。 |

## 为您现有产线准备的 Modbus 转 MQTT 网关

一步把 Modbus 转成 MQTT，让变量留在归您所有的命名空间里。[设置免费演示](https://hotloop.io/free-demo/)。

## Modbus TCP 网关：选手册上印的字序

各厂商对 float32 里哪个寄存器排在前面并不一致。HotLoop 支持全部四种字序，ABCD、CDAB、BADC 和 DCBA，用的正是厂商手册上印的名字。可以设置设备默认值，再按变量单独覆盖。结果就是设备里真实的那个浮点数，第一次读取就对。

[在字序演示里试试您自己的两个寄存器。](https://hotloop.io/integrations/modbus/#wo-title)

## 一步完成 Modbus 转 MQTT

HotLoop 读取 Modbus TCP 和 RTU 设备，并发布到您的 MQTT 代理，既可以是普通主题，也可以是 Sparkplug B。同样的数值也通过 OPC UA 提供。把无界面的 Relay 装在机器旁任何一台低成本设备上。上行链路中断时，读数排进磁盘队列，恢复后再重放。数据全部留住，不用再写胶水代码。

[按步骤完成 Modbus 转 MQTT。](https://hotloop.io/modbus-to-mqtt/)

## 覆盖全厂的 PLC 网关

Modbus 自 1979 年起就是工厂数据的主力协议。HotLoop 是一台拥有 20 个原生驱动的 PLC 网关：同一台设备除 Modbus 外，还能读取 OPC UA、EtherNet/IP、S7comm、MTConnect 等。Modbus 驱动已在裸机上通过 TCP 对真实 Modbus 服务器完成验证，测试日期为 2026-11-17。每个驱动都会列出它测试过的对象。再在 HotLoop Gateway 里加上历史和报警，一个工具就能覆盖整个站点。

[了解 HotLoop Gateway。](https://hotloop.io/gateway/)

## 用一个设备文件，从 Relay 发布 Modbus

给 relay 指定要发布到的代理和 Sparkplug 分组 ID。它读取一个设备文件，`protocol` 和 `address` 会把该设备变成 Modbus 设备。

```json
{
  "devices": [
    {
      "id": "meter-01",
      "name": "Line meter",
      "protocol": "modbus",
      "address": "10.0.1.50:502",
      "enabled": true,
      "pollIntervalMs": 1000
    }
  ],
  "tags": [
    {
      "deviceId": "meter-01",
      "name": "Voltage",
      "address": "holding:100:float32:CDAB",
      "dataType": "float",
      "enabled": true
    }
  ]
}
```

用 [Helm 或 Podman Quadlet](/zh-hans/relay/install/) 安装 relay，并指向代理。之后每个读数都会作为 Sparkplug B 边缘节点发出，birth、序号和 death 都符合规范。

## 按手册上印的写法填寄存器地址

Modbus 的错误悄无声息。跨两个寄存器的 float 字序一错，得到的是一个看着合理、却不是真实值的数字。在相信画面之前，先读一遍这四条。

```
holding:100:float32:CDAB    a float across registers 100-101, word-swapped
holding:40:bit3             bit 3 of register 40
input:12:int16              a signed input register
coil:5                      a single coil
```

- **字序。** 四种字序 `ABCD`、`CDAB`、`BADC` 和 `DCBA` 都支持。用 `byteOrder` 设置设备默认值，再用第四个字段按变量覆盖。
- **编号。** 地址是原始值，从零开始。如果图纸使用 40001 这类编号，就设置 `oneBased: true`，并照图纸上的数字填写。
- **分块。** 相邻和几乎相邻的寄存器会合并成一次请求，所以六十个变量也只需要寥寥几次读取。

完整参考见[协议页面](/zh-hans/iot/protocols/#modbus-tcprtu)，页面里也写明了这个驱动已与哪些对象运行过。

## 上行链路中断时保留每一个读数

relay 把读数排进磁盘上的一个文件队列。代理恢复后，队列先放出最旧的读数，再发送实时读数。每条重放的读数都标有 `is_historical`，所以上游主机不会把重放误认为变量的当前值。队列默认最多容纳 64 MiB。投递保证至少一次，请确保接收方能接受重放中途崩溃后出现的重复数据。

## 用 Gateway 自带的代理发布，无需额外部署任何东西

HotLoop 在同一个进程里运行 MQTT 代理，默认开启，监听 1883 端口。把 Modbus 设备添加到 Gateway，再通过[边缘发布](/zh-hans/edge/edge-publish/)发布到这个代理。小型安装没有任何额外的东西需要部署。站点很多或扇出很大时，就把它指向 Mosquitto、EMQX 或其他专用代理。该选哪一个，见[内置代理页面](/zh-hans/iot/broker/)。

## 在数值到达主题之前，用 Flow 重塑它

Flow 提供 Modbus 读取和写入节点，以及 MQTT 5 节点。把 Modbus 读取连到 MQTT 输出，中间放一个 Function 或 Change 节点来重塑数值。[快速入门](/zh-hans/flow/quick-start/)能让 Flow 尽快跑起来。

## 继续了解统一命名空间、OPC UA 和 Relay

- 用同一个 relay [搭建基于 Sparkplug B 的统一命名空间](/zh-hans/guides/unified-namespace/)。
- [OPC UA 转 MQTT](/zh-hans/guides/opc-ua-to-mqtt/)，适用于使用 OPC UA 的设备。
- [安装 Relay](/zh-hans/relay/install/)。

## 买家最先问的几个问题

### 什么是 Modbus TCP 网关？

Modbus TCP 网关读取 PLC、变频器和电表的寄存器，把数值交给需要它们的系统。HotLoop 用原生 Modbus 驱动完成这件事，并通过 OPC UA、MQTT 和 Sparkplug B 提供这些数值。

### 怎样把 Modbus 转成 MQTT？

HotLoop 轮询 Modbus TCP 和 RTU 设备，并发布到 MQTT 代理，可以是普通主题，也可以是 Sparkplug B。无界面的 Relay 在机器旁的低成本设备上完成同样的工作，上行链路恢复之前，它会把读数排进磁盘队列。

### HotLoop 是不只支持 Modbus 的 PLC 网关吗？

是的。HotLoop 自带 20 个原生驱动，包括 OPC UA、Modbus TCP 和 RTU、MQTT 和 Sparkplug B、EtherNet/IP、S7comm、MTConnect、BACnet/IP 和 SNMP。每个驱动都会列出它测试过的对象。
