---
title: "无需 npm 的插件"
description: "插件是带内存上限、超时和描述文件的已签名 WebAssembly 模块，除非你授权，否则它得不到任何宿主访问权限。"
---

Node-RED 社区节点是一个 npm 包。它需要设备上有 Node.js，安装后运行在运行时自己的进程里，能触及该进程能触及的一切。Flow 运行的是另一种插件。插件是沙箱里的 WebAssembly 模块，有内存上限和超时。它附带一个描述文件，编辑器据此绘制它的对话框，并且经过签名。只有在它提出请求且您批准时，才会获得宿主访问权限。

对您来说这意味着三件事。插件运行之前，您在一个 JSON 文件里就能读完它的全部约定。设备会拒绝任何不是由您所选密钥签名的东西。有缺陷的插件最坏的结果，也只是让它自己的消息失败。

## 什么是插件

`<data.dir>/plugins/`（或 `plugins.dir`）下的一个目录，以插件命名，里面有三个文件：

```
plugins/
  moving-average/
    plugin.wasm     the module
    plugin.json     the descriptor: name, dialog, capabilities, limits
    plugin.sig      an ed25519 signature over both
```

每个插件在调色板的 Function 分区里成为一个节点类型，`wasm-<name>`。插件在 Flow 启动时读取，所以添加或修改插件需要重启。处理消息时不会读取任何东西。

### 模块

ABI 就是 [README](/zh-hans/flow/sandboxes/) 里的那一个。`hotloop_flow_process` 和 `hotloop_flow_alloc` 必须提供，`hotloop_flow_free` 可选，所有内容都以 JSON 传递。guest 收到 `{"msg": {...}, "config": {...}}`，返回 `{"send": [[msgs for output 0], [msgs for output 1]], "status": {...}, "error": "...", "logs": [...]}`。guest 不会收到不是纯 JSON 的消息属性，比如 HTTP In 节点附加的响应句柄或二进制缓冲区。节点会保留它，并把它放回 guest 发出的每条消息上，除非 guest 自己设置了该属性。所以插件可以放在 HTTP In 与 HTTP Response 之间。`config` 是节点对话框里的内容。`error` 会让消息失败并交给 Catch 节点，在此之前已发送的内容仍然会发出。

模块可以导入 WASI，并且在声明了上下文能力的情况下，导入下面两个上下文函数。它导入的其他任何东西，都会在加载插件时被拒绝，并且拒绝信息会指出那个导入项。

### 描述文件

`plugin.json` 按严格模式读取。Flow 不认识的字段会被拒绝，所以拼错的 `"capabilites"` 会被发现，永远不会变成一个悄悄什么都没申请的插件。

| 字段 | <span class="sr-only">详情</span> |
|---|---|
| `format` | `1`。必填。 |
| `name` | 小写字母、数字和连字符，最多 40 个，以字母开头。必须与目录名一致，因为 `plugins.grants` 和流程文件使用的就是它。 |
| `version` | 必填。显示在节点的帮助里和 `GET /plugins` 中。 |
| `label`, `description`, `help` | 调色板标签、一行说明，以及信息侧栏用的 Markdown。 |
| `inputs`, `outputs` | 输入必须是 1。输出 0 到 16，默认 1。 |
| `props` | 对话框。与内置节点使用的属性声明相同，种类有 `string`、`text`、`number`、`bool`、`select`、`json` 和 `list`。凭据、配置节点引用和代码编辑器类的种类会被拒绝：插件不该碰它们。 |
| `capabilities` | 它请求的宿主访问。 |
| `limits` | 它默认想要的 `memoryMiB` 和 `timeoutMs`。 |

编辑器根据 `props` 绘制对话框，浏览器里没有插件的任何代码。每个插件节点还会有名称、内存限制和超时三个字段。这三个名称是保留的。

## 限制，以及陷阱是什么样子

每个插件节点都有自己的内存上限和超时。插件的描述文件设定默认值，没有说明时是 16 MiB 和一秒。节点可以在自己的对话框里更改。`plugins.maxMemoryMiB`（64）和 `plugins.maxTimeout`（5s）是设备允许的最大值。节点要求超过设备允许的部分会使部署失败，并指出该调高哪个设置。

guest 增长超出上限会触发陷阱。超时时仍在运行的 guest 会被停止。无论哪种情况，消息都会交给最近的 Catch 节点。实例会被丢弃，下一条消息从干净状态开始，其他节点不受影响。Catch 节点在 `msg.error.message` 中看到的内容：

```
plugin hog: wasm guest exceeded its memory limit (calling hotloop_flow_process): wasm error: out of bounds memory access
plugin spin: wasm guest timed out while calling hotloop_flow_process
```

上限是预先占住的。上限为 64 MiB 的节点，只要实例存在，就会计入 64 MiB 的 Go 堆，不论 guest 是否用到。通过复制来扩大缓冲区，会让宿主短暂持有数倍于上限的内存。证明这一点的测试会测量一次调用总共分配了多少（上限 256 MiB 时为 256 MiB），还会检查陷阱之后堆是否回到起始水平。所以请把上限设为插件实际需要的值，而不是您能输入的最大数字。

## Capability

没有能力，就没有访问权限。每一项能力都会在描述文件提出请求，并且 `plugins.grants` 按名称授予该插件时才接入。

| Capability | 提供的内容 | 没有它时 |
|---|---|---|
| `clock` | 真实的挂钟时间和单调时钟。 | 客体看到的是一个从 2022-01-01 开始、与工厂时间毫无关系的替代时钟。 |
| `random` | 操作系统的随机字节。 | 每次都是同一个固定序列。 |
| `context.flow` | 读写该节点自己所在流程的流程上下文。 | 对它来说上下文函数不存在。 |
| `context.global` | 读写全局上下文。 | 同上。 |

```yaml
plugins:
  trustedKeys: ["ed25519:..."]
  grants:
    stamp: [clock]
    remember: [context.flow]
```

请求未被授予的能力，不会在处理消息时失败，而是让部署失败。在写入任何内容之前，流程会以 422 被拒绝，运行中的流程毫无察觉，提示会指出节点和需要添加的那一行：

```
the deploy was refused because of its plugins: node stamp (n1) is a wasm-stamp: the plugin asks for host access the operator has not granted: clock. Add it to plugins.grants.stamp, or remove the capability from the plugin
```

回滚也是一次部署，所以回滚到使用某个插件的流程，而该插件的授权此后已被收回，也会以同样方式被拒绝。已安装但未授权的插件仍会出现在面板中，它的能力列在帮助里。

### 上下文函数

声明了上下文能力的 guest 可以从模块 `hotloop_flow` 导入这些函数。值以 JSON 传递。

```
context_get(scope i32, keyPtr i32, keyLen i32, outPtr i32, outCap i32) -> i32
context_set(scope i32, keyPtr i32, keyLen i32, valPtr i32, valLen i32) -> i32
```

scope 为 `0` 表示流程，`1` 表示全局。`context_get` 返回 JSON 的长度，并在能放进 `outCap` 时写入。guest 收到的内容超过它提供的空间时，用更大的缓冲区重试。不存在的键返回 `-1`，`-2` 表示被拒绝。被拒绝包括未授予的 scope、错误的键或 JSON，以及存储拒绝了请求。guest 无法靠尝试来读取没有授予它的 scope。

## 签名，以及信任发布者

插件用 ed25519 密钥签名。签名覆盖两个文件，而不只是模块，因为描述文件正是插件申请访问权限的地方。如果只签模块，任何对该目录有写权限的人都能给已签名的插件添加能力。被签名的消息是：

```
hotloop-flow-plugin-v1
module sha256 <hex of plugin.wasm>
descriptor sha256 <hex of plugin.json>
```

加载插件时不查询任何东西：不联网，没有透明度日志，没有证书链。检查的是签名、它指明的密钥，以及您的密钥列表。对于可能没有对外通路的工厂网络中的设备，这是刻意的选择。这也意味着没有吊销服务，所以吊销密钥就是把它从 `plugins.trustedKeys` 中删除并重启。

### 作为发布者

```bash
hotloop-flow plugin keygen -out acme            # acme.key (private) and acme.pub
hotloop-flow plugin sign -key acme.key plugins/moving-average
hotloop-flow plugin verify -trust acme.pub plugins/moving-average
```

`keygen` 以 PEM 格式写出一个 PKCS #8 私钥和一个 PKIX 公钥，与 `openssl genpkey -algorithm ed25519` 和 `openssl pkey -pubout` 生成的文件相同。它拒绝覆盖其中任何一个，并打印密钥 id 和公钥的单行形式。请把私钥放在 git 之外。不会提交任何密钥。

### 作为运维

在 Helm chart 里，它们是 `plugins.trustedKeys`、`plugins.grants` 和 `plugins.volume`，见[部署 Flow](/zh-hans/flow/deploying/)。

您把发布者的公钥放进 `plugins.trustedKeys` 或 `HOTLOOP_FLOW_PLUGIN_TRUSTED_KEYS`（逗号分隔），就表示信任该发布者。每一项可以是 `ed25519:<base64>` 这一行、一个 PEM 公钥，或包含公钥的文件路径。挂载的 Secret 或 ConfigMap 就是通过路径进来的：

```yaml
plugins:
  trustedKeys:
    - ed25519:/iYdLE7lAGb2YFglPYjhoPItgdiQ9xEPVMqQNrD8Hqg=
    - /etc/hotloop-flow/keys/acme.pub
```

没有受信任的密钥时，每个插件都会被拒绝。无法解析的密钥是启动错误。信任以密钥为单位，而不是以插件为单位，所以信任一个发布者，就是信任他们签名的一切。插件之后能使用什么，是另一个决定，在 `plugins.grants` 中按名称做出。

## 被拒绝时

加载失败的插件会在启动时记入日志，并连同原因列在 `GET /plugins` 中。它不会出现在面板里，部署使用它的流程时，拒绝信息里会指出它。一个有问题的插件绝不会阻止 Flow 的其余部分启动。`hotloop-flow plugin verify` 运行同样的检查，所以发布者看到的就是运维人员会看到的。

| 问题 | 提示内容 |
|---|---|
| 没有 `plugin.sig` | `unsigned: plugin.sig is missing` |
| 签名之后模块或描述文件被改动 | `signature does not match: plugin.wasm or plugin.json was changed after it was signed with key <id>, or the signature is damaged` |
| 由你不信任的密钥签名 | `signing key is not trusted: it was signed with key <id>, which is not in plugins.trustedKeys` |
| 完全没有配置密钥 | `signing key is not trusted: no trusted keys are configured, so no plugin can load (plugins.trustedKeys)` |
| 签名文件损坏 | `signature file is malformed: ...` |
| 描述文件含有未知字段、错误的种类或错误的 capability | `plugin.json is not valid: ...` 并指出字段 |
| 模块导入了宿主不提供的东西 | `the module is not usable: guest imports env.reach_out, which the host does not provide` |
| 模块使用了上下文函数却没有声明 capability | `the module is not usable: guest imports hotloop_flow.context_set but was not given a context capability` |
| 目录名与 `name` 不同 | `the directory is called "x" and plugin.json says the plugin is "y"; they have to match` |

签名在解析描述文件之前、在编译模块之前检查，所以未签名的代码绝不会被编译。

## 两个示例

* `moving-average` 是 Rust。它对最近 N 条消息上的读数求平均，并把窗口保存在自己的内存里。它什么都不请求。运行 `cargo build --locked --release --target wasm32-wasip1`，然后 `plugin.wasm` 就是构建出的 `moving_average.wasm`。
* `stamp` 是 TinyGo。它给每条消息加上时间，所以请求 `clock`。它用 TinyGo 自己的容器、通过 Podman 构建：`podman run --rm -v "$PWD/stamp:/src:ro" -v "$PWD/out:/out" -w /src docker.io/tinygo/tinygo:0.43.0 tinygo build -target=wasip1 -buildmode=c-shared -o /out/plugin.wasm .`

它会篡改其中一个，并检查它被拒绝，如果加载它们的测试被跳过，它就会失败。

Flow 是 Go 的地盘。宿主、签名、命令行和每个测试都是 Go，TinyGo 示例也是 Go。保留 Rust 示例，是因为只适用于一种语言的插件格式算不上插件格式。信号处理库通常也已经是用 Rust 写成的。这就是唯一一个非 Go 示例的书面理由。它用来构建的 crate 是 `serde` 和 `serde_json`，都采用宽松许可。它们编译进示例模块，而不是进入 Flow。

## 插件的实际表现

* 插件已在裸机上运行过（2026-11-17）。
* 在 Kubernetes 上，插件文件通过 `plugins.volume` 传入，可以是任何卷来源。ConfigMap 最多容纳 1 MiB 的插件，所以体积相当于 TinyGo 示例的插件需要用 claim。
* 插件没有网络能力：它不能发出请求。
* Flow 测试会真实运行插件，与其他所有节点在同一个子进程里。插件的 capability 与部署会给它的相同。
* 在 shell 里手动运行 `hotloop-flow test` 不会加载插件。部署闸门和编辑器的测试运行会加载。
