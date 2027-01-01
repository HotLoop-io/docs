---
title: "连接器 SDK"
description: "用一个文件描述 Web API，每个调用都成为一个步骤：已发布的规范、编写和试用工具，以及用于共享的索引。"
---

连接器是一个说明如何调用 Web API 的文件。它说明 API 在哪里、如何登录、每个调用接收什么以及返回什么。Cascade 把每个操作变成一个步骤，无需编写或运行代码。格式已公开发布（`connector schema` 会输出其 JSON Schema）并有版本。因此，任何人编写的连接器在读取相同版本的任何 Cascade 上运行结果都一样，二进制文件中自带编写、试用、发布和安装连接器的工具。

连接器能做 HTTP 步骤能做的事：用一个登录调用一个 API。它额外带来的是一个有名称的调用、在编辑器中成为表单的输入、作为独立凭据类型的登录，以及以文件形式共享。

## 存放位置

连接器文件在启动时从 `HOTLOOP_CASCADE_CONNECTORS_DIR` 读取一次（默认是数据目录内的 `connectors` 文件夹）。无法读取的文件会被跳过，并在日志中给出说明问题所在的警告，其余文件照常加载。重启后更改才会生效。`hotloop-cascade connector list` 会说明文件夹里有什么。每个操作是一个名为 `<connector>.<operation>` 的步骤类型。连接器的凭据（如果有）是 Credentials 界面中独立的凭据类型。

每次调用都经过出站策略，所以您工厂网络上的 API 必须被允许（`HOTLOOP_CASCADE_EGRESS_ALLOW`）。连接器只能访问它所指定的那一个基础地址，路径无法离开该地址。

## 文件

```yaml
connector: 1                 # the spec version; a build refuses one it doesn't read
name: acme-erp               # lowercase letters, digits, dashes; the steps are acme-erp.<operation>
title: Acme ERP
version: 1.2.0
description: Orders and parts from the Acme ERP.
credential:                  # optional: the login the steps use
  title: Acme ERP login
  fields:
    - {name: baseUrl, title: Base URL, required: true}
    - {name: token, title: API token, secret: true, required: true}
base: credential.baseUrl     # an https:// address, or credential.<field>
auth: {type: bearer, field: token}
headers: {X-Client: cascade} # sent on every call
operations:
  - name: getOrder
    title: Get an order
    method: GET              # GET, POST, PUT, PATCH or DELETE
    path: /orders/{id}
    params:
      - {name: id, title: Order id, in: path, required: true}
      - {name: expand, in: query, kind: boolean}
  - name: listOrders
    title: List orders
    method: GET
    path: /orders
    result: {path: data, each: true}
    paginate: {type: cursor, param: cursor, next: meta.next}
  - name: createOrder
    title: Create an order
    method: POST
    path: /orders
    params:
      - {name: customer, in: body, required: true}
      - {name: quantity, in: body, kind: integer}
      - {name: Idempotency-Key, in: header}
```

**auth** 是 `none`、`bearer`（`field` 保存令牌）、`header`（`name` 和 `field`）、`query`（`name` 和 `field`）或 `basic`。对于最后一种，`username` 和 `password` 指定凭据的字段。密钥保留在凭据中；文件从不包含密钥。

**params** 是操作的输入，并成为步骤的表单。`in` 说明每个参数放在哪里。`path` 填入路径中的 `{name}`，经过转义，并且必须是必填。其他位置是 `query`、`header` 和 `body`，最后一个是所发送 JSON 对象的一个字段。`kind` 是 `string`（默认）、`text`、`number`、`integer`、`boolean`、`object`、`list` 或 `options`（搭配 `options: [a, b]`）。对象或列表放在请求体中。与类型不符的值，或为空的必填值，会在发送任何内容之前停止该步骤。与任何步骤输入一样，参数可以是表达式。

**result** 说明条目在哪里。没有 `result` 时，响应本身就是条目。单独的值是 `{"value": ...}`，文本是 `{"body": ...}`，空响应是 `{"status": 204}`。`path` 是进入响应内部的点分路径。使用 `each: true` 时，那里的列表会为每个元素生成一个条目，步骤就是这样输出多个条目的。本应是列表的位置为 `null` 的响应，视为空列表。

**paginate** 为您遍历列表，适用于带 `result.each` 的 GET。`type: cursor` 在查询参数 `param` 中发送游标，并从响应的 `next` 读取下一个。当它为空或缺失时停止。`type: page` 从 `start`（1）开始递增，遇到没有条目的页面就停止。两者都在 `maxPages`（100）处停止。

失败的调用就是一个失败的步骤，附带 API 所说的内容，分类方式与内置连接器相同。步骤的重试策略会重试 429 或 5xx，放过 4xx，并遵循 `Retry-After`。URL 从不放进消息，因为它可能带有密钥。

## 编写一个

```bash
hotloop-cascade connector init acme -o acme.yaml     # a starting point
hotloop-cascade connector validate acme.yaml         # everything wrong with it, in one list
hotloop-cascade connector call acme.yaml getOrder \
    --param id=7 --credential baseUrl=https://erp.plant.lan --credential token=... \
    --allow erp.plant.lan                            # try one operation against the real API
hotloop-cascade connector schema > connector.schema.json   # for your editor
```

`call` 像步骤那样、通过相同的代码运行该操作，并为每个条目输出一行 JSON。

## 发布和安装

索引是一个静态文件，任何人都可以把它放在连接器文件旁边托管，背后不需要运行任何东西：

```bash
hotloop-cascade connector index ./published -o ./published/index.yaml
```

`index` 读取文件夹中的每个连接器文件，逐个检查，并列出它们，每个附带一个 SHA-256。把该文件夹放在任何 Web 服务器上。在 Cascade 主机上：

```bash
hotloop-cascade connector install acme --index https://plant.example/connectors/index.yaml
hotloop-cascade connector install acme --index ... --version 1.1.0
```

`install` 获取索引，选择版本（默认最新），并从索引旁边获取文件。如果文件的哈希不是索引中的，或其名称和版本不是所请求的，它会拒绝该文件。然后按规范检查文件，之后才把它写入连接器目录。重启 Cascade 以加载它。您只需在运行 `install` 时指定一次索引，Cascade 从不会自行获取索引。
