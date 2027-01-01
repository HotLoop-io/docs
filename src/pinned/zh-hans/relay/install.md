---
title: "安装 HotLoop Relay"
description: "在集群上用 Helm 运行 HotLoop Relay，或在低成本设备或工业 PC 上用 Podman Quadlet 运行，附带单元文件。"
sidebar:
  label: "安装"
---

两种安装方式能在上行断开时继续转发您机器的读数。HotLoop Relay 在集群上通过 Helm chart 运行，或在不属于集群的设备上通过 Podman Quadlet 单元运行。两者都在开机时启动，崩溃后自动重启。在 SSH 会话里直接运行 `podman run` 是快速试用 Relay 的办法。有人退出登录时，容器会随会话一起消失，历史库会留下一个没人注意的空洞，所以重要的 Relay 请用 Helm 或 Quadlet。

无论选哪种方式，Relay 都需要两样东西：一个用于发布的代理，和一个 Sparkplug 组 id。镜像无需登录即可拉取。

## 就地升级现有的 Edge Relay

Edge Relay 现在是 HotLoop Relay。已经在运行的安装继续工作。镜像 `ghcr.io/hotloop-io/hotloop-edge-relay` 是同一个镜像，包括 `:stable`。请用 chart `hotloop-edge-relay` 升级现有的 Helm release，这样 pod 选择器保持不变。新安装使用 `hotloop-relay`。`/edge-relay` 二进制与 `/relay` 是同一个文件。当 `HOTLOOP_RELAY_*` 未设置时，会读取 `HOTLOOP_EDGE_RELAY_*`。Quadlet 文件 `edge-relay.container` 仍会安装 `edge-relay.service`。两个文件 `edge-relay.container` 和 `relay.container` 只安装其中一个。配置主题 `hotloop/edge-relay-config/<group>/<node>` 没有变化。

:::note[从 4.17.0 或 4.16.0 升级]
用 `--reset-then-reuse-values` 升级 chart，Quadlet 用户使用新的 `relay.container`，它跟随 `:stable`，而不是固定某个版本。[从 4.18.10 升级](/zh-hans/gateway/upgrading/#quadlet-和-relay)有 Relay 的部分。
:::

## 在一个设备文件里描述您的设备和变量

两种方式读取的是同一份文档：要轮询的设备，以及要在这些设备上读取的变量。

```json
{
  "devices": [
    {
      "id": "press-01",
      "name": "Press 1",
      "protocol": "opcua",
      "address": "opc.tcp://press-01.local:4840",
      "enabled": true,
      "pollIntervalMs": 1000
    }
  ],
  "tags": [
    {
      "deviceId": "press-01",
      "name": "Zone1_Temp",
      "address": "ns=2;s=Zone1.Temp",
      "dataType": "float",
      "enabled": true
    }
  ]
}
```

这些是 Gateway 的 API 所接受的同样的设备和变量形式，按同样的规则检查：设备需要 HotLoop 认识的协议，变量需要一个存在的设备。除此之外，Relay 还能抓住手工编辑文件会犯、而数据库本来会抓住的两种错误。它拒绝声明了两次的设备 id，以及指向从未声明过的设备的变量。

Relay 在启动时以及推送被清除时读取本地文件，所以修改后请重启 Relay。从 Gateway 推送的设备文件是实时生效的那一个，只要它存在，就优先于本地文件。

文件还可以带一个 `discovery` 列表，列出 Relay 监听的 MQTT 代理，用来发现自行宣告的设备，只读。格式见[参考](/zh-hans/relay/reference/)。

设备的 `config` 块可以保存凭据，比如 OPC UA 的 `username` 和 `password`。它们以明文放在那个文件里，而 Relay 没有 API 可以把它们藏起来，所以文件放在哪里很重要。下面两种方式都做了处理。

## 用 Helm 安装到集群

```bash
helm repo add hotloop https://hotloop.io/hotloop
helm repo update
helm install press-line-3 hotloop/hotloop-relay \
  --version {{hotloop}} --namespace hotloop --create-namespace \
  --set edgePublish.broker=tcp://gateway.plant.local:1883 \
  --set edgePublish.group=Plant1 \
  --set edgePublish.node=press-line-3 \
  -f devices.yaml
```

设置 `edgePublish.broker` 和 `edgePublish.group`，因为没有它们 chart 会拒绝渲染。也请设置 `edgePublish.node`。留空时它是 pod 的主机名，而 Deployment 的 pod 每次被替换都会得到新名字。下次节点排空之后，Gateway 的设备群和上游的每个 Sparkplug 主机都会看到一个全新的边缘节点，而您登记的那个会显示为离线。

代理密码：放在 `edgePublish.password` 中，或在 `edgePublish.existingSecret` 中指定一个带 `password` 键的 Secret。如果代理使用 TLS，请开启 `edgePublish.tls`。

`devices.yaml` 包含与设备文件相同的两个列表，位于 `devices:` 和 `tags:` 之下：

```yaml
devices:
  - id: press-01
    name: Press 1
    protocol: opcua
    address: "opc.tcp://press-01.local:4840"
    enabled: true
    pollIntervalMs: 1000
tags:
  - deviceId: press-01
    name: Zone1_Temp
    address: "ns=2;s=Zone1.Temp"
    dataType: float
    enabled: true
```

这些会进入一个 ConfigMap 和 Helm release 记录。任何能读取该命名空间中 ConfigMap 的人都能读到它们。如果某台设备带有密码，请把整个设备文件放进键为 `devices.json` 的 Secret 里，并指明它。Secret 会取代 ConfigMap 被挂载，`devices` 和 `tags` 会被忽略：

```bash
kubectl -n hotloop create secret generic press-devices --from-file=devices.json
helm upgrade press-line-3 hotloop/hotloop-relay --version {{hotloop}} \
  --reset-then-reuse-values --set devicesSecret=press-devices
```

请使用 `--reset-then-reuse-values`，不要用 `--reuse-values`。普通的那个会重放 release 已有的值，并跳过较新 chart 新增的任何默认值。在以 4.16.0 安装的 Relay 上，它会丢掉 `pushedDevicesFile`，所以推送又会死在只读挂载上，而且没有任何失败来告诉您。

之后安装说明会警告没有配置设备，因为它们统计的是 chart 的 `devices` 列表，而您把它留空了。请改为检查 `/status`：

```bash
kubectl -n hotloop logs deploy/press-line-3
kubectl -n hotloop port-forward svc/press-line-3 8081:8081
curl localhost:8081/status
```

### 转发队列及其卷

转发队列存放在它自己的 PVC 上，默认 256Mi（`persistence.size`），所以缓冲的读数在 pod 迁移后依然存在。同一个卷还在 `/data/opcua-client-pki` 保存 OPC UA 客户端证书及其信任库。这样受保护的服务器只需信任 Relay 一次，而不是每次重启后都要重新信任。

`edgePublish.queueMaxBytes` 默认是 64 MiB（`67108864`），以前是 `0`，即无上限。超过上限后，最旧的读数会被丢弃并计数。大约是 248,000 个读数，按每秒 2,000 个读数约为两分钟，所以请按您自己的速率估算，变量名较短时每个读数约 240 字节（在 Edge 4.21.1 中同一队列上测得），并让它远低于 `persistence.size`。设为 `0` 就又是无上限：足够长的代理中断会填满卷，而不是丢弃旧读数，卷满是叠加在第一次中断上的第二次中断，安装说明里也这样写。用 `--reuse-values` 升级的 Relay 保持它原有的值。

从 4.17.0 起，您可以用 `persistence.enabled=false` 运行（在 4.16.0 上它会让 Relay 在启动时死掉）。此时 Relay 在 `/data` 使用一个以 `persistence.size` 为上限的 emptyDir。每次替换 pod，都会丢失转发队列和其中缓冲的每个读数。节点排空、驱逐、`kubectl delete pod` 以及会滚动 pod 的 `helm upgrade`，都会替换 pod。替换后的 pod 还会丢失任何已推送的设备文件，所以 Relay 回到 chart 的 `devices`，并且丢失 OPC UA 客户端证书，所以每个受保护的服务器都要从头重新信任 Relay。安装说明会打印这条警告。这适合试用，读数重要的 Relay 应保留 PVC。

推送的设备文件存放在同一个卷上，位置是 `/data/pushed-devices.json`（chart 值里的 `pushedDevicesFile`）。只要它存在，就优先于 chart 的 `devices`，无论是重启、重新调度，还是会改动 `devices` 的 `helm upgrade`。Relay 会记录它从哪个文件启动。要回到 chart 的列表，请在 Relay 已连接时，在 Gateway 上用 `DELETE /api/fleet/{id}/config` 清除推送，它会立刻切回 chart 的列表。推送同样是实时生效，无需重启。

## 用 Podman Quadlet 安装到设备

在任何集群之外的低成本设备或工业 PC 上使用 Quadlet。它把容器变成真正的 systemd 服务。服务在开机时启动，无需任何人登录，崩溃后自动重启，并把日志写入 journal。这个单元在 Podman 4.9.3 上运行过，它的键则用 Podman 5.8.6 的 `quadlet` 二进制检查过。Debian Bookworm 自带的 Podman 4.3 没有 Quadlet，所以请使用 Trixie 或更新版本。

这个 unit 及其数据卷位于 HotLoop 仓库的 `deploy/quadlet/` 中，紧挨着 `devices.example.json`。先创建目录：

```bash
sudo mkdir -p /etc/containers/systemd /etc/relay
```

把下面的内容保存为 `/etc/containers/systemd/relay.container`，并为这台机器修改代理、组和节点：

```ini
[Unit]
Description=HotLoop Relay
Documentation=https://hotloop.io/docs/relay/reference/
After=network-online.target
Wants=network-online.target

[Container]
# Every box tracks :stable, so this line never needs editing.
Image=ghcr.io/hotloop-io/hotloop-relay:stable
AutoUpdate=registry
ContainerName=relay

# The image has no shell or curl, so the binary asks itself. A JSON array,
# not a string, because a string runs through /bin/sh -c and there isn't one.
HealthCmd=["/relay", "--healthcheck"]
HealthInterval=10s
HealthRetries=3
HealthStartPeriod=20s
Notify=healthy
# Podman 4.9 reads Notify=healthy as plain true. Without this line a broken
# release is not rolled back there.
PodmanArgs=--sdnotify=healthy

# The image digest, written by the ExecStartPre below, for the Gateway's fleet list.
EnvironmentFile=/run/relay/relay.env

Environment=HOTLOOP_EDGE_PUBLISH_BROKER=tcp://gateway.example.local:1883
Environment=HOTLOOP_EDGE_PUBLISH_GROUP=Plant1
Environment=HOTLOOP_EDGE_PUBLISH_NODE=press-line-3
# The outage queue's limit, 64 MiB.
Environment=HOTLOOP_EDGE_PUBLISH_QUEUE_MAX_BYTES=67108864
Environment=HOTLOOP_RELAY_DEVICES_FILE=/etc/relay/devices.json
# Where a pushed device file lands, instead of failing on the read-only
# mount below. It wins over the file above for as long as it exists.
Environment=HOTLOOP_RELAY_PUSHED_FILE=/data/pushed-devices.json
Environment=HOTLOOP_LOG_LEVEL=info

# Delete this line if the broker takes anonymous connections.
Secret=relay-broker-password,type=env,target=HOTLOOP_EDGE_PUBLISH_PASSWORD

Volume=/etc/relay/devices.json:/etc/relay/devices.json:ro,Z
Volume=relay-data.volume:/data

# Only reachable from this host, so /status needs no auth.
PublishPort=127.0.0.1:8081:8081

User=65532:65532
ReadOnly=true
Tmpfs=/tmp
NoNewPrivileges=true
DropCapability=all

[Service]
Restart=always
RestartSec=5
# Exit status 75 is a relay stopping because an operator approved an update.
SuccessExitStatus=75

RuntimeDirectory=relay
ExecStartPre=/bin/sh -c '/usr/bin/podman image exists ghcr.io/hotloop-io/hotloop-relay:stable || /usr/bin/podman pull ghcr.io/hotloop-io/hotloop-relay:stable'
ExecStartPre=/bin/sh -c 'echo HOTLOOP_IMAGE_DIGEST=$$(/usr/bin/podman image inspect --format "{{.Digest}}" ghcr.io/hotloop-io/hotloop-relay:stable) > /run/relay/relay.env'

# A bad image fails three healthchecks in about a minute, and then it is rolled back.
TimeoutStartSec=120

[Install]
WantedBy=multi-user.target
```

再把下面的内容保存为 `/etc/containers/systemd/relay-data.volume`。它保存转发队列和任何推送的设备文件。它是命名卷，所以能在 `podman system prune` 后保留，并且无需 chown，其属主就与容器的非 root 用户匹配：

```ini
[Volume]
```

把设备文件放到 `/etc/relay/devices.json`，然后：

```bash
printf '%s' 'your-broker-password' | \
  sudo podman secret create relay-broker-password -
sudo systemctl daemon-reload
sudo systemctl start relay.service
sudo systemctl status relay.service
curl localhost:8081/status
```

如果您的代理接受匿名连接，就跳过密钥并删除 `Secret=` 这一行，这适合隔离的 OT 网络。设备文件挂载上的 `:Z` 用于 SELinux，在没有它的发行版上无害。

要从设备上更改设备配置，请编辑文件并运行 `sudo systemctl restart relay.service`。从 Gateway 推送的设备文件不需要这些，因为它实时生效。只要推送存在，Relay 运行并启动的就是它，所以您对本地文件的修改要在您于 Gateway 上用 `DELETE /api/fleet/{id}/config` 清除推送之后才生效。觉得不对劲时，先运行 `sudo journalctl -u relay.service`。Relay 会说明它在用哪个文件，以及为什么拒绝了某个设备文件或推送，读它比怀疑您的 JSON 更省时间。

### 让 Podman 更新 Relay 并回滚坏镜像

这个 unit 跟随 `:stable`，一旦它的定时器开启，Podman 就会更新它：

```bash
sudo systemctl enable --now podman-auto-update.timer
```

计时器触发时，Podman 拉取 `:stable`，如果摘要变了，就用新镜像重启单元。在 Relay 自己的健康检查通过之前，单元不算启动，所以如果新镜像始终不通过，Podman 会换回上一个镜像并启动它。无法启动的版本只会在一台设备上花几分钟，Relay 不会一直停着。转发队列和推送的设备文件存放在数据卷上，新镜像不会动它。Gateway 的设备群列表显示每个 Relay 的版本和镜像摘要，并在有变化时记录一行。

Podman 运行时会更新机器上每个带标签的容器，而不只是这一个。希望由人来决定何时更新的站点有两个可选项，都在 `deploy/quadlet/` 中。`relay-hold.conf` 暂缓更新，直到 Gateway 上的管理员用 `POST /api/fleet/{id}/update` 批准，而且需要整台机器的计时器关闭。`update-window.conf` 只允许计时器在某个时间窗里触发，比如周日 03:00。Gateway 会列出每个 Relay 当前运行的内容。暂缓功能已用一次真实更新运行过，该更新被暂缓 30 秒，然后经批准后采用，参考页面[更新 Relay](/zh-hans/relay/reference/#更新-relay)说明了它能做什么、不能做什么。

## 从一个 Gateway 管理每台 Relay

设备群管理在 Gateway 中默认开启。没有 `HOTLOOP_FLEET_BROKER` 时，它监听 Gateway 自带的内置代理，所以指向 Gateway 的 Relay 无需任何配置就会出现。要使用另一个代理，请把 `HOTLOOP_FLEET_BROKER` 指向 Relay 所发布的代理，需要时再加上 `HOTLOOP_FLEET_USER`、`HOTLOOP_FLEET_PASSWORD` 和 `HOTLOOP_FLEET_TLS`。Gateway 的 chart 没有自己的设备群值，所以它们放在它的 `extraEnv` 里：

```yaml
extraEnv:
  - name: HOTLOOP_FLEET_ENABLED
    value: "true"
  - name: HOTLOOP_FLEET_BROKER
    value: tcp://gateway.plant.local:1883
```

然后按组和节点登记每台 Relay。出现在代理上的 Relay，在您登记后就成为设备群的成员。以拥有 `fleet.write` 的用户身份，把下面的内容 `POST` 到 `/api/fleet`：

```json
{
  "id": "press-line-3",
  "name": "Press line 3",
  "group": "Plant1",
  "nodeId": "press-line-3",
  "statusUrl": "http://press-line-3.hotloop.svc:8081"
}
```

`statusUrl` 是可选的。没有它，Gateway 通过 birth 和 death 知道在线和离线。有了它，Gateway 还会轮询 Relay 的 `/status`，获取队列深度和设备数。它连不上的 Relay 显示为不可达，绝不会显示成健康的零。上面的 Quadlet 单元在 `127.0.0.1` 上发布 8081。请修改 `PublishPort=`，让另一台设备上的 Gateway 能访问 `/status`，这样该网络上的任何人也就都能访问了。

从此 Gateway 就跟踪这台 Relay。它可以发送 `POST /api/fleet/{id}/rebirth`、`POST /api/fleet/{id}/restart`、`POST /api/fleet/{id}/update` 或 `POST /api/fleet/{id}/config`。最后一个就是推送，从 4.17.0 起可用，从 4.18.10 起实时生效。`DELETE /api/fleet/{id}/config` 清除一次推送，Relay 立刻回到它的本地文件。这一切都通过 API 和 MCP 操作。在依赖其中任何一项之前，请锁紧代理的 ACL，让只有 Gateway 能发布命令和设备文件。[概览](/zh-hans/relay/overview/#谁能指挥它)说明了原因。
