---
title: "在场信息与家庭"
description: "跟随每部手机的人员和区域实体、带半径的区域、家庭角色，以及“Kim 回到家”之类的规则。"
---

家里的人在哪里，是规则想知道的。手机说出它的主人在哪里，HotLoop 算出那是哪个区域。随后有 `person.<id>` 和 `zone.<id>` 实体，规则、仪表板和语音助手像读取任何其他状态一样读取它们。试试“Kim 回家时”“有人在家吗？”和“谁在学校？”。

## 人员实体和区域实体说明谁在哪里

| 实体 | 状态 | 属性 |
|---|---|---|
| `person.kim` | Kim 所在的区域：`home`、另一个区域的 id、`not_home`，或在她的手机首次上报之前为 `unknown` | `friendly_name`, `zone_name`, `since`, `last_report`, `gps_accuracy`, `battery`, `source`, `user` |
| `zone.home` | 其中有多少人 | `persons`（他们的 id）、`radius` |

两者都不接受服务。没有人会因为一次调用而被移动，只有手机的报告才会移动一个人。

**坐标不是属性。**否则每个能读取实体的角色，都能读到某个人精确到米的位置。`GET /api/presence` 返回坐标，并需要 `presence.read`，adult 和 admin 拥有它，kid 和 guest 没有。

## 区域是圆，最小的圆优先

站点一有位置，`home` 就存在。用 `HOTLOOP_SITE_LATITUDE` 和 `HOTLOOP_SITE_LONGITUDE` 设置它。它是以那个点为中心、半径 100 m 的圆。用 `PUT /api/presence/zones`（[HTTP API](/zh-hans/iot/api/#在场信息)）重新画它，并添加学校、办公室和小屋。区域是一个中心加上 10 m 到 100 km 的半径。区域重叠的地方，一个位置属于包含它的最小的那个区域。所以园区里面的一栋楼，就是那栋楼。

## 手机报告一个位置或一个区域

`POST /api/presence/report` 接受以下两种之一：

* **位置**：`latitude`、`longitude` 和 `accuracyM`。区域由 HotLoop 算出。
* **区域**：`zone` 是一个区域 id 或 `not_home`。这用于手机自己的地理围栏已经做出判断的情况。在到达和离开时运行的 iPhone 快捷指令或 Android 自动化就能做到。

它还接受 `battery` 和 `source`，都是可选的。精度比 200 m 差的定位，说不清这个人在区域边界的哪一侧。它作为最近一次定位保存，不会移动任何人。它返回 `202`，带 `zoneChanged: false`。手机为它的账户所关联的人报告，只有 admin 可以为别人报告。

`since` 是这个人进入其当前所在区域的时间。这样，即使手机每隔几分钟上报一次，“17:40 起在家”也不会丢。

## 一次调用建立一个家庭

`PUT /api/presence/persons` 创建人员，每个人都可以关联到他们用来登录的 HotLoop 账户。两个人不能共用一个账户。账户的角色决定他们能做什么（[认证与用户](/zh-hans/iot/authentication/#家庭角色)），而这个关联决定谁的手机为他们报告。

## 人员是一个实体，所以每个状态触发器都能读取人员

| 何时 | 触发器 |
|---|---|
| Kim 回到家 | `person.kim` 的状态变为 `home` |
| Kim 离开 | `person.kim` 的状态从 `home` 变化 |
| 家里没人 | `zone.home` 的状态变为 `0` |
| 有人到家 | `zone.home` 的状态从 `0` 变化 |
| Ben 到学校 | `person.ben` 的状态变为 `school` |

## 每一次区域变化都记在日志簿和历史库里

一个人的每一次区域变化都是一次状态变化。它记在日志簿（“person Kim changed to home (was not_home)”）和历史库里。语音助手把它作为语音时间线读回来。报告本身，除了最后一条，不会保存。

## HotLoop 把在家状态数据存在哪里，以及手机怎样到达它

人员、区域和最近的定位保存在数据库的设置里。Gateway 和它旁边的智能体进程看到的是同一个家庭。接收报告的是 Gateway，每个进程每三秒重新读取一次。

远程使用只通过 EmberNET 网格。不在家的手机凭它自己的网格身份到达 HotLoop，家里没有任何端口是开放的。
