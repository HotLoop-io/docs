---
title: "Cascade 与 Podman Quadlet"
description: "用 Podman Quadlet 把 Cascade 作为 systemd 服务运行，可用 SQLite，也可用 Postgres 加独立 worker，更新时间窗口由您自己掌握。"
---

运行方式有两种。两种都要求 Podman 5.0 或更高版本，并以 root 安装，这样开机时无人登录也会自动启动。两种都跟随 `ghcr.io/hotloop-io/hotloop-cascade:stable`，以只读、非 root、去掉全部 capability 的方式运行，并交给 systemd 负责重启。更新以及如何回滚见最后。

## 一台设备，SQLite

`hotloop-cascade.container` 和 `hotloop-cascade-data.volume`。数据库是卷里的一个文件，和加密已存凭据的密钥放在一起。

```sh
sudo cp hotloop-cascade.container hotloop-cascade-data.volume /etc/containers/systemd/
sudo install -D -m 600 /dev/null /etc/hotloop-cascade/cascade.env
sudo systemctl daemon-reload
sudo systemctl start hotloop-cascade
```

打开 `http://this-box:8080`。第一个打开的人会创建第一个账户，所以请在分享地址之前自己先创建。

## PostgreSQL、一台服务器和 worker

`postgres/`。包含数据库、服务器，以及需要时更多的 worker。Postgres 就是队列，所以 worker 都从同一个地方领取任务。数据库位于自己的网络中，不发布任何端口。

先是三个密钥，只需创建一次。命令在 `postgres/hotloop-cascade.container` 的顶部。其中的密钥最重要，因为丢失它会让所有已存储的凭据无法读取。请把副本保存在这台设备以外的地方。

```sh
cd postgres
sudo cp hotloop-cascade.network hotloop-cascade-db.container hotloop-cascade-db.volume \
  hotloop-cascade-data.volume hotloop-cascade.container /etc/containers/systemd/
sudo install -D -m 600 /dev/null /etc/hotloop-cascade/cascade.env
sudo systemctl daemon-reload
sudo systemctl start hotloop-cascade
```

更多 worker：`hotloop-cascade-worker.container`。worker 共用数据卷，所以必须在同一台设备上。超出一台设备时，请使用 Helm chart。

## 设置

`/etc/hotloop-cascade/cascade.env`，每行一个 `NAME=value`。即使为空也必须存在，`install` 这一行会创建它。您会用到的有：

| 设置 | 作用 |
|---|---|
| `HOTLOOP_CASCADE_PUBLIC_URL` | 人们访问 Cascade 所用的地址。Webhook 和 OAuth 回调链接都由它生成。在您设置之前，它是 `http://localhost:8080`，只能在设备本机使用。 |
| `HOTLOOP_CASCADE_METRICS_TOKEN` | 要求 `/metrics` 带上 `Authorization: Bearer`。 |
| `HOTLOOP_CASCADE_FILES_DIR` | 在这个目录中启用文件步骤。也请把它挂载到容器里。 |

这些单元只设置数据目录、端口和密钥。单元中设置的值优先于 env 文件中的值，所以请不要动它们。更改之后：`sudo systemctl restart hotloop-cascade`。

## 检查

```sh
sudo podman healthcheck run hotloop-cascade
curl -s http://127.0.0.1:8081/readyz
sudo podman exec hotloop-cascade /usr/local/bin/hotloop-cascade workflows import - < workflow.yaml
```

健康检查和指标在 8081 端口，只发布在回环地址上。如果 8080 或 8081 已被别的程序占用，请修改 `PublishPort=` 各行的左边部分。

## 升级

应用单元跟随 `:stable`，并带有 `AutoUpdate=registry`。每台设备只需打开一次 Podman 的定时器：

```sh
sudo systemctl enable --now podman-auto-update.timer
```

触发时，Podman 会拉取 `:stable`，如果摘要变了，就用新镜像重启该单元。只有容器通过健康检查（`Notify=healthy`）后，该单元才算已启动。检查由二进制文件自己询问它的 `/readyz`，因为镜像里没有 shell，所以写成 JSON 数组。如果新镜像始终达不到这一步，Podman 会把上一个镜像放回 `:stable` 并启动它。等待最长 15 分钟，因为新镜像在启动过程中会迁移数据库。

如果想等您发话再更新，就让定时器保持关闭，准备好时运行 `sudo podman auto-update`。如果只想在某个时间窗口内更新，请安装 `update-window.conf`（它的开头说明了做法）。

有两件事回滚无法撤销。迁移只会向前，所以在开启更新之前请先备份。如果某个版本以旧版本读不了的方式修改了表，它会在发布说明中写明。还有数据库：它的镜像固定在一个确切的标签上，没有更新标签，所以数据库升级始终是由您来做的一步。无法启动的新服务器镜像，把旧镜像放回去即可撤销。新的数据库镜像可以启动、改动数据目录，然后才发现是个错误。在 PostgreSQL 18 之内，这是改一下标签，在阅读发布说明并备份之后。

在 PostgreSQL 版本中，服务器和每个 worker 都是各自独立的单元。无法启动的更新只会回滚那一个单元，而不会回滚旁边的单元。

## 测试过什么

这些单元在 systemd 下的 rootless Podman 6.1.3 上真实运行过。一个本地镜像仓库代替了 ghcr.io，提供的单元除主机端口外没有编辑过。独立版和 PostgreSQL 版都做了三项检查。第一次启动等到了容器变为健康。更新到新的摘要后，数据完好地恢复健康，在 PostgreSQL 版本里数据库容器没有被触动。更新到一个启动即退出的镜像时，`podman auto-update` 报告为 `rolled back`，之前的摘要重新健康运行，之前的工作流也仍在运行。作为 Podman 4.9.3 上的 root 安装，较早版本的单元在 systemd 下启动并重启。更新路径没有在那里运行，而且 4.9 的 Quadlet 不识别 `Notify=healthy`，所以这些单元还带有 `--sdnotify=healthy`。

随后两个版本又以 root 安装的方式运行了一遍，这正是这些单元所说的运行方式，在 systemd 下的一次性特权容器里使用 Podman 5.8.7。同一个本地注册表充当 ghcr.io 的镜像，单元未作编辑。独立版：启动等待容器健康，被杀掉的容器恢复健康。更新到良好镜像后在新摘要上健康启动，更新到启动即退出的镜像时报告为 `rolled back`，良好的镜像重新运行。每次之后都运行了一个工作流。PostgreSQL，带服务器和一个额外的 worker：对服务器执行 `systemctl start` 会等到数据库、然后服务器都健康，被杀掉的服务器恢复了。更新到良好镜像后，服务器和 worker 都迁移了，数据库容器未受触动。更新到启动即退出的镜像后报告为 `rolled back`，两者都回到良好镜像，数据库依然未受触动。工作流在之前、之间和之后都运行过。阅读该输出时需要知道的一点是，服务器和 worker 共用一个镜像。当第一个回滚时，另一个转而显示 `true` 并伴随一次重启，最终仍落在良好镜像上。哪一个先回滚，每次运行都不同。

在裸机上运行（2026-11-17），用的是真实的低成本 ARM 开发板，并针对 ghcr.io 本身做了 Quadlet 自动更新。
