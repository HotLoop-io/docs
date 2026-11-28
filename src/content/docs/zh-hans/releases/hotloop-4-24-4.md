---
title: "core 4.24.4 发布说明"
description: "HotLoop core 4.24.4 包含什么、升级时有哪些变化,以及动手处理一个正在运行的工厂之前应该先读什么。"
sidebar:
  label: "4.24.4"
---

你在 HotLoop 里搭建的画面有了名字：Glass。菜单写作 Glass，原来把画面叫作仪表板的每个标签、标题、空状态和帮助文字，现在都写作 Glass 画面，并且在十四种语言里读起来一样，因为 Glass 是产品名，无论在哪里读到都保持 Glass。仅为 amd64 构建；多架构构建作为下一个版本跟进。

## 变更内容

- **HotLoop Glass。** 菜单里的 Dashboards 条目现在是 Glass，连同它的新建、设置、导出和导入按钮、空状态和帮助文字。周围的文字用平实的语言翻译成西班牙语、法语、意大利语、德语、挪威语、保加利亚语、希腊语、韩语、日语、越南语、印地语、中文和阿拉伯语。手机上安装的应用在报警旁边提供一个 Glass 快捷方式。参见 [HotLoop Glass](/zh-hans/iot/dashboards/)，它保留原名，所以每个链接都照常有效。
- **消息也写作 Glass。** 说明谁搭建、保存、导入或删除了画面的 Logbook 行、写入按钮留在审计记录里的原因（`Glass screen <id> / <card>`）、保存或导入返回的错误，以及搭建、修改、导出和导入画面的 MCP 工具的描述，都使用新名字。参见 [代理访问](/zh-hans/iot/mcp/) 和[画面文件](/zh-hans/iot/screen-file/)。

## 迁移

无。

## API 变更

无。没有任何路由、权限、设置、数据库表或画面文件发生变化。`/api/dashboards`、`dashboards.read` 和 `dashboards.write`、画面的 `#dashboards` 地址、Logbook 里的 `dashboard:<id>` 主体以及 `hotloop-screen` 文件格式都与以前一样，所以每个脚本、书签、面板地址和已保存的画面都照常工作。

## 从 4.24.3 升级

一次普通的 `helm upgrade`。没有迁移，也没有新的密钥。升级之前写下的 Logbook 行或审计原因的措辞不会改变；新的会写作 Glass 画面。

## 尚未验证的内容

- 英语之外十三种语言的画面文字遵循 HotLoop 的共用术语表。每种语言的母语读者还没有审阅过。
