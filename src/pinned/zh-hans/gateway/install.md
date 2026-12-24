---
title: "安装 Gateway {{hotloop}}（Helm）"
description: "用已发布的 Helm 图表在 k3s 或任意 Kubernetes 上安装 HotLoop Gateway，登录，并在真实工厂看到它之前设置好关键项。"
sidebar:
  label: "安装"
---

HotLoop Gateway {{hotloop}} 以 amd64 和 arm64 的容器镜像（amd64 约 69 MB，arm64 约 65 MB）和一个 Helm 图表的形式发布。两者都无需登录即可拉取。它沿用 4.17.0 之前使用的名称，镜像 `ghcr.io/hotloop-io/hotloop` 和图表 `hotloop`，所以已经在运行它的人不必改动任何东西。已经在运行旧版本？不要在上面直接安装。[升级](/zh-hans/gateway/upgrading/)给出了从 4.17.0 升级的路径，只是一次普通的 `helm upgrade`，也给出了从 4.16.0 和 4.3.1 分步升级的路径。

真正运行它有两种方式：在任何 Kubernetes（包括 k3s）上用 Helm 图表，以及在不在集群里的机器上用 Podman Quadlet，见下文。我们没有提供 Docker 或 Compose 路径，从会随会话一起结束的 shell 里直接敲一条 `podman run` 也不算安装。

## Helm

```bash
helm repo add hotloop https://hotloop.io/hotloop
helm repo update
helm install hotloop hotloop/hotloop --version {{hotloop}} \
  --namespace hotloop --create-namespace
```

这会部署 Gateway，并在旁边部署一个 20 Gi 卷上的 TimescaleDB 2.30.1，保留 90 天的历史。数据库是一项设置 `database.type`：`timescaledb` 是默认值，`postgresql` 运行普通的 PostgreSQL 17，`sqlite` 则让 Gateway 运行在一个文件上，完全没有数据库 Pod，只用一个副本和本地存储，绝不用 NFS。以后在它们之间切换是一次备份加一次恢复，因为新数据库从空开始。已经存有 PostgreSQL 16 数据的机器会在下一次升级时自动升到 17，无需你做任何事，所以在动一个正在运行的工厂之前，请[先读这个过程](/zh-hans/gateway/upgrading/#从-41810-升级)。图表会在发布的 Secret 中生成数据库密码、MCP 令牌和管理员密码，并在每次升级时重复使用，所以 `helm upgrade` 绝不会在你不知情时换掉密码，也不会把你从自己的工厂登出。

## 在需要之前先备份密钥

图表还会生成第二个 Secret，`<release>-secret-key`（用上面的命令时是 `hotloop-secret-key`）。它保存的密钥用来加密 HotLoop 为设备保存的每一个密码：OPC UA、MQTT、HTTP、MTConnect 或 UniFi 设备的 `password`，API 密钥之类的 HTTP 和 MTConnect 头部值，发现功能所监听的每个其他 MQTT 代理的密码，以及每个历史库目标的密码。密钥从不在数据库里，也从不在备份里，所以装在笔记本电脑里带出门的转储只含密文，没有进入工厂的钥匙。

图表在升级之间保留这个 Secret，在 `helm uninstall` 之后也保留，因为留在卷上的数据库没有它就用不了自己的凭据。这也意味着**密钥是你的数据的一部分。** 没有它就启动 Gateway，每个带封存密码的设备都会一直停机并重试，报错会指出它需要的密钥名称。备份只能在挂载了该密钥的地方恢复，在其他任何地方 `--restore-from` 都会按名称拒绝。

所以要像备份集群里其他机密那样备份这个 Secret，并把它放在备份之外的别处。放在它所保护的备份旁边的密钥，什么也保护不了。

**只是渲染图表而不是安装它？请自带密钥。** 密钥由一个 `lookup` 生成，只有真正的 `helm install` 或 `helm upgrade` 才能执行它。任何运行 `helm template` 再应用结果的做法，每次渲染都会得到新密钥，下一次同步就会把所有封存的密码锁在门外。用 `hotloop gen-secret-key` 生成一个密钥，放进你自己管理的 Secret 的 `secret.key` 项，再在 `secretKey.existingSecret` 中写上这个 Secret 的名称。Helm、Fleet 和 EmberNet App Store 都是真正安装，不需要这样做。

写在 URL（`mqtt://user:pass@host`）或自由文本里的凭据仍是明文。请把它放进 `password`。哪些内容会被加密，完整列表见[设备凭据](/zh-hans/iot/protocols/#设备凭据)。

## 登录

用户是 `admin`。安装说明会打印读回密码的命令：

```bash
kubectl -n hotloop get secret hotloop \
  -o jsonpath='{.data.admin-password}' | base64 -d
kubectl -n hotloop port-forward svc/hotloop 8080:8080
```

打开 `http://localhost:8080`。那个 admin 账户只是用来引导的，不是重置开关。一旦它存在，修改 `auth.admin.password` 再升级不会有任何效果，所以有人在界面里设置的密码绝不会被下一次部署覆盖。

现在添加一台设备，发现它的标签，然后试着向其中一个写入。你写不进去。 每个标签一开始都是只读的，需要逐个启用，而 `safety.allowWrites` 在你决定这个 Pod 可以驱动机器之前一直保持关闭。任何人使用 HotLoop 的第一天，都不应该以冲压机做了没人要求的动作收场。

## 机器健康状况和宿主机挂载

图表的 OPC UA 服务器还会为 EmberNet 仪表板提供这台机器自身的健康状况（CPU、内存、磁盘，以及代理写入文件时的实时抖动），并为仪表板创建一个只能读取标签和值、别无其他权限的登录，其密码在升级之间保存在 Secret `<release>-opcua-dashboard` 中。挂载默认开启：图表把宿主机的根挂载到 `/host`，把它的 `/proc` 挂载到 `/host/proc`，两者都是只读，并且不增加任何权限。强制执行受限 Pod Security 配置的集群会拒绝 hostPath，所以在那里要设置 `opcuaServer.dashboard.boxHealth.enabled: false`，这样既没有设备也没有挂载，或者设置 `opcuaServer.dashboard.boxHealth.hostMount: false`，保留设备，但磁盘和 CPU 显示为无效，并说明需要挂载什么。Quadlet 的 drop-in 是 `deploy/quadlet/opcua-dashboard.conf`。

## 在真实工厂看到它之前要设置什么

把这些写进 values 文件，用 `-f` 安装。凡是下次升级还会用到的内容，不要靠 `--set`，因为你不会记得，升级也不会记得。

| 值 | 默认值 | 为什么要改 |
|---|---|---|
| `plant.name`, `plant.siteId` | `HotLoop`，空 | 工厂在画面、页面中以及对其他站点显示的名称。 |
| `global.timezone` | `America/New_York` | 排程、报表和换班都按它运行。必须是真实的时区名称（`America/Chicago`，而不是 `CST`），因为加载不了的时区会让启动停下来，而不是悄悄按 UTC 运行。 |
| `publicUrl` | 空 | 工厂 Wi-Fi 上的手机访问 HotLoop 所用的地址。没有它，通知里就没有返回链接，ntfy 也不会有确认按钮。 |
| `safety.allowWrites` | `false` | 总开关。关闭时，任何地方都不会向机器写入。部署经过审查后再打开。 |
| `safety.allowMcpWrites` | `true` | 允许代理通过同一道关口写入，自 4.19.4 起开启。它跟随总开关：`safety.allowWrites` 关闭时，什么都不写，代理也不例外。设为 `false` 后，代理仍可读取整个工厂，但永远不写入。图表总会设置 MCP 令牌，所以 `/mcp` 从不开放。 |
| `database.postgresql.persistence.size` | `20Gi` | 你的历史数据存放在这里。按标签数量和 `historian.retentionDays`（90）来定大小。 |
| `logbook.retentionDays` | `90` | [日志簿](/zh-hans/iot/logbook/)保留实体状态变化的天数。`0` 表示一直保留到卷写满，Gateway 会在启动时就此给出警告。 |
| `secretKey.existingSecret` | 空 | 你自己管理的、保存设备密码密钥的 Secret。留空则由图表创建一个。如果你用 `helm template` 渲染图表，请设置它。 |
| `database.type` | `timescaledb` | 应用运行在哪种数据库上：`timescaledb`、`postgresql` 或 `sqlite`。这是一项设置，不是另一个镜像。 |
| `plant.latitude`, `plant.longitude` | 空 | 工厂的位置，十进制度数，这样[太阳](/zh-hans/iot/sun/)就在机器上计算。两个都填或都不填。 |
| `edgePublish.queueMaxBytes` | `67108864` | 通过 Sparkplug 向上发布时，断线队列的上限，64 MiB。超过后最旧的读数会被丢弃并计数。`0` 表示不限，足够长的断线随后会把卷写满。 |
| `database.postgresql.enabled` | `true` | 设为 `false` 并填写 `database.external`，即可使用你自己的 PostgreSQL。有 TimescaleDB 扩展时得到超表，没有时用原生分区。 |
| `opcuaClient.persistence.enabled` | `false` | 在添加带安全设置的 OPC UA 设备之前打开它。不打开的话，客户端证书重启后无处留存，设备会拒绝连接，而不是让你在每次重新部署后在两端重新批准信任。 |
| `ingress` | 开启，任意主机 | Ingress 会响应您的 ingress 类所服务的任何主机。设置 `ingress.hosts[0].host` 可将其固定为一个名称，设置 `ingress.enabled: false` 则不使用。 |

写入默认是关闭的，这正是重点。即使 `safety.allowWrites` 打开，标签在你单独启用之前仍是只读的，每个值都要对照标签的范围检查，超出就拒绝，绝不截断。[写入关口](/zh-hans/gateway/write-gate/)按顺序列出了每一项检查。

## Podman Quadlet

适用于不在集群里的机器。Quadlet 把容器变成真正的 systemd 服务：它们在开机时启动，不需要有人登录，挂掉后会重启，并把日志写入 journal。它需要 **Podman 5.0 或更新版本**。Debian Bookworm 自带的是 4.3，完全没有 Quadlet，所以低成本 ARM 开发板需要 Debian Trixie 或更新版本。把数据库卷放在 USB SSD 上，不要放在 SD 卡上。

这些单元在 HotLoop 仓库的 `gateway/` 目录下的 `deploy/quadlet/` 里。[Podman Quadlet](/zh-hans/install/quadlet/)解释了每个文件。

```bash
sudo cp hotloop.network hotloop.container hotloop-db.container \
  hotloop-db.volume hotloop-data.volume /etc/containers/systemd/

openssl rand -hex 24 | sudo podman secret create hotloop-db-password -
sudo podman run --rm ghcr.io/hotloop-io/hotloop:stable gen-secret-key \
  | sudo podman secret create hotloop-secret-key -
printf '%s' 'a long admin password' \
  | sudo podman run --rm -i ghcr.io/hotloop-io/hotloop:stable hash-password \
  | sudo podman secret create hotloop-admin-password-hash -

sudo systemctl daemon-reload
sudo systemctl start hotloop.service
sudo systemctl status hotloop.service hotloop-db.service
curl -s localhost:8080/api/status
```

然后打开 `http://<this box>:8080`，以 `admin` 登录。三个机密是数据库密码、设备密码密钥（出于和上面相同的原因，请把它备份在这台机器以外的地方）和管理员密码的 bcrypt 哈希，绝不是密码本身。该单元保留 90 天的历史，并跟随 `:stable`。

用普通 PostgreSQL 代替 TimescaleDB，就是同一个单元，只在 `hotloop.container` 里加上 `Environment=HOTLOOP_HISTORIAN_TIMESCALE=false`。SQLite 文件用的是 `gateway/sqlite/` 里的文件，不要用上一级目录里的任何文件，因为它们共用单元名称：`hotloop.container` 和 `hotloop-data.volume`，以及两个机密 `hotloop-secret-key` 和 `hotloop-admin-password-hash`。

每台机器只需启用一次 Podman 的定时器，Gateway 就会自己更新：

```bash
sudo systemctl enable --now podman-auto-update.timer
```

数据库容器，因此数据库升级始终是由您来迈出的一步不跟随 `:stable`，而且无法启动的更新会被回滚。[安全更新](/zh-hans/install/auto-update/)说明了一次更新做什么、回滚无法撤销什么，以及如何在你发话之前暂停更新。这些是真正运行过的单元：在 systemd 下以无 root 方式运行，包括一次先迁移、随后无法启动并被回滚的更新。此后它也已在裸机上运行过（2026-11-17）。

## 接下来

添加一台设备，发现它的标签，看着数据进来。[协议](/zh-hans/iot/protocols/)说明了每个驱动被验证到什么程度，包括 2026-11-17 在裸机上运行过的两个，S7comm 和 EtherNet/IP。如果你在 EmberCORE 下运行它，EmberCORE 会自己找到它，并通过集群内地址代理它，无需 ingress。

## 许可

HotLoop Gateway 使用 HotLoop Source License Agreement 1.0。根据 HotLoop Source License Agreement 1.0，它可免费使用且源码可用。每个版本在发布四年后转为 AGPL-3.0 或更高版本。家庭使用免费，学校、非营利组织和政府机构为自身运营使用也免费。参见[许可页面](/zh-hans/license/)和[在企业中使用 HotLoop](/zh-hans/business/)。
