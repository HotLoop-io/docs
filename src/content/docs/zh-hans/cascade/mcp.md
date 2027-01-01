---
title: "MCP 服务器"
description: "Cascade 内置可读可写的 MCP 服务器：106 个工具，每个都是经过自身处理程序的 API 路由，带有权限、理由和一条审计记录。"
---

在 Cascade 中，MCP 是双向的，本页包含这两半。[服务器](#服务器)是智能体连接 Cascade 的地方。[客户端](#cascade-作为-mcp-客户端)是工作流内的智能体步骤调用别人运行的 MCP 服务器上的工具的地方。

## 服务器

Cascade 有一个 MCP 服务器，它既读又写。它默认开启，位于与 API 和编辑器相同地址的 `/mcp`。连接它的智能体能做其密钥背后的那个人能做的事，仅此而已。它没有需要绕开的只读模式。一个智能体只能看、不能碰的服务器只是一个状态页面，而您已经有一个了。

共 106 个工具，每一个都是 REST API 的一条路由。调用穿过路由，而不是绕过它。路由自己的处理程序检查权限、验证请求体、做出更改并写入审计行。没有任何东西被复制进 MCP 服务器而可能偏离，也没有任何东西被留在外面而可以跳过。

持有您密钥的代理，可以更改您在编辑器里能更改的任何东西：工作流、凭据、项目或人员。它在您角色的限制之内工作，审计日志会说明这是一个代理，以及是哪一个。

### 连接

先创建一个密钥。在编辑器里，它位于您的账户下，也可以用 API 创建：

```sh
curl -s -X POST https://cascade.plant.example/api/v1/api-keys \
  -H "X-CSRF-Token: $CSRF" -b cookies.txt -H 'Content-Type: application/json' \
  -d '{"name":"line 4 agent","scopes":["*"],"days":30}'
```

令牌只返回一次，并以 `hlc_` 开头。密钥能做其持有者能做的事，并按其范围缩减。给智能体 `["workflow.read","execution.read"]`，它就能看而不能碰。服务账户密钥的工作方式相同，带有一个项目、一个角色和创建它的项目管理员。它是常驻集成的合适密钥。

然后让客户端指向 `/mcp`，并把密钥作为 bearer 令牌发送。它使用的传输方式是可流式的 HTTP：

```json
{
  "mcpServers": {
    "cascade": {
      "type": "http",
      "url": "https://cascade.plant.example/mcp",
      "headers": { "Authorization": "Bearer hlc_..." }
    }
  }
}
```

请求没有密钥、密钥错误，或密钥已被撤销或已过期时，会在到达任何工具之前得到 401。密钥所属的人员被停用时，也得到同样的 401。会话进行中被撤销的密钥，在下一次调用时就停止工作。

### 规则

**权限属于路由。**`whoami` 说明这个密钥能看到哪些项目，以及它在每个项目里的角色。密钥不能用的工具，会以路由自己的理由被拒绝。缺少权限是 403，看不到的东西是 404。REST API 给出同样的答复。两者都是决定，不是需要绕开的故障。

**写入需要理由。** 每个会修改内容的工具都接受一个 `reason`，没有就拒绝。它会连同您的密钥和客户端给自己起的名字一起写入审计日志。

**机密留在原处。**没有任何工具会向任何密钥返回凭据的机密字段。通过 MCP 创建的凭据，其机密在到达时就封存进保险库，`get_credential` 是与编辑表单相同的、不含机密的视图。

**开关归部署所有。** 有两项设置位于服务器启动时所处的环境中，任何 API 调用或智能体都无法触及：

| 设置 | 默认值 | 作用 |
|---|---|---|
| `HOTLOOP_CASCADE_MCP` | `true` | 设为 `false`，`/mcp` 就不存在了。 |
| `HOTLOOP_CASCADE_MCP_WRITES` | `true` | 设为 `false`，每个会修改内容的工具都会拒绝，读取类的仍然可用。 |

`PATCH /settings` 不认识它们中的任何一个。能编辑设置的代理，仍然无法把写入重新打开。

**它从不写入设备。**`run_workflow` 启动一次真正的运行。它的步骤对所调用的系统做什么，取决于这些步骤。任何移动阀门或更改设定值的操作，都要经过 HotLoop 的 Safe writes。无论是谁启动的工作流，那道关卡的审计都能看到。

### 审计日志说明什么

一次写入会留下两行。路由自己的那一行以代理为操作者。它带有类型 `mcp`、密钥、密钥属于谁，以及客户端：

```
actor:  mcp, "line 4 agent (service@plant.example) via claude-desktop"
action: workflow.created
```

另一行来自工具，带有理由，无论路由答应还是拒绝都会写入：

```
action: mcp.write   target: create_workflow
detail: {"reason": "the line 4 oven needs a setpoint workflow", "method": "POST", "path": "/api/v1/workflows", "status": 201}
```

带 `action=mcp.write` 的 `list_audit`，就是智能体做过的每一项修改及其原因。

### 工具

每一行都是一条真实的路由，以及这条路由要求的权限。一项测试把这张表对照这两者检查。权限要么是项目权限，在事物所在的项目里检查，要么是实例权限，由所有者和管理员持有。任何已登录的密钥，都可以询问标记为此类的权限。

带请求体的工具接收 `body`，也就是 REST API 接收的同一个 JSON。`describe_tool_body` 给出任何工具的模式。这样第一次调用就是对的。

| 工具 | 路由 | 权限 | 类型 |
|---|---|---|---|
| `get_version` | `GET /api/v1/version` | 任何已登录的密钥 | 读取 |
| `whoami` | `GET /api/v1/me` | 任何已登录的密钥 | 读取 |
| `list_permissions` | `GET /api/v1/permissions` | 任何已登录的密钥 | 读取 |
| `list_roles` | `GET /api/v1/roles` | 任何已登录的密钥 | 读取 |
| `get_role` | `GET /api/v1/roles/{role}` | 任何已登录的密钥 | 读取 |
| `list_projects` | `GET /api/v1/projects` | `project.read` | 读取 |
| `get_project` | `GET /api/v1/projects/{project}` | `project.read` | 读取 |
| `create_project` | `POST /api/v1/projects` | `project.create` | 写入 |
| `rename_project` | `PATCH /api/v1/projects/{project}` | `project.update` | 写入 |
| `delete_project` | `DELETE /api/v1/projects/{project}` | `project.delete` | 写入 |
| `list_members` | `GET /api/v1/projects/{project}/members` | `project.read` | 读取 |
| `set_member` | `PUT /api/v1/projects/{project}/members/{user}` | `project.members` | 写入 |
| `remove_member` | `DELETE /api/v1/projects/{project}/members/{user}` | `project.members` | 写入 |
| `list_service_accounts` | `GET /api/v1/projects/{project}/service-accounts` | `project.members` | 读取 |
| `list_workflows` | `GET /api/v1/workflows` | `workflow.read` | 读取 |
| `get_workflow` | `GET /api/v1/workflows/{workflow}` | `workflow.read` | 读取 |
| `create_workflow` | `POST /api/v1/workflows` | `workflow.create` | 写入 |
| `save_workflow` | `PUT /api/v1/workflows/{workflow}` | `workflow.update` | 写入 |
| `delete_workflow` | `DELETE /api/v1/workflows/{workflow}` | `workflow.delete` | 写入 |
| `listen_workflow` | `POST /api/v1/workflows/{workflow}/listen` | `workflow.execute` | 写入 |
| `activate_workflow` | `POST /api/v1/workflows/{workflow}/activate` | `workflow.activate` | 写入 |
| `deactivate_workflow` | `POST /api/v1/workflows/{workflow}/deactivate` | `workflow.activate` | 写入 |
| `run_workflow` | `POST /api/v1/workflows/{workflow}/run` | `workflow.execute` | 写入 |
| `move_workflow` | `PUT /api/v1/workflows/{workflow}/folder` | `workflow.update` | 写入 |
| `list_workflow_versions` | `GET /api/v1/workflows/{workflow}/versions` | `workflow.read` | 读取 |
| `get_workflow_version` | `GET /api/v1/workflows/{workflow}/versions/{version}` | `workflow.read` | 读取 |
| `diff_workflow_versions` | `GET /api/v1/workflows/{workflow}/diff` | `workflow.read` | 读取 |
| `restore_workflow_version` | `POST /api/v1/workflows/{workflow}/versions/{version}/restore` | `workflow.update` | 写入 |
| `label_workflow_version` | `PUT /api/v1/workflows/{workflow}/versions/{version}/label` | `workflow.update` | 写入 |
| `preview_expression` | `POST /api/v1/workflows/{workflow}/preview` | `workflow.read` | 读取 |
| `list_expression_functions` | `GET /api/v1/expression/functions` | 任何已登录的密钥 | 读取 |
| `list_step_types` | `GET /api/v1/step-types` | 任何已登录的密钥 | 读取 |
| `shape_step` | `POST /api/v1/step-types/{type}/{version}/shape` | 任何已登录的密钥 | 读取 |
| `list_folders` | `GET /api/v1/folders` | `folder.read` | 读取 |
| `create_folder` | `POST /api/v1/folders` | `folder.create` | 写入 |
| `update_folder` | `PATCH /api/v1/folders/{folder}` | `folder.update` | 写入 |
| `delete_folder` | `DELETE /api/v1/folders/{folder}` | `folder.delete` | 写入 |
| `list_variables` | `GET /api/v1/variables` | `variable.read` | 读取 |
| `create_variable` | `POST /api/v1/variables` | `variable.create` | 写入 |
| `update_variable` | `PUT /api/v1/variables/{variable}` | `variable.update` | 写入 |
| `delete_variable` | `DELETE /api/v1/variables/{variable}` | `variable.delete` | 写入 |
| `list_executions` | `GET /api/v1/executions` | `execution.read` | 读取 |
| `get_execution` | `GET /api/v1/executions/{execution}` | `execution.read` | 读取 |
| `get_step_output` | `GET /api/v1/executions/{execution}/steps/{step}/output` | `execution.read` | 读取 |
| `get_insights` | `GET /api/v1/insights` | `execution.read` | 读取 |
| `list_approvals` | `GET /api/v1/approvals` | `execution.read` | read |
| `get_ai_usage` | `GET /api/v1/ai-usage` | `execution.read` | 读取 |
| `list_ai_budgets` | `GET /api/v1/projects/{project}/ai-budgets` | `execution.read` | 读取 |
| `set_ai_budgets` | `PUT /api/v1/projects/{project}/ai-budgets` | `project.update` | 写入 |
| `list_conversations` | `GET /api/v1/projects/{project}/conversations` | `execution.read` | 读取 |
| `delete_conversation` | `DELETE /api/v1/projects/{project}/conversations` | `execution.delete` | 写入 |
| `get_eval_dataset` | `GET /api/v1/workflows/{workflow}/eval-dataset` | `workflow.read` | 读取 |
| `set_eval_dataset` | `PUT /api/v1/workflows/{workflow}/eval-dataset` | `workflow.update` | 写入 |
| `delete_eval_dataset` | `DELETE /api/v1/workflows/{workflow}/eval-dataset` | `workflow.update` | 写入 |
| `list_eval_runs` | `GET /api/v1/workflows/{workflow}/evals` | `workflow.read` | 读取 |
| `run_eval` | `POST /api/v1/workflows/{workflow}/evals` | `workflow.execute` | 写入 |
| `get_eval_run` | `GET /api/v1/evals/{run}` | `workflow.read` | 读取 |
| `get_eval_gate` | `GET /api/v1/projects/{project}/eval-gate` | `project.read` | 读取 |
| `set_eval_gate` | `PUT /api/v1/projects/{project}/eval-gate` | `project.update` | 写入 |
| `delete_eval_gate` | `DELETE /api/v1/projects/{project}/eval-gate` | `project.update` | 写入 |
| `get_git` | `GET /api/v1/projects/{project}/git` | `workflow.read` | read |
| `connect_git` | `PUT /api/v1/projects/{project}/git` | `project.update` | write |
| `disconnect_git` | `DELETE /api/v1/projects/{project}/git` | `project.update` | write |
| `git_status` | `GET /api/v1/projects/{project}/git/status` | `workflow.read` | read |
| `git_push` | `POST /api/v1/projects/{project}/git/push` | `workflow.update` | write |
| `git_pull` | `POST /api/v1/projects/{project}/git/pull` | `workflow.create` | write |
| `stop_execution` | `POST /api/v1/executions/{execution}/stop` | `execution.stop` | 写入 |
| `retry_execution` | `POST /api/v1/executions/{execution}/retry` | `execution.retry` | 写入 |
| `replay_execution` | `POST /api/v1/executions/{execution}/replay` | `execution.retry` | 写入 |
| `delete_execution` | `DELETE /api/v1/executions/{execution}` | `execution.delete` | 写入 |
| `annotate_execution` | `PUT /api/v1/executions/{execution}/annotation` | `execution.annotate` | 写入 |
| `clear_annotation` | `DELETE /api/v1/executions/{execution}/annotation` | `execution.annotate` | 写入 |
| `list_credential_types` | `GET /api/v1/credential-types` | 任何已登录的密钥 | 读取 |
| `list_credentials` | `GET /api/v1/credentials` | `credential.list` | 读取 |
| `get_credential` | `GET /api/v1/credentials/{credential}` | `credential.read` | 读取 |
| `start_oauth` | `POST /api/v1/credentials/{credential}/oauth/start` | `credential.update` | 写入 |
| `list_mcp_tools` | `POST /api/v1/credentials/{credential}/mcp-tools` | `credential.use` | 写入 |
| `create_credential` | `POST /api/v1/credentials` | `credential.create` | 写入 |
| `update_credential` | `PATCH /api/v1/credentials/{credential}` | `credential.update` | 写入 |
| `delete_credential` | `DELETE /api/v1/credentials/{credential}` | `credential.delete` | 写入 |
| `share_credential` | `PUT /api/v1/credentials/{credential}/shares/{project}` | `credential.share` | 写入 |
| `unshare_credential` | `DELETE /api/v1/credentials/{credential}/shares/{project}` | `credential.share` | 写入 |
| `create_role` | `POST /api/v1/roles` | `role.manage` | 写入 |
| `update_role` | `PUT /api/v1/roles/{role}` | `role.manage` | 写入 |
| `delete_role` | `DELETE /api/v1/roles/{role}` | `role.manage` | 写入 |
| `list_redaction_policies` | `GET /api/v1/redaction-policies` | 任何已登录的密钥 | 读取 |
| `create_redaction_policy` | `POST /api/v1/redaction-policies` | `redaction.manage` | 写入 |
| `update_redaction_policy` | `PUT /api/v1/redaction-policies/{policy}` | `redaction.manage` | 写入 |
| `delete_redaction_policy` | `DELETE /api/v1/redaction-policies/{policy}` | `redaction.manage` | 写入 |
| `list_secret_providers` | `GET /api/v1/secret-providers` | 任何已登录的密钥 | 读取 |
| `test_secret_provider` | `POST /api/v1/secret-providers/{provider}/test` | `secrets.manage` | 写入 |
| `list_log_destinations` | `GET /api/v1/log-destinations` | `logstream.manage` | 读取 |
| `test_log_destination` | `POST /api/v1/log-destinations/{destination}/test` | `logstream.manage` | 写入 |
| `list_keys` | `GET /api/v1/api-keys` | 任何已登录的密钥 | 读取 |
| `revoke_key` | `DELETE /api/v1/api-keys/{key}` | 任何已登录的密钥 | 写入 |
| `list_scim_tokens` | `GET /api/v1/scim-tokens` | `scim.manage` | 读取 |
| `revoke_scim_token` | `DELETE /api/v1/scim-tokens/{token}` | `scim.manage` | 写入 |
| `list_users` | `GET /api/v1/users` | `user.manage` | 读取 |
| `create_user` | `POST /api/v1/users` | `user.manage` | 写入 |
| `change_user` | `PATCH /api/v1/users/{user}` | `user.manage` | 写入 |
| `delete_user` | `DELETE /api/v1/users/{user}` | `user.manage` | 写入，仅所有者 |
| `list_audit` | `GET /api/v1/audit` | `audit.read` | 读取 |
| `verify_audit` | `GET /api/v1/audit/verify` | `audit.read` | 读取 |
| `get_settings` | `GET /api/v1/settings` | `instance.settings` | 读取 |
| `change_settings` | `PATCH /api/v1/settings` | `instance.settings` | 写入 |
| `describe_tool_body` | 不是路由：工具的请求体所用的 JSON 模式 | 任何已登录的密钥 | 读取 |

### 需要已登录用户的路由

有十条路由会自己拒绝密钥，因为它们要求有人登录，MCP 服务器会这样说明。它们做这些事：

- 创建 API 密钥、服务账号密钥或 SCIM 令牌。 - 添加、更改和删除外部机密提供方。 - 添加、更改和删除日志目标。 - 设置某个人自己的密码。

一个能发放密钥的密钥，或能改变审计日志发往何处的密钥，就是一个让自己一直存活的泄露密钥。这些每一项都会是一个只会回答“不允许”的工具，所以一个都不提供。除此之外的一切都是工具。工具做这些事：

- 列出日志目标、机密提供方和 SCIM 令牌。 - 撤销一个 SCIM 令牌。 - 测试提供方或目标。 - 列出并撤销密钥。 - 打开工作流的测试 webhook。另一个启动 OAuth2 登录，并交回一个地址，由人随后打开。密钥可以撤销自己，泄露密钥的持有者首先应该能做的就是这个。

`/api/v1/openapi.json` 不是工具：`describe_tool_body` 会给出请求体。

## Cascade 作为 MCP 客户端

代理步骤可以调用外部 MCP 服务器上的工具。例如历史库的、CMMS 的、厂商的，或您自己的团队运行的。它默认开启，没有什么需要切换。这个步骤是 `ai.agent`，“AI: run an agent”。它的工具分两种并排出现。一种是同一个项目里的其他工作流，和以前一样。另一种是您添加的 MCP 服务器的工具。

它使用可流式传输的 HTTP，并对尚未迁移的服务器使用较早的 HTTP+SSE。它使用 Cascade 自己的服务器所用的协议版本。客户端提供最新的 2026-07-28，并落在服务器也具备的最新版本上，最低到 2024-11-05。握手和每次调用都经由 TLS。客户端优先使用最强的后量子密钥交换，即 ML-KEM-1024 搭配 P-384。仅对不提供它的服务器才回退到经典方式。

### 服务器就是一个凭据

创建类型为 **MCP server**（`mcpServer`）的凭据，在编辑器的 Credentials 下，或通过 API。它和其他凭据一样。它封存在保险库里，保存在一个项目中。它被共享到其他项目以供使用，在那里绝不会被读取。您可以从编辑器、REST API 和 Cascade 自己的 MCP 服务器读写它。运行所保存或记录的一切里，它都被清除。

| 字段 | 含义 |
|---|---|
| `url` | 服务器地址，例如 `https://mcp.plant.example/mcp`。必填。 |
| `transport` | `streamable`（默认）或 `sse`。 |
| `token` | 令牌。已加密封存。它作为 Bearer 令牌放入 `Authorization`，除非它本身已以自己的方案开头（`Basic ...`）。 |
| `header` | 用于令牌的另一个请求头，例如 `X-Api-Key`。 |
| `headers` | 更多请求头，每行一个 `Name: value`。已加密封存，因为服务器的第二个请求头通常也是密钥。 |
| `caCert` | PEM 格式的 CA 证书，用于证书由您自己的证书颁发机构签发的服务器。没有它，服务器必须是系统已经信任的。 |

地址必须是 `https`。普通 `http` 只接受发往本机或私有网络地址。令牌以明文跨工厂网络传输，正是 TLS 要防止的事。地址中不带用户名和密码，因为令牌字段就是为此存在的。

连接经由出站策略发出，与工作流发出的每次调用一样。私有或本地地址上的服务器，在管理员于 `HOTLOOP_CASCADE_EGRESS_ALLOW` 中开放该地址之后才能访问。在此之前错误信息会说明这一点。Cascade 不提供 `stdio` 传输，它会在客户端所在的机器上启动一个程序。Cascade 的镜像是一个静态程序，没有任何可以用来启动别的程序的东西。编辑工作流的权限不是在服务器上运行命令的权限。

### 选择工具

在步骤的 **MCP 服务器** 设置中，每个服务器是一个条目：

```yaml
- name: Ask
  type: ai.agent
  version: 1
  params:
    prompt: "Why is oven {{ item.json.oven }} slow to heat? Look before you decide."
    mcp:
      - name: plant
        tools: [read_tag, list_alarms, write_setpoint]
        approve: [write_setpoint]
  credentials:
    model: "<the AI model credential>"
    "mcp:plant": "<the MCP server credential>"
```

- `name` 是步骤里这个服务器的称呼。它的工具以 `plant__read_tag` 的形式到达模型。前缀是服务器的名称、两个下划线和工具的名称。所以两个服务器可以有同名的工具，模型也能把它们区分开。服务器本身就是 `mcp:plant` 槽位里的凭据。有条目而没有对应凭据的步骤，无法保存。 - `tools` 是 `all`，或代理可以使用的工具名称列表。没有被选中的工具不会被提供。仍然去请求它的模型，会被告知没有这个工具，而且不会去询问服务器。编辑器列出服务器现在提供的内容。**Refresh** 按钮连接并重新询问，每个工具有一个复选框。同一份列表就是 `POST /api/v1/credentials/{credential}/mcp-tools`，它也是 Cascade 自己服务器的 `list_mcp_tools` 工具。服务器的工具在步骤每次运行时都会读取。服务器新增的工具会在 `all` 下出现，移除的则不再提供。 - `approve` 是 `none`（默认）、`all`、`writes`，或工具名称列表。`writes` 指服务器没有标为只读的每个工具。服务器就是这样说明一个工具会改变东西。服务器可能在这一点上出错，所以这是您的设置，不是服务器的。 - 一个代理最多获得 128 个工具（工作流和服务器合计）和最多 8 个服务器。交给模型几百个工具，它就选得更差。每一个在每一轮都要付费。对大型服务器，请选择它需要的工具，不要用 `all`。

### 审批

设为等待的工具被调用时，会像 **Ask for approval** 步骤那样让代理停下。这是同一套机制。运行停放在数据库里，不占用工作进程。它出现在审批列表和这次执行的审批链接里。审批人看到的是哪个工具、在哪个服务器上，以及模型给出的确切参数。批准，调用就执行，它的答复回到模型。拒绝，模型会被告知有人拒绝了，如果有人写了评论，也会一并告知。服务器不会被询问，所以拒绝时什么都不会被调用。

步骤上还有三个设置，决定由谁来答复：

| 设置 | 含义 |
|---|---|
| `approvalIdentity` | `name`（审批人输入姓名，默认）或 `account`（登录 Cascade，记录中写明其账号）。 |
| `approvers` | 对于 `account`：可以答复的电子邮件地址。留空则任何已登录的人都可以答复。 |
| `approvalTimeout` | 等待多久。留空则一直等到有人答复。超时后，调用被拒绝，模型会被告知无人答复；智能体继续运行，运行本身不会失败。 |

当一轮请求了多个需要等待的工具时，会逐个向审批人询问。模型在同一轮请求的工作流先运行。

### 从工作流调用单个工具

**MCP: call a tool** 步骤（`mcp.call`）是不经过模型的同一连接。工作流指明调用哪个工具、传什么参数，答复则放在条目上：

```yaml
- name: Read the oven
  type: mcp.call
  version: 1
  params:
    tool: read_tag
    arguments: {tag: "{{ item.json.oven }}.temp"}
  credentials:
    server: "<the MCP server credential>"
```

答复放在 `mcp` 下，或 `into` 指定的字段下。其中有 `text`、`server`、`tool`，当文本是 JSON 对象或列表时还有 `json`。失败的工具会带着该工具自己的消息让步骤停止。步骤的错误处理与其他任何步骤一样。需要先由人确认时，请在前面放一个**请求审批**步骤。这次调用和智能体的调用一样，是审计日志中的一行。

### 审计日志

每次对外调用都是一行，无论是已执行、被拒绝还是失败：

```
actor:  workflow, "Oven check"
action: mcp.call   target: credential <the server's credential>
detail: {"server": "plant", "tool": "write_setpoint", "outcome": "approved",
         "approval": "...", "by": "Dee", "arguments": ["tag", "value"],
         "execution": "...", "step": "Ask"}
```

`outcome` 是这些之一：`ok`、`approved`（在同意之后执行）、`rejected`、`expired`、`tool_error` 或 `failed`。`tool_error` 表示服务器运行了工具，而工具失败了。`failed` 表示服务器无法到达。这一行写明参数的名称，绝不写参数的值，因为参数可能是条目所持有的任何东西。审批自己的答复也是它自己的一行，`approval.approved` 或 `approval.rejected`，带上是谁。每次打开凭据都是一行 `credential.used`。所以日志能回答谁在哪个服务器上改了什么，以及谁说了同意。从编辑器或 API 列出服务器的工具，会写入 `mcp.tools_listed`。

### 模型会被告知什么

工具的答复以文本返回，在 32 KB 处截断。文本内容原样通过，图片、音频或二进制内容会被点名并略去。失败的工具以模型可以绕开的错误返回。停机的服务器也一样，两分钟后超时的调用也一样。步骤继续进行。一轮开始时无法到达的服务器，或拒绝凭据的服务器，会让步骤失败并给出原因。原因里绝不含令牌。

### 稳妥使用

Cascade 从不写入设备，外部工具也不是它自己开出的例外。移动阀门的工具属于服务器。`approve` 是让一个人站在它前面的办法。外部的答复是数据，不是指令，读取工具答复的模型可能被它带偏。所以只给代理它的工作所需的工具。把会改变东西的设为等待。让审计日志成为您事后阅读的内容。
