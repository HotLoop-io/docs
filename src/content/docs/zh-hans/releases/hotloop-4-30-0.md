---
title: "core 4.30.0 发布说明"
description: "HotLoop core 4.30.0 包含什么、升级时有哪些变化,以及动手处理一个正在运行的工厂之前应该先读什么。"
sidebar:
  label: "4.30.0"
---

把旧历史库一并带来，用工厂的代理真正想要的方式登录 Kafka，并与 Ignition 的 MQTT Engine 好好对话。

- **导入旧的历史库。** Settings、Import history，或 `POST /api/import/history`。它读取 Ignition 的 SQL 历史库表、InfluxDB 行协议和带注释的 CSV、PI Web API 的记录值、AVEVA Historian 和 PI 的导出，以及任何 CSV，不论长表还是宽表。趋势跨过接缝继续，一份报表覆盖整年，没有人为了查点东西而让旧服务器一直开着。没有时区的时间按你给出的时区读取，因为旧历史库的导出几乎总是本地时间，导入还会告诉你第一个和最后一个读数，方便你和旧趋势核对。参见 docs/HISTORIAN-IMPORT.md。
- **像工厂代理一样登录的 Kafka。** Kafka 历史库目标现在接受客户端证书（双向 TLS）、带密码或 keytab 的 Kerberos，或 OAuth 令牌，并通过带 Avro、JSON Schema 或 Protobuf 的模式注册表写入。密钥被密封，永不读回。拒绝你的代理会用它自己的话显示为不可用。参见[历史库目标](/zh-hans/iot/historian-targets/#kafka-api事件流)。
- **edge 发布器会说 MQTT Engine。** 带单位和范围的类型化指标，主机的写入走与其他任何写入相同的写入关卡，并声明 rebirth。我对着 Ignition 上的 MQTT Engine 跑过，主机看到的就是人看到的。
- **不需要互联网的测试。** 协议目录测试读取本地提供的快照，而不是来自 hotloop.io 的 26 个包，日志簿测试翻页直到数据读完。
- **从 4.29.0 升级。** 一次普通的 `helm upgrade`。没有迁移，没有新密钥。
