---
title: "发布说明: Cascade 1.8.0"
description: "HotLoop Cascade 1.8.0 包含什么、升级时有哪些变化,以及动手改动一个运行中的工厂之前应该先读什么。"
sidebar:
  label: "1.8.0"
---

## 这是什么

1.8.0 给了编辑器一个真正的键盘。在任何屏幕按 Ctrl+K（Mac 上是 Cmd+K），输入几个字母，面板就会带你到 Workflows、Executions、Insights、Variables、Credentials、Projects 或任何设置页面。按 / 跳到当前屏幕的搜索框。按 ?，屏幕能理解的每个按键都会用你的语言列出来。

## 用按键操作工作流

点一个步骤，用 Ctrl+C、Ctrl+X 和 Ctrl+V 复制、剪切或粘贴。复制进入你真正的剪贴板，所以可以粘贴到另一个工作流里。Ctrl+D 在原步骤旁边复制它。Ctrl+Z 撤销，Ctrl+Shift+Z 和 Ctrl+Y 重做，一阵连续输入算后退一步，而不是一个字母。方向键轻推选中的步骤，加上 Shift 移动更大。Delete 删除它，Ctrl+S 保存，Escape 放开选择。

## Escape 关闭最上面的东西

Settings 菜单和面板用 Escape 关闭，并把焦点还给你打开它们的那个按钮。在输入框里输入时，这些都不会触发，也不会占用任何浏览器快捷键。

## 升级与回退

没有迁移。对 1.8.0 执行 `helm upgrade`，或让 `:stable` 滚动更新 Quadlet 单元。退回 1.7.3 是安全的，因为数据库没有变化。镜像里的许可文本现在带有受保护材料一节，措辞与 HotLoop 其余部分相同。
