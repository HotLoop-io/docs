---
title: "配置文件详解"
description: "HotLoop for CODESYS 唯一的输入：一个包含修订号、设备及其变量、报警和一个画面的 JSON 文件，以及配置器如何应用它。"
sidebar:
  label: "配置文件"
---

配置文件是安装所在命名空间的一个 Secret 中、键为 `profile.json` 的一个 JSON 文件。它不在 Chart 里，也不在配置器镜像里，所以两者都是通用且公开的，其中任何一个都不会写出任何人的变量名。由安装应用的人提供。在 EmberNet 上，Store 会把它写成 `<release>-profile`。

配置器在每一遍都会重新读取它，所以较新的配置文件无需重启即可到达正在运行的安装。

## 格式

| 键 | 内容 |
|---|---|
| `revision` | 从 1 开始的整数。只有当它高于创建画面和报警的那个修订号时，画面和报警才会被替换。 |
| `device` | `id`、`name`、`options`（连接器的选项，如 `browseRoot`、`arrayElements` 和 `browseMaxNodes`），以及 `points`，即 HotLoop 从 PLC 中保留的变量名。 |
| `alarms` | HotLoop 报警定义，每个都带有一个 `id`。 |
| `dashboard` | 一个 HotLoop 画面，带有一个 `id`。[Glass 画面](/zh-hans/iot/dashboards/)是一组卡片的列表。 |

一个配置文件生成一个画面。它用 `device` 生成一个设备，或用 `devices` 生成多个设备，下面会说明。

## 设备列表

配置文件可以携带 `devices`，与 `device` 并用或取而代之。每个条目是 HotLoop 的 `POST /api/devices` 的请求体（`id`、`name`、`protocol`、`address`、`enabled`、`pollIntervalMs`、`timeoutMs`，以及协议自己的块 `config`），再加上它的 `tags`，即 HotLoop 为设备导入的描述符：`name`、`address`、`dataType`，还可以选填 `unit`、`description` 和 `deviceClass`。这涵盖了带有 RawData `dataSets` 的 OPC UA PubSub（UADP）监听器、OPC UA 客户端，以及一个配置文件中的多个设备。每一遍：

- HotLoop 没有的设备会被创建，已有的设备保持不变，所以人的编辑会保留，直到配置文件的 `revision` 高于创建该设备的那个；
- 配置文件中设备缺少的每个 tag 都会被导入，为只读；
- 这些都不等待节点的 OPC UA 服务器，所以监听器只负责监听，运行时宕机或重启也不会拖住其他任何东西（单个 `device` 仍然读取运行时，运行时宕机的那一遍会说明并重试）；
- 没有 `devices` 时，配置文件的工作方式与之前完全一样；两者都有时，两者都生效。

这对你意味着：PubSub 监听器，例如由 [HotLoop Transmitter](/zh-hans/transmitter/overview/) 提供数据的那种，无需任何 PLC 可读，就会自行恢复为已配置好的状态。

## 示例

这是[概览](/zh-hans/codesys/overview/)中截图背后的配置文件，针对 HotLoop 的演示程序。`GVL_Demo` 是演示程序的变量列表，标签是虚构的。

```json
{
  "revision": 2,
  "device": {
    "id": "line-2",
    "name": "Line 2 PLC",
    "options": {"browseRoot": "Application.GVL_Demo", "arrayElements": 4, "browseMaxNodes": 500},
    "points": ["GVL_Demo.bRun", "GVL_Demo.rTemp", "GVL_Demo.udiCycles", "GVL_Demo.nEcho", "GVL_Demo.rEcho", "GVL_Demo.rReadOnly"]
  },
  "alarms": [
    {"id": "line-2-mixer-hot", "name": "Mixer temperature high", "tagName": "GVL_Demo.rTemp", "condition": "hi", "limit": 20, "deadband": 0.5, "priority": 2, "message": "{device}/{tag} at {value}, limit {limit}"}
  ],
  "dashboard": {
    "id": "line-2-screen", "name": "Line 2", "description": "The Line 2 screen.", "kind": "cards", "roles": [], "homeFor": [], "screens": [],
    "cards": [
      {"id": "t", "type": "value", "title": "Mixer temperature", "w": 3, "h": 2, "config": {"tag": "line-2/GVL_Demo.rTemp", "decimals": 1}},
      {"id": "tr", "type": "trend", "title": "Mixer temperature, last 15 minutes", "w": 6, "h": 3, "config": {"tags": ["line-2/GVL_Demo.rTemp"], "minutes": 15}},
      {"id": "al", "type": "alarms", "title": "Line 2 alarms", "w": 6, "h": 3, "config": {"outstanding": true, "limit": 8}}
    ]
  }
}
```

卡片的 `tag` 是设备 id、一个斜杠和点的名称。卡片类型、报警条件和画面的其余键，与 HotLoop 的[Glass 画面](/zh-hans/iot/dashboards/)和 [HTTP API](/zh-hans/iot/api/) 中相同。

## 配置器如何处理它

- **如果没有设备，它会创建设备**，并添加 `points` 中 PLC 有而设备没有的变量。
- **它从不写入 PLC。** 它创建的每个 tag 都是只读的，配置文件没有办法把某个 tag 标记为可写。
- **画面和报警缺失时它会创建**，只有当 `revision` 高于创建它们的那个时才替换。因此，有人在 HotLoop 中对画面所做的更改会保留，直到有意发布较新的配置文件。
- **它会持续查看。** 每五分钟一次，如果有一遍因为运行时或 HotLoop 尚未应答而无法完成，则会更早再看一次。
