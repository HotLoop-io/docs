---
title: "安装 HotLoop Edge {{hotloop}}"
description: "用 Helm 在 k3s 上，或用 Podman Quadlet 在工业 PC 上安装 HotLoop Edge，OPC UA 服务器和 Sparkplug 发布从首次启动起就已开启。"
sidebar:
  label: "安装"
---

您可以在同一个小时内让 Edge 读取您的机器，而且两种安装方式都能让它在启动它的 shell 关闭后继续运行。HotLoop Edge 首次发布于 4.18.10。镜像是 `ghcr.io/hotloop-io/hotloop-edge:{{hotloop}}`，支持 amd64、arm64 和 arm/v7，chart 是 `hotloop-edge`，与产品线其他产品在同一个 Helm 仓库。两者都无需登录即可拉取。简单的 `podman run` 是快速试用的办法，下面两种方式才是能持续运行的安装。

有集群就用 Helm，没有集群的工业 PC 或低成本设备用 Podman Quadlet。数据库只需选一次：TimescaleDB（默认）、普通 PostgreSQL，或完全不需要数据库容器的 SQLite 文件。

## 用 Helm 安装到集群

```bash
helm repo add hotloop https://hotloop.io/hotloop
helm repo update
helm install hotloop hotloop/hotloop-edge --version {{hotloop}} \
  --namespace hotloop --create-namespace
```

无论是哪个产品，release 都命名为 `hotloop`。数据库的卷、Secret 和 Service 都以 release 命名，所以保持这个名字，才能让站点以后升级到更大的产品。

这会部署 Edge，以及旁边运行在 PostgreSQL 17 上的 TimescaleDB 2.30.1，使用 20 Gi 的卷，保留 90 天历史。图表会在发行版的 Secret 中生成数据库密码、MCP 令牌和管理员密码，并在每次升级时重复使用。它还会生成 `<release>-secret-key`，也就是加密 HotLoop 保存的每一个设备密码的密钥。这把密钥是你数据的一部分，[Gateway 安装页面](/zh-hans/gateway/install/#在需要之前先备份密钥)说明了原因和备份方法。它们是同一把密钥。

要用普通 PostgreSQL 或 SQLite 文件，安装时把 `database.type` 设为 `postgresql` 或 `sqlite`。SQLite 文件是单个本地磁盘上的单个写入方，所以只能是一个副本，绝不能放在 NFS 上。以后更换数据库需要备份再恢复，因为新数据库一开始是空的。恢复方法见[备份](/zh-hans/iot/backup/)。

### 登录并打开第一个画面

用户是 `admin`。安装说明会打印读回密码的命令：

```bash
kubectl -n hotloop get secret hotloop \
  -o jsonpath='{.data.admin-password}' | base64 -d
kubectl -n hotloop port-forward svc/hotloop 8080:8080
```

打开 `http://localhost:8080`。每个变量都以只读方式启动，直到有人布防，而且在您决定这台设备可以驱动机械之前，`safety.allowWrites` 一直是 `false`。[写入门](/zh-hans/gateway/write-gate/)按顺序列出了每项检查。

### 让 OPC UA 服务器和 Sparkplug 发布对准您的工厂

两者从首次安装起就已开启。每一个在获得所需条件之前都保持空闲，所以都不会阻止安装或启动。把任何一个设为 `false`，它就不会创建监听器、Service、卷或 Ingress。

**OPC UA 服务器**是开启的（`opcuaServer.enabled`），端口 4840，开启认证，并带有自动生成的 `opcua-reader` 登录账户，管理员可在设置中看到。请把 `opcuaServer.endpointHost` 设为客户端访问该设备所用的名称，使证书与之匹配。[OPC UA 服务器](/zh-hans/edge/opc-ua-server/)介绍了安全模型，客户端通过 Safe writes 写入已启用的变量。

**盒子健康状态与主机挂载。** 图表的 OPC UA 服务器还会为 EmberNET 仪表板提供这个盒子自身的健康状态（CPU、内存、磁盘，以及代理写入文件时的实时抖动），并为仪表板创建一个只能读取变量和值的登录。它默认是开启的：图表把主机的根目录挂载到 `/host`，把它的 `/proc` 挂载到 `/host/proc`，两者都是只读，也不增加任何权限。执行受限 Pod Security 配置的集群会拒绝 hostPath，在那里你可以设置 `opcuaServer.dashboard.boxHealth.enabled: false`，不要设备也不要挂载，或设置 `opcuaServer.dashboard.boxHealth.hostMount: false`，保留设备，但磁盘和 CPU 读数会标为异常并说明需要挂载什么。其余内容见 [OPC UA 服务器](/zh-hans/edge/opc-ua-server/#设备健康面向-embernet-仪表板)。

**Sparkplug 发布**是开启的（`edgePublish.enabled`），并等待一个目的地。设置 `edgePublish.broker` 和 `edgePublish.group`，或者让管理员在设置的“报警和读数发往何处”中填写（那里保存的内容优先于这些值，边缘发布器在下次重启时采用）。也请设置 `edgePublish.node`，否则节点 id 就是发布名称。转发队列位于一个 1 Gi 的卷上，`edgePublish.queueMaxBytes` 默认为 64 MiB（约 248,000 条读数：以每秒 2,000 条读数、每条约 240 字节计，约两分钟），超过后最旧的读数会被丢弃并计数。`0` 表示不限，足够长的中断随后会把卷占满。边缘发布要求 `replicaCount` 为 1，否则 chart 会拒绝渲染。[边缘发布与 store-and-forward](/zh-hans/edge/edge-publish/) 介绍了上行链路中断时它的行为。

### 在真实工厂依赖 Edge 之前设置这些值

| 值 | 默认值 | 为什么要改 |
|---|---|---|
| `plant.name`, `plant.siteId` | `HotLoop`，空 | 工厂在画面、页面中以及对其他站点显示的名称。 |
| `global.timezone` | `America/New_York` | 计划和换班都按它运行。必须是真实的时区名称。 |
| `publicUrl` | 空 | 工厂 Wi-Fi 上的手机访问 HotLoop 所用的地址。没有它，通知里就没有返回链接。 |
| `safety.allowWrites` | `false` | 总开关。关闭时，任何地方都不会向机器写入。 |
| `historian.retentionDays` | `90` | 历史保留的天数。 |
| `database.postgresql.persistence.size` | `20Gi` | 你的历史存放在这里。按变量数量和上面的保留期来确定大小。 |
| `opcuaClient.persistence.enabled` | `false` | 添加受保护的 OPC UA 设备之前先启用，这样客户端证书在重启后仍然保留。 |
| `secretKey.existingSecret` | 空 | 由你自己管理、保存设备密码密钥的 Secret。如果用 `helm template` 渲染图表，就设置它。 |

## 用 Podman Quadlet 安装到 PC

Quadlet 把容器变成真正的 systemd 服务。它们在开机时启动，无需任何人登录，崩溃后自动重启，并把日志写入 journal。它需要 **Podman 5.0 或更高版本**。Debian Bookworm 自带的 Podman 4.3 没有 Quadlet，所以低成本设备请升级到 Trixie 或更新版本。请把数据库卷放在 USB SSD 上，不要放在 SD 卡上。

这些单元在 HotLoop 仓库 `deploy/quadlet/` 下的 `edge/` 目录中，名称与 IoT 和 Gateway 的相同。每个文件的说明见 [Podman Quadlet](/zh-hans/install/quadlet/)。

```bash
sudo cp hotloop.network hotloop.container hotloop-db.container \
  hotloop-db.volume hotloop-data.volume /etc/containers/systemd/

openssl rand -hex 24 | sudo podman secret create hotloop-db-password -
sudo podman run --rm ghcr.io/hotloop-io/hotloop-edge:stable gen-secret-key \
  | sudo podman secret create hotloop-secret-key -
printf '%s' 'a long admin password' \
  | sudo podman run --rm -i ghcr.io/hotloop-io/hotloop-edge:stable hash-password \
  | sudo podman secret create hotloop-admin-password-hash -

sudo systemctl daemon-reload
sudo systemctl start hotloop.service
sudo systemctl status hotloop.service hotloop-db.service
curl -s localhost:8080/api/status
```

然后打开 `http://<this box>:8080`，以 `admin` 登录。请把密钥的副本保存在这台设备之外，有了密钥，您就再也不用重新输入设备密码。

该单元发布 8080 端口。OPC UA 服务器（4840）和内置 MQTT 代理（1883）在容器内已开启，在 `hotloop.container` 中加一行 `PublishPort=` 就能从设备外部访问其中任何一个。Quadlet 单元与 chart 一样，默认保留 90 天历史。

使用普通 PostgreSQL 时，取 TimescaleDB 单元，在 `hotloop.container` 中加入 `Environment=HOTLOOP_HISTORIAN_TIMESCALE=false`。使用 SQLite 文件时，只用 `edge/sqlite/` 里的文件，不要用上一级目录的文件，因为它们的单元名相同：`hotloop.container`、`hotloop-data.volume`，以及两个 secret，`hotloop-secret-key` 和 `hotloop-admin-password-hash`。

这个单元跟随 `:stable`，定时器启用后由 Podman 推进它：

```bash
sudo systemctl enable --now podman-auto-update.timer
```

新镜像在启动过程中迁移数据库，如果无法启动，Podman 会换回上一个镜像。数据库容器不跟随 `:stable`，所以数据库何时升级由您决定。[安全更新](/zh-hans/install/auto-update/)说明更新做什么、回滚无法撤销什么，以及如何在您发话之前暂停更新。开启更新之前请先备份。

## 升级到更大的产品，不丢任何历史

从 IoT 升到 Edge 再升到 Gateway，每个设备、变量、实体、自动化、报警、用户和每一小时的历史都完整保留。在 Quadlet 上，就是把更大产品的 `hotloop.container` 和 `hotloop-db.container` 复制覆盖您的文件，Helm 的做法见[产品线](/zh-hans/products/)。这次迁移已在 Quadlet 上运行过，在同一个数据库卷上依次从 IoT 到 Edge 再到 Gateway，也在真实集群上以 `helm upgrade` 运行过。请先备份，升级后让设备继续留在它的产品上。

## 已在 systemd 和真实硬件上验证

Edge 的 Quadlet 单元已在 systemd 下以 rootless 方式运行，包括一次会迁移、无法启动并被回滚的更新。真实的低成本设备以 root 身份在 systemd 下运行，32 位 arm 镜像也已在真实硬件的裸机上运行过（2026-11-17）。

## 在 HotLoop Source License 下免费使用 Edge

HotLoop Edge 使用 HotLoop Source License Agreement 1.0。根据 HotLoop Source License Agreement 1.0，它可免费使用且源码可用。每个版本在发布四年后转为 AGPL-3.0 或更高版本。家庭使用免费，学校、非营利组织和政府机构为自身运营使用也免费。参见[许可页面](/zh-hans/license/)和[在企业中使用 HotLoop](/zh-hans/business/)。
