---
title: "Perspective 导入"
description: "把 Ignition Perspective 项目交给 HotLoop。每个视图都成为 Glass 画面，保留布局、绑定、按钮、面板和角色检查。"
---

:::note[包含即将推出的内容]
本页有一部分比 HotLoop core 4.33.1 更新，所以您安装的版本里有什么，请看[发布说明](/zh-hans/releases/)。
:::

您的操作员早已用 Ignition Perspective 项目在运行产线。把这个项目交给 HotLoop，每个视图都会作为 Glass 界面过来。布局、组件，以及跟随工厂变化的颜色和文字都保留。会写入的按钮、面板和弹窗、页面导航和角色检查也都保留。产线从 HotLoop Edge、Gateway 或 IoT 运行。旧界面是客户的数据，是导入进来的，绝不是产品的一部分。

## 把项目交给 HotLoop：先演练，再导入

做一份网关备份（Ignition 写出的 `.gwbk`），或从 Designer 导出项目（一个 `.zip`）。导入是一次 API 调用和一个 MCP 工具，而不是一个画面。它一次要生成几十个画面。

```sh
curl -X POST -H "Authorization: Bearer $TOKEN" --data-binary @gateway.gwbk \
  'https://gateway/api/dashboards/import/perspective?provider=edge:plc-1&dryRun=true'
```

`provider` 说明每个 Ignition 变量提供方对应哪台 HotLoop 设备。例如 `[edge]Motor1/Sts_Run` 就是设备 `plc-1` 上的变量 `Motor1/Sts_Run`。请先用 `dryRun=true` 运行。报告会说明一切，什么都不保存。然后再不带它运行。它会先检查每个界面和每个变量，然后才保存第一个。有任何问题的导入，什么都不会保存。路由是 [`POST /api/dashboards/import/perspective`](/zh-hans/iot/api/)。代理有 `perspective_import`（[代理访问](/zh-hans/iot/mcp/)），除非另有说明，它就是演练。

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

它还会说明导入了什么：按类型统计的元素、绑定和处理程序。它会列出项目检查的安全级别，以及每个级别有多少处检查它。它还会列出界面写入哪些变量。

## 导入只启用您的按钮所写入的那些变量

Ignition 变量除非另有说明，都是可读可写的。HotLoop 以只读方式导入设备的变量，因为几千个点位不该一次全部放开。导入会用打开它的一方给出的参数，运行每个处理程序，从而找出界面写入的变量。电机面板会用它被打开时的路径拼出 `devicePath/OCmd_Start`，所以没有任何处理程序直接写出它的名字。导入恰好把这些变量标为可写，回答里把它们列为 `armed`。在没人接受的已发现设备上的点位不会放开，请先接受该设备。Ignition 标为 Read_Only 的变量仍是只读的。

每一次写入仍然要遇到写入门、变量的范围、角色和审计记录。按钮绝不是绕过它们的办法。

## 安全级别

Ignition 的 `isAuthorized` 检查一个人的安全级别。HotLoop 也有同样的机制（[认证与用户](/zh-hans/iot/authentication/)）。一个人持有有名字的级别，例如路径 `Authenticated/Roles/Maintenance`。持有某个级别的人，也满足该路径上更高的级别。

导入会读出每个处理程序的守卫要求什么。处理程序只为已授权的人写入的变量，会带上这些级别作为 `writeLevels`。此后，服务器会拒绝不持有其中任何一个的人对它的写入，无论写入来自哪个界面或客户端。维护技术员恰好得到维护类的写入权限。操作员得到前面没有守卫的写入权限。管理员持有所有级别。报告把它们列为 `levelled`。请在 Settings、Users 里，或通过 API 的 `securityLevels`，给每个人分配级别。名称就是项目已经在用的那些。

## 导入留下的内容

* 网关的用户和角色：报告会统计在用的级别。人员在 HotLoop 和 Vord 中创建。
* 网关脚本（项目库）：调用它的处理器会被列出。
* Vision 窗口和客户端变量。
* 报警管道和通知配置：HotLoop 有自己的报警管理和通知，在各自的界面上设置。
* 变量历史：通过[历史导入](/zh-hans/iot/api/)，从 Ignition 的 SQL 历史库或其导出文件把它带过来。

## 限制：备份、界面和面板最多能有多大

网关备份最大 64 MB。包含面板的界面，连同里面的图片，最大 4 MiB。一张图片最大 2 MiB，超过时会缩小到合适的大小。一个面板最多有 6,000 个元素，最多嵌套 12 层。一个处理程序最多运行 200,000 步。
