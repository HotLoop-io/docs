---
title: "将 CODESYS WebVisu 转换为 HTML5"
description: "在 HotLoop 中把 CODESYS WebVisu 转换为 HTML5：从 IDE 导出可视化，并作为 Glass 画面导入，使用同一台 PLC 的变量。"
sidebar:
  label: "从 WebVisu 到 HotLoop"
---

您的操作员已经有一个 CODESYS 画面。这就是把 CODESYS WebVisu 转换为 HTML5 的方法：让这个画面在 HotLoop 中运行，在任何浏览器里，脱离运行时，使用同一台 PLC 的变量。

## 开始之前

HotLoop 必须能读取 PLC。[HotLoop for CODESYS](/zh-hans/codesys/overview/) 通过运行时自带的 OPC UA 服务器完成这一点，无需在 CODESYS 中安装任何东西。PLC 用 IDE 中的 Symbol Configuration 发布变量，画面按程序员起的名字读取它们。

## 1. 从 IDE 导出

在项目树中选中该可视化，使用**项目、导出**，会写出一个 `.export` 文件。不要使用**导出 PLCopenXML**，其中没有可视化，如果您选了它，HotLoop 会这样告诉您。TwinCAT 的 `.TcVIS` 文件走同一个转换器。

## 2. 读取文件

在 Glass 界面选择**导入**，选择 `.export` 文件，再点**读取文件**。在保存任何内容之前，它会告诉您：

- 找到的可视化（如果文件里有多个，会问您选哪一个），
- 画面读取而本安装中没有的每个变量，
- **值得一看**：它无法放到画面上的每个元素及原因。

## 3. 映射变量

变量以 `plc/<GVL>.<variable>` 的形式到来。把设备 `plc` 映射到 PLC 所在的 HotLoop 设备，所有变量一次就迁移过去，也可以逐个映射。

## 4. 导入

只要还有阻碍，就不会保存任何内容。作用在未标记为可写的变量上的按钮或设定值会被拒绝，与构建时一样，所以画面上绝不会出现写入关口会拒绝的控件。

## 您会得到什么

读数、标签、指示灯、开关、按钮、仪表，以及它们背后的管道和容器都会带过来，每个元素都在它的像素位置上，画面绘制成一张可缩放的图，因此在墙面面板和手机上都保持形状。Invisible 和 Toggle color 变量会变成符号上的规则。[CODESYS 画面导入](/zh-hans/iot/codesys-screen-import/)里有完整的表格和不会带过来的内容清单，每一项在导入时各用一行说明，绝不会悄悄丢掉。

## 然后

打开画面，把读数与工厂对照，把设定值卡片和按钮卡片放到操作员期待的位置。从这里起，导入的画面和手工搭建的画面完全一样：它可以导出为[画面文件](/zh-hans/iot/screen-file/)，每次保存都有版本，并以同样的方式迁到另一个安装。
