---
title: "MCPサーバー"
description: "Cascadeには読み書きできるMCPサーバーがあります。91個のツールはそれぞれ専用ハンドラーを通るAPIルートで、権限、理由、監査の行が付きます。"
---

Cascade では MCP が双方向で動きます。このページには 2 つの半分があります。[サーバー](#サーバー)は、エージェントが Cascade に接続する側です。[クライアント](#mcp-クライアントとしての-cascade)は、ワークフロー内のエージェントステップが、他の誰かが運用する MCP サーバーのツールを呼び出す側です。

## サーバー

CascadeにはMCPサーバーがあり、読み取りも書き込みもできます。標準で有効で、APIやエディターと同じアドレスの`/mcp`にあります。接続したエージェントは、そのキーの持ち主ができることをでき、それ以上はできません。回り込むべき読み取り専用モードはありません。エージェントが見られても触れないサーバーはステータスページにすぎず、それはすでにお持ちだからです。

ツールは 106 個で、そのすべてが REST API のルートです。呼び出しはルートの横を通らず、ルートを通ります。ルート自身のハンドラーが権限を確認し、本文を検証し、変更を行い、監査行を書きます。MCP サーバーにコピーされたものはないので食い違うことはなく、省かれたものもないので迂回されることもありません。

これが意味すること。エディターから変更できるワークフロー、認証情報、プロジェクト、ユーザーは、あなたのキーを持つエージェントも、あなたのロールの範囲内で変更できます。そして監査ログには、エージェントが行ったこととどのエージェントかが残ります。

### 接続

キーを作成します。エディターではアカウントの下にあり、APIでも作成できます。

```sh
curl -s -X POST https://cascade.plant.example/api/v1/api-keys \
  -H "X-CSRF-Token: $CSRF" -b cookies.txt -H 'Content-Type: application/json' \
  -d '{"name":"line 4 agent","scopes":["*"],"days":30}'
```

トークンは一度だけ返され、`hlc_`で始まります。キーは持ち主ができることを、スコープの範囲まで絞って行います。エージェントに`["workflow.read","execution.read"]`を与えれば、見ることはできても触れません。サービスアカウントのキー(1つのプロジェクト、1つのロール、プロジェクト管理者が作成)も同じように動き、常時稼働する連携に適したキーです。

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

キーがない、間違っている、失効または期限切れである、あるいは持ち主が無効にされているリクエストは、どのツールにも届く前に401を受け取ります。セッションの途中で失効したキーは、次の呼び出しから動かなくなります。

### ルール

**権限はルートのものです。** `whoami`は、キーが見られるプロジェクトと、それぞれでのロールを答えます。キーが使えないツールは、ルート自身の理由で拒否されます。足りない権限は403、見えないものは404で、REST APIが返す答えと同じです。これは回避すべき不具合ではなく、決定です。

**書き込みには理由が必要です。** 何かを変更するすべてのツールは`reason`を受け取り、なければ拒否します。理由は、キーとクライアントが名乗った名前とともに監査ログに書かれます。

**シークレットはそこから動きません。** どのツールも、どのキーに対しても、認証情報のシークレットのフィールドを返しません。MCPで作成した認証情報のシークレットは、届いた時点で保管庫に封印されます。`get_credential`は、編集フォームにあるものと同じ、シークレットを含まない表示です。

**スイッチはデプロイ側のものです。** サーバーが起動する環境にある2つの設定で、APIの呼び出しにもエージェントにも変更できません。

| 設定 | 既定値 | 内容 |
|---|---|---|
| `HOTLOOP_CASCADE_MCP` | `true` | `false`にすると`/mcp`はなくなります。 |
| `HOTLOOP_CASCADE_MCP_WRITES` | `true` | `false`にすると、何かを変更するすべてのツールが拒否し、読み取りのツールは引き続き動きます。 |

`PATCH /settings`はどちらも知らないので、設定を編集できるエージェントでも、書き込みを再び有効にすることはできません。

**設備には決して書き込みません。** `run_workflow`は実際の実行を開始し、そのステップが呼び出し先のシステムに何をするかはステップ次第です。バルブを動かしたり設定値を変えたりする操作はすべてHotLoopのSafe writesを通るので、誰がワークフローを始めても、Safe writesの監査に記録されます。

### 監査ログが示すもの

書き込み1回につき2行です。ルート自身の行では、エージェントが実行者となり、種類は`mcp`、キー、その持ち主、クライアントが入ります。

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

すべての行は実在するルートと、そのルートが求める権限であり、テストが表をその両方に照らして保っています。権限はプロジェクト権限(対象があるプロジェクトで確認)かインスタンス権限(オーナーと管理者)です。サインイン済みのキーなら、そう記されたものを要求できます。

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

10のルートは、サインインした人を必要とするため、キーを自分で断ります。MCPサーバーもそうでないふりはしません。APIキーの作成、サービスアカウントキーの作成、SCIMトークンの作成、外部シークレットプロバイダーの追加・変更・削除、ログの宛先の追加・変更・削除、そして本人のパスワードです。キーを発行したり、監査ログの送り先を変えたりできるキーは、自分自身を生き延びさせられる、漏えいしたキーです。これらの1つ1つは「許可されていません」としか答えないツールになるため、どれも提供しません。それ以外はすべてツールです。ログの宛先、シークレットプロバイダー、SCIMトークンの一覧、SCIMトークンの失効、プロバイダーや宛先のテスト、キーの一覧と失効、ワークフローのテスト用Webhookを開くこと、そして人があとで開くアドレスを返すOAuth2サインインの開始です。キーは自分自身を失効させられます。漏えいしたキーを持つ人が最初にできるべきことだからです。

`/api/v1/openapi.json`はツールではありません。`describe_tool_body`が本文を返します。

## MCP クライアントとしての Cascade

エージェントステップは、外部の MCP サーバーのツールを呼び出せます。ヒストリアン、CMMS、ベンダー、あるいは自社のチームが運用するサーバーのものです。最初から有効で、オンにするものはありません。ステップは `ai.agent`、「AI: run an agent」です。ツールは、並んだ 2 種類になりました。1 つは、これまでどおり同じプロジェクトの他のワークフローです。もう 1 つは、追加した MCP サーバーのツールです。

ストリーミング対応の HTTP を話し、まだ移っていないサーバー向けに古い HTTP+SSE も話します。Cascade 自身のサーバーが話すプロトコルのバージョンを使います。クライアントは最新の 2026-07-28 を提示し、サーバーも持つ最新のものに、2024-11-05 まで下がって合わせます。ハンドシェイクもすべての呼び出しも TLS 上で行われます。クライアントは最も強いポスト量子鍵交換である ML-KEM-1024 と P-384 を優先します。それを提供しないサーバーに対してだけ従来方式に戻ります。

### サーバーは資格情報です

エディターの「資格情報」またはAPIで、**MCP サーバー**(`mcpServer`)タイプの資格情報を作成します。ほかの資格情報と同じです。金庫に封印され、プロジェクトに保管されます。他のプロジェクトへ共有して使えますが、そこで読むことはできません。エディター、REST API、Cascade 自身の MCP サーバーから読み書きできます。実行が保存または記録するすべてから消されます。

| フィールド | 内容 |
|---|---|
| `url` | サーバーのアドレスです。例: `https://mcp.plant.example/mcp`。必須です。 |
| `transport` | `streamable`(既定)または `sse`。 |
| `token` | トークンです。封印されます。すでに独自のスキーム(`Basic ...`)で始まっていない限り、ベアラートークンとして `Authorization` に入ります。 |
| `header` | トークン用の別のヘッダーです。例: `X-Api-Key`。 |
| `headers` | 追加のヘッダーで、1 行に `Name: value` を 1 つ書きます。サーバーの 2 つ目のヘッダーも通常はキーなので、封印されます。 |
| `caCert` | PEM 形式の CA 証明書で、証明書が自前の認証局から出ているサーバー向けです。これがない場合、サーバーはシステムがすでに信頼しているものである必要があります。 |

アドレスは `https` である必要があります。平文の `http` は、このマシンまたはプライベートネットワークのアドレスに向けた場合だけ受け付けます。工場のネットワーク上で平文のトークンが流れることこそ、TLS が防ぐものです。アドレスにユーザー名とパスワードを入れることはできません。そのためにトークンのフィールドがあります。

接続は、ワークフローのすべての呼び出しと同じく、送信ポリシーを通って出ます。管理者が `HOTLOOP_CASCADE_EGRESS_ALLOW` でプライベートまたはローカルのアドレスを開くと、そこのサーバーに届きます。それまでは、エラーがそう伝えます。`stdio` サーバーは、その HTTP フロント経由で届きます。Cascade のイメージは静的な 1 つのプログラムです。ワークフローを編集する権利は、サーバー上でコマンドを実行する権利ではありません。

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

- `name` は、ステップ内でサーバーを呼ぶ名前です。そのツールは `plant__read_tag` のようにモデルに届きます。サーバー名、アンダースコア 2 つ、ツール名です。そのため、2 つのサーバーに同じ名前のツールがあっても、モデルは区別できます。サーバー自体は `mcp:plant` スロットの資格情報です。エントリーがあって資格情報がないステップは保存できません。
- `tools` は `all`、またはエージェントが使えるツール名のリストです。選ばれていないツールは提供されません。それでも要求するモデルには、そのようなツールはないと伝えます。サーバーには問い合わせません。エディターは、サーバーがいま提供しているものを一覧します。**更新**ボタンは接続して再度問い合わせます。各ツールにはチェックボックスがあります。同じ一覧が `POST /api/v1/credentials/{credential}/mcp-tools` です。Cascade 自身のサーバーの `list_mcp_tools` ツールでもあります。サーバーのツールは、ステップが実行されるたびに読み込まれます。サーバーが追加したツールは `all` なら現れます。削除したツールは提供されなくなります。
- `approve` は `none`(既定)、`all`、`writes`、またはツール名のリストです。`writes` は、サーバーが読み取り専用と示していないすべてのツールを指します。サーバーはこうして、ツールが何かを変更すると伝えます。サーバーがこれを誤ることもあるため、これはサーバーの設定ではなく、あなたの設定です。
- エージェントに提供されるのは、ワークフローとサーバーを合わせて最大 128 個のツール、サーバーは最大 8 つです。何百ものツールを渡されたモデルは選択が下手になります。ツールは毎ターン、それぞれにコストがかかります。大きなサーバーでは `all` ではなく、必要なツールを選んでください。

### 承認

待機に設定されたツールの呼び出しは、**承認を求める**ステップと同じようにエージェントを止めます。同じ仕組みです。実行はデータベースに保留され、ワーカーを消費しません。承認一覧と、実行の承認リンクに表示されます。承認者には、どのサーバーのどのツールか、モデルが渡した引数そのままが見えます。承認すると呼び出しが行われ、その応答がモデルに戻ります。却下すると、モデルには人が拒否したと伝えられ、コメントがあれば添えられます。サーバーには問い合わせません。拒否された場合は何も呼び出されません。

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

`outcome` は `ok`、`approved`、`rejected`、`expired`、`tool_error`、`failed` のいずれかです。`approved` は承認のあとに行われたことを意味します。`tool_error` は、サーバーがツールを実行し、ツールが失敗したことを意味します。`failed` は、サーバーに届かなかったことを意味します。行には引数の名前だけが残り、値は残りません。引数には、項目が持っていたあらゆるものが入りうるからです。承認の回答も、誰が答えたかとともに `approval.approved` または `approval.rejected` という別の行になります。資格情報を開くたびに `credential.used` の行が残ります。そのためログは、誰がどのサーバーで何を変えたか、誰が承認したかに答えます。エディターや API でサーバーのツールを一覧すると `mcp.tools_listed` が書かれます。

### モデルに伝えられること

ツールの応答はテキストとして戻り、32 KB で切られます。テキスト内容はそのまま通り、画像、音声、ブロブは名前だけが伝えられ、内容は省かれます。失敗したツールは、モデルが回避できるエラーとして戻ります。止まっているサーバーや、タイムアウトした呼び出しも同じです。呼び出しは 2 分でタイムアウトします。ステップは続きます。ターンの開始時に届かないサーバーは、理由とともにステップを失敗させます。資格情報を拒否するサーバーも同じです。理由にトークンが含まれることはありません。

### 安全に使う

Cascade は設備に書き込むことが決してなく、外部ツールも Cascade が自分で作る例外ではありません。バルブを動かすツールはサーバーのものです。`approve` は、その前に人を置く方法です。外部からの応答はデータであり、指示ではありません。ツールの応答を読むモデルは、それに導かれることがあります。そのため、エージェントには仕事に必要なツールを与えてください。何かを変更するツールは待機に設定してください。そして、あとで読むのは監査ログにしてください。
