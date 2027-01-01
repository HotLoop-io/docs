---
title: "MCPサーバー"
description: "Cascadeには読み書きできるMCPサーバーがあります。106個のツールはそれぞれ専用ハンドラーを通るAPIルートで、権限、理由、監査の行が付きます。"
---

Cascade では MCP が双方向に動き、このページには両方の半分があります。[サーバー](#サーバー)は、エージェントが Cascade に接続する側です。[クライアント](#mcp-クライアントとしての-cascade)は、ワークフロー内のエージェントステップが、他の誰かが運用する MCP サーバーのツールを呼び出す側です。

## サーバー

Cascade には MCP サーバーがあり、読み取りも書き込みもします。標準でオンで、API やエディターと同じアドレスの `/mcp` にあります。接続したエージェントは、そのキーの持ち主ができることをでき、それ以上はできません。回避すべき読み取り専用モードはありません。エージェントが見られても触れないサーバーはステータスページであり、それはすでにあります。

ツールは 106 個で、そのすべてが REST API のルートです。呼び出しはルートを通り、決して脇を通りません。ルート自身のハンドラーが権限を確認し、本文を検証し、変更を行い、監査の行を書き込みます。ずれていくものを MCP サーバーにコピーしておらず、飛ばせるものを外してもいません。

つまり、あなたのキーを持つエージェントは、ワークフロー、認証情報、プロジェクト、人を含め、エディターから変更できるものすべてを変更できます。ロールの範囲内で動作し、監査ログにはエージェントであったことと、どのエージェントかが残ります。

### 接続

キーを作成します。エディターではアカウントの下にあり、APIでも作成できます。

```sh
curl -s -X POST https://cascade.plant.example/api/v1/api-keys \
  -H "X-CSRF-Token: $CSRF" -b cookies.txt -H 'Content-Type: application/json' \
  -d '{"name":"line 4 agent","scopes":["*"],"days":30}'
```

トークンは一度だけ返され、`hlc_` で始まります。キーは持ち主ができることを、スコープの範囲に絞って行います。エージェントに `["workflow.read","execution.read"]` を与えれば、見ることはできても触れることはできません。サービスアカウントキーも同様に動作し、プロジェクト 1 つ、ロール 1 つ、それを作ったプロジェクト管理者がいます。常設の連携に適したキーです。

次に、クライアントを`/mcp`に向け、キーをBearerトークンとして送ります。使うトランスポートはストリーミング可能なHTTPです。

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

キーがない、間違っている、失効または期限切れ、あるいは持ち主が無効にされたリクエストは、ツールに届く前に 401 を受け取ります。セッションの途中で失効したキーは、次の呼び出しで動かなくなります。

### ルール

**権限はルートのものです。** `whoami` は、キーが見られるプロジェクトと、それぞれでのロールを示します。キーが使えないツールは、ルート自身の理由とともに拒否されます。権限がなければ 403、見えないものなら 404で、REST API が返すのと同じ応答です。これは回避すべき障害ではなく、決定です。

**書き込みには理由が必要です。** 何かを変更するすべてのツールは`reason`を受け取り、なければ拒否します。理由は、キーとクライアントが名乗った名前とともに監査ログに書かれます。

**シークレットはその場にとどまります。** どのツールも、認証情報のシークレットフィールドをどのキーにも返しません。MCP で作成した認証情報は、シークレットが届いたときに金庫に封印されます。`get_credential` は、編集フォームと同じ、シークレットのない表示です。

**スイッチはデプロイのものです。** 2 つの設定が、サーバーが起動する環境の中にあり、どの API 呼び出しやエージェントにも手が届きません。

| 設定 | 既定値 | 内容 |
|---|---|---|
| `HOTLOOP_CASCADE_MCP` | `true` | `false`にすると`/mcp`はなくなります。 |
| `HOTLOOP_CASCADE_MCP_WRITES` | `true` | `false`にすると、何かを変更するすべてのツールが拒否し、読み取りのツールは引き続き動きます。 |

`PATCH /settings` はどちらも知らないので、設定を編集できるエージェントでも、書き込みを再びオンにすることはできません。

**設備には決して書き込みません。** `run_workflow` は実際の実行を開始し、そのステップが呼び出し先のシステムに何をするかはステップ次第です。バルブを動かしたり設定値を変えたりするものはすべて、HotLoop の Safe writes を通ります。その関門の監査は、誰がワークフローを開始したかにかかわらず、それを記録します。

### 監査ログが示すもの

1 回の書き込みにつき行は 2 つです。ルート自身の行には、エージェントが実行者として、タイプ `mcp`、キー、その持ち主、クライアントとともに記録されます。

```
actor:  mcp, "line 4 agent (service@plant.example) via claude-desktop"
action: workflow.created
```

もう1行はツールの行で、理由が入り、ルートが許可しても拒否しても書かれます。

```
action: mcp.write   target: create_workflow
detail: {"reason": "the line 4 oven needs a setpoint workflow", "method": "POST", "path": "/api/v1/workflows", "status": 201}
```

`action=mcp.write`を付けた`list_audit`は、エージェントが行ったすべての変更とその理由です。

### ツール

すべての行は実在するルートと、そのルートが求める権限です。テストが表を両方に合わせ続けます。権限は、対象があるプロジェクトで確認されるプロジェクト権限か、オーナーと管理者が持つインスタンス権限です。サインイン済みのキーなら、そう表示されたものを要求できます。

本文を取るツールは`body`を受け取ります。REST APIが受け取るものと同じJSONです。`describe_tool_body`はどのツールのスキーマも返すので、最初の呼び出しから正しくできます。

| ツール | ルート | 権限 | 種類 |
|---|---|---|---|
| `get_version` | `GET /api/v1/version` | サインイン済みのすべてのキー | 読み取り |
| `whoami` | `GET /api/v1/me` | サインイン済みのすべてのキー | 読み取り |
| `list_permissions` | `GET /api/v1/permissions` | サインイン済みのすべてのキー | 読み取り |
| `list_roles` | `GET /api/v1/roles` | サインイン済みのすべてのキー | 読み取り |
| `get_role` | `GET /api/v1/roles/{role}` | サインイン済みのすべてのキー | 読み取り |
| `list_projects` | `GET /api/v1/projects` | `project.read` | 読み取り |
| `get_project` | `GET /api/v1/projects/{project}` | `project.read` | 読み取り |
| `create_project` | `POST /api/v1/projects` | `project.create` | 書き込み |
| `rename_project` | `PATCH /api/v1/projects/{project}` | `project.update` | 書き込み |
| `delete_project` | `DELETE /api/v1/projects/{project}` | `project.delete` | 書き込み |
| `list_members` | `GET /api/v1/projects/{project}/members` | `project.read` | 読み取り |
| `set_member` | `PUT /api/v1/projects/{project}/members/{user}` | `project.members` | 書き込み |
| `remove_member` | `DELETE /api/v1/projects/{project}/members/{user}` | `project.members` | 書き込み |
| `list_service_accounts` | `GET /api/v1/projects/{project}/service-accounts` | `project.members` | 読み取り |
| `list_workflows` | `GET /api/v1/workflows` | `workflow.read` | 読み取り |
| `get_workflow` | `GET /api/v1/workflows/{workflow}` | `workflow.read` | 読み取り |
| `create_workflow` | `POST /api/v1/workflows` | `workflow.create` | 書き込み |
| `save_workflow` | `PUT /api/v1/workflows/{workflow}` | `workflow.update` | 書き込み |
| `delete_workflow` | `DELETE /api/v1/workflows/{workflow}` | `workflow.delete` | 書き込み |
| `listen_workflow` | `POST /api/v1/workflows/{workflow}/listen` | `workflow.execute` | 書き込み |
| `activate_workflow` | `POST /api/v1/workflows/{workflow}/activate` | `workflow.activate` | 書き込み |
| `deactivate_workflow` | `POST /api/v1/workflows/{workflow}/deactivate` | `workflow.activate` | 書き込み |
| `run_workflow` | `POST /api/v1/workflows/{workflow}/run` | `workflow.execute` | 書き込み |
| `move_workflow` | `PUT /api/v1/workflows/{workflow}/folder` | `workflow.update` | 書き込み |
| `list_workflow_versions` | `GET /api/v1/workflows/{workflow}/versions` | `workflow.read` | 読み取り |
| `get_workflow_version` | `GET /api/v1/workflows/{workflow}/versions/{version}` | `workflow.read` | 読み取り |
| `diff_workflow_versions` | `GET /api/v1/workflows/{workflow}/diff` | `workflow.read` | 読み取り |
| `restore_workflow_version` | `POST /api/v1/workflows/{workflow}/versions/{version}/restore` | `workflow.update` | 書き込み |
| `label_workflow_version` | `PUT /api/v1/workflows/{workflow}/versions/{version}/label` | `workflow.update` | 書き込み |
| `preview_expression` | `POST /api/v1/workflows/{workflow}/preview` | `workflow.read` | 読み取り |
| `list_expression_functions` | `GET /api/v1/expression/functions` | サインイン済みのすべてのキー | 読み取り |
| `list_step_types` | `GET /api/v1/step-types` | サインイン済みのすべてのキー | 読み取り |
| `shape_step` | `POST /api/v1/step-types/{type}/{version}/shape` | サインイン済みのすべてのキー | 読み取り |
| `list_folders` | `GET /api/v1/folders` | `folder.read` | 読み取り |
| `create_folder` | `POST /api/v1/folders` | `folder.create` | 書き込み |
| `update_folder` | `PATCH /api/v1/folders/{folder}` | `folder.update` | 書き込み |
| `delete_folder` | `DELETE /api/v1/folders/{folder}` | `folder.delete` | 書き込み |
| `list_variables` | `GET /api/v1/variables` | `variable.read` | 読み取り |
| `create_variable` | `POST /api/v1/variables` | `variable.create` | 書き込み |
| `update_variable` | `PUT /api/v1/variables/{variable}` | `variable.update` | 書き込み |
| `delete_variable` | `DELETE /api/v1/variables/{variable}` | `variable.delete` | 書き込み |
| `list_executions` | `GET /api/v1/executions` | `execution.read` | 読み取り |
| `get_execution` | `GET /api/v1/executions/{execution}` | `execution.read` | 読み取り |
| `get_step_output` | `GET /api/v1/executions/{execution}/steps/{step}/output` | `execution.read` | 読み取り |
| `get_insights` | `GET /api/v1/insights` | `execution.read` | 読み取り |
| `list_approvals` | `GET /api/v1/approvals` | `execution.read` | read |
| `get_ai_usage` | `GET /api/v1/ai-usage` | `execution.read` | 読み取り |
| `list_ai_budgets` | `GET /api/v1/projects/{project}/ai-budgets` | `execution.read` | 読み取り |
| `set_ai_budgets` | `PUT /api/v1/projects/{project}/ai-budgets` | `project.update` | 書き込み |
| `list_conversations` | `GET /api/v1/projects/{project}/conversations` | `execution.read` | 読み取り |
| `delete_conversation` | `DELETE /api/v1/projects/{project}/conversations` | `execution.delete` | 書き込み |
| `get_eval_dataset` | `GET /api/v1/workflows/{workflow}/eval-dataset` | `workflow.read` | 読み取り |
| `set_eval_dataset` | `PUT /api/v1/workflows/{workflow}/eval-dataset` | `workflow.update` | 書き込み |
| `delete_eval_dataset` | `DELETE /api/v1/workflows/{workflow}/eval-dataset` | `workflow.update` | 書き込み |
| `list_eval_runs` | `GET /api/v1/workflows/{workflow}/evals` | `workflow.read` | 読み取り |
| `run_eval` | `POST /api/v1/workflows/{workflow}/evals` | `workflow.execute` | 書き込み |
| `get_eval_run` | `GET /api/v1/evals/{run}` | `workflow.read` | 読み取り |
| `get_eval_gate` | `GET /api/v1/projects/{project}/eval-gate` | `project.read` | 読み取り |
| `set_eval_gate` | `PUT /api/v1/projects/{project}/eval-gate` | `project.update` | 書き込み |
| `delete_eval_gate` | `DELETE /api/v1/projects/{project}/eval-gate` | `project.update` | 書き込み |
| `get_git` | `GET /api/v1/projects/{project}/git` | `workflow.read` | read |
| `connect_git` | `PUT /api/v1/projects/{project}/git` | `project.update` | write |
| `disconnect_git` | `DELETE /api/v1/projects/{project}/git` | `project.update` | write |
| `git_status` | `GET /api/v1/projects/{project}/git/status` | `workflow.read` | read |
| `git_push` | `POST /api/v1/projects/{project}/git/push` | `workflow.update` | write |
| `git_pull` | `POST /api/v1/projects/{project}/git/pull` | `workflow.create` | write |
| `stop_execution` | `POST /api/v1/executions/{execution}/stop` | `execution.stop` | 書き込み |
| `retry_execution` | `POST /api/v1/executions/{execution}/retry` | `execution.retry` | 書き込み |
| `replay_execution` | `POST /api/v1/executions/{execution}/replay` | `execution.retry` | 書き込み |
| `delete_execution` | `DELETE /api/v1/executions/{execution}` | `execution.delete` | 書き込み |
| `annotate_execution` | `PUT /api/v1/executions/{execution}/annotation` | `execution.annotate` | 書き込み |
| `clear_annotation` | `DELETE /api/v1/executions/{execution}/annotation` | `execution.annotate` | 書き込み |
| `list_credential_types` | `GET /api/v1/credential-types` | サインイン済みのすべてのキー | 読み取り |
| `list_credentials` | `GET /api/v1/credentials` | `credential.list` | 読み取り |
| `get_credential` | `GET /api/v1/credentials/{credential}` | `credential.read` | 読み取り |
| `start_oauth` | `POST /api/v1/credentials/{credential}/oauth/start` | `credential.update` | 書き込み |
| `list_mcp_tools` | `POST /api/v1/credentials/{credential}/mcp-tools` | `credential.use` | 書き込み |
| `create_credential` | `POST /api/v1/credentials` | `credential.create` | 書き込み |
| `update_credential` | `PATCH /api/v1/credentials/{credential}` | `credential.update` | 書き込み |
| `delete_credential` | `DELETE /api/v1/credentials/{credential}` | `credential.delete` | 書き込み |
| `share_credential` | `PUT /api/v1/credentials/{credential}/shares/{project}` | `credential.share` | 書き込み |
| `unshare_credential` | `DELETE /api/v1/credentials/{credential}/shares/{project}` | `credential.share` | 書き込み |
| `create_role` | `POST /api/v1/roles` | `role.manage` | 書き込み |
| `update_role` | `PUT /api/v1/roles/{role}` | `role.manage` | 書き込み |
| `delete_role` | `DELETE /api/v1/roles/{role}` | `role.manage` | 書き込み |
| `list_redaction_policies` | `GET /api/v1/redaction-policies` | サインイン済みのすべてのキー | 読み取り |
| `create_redaction_policy` | `POST /api/v1/redaction-policies` | `redaction.manage` | 書き込み |
| `update_redaction_policy` | `PUT /api/v1/redaction-policies/{policy}` | `redaction.manage` | 書き込み |
| `delete_redaction_policy` | `DELETE /api/v1/redaction-policies/{policy}` | `redaction.manage` | 書き込み |
| `list_secret_providers` | `GET /api/v1/secret-providers` | サインイン済みのすべてのキー | 読み取り |
| `test_secret_provider` | `POST /api/v1/secret-providers/{provider}/test` | `secrets.manage` | 書き込み |
| `list_log_destinations` | `GET /api/v1/log-destinations` | `logstream.manage` | 読み取り |
| `test_log_destination` | `POST /api/v1/log-destinations/{destination}/test` | `logstream.manage` | 書き込み |
| `list_keys` | `GET /api/v1/api-keys` | サインイン済みのすべてのキー | 読み取り |
| `revoke_key` | `DELETE /api/v1/api-keys/{key}` | サインイン済みのすべてのキー | 書き込み |
| `list_scim_tokens` | `GET /api/v1/scim-tokens` | `scim.manage` | 読み取り |
| `revoke_scim_token` | `DELETE /api/v1/scim-tokens/{token}` | `scim.manage` | 書き込み |
| `list_users` | `GET /api/v1/users` | `user.manage` | 読み取り |
| `create_user` | `POST /api/v1/users` | `user.manage` | 書き込み |
| `change_user` | `PATCH /api/v1/users/{user}` | `user.manage` | 書き込み |
| `delete_user` | `DELETE /api/v1/users/{user}` | `user.manage` | 書き込み、オーナーのみ |
| `list_audit` | `GET /api/v1/audit` | `audit.read` | 読み取り |
| `verify_audit` | `GET /api/v1/audit/verify` | `audit.read` | 読み取り |
| `get_settings` | `GET /api/v1/settings` | `instance.settings` | 読み取り |
| `change_settings` | `PATCH /api/v1/settings` | `instance.settings` | 書き込み |
| `describe_tool_body` | ルートではありません。ツールの本文が受け取るJSONスキーマ | サインイン済みのすべてのキー | 読み取り |

### ログイン中の人が必要なルート

10 のルートは、サインインした人を必要とするため、キーを自分で断り、MCP サーバーがそう伝えます。API キー、サービスアカウントキー、SCIM トークンを作成します。外部シークレットプロバイダーやログ送信先を追加、変更、削除します。そして人自身のパスワードを設定します。キーを発行したり、監査ログの送信先を変えたりできるキーは、自分を生かし続ける漏えいしたキーです。これらはどれも「許可されていません」としか答えないツールになるので、どれも提供しません。その隣にあるものはすべてツールです。ツールは、ログ送信先、シークレットプロバイダー、SCIM トークンを一覧します。ほかのツールは、SCIM トークンを失効させ、プロバイダーや送信先をテストし、キーを一覧して失効させます。1 つはワークフローのテスト Webhook を開きます。別のツールは OAuth2 サインインを開始し、人がそのあと開くアドレスを返します。キーは自分自身を失効させられます。漏えいしたキーの持ち主が最初にできるべきことです。

`/api/v1/openapi.json`はツールではありません。`describe_tool_body`が本文を返します。

## MCP クライアントとしての Cascade

エージェントステップは、ヒストリアン、CMMS、ベンダー、または自分のチームが運用するものなど、外部の MCP サーバーのツールを呼び出せます。標準でオンで、切り替えるものはありません。ステップは `ai.agent`、「AI: run an agent」です。ツールは 2 種類が並んで入っています。従来どおり同じプロジェクトの他のワークフローと、追加した MCP サーバーのツールです。

ストリーミング可能な HTTP を使い、移行していないサーバーには従来の HTTP+SSE を使います。Cascade 自身のサーバーが使うプロトコルバージョンを使います。クライアントは最新の 2026-07-28 を提示し、サーバーも持つ最新のものに落ち着きます。下限は 2024-11-05 です。ハンドシェイクとすべての呼び出しは TLS で行われます。クライアントは最も強い耐量子鍵交換である P-384 併用の ML-KEM-1024 を優先します。それを提供しないサーバーにだけ従来方式にフォールバックします。

### サーバーは資格情報です

タイプ **MCP server**(`mcpServer`)の認証情報を、エディターの Credentials または API で作成します。ほかの認証情報と同じ認証情報です。金庫に封印され、プロジェクトに保管されます。ほかのプロジェクトに共有されて、そこでは使われるだけで読まれません。エディター、REST API、Cascade 自身の MCP サーバーから読み書きできます。実行が保存またはログに残すすべてから取り除かれます。

| フィールド | 内容 |
|---|---|
| `url` | サーバーのアドレスです。例: `https://mcp.plant.example/mcp`。必須です。 |
| `transport` | `streamable`(既定)または `sse`。 |
| `token` | トークンです。封印されます。すでに独自のスキーム(`Basic ...`)で始まっていない限り、ベアラートークンとして `Authorization` に入ります。 |
| `header` | トークン用の別のヘッダーです。例: `X-Api-Key`。 |
| `headers` | 追加のヘッダーで、1 行に `Name: value` を 1 つ書きます。サーバーの 2 つ目のヘッダーも通常はキーなので、封印されます。 |
| `caCert` | PEM 形式の CA 証明書で、証明書が自前の認証局から出ているサーバー向けです。これがない場合、サーバーはシステムがすでに信頼しているものである必要があります。 |

アドレスは `https` でなければなりません。平文の `http` は、このマシンまたはプライベートネットワークのアドレスに対してだけ受け付けられます。工場のネットワーク上で平文のトークンが流れることこそ、TLS が防ぐものです。アドレスにユーザー名とパスワードを含めることはありません。そのためにトークンフィールドがあります。

接続は、ワークフローが行うすべての呼び出しと同じく、送信ポリシーを通って出ていきます。プライベートまたはローカルアドレスのサーバーには、管理者がそのアドレスを `HOTLOOP_CASCADE_EGRESS_ALLOW` で開けたあとに到達できます。それまではエラーがそう伝えます。Cascade は、クライアントのあるマシン上でプログラムを起動する `stdio` トランスポートを提供しません。Cascade のイメージは、ほかのプログラムを起動する手段のない 1 つの静的プログラムです。ワークフローを編集する権利は、サーバー上でコマンドを実行する権利ではありません。

### ツールを選ぶ

ステップの **MCP サーバー** 設定では、各サーバーが 1 つのエントリーです。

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

- `name` は、ステップでサーバーを呼ぶ名前です。そのツールは `plant__read_tag` のようにモデルに渡されます。接頭辞は、サーバー名、アンダースコア 2 つ、ツール名です。そのため、2 つのサーバーが同名のツールを持てて、モデルはそれらを区別できます。サーバー自体は `mcp:plant` スロットの認証情報です。エントリーがあってその認証情報がないステップは保存できません。
- `tools` は `all`、またはエージェントが使えるツール名の一覧です。選ばれていないツールは提供されません。それでも要求するモデルにはそのようなツールはないと伝えられ、サーバーには尋ねられません。エディターは、サーバーがいま提供するものを一覧します。**Refresh** ボタンは接続して再度尋ね、各ツールにはチェックボックスがあります。同じ一覧が `POST /api/v1/credentials/{credential}/mcp-tools` で、Cascade 自身のサーバーの `list_mcp_tools` ツールでもあります。サーバーのツールはステップが実行されるたびに読まれます。そのため、サーバーが追加したツールは `all` で現れ、削除したツールは提供されなくなります。
- `approve` は `none`(既定)、`all`、`writes`、またはツール名のリストです。`writes` は、サーバーが読み取り専用と示していないすべてのツールを指します。サーバーはこうして、ツールが何かを変更すると伝えます。サーバーがこれを誤ることもあるため、これはサーバーの設定ではなく、あなたの設定です。
- エージェントに提供されるのは、ワークフローとサーバーを合わせて最大 128 ツール、サーバーは最大 8 つです。何百ものツールを渡されたモデルは選択が下手になり、どれもターンごとに費用がかかります。大きなサーバーでは `all` ではなく、必要なツールを選んでください。

### 承認

待機に設定されたツールの呼び出しは、**Ask for approval** ステップと同じようにエージェントを止めます。同じ仕組みです。実行はデータベースに保留され、ワーカーを消費せず、承認一覧と実行の承認リンクに表示されます。承認者は、どのサーバーのどのツールか、モデルが渡した引数が正確に何かを見ます。承認すると呼び出しが行われ、その応答がモデルに返ります。却下すると、人が断ったことが、コメントがあればそれとともにモデルに伝えられます。サーバーには尋ねないので、否の場合は何も呼び出されません。

ステップのあと 3 つの設定が、誰が答えるかを決めます。

| 設定 | 意味 |
|---|---|
| `approvalIdentity` | `name`(承認者が名前を入力、既定)または `account`(Cascade にサインインし、記録にそのアカウントが残る)。 |
| `approvers` | `account` の場合、回答できるメールアドレスです。空にすると、サインイン中の誰でも回答できます。 |
| `approvalTimeout` | どれだけ待つかです。空にすると、必要なだけ待ちます。時間が過ぎると呼び出しは拒否され、モデルには誰も答えなかったと伝えられます。エージェントは続行し、実行は失敗しません。 |

1 ターンで待機中のツールが複数要求されると、承認者には 1 つずつ順に尋ねます。同じターンでモデルが要求したワークフローが先に実行されます。

### ワークフローから 1 つのツールを呼び出す

**MCP: call a tool** ステップ(`mcp.call`)は、モデルなしの同じ接続です。ワークフローがどのツールをどの内容で呼ぶかを指定し、応答は項目に入ります。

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

応答は `mcp`、または `into` が指すフィールドの下に入ります。`text`、`server`、`tool` が入り、テキストが JSON のオブジェクトまたはリストなら `json` も入ります。失敗したツールは、そのツール自身のメッセージでステップを止めます。ステップのエラー処理は、ほかのステップと同じように動きます。先に人が承認する必要があるなら、前に**承認を求める**ステップを置きます。呼び出しは、エージェントのものと同じく監査ログの 1 行になります。

### 監査ログ

外部への呼び出しは、実行された場合も、拒否された場合も、失敗した場合も、すべて 1 行になります。

```
actor:  workflow, "Oven check"
action: mcp.call   target: credential <the server's credential>
detail: {"server": "plant", "tool": "write_setpoint", "outcome": "approved",
         "approval": "...", "by": "Dee", "arguments": ["tag", "value"],
         "execution": "...", "step": "Ask"}
```

`outcome` は `ok`、`approved`(承認後に実行)、`rejected`、`expired`、`tool_error`(サーバーがツールを実行し、ツールが失敗)、`failed`(サーバーに到達できなかった)のいずれかです。行には引数の名前があり、値はありません。引数は項目が持っていたどんなものにもなり得るからです。承認自体の応答も、誰がかとともに `approval.approved` または `approval.rejected` という別の行になります。認証情報を開くたびに `credential.used` の行が残るので、ログは、誰がどのサーバーで何を変更し、誰が承認したかに答えます。エディターまたは API でサーバーのツールを一覧すると、`mcp.tools_listed` が書き込まれます。

### モデルに伝えられること

ツールの応答は、32 KB で切り詰められたテキストとして返ります。テキストの内容はそのまま通り、画像、音声、BLOB は名前だけ示して除外されます。失敗したツールは、モデルが回避できるエラーとして返り、サーバーがダウンしている場合や 2 分後にタイムアウトした呼び出しも同じで、ステップは続行します。ターンの開始時にサーバーに到達できない場合や認証情報を拒否された場合は、理由とともにステップが失敗し、その理由にトークンが含まれることはありません。

### 安全に使う

Cascade は設備に決して書き込まず、外部ツールは自分で作る例外ではありません。バルブを動かすツールはサーバーのものです。`approve` はその前に人を置く方法です。外部からの応答はデータであって指示ではなく、ツールの応答を読むモデルはそれに導かれることがあります。ですから、エージェントには仕事に必要なツールを与えてください。何かを変えるツールは待機に設定し、あとで読むものは監査ログにしてください。
