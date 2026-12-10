---
title: "core 4.27.0 发布说明"
description: "HotLoop core 4.27.0 包含什么、升级时有哪些变化,以及动手处理一个正在运行的工厂之前应该先读什么。"
sidebar:
  label: "4.27.0"
---

家里有人。4.27.0 增加了家庭角色（adult、kid 和 guest）。它增加了语音助手以说话人身份发出的调用。它增加了在场信息，让手机说出它的主人在哪里。Glass 卡片从标签树中选择标签。InfluxDB 历史库通过 chart 设置。chart 支持 sidecar。

## 变更内容

- **家庭角色。** kid 可以控制灯、风扇和开关，并读取房间。guest 可以控制灯。adult 能做 operator 能做的事，并能看到家庭成员在哪里。
- **以说话人身份调用。** 语音助手以某个人的权限替他们行事，他们的名字会记入审计。
- **在场信息。** `person` 和 `zone` 实体跟随每部手机，用于“Kim 回到家时”这类规则。
- **Glass 卡片上的标签树。** 数值、仪表、设定值和趋势卡片通过选择来绑定标签。
- **通过 chart 配置 InfluxDB，并把树路径作为 `uns` 标签。**
- **chart 中的 sidecar。** `extraContainers`、`extraVolumes` 和 `shareProcessNamespace`。

## API 变更

新增路由：`GET /api/presence`、`PUT /api/presence/zones`、`PUT /api/presence/persons` 和 `POST /api/presence/report`。新增权限：`presence.read`、`presence.report`、`presence.write`、`users.actas` 和 `values.write.<domain>`。见 [HTTP API](/zh-hans/iot/api/)。

## 从 4.26.5 升级

只需普通的 `helm upgrade`。无需迁移，无需新密钥，现有账号的默认值也没有变化。
