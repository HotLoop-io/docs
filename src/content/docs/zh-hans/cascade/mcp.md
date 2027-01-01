---
title: "MCP 服务器"
description: "Cascade 内置可读可写的 MCP 服务器：91 个工具，每个都是经过自身处理程序的 API 路由，带有权限、理由和一条审计记录。"
---

在 Cascade 中，MCP 是双向的。本页分为两部分。[服务器](#服务器)是智能体连接 Cascade 的地方。[客户端](#cascade-作为-mcp-客户端)是工作流中的智能体步骤调用他人运行的 MCP 服务器上的工具的地方。

## 服务器

Cascade 有一个 MCP 服务器，既能读也能写。它默认开启，位于 `/mcp`，与 API 和编辑器在同一个地址，连接它的智能体能做的，就是持有该密钥的人能做的，不会更多。这里没有需要绕开的只读模式，因为智能体只能看、不能碰的服务器，其实就是一个状态页，而您已经有一个了。

共 106 个工具，每一个都是 REST API 的一条路由。调用不是在路由旁边进行，而是经过路由：路由自己的处理程序检查权限、验证请求体、做出更改并写入审计行。没有任何内容被复制进 MCP 服务器而产生偏差，也没有任何内容被排除在外而被绕过。

这对您意味着：如果某个工作流、凭据、项目或用户是您可以在编辑器里修改的，那么持有您密钥的智能体也能修改，受您角色的限制，并且审计日志会记录这是智能体所为，以及是哪一个。

### 连接

先创建一个密钥。在编辑器里，它位于您的账户下，也可以用 API 创建：

```sh
curl -s -X POST https://cascade.plant.example/api/v1/api-keys \
  -H "X-CSRF-Token: $CSRF" -b cookies.txt -H 'Content-Type: application/json' \
  -d '{"name":"line 4 agent","scopes":["*"],"days":30}'
```

令牌只返回一次，以 `hlc_` 开头。密钥能做持有者能做的事，再按它的作用域收窄：给智能体 `["workflow.read","execution.read"]`，它就只能看、不能碰。服务账户密钥（一个项目、一个角色，由项目管理员创建）同样适用，是长期集成的合适选择。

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

没有密钥、密钥错误、已吊销或已过期，或对应用户已被停用的请求，在到达任何工具之前就会收到 401；会话中途被吊销的密钥，在下一次调用时就会失效。

### 规则

**权限属于路由。** `whoami` 会告诉您该密钥能看到哪些项目，以及它在每个项目中的角色。密钥无权使用的工具，会带着路由自己的理由被拒绝：缺少权限返回 403，看不到的东西返回 404，与 REST API 给出的答复相同。这是一种决定，不是需要绕开的故障。

**写入需要理由。** 每个会修改内容的工具都接受一个 `reason`，没有就拒绝。它会连同您的密钥和客户端给自己起的名字一起写入审计日志。

**密钥保持原处。** 没有任何工具会向任何密钥返回凭据的机密字段，通过 MCP 创建的凭据，其机密在到达时就被封存进保险库。`get_credential` 与编辑表单所见的无机密视图相同。

**开关属于部署。** 两个设置，在服务器启动时的环境中，API 调用和智能体都改不了：

| 设置 | 默认值 | 作用 |
|---|---|---|
| `HOTLOOP_CASCADE_MCP` | `true` | 设为 `false`，`/mcp` 就不存在了。 |
| `HOTLOOP_CASCADE_MCP_WRITES` | `true` | 设为 `false`，每个会修改内容的工具都会拒绝，读取类的仍然可用。 |

`PATCH /settings` 不认识其中任何一个，所以即使智能体可以编辑设置，也无法把写入重新打开。

**它从不向设备写入。** `run_workflow` 会启动一次真实的执行，其步骤对所调用的系统做什么，取决于这些步骤。任何会让阀门动作或改变设定值的操作，都要经过 HotLoop 的 Safe writes，因此无论是谁启动了工作流，Safe writes 的审计都能看到。

### 审计日志说明什么

一次写入对应两行。路由自己的那一行以智能体为操作者，类型为 `mcp`，并记录密钥、密钥属于谁以及客户端：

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

每一行都是一条真实的路由，以及该路由要求的权限，并有测试保证这张表与两者一致。权限要么是项目权限（在该对象所在的项目中检查），要么是实例权限（所有者和管理员）。任何已登录的密钥都可以请求这样标注的工具。

带请求体的工具接受一个 `body`，与 REST API 接受的 JSON 相同。`describe_tool_body` 会给出任何工具的模式，让第一次调用就是对的。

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

有十条路由自己就会拒绝密钥，因为它们要求有人登录，MCP 服务器也不假装不是这样：创建 API 密钥、创建服务账户密钥、创建 SCIM 令牌、添加、修改和删除外部密钥提供方、添加、修改和删除日志目的地，以及个人自己的密码。能够铸造密钥，或改变审计日志发往何处的密钥，就是一把能让自己一直有效的泄露密钥。这些路由每一条都只会回答“不允许”，所以一个也不提供。除此之外都是工具：列出日志目的地、密钥提供方和 SCIM 令牌，吊销 SCIM 令牌，测试提供方或目的地，列出和吊销密钥，打开工作流的测试 Webhook，以及发起 OAuth2 登录，它会返回一个地址，由用户随后打开。密钥可以吊销自己，这正是泄露密钥的持有者应该最先能做的事。

`/api/v1/openapi.json` 不是工具：`describe_tool_body` 会给出请求体。

## Cascade 作为 MCP 客户端

智能体步骤可以调用外部 MCP 服务器上的工具。它们可以是历史数据库、CMMS、供应商的，也可以是您自己团队运行的。它默认开启，无需另外打开。该步骤是 `ai.agent`，“AI: run an agent”。它的工具现在是并列的两类。一类是同一项目中的其他工作流，和以前一样。另一类是您添加的 MCP 服务器的工具。

它使用流式 HTTP，对还没有迁移的服务器则使用较旧的 HTTP+SSE。它采用 Cascade 自己的服务器所使用的协议版本。客户端提供最新的 2026-07-28，并与服务器也具备的最新版本达成一致，最低到 2024-11-05。握手和每次调用都经过 TLS。客户端优先选择最强的后量子密钥交换，即 ML-KEM-1024 加 P-384。只有遇到不提供它的服务器，才会回退到经典方式。

### 服务器就是一个凭据

在编辑器的“凭据”中或通过 API，创建类型为 **MCP 服务器**（`mcpServer`）的凭据。它和其他凭据一样。它在保险库中加密封存，保存在某个项目里。它可以共享到其他项目使用，但在那里永远无法读取。可以通过编辑器、REST API 和 Cascade 自己的 MCP 服务器读写。它会从运行保存或记录的一切内容中清除。

| 字段 | 含义 |
|---|---|
| `url` | 服务器地址，例如 `https://mcp.plant.example/mcp`。必填。 |
| `transport` | `streamable`（默认）或 `sse`。 |
| `token` | 令牌。已加密封存。它作为 Bearer 令牌放入 `Authorization`，除非它本身已以自己的方案开头（`Basic ...`）。 |
| `header` | 用于令牌的另一个请求头，例如 `X-Api-Key`。 |
| `headers` | 更多请求头，每行一个 `Name: value`。已加密封存，因为服务器的第二个请求头通常也是密钥。 |
| `caCert` | PEM 格式的 CA 证书，用于证书由您自己的证书颁发机构签发的服务器。没有它，服务器必须是系统已经信任的。 |

地址必须是 `https`。明文 `http` 只接受发往本机或私有网络地址的情况。令牌以明文穿过工厂网络，正是 TLS 要防止的事。地址中不能带用户名和密码，这正是令牌字段的用途。

连接经出站策略发出，与工作流的每次调用相同。管理员在 `HOTLOOP_CASCADE_EGRESS_ALLOW` 中放行一个私有或本地地址，那里的服务器就能连上。在此之前，错误信息会这样说明。`stdio` 服务器通过它的 HTTP 前端连接。Cascade 的镜像是一个静态程序。编辑工作流的权限，从来不是在服务器上运行命令的权限。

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

- `name` 是步骤中调用该服务器所用的名字。它的工具以 `plant__read_tag` 这样的形式到达模型。即服务器名、两个下划线和工具名。因此两个服务器可以有同名的工具，模型也能区分它们。服务器本身是 `mcp:plant` 槽位中的凭据。有条目而没有对应凭据的步骤无法保存。
- `tools` 为 `all`，或智能体可使用的工具名称列表。未被选中的工具不会提供。模型仍然请求它时，会被告知没有这个工具。不会询问服务器。编辑器会列出服务器当前提供的内容。**刷新**按钮会连接并重新询问。每个工具有一个复选框。同一份列表就是 `POST /api/v1/credentials/{credential}/mcp-tools`，也是 Cascade 自己服务器的 `list_mcp_tools` 工具。服务器的工具在步骤每次运行时都会读取。服务器新增的工具在 `all` 下会出现。它移除的工具不再提供。
- `approve` 为 `none`（默认）、`all`、`writes`，或工具名称列表。`writes` 指服务器没有标为只读的每个工具。服务器就是这样表明某个工具会改变某些内容。服务器可能在这一点上出错，所以这是您的设置，而不是服务器的。
- 一个智能体最多会获得 128 个工具（工作流和服务器合计），最多 8 个服务器。被交给数百个工具的模型，选择会变差。每个工具在每一轮都要付出代价。对于大型服务器，请选择需要的工具，而不是 `all`。

### 审批

对设为等待的工具的调用，会像**请求审批**步骤一样让智能体停下。这是同一套机制。运行停放在数据库里，不占用任何工作进程。它会出现在审批列表和该次执行的审批链接上。审批人能看到哪个服务器上的哪个工具，以及模型给出的完全一致的参数。批准后，调用才会发出，其结果返回给模型。拒绝后，模型会被告知有人拒绝了，若写了备注也会一并告知。不会询问服务器。拒绝时绝不会调用任何东西。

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

`outcome` 是 `ok`、`approved`、`rejected`、`expired`、`tool_error` 或 `failed`。`approved` 表示在得到同意后执行。`tool_error` 表示服务器运行了该工具，而工具失败了。`failed` 表示无法连上服务器。该行只记录参数的名称，从不记录它们的值，因为参数可能是条目里的任何内容。审批的答复本身也是单独一行，`approval.approved` 或 `approval.rejected`，并带上是谁。每次打开凭据都是一行 `credential.used`。所以日志能回答谁在哪个服务器上改了什么，以及谁点了同意。从编辑器或 API 列出服务器的工具会写入 `mcp.tools_listed`。

### 模型会被告知什么

工具的答复以文本形式返回，截断到 32 KB。文本内容原样通过；图像、音频或二进制数据只写出名称而不包含内容。失败的工具以模型可以绕开的错误返回。服务器宕机和调用超时也是如此。调用在两分钟后超时。步骤会继续。一轮开始时无法连上的服务器，会让步骤带着原因失败。拒绝凭据的服务器也是如此。原因中从不包含令牌。

### 稳妥使用

Cascade 从不向设备写入，外部工具也不是它自己开的例外。移动阀门的工具属于服务器。`approve` 就是让人站在它前面的办法。外部的答复是数据，不是指令。读取工具答复的模型可能被它带偏。所以只给智能体它的工作所需的工具。把会改变某些内容的工具设为等待。事后阅读的则是审计日志。
