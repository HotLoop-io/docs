---
title: "将 Gateway 升级到 {{hotloop}}"
description: "升级 HotLoop Gateway 并保住您的数据。五条路径涵盖普通的 helm upgrade、新增的迁移以及向 PostgreSQL 17 的转换。"
sidebar:
  label: "升级"
---

通往 {{hotloop}} 的每条路径都会保住您的数据，而五条路径各不相同，所以先找到您的路径：

- **从 4.25.7 起**是一次普通的 `helm upgrade`，新增四个迁移和一个录像卷。在摄像头被设置为录像之前，这个卷处于闲置状态。
- **从 4.24.7 起**是一次普通的 `helm upgrade`，有两个迁移，并为 OPC UA 服务器开启 X.509 登录。
- **从 4.22.1 起**是一次普通的 `helm upgrade`，有五张新表和新列，以及用于设备健康状况的只读主机挂载。请检查您的 Pod Security 配置。
- **从 4.18.11 起**是一次普通的 `helm upgrade`。有两项改动会改变运行中工厂的行为，所以请先阅读。
- **从 4.18.10 起**，数据库引擎会在您脚下转到 PostgreSQL 17，所以请在它发生之前就知道。

发布说明一次只涵盖一跳，没有一份涵盖跨越某个版本的跳跃。本页涵盖上面的路径，所以请找到您的路径，在触碰运行中的工厂之前把它读完。

:::caution[如果来自 4.20.2 或更早：把所有使用 Basic256 的 OPC UA 客户端改到 Basic256Sha256]
4.21.0 在升级和新安装中都默认关闭了 `Basic128Rsa15` 和 `Basic256`。服务器不再列出它们，并拒绝按名称请求它们的客户端。请检查您的 OPC UA 客户端里是否有只会说 `Basic256` 及更旧的（Ignition 的连接会显示），并把它改到 `Basic256Sha256`。无法更改的客户端用 `HOTLOOP_OPCUA_SERVER_ALLOW_DEPRECATED_POLICIES=true`（chart 的 `opcuaServer.allowDeprecatedPolicies: true`）即可重新工作，服务器会在启动时说明这一点。4.21.0 还新增了迁移 0027，一张新表，所以除此之外升级就是一次普通的 `helm upgrade`。发布检查在已迁移的结构上启动了 4.20.2 并且运行成功，所以回滚依然安全。
:::

:::note[旧版 chart 通过 URL 获取]
chart 仓库的索引保留 Gateway 的 chart 直到 4.18.10，因此 `hotloop/hotloop --version 4.18.10` 可以解析。IoT 和 Edge 从 4.18.10 开始。
:::

## 从 4.25.7 升级

一次普通的 `helm upgrade` 不会改动设备上已有的任何东西。首次启动时运行四个迁移，每个只做新增：`0033_protocol_definitions`、`0034_energy_role`、`0035_camera_recording` 和 `0036_net_finds_adapters`。升级不会新增 Secret，也不会更改任何默认值。

- **Chart 会新增一个录制卷。** `recordings.persistence` 默认为 50Gi。在有摄像机被设为录制之前它什么也不做。

## 从 4.24.7 升级

一次普通的 `helm upgrade`，设备上已有的任何东西都不会变。首次启动时运行两项迁移，每项都只做新增：`0031_unifi_known_home` 和 `0032_security_levels`。回退到 4.24.7 会在新的数据库结构上运行，并且是这样测试过的。

- **OPC UA 服务器上的 X.509 登录已开启。** 图表中 `opcuaServer.allowX509` 为 `true`，证书只会以管理员绑定的那个用户的身份登录。
- **代理的 Service 按名称发布 1883 和 8883。** 无论 Pod 监听哪个端口，集群里的每个客户端仍然调用 `<release>-broker:1883`，所以使用节点网络、与节点自己的代理并存的 Pod，无需您做任何更改就能工作。

## 从 4.22.1 升级

一次普通的 `helm upgrade`，设备上已有的任何东西都不会改变。首次启动时运行五个迁移，每个只做新增：`0028_unifi_port_cycles`、`0029_energy`、`0030_energy_demand`、`0031_unifi_known_home` 和 `0032_security_levels`。[从 4.24.7 升级](#从-4247-升级)中的两个默认值在这里同样适用。在 4.22.1 上做的备份可以在这里恢复。在这里做的备份不能恢复到更旧的版本，所以升级前请先在当前版本上做一份。

- **chart 现在以只读方式挂载主机，用于设备健康状态。** Gateway 和 Edge 的 chart 会挂载主机的根目录和 `/proc`，让 EmberNET 仪表板可以读取设备的磁盘、CPU 和内存。不会增加任何权限。使用 restricted Pod Security 配置的集群会拒绝 hostPath，所以在那里请在升级前设置 `opcuaServer.dashboard.boxHealth.enabled: false`。具体取值见[安装 Gateway](/zh-hans/gateway/install/#机器健康状况和宿主机挂载)。
- **已完成的功能现在默认开启。** 凡是 chart 里有该功能的地方，`broker.enabled`、`opcuaServer.enabled`、`reports.enabled`、`backup.enabled`（每天，`backup.interval: 24h`）、包含所有报警通道的 `notify.enabled`、`edgePublish.enabled`、`monitoring.serviceMonitor.enabled`（仅在安装了 Prometheus operator 的 CRD 时才生成）和 `ingress.enabled` 都为 true。Ingress 没有主机名，所以它会响应您的 ingress 类所服务的任何主机：设置 `ingress.hosts[0].host` 可把它固定到一个名称。没有发送目标的报警通道或 edge 发布器会等待并给出说明，管理员在设置的“报警和读数发往何处”中为它指定目标。您自己文件里设置的值仍然优先，每个设为 `false` 的项都不会生成监听器、Service、卷或 Ingress。
- **新增一个只能读取的登录。** chart 在这个版本首次安装时创建 `embernet-dashboard-read` 及其 Secret `<release>-opcua-dashboard`，并且从不轮换它。
- **UniFi 命令已就绪，并以只读方式启动。** 有五种点可以向控制台下指令，每一种在有人给该变量布防之前都保持只读。控制台账户必须是本地 Administrator，它们才能工作。
- **Quadlet 升级单元会自动跳过。** `hotloop-db-upgrade` 仅在卷里仍有 PostgreSQL 16 数据时才运行，所以在已经是 17 的设备上它显示为未激活，而不是失败。请从 `deploy/quadlet/` 获取新的单元文件。
- **卸载时 chart 会保留凭据 Secret，** 与数据库卷一样。要从头开始，请把 Secret 和卷一起手动删除。

## 从 4.18.11 升级

您得到的：通过 MCP 的代理现在可以写入，您写入缩放变量的值会按您的本意落入寄存器。CODESYS 运行时按程序员给变量起的名字读取。HotLoop 还可以把读数和系统日志发送到 Kafka 代理。基于 UADP 的 OPC UA PubSub 双向工作，Store 安装会让您以自己的身份登录。[4.19.4 发布说明](/zh-hans/releases/hotloop-4-19-4/)有完整清单，[4.19.5](/zh-hans/releases/hotloop-4-19-5/)是它的多架构构建，[4.19.8](/zh-hans/releases/hotloop-4-19-8/)增加了一项 Logbook 修复和可搜索整座工厂的变量选择器。4.19.0 到 4.19.3、4.19.6 和 4.19.7 打了标签但从未发布，所以没有一个可以作为升级的起点。

```bash
helm repo update
helm upgrade hotloop hotloop/hotloop --version {{hotloop}} \
  --namespace hotloop --reset-then-reuse-values
```

`hotloop-edge`、`hotloop-iot` 和 `hotloop-relay` 也一样。数据库自 4.18.11 起已经是 PostgreSQL 17，这里没有任何东西改变它，所以回到 4.18.11 的 `helm rollback` 可行。

- **代理可以写入。** `allowMcpWrites` 在代码和三个 chart 中默认开启。已开启 `allowWrites` 且从未设置 `allowMcpWrites` 的部署，会在这次升级时通过与界面相同的闸门获得代理写入能力。已保存 `allowMcpWrites: false` 的部署保持关闭。如果您希望代理只读，请在升级前把它设为 `false`。
- **MCP 端点始终有令牌。** 从未设置令牌的独立二进制或 Quadlet 单元会在首次启动时自己生成一个，并保存在它的数据库里。`hotloop mcp-token` 会打印它，而指向 `/mcp` 却没有令牌的代理会停止工作，直到您把这个令牌给它。
- **带缩放的变量。** 向缩放为 0.1 的变量写入 55.5，寄存器里得到的是 555，以前得到的是 55。如果有人为了绕开这个问题而输入原始计数值，现在会发送十倍的量。请检查每一个带缩放或偏移、且有人手动写入（来自自动化或配方）的变量，并在升级的同一步骤里把这些数值改成工程值。
- **时间一律带 `Z`。** API 写出的每个时间都是 UTC。以前解析您本地偏移量的脚本现在得到的是 `Z`。
- **一个迁移，** `0026`，给历史数据库目标新增一个 `options` 列，对所有已有的目标都是空值。

## 从 4.18.10 升级

您得到的：数据库现在是 PostgreSQL 17，设备会自行转换。您还得到支持 SNMP 和 BACnet/IP 的[集成](/zh-hans/iot/integrations/)、信息亭登录、报警升级，以及可安装到手机上的界面。[4.18.11 发布说明](/zh-hans/releases/hotloop-4-18-11/)有清单。下面是升级前要读的部分。

PostgreSQL 只打开它自己主版本的数据目录，所以单纯换镜像会让每台现有设备留下一个无法启动的数据库。HotLoop 省去您的转储和重新加载：升级后的首次启动会在数据库之前运行一个脚本，由这个脚本完成转换。

```bash
helm repo update hotloop
helm upgrade <release> hotloop/hotloop --version {{hotloop}} --reset-then-reuse-values
```

`hotloop-edge` 和 `hotloop-iot` 同样如此。请先在 4.18.10 上做一次备份，并复制到设备之外。HotLoop 自己的备份是由运行中的应用通过运行中的数据库完成的，所以不能在数据库启动之前运行的那一步里做。

### 从 4.18.10 首次启动时会发生什么

- **数据库 Pod 停留在 `Init`，应用等待它。** 在 chart 中，这是数据库 Pod 上的两个 init 容器：旧镜像交出它的 PostgreSQL 16 安装，新镜像以复制模式运行 `pg_upgrade`，写入旧目录旁边的新目录。它会启动一次新服务器来证明能够打开，之后才交换名称。耗时取决于您的数据量，所以数据量大时第一次请查看日志：`kubectl logs <release>-postgresql-0 -c pg-upgrade`。在 Quadlet 上是 `hotloop-db-upgrade.container`，一个 oneshot 单元，数据库单元依赖它：`journalctl -u hotloop-db-upgrade`。
- **它需要的空闲空间大致与您的数据量相当，并且在开始前先检查。** 如果空间不够，它会在 16 的数据保持原样、数据库未启动的情况下停止。请释放磁盘后重新开始。
- **`pgdata.pg16` 会留在卷上，由您决定何时删除。** 旧目录被改名后留在原地。它是升级时刻完整的 PostgreSQL 16 数据库，既是您的备份，也是您的退路，大小与数据库相同。当设备已在 17 上运行了您想要的时长：

  ```bash
  # chart
  kubectl -n hotloop exec hotloop-postgresql-0 -c postgresql -- rm -rf /var/lib/postgresql/data/pgdata.pg16
  # Quadlet
  sudo rm -rf "$(sudo podman volume inspect hotloop-db --format '{{.Mountpoint}}')/pgdata.pg16"
  ```

- **失败会让您回到原来的状态。** 如果在交换之前出了任何问题，16 的数据不会被触碰，数据库也不会在一个半成品目录上启动。在 chart 中，Pod 会停留在 `Init:Error`。在 Quadlet 上，升级单元失败，后面的数据库单元永远不会启动。按日志所说修复后再次启动。
- **回到 4.18.10 的 `helm rollback` 会让数据库处于停止状态。** 回滚把数据库镜像放回 PostgreSQL 16，而 16 打不开 17 的目录。什么也不会丢，也没有任何东西改到一半，数据库只是不启动。要把它找回来，要做 k3s 和 Helm 页面中[回退](/zh-hans/install/helm/#回退)里的对调：停止数据库，把 `pgdata` 移到 `pgdata.pg17`，把 `pgdata.pg16` 移到 `pgdata`。**这会丢掉升级以来在 17 上做的每一次写入，**因为 `pgdata.pg16` 就是当时的数据库。能向前就向前。对调回去只能用一次，只要还有 `pgdata.pg16` 挡着，下一次升级就拒绝运行。这一点有文档说明，但没有测试运行过。
- **Quadlet 设备能干净地回滚。** Podman 的自动更新只回滚应用，从不回滚数据库，而 4.18.10 的应用读取 PostgreSQL 17 的数据库毫无问题，因为迁移只做新增。回滚了一次更新的 Quadlet 设备会继续运行。
- **一个新的迁移，`0025_kiosk_pin`。** 它只新增列，每一列都有默认值，所以 4.18.10 可以在它留下的数据库结构上运行。
- **现在每个安装都启用了锁定。** 连续十次输错密码或 PIN 会把该账户锁定 5 分钟，管理员可以解锁。重试错误密码超过十次的脚本会开始收到 `429`。`HOTLOOP_AUTH_LOCKOUT_ATTEMPTS=0` 可以关闭它。
- **关闭升级。** `database.postgresql.upgrade.enabled: false` 会去掉 init 容器，此时仍在 16 上的卷会让数据库无法启动。请保持开启。开启时，全新安装仍然会在每个节点上拉取一次 PostgreSQL 16 镜像，因为 init 容器的镜像在运行之前就会被拉取。

### Quadlet 和 Relay

把新的 `hotloop-db.container`、`hotloop-db-upgrade.container` 和 `hotloop-db-upgrade.sh` 从您产品在 `deploy/quadlet/` 中的目录复制到单元目录，运行 `systemctl daemon-reload`，然后重启 `hotloop-db.service`。数据库单元依赖升级单元，所以只拿到新数据库单元的设备不会在 16 的数据上启动，并会说明原因。Relay 没有数据库，所以不需要这一步。它随 {{hotloop}} 发布，因为每个产品同步发布。

### 从 4.18.10 起的 API 变化

- **新路由：** `GET` 和 `PUT /api/notify/escalation`、`GET /manifest.webmanifest` 和 `GET /sw.js`（无需会话，因为手机在任何人登录之前就会请求）、`GET /api/integrations` 以及 `POST /api/integrations/{id}/probe` 和 `/setup`、`POST /api/auth/kiosk`、`POST /api/auth/activity`、`PUT` 和 `DELETE /api/users/{username}/pin`，以及 `DELETE /api/users/{username}/lockout`。
- **新权限 `notify.escalation`，** 仅限管理员。查看者和操作员角色没有获得它。
- **两个新协议，** `snmp` 和 `bacnet`，出现在 `GET /api/protocols` 中。报警轨迹新增两种事件类型，`escalated` 和 `escalation-ended`，假定旧列表的脚本会遇到它们。
- **时间以 UTC 返回，** 历史接口返回的每一个都是。比较字符串的脚本会看到偏移量变成 `Z`。比较时刻的脚本则看不到任何变化。

## 从 4.17.0 升级

早于 4.18.10 的 chart 已不再发布，因此升级路径从 4.18.10 开始。请按 4.18.10 一节操作。

## 从 4.16.0 升级

早于 4.18.10 的 chart 已不再发布，因此升级路径从 4.18.10 开始。请按 4.18.10 一节操作。

## 从 4.3.1 升级

早于 4.18.10 的 chart 已不再发布，因此升级路径从 4.18.10 开始。请按 4.18.10 一节操作。
