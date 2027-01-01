---
title: "能直接运行您流程的 Node-RED 替代"
description: "能直接运行您 flows.json 的 Node-RED 替代方案：HotLoop Flow 为每个队列加上限，并提供部署记录、追踪和现成的 Glass 画面。"
sidebar:
  label: "从 Node-RED 到 Flow"
---

您已经在 Node-RED 里搭好了，而且运行正常。把同一个 flows.json 放进 HotLoop Flow 运行。在产线发现问题之前，您在办公桌前就能看到哪里需要动手。

## 可以直接投入生产的 Node-RED 替代方案

Node-RED 越铺越散，正在消耗您的成本。HotLoop 把同样的连接收进一个归您所有的系统，带有 20 个原生驱动和 HotLoop Glass 画面。[设置免费演示](https://hotloop.io/free-demo/)。

## 可以直接投入生产的 Node-RED HMI

流程已经搭好，现在您需要一个在生产环境里扛得住的 Node-RED HMI。HotLoop Glass 就是这个 HMI。[设置免费演示](https://hotloop.io/free-demo/)。

## 保留您流程的 Node-RED 替代方案

Flow 读取 Node-RED 的 v1 flows.json，也就是每一次 Node-RED 导出和流程库中每个条目背后的扁平 JSON 数组。指向您的文件，它就能运行。这个版本不认识的节点类型，在加载和保存后所有属性都完整保留。您可以在这里运行流程，之后再交还给 Node-RED。

我们把 Node-RED 自带的 62 个已录制示例流程在两个运行时里各跑了一遍。在全部 62 个上，Flow 给出的结果与 Node-RED 一致。Flow 会在部署之前列出它将跳过的每个节点，所以每一个意外都发生在您的办公桌前。

[阅读迁移指南。](/zh-hans/flow/migrating-from-node-red/)

## 开箱即用的 Node-RED HMI

用 Node-RED 做 HMI，意味着画面要自己搭。Glass 卡片则是现成的：仪表、趋势、写入按钮和报警列表。同一套布局从面板 PC 一路收缩到手机。按钮发出的每次写入都要经过 Safe writes，所以画面绝不会自行向机器下令。

[看看 Glass 是怎么工作的。](https://hotloop.io/features/#glass)

## 1. 取出流程文件

Flow 读取 Node-RED 的 v1 `flows.json`，也就是每次 Node-RED 导出和流程库中每个条目背后的扁平 JSON 数组。它逐字节加载和保存，所以 Pod 重启后，git 里的文件保持不变。改动一个属性，diff 也只有一行。

## 2. 运行导入报告

```bash
hotloop-flow import flows.json
```

报告会列出文件中的每种节点类型，包括子流程里的。它把节点分成受支持、部分受支持（并写明缺口）和不受支持三类。如果某个节点指向缺失或类型不对的配置节点，会连同它所查找的 id 一起列出。

## 3. 对照兼容性矩阵阅读缺口

每个节点都会写明它与 Node-RED 相比如何：完全、部分、有差异或仅 Flow 独有。如果某个节点声称部分兼容却没有列出缺少什么，测试就会让构建失败。完整矩阵见 [Node-RED 兼容性](/zh-hans/flow/compatibility/)。

这些差异都是有意为之。扇出的每个接收方都拿到自己的一份副本。`exec` 节点按白名单运行、不带 shell，文件节点的范围也受限。每个队列都有上限，详见[反压，看得见](/zh-hans/flow/back-pressure/)。

## 4. 保留工厂依赖的社区节点

Flow 用 Go 原生运行 Node-RED 的 Modbus、仪表板（绘制为 HotLoop Glass）、PostgreSQL 和电子邮件节点类型。每种都保留自己的类型名，使用它们的流程无需改动即可加载运行。

其他社区节点需要 Node.js，因为它们是 npm 包。每个节点单独失败并标明自己的类型，流程的其余部分照常启动。对于您自己编写的部分，[签名的 WebAssembly 插件](/zh-hans/flow/plugins/)可以取代 npm 包。

## 5. 导入您的凭据并设置管理员账户

Node-RED 的 `flows_cred.json` 以只读方式导入。以这种方式读入的内容，会在您下次保存时用认证加密重新加密。首次启动前，请按[快速入门](/zh-hans/flow/quick-start/)所示，设置好 Flow 所需的管理员账户和凭据密钥。

## 6. 检查定时任务、JSONata 和 Link Call，然后部署

- **定时任务。** 使用 crontab 的 Inject 与 Node-RED 的会在同一分钟触发。已在六个时区、真实的时钟调整前后，对 22 620 次触发做过核对。
- **JSONata。** Flow 自己的引擎通过了已发布的 1 686 个测试用例中的 1 673 个。其余 13 个未通过的用例都固定在一项测试里，并附有各自的原因。`$moment` 不会悄悄失败，而是告诉您该改用什么。
- **Link Call。** 可以正常使用，配合 Link Out 的返回模式。

然后部署。部署会在画布上和文字里展示这次改动，要求填写备注，并保留一份可以比对、可以回滚的记录。每一步的详细说明见[迁移您的 Node-RED 流程](/zh-hans/flow/migrating-from-node-red/)。[安装 HotLoop Flow](/zh-hans/flow/install/)即可让运行时跑起来。

## 买家最先问的几个问题

### 工业自动化场景下，最好的 Node-RED 替代方案是什么？

HotLoop Flow 保留您的流程，运行同一个 flows.json。它为每个队列加上限，记录每次部署，并提供追踪、重放和隔离的 Function 节点。

### 我可以把 Node-RED 流程导入 HotLoop Flow 吗？

可以。Flow 读取每次 Node-RED 导出所使用的扁平 flows.json 并运行它。文件按字节加载和保存，所以改动一个属性，在 git 里仍然只是一行 diff。

### 有开箱即用的 Node-RED HMI 吗？

有。HotLoop Glass 把仪表、趋势、写入按钮和报警列表做成现成的卡片，省去您自己搭画面的功夫。每一次写入都要经过 Safe writes。
