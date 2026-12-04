---
title: "core 4.24.6 发布说明"
description: "HotLoop core 4.24.6 包含什么、升级时有哪些变化,以及动手处理一个正在运行的工厂之前应该先读什么。"
sidebar:
  label: "4.24.6"
---

每个功能只有一个名字，在菜单、画面、帮助文字和 hotloop.io 上都一样。

## 变更内容

- **菜单里每个功能一个名字。** Alarm management、Automation rules、Rule blueprints、Procedures、Setpoint recipes、Energy monitoring、Equipment entities、Plant tree、Multi-site roll-up、Agent access 和 The Board。Devices 画面的 Discovered 视图叫 Device discovery。
- **功能内部的各个部分也用同一个名字。** 脚本在你选择、运行或构建的每个地方都叫 procedure。辅助项叫 operator value。设备树在任何画面提到它的地方都叫 plant tree。Alarm shelving 和 Alarm paging 在各自的帮助文字里给这两部分命名，每一次写入都经过 Safe writes，也就是写入闸门在每个提示里使用的名字。
- **操作员日志行。** 设备设置在第一个 Glass 画面无法保存时留下的备注写作 Glass 画面，这是旧称最后留下的地方。
- **OPC UA Services 保持在 4840。** Edge 和 Gateway 的 chart 通过版本的 Service 以及 `opcuaServer.service.port`（默认 4840）上的 `<release>-opcua` 发布 OPC UA 服务器，目标端口放在容器的命名端口上。在占用 4840 的 CODESYS 运行时旁边，把节点网络上的服务器移到 4850，不会再让控制台的 Task Manager 变成空白。chart 值里关于 broker 的注释现在也写明 broker 启动时没有用户。
- **十四种语言。** 每个名字周围的文字，依据 HotLoop 共用术语库，用平实的语言翻译成西班牙语、法语、意大利语、德语、挪威语、保加利亚语、希腊语、韩语、日语、越南语、印地语、中文和阿拉伯语。Safe writes 在每种语言里都还是 Safe writes，就像 Glass 还是 Glass。

## 迁移

无。

## API 变更

无。没有任何路由、权限、设置、数据库表、MCP 工具名、画面文件或配置键发生变化。`/api/scripts`、`scripts.run`、`/api/equipment`、`call_script`、`script:<id>`、`HOTLOOP_NOTIFY_ENABLED` 等都和以前一样，所以每个脚本、书签、代理和已保存的文件都照常工作。

## 从 4.24.5 升级

普通的 `helm upgrade`。没有迁移,也没有新的 secret。
