---
title: "在 Podman 或 k3s 运行 Cascade"
description: "用 Podman Quadlet 或 k3s 上的 Helm 运行 Cascade，可基于 SQLite 或 Postgres，并配有单元和 Chart 探针所用的健康检查。"
---

选择适合您工厂的安装方式：单台设备用 Podman Quadlet，k3s 用 Helm chart。在 Podman 主机上，`deploy/quadlet` 里有 systemd 单元。一个文件加一个卷，就是基于 SQLite 的 Cascade。`deploy/quadlet/postgres` 把服务器、一个 worker 和 PostgreSQL 放在独立的网络里。两者都随开机启动，失败后自动重启，并以只读、非 root、去掉所有 capability 的方式运行。README 里有逐步说明。

手动拉取某个版本：

```sh
podman pull ghcr.io/hotloop-io/hotloop-cascade:1.9.5
```

这些单元跟随 `:stable`，由 Podman 的自动更新定时器更新。

在 k3s 上，`charts/hotloop-cascade` 就是 Helm Chart：

```sh
helm install cascade oci://ghcr.io/hotloop-io/charts/hotloop-cascade --version 1.9.5
```

chart 会把 EmberNET 仪表板读取的标签加到 Service 和编辑器 pod 上。因此从商店部署的 Cascade 会出现在 Running Apps 中，并带有 LAUNCH 按钮。设置 `gui.appName`、`gui.port` 和 `gui.displayName` 可以更改它显示的内容。

这是一个使用 SQLite 和一个卷的 pod。配合 PostgreSQL 加上 `--set split=true`，可以把它拆成 API、webhook 和 worker 三类 pod，分别扩展。使用 `--set postgresql.enabled=true` 让 chart 运行数据库，或用 `externalDatabase.existingSecret` 接入您自己的数据库。用来加密存储凭据的密钥在首次安装时生成。该密钥比发布版本活得更久，因为密钥一旦丢失，保留下来的数据库中的全部凭据都将无法使用。请备份它。

`hotloop-cascade healthcheck` 会查询正在运行的服务器自身的健康端点，并以 0 或 1 退出。Quadlet 单元和 Chart 的探针都使用它背后的这些端点。
