---
title: "发布说明: Cascade 1.6.2"
description: "HotLoop Cascade 1.6.2 包含什么、升级时有哪些变化,以及动手改动一个运行中的工厂之前应该先读什么。"
sidebar:
  label: "1.6.2"
---

## 这是什么

1.6.2 给 Cascade 里的两样东西取了 HotLoop 到处都在用的名字。存放您已保存的登录、密钥和令牌的地方，在菜单和它自己的页面上叫 Credential vault。每次对工厂的写入都要经过的检查，在 HotLoop 写入步骤的帮助里以及 MCP 服务器对智能体的说明里叫 Safe writes。十四种语言都这样说，引擎、API、文件格式和每项设置都与 1.6.1 相同。

## 升级与回退

没有迁移。对 1.6.2 执行 `helm upgrade`，或让 `:stable` 滚动更新 Quadlet 单元。换回 1.6.1 是安全的，因为数据库里什么都没变。
