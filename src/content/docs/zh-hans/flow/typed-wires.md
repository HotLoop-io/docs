---
title: "带类型的连线"
description: "在 json 节点上放一个 JSON Schema，检查连线上的消息：形状不对的消息会到达 Catch 节点，并指出每一个错误的字段。"
---

消息的形状不对，是我们最不想在运行中的产线上看到的故障。温度以字符串 `"hot"` 的形式到达，缺少 `id`，该是列表的地方来了一个数字：每一种都让流程照常运行，而下游某处却在悄悄做错事。Flow 用 JSON Schema 分三步解决这个问题。

## `json` 节点上的 Schema

在 `json` 节点的设置里给它一个模式（schema），它处理的每个值都会按这个模式检查。匹配的值继续往下走，不匹配的值进入 Catch 节点并停在那里。错误会列出每个有问题的字段：

```
does not match the schema: payload.temp: got string, want number; payload.id: missing property "id"
```

`msg.schemaError` 以 `{path, keyword, message}` 对象列表的形式携带同样的信息，供按它路由的 Catch 节点使用。路径的写法与 Change 节点相同：`payload.sensors[2].temp`。

如果节点的设置里没有模式，而消息带有 `msg.schema`，节点就按它来校验，做法与 Node-RED 的 `json` 节点一样。通过的消息会移除 `msg.schema`，失败的消息保留它，两者同时存在时以设置里的模式为准。

- 除非用 `$schema` 指明其他草案，否则 Schema 是 JSON Schema draft 2020-12。草案 4、6、7 和 2019-09 也都接受。
- 设置里的 Schema 无效时，部署会失败，并给出验证器的原因。无效的 `msg.schema` 是该消息上的一个错误。
- 模式是自包含的。指向其他 URL 或文件的 `$ref` 会被拒绝，也绝不会被获取，所以一台没有外网出口的边缘设备与其他设备表现一致。
- `format` 只对验证器认识的格式进行检查，其余忽略，和大多数验证器一样。
- 任何地方都没有 Schema 的流程，行为与以前完全一样。

Flow 里其他任何需要按 Schema 检查值的地方，用的都是同一个包。

## 端口上的 Schema

任何节点都可以声明它接受什么，以及每个输出端口承诺什么。这是节点上的两个可选键，保存在流程文件里。其他读取该文件的工具都会忽略它们，所以带有它们的流程仍然可以逐字节无损往返：

```json
{"id":"sensor","type":"function","outputs":2,"wires":[["limit"],[]],
 "ew_outSchemas":[{"type":"object","properties":{"payload":{"type":"object",
   "required":["temp"],"properties":{"temp":{"type":"number"}}}}}, null]},
{"id":"limit","type":"switch","wires":[[],[]],
 "ew_inSchema":{"type":"object","required":["topic"]}}
```

`ew_inSchema` 是节点接受的内容。`ew_outSchemas` 是一个列表，每个输出端口对应一个模式或 `null`。模式描述整条消息，所以 payload 是 `properties.payload`。以下划线开头的键，即 `_msgid` 和运行时的其他内部记录，不在模式所看到的范围内，封闭模式也无需列出它们。它们与 `json` 节点一样是 JSON Schema，并由同一个软件包检查。

**编辑器能看出来的不匹配，会在部署时被拒绝。**当一条连线的两端都声明了模式，且没有任何消息能同时满足两者时，部署会在写入任何一个字节之前被拒绝，和测试闸门一样。返回的是 422，什么都不会重启或保存，审计记录会写下 `deploy.refused`，原因为 `typed wires`。

```
the deploy was refused because of 1 typed wire problem, and the flows already running are untouched; junction "sensor" (sensor) output 1 -> "limit" (limit): payload.temp: the sender sends string and the receiver takes number
```

它只拒绝它能证明的情况。被拒绝的情形有：同一字段上类型不同，值超出另一端的 `enum` 或范围，接收方要求而发送方的封闭模式排除了的字段，以及发送方总会发送而接收方的封闭模式不接受的字段。发送方只是没有提到接收方要求的字段，则不会被拒绝，因为消息完全可能带着它。使用 `$ref`、`allOf`、`anyOf`、`oneOf`、`not` 或 `if` 的模式，在那一部分不会被质疑。误拒会无故挡住一次部署，而它无法证明的部分仍会在运行时被拦下。无法编译的模式，或比节点输出数量还长的 `ew_outSchemas`，同样会被拒绝。回滚不检查，原因与测试不拦回滚相同。

**Inject 节点的字面值算作一种类型。**Inject 本身没有模式，但它确定设置的值作用不亚于一个模式。当 Inject 直接连到带有 `ew_inSchema` 的节点时，字面的 payload 以及它设置的其他字面属性，会在部署时按该模式检查。接收方永远无法接受的字面值会以同样方式被拒绝，返回同样的 422，审计记录里也是同样的 `deploy.refused`：

```
inject "reading" (i1) output 1 -> "limit" (l1): payload: the inject sets "hot", which the receiver does not take: got string, want number
```

只检查字面值：字符串、数字、布尔值或 JSON。时间戳、环境变量、流程或全局上下文、另一个消息属性、JSONata、缓冲区或正则表达式要等节点触发时才知道，所以检查会跳过它，绝不猜测。Inject 没有设置的必填属性也不算冲突，因为非静态的值可以设置它。只评判从 Inject 到该节点的那条连线。先经过另一个节点的字面值，留给运行时检查。编辑器会在那条连线上画出同样的冲突。

**编辑器看不出来的不匹配，会交给 Catch 节点并计入一项指标。**到达节点后违反其 `ew_inSchema` 的消息，永远不会进入该节点。离开端口时违反其模式的消息，会在发送方被拦下，绝不送达。无论哪种情况，都由持有该模式的节点作为错误抛出。Catch 节点会在 `msg.error.message` 中得到每个错误字段的路径，并在 `msg.error.violations` 中得到一个列表，每项为 `{path, keyword, message}`：

```
the message does not match the schema of output 1: payload.temp: got string, want number
```

`hotloop_flow_node_schema_mismatches_total` 按节点统计这些情况，也统计 `json` 节点的不匹配。没有 Schema 的节点只多一次 nil 检查，完全没有 Schema 的流程行为与以前完全一样。

## 编辑器里连线上的类型

任意一端带有类型的连线，都会携带这个类型。编辑器把类型写在连线上，位于曲线中间。它用几个字符显示发送方的类型（`payload {temp: number}`），鼠标悬停在连线上时显示完整信息。

- **两端都声明了类型且一致：** 绿色轮廓，显示发送方的类型。
- **只有一端声明了类型：** 虚线且颜色变淡，让你看出哪条连线还没有类型。
- **两端都声明了类型且永远无法一致：**连线和它的标签变红，并指出是哪个字段，`≠ payload.temp`。工具提示里有运行时给出的原因。部署会拒绝它，现在您在点击 Deploy 之前就能看到。

这个红色不是编辑器的猜测。它通过 `POST /flows/types` 向运行时询问，运行的正是部署用来拒绝的同一项检查。所以画布和部署不会出现分歧。只有画布上有东西带模式时，编辑器才会询问，时间在最后一次编辑之后不久。没有任何模式的流程不会发起调用，也不会画出新的内容。

在节点的对话框里，**Types** 下设置类型：一个输入 Schema，以及每个输出端口各一个。留空表示没有类型，从没设置过类型的节点不会多出这些键。写入不是 JSON 或者不是对象的内容，会在对话框中被拒绝。
