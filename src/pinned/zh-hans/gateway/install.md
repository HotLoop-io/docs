---
title: "安装 Gateway {{hotloop}}（Helm）"
description: "在 k3s 或任意 Kubernetes 上用 Helm chart 安装 HotLoop Gateway，登录，并在真实工厂依赖它之前设置少数几个关键值。"
sidebar:
  label: "安装"
---

今天，您就能让 Gateway 历史库在您的集群上运行。HotLoop Gateway {{hotloop}} 以 amd64 和 arm64 的容器镜像（amd64 约 70 MB，arm64 约 65 MB）和 Helm chart 两种形式发布。两者都无需登录即可拉取。它沿用 4.17.0 之前的名称，镜像是 `ghcr.io/hotloop-io/hotloop`，chart 是 `hotloop`，所以正在运行的用户无需改动任何东西。已经在运行旧版本？请按[升级](/zh-hans/gateway/upgrading/)操作，不要在上面直接安装。从 4.17.0 起，这只是一次普通的 `helm upgrade`，从 4.16.0 和 4.3.1 起则分步进行。

有两种安装方式能让 Gateway 在启动它的 shell 关闭后继续运行：可在任意 Kubernetes（包括 k3s）上使用的 Helm chart，以及下文面向不属于集群的设备的 Podman Quadlet。简单的 `podman run` 是快速试用的办法，这两种才是安装。

## 用 Helm 安装到集群

```bash
helm repo add hotloop https://hotloop.io/hotloop
helm repo update
helm install hotloop hotloop/hotloop --version {{hotloop}} \
  --namespace hotloop --create-namespace
```

这会部署 Gateway，并在旁边部署 TimescaleDB 2.30.1，使用 20 Gi 的卷，保留 90 天历史。数据库是一项设置 `database.type`：`timescaledb` 是默认值，`postgresql` 运行普通 PostgreSQL 17，`sqlite` 让 Gateway 运行在一个文件上，完全没有数据库 pod，只用一个副本和本地存储，绝不使用 NFS。以后在它们之间切换需要一次备份和恢复，因为新数据库一开始是空的。已经保存着 PostgreSQL 16 数据的设备，会在下一次升级时自动升到 17，无需您执行任何操作，所以在动运行中的工厂之前，请先[阅读这个过程](/zh-hans/gateway/upgrading/#从-41810-升级)。chart 会在 release 的 Secret 中生成数据库密码、MCP 令牌和管理员密码，并在每次升级时复用，所以 `helm upgrade` 会保留所有密码，您也始终保持登录在自己的工厂里。

## 在需要之前先备份密钥

chart 还会生成第二个 Secret，`<release>-secret-key`（用上面的命令时是 `hotloop-secret-key`）。它保存的密钥用来加密 HotLoop 为设备保存的每一个密码：OPC UA、MQTT、HTTP、MTConnect 或 UniFi 的 `password`，API 密钥之类的 HTTP 和 MTConnect 头部值，发现功能所监听的其他每个 MQTT 代理的密码，以及每个历史库目标的密码。密钥存放在数据库之外，也在所有备份之外，所以装在笔记本里被带出门的转储文件只含密文，没有打开工厂的钥匙。

chart 会在升级期间保留这个 Secret，`helm uninstall` 之后也会保留，因为留在卷上的数据库没有它，其凭据就毫无用处。这也意味着**密钥是您数据的一部分。**没有它就启动 Gateway，每个带密封密码的设备都会停着不断重试，并报出点名所需密钥的错误。备份会在该密钥挂载的位置恢复，在其他任何位置，`--restore-from` 都会点名拒绝。

所以请像备份集群其他密钥一样备份这个 Secret，并让它远离您的备份。与它所保护的备份放在一起的密钥，什么也保护不了。

**只是渲染图表而不是安装它？请自带密钥。** 密钥由一个 `lookup` 生成，只有真正的 `helm install` 或 `helm upgrade` 才能执行它。任何运行 `helm template` 再应用结果的做法，每次渲染都会得到新密钥，下一次同步就会把所有封存的密码锁在门外。用 `hotloop gen-secret-key` 生成一个密钥，放进你自己管理的 Secret 的 `secret.key` 项，再在 `secretKey.existingSecret` 中写上这个 Secret 的名称。Helm、Fleet 和 EmberNET App Store 都是真正安装，不需要这样做。

要让凭据被加密，请把它放在 `password` 中，因为写进 URL（`mqtt://user:pass@host`）或自由文本里的凭据会以明文保留。哪些内容会被加密，完整清单见[设备凭据](/zh-hans/iot/protocols/#设备凭据)。

## 登录并打开第一个画面

用户是 `admin`。安装说明会打印读回密码的命令：

```bash
kubectl -n hotloop get secret hotloop \
  -o jsonpath='{.data.admin-password}' | base64 -d
kubectl -n hotloop port-forward svc/hotloop 8080:8080
```

打开 `http://localhost:8080`。管理员账户是初始引导，不是重置开关。账户一旦存在，修改 `auth.admin.password` 再升级不会有任何变化，所以有人在界面里设置的密码，在下一次部署后依然保留。

现在添加一台设备，发现它的变量，并尝试向其中一个写入。每个变量都以只读方式启动，并逐个布防，在您决定这个 pod 可以驱动机械之前，`safety.allowWrites` 一直关闭。您使用 HotLoop 的第一天，以每台机器只做您要求的事结束。

## 机器健康状况和宿主机挂载

图表的 OPC UA 服务器还会为 EmberNET 仪表板提供这台机器自身的健康状况（CPU、内存、磁盘，以及代理写入文件时的实时抖动），并为仪表板创建一个只能读取标签和值、别无其他权限的登录，其密码在升级之间保存在 Secret `<release>-opcua-dashboard` 中。挂载默认开启：图表把宿主机的根挂载到 `/host`，把它的 `/proc` 挂载到 `/host/proc`，两者都是只读，并且不增加任何权限。强制执行受限 Pod Security 配置的集群会拒绝 hostPath，所以在那里要设置 `opcuaServer.dashboard.boxHealth.enabled: false`，这样既没有设备也没有挂载，或者设置 `opcuaServer.dashboard.boxHealth.hostMount: false`，保留设备，但磁盘和 CPU 显示为无效，并说明需要挂载什么。Quadlet 的 drop-in 是 `deploy/quadlet/opcua-dashboard.conf`。

## 在真实工厂依赖 Gateway 之前设置这些值

把它们放进 values 文件，用 `-f` 安装。用 `--set` 传入的内容在下次升级时就没了，所以您还会再用到的设置应当放进 values 文件。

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

每个变量都以只读方式启动，这保护您的设备。即使 `safety.allowWrites` 已开启，变量在您单独布防之前仍然只读，每个值都会按变量的范围检查，超出范围就拒绝，绝不截断。[写入门](/zh-hans/gateway/write-gate/)按顺序列出了每项检查。

## 用 Podman Quadlet 安装到设备

不属于集群的设备请使用 Quadlet。它把容器变成真正的 systemd 服务，开机时启动，无需任何人登录，崩溃后自动重启，并把日志写入 journal。它需要 **Podman 5.0 或更高版本**。Debian Bookworm 自带的 Podman 4.3 没有 Quadlet，所以低成本设备请升级到 Trixie 或更新版本。请把数据库卷放在 USB SSD 上，不要放在 SD 卡上。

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

然后打开 `http://<this box>:8080`，以 `admin` 登录。三个密钥分别是数据库密码、设备密码密钥（出于与上文相同的原因，请备份到这台设备之外）和管理员密码的 bcrypt 哈希，哈希代替密码本身。该单元保留 90 天历史，并跟随 `:stable`。

想用普通 PostgreSQL 而不是 TimescaleDB，请在 `hotloop.container` 中加入 `Environment=HOTLOOP_HISTORIAN_TIMESCALE=false`。使用 SQLite 文件时，只用 `gateway/sqlite/` 里的文件，不要用上一级目录的文件，因为它们的单元名相同：`hotloop.container` 和 `hotloop-data.volume`，以及两个 secret，`hotloop-secret-key` 和 `hotloop-admin-password-hash`。

每台机器只需启用一次 Podman 的定时器，Gateway 就会自己更新：

```bash
sudo systemctl enable --now podman-auto-update.timer
```

数据库容器不跟随 `:stable`，所以数据库何时升级由您决定，无法启动的更新会被回滚。[安全更新](/zh-hans/install/auto-update/)说明更新做什么、回滚无法撤销什么，以及如何在您发话之前暂停更新。这些是真正运行过的单元：在 systemd 下以 rootless 方式运行，包括一次会迁移、无法启动并被回滚的更新。此后它也已在裸机上运行过（2026-11-17）。

## 添加第一台设备，看着变量陆续到达

添加一台设备，发现它的标签，看着数据进来。[协议](/zh-hans/iot/protocols/)说明了每个驱动被验证到什么程度，包括 2026-11-17 在裸机上运行过的两个，S7comm 和 EtherNet/IP。如果你在 EmberCORE 下运行它，EmberCORE 会自己找到它，并通过集群内地址代理它，无需 ingress。

## 在 HotLoop Source License 下免费使用 Gateway

HotLoop Gateway 使用 HotLoop Source License Agreement 1.0。根据 HotLoop Source License Agreement 1.0，它可免费使用且源码可用。每个版本在发布四年后转为 AGPL-3.0 或更高版本。家庭使用免费，学校、非营利组织和政府机构为自身运营使用也免费。参见[许可页面](/zh-hans/license/)和[在企业中使用 HotLoop](/zh-hans/business/)。
