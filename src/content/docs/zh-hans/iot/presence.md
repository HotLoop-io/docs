---
title: "在场信息与家庭"
description: "跟随每部手机的人员和区域实体、带半径的区域、家庭角色，以及“Kim 回到家”之类的规则。"
---

家庭成员在哪里。手机报告它的主人在哪里，HotLoop 判断那是哪个区域，`person.<id>` 和 `zone.<id>` 实体随之更新。规则、仪表板和语音助手可以像读取其他状态一样读取它们。试试“Kim 回到家时”“有人在家吗？”和“谁在学校？”。

## 有什么

| 实体 | 状态 | 属性 |
|---|---|---|
| `person.kim` | Kim 所在的区域：`home`、另一个区域的 id、`not_home`，或在她的手机首次上报之前为 `unknown` | `friendly_name`, `zone_name`, `since`, `last_report`, `gps_accuracy`, `battery`, `source`, `user` |
| `zone.home` | 其中有多少人 | `persons`（他们的 id）、`radius` |

它们都不接受服务。没有人会因为一次调用而被移动。唯一能移动一个人的，是手机的上报。**坐标不是属性。** 否则每个能读取实体的角色都能读到某人精确到米的位置。坐标在 `GET /api/presence` 中。该路由需要 `presence.read`。adult 和 admin 拥有它，kid 和 guest 没有。

## 地理围栏

站点有了位置，`home` 就存在了。用 `HOTLOOP_SITE_LATITUDE` 和 `HOTLOOP_SITE_LONGITUDE` 设置位置。它是以该点为中心、半径 100 m 的圆。用 `PUT /api/presence/zones`（[HTTP API](/zh-hans/iot/api/#在场信息)）重绘它，并添加学校、办公室和小屋。区域由中心和 10 m 到 100 km 的半径构成。区域重叠的地方，一个位置属于包含它的最小区域。所以校园里的一栋楼，就是那栋楼。

## 手机发送什么

`POST /api/presence/report`，附带以下两种之一：

- **位置**：`latitude`、`longitude` 和 `accuracyM`。由 HotLoop 算出所在区域。
- **区域**：`zone` 是区域 id 或 `not_home`。这用于其自身的地理围栏已经做出判断的手机。到达和离开时运行的 iPhone 快捷指令或 Android 自动化可以做到。

还可以带上 `battery` 和 `source`。误差大于 200 m 的定位可能落在区域边界的任意一侧。它只作为最后一次定位保存，不会移动任何人，返回 `202` 和 `zoneChanged: false`。手机只为其账号所关联的那个人上报；为别人上报只有 admin 可以。

`since` 是这个人进入其当前所在区域的时间。这样，即使手机每隔几分钟上报一次，“17:40 起在家”也不会丢。

## 设置一个家庭

`PUT /api/presence/persons` 创建这些人。每个人都可以关联到他们登录所用的 HotLoop 账号。两个人不能共用一个账号。账号的角色决定他们能做什么（[认证与用户](/zh-hans/iot/authentication/#家庭角色)）；关联决定谁的手机替他们上报。

## 规则

人是实体，所以每个读取状态的触发器都能读取一个人。

| 何时 | 触发器 |
|---|---|
| Kim 回到家 | `person.kim` 的状态变为 `home` |
| Kim 离开 | `person.kim` 的状态从 `home` 变化 |
| 家里没人 | `zone.home` 的状态变为 `0` |
| 有人到家 | `zone.home` 的状态从 `0` 变化 |
| Ben 到学校 | `person.ben` 的状态变为 `school` |

## 历史

一个人的区域每次变化都是一次状态变化。它记录在日志簿中（“person Kim changed to home (was not_home)”）和历史库中。语音助手会把它作为语音时间线读回。上报本身除最后一条外不会保存。

## 存放在哪里

人员、区域和最后的位置保存在数据库的设置中。这样 Gateway 和它旁边的智能体进程看到的是同一个家庭。上报由 Gateway 接收；每个进程每三秒重新读取一次。

远程使用只通过 EmberNet 网格进行。不在家的手机用它自己的网格身份连到 HotLoop。家里没有开放任何端口。
