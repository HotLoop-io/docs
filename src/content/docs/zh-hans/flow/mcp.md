---
title: "双向 MCP"
description: "智能体可以把流程当作工具来调用，流程也可以调用任何 MCP 服务器上的工具，只需三个节点和一个配置节点。"
---

遵循 Model Context Protocol 的智能体可以把流程当作工具来调用。流程也可以调用任何 MCP 服务器上的工具，包括 HotLoop 自己的。三个节点和一个配置节点就能做到。`mcp tool` 和 `mcp result` 对外提供流程，`hotloop-flow-mcp-server` 连接上的 `mcp client` 向外调用。如果您只是把传感器接到看板上，可以跳过这一切。不使用这些节点的流程永远不会发出 MCP 调用，Flow 自己提供的工具只有读取和修改其流程的那些（[见下](#flow-自己的工具)）。

协议来自 Go SDK（`github.com/modelcontextprotocol/go-sdk` v1.8.0，宽松许可，项目完成许可证变更期间部分文件仍为 MIT）。由 MCP 项目维护。它使用规范的当前修订版 2026-07-28，这一版没有握手，每个请求都携带版本。直到 2025-11-25 的握手修订版在同一端点上也能工作。客户端以它开启的方式获得响应，所以无需任何配置。

## 作为工具的流程

`mcp tool` 节点用名称、给读取它的模型看的描述和输入模式来声明一个工具。流程部署期间，Flow 在 `/mcp` 提供它（如果您移动过管理根路径，则在其下）。一次调用会变成从该节点发出的消息。`msg.payload` 是调用的参数，`msg.topic` 是工具名称。`msg.mcp` 包含 `tool`、`caller` 和 `callId`。下游的 `mcp result` 节点把答案送回去，就像 `http response` 回答 `http in` 一样。它们之间的一切都是与其他流程一样的流程。

```json
[
  {"id": "t1", "type": "tab", "label": "Line"},
  {"id": "tool", "type": "mcp tool", "z": "t1", "toolName": "line_status",
   "description": "Status of a production line: its state and speed.",
   "schema": "{\"type\":\"object\",\"properties\":{\"line\":{\"type\":\"string\",\"enum\":[\"L1\",\"L2\",\"L3\"]}},\"required\":[\"line\"],\"additionalProperties\":false}",
   "x": 100, "y": 100, "wires": [["status"]]},
  {"id": "status", "type": "function", "z": "t1", "name": "status", "outputs": 1,
   "func": "msg.payload = {line: msg.payload.line, state: 'running', askedBy: msg.mcp.caller};\nreturn msg;",
   "x": 300, "y": 100, "wires": [["answer"]]},
  {"id": "answer", "type": "mcp result", "z": "t1", "x": 500, "y": 100, "wires": []}
]
```

**模式在流程运行之前检查。** 它是 JSON Schema，读取方式与 `json` 节点相同。除非模式指明别的版本，草案版本为 2020-12，指向其他 URL 的 `$ref` 是错误。无效的模式、不是对象的根、MCP 不允许的工具名称，或两个节点提供同一个名称，都会使该节点的部署失败。部署会给出原因。参数不符的调用会收到指出错误字段的工具错误，例如 `arguments.line: value must be one of "L1", "L2", "L3"`。模型可以改正后重试，流程从不会看到那次错误的调用。对象负载以对象及其 JSON 文本的形式返回，文本则以文本返回。由 Catch 节点供给、或勾选了 "The work failed" 的 `mcp result`，会以带有错误原话的工具错误作答。没有任何节点回答的调用，会在回复超时之后被告知此事，默认 30 秒。该错误会送到 Catch 节点。重新部署会等待进行中的调用。

**智能体与其他调用方一样，都是调用方。** `/mcp` 接受与管理 API 相同的令牌，会话令牌或 API 令牌。每次调用都有调用方。没有令牌是 401，Flow 不认识的令牌是 401，没有 `mcp.call` 权限的令牌是 403，这些都发生在协议看到请求之前。以 `HOTLOOP_FLOW_INSECURE` 运行的实例对每个 `/mcp` 请求都返回 403，因为工具调用需要一个调用方来写入审计记录。给智能体用的令牌与其他令牌一样：

```yaml
auth:
  tokens:
    - name: agent
      hash: sha256:...          # from: hotloop-flow token -name agent
      permissions: ["mcp.call"]
      rateLimit: {calls: 60, per: 1m}   # optional; no rateLimit, no limit
```

调用以该身份的权限运行，所以每个调用方都需要 `mcp.call`（或 `mcp.*`，或 `*`）。在工具的 "Extra permission" 框里填另一项权限，比如 `mcp.line3`。这样调用方也需要那一项，没有它就看不到列表中的这个工具。两个智能体可以共用一个 Flow 却看到不同的工具。

**令牌可以限定为固定次数的调用。** `auth.tokens` 中 API 令牌上的 `rateLimit` 是一个窗口 `per` 内的 `calls`，省略时窗口为一分钟。窗口从令牌的第一次调用开始。超过次数的调用会被拒绝，直到窗口结束，然后重新计数。被拒绝的调用永远不会到达流程。它会收到一个工具错误，说明要等多少秒，于是陷入循环的智能体会用它能读懂的话被告知放慢。规范没有为此命名错误，所以 Flow 使用规范已经为无法完成的调用定义的工具错误。没有 `rateLimit` 的令牌永远不会被限流，会话令牌也不受限，因为它属于某个人。每个令牌各自计数，计数保存在内存中，所以重启会重新开始。拒绝会记为一条原因为 `rate limit exceeded` 的 `mcp.refused` 行，因此一次洪峰也会出现在审计记录中。

**每次调用都在审计记录中，记在调用方名下。** `mcp.call` 在流程运行之前写入，含工具、节点和调用 ID。随后是 `mcp.result`，含结果和毫秒数。`mcp.refused` 记录错误的令牌、缺少权限的令牌、它无法调用的工具，或不符的参数。参数本身从不写入。完全没有令牌的请求也不写入，因为对端没有可记名的人。`GET /audit?event=mcp.` 可读取全部，`?user=token:agent` 可缩小到某一个智能体。

用 MCP 项目自己的检查器试一试，它不需要 Flow 提供任何东西：

```bash
npx @modelcontextprotocol/inspector@2.12.0 --cli http://localhost:1880/mcp \
  --transport http --header "Authorization: Bearer $TOKEN" \
  --method tools/call --tool-name line_status --tool-arg line=L3
```

流程测试把一次调用本会产生的消息放到 `mcp tool` 节点所在的位置。`mcp result` 把它本会作出的回答以 `{isError, text, structuredContent}` 交给测试，所以无需服务器就能测试流程。

## Flow 自己的工具

智能体也需要查看和修改流程，所以 Flow 在同一个 `/mcp` 上提供 45 个自己的工具，与流程的工具并列。它们既读也写。其中七个与流程有关，见下表，其余是管理 API 的其他路由。它们涵盖设置、调色板、审计记录、部署详情与差异、导出、流程测试、消息跟踪、运行时的各项数字和第二重验证的重置。它们还涵盖图表和仪器：列出并读取图表，运行和停止它，操作它的调试器，设置它面板上的控件，以及切换仪器的写入。MCP 页面列有每个工具、它的路由和权限，以及少数不是工具的路由及其原因。

| 工具 | 作用 | 权限 |
|---|---|---|
| `list_flows` | 每个标签页和子流程：ID、标签、是否禁用、节点数和修订号 | `flows.read` |
| `get_flows` | 编辑器读取到的整个已部署集合，附修订号 | `flows.read` |
| `get_flow` | 按 ID 取得一个标签页或子流程及其节点 | `flows.read` |
| `deploy_flows` | **deploy**：用您读取的修订号和一条备注替换整个集合 | `flows.write` |
| `list_deployments` | 部署历史，最新的在前 | `flows.read` |
| `rollback_deployment` | **回滚**到较早的部署，记为一次新的部署 | `flows.write` |
| `inject_node` | 用您自己的消息**触发**一个 inject 节点 | `inject.write` |

它们都不是第二套实现。每一个都以端点认证过的调用方身份，运行管理 API 自己针对同一任务的处理程序。因此部署会遇到从编辑器部署会遇到的一切。文档必须能解析，修订号必须是当前的（空的会覆盖）。对其上传输内容意见不一的连线会被拒绝，不允许的插件会被拒绝，失败的流程测试会拒绝部署，每一种都用该路由自己的话说明。部署历史记录调用方和备注。审计记录中有记在调用方名下的 `deploy` 或 `inject` 行，与每次工具调用留下的 `mcp.call` 和 `mcp.result` 行并列。调用方需要 `mcp.call` 和工具自己的权限，调用不了的工具不会出现在它的列表里。这些工具在部署后依然保留，部署只会移除流程自己的工具。流程不能提供它们的任何一个名称。

`deploy_flows` 替换整个集合，所以智能体先读取 `get_flows`。它带着收到的 `rev` 把改过的集合送回去。

## 调用其他服务器上的工具

`mcp client` 节点在消息到达时，通过 `hotloop-flow-mcp-server` 连接调用工具。连接里保存服务器的 MCP 地址、服务器要求时的 bearer 令牌，以及超时。工具及其参数是有类型的输入，所以两者都可以来自消息。`msg.payload` 在工具有结构化回答时就是该回答，在它说的全是文本时是文本，在是其他内容时是原样内容。`msg.mcp` 包含服务器、工具和完整的回答。另一个操作 "List the tools" 会把服务器的每个工具连同描述和输入模式放进 `msg.payload`。

报告错误的工具会抛出一个带有服务器原话的错误，所以 Catch 节点看到的就是模型会看到的。**一次调用永远不会发送两次。** 工具可能移动设备，而断开的连接不会说明服务器是否执行过。错误会说明连接失败，下一条消息会重新连接。令牌只发往您给出的地址，不去别处，所以不会跟随重定向，错误也绝不会重复令牌。连接只信任系统的证书根，不信任其他任何东西。

对 HotLoop 来说，它是其 `/mcp` 的地址，以及来自其发布 Secret 的 `mcp-token`。HotLoop 的 MCP 文档中的每个工具都在那里：

```json
{"id": "plant", "type": "mcp client", "z": "t1", "server": "hotloop",
 "tool": "get_plant_status", "toolType": "str", "arguments": "{}", "argumentsType": "json",
 "x": 300, "y": 100, "wires": [["use"]]}
```

HotLoop 把这次调用视为 MCP 客户端的调用，按它自己的规则处理。MCP 与其他所有人一样，通过同一个闸门读取和写入。对范围内已布防变量的 `write_tag`，在 HotLoop 自己的写入打开后就能通过。HotLoop 拒绝的写入，比如没人标记为可写的变量，会以节点错误的形式带着 HotLoop 的原话返回。要在不使用 MCP 的情况下从流程通过 HotLoop 的闸门写入，请使用上面的 HotLoop 节点。

## 测试对象

**服务器**用 Go SDK 自己的客户端在真实 HTTP 上测试，涵盖两个时代。测试涵盖列表、调用、被拒绝的参数、被拒绝的权限、被拒绝的令牌、审计行，以及节点停止后消失的工具。测试还在前面运行完整的管理服务器，使用真实的 API 令牌和会话令牌，审计日志写在磁盘上。MCP 项目的 Inspector CLI 2.12.0 列出了一个运行中的 Flow 的工具并调用了它们。Flow 在没有令牌和使用编造令牌时都拒绝了它。`mcp client` 节点对真实的 HotLoop 4.18.10（已发布的 IoT 镜像）运行过。它列出了全部 27 个工具，调用了 `get_plant_status`、`list_devices` 和 `get_states`，并使用了这些回答。HotLoop 在令牌错误和没有令牌时拒绝了它，对不存在的工具和 MCP 不允许进行的写入给出了自己的错误。由 Inspector 调用的一个 Flow 工具运行了一个调用 HotLoop 的 MCP 的流程，并以其所说的内容作答。

Bearer 令牌是双向的入口。HotLoop 4.18.10 使用握手修订版，所以节点以这种方式与它相遇。握手型服务器忘记会话时，比如重启之后，之后的第一次调用会失败一次，下一次会重新连接。限速按 API 令牌计，从您设置时开始。没有 `rateLimit` 的令牌受队列（队列本身已有上限）和请求大小 4 MiB 的限制。
