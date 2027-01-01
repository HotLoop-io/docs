---
title: "HotLoop for CODESYS 界面"
description: "为您的 CODESYS PLC 在运行时旁提供画面、报警和历史，通过它自带的 OPC UA 服务器读取，无需在 CODESYS 中安装任何东西。"
sidebar:
  label: "概览"
---

您的操作员需要一块画面，而 PLC 不需要任何下载就能给他们。HotLoop for CODESYS 是与 CODESYS 运行时运行在同一节点上的 HotLoop。它通过运行时自带的 OPC UA 服务器读取 PLC 的变量，把它们放到面板 PC、手机或墙上的画面里，在这些变量上产生报警并保存历史。CODESYS 里不安装任何东西，也没有任何东西写入 PLC。这就是您原本要在 CODESYS WebVisu 里构建的画面，只是画在运行时之外。操作员得到一块无需下载到 PLC 的画面，PLC 则多了一双不依赖节点上其他任何东西的眼睛。

它是八款 HotLoop 产品之一，有自己的发布线。最新的 chart 是 2026-12-20 发布的 {{codesys}}。它下面是 HotLoop Edge，所以[Edge 页面](/zh-hans/edge/overview/)上的一切在这里同样成立。

![Line 2 Glass 画面：四张数值卡片、一个仪表、十五分钟趋势和报警列表](/codesys/screen.png)
![同一画面，深色模式](/codesys/screen-dark.png)

这些画面来自一次真实运行：HotLoop 的默认界面读取 CODESYS Control for Linux SL 4.22.0.0 运行时。PLC 程序是 HotLoop 的演示，所以数字是演示的数字。标签（Line 2、Mixer temperature、Riverside Bottling）由[配置文件](/zh-hans/codesys/profile/)提供。

## 三个部分给您一块能用的画面

| 部分 | 是什么 | 位置 |
|---|---|---|
| Chart `hotloop-codesys` | 围绕 `hotloop-edge` 的封装，带有节点上运行时的默认值：SQLite、一个副本，并开启 HotLoop Edge 的所有功能。HotLoop chart 的每个修复都会到达这里。 | `{{codesysChartRepo}}` |
| Provisioner | 一个静态 Go 二进制文件，把配置文件应用到 HotLoop 并使其保持正确。它不保存任何配置文件。 | `ghcr.io/hotloop-io/hotloop-provision` |
| 配置文件 | 一个 JSON 文件：设备、要保留的变量、报警和一个画面。你提供的唯一输入。 | 安装命名空间中的一个 Secret，[在此说明](/zh-hans/codesys/profile/) |

## 按程序员起的名字读取每个变量

CODESYS 文档化的第三方读取控制器变量的方式只有一种，就是运行时自带的 OPC UA 服务器。PLC 用 IDE 中的 Symbol Configuration 发布您想看的内容。HotLoop 按程序员起的名字读取这些变量，比如 `Application.GVL_Line.rTemp`，而不是按节点 id。Symbol Configuration 是对 PLC 项目的唯一改动。CODESYS Gateway 的通道协议没有面向第三方的文档，所以 HotLoop 使用 OPC UA。

读取由 HotLoop 核心的 CODESYS 连接器完成。它是 OPC UA 驱动加上 CODESYS PLC 额外需要的部分。它发现应用导出了什么、有哪些类型，并把数组和结构展开为每个字段一个点。重启或下载之后，它无需人工就会重新连接，并把每个请求切分到运行时公布的限制之内。[协议页面](/zh-hans/iot/protocols/)载有从 HotLoop 4.19.4 起的连接器参考，并说明连接器对照哪些做过验证、哪些没有。

## 配置器自动让您的画面保持正确

一旦 HotLoop 和节点自带的运行时都有响应，配置器就会建立配置文件里的设备、变量、报警和画面，然后每五分钟再看一次。PLC 此后新增的变量会被加入，PLC 不再有的变量会读为不良，并附上服务器给出的原因。画面和报警缺失时会被创建。只有当配置文件的 `revision` 高于创建它们的那一版时才会被替换，所以人做的修改会保留到更新的配置文件发布。

## 按设计只读，不向运行时添加任何东西

- **您的 PLC 保持只读。** 配置器建立的每个变量都是只读的，配置文件不把任何一个标为可写。以后有人给某个变量布防时，[写入门](/zh-hans/gateway/write-gate/)和 PLC 自己的符号权限都有发言权。
- **运行时保持原样。** HotLoop 不添加库、任务或代理。
- **您的节点保持轻量。** HotLoop 在节点自己的存储上使用 SQLite，只有一个副本，所以没有数据库 pod。
- **链路中断，画面依然在。** 两个 pod 都能无时限地容忍不可达或未就绪的节点，这些容忍设置都在 chart 中。[目前进展](/zh-hans/codesys/where-it-stands/)说明了在真实节点上运行过什么。

## 今天就把画面放到您的 PLC 旁

HotLoop 运行在运行时旁边，通过它自带的 OPC UA 服务器读取。您的 PLC 项目只因 Symbol Configuration 而改变。[安装 HotLoop for CODESYS](/zh-hans/codesys/install/)，了解[配置文件](/zh-hans/codesys/profile/)包含什么，或查看[目前进展](/zh-hans/codesys/where-it-stands/)和[路线图](/zh-hans/codesys/roadmap/)。在工厂里运行它？[在企业中使用 HotLoop](/zh-hans/business/)涵盖许可和联系我们的方式。
