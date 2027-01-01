---
title: "HotLoop CODESYS 实机验证"
description: "看看 HotLoop for CODESYS 对照什么运行过，从 k3s 节点上的实时 CODESYS 运行时到裸机，以及已发布的内容。"
sidebar:
  label: "现状"
---

把 HotLoop 放到 PLC 旁边之前，您想知道它究竟对照什么运行过。本页列出已发布的内容和已证实的内容。

## 拉取已发布的 chart 和配置器镜像

- **Chart。** `hotloop-codesys` {{codesys}} 在 `{{codesysChartRepo}}` 的索引中，发布于 2026-12-20，之前的每个版本都在它旁边。它封装 HotLoop {{codesysNeeds}}。[发布说明](/zh-hans/releases/codesys-0-3-5/)说明每个 chart 改了什么，所以在安装 {{codesys}} 之前，您就知道哪些变了。
- **配置器镜像。** 0.3.3 的 `ghcr.io/hotloop-io/hotloop-provision` 无需登录即可拉取，提供 amd64 和 arm64，由 chart 运行。
- **App Store 上架。** EmberCORE App Store 已列出它，EmberNET 把它安装到您的租户上。

## 它对照什么运行过：k3s 节点上的真实运行时

chart 在 k3s 节点上以 Store 形式的值运行。同一个节点运行了一个真实的 CODESYS Control for Linux SL 4.22.0.0 运行时，带一个演示程序，以及一个 HotLoop Edge 镜像。它交付了以下全部结果：

- 设备、它的变量（没有一个可写）、它的报警和它的画面，无需任何手动步骤就出现了。
- 每个值读取正常并在变化。
- 删除一个 Pod 后，Pod 恢复了。
- 运行时重启期间，安装读为不良，原因是“PLC 的运行时没有应答”。大约 88 秒后它自己恢复了。
- 从仪表板发出的签名登录，让一个人以操作员或管理员身份登录。错误的应用、错误的租户、已过期的、错误的签发者和被篡改的，各自都被拒绝。
- 已发布的 chart 用 Helm 从线上索引渲染。

下面的连接器是 HotLoop 核心的 CODESYS 驱动。它已对照 CODESYS Control for Linux SL 4.22.0.0 运行时，在线验证了读取和写入。这一切也已在裸机上运行过（2026-11-17）。

## 一个配置文件生成一个画面和一台或多台设备

一个配置文件生成一个画面，并从 `device` 生成一台设备，或从 `devices` 生成任意协议的多台设备。接下来是什么，[路线图](/zh-hans/codesys/roadmap/)里有。
