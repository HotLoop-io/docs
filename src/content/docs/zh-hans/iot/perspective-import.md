---
title: "Perspective 导入"
description: "把 Ignition Perspective 项目交给 HotLoop。每个视图都成为 Glass 画面，保留布局、绑定、按钮、面板和角色检查。"
---

:::note[包含即将推出的内容]
本页也涉及一些比最新版本 HotLoop core 4.33.1 更新的内容，其中一部分可能不在您已安装的版本里。改动了什么，请看[发布说明](/zh-hans/releases/)。
:::

您的操作员已经在用 Ignition Perspective 项目运行产线，没有人想手工重建每一个视图。把项目交给 HotLoop，每个视图都会作为 Glass 界面过来。每一个都保留它的布局和组件，它的颜色和文字仍然跟随工厂。它的按钮会写入，它的面板、弹窗、页面导航和角色检查，也都保留。产线从 HotLoop Edge、Gateway 或 IoT 运行。旧的界面是客户的数据，是导入的，绝不是产品的一部分。

## 把项目交给 HotLoop：先演练，再导入

做一份网关备份（Ignition 写出的 `.gwbk`），或从 Designer 导出项目（一个 `.zip`）。导入是一次 API 调用和一个 MCP 工具，而不是一个画面。它一次要生成几十个画面。

```sh
curl -X POST -H "Authorization: Bearer $TOKEN" --data-binary @gateway.gwbk \
  'https://gateway/api/dashboards/import/perspective?provider=edge:plc-1&dryRun=true'
```

`provider` 说明每个 Ignition 标签提供者对应 HotLoop 的哪台设备。例如，`[edge]Motor1/Sts_Run` 就是设备 `plc-1` 上的变量 `Motor1/Sts_Run`。请先用 `dryRun=true` 运行，因为报告会说明一切，而且什么都不保存。然后再不带它运行。它会在保存第一个之前，检查每个界面和每个变量，所以只要有任何问题，这次导入就什么都不保存。路由是 [`POST /api/dashboards/import/perspective`](/zh-hans/iot/api/)，智能体有 `perspective_import`（[智能体访问](/zh-hans/iot/mcp/)），除非它另有说明，否则就是演练。

导入需要安装方面的两样东西。第一是界面所读写的变量，要先在设备上导入。项目的变量随设备的变量导入一起过来。第二是每个提供者都有一台设备。所有不存在的变量，都会在报告里列出。

## 视图、绑定、处理程序和弹窗，原样过来

| Perspective | 在 HotLoop 中 |
|---|---|
| 一个视图 | 带一张**面板**卡片的 Glass 画面（[HotLoop Glass](/zh-hans/iot/dashboards/)） |
| 一个页面及其地址 | 面板的 `route`；导航通过它找到页面 |
| 共享的顶部和底部停靠区（页眉、导航栏） | `docks`，绘制在每个页面上 |
| 坐标容器，百分比和固定 | 按比例或按像素放置子元素的方框 |
| 标签、按钮、切换开关、文本框、数值输入、图片、进度条 | 相同的元素，样式保持原样 |
| 报警状态和日志表 | 实时报警列表和报警历史 |
| 嵌入的视图 | 绘制在面板里的面板，带着它的参数 |
| 表达式绑定和属性绑定 | 面板实时求值的表达式语言：`tag()`、`if()`、`isGood()`、`getBit()`、`numberFormat()`、`isAuthorized()` 等 |
| 绑定上的脚本转换 | 同一个脚本，作用在绑定的值上 |
| 事件处理器（按下、释放、变化、启动） | 同样的 Python，在浏览器里运行 |
| `system.tag.readBlocking`、`writeBlocking`、`writeAsync` | 通过 `POST /api/write` 读写变量，并带上操作人的名字 |
| `system.perspective.openPopup`、`closePopup`、`navigate` | 面板带着参数打开、关闭，页面随之切换 |
| `system.perspective.isAuthorized` | 检查此人持有的安全级别 |
| `system.alarm.queryStatus`、`system.date.*`、`time.sleep`、`invokeAsynchronous` | 相同 |
| 网关图片文件夹里的图片 | 在面板里（对画面来说太大的图片会被缩小，报告会说明） |

为一条线上每台电机服务的面板，就是一个面板。它用每台电机的参数打开，和原来一样。

## 报告会点出每个没有过来的视图和元素

没有任何东西被悄悄丢弃。报告会连同视图和元素一起列出：

* 每个没有对应物的组件（例如 `ia.display.gauge`），
* 面板没有设置的每个属性和样式，
* 每个调用了 Glass 不运行的东西的处理程序（`system.net.httpGet`、`system.db.runQuery`、`system.perspective.login`），按名称列出，
* 每个无法读取的绑定或转换，
* 每张为适配而缩小的图片，
* 每个没有设备的变量提供者，以及每个不在这里的变量。

它还会说明哪些过来了，所以您能看到按类型的元素、绑定、处理程序，以及界面所写入的变量。它列出项目检查的安全级别，以及每个级别在多少处被检查。

## 导入只启用您的按钮所写入的那些变量

Ignition 的变量，除非另有说明，都是可读可写的。HotLoop 以只读方式导入设备的变量，绝不会一次启用几千个点。导入会用开启它的一方给出的参数，运行每一个处理程序，以此找出界面所写入的变量。所以一个用打开它时的路径拼出 `devicePath/OCmd_Start` 的电机面板，即使没有任何处理程序直接点名这个变量，也能被找到。它恰好把这些变量标记为可写，并在答复里以 `armed` 列出。没有被接受的、已发现设备上的点不会被启用，所以请先接受设备。Ignition 标记为 Read_Only 的变量，仍然是只读的。

每一次写入仍然要遇到写入门、变量的范围、角色和审计记录。按钮绝不是绕过它们的办法。

## 安全级别

Ignition 的 `isAuthorized` 检查一个人的安全级别。HotLoop 有同样的东西（[认证与用户](/zh-hans/iot/authentication/)）。级别有名字，人持有它们，级别就是像 `Authenticated/Roles/Maintenance` 这样的路径。持有某个级别的人，也满足它路径上更上面的级别。

导入会读取每个处理程序的保护所要求的东西。一个处理程序只为经过授权的人才写入的变量，会把这些级别作为 `writeLevels` 带上。于是服务器会拒绝不持有其中任何一个级别的人发来的写入，无论是哪个界面或客户端发送的。维修技术员恰好得到维修的写入，操作员得到没有保护挡在前面的写入，admin 持有每一个级别。报告把它们列为 `levelled`。在 Settings、Users 里，或通过 API 的 `securityLevels`，给人分配级别。这些名字就是项目已经在用的名字。

## 导入留下的内容

* 网关的用户和角色：报告会统计在用的级别。人员在 HotLoop 和 Vord 中创建。
* 网关脚本（项目库）：调用它的处理器会被列出。
* Vision 窗口和客户端变量。
* 报警管道和通知配置：HotLoop 有自己的报警管理和通知，在各自的界面上设置。
* 变量历史：通过[历史导入](/zh-hans/iot/api/)，从 Ignition 的 SQL 历史库或其导出文件把它带过来。

## 限制：备份、界面和面板最多能有多大

网关备份最大 64 MB。包含面板的界面，连同里面的图片，最大 4 MiB。一张图片最大 2 MiB，超过时会缩小到合适的大小。一个面板最多有 6,000 个元素，最多嵌套 12 层。一个处理程序最多运行 200,000 步。
