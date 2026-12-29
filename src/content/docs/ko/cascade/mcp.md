---
title: "MCP 서버"
description: "Cascade에는 읽고 쓰는 MCP 서버가 있습니다. 91개 도구는 각각 자체 핸들러를 거치는 API 경로이며 권한, 사유, 감사 행이 함께합니다."
---

Cascade에서 MCP는 양방향으로 동작합니다. 이 페이지에는 두 부분이 있습니다. [서버](#서버)는 에이전트가 Cascade에 연결하는 곳입니다. [클라이언트](#mcp-클라이언트로서의-cascade)는 워크플로 안의 에이전트 단계가 다른 사람이 운영하는 MCP 서버의 도구를 호출하는 곳입니다.

## 서버

Cascade에는 MCP 서버가 있으며, 읽기와 쓰기를 모두 합니다. 기본으로 켜져 있고 API, 편집기와 같은 주소의 `/mcp`에 있으며, 여기에 연결한 에이전트는 키를 가진 사람이 할 수 있는 일을 할 수 있고 그 이상은 할 수 없습니다. 돌아가야 할 읽기 전용 모드는 없습니다. 에이전트가 볼 수만 있고 손댈 수 없는 서버는 상태 페이지이고, 상태 페이지는 이미 있기 때문입니다.

도구는 106개이며, 모두 REST API의 경로입니다. 호출은 경로 옆으로 가지 않고 경로를 통과합니다. 경로 자체의 핸들러가 권한을 확인하고, 본문을 검증하고, 변경을 수행하고, 감사 행을 씁니다. MCP 서버에 복사된 것이 없어 어긋날 일이 없고, 우회하도록 빠진 것도 없습니다.

이것이 의미하는 바는 다음과 같습니다. 편집기에서 바꿀 수 있는 워크플로, 자격 증명, 프로젝트, 사용자는 당신의 키를 가진 에이전트도 당신 역할의 한도 안에서 바꿀 수 있으며, 감사 로그에는 에이전트가 했다는 사실과 어느 에이전트인지가 남습니다.

### 연결

키를 만드세요. 편집기에서는 계정 아래에 있으며, API로도 만들 수 있습니다.

```sh
curl -s -X POST https://cascade.plant.example/api/v1/api-keys \
  -H "X-CSRF-Token: $CSRF" -b cookies.txt -H 'Content-Type: application/json' \
  -d '{"name":"line 4 agent","scopes":["*"],"days":30}'
```

토큰은 한 번만 반환되며 `hlc_`로 시작합니다. 키는 소유자가 할 수 있는 일을 하되 스코프만큼으로 줄어듭니다. 에이전트에 `["workflow.read","execution.read"]`를 주면 볼 수만 있고 손댈 수는 없습니다. 서비스 계정 키(프로젝트 하나, 역할 하나, 프로젝트 관리자가 만듦)도 똑같이 동작하며, 상시 연동에 알맞은 키입니다.

그런 다음 클라이언트가 `/mcp`를 가리키게 하고 키를 bearer 토큰으로 보냅니다. 사용하는 전송 방식은 스트리밍 가능한 HTTP입니다.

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

키가 없거나, 틀리거나, 폐기되었거나 만료되었거나, 소유자가 비활성화된 요청은 도구에 닿기 전에 401을 받으며, 세션 도중에 폐기된 키는 다음 호출부터 동작하지 않습니다.

### 규칙

**권한은 경로의 것입니다.** `whoami`는 키가 볼 수 있는 프로젝트와 각각에서의 역할을 알려 줍니다. 키가 쓸 수 없는 도구는 경로 자체의 사유로 거부됩니다. 없는 권한은 403, 볼 수 없는 것은 404이며, REST API가 주는 답과 같습니다. 이것은 결정이지 돌아가야 할 결함이 아닙니다.

**쓰기에는 사유가 필요합니다.** 무언가를 바꾸는 모든 도구는 `reason`을 받으며, 없으면 거부합니다. 사유는 키와 클라이언트가 스스로 붙인 이름과 함께 감사 로그에 기록됩니다.

**시크릿은 제자리에 있습니다.** 어떤 도구도, 어떤 키에도 자격 증명의 시크릿 필드를 반환하지 않으며, MCP로 만든 자격 증명은 시크릿이 도착하는 즉시 보관함에 봉인됩니다. `get_credential`은 편집 양식과 같은 시크릿 없는 보기입니다.

**스위치는 배포 쪽의 것입니다.** 서버가 시작되는 환경의 설정 두 가지이며, API 호출이나 에이전트로는 바꿀 수 없습니다.

| 설정 | 기본값 | 하는 일 |
|---|---|---|
| `HOTLOOP_CASCADE_MCP` | `true` | `false`이면 `/mcp`가 없습니다. |
| `HOTLOOP_CASCADE_MCP_WRITES` | `true` | `false`이면 무언가를 바꾸는 모든 도구가 거부하고, 읽는 도구는 계속 동작합니다. |

`PATCH /settings`는 둘 다 알지 못하므로, 설정을 편집할 수 있는 에이전트도 쓰기를 다시 켤 수 없습니다.

**설비에는 절대 쓰지 않습니다.** `run_workflow`는 실제 실행을 시작하며, 그 단계들이 호출하는 시스템에 무엇을 하는지는 단계에 달려 있습니다. 밸브를 움직이거나 설정값을 바꾸는 모든 동작은 HotLoop의 Safe writes를 거치므로, 누가 워크플로를 시작했든 Safe writes의 감사가 볼 수 있습니다.

### 감사 로그가 말해 주는 것

쓰기 하나에 행이 둘입니다. 경로 자체의 행은 에이전트를 행위자로 하며, 유형 `mcp`, 키, 키의 소유자, 클라이언트가 들어 있습니다.

```
actor:  mcp, "line 4 agent (service@plant.example) via claude-desktop"
action: workflow.created
```

그리고 도구의 행이 하나 있으며, 사유가 들어 있습니다. 경로가 허용했든 거부했든 기록됩니다.

```
action: mcp.write   target: create_workflow
detail: {"reason": "the line 4 oven needs a setpoint workflow", "method": "POST", "path": "/api/v1/workflows", "status": 201}
```

`action=mcp.write`로 `list_audit`를 호출하면 에이전트가 한 모든 변경과 그 이유를 볼 수 있습니다.

### 도구

모든 행은 실제 경로와 그 경로가 요구하는 권한이며, 테스트가 표를 둘 다에 맞춰 유지합니다. 권한은 프로젝트 권한(그 항목이 속한 프로젝트에서 확인)이거나 인스턴스 권한(소유자와 관리자)입니다. 로그인한 모든 키는 그렇게 표시된 것을 요청할 수 있습니다.

본문이 있는 도구는 `body`를 받으며, REST API가 받는 것과 같은 JSON입니다. `describe_tool_body`가 모든 도구의 스키마를 알려 주므로 첫 호출부터 올바르게 할 수 있습니다.

| 도구 | 경로 | 권한 | 종류 |
|---|---|---|---|
| `get_version` | `GET /api/v1/version` | 로그인한 모든 키 | 읽기 |
| `whoami` | `GET /api/v1/me` | 로그인한 모든 키 | 읽기 |
| `list_permissions` | `GET /api/v1/permissions` | 로그인한 모든 키 | 읽기 |
| `list_roles` | `GET /api/v1/roles` | 로그인한 모든 키 | 읽기 |
| `get_role` | `GET /api/v1/roles/{role}` | 로그인한 모든 키 | 읽기 |
| `list_projects` | `GET /api/v1/projects` | `project.read` | 읽기 |
| `get_project` | `GET /api/v1/projects/{project}` | `project.read` | 읽기 |
| `create_project` | `POST /api/v1/projects` | `project.create` | 쓰기 |
| `rename_project` | `PATCH /api/v1/projects/{project}` | `project.update` | 쓰기 |
| `delete_project` | `DELETE /api/v1/projects/{project}` | `project.delete` | 쓰기 |
| `list_members` | `GET /api/v1/projects/{project}/members` | `project.read` | 읽기 |
| `set_member` | `PUT /api/v1/projects/{project}/members/{user}` | `project.members` | 쓰기 |
| `remove_member` | `DELETE /api/v1/projects/{project}/members/{user}` | `project.members` | 쓰기 |
| `list_service_accounts` | `GET /api/v1/projects/{project}/service-accounts` | `project.members` | 읽기 |
| `list_workflows` | `GET /api/v1/workflows` | `workflow.read` | 읽기 |
| `get_workflow` | `GET /api/v1/workflows/{workflow}` | `workflow.read` | 읽기 |
| `create_workflow` | `POST /api/v1/workflows` | `workflow.create` | 쓰기 |
| `save_workflow` | `PUT /api/v1/workflows/{workflow}` | `workflow.update` | 쓰기 |
| `delete_workflow` | `DELETE /api/v1/workflows/{workflow}` | `workflow.delete` | 쓰기 |
| `listen_workflow` | `POST /api/v1/workflows/{workflow}/listen` | `workflow.execute` | 쓰기 |
| `activate_workflow` | `POST /api/v1/workflows/{workflow}/activate` | `workflow.activate` | 쓰기 |
| `deactivate_workflow` | `POST /api/v1/workflows/{workflow}/deactivate` | `workflow.activate` | 쓰기 |
| `run_workflow` | `POST /api/v1/workflows/{workflow}/run` | `workflow.execute` | 쓰기 |
| `move_workflow` | `PUT /api/v1/workflows/{workflow}/folder` | `workflow.update` | 쓰기 |
| `list_workflow_versions` | `GET /api/v1/workflows/{workflow}/versions` | `workflow.read` | 읽기 |
| `get_workflow_version` | `GET /api/v1/workflows/{workflow}/versions/{version}` | `workflow.read` | 읽기 |
| `diff_workflow_versions` | `GET /api/v1/workflows/{workflow}/diff` | `workflow.read` | 읽기 |
| `restore_workflow_version` | `POST /api/v1/workflows/{workflow}/versions/{version}/restore` | `workflow.update` | 쓰기 |
| `label_workflow_version` | `PUT /api/v1/workflows/{workflow}/versions/{version}/label` | `workflow.update` | 쓰기 |
| `preview_expression` | `POST /api/v1/workflows/{workflow}/preview` | `workflow.read` | 읽기 |
| `list_expression_functions` | `GET /api/v1/expression/functions` | 로그인한 모든 키 | 읽기 |
| `list_step_types` | `GET /api/v1/step-types` | 로그인한 모든 키 | 읽기 |
| `shape_step` | `POST /api/v1/step-types/{type}/{version}/shape` | 로그인한 모든 키 | 읽기 |
| `list_folders` | `GET /api/v1/folders` | `folder.read` | 읽기 |
| `create_folder` | `POST /api/v1/folders` | `folder.create` | 쓰기 |
| `update_folder` | `PATCH /api/v1/folders/{folder}` | `folder.update` | 쓰기 |
| `delete_folder` | `DELETE /api/v1/folders/{folder}` | `folder.delete` | 쓰기 |
| `list_variables` | `GET /api/v1/variables` | `variable.read` | 읽기 |
| `create_variable` | `POST /api/v1/variables` | `variable.create` | 쓰기 |
| `update_variable` | `PUT /api/v1/variables/{variable}` | `variable.update` | 쓰기 |
| `delete_variable` | `DELETE /api/v1/variables/{variable}` | `variable.delete` | 쓰기 |
| `list_executions` | `GET /api/v1/executions` | `execution.read` | 읽기 |
| `get_execution` | `GET /api/v1/executions/{execution}` | `execution.read` | 읽기 |
| `get_step_output` | `GET /api/v1/executions/{execution}/steps/{step}/output` | `execution.read` | 읽기 |
| `get_insights` | `GET /api/v1/insights` | `execution.read` | 읽기 |
| `list_approvals` | `GET /api/v1/approvals` | `execution.read` | read |
| `get_ai_usage` | `GET /api/v1/ai-usage` | `execution.read` | 읽기 |
| `list_ai_budgets` | `GET /api/v1/projects/{project}/ai-budgets` | `execution.read` | 읽기 |
| `set_ai_budgets` | `PUT /api/v1/projects/{project}/ai-budgets` | `project.update` | 쓰기 |
| `list_conversations` | `GET /api/v1/projects/{project}/conversations` | `execution.read` | 읽기 |
| `delete_conversation` | `DELETE /api/v1/projects/{project}/conversations` | `execution.delete` | 쓰기 |
| `get_eval_dataset` | `GET /api/v1/workflows/{workflow}/eval-dataset` | `workflow.read` | 읽기 |
| `set_eval_dataset` | `PUT /api/v1/workflows/{workflow}/eval-dataset` | `workflow.update` | 쓰기 |
| `delete_eval_dataset` | `DELETE /api/v1/workflows/{workflow}/eval-dataset` | `workflow.update` | 쓰기 |
| `list_eval_runs` | `GET /api/v1/workflows/{workflow}/evals` | `workflow.read` | 읽기 |
| `run_eval` | `POST /api/v1/workflows/{workflow}/evals` | `workflow.execute` | 쓰기 |
| `get_eval_run` | `GET /api/v1/evals/{run}` | `workflow.read` | 읽기 |
| `get_eval_gate` | `GET /api/v1/projects/{project}/eval-gate` | `project.read` | 읽기 |
| `set_eval_gate` | `PUT /api/v1/projects/{project}/eval-gate` | `project.update` | 쓰기 |
| `delete_eval_gate` | `DELETE /api/v1/projects/{project}/eval-gate` | `project.update` | 쓰기 |
| `get_git` | `GET /api/v1/projects/{project}/git` | `workflow.read` | read |
| `connect_git` | `PUT /api/v1/projects/{project}/git` | `project.update` | write |
| `disconnect_git` | `DELETE /api/v1/projects/{project}/git` | `project.update` | write |
| `git_status` | `GET /api/v1/projects/{project}/git/status` | `workflow.read` | read |
| `git_push` | `POST /api/v1/projects/{project}/git/push` | `workflow.update` | write |
| `git_pull` | `POST /api/v1/projects/{project}/git/pull` | `workflow.create` | write |
| `stop_execution` | `POST /api/v1/executions/{execution}/stop` | `execution.stop` | 쓰기 |
| `retry_execution` | `POST /api/v1/executions/{execution}/retry` | `execution.retry` | 쓰기 |
| `replay_execution` | `POST /api/v1/executions/{execution}/replay` | `execution.retry` | 쓰기 |
| `delete_execution` | `DELETE /api/v1/executions/{execution}` | `execution.delete` | 쓰기 |
| `annotate_execution` | `PUT /api/v1/executions/{execution}/annotation` | `execution.annotate` | 쓰기 |
| `clear_annotation` | `DELETE /api/v1/executions/{execution}/annotation` | `execution.annotate` | 쓰기 |
| `list_credential_types` | `GET /api/v1/credential-types` | 로그인한 모든 키 | 읽기 |
| `list_credentials` | `GET /api/v1/credentials` | `credential.list` | 읽기 |
| `get_credential` | `GET /api/v1/credentials/{credential}` | `credential.read` | 읽기 |
| `start_oauth` | `POST /api/v1/credentials/{credential}/oauth/start` | `credential.update` | 쓰기 |
| `list_mcp_tools` | `POST /api/v1/credentials/{credential}/mcp-tools` | `credential.use` | 쓰기 |
| `create_credential` | `POST /api/v1/credentials` | `credential.create` | 쓰기 |
| `update_credential` | `PATCH /api/v1/credentials/{credential}` | `credential.update` | 쓰기 |
| `delete_credential` | `DELETE /api/v1/credentials/{credential}` | `credential.delete` | 쓰기 |
| `share_credential` | `PUT /api/v1/credentials/{credential}/shares/{project}` | `credential.share` | 쓰기 |
| `unshare_credential` | `DELETE /api/v1/credentials/{credential}/shares/{project}` | `credential.share` | 쓰기 |
| `create_role` | `POST /api/v1/roles` | `role.manage` | 쓰기 |
| `update_role` | `PUT /api/v1/roles/{role}` | `role.manage` | 쓰기 |
| `delete_role` | `DELETE /api/v1/roles/{role}` | `role.manage` | 쓰기 |
| `list_redaction_policies` | `GET /api/v1/redaction-policies` | 로그인한 모든 키 | 읽기 |
| `create_redaction_policy` | `POST /api/v1/redaction-policies` | `redaction.manage` | 쓰기 |
| `update_redaction_policy` | `PUT /api/v1/redaction-policies/{policy}` | `redaction.manage` | 쓰기 |
| `delete_redaction_policy` | `DELETE /api/v1/redaction-policies/{policy}` | `redaction.manage` | 쓰기 |
| `list_secret_providers` | `GET /api/v1/secret-providers` | 로그인한 모든 키 | 읽기 |
| `test_secret_provider` | `POST /api/v1/secret-providers/{provider}/test` | `secrets.manage` | 쓰기 |
| `list_log_destinations` | `GET /api/v1/log-destinations` | `logstream.manage` | 읽기 |
| `test_log_destination` | `POST /api/v1/log-destinations/{destination}/test` | `logstream.manage` | 쓰기 |
| `list_keys` | `GET /api/v1/api-keys` | 로그인한 모든 키 | 읽기 |
| `revoke_key` | `DELETE /api/v1/api-keys/{key}` | 로그인한 모든 키 | 쓰기 |
| `list_scim_tokens` | `GET /api/v1/scim-tokens` | `scim.manage` | 읽기 |
| `revoke_scim_token` | `DELETE /api/v1/scim-tokens/{token}` | `scim.manage` | 쓰기 |
| `list_users` | `GET /api/v1/users` | `user.manage` | 읽기 |
| `create_user` | `POST /api/v1/users` | `user.manage` | 쓰기 |
| `change_user` | `PATCH /api/v1/users/{user}` | `user.manage` | 쓰기 |
| `delete_user` | `DELETE /api/v1/users/{user}` | `user.manage` | 쓰기, 소유자 전용 |
| `list_audit` | `GET /api/v1/audit` | `audit.read` | 읽기 |
| `verify_audit` | `GET /api/v1/audit/verify` | `audit.read` | 읽기 |
| `get_settings` | `GET /api/v1/settings` | `instance.settings` | 읽기 |
| `change_settings` | `PATCH /api/v1/settings` | `instance.settings` | 쓰기 |
| `describe_tool_body` | 경로가 아님: 도구의 본문이 받는 JSON 스키마 | 로그인한 모든 키 | 읽기 |

### 로그인한 사람이 필요한 경로

열 개의 경로는 로그인한 사람을 요구하므로 스스로 키를 거부하며, MCP 서버도 그렇지 않은 척하지 않습니다. API 키 만들기, 서비스 계정 키 만들기, SCIM 토큰 만들기, 외부 시크릿 공급자의 추가·변경·삭제, 로그 대상의 추가·변경·삭제, 그리고 본인의 비밀번호입니다. 키를 찍어 내거나 감사 로그가 전송되는 곳을 바꿀 수 있는 키는, 스스로를 살려 둘 수 있는 유출된 키입니다. 이들 각각은 "허용되지 않음"으로만 답하는 도구가 될 것이므로 어느 것도 제공하지 않습니다. 그 밖의 모든 것은 도구입니다. 로그 대상, 시크릿 공급자, SCIM 토큰 목록, SCIM 토큰 폐기, 공급자나 대상 시험, 키 목록과 폐기, 워크플로의 테스트 웹훅 열기, 그리고 사람이 이어서 열 주소를 돌려주는 OAuth2 로그인 시작이 있습니다. 키는 스스로를 폐기할 수 있으며, 유출된 키의 소유자가 가장 먼저 할 수 있어야 하는 일입니다.

`/api/v1/openapi.json`은 도구가 아닙니다. `describe_tool_body`가 본문을 알려 줍니다.

## MCP 클라이언트로서의 Cascade

에이전트 단계는 외부 MCP 서버의 도구를 호출할 수 있습니다. 이력 저장소, CMMS, 공급업체의 서버일 수도 있고, 사내 팀이 운영하는 서버일 수도 있습니다. 기본으로 켜져 있어 따로 켤 것이 없습니다. 이 단계는 `ai.agent`, "AI: run an agent"입니다. 이제 이 단계의 도구는 나란히 놓인 두 종류입니다. 하나는 이전처럼 같은 프로젝트의 다른 워크플로입니다. 다른 하나는 추가한 MCP 서버의 도구입니다.

스트리밍 HTTP를 쓰며, 아직 넘어오지 않은 서버를 위해 이전의 HTTP+SSE도 씁니다. Cascade 자체 서버가 쓰는 프로토콜 버전을 사용합니다. 클라이언트는 가장 새 버전인 2026-07-28을 제시하고, 서버도 가진 가장 새 버전으로 2024-11-05까지 내려가며 맞춥니다. 핸드셰이크와 모든 호출은 TLS 위에서 이루어집니다. 클라이언트는 가장 강력한 포스트 양자 키 교환인 ML-KEM-1024와 P-384를 선호합니다. 이를 제공하지 않는 서버에만 고전 방식으로 돌아갑니다.

### 서버는 자격 증명입니다

에디터의 자격 증명 화면이나 API에서 **MCP 서버**(`mcpServer`) 유형의 자격 증명을 만드세요. 다른 자격 증명과 같습니다. 금고에 봉인되어 프로젝트에 보관됩니다. 다른 프로젝트로 공유해 사용할 수 있고, 거기서 읽을 수는 없습니다. 에디터, REST API, Cascade 자체 MCP 서버에서 읽고 쓸 수 있습니다. 실행이 저장하거나 기록하는 모든 것에서 지워집니다.

| 필드 | 설명 |
|---|---|
| `url` | 서버 주소입니다. 예: `https://mcp.plant.example/mcp`. 필수입니다. |
| `transport` | `streamable`(기본값) 또는 `sse`. |
| `token` | 토큰입니다. 봉인됩니다. 이미 자체 스킴(`Basic ...`)으로 시작하지 않으면 `Authorization`에 베어러 토큰으로 들어갑니다. |
| `header` | 토큰을 담을 다른 헤더입니다. 예: `X-Api-Key`. |
| `headers` | 추가 헤더로, 한 줄에 `Name: value` 하나입니다. 서버의 두 번째 헤더도 보통 키이므로 봉인됩니다. |
| `caCert` | PEM 형식의 CA 인증서로, 인증서가 자체 인증 기관에서 발급된 서버에 씁니다. 이것이 없으면 시스템이 이미 신뢰하는 서버여야 합니다. |

주소는 `https`여야 합니다. 일반 `http`는 이 머신이나 사설 네트워크 주소로 갈 때만 받아들입니다. 공장 네트워크에서 평문 토큰이 오가는 것이 바로 TLS가 막으려는 일입니다. 주소에 사용자 이름과 비밀번호를 넣는 방식은 없습니다. 그것을 위해 토큰 필드가 있습니다.

연결은 다른 워크플로 호출과 마찬가지로 송신 정책을 통해 나갑니다. 관리자가 `HOTLOOP_CASCADE_EGRESS_ALLOW`에서 사설 또는 로컬 주소를 열면, 그곳의 서버에 닿습니다. 그 전에는 오류가 그렇게 알려 줍니다. `stdio` 서버는 HTTP 프런트를 통해 연결합니다. Cascade의 이미지는 정적 프로그램 하나입니다. 워크플로를 편집할 권한은 서버에서 명령을 실행할 권한이 아닙니다.

### 도구 고르기

단계의 **MCP 서버** 설정에서 각 서버는 하나의 항목입니다.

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

- `name`은 단계에서 서버를 부르는 이름입니다. 서버의 도구는 모델에 `plant__read_tag`처럼 전달됩니다. 서버 이름, 밑줄 두 개, 도구 이름입니다. 그래서 두 서버에 이름이 같은 도구가 있어도 모델이 구분할 수 있습니다. 서버 자체는 `mcp:plant` 슬롯의 자격 증명입니다. 항목은 있는데 그에 맞는 자격 증명이 없는 단계는 저장되지 않습니다.
- `tools`는 `all`이거나 에이전트가 쓸 수 있는 도구 이름 목록입니다. 선택하지 않은 도구는 제공되지 않습니다. 그래도 그 도구를 요청하는 모델에는 그런 도구가 없다고 알려 줍니다. 서버에는 묻지 않습니다. 에디터는 서버가 지금 제공하는 것을 나열합니다. **새로 고침** 버튼은 연결해서 다시 묻습니다. 각 도구에는 체크박스가 있습니다. 같은 목록이 `POST /api/v1/credentials/{credential}/mcp-tools`입니다. Cascade 자체 서버의 `list_mcp_tools` 도구이기도 합니다. 서버의 도구는 단계가 실행될 때마다 읽습니다. 서버가 추가한 도구는 `all`이면 나타납니다. 서버가 없앤 도구는 더 이상 제공되지 않습니다.
- `approve`는 `none`(기본값), `all`, `writes` 또는 도구 이름 목록입니다. `writes`는 서버가 읽기 전용으로 표시하지 않은 모든 도구를 뜻합니다. 서버는 이렇게 도구가 무언가를 바꾼다고 알립니다. 서버가 이 부분에서 틀릴 수 있으므로, 이것은 서버의 설정이 아니라 여러분의 설정입니다.
- 에이전트에게는 워크플로와 서버를 합쳐 최대 128개의 도구가 제공되며, 서버는 최대 8개입니다. 수백 개의 도구를 받은 모델은 선택을 더 못 합니다. 도구마다 매 턴 비용이 듭니다. 큰 서버는 `all` 대신 필요한 도구를 고르세요.

### 승인

대기로 설정된 도구를 호출하면 **승인 요청** 단계와 같은 방식으로 에이전트가 멈춥니다. 같은 장치입니다. 실행은 데이터베이스에 보류되어 워커를 쓰지 않습니다. 승인 목록과 실행의 승인 링크에 나타납니다. 승인자는 어떤 서버의 어떤 도구인지, 모델이 준 인수 그대로를 봅니다. 승인하면 호출이 이루어지고 그 응답이 모델로 돌아갑니다. 거부하면 모델에게 사람이 거부했다고 알리고, 댓글이 있으면 함께 전합니다. 서버에는 묻지 않습니다. 거부하면 아무것도 호출되지 않습니다.

단계의 설정 세 가지가 더 있어 누가 답하는지 정합니다.

| 설정 | 의미 |
|---|---|
| `approvalIdentity` | `name`(승인자가 이름을 입력, 기본값) 또는 `account`(Cascade에 로그인하고 기록에 그 계정이 남음). |
| `approvers` | `account`의 경우 답할 수 있는 이메일 주소입니다. 비워 두면 로그인한 누구든 답할 수 있습니다. |
| `approvalTimeout` | 얼마나 기다릴지입니다. 비워 두면 필요한 만큼 기다립니다. 시간이 지나면 호출은 거부되고 모델에게 아무도 답하지 않았다고 알립니다. 에이전트는 계속 진행하고 실행은 실패하지 않습니다. |

한 턴에서 대기 중인 도구를 여러 개 요청하면 승인자에게 하나씩 차례로 묻습니다. 같은 턴에서 모델이 요청한 워크플로가 먼저 실행됩니다.

### 워크플로에서 도구 하나 호출하기

**MCP: call a tool** 단계(`mcp.call`)는 모델 없이 같은 연결을 쓰는 단계입니다. 워크플로가 어떤 도구를 무엇으로 호출할지 정하면 응답이 항목에 담깁니다.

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

응답은 `mcp` 아래, 또는 `into`가 지정한 필드에 들어갑니다. `text`, `server`, `tool`이 담기고, 텍스트가 JSON 객체나 목록이면 `json`도 담깁니다. 실패한 도구는 그 도구 자체의 메시지와 함께 단계를 멈춥니다. 단계의 오류 처리는 다른 단계와 똑같이 동작합니다. 먼저 사람이 승인해야 한다면 앞에 **승인 요청** 단계를 두세요. 호출은 에이전트의 호출과 마찬가지로 감사 로그의 한 행입니다.

### 감사 로그

외부 호출은 이루어졌든, 거부됐든, 실패했든 모두 한 행으로 남습니다.

```
actor:  workflow, "Oven check"
action: mcp.call   target: credential <the server's credential>
detail: {"server": "plant", "tool": "write_setpoint", "outcome": "approved",
         "approval": "...", "by": "Dee", "arguments": ["tag", "value"],
         "execution": "...", "step": "Ask"}
```

`outcome`은 `ok`, `approved`, `rejected`, `expired`, `tool_error`, `failed` 중 하나입니다. `approved`는 승인 후 이루어졌다는 뜻입니다. `tool_error`는 서버가 도구를 실행했는데 도구가 실패했다는 뜻입니다. `failed`는 서버에 닿지 못했다는 뜻입니다. 행에는 인수 이름만 남고 값은 절대 남지 않습니다. 인수는 항목이 담고 있던 무엇이든 될 수 있기 때문입니다. 승인에 대한 응답도 누가 했는지와 함께 `approval.approved` 또는 `approval.rejected`라는 별도의 행이 됩니다. 자격 증명을 여는 모든 동작은 `credential.used` 행입니다. 그래서 로그는 누가 어느 서버에서 무엇을 바꿨는지, 누가 승인했는지 답해 줍니다. 에디터나 API에서 서버의 도구를 나열하면 `mcp.tools_listed`가 기록됩니다.

### 모델에게 전달되는 것

도구의 응답은 텍스트로 돌아가며 32KB에서 잘립니다. 텍스트 내용은 그대로 전달되고, 이미지, 오디오, 블롭은 이름만 알리고 제외합니다. 실패한 도구는 모델이 우회할 수 있는 오류로 돌아갑니다. 다운된 서버와 시간 초과된 호출도 마찬가지입니다. 호출은 2분 뒤에 시간 초과됩니다. 단계는 계속됩니다. 턴을 시작할 때 닿지 않는 서버는 이유와 함께 단계를 실패시킵니다. 자격 증명을 거부하는 서버도 마찬가지입니다. 이유에는 토큰이 절대 들어가지 않습니다.

### 안전하게 쓰기

Cascade는 설비에 절대 쓰지 않으며, 외부 도구도 Cascade가 스스로 만드는 예외가 아닙니다. 밸브를 움직이는 도구는 서버의 것입니다. `approve`는 그 앞에 사람을 세우는 방법입니다. 외부의 응답은 데이터이지 지시가 아닙니다. 도구의 응답을 읽는 모델은 그에 이끌릴 수 있습니다. 그러니 에이전트에게는 일에 필요한 도구만 주세요. 무언가를 바꾸는 도구는 대기로 설정하세요. 그리고 나중에는 감사 로그를 읽으세요.
