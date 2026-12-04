---
title: "core 4.25.0 发布说明"
description: "HotLoop core 4.25.0 包含什么、升级时有哪些变化,以及动手处理一个正在运行的工厂之前应该先读什么。"
sidebar:
  label: "4.25.0"
---

Ignition Perspective 项目以 Glass 的形式进来，画面相同，面板相同，按钮相同，而且按钮能写入。安全级别决定哪个人可以对哪台设备做哪种写入，服务器负责强制执行。Glass 面板新增趋势、流动物料、报警横幅、浅色和深色主题以及真正的手机布局。

## 变更内容

- **Perspective 导入。** 来自网关备份或项目导出的 Perspective 项目以 Glass 面板的形式进来。每个视图都保留它的布局、组件、颜色、绑定、面板、带参数的弹窗、停靠区、导航和角色检查。表达式和 Python 事件处理程序按原样写入，并在页面里以服务器读取的方式运行。画面会写入的 tag 被标为可写，导入报告会列出所有未能映射的内容。没有任何内容被悄悄丢弃。`POST /api/dashboards/import/perspective` 和 `perspective_import` MCP 工具默认是试运行，除非另行指定。
- **Glass 面板卡片。** 一张卡片就是一整个操作员画面：跟随工厂变化的绑定、通过 Safe writes 写入的按钮、带着打开者传入参数在画面上方打开的弹窗、停靠区，以及面板之间的导航。
- **面板元素和布局。** 绑定到 tag 的迷你趋势线、沿线流动的物料、带确认功能的优先级报警横幅、浅色和深色面板主题、为手机绘制的布局、手机面板、变化数字用的等宽数字，以及比屏幕高时可以滚动的弹窗。
- **安全级别。** 人所持有的命名级别在设置、用户里设定，tag 被写入时要求的级别也在这里。服务器检查每一次写入，无论来自哪个画面、客户端或令牌，并用 `403` 拒绝，同时指出所需的级别。管理员满足每一个级别，所以没有人会失去原来就有的写入权限。导入会根据旧画面使用的保护条件来设定级别。
- **大型工厂也能快速打开。** Equipment entities 每次只绘制一个窗口的图块，并让搜索稳定下来。在一个有 11,840 个 tag 的工厂里，Equipment entities 和 Tags 各自在 15 秒内打开，而以前两者都会超时。
- **OPC UA PubSub Security Key Service。** 密钥自动轮换，没有人需要手动输入。Gateway 或 Edge 通过自己的 OPC UA 服务器应答 `GetSecurityKeys`，默认开启，它的 PubSub 发布者和订阅者跟随这项服务，或其他厂商的密钥服务。
- **PubSub 数组、结构和发现。** 发布者把由多个 tag 组成的数组或结构作为一个字段发送。订阅者向发布者索取它的元数据、端点和 writer 配置，发布者作出应答，已对照 OPC Foundation 的 .NET 栈验证。
- **OPC UA 服务器写入。** 客户端通过 OPC UA 服务器，经由 Safe writes 写入可写的 tag，使用与其他所有写入相同的武装和审计。X.509 证书登录在二进制文件和 chart 中默认开启。
- **SNMP set 和 BACnet WriteProperty。** 已武装的 tag 通过 Safe writes 以 SNMP set 或 BACnet WriteProperty 写入，支持 BACnet 优先级和 relinquish，已在真实代理和真实设备上验证。
- **在运行中的网关上恢复备份。** 管理员通过 API 或 MCP 在一个事务里恢复一份命名备份。如果备份无法放入当前模式，或者中途失败，数据库保持原样。
- **设置里的服务开关。** OPC UA 服务器、store and forward、broker 和备份各有一个设置画面上的开关，十四种语言均可使用。
- **UniFi。** HotLoop 通过控制台关闭再重新打开交换机端口，适用于任何端口，也适用于 OT 网络上最新出现的未知设备。Overview 描绘每条 WAN 的下载和上传。OT 监视记得 PLC 最初接在哪个端口，当它的线缆出现在另一个端口或另一台交换机上时发出报警，已在真实的 UDM Pro 上验证。
- **broker Service 保持在 1883。** Gateway 和 Edge 的 chart 无论 pod 监听哪个端口，都在 1883 和 8883 上发布 broker，所以节点网络上的 pod 在节点自己的 broker 旁边，也能让集群内的所有客户端继续工作。

## 迁移

- `0031_unifi_known_home`：被监视的 UniFi 客户端归属于哪里。
- `0032_security_levels`：`users.levels` 和 `tags.write_levels`。

两者都只是新增。回滚到 4.24.7 可以在新模式上运行，已按这种方式测试。

## API 变更

- 新增：`POST /api/dashboards/import/perspective`、`GET /api/panels`、`GET /api/panels/compile`、`GET /api/tags/kinds`、`POST /api/backup/{name}/restore`。
- 新字段：`POST /api/users` 和 `PUT /api/users/{username}` 上的 `securityLevels`，以及登录应答和 `GET /api/auth/session` 中的该字段。省略它的 `PUT` 会保留此人的级别。
- 新字段：tag 上的 `writeLevels`。保存时不带它的 tag 会保留它已有的级别。
- 新的拒绝：对某个 tag 的写入，如果此人不具备它要求的级别，会返回 `403` 并指出所需的级别。
- 新增 MCP 工具：`perspective_import`。
- OPC UA：服务器上的 `GetSecurityKeys`，以及对可写 tag 的写入。

## 从 4.24.7 升级

一次普通的 `helm upgrade`。两项迁移在第一次启动时运行。没有新的密钥。

有两个默认值改变。OPC UA 服务器上的 X.509 登录已开启（`opcuaServer.allowX509: true`），证书只能以它所映射的用户身份登录。broker 的 Service 按名称发布 1883 和 8883，无论 pod 监听哪个端口。
