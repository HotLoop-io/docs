---
title: "用 Podman 或 Helm 安装 Flow"
description: "用 Podman 或 Quadlet、在 Kubernetes 上用 Helm，或从源码运行 HotLoop Flow。它启动时是锁定的，所以请先设置管理员密码。"
sidebar:
  label: "安装"
---

让 HotLoop Flow 在一台设备或整个集群上运行，管理员账户和凭据密钥已经配置好。当前版本是 HotLoop Flow {{flow}}。它以 `ghcr.io/hotloop-io/hotloop-flow:{{flow}}` 发布，提供 amd64 和 arm64 镜像（amd64 镜像在 2.8.0 上按 Podman 的统计为 45.64 MB），另附 Helm chart 和可自行构建的源代码。

镜像基于 distroless，以非 root 用户运行，里面没有 shell，所以不该进来的人无从下手。请选择您的路径：一台设备用 Podman，要做成服务用 Quadlet，集群用 Helm。

Flow 启动时处于锁定状态。它需要管理员账户，因为流程可以运行命令。它还需要凭据密钥，用来加密与您的流程一起保存的每个 broker 和数据库密码。下面每条路径都会设置这两项。

上下文和持久连线保存在数据卷上的 SQLite 文件 `state.db` 中，所以重启后仍然保留。请保留该数据卷。在 chart 中将 `persistence.enabled` 设为 false 时，它能挺过容器重启，但挺不过 pod 被替换。

## Podman

先生成密码哈希。镜像里没有 shell，所以哈希是二进制文件自身的子命令。少于八个字符的密码会被拒绝。

```bash
podman run --rm ghcr.io/hotloop-io/hotloop-flow:{{flow}} hash-password -password 'something-long'
```

然后生成凭据密钥，并保存在一年后您仍然找得到的地方：

```bash
openssl rand -hex 32
```

然后运行它。两个值都要放在单引号里。bcrypt 哈希里满是美元符号，否则您的 shell 会把它们吃掉。

```bash
podman run -d --name hotloop-flow -p 1880:1880 -v hotloop-flow-data:/data \
  -e HOTLOOP_FLOW_ADMIN_USER=admin \
  -e HOTLOOP_FLOW_ADMIN_PASSWORD_HASH='<the hash>' \
  -e HOTLOOP_FLOW_CREDENTIAL_SECRET='<the secret>' \
  ghcr.io/hotloop-io/hotloop-flow:{{flow}}
```

打开 `http://localhost:1880/`，以 `admin` 登录。进程启动后，`/health` 会返回版本，`/ready` 会说明运行时是否真的启动了。

请保管好这个密钥。Flow 在数据卷上加密的一切内容都只能用它读取。用另一个密钥重新创建容器，所有已保存的 broker 密码都会丢失。在 MQTT 停止认证之前，它看起来就像一次干净的启动。

## Quadlet

适用于开机启动并自行重启的服务。需要 Podman 4.4 或更新版本。把密钥放进只有您能读取的文件里：

```bash
mkdir -p ~/.config/hotloop-flow ~/.config/containers/systemd
umask 077
cat > ~/.config/hotloop-flow/hotloop-flow.env <<'EOF'
HOTLOOP_FLOW_ADMIN_USER=admin
HOTLOOP_FLOW_ADMIN_PASSWORD_HASH=<the hash>
HOTLOOP_FLOW_CREDENTIAL_SECRET=<the secret>
EOF
```

然后向 systemd 描述这个容器。把下面内容保存为 `~/.config/containers/systemd/hotloop-flow.container`：

```ini
[Unit]
Description=HotLoop Flow
After=network-online.target
Wants=network-online.target

[Container]
Image=ghcr.io/hotloop-io/hotloop-flow:{{flow}}
ContainerName=hotloop-flow
PublishPort=1880:1880
Volume=hotloop-flow-data:/data
EnvironmentFile=%h/.config/hotloop-flow/hotloop-flow.env

[Service]
Restart=always

[Install]
WantedBy=default.target
```

```bash
systemctl --user daemon-reload
systemctl --user start hotloop-flow
```

当您的账户启用了 lingering，用户服务会在开机时启动，并在您的登录会话结束后继续运行：`loginctl enable-linger`。启用 lingering 后，它在注销和重启之后仍会持续运行。

## Helm

这个 chart 可在任何 Kubernetes 上运行，包括 k3s。

```bash
helm repo add hotloop-flow https://hotloop.io/hotloop-flow/
helm install line3-flows hotloop-flow/hotloop-flow
```

chart 在首次安装时生成管理员密码和凭据密钥。每次升级时，它都从现有的 Secret 中读回这两项，所以您已保存的凭据始终可读。安装说明会打印读取密码的方法。对于上面的版本：

```bash
kubectl get secret line3-flows-auth -o jsonpath='{.data.admin-password}' | base64 -d
kubectl port-forward svc/line3-flows 1880:8080
```

用户名是 `admin`。

一个 release 就是一个实例，chart 固定 `replicaCount: 1`，使该实例只有唯一的事实来源。每个实例都持有流程状态，以及与 broker 和 PLC 的实时连接。同一个 Service 后面的两个 pod 会同时订阅、同时写入，InfluxDB 会把每个读数存两遍。要运行更多实例，请安装另一个带有自己流程的 release。两个 release 也可以分担同一项工作，由租约保证同一时刻只有一个能向设备写入，如[带租约的热备](/zh-hans/flow/failover/)。

它同样很小。默认的 `resources.preset` 是 `small`，请求 10m CPU 和 64Mi 内存。Flow 进程空闲时常驻内存为 16.6 MiB，所以可以调度到还剩 64Mi 的边缘节点上。node-red chart 默认的 512Mi 请求在那里只会停在 Pending。

pod 以 uid 65532 在只读根文件系统上运行，没有权限提升，采用 `RuntimeDefault` seccomp，并移除了所有 Linux capability，discovery 也包括在内。

chart 有三种网络模式：

| 模式 | 它得到什么 | 每个节点的实例数 |
|---|---|---|
| `cluster` | 一个 ClusterIP，以及集群能路由的一切。默认值，除非需要第 2 层，否则就是正确答案。 | 不限 |
| `host` | 主机的网络接口、ARP 表和广播域。 | 一个，因为端口属于节点 |
| `macvlan` | 目标 VLAN 上自己的 MAC 和 IP，直接位于有 PLC 的网段上。需要 Multus。 | 不限 |

模式之所以存在，就是因为 `macvlan`：只能看到集群路由给它的内容的 pod，无法扫描 PLC 网络。每个实例都有自己的地址，所以多个实例可以共用一个网段而不发生端口冲突。[Flow README](https://github.com/HotLoop-io/hotloop-flow#deploying-on-kubernetes) 完整介绍了各种模式和资源预设。

:::note[chart 在哪里运行过]
该 chart 已在四节点 k3s 集群上以默认的 `cluster` 网络模式安装并验证。验证涵盖登录、通过 API 部署的流程、该流程在 pod 重启后依然存在、升级，以及通过 Fleet 从 EmberNET 应用商店部署。`host` 和 `macvlan` 模式可以渲染、通过 lint，配置错误时会被拒绝，并且已在真实硬件上运行过（2026-11-17）。
:::

## 每个标签页一个 VLAN

一个标签页、一个子流程或单个节点都可以把自己的连接绑定到某个网络接口。因此，在只有一个端口、每台机器占用一个 VLAN 的设备上，即使所有 VLAN 的子网和设备地址都相同，一个 Flow 也可以为每台机器保留一个标签页。在标签页上设置环境变量 `FLOW_NETWORK_INTERFACE`，其上的每个客户端节点都会继承它。`modbus-server` 节点有相同的字段，所以两台服务器可以在同一地址和端口上监听，每个 VLAN 一台。

pod 必须能看到 VLAN 接口，所以请使用主机网络运行：chart 中设置 `network.mode: host`，或在 Quadlet 单元中设置 `Network=host`。在 Linux 5.7 及更高版本上，把套接字绑定到接口不需要任何 capability。在更旧的内核上需要 `CAP_NET_RAW`，chart 的值 `bindToInterface.netRaw`（默认 `false`）只添加这一项 capability，不添加别的。实验室验证使用了两个共享 `192.168.1.0/24` 的网络命名空间。

## 从 EmberNET App Store 安装

运行 Flow 不需要任何 EmberNET 步骤。chart 带有 EmberNET 应用商店查找的标签，所以如果您已经在运行 EmberCORE，Flow 就在它的目录里，并显示为一个图块。

对于位于自有集群上的租户，EmberCORE 通过 Fleet 部署它，这需要 EmberCORE 4.9.37 或更高版本。chart 会给它创建的所有对象加上 EmberCORE 的租户标签。

部署后的图块会显示正确的名称和图标。pod 和 Service 带有 `embernet.ai/app-icon` 注解，默认指向 chart 自带的图标，所以 EmberCORE 不必再根据 release 名称猜图标。设置 `embernet.appIcon` 即可使用您自己的图标，并用 `Access-Control-Allow-Origin` 提供它，否则图块会显示空白。`embernet.ai/app-name` 标签是 chart 名称。实例名在 `app.kubernetes.io/instance` 和 Service 名称中，没有任何 selector 发生变化，所以原地升级不会有问题。

[发布说明](https://hotloop.io/releases/flow/)列出了回溯到 0.1.0 的每个版本。

## 从源码安装

您需要 Go 和 Node。编辑器先构建，并通过 `go:embed` 嵌入二进制文件，所以 Go 构建产生的每个二进制文件里都带有编辑器。

```bash
git clone https://github.com/HotLoop-io/hotloop-flow.git
cd hotloop-flow
(cd web && npm ci && npm run build)
go build -o hotloop-flow ./cmd/hotloop-flow
```

默认数据目录是 `/data`，适合容器。在您的笔记本电脑上，请把它指向别处：

```bash
export HOTLOOP_FLOW_DATA_DIR=./data
export HOTLOOP_FLOW_ADMIN_USER=admin
export HOTLOOP_FLOW_ADMIN_PASSWORD_HASH="$(./hotloop-flow hash-password -password 'something-long')"
export HOTLOOP_FLOW_CREDENTIAL_SECRET='<the secret>'
./hotloop-flow
```

## 从 Emberwire 0.1.0 迁移

2.x 与 0.1.0 彻底断开。`EMBERWIRE_*` 变量现在是 `HOTLOOP_FLOW_*`。两种数据库配置节点类型是 `hotloop-flow-influxdb` 和 `hotloop-flow-postgres`，WASM 模块导出 `hotloop_flow_*`，指标是 `hotloop_flow_*`，部署头是 `HotLoop-Flow-Deployment-Rev`。

Flow 无法读取 0.1.0 的凭据文件。启动时它会指出该文件，说明是 Emberwire 写入的，并告诉您把它移到一边，重新输入凭据。0.1.0 镜像仍在 `ghcr.io/embernet-ai/emberwire:0.1.0`，[发布说明](https://hotloop.io/releases/flow/)列出了每一处不兼容变更。
