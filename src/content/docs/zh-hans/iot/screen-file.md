---
title: "画面文件的导出与导入"
description: "把 Glass 画面导出为文件，再导入另一个安装，所涉及的每个变量、设备和脚本都会列出，名称不同的可以做映射。"
---

界面属于客户，并以文件的形式流转。从一个安装导出一个 Glass 界面，再导入到另一个安装。它的任何内容都不存在于 HotLoop 的代码里：不是布局，不是变量名，也不是文字。同一个文件可用于 HotLoop IoT、Edge 和 Gateway，因为它们运行同一套 Glass 界面（[HotLoop Glass](/zh-hans/iot/dashboards/)）。

Relay 没有界面，也没有画面。Flow 的 Glass 界面是它的流程的一部分，流程有自己的导入和导出。对于 HotLoop for CODESYS，界面是 Edge 的。

## 从 Glass 界面导出，在工具栏里导入

在 Glass 界面上，**Export**（在 Edit 旁边）保存为 `<id>.hotloop-screen.json`。**Import** 位于 New Glass screen 旁边的工具栏里，用来读取一个文件。它会告诉您这个文件需要什么，以及这里缺少什么。您把缺少的每个变量、设备、实体、脚本或配方，映射到一个存在的。然后它再检查一遍并保存。

导入需要 `dashboards.write`，所以属于 admin。导出需要 `dashboards.read`，而且这个 Glass 界面必须是提供给您的。

通过 API，使用 [`GET /api/dashboards/{id}/export`](/zh-hans/iot/api/#get-apidashboardsidexport) 和 [`POST /api/dashboards/import`](/zh-hans/iot/api/#post-apidashboardsimport)。界面调用的就是这两个。导入绝不会保存构建同一个 Glass 界面时会被拒绝的东西。

HotLoop 随附的界面也以界面文件的形式提供，见 SCREEN-TEMPLATES.md。

## 文件是普通的 JSON，最大 4 MiB，带有界面需要的一切

文件是 UTF-8 的 JSON，最大 4 MiB。

```json
{
  "format": "hotloop-screen",
  "formatVersion": 1,
  "exported": { "product": "edge", "version": "4.22.1", "at": "2026-11-19T16:00:00Z" },
  "screen": {
    "id": "line-2",
    "name": "Line 2",
    "kind": "cards",
    "roles": ["operator", "admin"],
    "homeFor": ["operator"],
    "screens": ["line-2-panel"],
    "position": 1,
    "cards": [
      { "id": "temp", "type": "gauge", "title": "Zone 1", "w": 3, "h": 3, "config": { "tag": "press-01/Zone1_Temp" } }
    ]
  },
  "requires": {
    "tags": [ { "key": "press-01/Zone1_Temp", "dataType": "float", "unit": "C", "writable": false } ],
    "entities": [], "scripts": [], "recipes": [], "devices": [], "equipment": []
  }
}
```

**`format` 和 `formatVersion`。**`format` 始终是 `hotloop-screen`，`formatVersion` 是从 1 开始的整数。HotLoop 读取自己的版本和更旧的版本。它拒绝更新的版本，并说明文件是哪个版本、它能读哪个版本。给文件增加字段就是一个新版本，因为读取器会拒绝不认识的字段，而悄悄丢掉字段比拒绝更糟。这是版本 1。

**`exported`。**它说明是哪个产品的哪个版本在何时写出了这个文件。它是给读文件的人看的，不据此决定任何事。HotLoop 能否显示这个界面，由卡片类型决定，不认识的卡片类型会被点名拒绝。

**`screen`。**它是 Glass 界面 API 所保存的 Glass 界面，不含这个安装自己的簿记信息。这些簿记信息是 `version`、`updatedBy`、`createdAt` 和 `updatedAt`。`description` 为空时会被省略。

卡片按阅读顺序排列。每张卡片有它的尺寸（12 列中的 `w`，行数 `h`）和它的 `config`，每种类型都与 [HotLoop Glass](/zh-hans/iot/dashboards/#卡片) 所描述的完全一致。

布局是卡片的流，绝不是像素坐标。符号卡片在它自己的 config 里，按像素把符号放在它自己的页面上。它的管道就在旁边的 config 里。一根管道记录了什么介质连接哪个符号的哪个连接点，以及随它流动的变量。路径绝不在文件里。页面在界面打开的任何地方都会重新算出它，所以 P&ID 回来时就是出去时画的样子。

**素材就在里面。**地图卡片上的平面图和符号卡片的背景，是 base64 的 PNG 数据 URL。它们位于卡片的 `config` 里。一个文件就是整个界面，所以发送它就是连图片一起发送。限制是 Glass 界面的：一张图片 700 KB，一个界面 2 MiB。

**界面之间的链接。**`machine` 卡片的 `screen`，以及形如 `[text](screen:dryer-5)` 的 Markdown 链接，按 id 指向另一个 Glass 界面。它们不在 `requires` 里，导入也不检查它们。同一个工厂的界面可以按任意顺序导入。界面缺失，或没有提供给这个人时，磁贴和链接显示为纯文本。界面文件保持 id 的原样。请用相同的 id 导入磁贴所打开的界面。

**`requires`。**它列出这个界面需要着陆的那个安装提供什么，是根据卡片算出来的：

* 界面读取的每个变量。每个变量都带着它在导出处的类型和单位，也说明有没有按钮或设定值向它写入。
* 卡片点名的实体、脚本、配方、设备和设备树的 id。

它是给人看的，也给想在导入前看一看的工具用。导入会根据卡片重新算一遍，绝不信任这一块。文件里某个变量的类型与它所落到的变量不同时，会有一个警告。

**墙面看板不导出。**它是一个安装里固定的仪表，不是一个布局。导出它会得到 `400`，`kind` 为 `wall` 的文件会被拒绝。

**分配。**`roles`、`homeFor`、`screens` 和 `position` 都在文件里，所以界面回来时就是出去时的样子。它们也是最依赖某一个安装的部分。面板的名称属于安装里的一个 Glass 界面，一个角色只有一个主页。导入会应用它们。当这个安装已经把该界面名称或该角色的主页给了另一个 Glass 界面时，它会说明这一点（`assignment`）。**Skip the assignments** 会去掉 `screens` 和 `homeFor`，保留 `roles`。

## 导入在保存任何东西之前，要通过五项检查

所有检查都通过之前，什么都不会保存：

1. **文件。**它是 JSON，带有正确的 `format` 和这个构建能读的版本。它没有这个构建不认识的字段，它的种类是 `cards`。
2. **您对它所做的更改。**您可以给它新的 id 或名称，跳过分配，并设置**映射**。映射有以下几部分：

* `tags` 把整个键映射到整个键。旧键是文件里所写的变量，或者设备迁移之后读到的变量。
* `devices` 把 id 映射到 id。它也会移动 `tags` 映射没有点名的每个变量的设备部分。所以把界面从一台 PLC 移到另一台，只需要一条。
* `entities`、`scripts`、`recipes` 和 `equipment` 逐个映射 id。id 是只有在创建它们的地方才有意义的数字。

趋势图的图例文字随它的变量一起移动。没有任何卡片用到的映射条目是一个警告。什么也没做的映射，正是界面最终指向旧东西的原因。

3. **Glass 界面自己的规则。**这涵盖 id、名称、每张卡片的 config、尺寸和字节限制，按它被存储的形式检查。
4. **卡片点名的一切，全部。**每个缺失的变量、实体、脚本、配方、设备和设备树 id 都会被列出，而不只是第一个。一次就说明要映射什么。对不可写变量的按钮或设定值是 `writable`。按钮值或设定值限值超出变量范围，是 `screen`。不存在的角色也是 `screen`。
5. **id 和分配。**已被占用的 id 是 `exists`，除非您要求**替换**它。替换会在这个 Glass 界面当前的版本上覆盖保存。所以您查看期间别人做的保存，会得到 `409`，而不是被覆盖。

演练会完成以上全部，但不保存任何东西。导入会作为 Glass 界面上的一个 `config` 事件记录。该事件说明是谁导入的、来自哪个产品和版本，以及有多少张卡片。

## 四步把界面从一个安装移到另一个安装

1. 在第一个安装上导出。
2. 在第二个安装上，确认界面所读取的设备和变量存在。它们带着属于工厂的地址，所以界面文件不带它们。
3. 导入。如果变量名不同，就在对话框里映射它们；如果只有设备不同，就映射设备。
4. 界面在第二个安装上打开，就是它在第一个安装上的样子。

## Perspective 项目以面板的形式过来

整个 Ignition Perspective 项目以面板的形式一次过来很多界面。它使用[自己的导入](/zh-hans/iot/perspective-import/)，而不是界面文件。面板像其他任何卡片一样，可以导出和导入为界面文件。

## CODESYS 可视化以同样的方式过来

同一个导入能读取 CODESYS 可视化，也就是 IDE 的原生导出，并据此做出界面。它会说明遗漏了什么：[CODESYS 界面导入](/zh-hans/iot/codesys-screen-import/)。

## 版本 1 不含设备、变量、墙面看板和签名

版本 1 不含界面所读取的设备和变量。它们的地址属于工厂，不属于界面。它也不含墙面看板、一个文件里的多个界面，以及文件上的签名。文件是普通的 JSON，所以导入别人发给您的文件之前，请先读一读。
