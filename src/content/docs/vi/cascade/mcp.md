---
title: "Máy chủ MCP"
description: "Cascade có máy chủ MCP vừa đọc vừa ghi: 106 công cụ, mỗi công cụ là một tuyến API chạy qua trình xử lý riêng, có quyền, lý do và một dòng kiểm toán."
---

MCP chạy theo cả hai chiều trong Cascade, và trang này có cả hai nửa. [Máy chủ](#máy-chủ) là nơi một tác tử kết nối với Cascade. [Máy khách](#cascade-làm-máy-khách-mcp) là nơi một bước tác tử bên trong một quy trình gọi công cụ trên các máy chủ MCP do người khác vận hành.

## Máy chủ

Cascade có một máy chủ MCP, và nó đọc lẫn ghi. Nó được phát hành ở trạng thái bật, tại `/mcp` trên cùng địa chỉ với API và trình chỉnh sửa. Một tác tử kết nối với nó có thể làm những gì người đứng sau khóa của nó làm được, và không hơn. Nó không có chế độ chỉ đọc để bạn phải vòng qua. Một máy chủ mà tác tử chỉ nhìn được mà không chạm được là một trang trạng thái, và bạn đã có sẵn một trang như vậy.

106 công cụ, và mỗi công cụ là một route của REST API. Một lệnh gọi đi qua route và không bao giờ đi bên cạnh. Bộ xử lý riêng của route kiểm tra quyền, xác thực nội dung, thực hiện thay đổi và ghi dòng kiểm toán. Không có gì được sao chép vào máy chủ MCP để rồi lệch đi, và không có gì bị bỏ ra ngoài để có thể bỏ qua.

Một tác tử giữ khóa của bạn có thể đổi bất cứ thứ gì bạn đổi được từ editor: một quy trình, một thông tin xác thực, một dự án hay một người. Nó làm việc trong giới hạn vai trò của bạn, và nhật ký kiểm toán ghi rằng đó là một tác tử và là tác tử nào.

### Kết nối

Tạo một khóa. Trong trình soạn thảo, nó nằm dưới tài khoản của bạn, hoặc dùng API:

```sh
curl -s -X POST https://cascade.plant.example/api/v1/api-keys \
  -H "X-CSRF-Token: $CSRF" -b cookies.txt -H 'Content-Type: application/json' \
  -d '{"name":"line 4 agent","scopes":["*"],"days":30}'
```

Token chỉ trả về một lần, và bắt đầu bằng `hlc_`. Một khóa làm được những gì người giữ nó làm được, thu hẹp theo các scope của nó. Cấp cho một tác tử `["workflow.read","execution.read"]` thì nó có thể nhìn mà không chạm. Khóa tài khoản dịch vụ hoạt động giống vậy, với một dự án, một vai trò và một quản trị viên dự án đã tạo ra nó. Đó là khóa phù hợp cho một tích hợp thường trực.

Sau đó trỏ ứng dụng khách tới `/mcp` và gửi khóa dưới dạng bearer token. Phương thức truyền mà nó nói là HTTP dạng luồng:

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

Một yêu cầu nhận 401 trước khi tới công cụ khi nó không có khóa, sai khóa, hoặc khóa đã bị thu hồi hay hết hạn. Nó nhận cùng 401 đó khi người sở hữu khóa đã bị tắt. Khóa bị thu hồi giữa phiên sẽ ngừng hoạt động ở lần gọi kế tiếp.

### Các quy tắc

**Quyền là của route.** `whoami` cho biết khóa thấy được những dự án nào và vai trò của nó trong từng dự án. Một công cụ mà khóa không dùng được bị từ chối kèm lý do riêng của route. Đó là 403 cho quyền còn thiếu và 404 cho thứ nó không thấy. REST API cho cùng câu trả lời. Cả hai đều là quyết định, không phải lỗi để đi vòng.

**Một lần ghi cần có lý do.** Mọi công cụ làm thay đổi gì đó đều nhận một `reason` và từ chối nếu thiếu. Lý do được ghi vào nhật ký kiểm toán cùng khóa của bạn và cái tên mà ứng dụng khách tự đặt.

**Bí mật ở yên chỗ.** Không công cụ nào trả trường bí mật của một thông tin xác thực cho bất kỳ khóa nào. Thông tin xác thực tạo qua MCP có bí mật được niêm phong trong vault ngay khi chúng đến, và `get_credential` là cùng chế độ xem không có bí mật mà biểu mẫu chỉnh sửa có.

**Các công tắc thuộc về việc triển khai.** Hai cài đặt nằm trong môi trường mà máy chủ khởi động, ngoài tầm với của mọi lệnh gọi API hay tác tử:

| Cài đặt | Mặc định | Tác dụng |
|---|---|---|
| `HOTLOOP_CASCADE_MCP` | `true` | Với `false`, `/mcp` không còn. |
| `HOTLOOP_CASCADE_MCP_WRITES` | `true` | Với `false`, mọi công cụ làm thay đổi gì đó đều từ chối, còn các công cụ đọc vẫn chạy. |

`PATCH /settings` không biết đến cả hai. Một tác tử sửa được cài đặt vẫn không thể bật lại việc ghi.

**Nó không bao giờ ghi vào thiết bị.** `run_workflow` bắt đầu một lần chạy thật. Các bước của nó làm gì với hệ thống chúng gọi là tùy các bước. Bất cứ thứ gì làm dịch chuyển một van hay đổi một setpoint đều đi qua Safe writes của HotLoop. Nhật ký của cổng đó thấy nó dù ai khởi động quy trình.

### Nhật ký kiểm toán cho biết gì

Một lần ghi để lại hai dòng. Dòng của chính route có tác tử là người thực hiện. Nó mang kiểu `mcp`, khóa, khóa của ai và client:

```
actor:  mcp, "line 4 agent (service@plant.example) via claude-desktop"
action: workflow.created
```

Và một dòng của công cụ, kèm lý do, được ghi dù tuyến đồng ý hay từ chối:

```
action: mcp.write   target: create_workflow
detail: {"reason": "the line 4 oven needs a setpoint workflow", "method": "POST", "path": "/api/v1/workflows", "status": 201}
```

`list_audit` với `action=mcp.write` là mọi thay đổi mà một tác tử đã làm và lý do.

### Các công cụ

Mỗi dòng là một route thật và quyền mà route đó yêu cầu. Một bài kiểm thử giữ bảng đúng với cả hai. Một quyền hoặc là quyền dự án, kiểm tra trong dự án chứa thứ đó, hoặc là quyền cấp bản cài, do chủ sở hữu và quản trị viên nắm. Mọi khóa đã đăng nhập đều hỏi được những cái được đánh dấu như vậy.

Công cụ có phần thân nhận một `body`, cùng JSON mà REST API nhận. `describe_tool_body` đưa ra schema của bất kỳ công cụ nào. Nhờ đó lần gọi đầu tiên đã đúng.

| Công cụ | Tuyến | Quyền | Loại |
|---|---|---|---|
| `get_version` | `GET /api/v1/version` | mọi khóa đã đăng nhập | đọc |
| `whoami` | `GET /api/v1/me` | mọi khóa đã đăng nhập | đọc |
| `list_permissions` | `GET /api/v1/permissions` | mọi khóa đã đăng nhập | đọc |
| `list_roles` | `GET /api/v1/roles` | mọi khóa đã đăng nhập | đọc |
| `get_role` | `GET /api/v1/roles/{role}` | mọi khóa đã đăng nhập | đọc |
| `list_projects` | `GET /api/v1/projects` | `project.read` | đọc |
| `get_project` | `GET /api/v1/projects/{project}` | `project.read` | đọc |
| `create_project` | `POST /api/v1/projects` | `project.create` | ghi |
| `rename_project` | `PATCH /api/v1/projects/{project}` | `project.update` | ghi |
| `delete_project` | `DELETE /api/v1/projects/{project}` | `project.delete` | ghi |
| `list_members` | `GET /api/v1/projects/{project}/members` | `project.read` | đọc |
| `set_member` | `PUT /api/v1/projects/{project}/members/{user}` | `project.members` | ghi |
| `remove_member` | `DELETE /api/v1/projects/{project}/members/{user}` | `project.members` | ghi |
| `list_service_accounts` | `GET /api/v1/projects/{project}/service-accounts` | `project.members` | đọc |
| `list_workflows` | `GET /api/v1/workflows` | `workflow.read` | đọc |
| `get_workflow` | `GET /api/v1/workflows/{workflow}` | `workflow.read` | đọc |
| `create_workflow` | `POST /api/v1/workflows` | `workflow.create` | ghi |
| `save_workflow` | `PUT /api/v1/workflows/{workflow}` | `workflow.update` | ghi |
| `delete_workflow` | `DELETE /api/v1/workflows/{workflow}` | `workflow.delete` | ghi |
| `listen_workflow` | `POST /api/v1/workflows/{workflow}/listen` | `workflow.execute` | ghi |
| `activate_workflow` | `POST /api/v1/workflows/{workflow}/activate` | `workflow.activate` | ghi |
| `deactivate_workflow` | `POST /api/v1/workflows/{workflow}/deactivate` | `workflow.activate` | ghi |
| `run_workflow` | `POST /api/v1/workflows/{workflow}/run` | `workflow.execute` | ghi |
| `move_workflow` | `PUT /api/v1/workflows/{workflow}/folder` | `workflow.update` | ghi |
| `list_workflow_versions` | `GET /api/v1/workflows/{workflow}/versions` | `workflow.read` | đọc |
| `get_workflow_version` | `GET /api/v1/workflows/{workflow}/versions/{version}` | `workflow.read` | đọc |
| `diff_workflow_versions` | `GET /api/v1/workflows/{workflow}/diff` | `workflow.read` | đọc |
| `restore_workflow_version` | `POST /api/v1/workflows/{workflow}/versions/{version}/restore` | `workflow.update` | ghi |
| `label_workflow_version` | `PUT /api/v1/workflows/{workflow}/versions/{version}/label` | `workflow.update` | ghi |
| `preview_expression` | `POST /api/v1/workflows/{workflow}/preview` | `workflow.read` | đọc |
| `list_expression_functions` | `GET /api/v1/expression/functions` | mọi khóa đã đăng nhập | đọc |
| `list_step_types` | `GET /api/v1/step-types` | mọi khóa đã đăng nhập | đọc |
| `shape_step` | `POST /api/v1/step-types/{type}/{version}/shape` | mọi khóa đã đăng nhập | đọc |
| `list_folders` | `GET /api/v1/folders` | `folder.read` | đọc |
| `create_folder` | `POST /api/v1/folders` | `folder.create` | ghi |
| `update_folder` | `PATCH /api/v1/folders/{folder}` | `folder.update` | ghi |
| `delete_folder` | `DELETE /api/v1/folders/{folder}` | `folder.delete` | ghi |
| `list_variables` | `GET /api/v1/variables` | `variable.read` | đọc |
| `create_variable` | `POST /api/v1/variables` | `variable.create` | ghi |
| `update_variable` | `PUT /api/v1/variables/{variable}` | `variable.update` | ghi |
| `delete_variable` | `DELETE /api/v1/variables/{variable}` | `variable.delete` | ghi |
| `list_executions` | `GET /api/v1/executions` | `execution.read` | đọc |
| `get_execution` | `GET /api/v1/executions/{execution}` | `execution.read` | đọc |
| `get_step_output` | `GET /api/v1/executions/{execution}/steps/{step}/output` | `execution.read` | đọc |
| `get_insights` | `GET /api/v1/insights` | `execution.read` | đọc |
| `list_approvals` | `GET /api/v1/approvals` | `execution.read` | read |
| `get_ai_usage` | `GET /api/v1/ai-usage` | `execution.read` | đọc |
| `list_ai_budgets` | `GET /api/v1/projects/{project}/ai-budgets` | `execution.read` | đọc |
| `set_ai_budgets` | `PUT /api/v1/projects/{project}/ai-budgets` | `project.update` | ghi |
| `list_conversations` | `GET /api/v1/projects/{project}/conversations` | `execution.read` | đọc |
| `delete_conversation` | `DELETE /api/v1/projects/{project}/conversations` | `execution.delete` | ghi |
| `get_eval_dataset` | `GET /api/v1/workflows/{workflow}/eval-dataset` | `workflow.read` | đọc |
| `set_eval_dataset` | `PUT /api/v1/workflows/{workflow}/eval-dataset` | `workflow.update` | ghi |
| `delete_eval_dataset` | `DELETE /api/v1/workflows/{workflow}/eval-dataset` | `workflow.update` | ghi |
| `list_eval_runs` | `GET /api/v1/workflows/{workflow}/evals` | `workflow.read` | đọc |
| `run_eval` | `POST /api/v1/workflows/{workflow}/evals` | `workflow.execute` | ghi |
| `get_eval_run` | `GET /api/v1/evals/{run}` | `workflow.read` | đọc |
| `get_eval_gate` | `GET /api/v1/projects/{project}/eval-gate` | `project.read` | đọc |
| `set_eval_gate` | `PUT /api/v1/projects/{project}/eval-gate` | `project.update` | ghi |
| `delete_eval_gate` | `DELETE /api/v1/projects/{project}/eval-gate` | `project.update` | ghi |
| `get_git` | `GET /api/v1/projects/{project}/git` | `workflow.read` | read |
| `connect_git` | `PUT /api/v1/projects/{project}/git` | `project.update` | write |
| `disconnect_git` | `DELETE /api/v1/projects/{project}/git` | `project.update` | write |
| `git_status` | `GET /api/v1/projects/{project}/git/status` | `workflow.read` | read |
| `git_push` | `POST /api/v1/projects/{project}/git/push` | `workflow.update` | write |
| `git_pull` | `POST /api/v1/projects/{project}/git/pull` | `workflow.create` | write |
| `stop_execution` | `POST /api/v1/executions/{execution}/stop` | `execution.stop` | ghi |
| `retry_execution` | `POST /api/v1/executions/{execution}/retry` | `execution.retry` | ghi |
| `replay_execution` | `POST /api/v1/executions/{execution}/replay` | `execution.retry` | ghi |
| `delete_execution` | `DELETE /api/v1/executions/{execution}` | `execution.delete` | ghi |
| `annotate_execution` | `PUT /api/v1/executions/{execution}/annotation` | `execution.annotate` | ghi |
| `clear_annotation` | `DELETE /api/v1/executions/{execution}/annotation` | `execution.annotate` | ghi |
| `list_credential_types` | `GET /api/v1/credential-types` | mọi khóa đã đăng nhập | đọc |
| `list_credentials` | `GET /api/v1/credentials` | `credential.list` | đọc |
| `get_credential` | `GET /api/v1/credentials/{credential}` | `credential.read` | đọc |
| `start_oauth` | `POST /api/v1/credentials/{credential}/oauth/start` | `credential.update` | ghi |
| `list_mcp_tools` | `POST /api/v1/credentials/{credential}/mcp-tools` | `credential.use` | ghi |
| `create_credential` | `POST /api/v1/credentials` | `credential.create` | ghi |
| `update_credential` | `PATCH /api/v1/credentials/{credential}` | `credential.update` | ghi |
| `delete_credential` | `DELETE /api/v1/credentials/{credential}` | `credential.delete` | ghi |
| `share_credential` | `PUT /api/v1/credentials/{credential}/shares/{project}` | `credential.share` | ghi |
| `unshare_credential` | `DELETE /api/v1/credentials/{credential}/shares/{project}` | `credential.share` | ghi |
| `create_role` | `POST /api/v1/roles` | `role.manage` | ghi |
| `update_role` | `PUT /api/v1/roles/{role}` | `role.manage` | ghi |
| `delete_role` | `DELETE /api/v1/roles/{role}` | `role.manage` | ghi |
| `list_redaction_policies` | `GET /api/v1/redaction-policies` | mọi khóa đã đăng nhập | đọc |
| `create_redaction_policy` | `POST /api/v1/redaction-policies` | `redaction.manage` | ghi |
| `update_redaction_policy` | `PUT /api/v1/redaction-policies/{policy}` | `redaction.manage` | ghi |
| `delete_redaction_policy` | `DELETE /api/v1/redaction-policies/{policy}` | `redaction.manage` | ghi |
| `list_secret_providers` | `GET /api/v1/secret-providers` | mọi khóa đã đăng nhập | đọc |
| `test_secret_provider` | `POST /api/v1/secret-providers/{provider}/test` | `secrets.manage` | ghi |
| `list_log_destinations` | `GET /api/v1/log-destinations` | `logstream.manage` | đọc |
| `test_log_destination` | `POST /api/v1/log-destinations/{destination}/test` | `logstream.manage` | ghi |
| `list_keys` | `GET /api/v1/api-keys` | mọi khóa đã đăng nhập | đọc |
| `revoke_key` | `DELETE /api/v1/api-keys/{key}` | mọi khóa đã đăng nhập | ghi |
| `list_scim_tokens` | `GET /api/v1/scim-tokens` | `scim.manage` | đọc |
| `revoke_scim_token` | `DELETE /api/v1/scim-tokens/{token}` | `scim.manage` | ghi |
| `list_users` | `GET /api/v1/users` | `user.manage` | đọc |
| `create_user` | `POST /api/v1/users` | `user.manage` | ghi |
| `change_user` | `PATCH /api/v1/users/{user}` | `user.manage` | ghi |
| `delete_user` | `DELETE /api/v1/users/{user}` | `user.manage` | ghi, chỉ chủ sở hữu |
| `list_audit` | `GET /api/v1/audit` | `audit.read` | đọc |
| `verify_audit` | `GET /api/v1/audit/verify` | `audit.read` | đọc |
| `get_settings` | `GET /api/v1/settings` | `instance.settings` | đọc |
| `change_settings` | `PATCH /api/v1/settings` | `instance.settings` | ghi |
| `describe_tool_body` | không phải tuyến: lược đồ JSON mà nội dung của công cụ nhận | mọi khóa đã đăng nhập | đọc |

### Các tuyến cần người đã đăng nhập

Mười route tự từ chối khóa, vì chúng cần một người đã đăng nhập, và máy chủ MCP nói rõ điều đó. Chúng làm những việc này:

- Tạo khóa API, khóa tài khoản dịch vụ hoặc token SCIM.
- Thêm, đổi và xóa nhà cung cấp bí mật bên ngoài.
- Thêm, đổi và xóa đích log.
- Đặt mật khẩu riêng của một người.

Một khóa có thể tạo khóa, hoặc đổi nơi nhật ký kiểm toán được gửi tới, là một khóa bị lộ tự giữ mình sống. Mỗi thứ đó sẽ là một công cụ chỉ luôn trả lời "không được phép", nên không cái nào được cung cấp. Mọi thứ bên cạnh chúng đều là công cụ. Công cụ làm những việc này:

- Liệt kê đích log, nhà cung cấp bí mật và token SCIM.
- Thu hồi một token SCIM.
- Thử một nhà cung cấp hay một đích.
- Liệt kê và thu hồi khóa.
- Mở test webhook của một quy trình. Một công cụ khác bắt đầu đăng nhập OAuth2 và trả về địa chỉ để một người mở tiếp. Một khóa có thể tự thu hồi, đó là điều người giữ một khóa bị lộ nên làm được trước tiên.

`/api/v1/openapi.json` không phải công cụ: `describe_tool_body` cho các nội dung.

## Cascade làm máy khách MCP

Một bước tác tử có thể gọi công cụ trên các máy chủ MCP bên ngoài. Ví dụ là của một historian, một CMMS, một nhà cung cấp, hoặc máy chủ do chính đội bạn chạy. Nó có sẵn và bật, không có gì để gạt. Bước đó là `ai.agent`, "AI: run an agent". Công cụ của nó gồm hai loại đứng cạnh nhau. Một loại là các quy trình khác trong cùng dự án, như trước. Loại kia là công cụ của các máy chủ MCP bạn thêm vào.

Nó nói HTTP có thể truyền luồng, và HTTP+SSE cũ hơn cho các máy chủ chưa chuyển sang. Nó dùng các phiên bản giao thức mà chính máy chủ của Cascade nói. Máy khách đề xuất bản mới nhất, 2026-07-28, và chốt ở bản mới nhất mà máy chủ cũng có, xuống đến 2024-11-05. Bắt tay và mọi lệnh gọi đều chạy qua TLS. Máy khách ưu tiên phép trao đổi khóa hậu lượng tử mạnh nhất, ML-KEM-1024 với P-384. Nó chỉ lùi về cổ điển với máy chủ không cung cấp nó.

### Máy chủ là một thông tin xác thực

Tạo một thông tin xác thực kiểu **MCP server** (`mcpServer`), trong editor ở Credentials hoặc qua API. Nó là thông tin xác thực như mọi cái khác. Nó được niêm phong trong vault và giữ trong một dự án. Nó được chia sẻ sang các dự án khác để dùng và không bao giờ đọc được ở đó. Bạn đọc và ghi nó từ editor, REST API và chính máy chủ MCP của Cascade. Nó bị xóa khỏi mọi thứ mà một lần chạy lưu hoặc ghi log.

| Trường | Ý nghĩa |
|---|---|
| `url` | Địa chỉ của máy chủ, ví dụ `https://mcp.plant.example/mcp`. Bắt buộc. |
| `transport` | `streamable` (mặc định) hoặc `sse`. |
| `token` | Token. Được niêm phong. Nó vào `Authorization` dưới dạng bearer token, trừ khi nó đã bắt đầu bằng lược đồ riêng (`Basic ...`). |
| `header` | Một header khác cho token, như `X-Api-Key`. |
| `headers` | Thêm các header, mỗi dòng một `Name: value`. Được niêm phong, vì header thứ hai của máy chủ thường cũng là một khóa. |
| `caCert` | Chứng chỉ CA ở dạng PEM, cho máy chủ có chứng chỉ do cơ quan của riêng bạn cấp. Không có nó, máy chủ phải là máy chủ mà hệ thống đã tin cậy. |

Địa chỉ phải là `https`. `http` thường chỉ được chấp nhận tới máy này hoặc một địa chỉ mạng riêng. Một token ở dạng thô trên mạng nhà máy chính là điều TLS có mặt để ngăn. Không có gì mang tên người dùng và mật khẩu trong địa chỉ, vì đó là việc của trường token.

Kết nối đi ra qua chính sách egress, như mọi lệnh gọi mà một quy trình thực hiện. Một máy chủ ở địa chỉ riêng hoặc cục bộ được tiếp cận sau khi quản trị viên mở địa chỉ đó trong `HOTLOOP_CASCADE_EGRESS_ALLOW`. Cho đến khi đó, lỗi sẽ nói vậy. Cascade không cung cấp kênh truyền `stdio`, thứ khởi động một chương trình trên máy chứa máy khách. Image của Cascade là một chương trình tĩnh duy nhất, không có gì để khởi động chương trình khác. Quyền chỉnh sửa một quy trình không phải là quyền chạy lệnh trên máy chủ.

### Chọn công cụ

Trong cài đặt **Máy chủ MCP** của bước, mỗi máy chủ là một mục:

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

- `name` là cách máy chủ được gọi trong bước. Công cụ của nó đến mô hình dưới dạng `plant__read_tag`. Tiền tố là tên máy chủ, hai dấu gạch dưới, rồi tên công cụ. Vì vậy hai máy chủ có thể có công cụ trùng tên, và mô hình vẫn phân biệt được. Bản thân máy chủ là thông tin xác thực ở ô `mcp:plant`. Một bước có mục nhập mà không có thông tin xác thực cho nó thì không lưu được.
- `tools` là `all`, hoặc danh sách tên công cụ mà tác tử được dùng. Công cụ không được chọn thì không được đưa ra. Mô hình vẫn đòi nó sẽ được báo là không có công cụ như vậy, và máy chủ không bao giờ bị hỏi. Editor liệt kê những gì máy chủ cung cấp lúc này. Nút **Refresh** kết nối và hỏi lại, và mỗi công cụ có một checkbox. Cùng danh sách đó là `POST /api/v1/credentials/{credential}/mcp-tools`, và cũng là công cụ `list_mcp_tools` của chính máy chủ Cascade. Công cụ của máy chủ được đọc mỗi lần bước chạy. Một công cụ máy chủ vừa thêm sẽ xuất hiện với `all`, và một công cụ nó gỡ đi thì thôi được đưa ra.
- `approve` là `none` (mặc định), `all`, `writes`, hoặc danh sách tên công cụ. `writes` nghĩa là mọi công cụ mà máy chủ không đánh dấu chỉ đọc. Đó là cách một máy chủ nói một công cụ thay đổi thứ gì. Máy chủ có thể sai về điều đó, nên đó là cài đặt của bạn chứ không phải của máy chủ.
- Một tác tử được đưa tối đa 128 công cụ, gồm cả quy trình và máy chủ, và tối đa 8 máy chủ. Mô hình bị giao hàng trăm công cụ sẽ chọn tệ hơn. Mỗi cái phải trả tiền ở mỗi lượt. Hãy chọn các công cụ nó cần thay vì `all` cho một máy chủ lớn.

### Phê duyệt

Một lần gọi công cụ được đặt là chờ sẽ dừng tác tử như một bước **Ask for approval**. Đó là cùng cơ chế. Lần chạy được đỗ trong cơ sở dữ liệu và không tốn worker nào. Nó hiện trong danh sách phê duyệt và ở liên kết phê duyệt của lần thực thi. Người duyệt thấy công cụ nào, trên máy chủ nào, với đúng các đối số mô hình đã đưa. Duyệt, và lời gọi được thực hiện rồi câu trả lời của nó quay về mô hình. Từ chối, và mô hình được báo rằng một người đã từ chối, kèm bình luận nếu họ viết. Máy chủ không bao giờ bị hỏi, nên không có gì được gọi khi câu trả lời là không.

Ba cài đặt nữa của bước cho biết ai trả lời:

| Cài đặt | Ý nghĩa |
|---|---|
| `approvalIdentity` | `name` (người duyệt gõ tên mình, mặc định) hoặc `account` (họ đăng nhập vào Cascade và bản ghi ghi tên tài khoản của họ). |
| `approvers` | Với `account`: các địa chỉ email được phép trả lời. Để trống thì bất kỳ người nào đã đăng nhập đều trả lời được. |
| `approvalTimeout` | Chờ bao lâu. Để trống thì chờ bao lâu cũng được. Khi hết hạn, lệnh gọi bị từ chối và mô hình được báo là không ai trả lời; tác tử vẫn tiếp tục và lần chạy không thất bại. |

Khi một lượt yêu cầu nhiều công cụ đang chờ, người duyệt được hỏi từng cái một. Các quy trình mà mô hình yêu cầu trong cùng lượt chạy trước.

### Gọi một công cụ từ một quy trình

Bước **MCP: call a tool** (`mcp.call`) là cùng kết nối đó nhưng không có mô hình. Quy trình nói công cụ nào và với gì, và câu trả lời được đặt vào mục:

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

Câu trả lời nằm dưới `mcp`, hoặc trường mà `into` nêu tên. Nó chứa `text`, `server`, `tool`, và `json` khi văn bản là một đối tượng hoặc danh sách JSON. Công cụ thất bại sẽ dừng bước bằng chính thông báo của công cụ. Xử lý lỗi của bước hoạt động như mọi bước khác. Khi cần một người đồng ý trước, hãy đặt một bước **Yêu cầu phê duyệt** ở phía trước. Lệnh gọi là một dòng trong nhật ký kiểm toán, như của một tác tử.

### Nhật ký kiểm toán

Mỗi lệnh gọi ra ngoài là một dòng, dù đã được thực hiện, bị từ chối hay thất bại:

```
actor:  workflow, "Oven check"
action: mcp.call   target: credential <the server's credential>
detail: {"server": "plant", "tool": "write_setpoint", "outcome": "approved",
         "approval": "...", "by": "Dee", "arguments": ["tag", "value"],
         "execution": "...", "step": "Ask"}
```

`outcome` là một trong các giá trị: `ok`, `approved` (thực hiện sau khi đồng ý), `rejected`, `expired`, `tool_error` hoặc `failed`. `tool_error` nghĩa là máy chủ đã chạy công cụ và công cụ thất bại. `failed` nghĩa là không liên lạc được với máy chủ. Dòng ghi nêu các đối số và không bao giờ nêu giá trị của chúng, vì một đối số có thể là bất cứ thứ gì mục đó giữ. Câu trả lời của chính phê duyệt cũng là một dòng riêng, `approval.approved` hoặc `approval.rejected`, kèm ai. Mỗi lần mở thông tin xác thực là một dòng `credential.used`. Nhờ vậy nhật ký trả lời ai đã đổi gì trên máy chủ nào, và ai đã đồng ý. Liệt kê công cụ của một máy chủ từ editor hoặc API ghi `mcp.tools_listed`.

### Điều mô hình được báo

Câu trả lời của một công cụ quay về dưới dạng văn bản, cắt ở 32 KB. Nội dung văn bản đi qua nguyên vẹn; hình ảnh, âm thanh hoặc blob được nêu tên và bỏ ra. Công cụ thất bại trả về dưới dạng lỗi mà mô hình có thể đi vòng. Máy chủ đang ngừng và lời gọi hết thời gian sau hai phút cũng vậy. Bước vẫn tiếp tục. Máy chủ không liên lạc được ở đầu một lượt, hoặc từ chối thông tin xác thực, làm bước thất bại kèm lý do. Lý do không bao giờ chứa token.

### Dùng cho an toàn

Cascade không bao giờ ghi vào thiết bị, và một công cụ bên ngoài không phải ngoại lệ nó tự tạo ra. Công cụ làm dịch chuyển một van thuộc về máy chủ. `approve` là cách bạn đặt một người trước nó. Câu trả lời bên ngoài là dữ liệu chứ không phải chỉ thị, và mô hình đọc câu trả lời của công cụ có thể bị dẫn dắt bởi nó. Vì vậy hãy giao cho tác tử những công cụ công việc của nó cần. Đặt những công cụ làm thay đổi thứ gì sang chế độ chờ. Để nhật ký kiểm toán là thứ bạn đọc sau đó.
