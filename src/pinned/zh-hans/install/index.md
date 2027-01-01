---
title: "安装 HotLoop，今天就读取 PLC"
description: "在 k3s 上用 Helm，或在设备上用 Podman Quadlet，安装任意 HotLoop 产品，让每台设备跟随 stable 标签并自动更新。"
sidebar:
  label: "安装"
---

您想让 HotLoop 不经冗长设置就读取您的设备，两种真正的安装方式可以做到。在 k3s 或任意 Kubernetes 上使用 Helm，或在不属于集群的设备上使用 Podman 加 Quadlet。启动它们的 shell 关闭后，两者仍会继续运行。简单的 `podman run` 是快速试用的办法，Flow 的页面也这样说，但它不算安装。

## 选择适合您设备的安装方式

| 您有 | 使用 | 页面 |
|---|---|---|
| 一个 k3s 或 Kubernetes 集群 | Helm | [k3s 和 Helm](/zh-hans/install/helm/) |
| 一块低成本 ARM 开发板、一台 NUC 或一台小型工控机，没有集群 | Podman Quadlet | [Podman Quadlet](/zh-hans/install/quadlet/) |
| 两者皆可，并且想了解更新的行为 | | [安全更新](/zh-hans/install/auto-update/) |

## 今天就安装八款产品中的任意一款

| 产品 | 最新发布 | Helm | Quadlet | 从这里开始 |
|---|---|---|---|---|
| [HotLoop IoT](/zh-hans/iot/overview/) | {{hotloop}} | 支持 | 支持 | [安装 IoT](/zh-hans/iot/install/) |
| [HotLoop Edge](/zh-hans/edge/overview/) | {{hotloop}} | 支持 | 支持 | [安装 Edge](/zh-hans/edge/install/) |
| [HotLoop Gateway](/zh-hans/gateway/overview/) | {{hotloop}} | 支持 | 支持 | [安装 Gateway](/zh-hans/gateway/install/) |
| [HotLoop Relay](/zh-hans/relay/overview/) | {{hotloop}} | 支持 | 支持 | [安装 Relay](/zh-hans/relay/install/) |
| [HotLoop Flow](/zh-hans/flow/overview/) | {{flow}} | 支持 | 支持 | [安装 Flow](/zh-hans/flow/install/) |
| [HotLoop Cascade](/zh-hans/cascade/overview/) | {{cascade}} | 支持，无需登录 | 支持，无需登录, 参见 [用 Podman Quadlet 运行 Cascade](/zh-hans/cascade/quadlet/) | [运行 Cascade](/zh-hans/cascade/running/) |
| [HotLoop for CODESYS](/zh-hans/codesys/overview/) | {{codesys}} | 支持，或通过 EmberCORE App Store | 不支持 | [安装 HotLoop for CODESYS](/zh-hans/codesys/install/) |
| [HotLoop Transmitter](/zh-hans/transmitter/overview/) | 1.3.0 | 不支持，它是 CODESYS 库 | 不支持，它是 CODESYS 库 | [安装 Transmitter](/zh-hans/transmitter/install/) |

HotLoop IoT、Edge、Gateway 和 Relay 出自同一个标签，同步发布，所以共用一个版本号。Flow、Cascade、HotLoop for CODESYS 和 Transmitter 各有自己的版本号。IoT、Edge 和 Gateway 的 Quadlet 单元需要 Podman 5.0 或更高版本，Relay 的单元在 Podman 4.9.3 上运行过。Debian Bookworm 自带的 Podman 4.3 没有 Quadlet，所以低成本设备请升级到 Trixie 或更新版本。

## 从 EmberNET App Store 安装，只需 1 分 7 秒

在 EmberNET 上，App Store 就是安装。它在您选的节点上替您运行同一个 Helm chart，所以您不用碰 chart、values 文件和命令行。我们在真实节点上计时：从打开 App Store 到看板上出现实时读数，用时 1 分 7 秒。

<figure>
<video controls preload="none" playsinline width="1920" height="1080" poster="/embernet-install/poster.webp" aria-label="Installing HotLoop Gateway from the EmberNET App Store, start to live data in 1 minute 7 seconds" style="width:100%;height:auto;aspect-ratio:16/9">
<source src="/embernet-install/install-hotloop-on-embernet.mp4" type="video/mp4" />
<source src="/embernet-install/install-hotloop-on-embernet.webm" type="video/webm" />
您的浏览器无法播放此视频。 <a href="/embernet-install/install-hotloop-on-embernet.mp4">下载视频</a>.
</video>
<figcaption>One take, real time. The clock runs from the moment the App Store opens until HotLoop is reading data, and the wait for the install is shown at four times speed.</figcaption>
</figure>

1. 在 EmberCORE 中打开 **App Store**。

   ![带有类别、发布者和排序筛选的 EmberCORE App Store](/embernet-install/hotloop-install-01-app-store.webp)

2. 选择 **HotLoop** 类别，然后在 HotLoop Gateway 上点 **部署**。HotLoop 的每个产品在这个类别里都有自己的卡片。

   ![按 HotLoop 类别筛选的 App Store，显示 HotLoop Cascade、Edge、Relay、Flow、Gateway 和 IoT 的卡片](/embernet-install/hotloop-install-02-hotloop-apps.webp)

3. 选择节点，再点一次 **部署**。

   ![已选好节点的 HotLoop Gateway 部署对话框](/embernet-install/hotloop-install-03-choose-node.webp)

4. EmberCORE 确认安装，HotLoop Gateway 会出现在 **运行中的应用** 里，并显示版本和 Flux 地址。

   ![EmberCORE 提示 HotLoop Gateway 正在节点上安装的消息](/embernet-install/hotloop-install-04-installing.webp)

   ![运行中的应用页面，HotLoop Gateway 正在运行，显示版本、在线的 Flux 地址，以及启动、打开、Pod Shell、设备 Shell 和移除按钮](/embernet-install/hotloop-install-05-running.webp)

5. 点 **启动**。EmberCORE 会为你登录，HotLoop 打开时这台设备自身的状态已经在读取，所以你最先看到的就是实时数据。

   ![在 EmberCORE 中已登录并打开的 HotLoop Gateway，显示 1 台设备、4 个标签中 4 个正在上报、没有告警，菜单中有 Glass](/embernet-install/hotloop-install-06-hotloop-signed-in.webp)

6. 把你关心的标签固定下来，它们就成了看板上的实时仪表。

   ![把标签固定到看板的对话框，列出节点的 CPU、内存和磁盘标签](/embernet-install/hotloop-install-07-pin-a-tag.webp)

   ![HotLoop 看板，用实时仪表显示节点的 CPU、内存和磁盘使用率，菜单中有 Glass](/embernet-install/hotloop-install-08-board-live.webp)

EmberNET 文档也逐页讲解同样的安装过程：[EmberNET 上的 HotLoop Gateway](https://embernet.ai/docs/app-store/hotloop)。

## 在真实工厂依赖它之前，先保护好您的数据

- 请阅读[写入门](/zh-hans/gateway/write-gate/)。它在每款产品中都一样，正因如此，您没有布防的设备不会被任何操作驱动。
- 在低成本设备上，请把数据库放在 USB SSD 上，不要放在 SD 卡上。历史记录每天整日都在写入，SD 卡正是因此而磨损。
- 请备份设备密码密钥。它在数据库之外，也在备份之外，所以属于您的数据。做法见[备份](/zh-hans/iot/backup/)。
- 把站点升到更高一级的产品、或跨版本升级之前，先做备份，并把备份复制到设备之外。
