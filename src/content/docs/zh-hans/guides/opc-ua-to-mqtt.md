---
title: "OPC UA 转 MQTT 网关"
description: "把 OPC UA 服务器转成 MQTT Sparkplug B，再以 OPC UA 提供回去，网关靠订阅工作，从不轮询。免费，无需许可证密钥。"
sidebar:
  label: "OPC UA 转 MQTT"
---

您的机器上跑着 OPC UA 服务器，而工厂其他部分想通过 MQTT 拿到这些数值。HotLoop 订阅该服务器，把每个值重新发布为 Sparkplug B，并再以 OPC UA 提供回去。

20 个原生驱动把 OPC UA、Modbus 和 Sparkplug B 汇入一个归您所有的命名空间。免费使用，无需许可证密钥。在您自己的 OPC UA 服务器上[设置免费演示](https://hotloop.io/free-demo/)。

## 让 OPC UA PubSub 和全厂其他数据走同一条数据流

OPC UA PubSub 和其他所有驱动汇入同一条数据流，所以一个命名空间就能承载整个工厂。[设置免费演示](https://hotloop.io/free-demo/)。

## 把 Relay 指向服务器，读取第一个节点

在一个设备文件里写上服务器和节点 ID，Relay 就会读取它们。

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

用 Helm 或 Podman Quadlet [安装 Relay](/zh-hans/relay/install/)，并指定您的代理和分组，这些变量就会以 Sparkplug B 边缘节点的形式出现。

## 让服务器主动推送每次变化，而不是每个周期都去轮询

OPC UA 驱动请服务器在数值变化时发送。服务器设定自己能持续承受的速率，所以不会有哪个周期重复同样的询问。

拒绝订阅的服务器会改用批量读取，设备继续运行。如果某个订阅没有送来任何数据，驱动会持续读取，直到设备重新连接。第一次发布丢失，也不会让设定值一直停在 bad 状态。

## 用用户名和密码连接受保护的服务器

这个驱动已与 Ignition 8.3.9 双向运行，使用安全通道上的用户名和密码。受保护服务器的证书和信任库保存在 relay 的数据卷里，Pod 迁移后依然保留。其余测试过的对象见[协议页面](/zh-hans/iot/protocols/#opc-ua)。

## 把数值以 OPC UA 再提供给您的 SCADA

HotLoop Edge 和 Gateway 各自运行一个 [OPC UA 服务器](/zh-hans/edge/opc-ua-server/)。SCADA 可以读取它们采集的数据，哪怕设备本身从不使用 OPC UA。可以把 Gateway 用作整条产线唯一的 OPC UA 端点。

## 继续了解 Modbus、统一命名空间和存储转发

- [Modbus 转 MQTT](/zh-hans/guides/modbus-to-mqtt/)，适用于使用 Modbus 的设备。
- [基于 Sparkplug B 的统一命名空间](/zh-hans/guides/unified-namespace/)。
- [边缘发布与存储转发](/zh-hans/edge/edge-publish/)。
