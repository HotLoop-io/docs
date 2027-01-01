---
title: "推送到租户的工作站"
description: "把一个流程文件及其 FlowLab 图表依次放到租户运行的每个 Flow 上，每台都做检查，失败的会被还原。"
---

EmberNET 中的一个租户可以运行多个 HotLoop Flow 安装，每个工厂或每条产线一个。我们把每一个称为一个工作站。本页把同一个流程文件，也就是同一套 FlowLab 图表，部署到所有工作站，逐个检查，并把失败的工作站还原。

简单说，`hotloop-flow stations push -tenant acme -file flows.json` 会向 EmberNET 显示为 `acme` 正在运行的工作站逐个推送。如果某个工作站之后状态不对，这个工作站就回到原来的状态，推送随即停止。如果该文件会重启一个正在运行的记录器，在您确认同意重启之前什么都不会发生。

## 工作站从哪里来

不用有人手动输入工作站。列表就是 EmberNET 仪表板为该租户显示为正在运行的那一份，与它的 Running Apps 页面相同。它包含带有 `hotloop-flow` 标签、正在运行且属于该租户的每个应用。仪表板报告了 Flux 地址时，通过该地址访问工作站，否则通过它的集群地址。请在能解析该地址的位置运行推送。

租户必须始终指明，一次推送只针对这一个租户。向仪表板查询时使用您的仪表板令牌，并把您限定在您能看到的租户内。返回结果会再核对一次：属于其他租户的行会被丢弃并计数，绝不使用。没有任何 Flow 在运行的租户会返回错误。

## 命令

```bash
hotloop-flow stations list -tenant acme
hotloop-flow stations push -tenant acme -file flows.json -note "new line 3 logger"
```

仪表板地址来自 `-dashboard` 或 `HOTLOOP_FLOW_DASHBOARD_URL`，其令牌来自 `-dashboard-token-file` 或 `HOTLOOP_FLOW_DASHBOARD_TOKEN`。工作站接受的令牌来自 `-token-file` 或 `HOTLOOP_FLOW_TOKEN`，与 `hotloop-flow deploy` 相同。用 `hotloop-flow token` 生成它，并把这个令牌作为带有 `flows.read`、`flows.write` 和 `status.read` 的 API 令牌发给每个工作站。普通的部署令牌只有前两项，而检查需要第三项才能读取每个工作站的图表。同一租户的工作站使用同一个令牌。

| 标志 | 作用 |
|---|---|
| `-dry-run` | 为每个工作站做规划，但不更改任何一个。显示当前运行的内容、每台会重启什么，以及哪些无法规划。 |
| `-confirm-restart` | 您同意本次推送可以重启正在运行的记录器。 |
| `-window 02:00-04:00` | 预先同意重启的时间段，在 `-window-zone`（IANA 名称，省略则为 UTC）中解释。窗口内的推送会继续进行。可以跨过午夜，如 `22:00-02:00`。 |
| `-settle 5s` | 在检查判定工作站的图表未运行之前，图表有多长时间来启动。 |
| `-json` | JSON 格式的报告。 |

退出状态 0 表示每个工作站都已完成。3 表示某个工作站失败，推送已停止，4 表示推送在等您同意重启。5 表示有工作站被跳过，因为它们没有响应，或者无法制定计划。

## 一次推送做什么

它先为所有工作站制定计划，不改动任何一个。对每个工作站，它读取运行中的流程文件和修订版本，找到可回退的部署记录，并列出它的图表。接着算出该文件会重启哪些正在运行的记录器。然后，如果没有需要确认的地方，就按名称顺序逐个工作站推进。

1. **部署**文件，使用计划所见到的修订版本，这样期间别人做的部署会被拒绝，绝不会被覆盖。只有变化的部分才会重启。凭据从不随之传送。每个工作站保留自己的密码，仪器的写入保持关闭，直到该工作站上的人把它打开。
2. **检查。**工作站必须返回所有工作站应有的那个修订版本。修订版本来自文件内容，所以同一个文件在各处都是同一个修订版本。推送在开始前会说明它是哪一个。文件中每个自行启动的图表都必须在工作站上，没有问题，并且在稳定时间内处于运行或已完成状态。有节点没有启动，同样会使检查失败。
3. **检查失败的工作站会被还原。**它会作为一次独立部署回滚到原来所在的部署，然后检查它是否回到了旧的修订版本。推送在这里停止。

报告会说明每个工作站发生了什么：

| 状态 | 含义 |
|---|---|
| `done` | 已部署并通过检查。 |
| `unchanged` | 已经是这个修订号，且图表都正常。 |
| `failed` | 未部署（工作站拒绝了，或其间有人部署过），或已是这个修订号但不正常。没有任何更改。 |
| `reverted` | 未通过检查，已回到原有的修订号。 |
| `revert-failed` | 未通过检查，且无法还原。这台需要人工处理。 |
| `skipped` | 未触碰。它没有应答，或者没有其运行修订号的部署记录，所以失败的推送无法在那里撤销。请手动向它部署一次，或修复链路，然后再次推送。 |
| `not-started` | 推送在这个工作站之前就停止了。它保持原样。 |
| `planned` | 试运行的结果。 |

被跳过的工作站不会让推送停止。推送可以重复执行：已经在该修订版本上的工作站标记为 `unchanged`，所以第二次推送只完成第一次没有做完的部分。

## 重启

自行启动的图表就是一个记录器。部署修改过的图表会重启它，被移除的图表会停止。如果一次推送会对正在运行的记录器这样做，它会在动任何东西之前停下。报告列出每个工作站和每个记录器。之后，下面三件事中的任何一件都可以让它继续：

- 在终端中运行命令时，您在提示处回答是；
- 您传入 `-confirm-restart`；
- 当前时间在您用 `-window` 给定的窗口内。

没有其中之一，什么都不会重启。没有变化的图表保持其运行，新的图表则直接启动。

## 从一个实例推送，以及面向智能体

一个实例可以通过自己的管理 API 向所属租户的工作站推送，MCP 工具 `list_stations` 和 `push_to_stations` 走的就是这条路径。请把下面这四项都设置好，写在配置文件的 `stations:` 下，或用环境变量。这样 `GET /stations` 和 `POST /stations/push` 这两个路由就会出现。缺了它们，这两个路由就不存在。

| 设置 | 环境变量 | 说明 |
|---|---|---|
| `stations.dashboardUrl` | `HOTLOOP_FLOW_STATIONS_DASHBOARD_URL` | 了解该租户各安装的 EmberNET 仪表板。 |
| `stations.tenant` | `HOTLOOP_FLOW_STATIONS_TENANT` | 该实例为其推送的唯一租户。请求不能指定其他租户。 |
| `stations.dashboardTokenFile` | `HOTLOOP_FLOW_STATIONS_DASHBOARD_TOKEN_FILE` | 存放仪表板令牌的文件。 |
| `stations.deployTokenFile` | `HOTLOOP_FLOW_STATIONS_DEPLOY_TOKEN_FILE` | 存放工作站所接受的部署令牌的文件。 |

在图表（chart）里它们是 `stations.dashboardUrl`、`stations.tenant`、`stations.dashboardTokenSecret` 和 `stations.deployTokenSecret`，每个 Secret 只放一个令牌，并以文件方式挂载。使用 Podman 和 Quadlet 时，它们是[部署 Flow](/zh-hans/flow/deploying/)中的四个环境变量和两个挂载的密钥。要么四项全设，要么一项都不设：只设了部分的 chart 渲染会被拒绝，只设了部分的启动也一样。

`POST /stations/push` 需要 `flows.write`，接受 `{flows, note, confirmRestart, window, windowZone, dryRun}`。省略 `flows` 就推送本实例正在运行的内容。它返回同样的报告，外加 `ok`，推送会以 `stations.push` 记入审计日志。`GET /stations` 需要 `flows.read`。等待确认的推送会返回 `needsConfirm` 为 true，并且没有改动任何东西。请带上 `confirmRestart` 或一个时间窗口重新发送。

## 已运行的对象

仪表板的响应由一个替身提供，因为仪表板需要一位已登录的人和一个集群。仪表板列表的结构是从真实仪表板上针对一个真实租户读取的。请用 `stations list` 和 `-dry-run` 检查，仪表板给出的地址在您运行推送的位置是可访问的。
