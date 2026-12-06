---
title: "导入 Home Assistant 备份"
description: "上传备份，阅读计划，确认。自动化、脚本和场景变成 HotLoop 的规则和脚本，每台设备都匹配到一个实体。"
sidebar:
  badge:
    text: Next release
    variant: caution
---

:::caution[将在下一个版本提供]
HotLoop core 4.25.7 是最新版本，还没有本页所描述的内容。安装 4.25.7 的结果将与本页不一致。
:::

把你建好的家带过来。上传 Home Assistant 做的备份，读一读 HotLoop 会怎样处理它，然后确认。你的自动化、脚本和场景会成为 HotLoop 的规则和脚本。Home Assistant 认识的每台设备都会匹配到 HotLoop 已有的对应实体。

这只是读取一个文件。备份里没有任何东西会运行。HotLoop 只保留它需要的几个配置文件。recorder 数据库和备份里的媒体在文件流过时被跳过。

## 流程

1. 在 Home Assistant 里做一个没有密码的备份（Settings、System、Backups），并下载 `.tar`。
2. 先把你的设备指向 HotLoop，这样才有东西可以匹配。把 MQTT 设备指向 HotLoop 的代理（[MQTT 发现](/zh-hans/iot/mqtt-discovery/)）。Shelly 和摄像机按地址添加（[Shelly 设备](/zh-hans/iot/shelly/)、[ONVIF 摄像机](/zh-hans/iot/onvif/)）。
3. 以 `.tar` 作为请求正文调用 `POST /api/import/home-assistant`（[HTTP API](/zh-hans/iot/api/)）。不会创建任何东西。你会得到一份计划和一个令牌。
4. 阅读计划。每条规则、脚本和场景都会说明它将怎样处理。
5. 调用 `POST /api/import/home-assistant/{token}` 来创建，想排除的内容用 `skip`。

每次添加设备后都可以再导入一次。第二次导入会替换第一次创建的内容，不会动任何人手工写的东西。

## 设备如何匹配

Home Assistant 的注册表给每个实体一个 `unique_id`。向 HotLoop 代理自我通告的设备带着同样的值。所以 HotLoop 先按它匹配，其次按相同的 `entity_id`。在 Home Assistant 里监视 `light.kitchen` 的规则，现在监视的是 HotLoop 对那盏灯所用的名称。

没有匹配的实体会连同处理办法一起列出。通过 MQTT 把设备接进来，或按地址添加 Shelly 或摄像机。对 Zigbee、Z-Wave、Matter 或 Thread 设备，请用它的 MQTT 桥接。也就是 Zigbee2MQTT、Z-Wave JS UI 或 Matter 桥接。

## 能转换的内容

| 备份中 | 在 HotLoop 中 |
|---|---|
| `automations.yaml` | 一条规则，id 为 `ha_<id>`，描述以 "Imported from Home Assistant" 开头 |
| `scripts.yaml` | 一个同 id 的脚本 |
| `scenes.yaml` | 一个脚本 `scene_<name>`，把每个实体设为场景所记录的值。打开该场景的规则会调用它 |
| 实体、设备和区域的注册表 | 匹配，以及"关闭厨房的灯"这个动作展开到的区域 |

触发器：状态（带 `from`、`to` 和 `for`）、数值状态（一个限值，作为越过）、时钟时间。还有时间模式（小时和分钟）、带偏移的日出日落、Home Assistant 启动、MQTT 主题和 Webhook。

条件：状态、数值状态、一天中的时间和星期几，以及它们的 `and`、`or` 和 `not`。

动作：对实体的服务调用，或对该域某区域内实体的调用。`homeassistant.turn_on`、`turn_off` 和 `toggle` 调用也可以用。按名称调用脚本也可以。`script.turn_on` 和 `scene.turn_on` 同样可以。延时和序列中间的条件也可以。调用需要 HotLoop 中该域的实体具备的服务。

## 它不会猜的内容

只要有一件事 HotLoop 无法准确表达，就会拒绝整个条目，并在计划里指出。一条控制设备的规则可能只带着一半步骤到来。它可能带着一个触发对象与原来不同的触发器到来。它会运行并做错事，这比不来还糟。

所以下面这些会在计划里标为 `unsupported` 并写明原因。任何位置的 Jinja 模板（条件、值、延时中）都不支持。`choose`、`if`、`repeat`、`parallel`、`wait_template` 和 `wait_for_trigger` 也不支持。属性触发器不在其内，设备、区域、事件、日历和模板触发器也不在其内。设备和标签目标同样不在其内。触发器或条件上导入器不读取的任何键都不在其内。像 `weekday` 这样的键会改变触发器的含义。

还有三种状态：

- **waiting**：能转换，但引用了 HotLoop 还没有的实体。添加设备后再导入一次。
- **exists**：HotLoop 里有一条同 id 的规则或脚本，不是导入创建的。它是你的，保持原样。
- **ready**：准确，所有实体都已找到。确认后即创建。

规则到达时是启用的，除非 Home Assistant 里它是关闭的。有几处差异不会中止导入，计划会在 `notes` 里说明。HotLoop 的状态触发器跟随状态而不是属性。计划任务按整分钟运行。Webhook 位于 HotLoop 的 `/api/webhook/<id>`。

## 受保护的备份

用密码做的备份是加密的。请在 Home Assistant 里做一个没有密码的备份再导入。

## 权限

创建规则需要 `automations.write`，创建脚本需要 `scripts.write`。导入两者都要，所以由管理员来做。每条规则和脚本都经过与人工保存相同的检查。规则先被编译。它写入的内容像其他规则一样经过写入门。

计划为上传的人保留 30 分钟，只能使用一次。
