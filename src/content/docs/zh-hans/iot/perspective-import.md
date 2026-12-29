---
title: "Perspective 导入"
description: "把 Ignition Perspective 项目交给 HotLoop。每个视图都成为 Glass 画面，保留布局、绑定、按钮、面板和角色检查。"
---

你的操作员已经在用 Ignition Perspective 项目运行产线。把项目交给 HotLoop，每个视图都会成为一个 Glass 画面。它保留布局、组件，以及随工厂变化的颜色和文字。它保留执行写入的按钮、面板和弹窗、页面导航以及角色检查。产线从 HotLoop Edge、Gateway 或 IoT 运行。旧画面是客户的数据，只是被导入，绝不属于产品的一部分。

## 如何使用

做一份网关备份（Ignition 写出的 `.gwbk`），或从 Designer 导出项目（一个 `.zip`）。导入是一次 API 调用和一个 MCP 工具，而不是一个画面。它一次要生成几十个画面。

```sh
curl -X POST -H "Authorization: Bearer $TOKEN" --data-binary @gateway.gwbk \
  'https://gateway/api/dashboards/import/perspective?provider=edge:plc-1&dryRun=true'
```

`provider` 说明每个 Ignition 变量提供者对应哪台 HotLoop 设备。例如，`[edge]Motor1/Sts_Run` 是设备 `plc-1` 上的变量 `Motor1/Sts_Run`。先用 `dryRun=true` 运行。报告会说明一切，什么都不保存。然后不带它再运行一次。它在保存第一个画面之前会检查每个画面和每个变量。只要有任何问题，导入就什么都不保存。路由是 [`POST /api/dashboards/import/perspective`](/zh-hans/iot/api/)。代理有 `perspective_import`（[代理访问](/zh-hans/iot/mcp/)），除非另有说明，它是试运行。

导入对安装有两点要求。第一，画面读写的变量要先导入到设备上。项目的变量随设备的变量导入一起过来。第二，每个提供者都有一台设备。不在那里的变量会逐一列在报告里。

## 能转换的内容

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

## 报告

没有任何东西被悄悄丢弃。报告会连同视图和元素一起列出：

* 每个没有对应物的组件（例如 `ia.display.gauge`），
* 面板没有设置的每个属性和样式，
* 每个调用 Glass 不运行的东西的处理器（`system.net.httpGet`、`system.db.runQuery`、`system.perspective.login`），按名称，
* 每个无法读取的绑定或转换，
* 每张为适配而缩小的图片，
* 每个没有设备的变量提供者，以及每个不在这里的变量。

它还会说明过来了什么。这包括按类型统计的元素、绑定和处理器。它列出项目检查的安全级别以及每个级别在多少处被检查。它还列出画面写入的变量。

## 按钮写入的变量

Ignition 的变量除非另有说明，都是可读写的。HotLoop 以只读方式导入设备的变量，因为几千个点不该一次全部允许写入。导入通过用打开它的一方给出的参数运行每个处理器，找出画面写入的变量。电机面板用打开它时的路径构造出 `devicePath/OCmd_Start`，所以没有任何处理器直接写出它。导入把恰好这些变量标记为可写。应答把它们列为 `armed`。已发现但没人接受的设备上的点不会被允许写入；请先接受该设备。Ignition 标为 Read_Only 的变量保持只读。

每次写入仍然要经过写入门、变量的量程、角色和审计记录。按钮不是绕过它们的途径。

## 安全级别

Ignition 的 `isAuthorized` 检查一个人的安全级别。HotLoop 也有同样的东西（[认证与用户](/zh-hans/iot/authentication/)）。一个人持有命名级别，例如路径 `Authenticated/Roles/Maintenance`。持有某一级别的人在其路径上也满足它之上的级别。

导入会读取每个处理器的守卫要求什么。处理器只为获得授权的人写入的变量，会得到这些级别作为 `writeLevels`。之后服务器会拒绝不持有其中任何一个级别的人对它的写入。无论写入来自哪个画面或客户端，都是如此。维护技术员恰好得到维护类的写入。操作员得到前面没有守卫的写入。管理员持有所有级别。报告把它们列为 `levelled`。在设置、用户中，或通过 API 的 `securityLevels` 给一个人分配级别。名称就是项目已经在用的那些。

## 导入留下的内容

* 网关的用户和角色：报告会统计在用的级别。人员在 HotLoop 和 Vord 中创建。
* 网关脚本（项目库）：调用它的处理器会被列出。
* Vision 窗口和客户端变量。
* 报警管道和通知配置：HotLoop 有自己的报警管理和通知，在各自的画面上设置。
* 标签历史：用[历史导入](/zh-hans/iot/api/)把它带过来，来源是 Ignition 的 SQL 历史库或它的导出文件。

## 限制

网关备份最大 64 MB。包含面板的画面连同其中的图片最大 4 MiB。图片最大 2 MiB，更大时缩小以适配。一个面板最多 6,000 个元素，嵌套最深 12 层。一个处理器最多运行 200,000 步。
