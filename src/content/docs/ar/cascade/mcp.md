---
title: "خادم MCP"
description: "لدى Cascade خادم MCP يقرأ ويكتب: 106 أداة، كل منها مسار API يمر عبر معالجه الخاص، مع إذنه وسببه وسطر تدقيق."
---

يعمل MCP في الاتجاهين في Cascade، وفي هذه الصفحة النصفان. [الخادم](#الخادم) هو المكان الذي يتصل فيه وكيل بـ Cascade. [العميل](#cascade-كعميل-mcp) هو المكان الذي تستدعي فيه خطوة وكيل داخل مسار عمل أدوات على خوادم MCP يشغّلها شخص آخر.

## الخادم

لدى Cascade خادم MCP، وهو يقرأ ويكتب. يأتي مفعّلًا، على `/mcp` في العنوان نفسه الذي عليه API والمحرر. يستطيع الوكيل الذي يتصل به أن يفعل ما يستطيعه الشخص صاحب مفتاحه، ولا شيء بعد ذلك. ليس فيه وضع للقراءة فقط عليك أن تلتف حوله. والخادم الذي يستطيع الوكيل أن ينظر إليه دون أن يلمسه هو صفحة حالة، ولديك واحدة بالفعل.

106 أدوات، وكل واحدة منها مسار في REST API. يمر الاستدعاء عبر المسار ولا يمر بجانبه أبدًا. يتحقق معالج المسار نفسه من الإذن، ويتحقق من صحة المحتوى، ويجري التغيير، ويكتب صف التدقيق. لم يُنسخ إلى خادم MCP شيء قد ينحرف، ولم يُترك خارجه شيء يمكن تخطيه.

الوكيل الذي يحمل مفتاحك يستطيع تغيير كل ما تستطيع تغييره من المحرر: مسار عمل أو بيانات اعتماد أو مشروعًا أو شخصًا. ويعمل ضمن حدود دورك، ويقول سجل التدقيق إنه وكيل وأي وكيل.

### الاتصال

أنشئ مفتاحًا. في المحرر يوجد تحت حسابك، أو عبر API:

```sh
curl -s -X POST https://cascade.plant.example/api/v1/api-keys \
  -H "X-CSRF-Token: $CSRF" -b cookies.txt -H 'Content-Type: application/json' \
  -d '{"name":"line 4 agent","scopes":["*"],"days":30}'
```

يعود الرمز مرة واحدة، ويبدأ بـ `hlc_`. يفعل المفتاح ما يستطيعه حامله، مقصوصًا إلى نطاقاته. أعطِ وكيلًا `["workflow.read","execution.read"]` فيستطيع أن ينظر دون أن يلمس. ويعمل مفتاح حساب الخدمة بالطريقة نفسها، بمشروع واحد ودور واحد ومسؤول مشروع أنشأه. وهو المفتاح المناسب لتكامل دائم.

ثم وجّه العميل إلى `/mcp` وأرسل المفتاح كرمز bearer. وسيلة النقل التي يتكلمها هي HTTP القابل للبث:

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

يتلقى الطلب 401 قبل أن يبلغ أداة حين لا يكون معه مفتاح، أو يكون مفتاحه خاطئًا، أو مفتاحًا مسحوبًا أو منتهيًا. ويتلقى 401 نفسه حين يكون صاحب المفتاح قد أُوقف. والمفتاح الذي يُسحب في منتصف جلسة يتوقف عن العمل عند استدعائه التالي.

### القواعد

**الصلاحيات هي صلاحيات المسار.** يقول `whoami` أي مشاريع يراها المفتاح ودوره في كل منها. والأداة التي لا يستطيع المفتاح استخدامها تُرفض بسبب المسار نفسه. وهو 403 لصلاحية ينقصها و404 لشيء لا يراه. وتعطي واجهة REST API الإجابات نفسها. وكلاهما قرار، لا عطل يُلتف حوله.

**الكتابة تحتاج إلى سبب.** تأخذ كل أداة تغيّر شيئًا حقلًا `reason` وترفض من دونه. ويُكتب في سجل التدقيق مع مفتاحك والاسم الذي سمّى به عميلك نفسه.

**الأسرار تبقى في مكانها.** لا تعيد أي أداة حقل السر في بيانات اعتماد لأي مفتاح. وبيانات الاعتماد التي تُنشأ عبر MCP تُختم أسرارها في الـvault فور وصولها، و`get_credential` هو العرض غير السري نفسه الذي يملكه نموذج التحرير.

**المفاتيح التبديلية للنشر.** إعدادان يقعان في البيئة التي يبدأ فيها الخادم، بعيدًا عن متناول أي استدعاء API أو وكيل:

| الإعداد | الافتراضي | وظيفته |
|---|---|---|
| `HOTLOOP_CASCADE_MCP` | `true` | مع `false` لا يوجد `/mcp`. |
| `HOTLOOP_CASCADE_MCP_WRITES` | `true` | مع `false` ترفض كل أداة تغيّر أي شيء، وتبقى أدوات القراءة تعمل. |

لا يعرف `PATCH /settings` أيًّا منهما. فالوكيل الذي يستطيع تحرير الإعدادات لا يستطيع مع ذلك إعادة تشغيل الكتابة.

**لا يكتب إلى المعدات أبدًا.** يبدأ `run_workflow` تشغيلًا حقيقيًا. وما تفعله خطواته بالأنظمة التي تستدعيها أمر يعود إلى الخطوات. وأي شيء يحرّك صمامًا أو يغيّر setpoint يمر عبر Safe writes في HotLoop. ويرى تدقيق تلك البوابة ذلك أيًّا كان من بدأ مسار العمل.

### ما الذي يقوله سجل التدقيق

تترك الكتابة صفين. صف المسار نفسه فاعله هو الوكيل. ويحمل النوع `mcp` والمفتاح ولمن هو والعميل:

```
actor:  mcp, "line 4 agent (service@plant.example) via claude-desktop"
action: workflow.created
```

وسطر واحد للأداة، مع السبب، يُكتب سواء قال المسار نعم أو رفض:

```
action: mcp.write   target: create_workflow
detail: {"reason": "the line 4 oven needs a setpoint workflow", "method": "POST", "path": "/api/v1/workflows", "status": 201}
```

يعرض `list_audit` مع `action=mcp.write` كل تغيير أجراه وكيل ولماذا.

### الأدوات

كل صف مسار حقيقي والصلاحية التي يطلبها ذلك المسار. ويُلزم اختبار الجدول بالاثنين. والصلاحية إما صلاحية مشروع، تُفحص في المشروع الذي فيه الشيء، أو صلاحية على مستوى التثبيت، يحملها المالكون والمسؤولون. ويستطيع أي مفتاح مسجَّل الدخول أن يسأل عن الموسومة بذلك.

تأخذ أدوات الجسم `body`، وهو JSON نفسه الذي تأخذه واجهة REST API. ويعطي `describe_tool_body` مخطط أي أداة. فيصح الاستدعاء الأول.

| الأداة | المسار | الإذن | النوع |
|---|---|---|---|
| `get_version` | `GET /api/v1/version` | أي مفتاح مسجَّل الدخول | قراءة |
| `whoami` | `GET /api/v1/me` | أي مفتاح مسجَّل الدخول | قراءة |
| `list_permissions` | `GET /api/v1/permissions` | أي مفتاح مسجَّل الدخول | قراءة |
| `list_roles` | `GET /api/v1/roles` | أي مفتاح مسجَّل الدخول | قراءة |
| `get_role` | `GET /api/v1/roles/{role}` | أي مفتاح مسجَّل الدخول | قراءة |
| `list_projects` | `GET /api/v1/projects` | `project.read` | قراءة |
| `get_project` | `GET /api/v1/projects/{project}` | `project.read` | قراءة |
| `create_project` | `POST /api/v1/projects` | `project.create` | كتابة |
| `rename_project` | `PATCH /api/v1/projects/{project}` | `project.update` | كتابة |
| `delete_project` | `DELETE /api/v1/projects/{project}` | `project.delete` | كتابة |
| `list_members` | `GET /api/v1/projects/{project}/members` | `project.read` | قراءة |
| `set_member` | `PUT /api/v1/projects/{project}/members/{user}` | `project.members` | كتابة |
| `remove_member` | `DELETE /api/v1/projects/{project}/members/{user}` | `project.members` | كتابة |
| `list_service_accounts` | `GET /api/v1/projects/{project}/service-accounts` | `project.members` | قراءة |
| `list_workflows` | `GET /api/v1/workflows` | `workflow.read` | قراءة |
| `get_workflow` | `GET /api/v1/workflows/{workflow}` | `workflow.read` | قراءة |
| `create_workflow` | `POST /api/v1/workflows` | `workflow.create` | كتابة |
| `save_workflow` | `PUT /api/v1/workflows/{workflow}` | `workflow.update` | كتابة |
| `delete_workflow` | `DELETE /api/v1/workflows/{workflow}` | `workflow.delete` | كتابة |
| `listen_workflow` | `POST /api/v1/workflows/{workflow}/listen` | `workflow.execute` | كتابة |
| `activate_workflow` | `POST /api/v1/workflows/{workflow}/activate` | `workflow.activate` | كتابة |
| `deactivate_workflow` | `POST /api/v1/workflows/{workflow}/deactivate` | `workflow.activate` | كتابة |
| `run_workflow` | `POST /api/v1/workflows/{workflow}/run` | `workflow.execute` | كتابة |
| `move_workflow` | `PUT /api/v1/workflows/{workflow}/folder` | `workflow.update` | كتابة |
| `list_workflow_versions` | `GET /api/v1/workflows/{workflow}/versions` | `workflow.read` | قراءة |
| `get_workflow_version` | `GET /api/v1/workflows/{workflow}/versions/{version}` | `workflow.read` | قراءة |
| `diff_workflow_versions` | `GET /api/v1/workflows/{workflow}/diff` | `workflow.read` | قراءة |
| `restore_workflow_version` | `POST /api/v1/workflows/{workflow}/versions/{version}/restore` | `workflow.update` | كتابة |
| `label_workflow_version` | `PUT /api/v1/workflows/{workflow}/versions/{version}/label` | `workflow.update` | كتابة |
| `preview_expression` | `POST /api/v1/workflows/{workflow}/preview` | `workflow.read` | قراءة |
| `list_expression_functions` | `GET /api/v1/expression/functions` | أي مفتاح مسجَّل الدخول | قراءة |
| `list_step_types` | `GET /api/v1/step-types` | أي مفتاح مسجَّل الدخول | قراءة |
| `shape_step` | `POST /api/v1/step-types/{type}/{version}/shape` | أي مفتاح مسجَّل الدخول | قراءة |
| `list_folders` | `GET /api/v1/folders` | `folder.read` | قراءة |
| `create_folder` | `POST /api/v1/folders` | `folder.create` | كتابة |
| `update_folder` | `PATCH /api/v1/folders/{folder}` | `folder.update` | كتابة |
| `delete_folder` | `DELETE /api/v1/folders/{folder}` | `folder.delete` | كتابة |
| `list_variables` | `GET /api/v1/variables` | `variable.read` | قراءة |
| `create_variable` | `POST /api/v1/variables` | `variable.create` | كتابة |
| `update_variable` | `PUT /api/v1/variables/{variable}` | `variable.update` | كتابة |
| `delete_variable` | `DELETE /api/v1/variables/{variable}` | `variable.delete` | كتابة |
| `list_executions` | `GET /api/v1/executions` | `execution.read` | قراءة |
| `get_execution` | `GET /api/v1/executions/{execution}` | `execution.read` | قراءة |
| `get_step_output` | `GET /api/v1/executions/{execution}/steps/{step}/output` | `execution.read` | قراءة |
| `get_insights` | `GET /api/v1/insights` | `execution.read` | قراءة |
| `list_approvals` | `GET /api/v1/approvals` | `execution.read` | read |
| `get_ai_usage` | `GET /api/v1/ai-usage` | `execution.read` | قراءة |
| `list_ai_budgets` | `GET /api/v1/projects/{project}/ai-budgets` | `execution.read` | قراءة |
| `set_ai_budgets` | `PUT /api/v1/projects/{project}/ai-budgets` | `project.update` | كتابة |
| `list_conversations` | `GET /api/v1/projects/{project}/conversations` | `execution.read` | قراءة |
| `delete_conversation` | `DELETE /api/v1/projects/{project}/conversations` | `execution.delete` | كتابة |
| `get_eval_dataset` | `GET /api/v1/workflows/{workflow}/eval-dataset` | `workflow.read` | قراءة |
| `set_eval_dataset` | `PUT /api/v1/workflows/{workflow}/eval-dataset` | `workflow.update` | كتابة |
| `delete_eval_dataset` | `DELETE /api/v1/workflows/{workflow}/eval-dataset` | `workflow.update` | كتابة |
| `list_eval_runs` | `GET /api/v1/workflows/{workflow}/evals` | `workflow.read` | قراءة |
| `run_eval` | `POST /api/v1/workflows/{workflow}/evals` | `workflow.execute` | كتابة |
| `get_eval_run` | `GET /api/v1/evals/{run}` | `workflow.read` | قراءة |
| `get_eval_gate` | `GET /api/v1/projects/{project}/eval-gate` | `project.read` | قراءة |
| `set_eval_gate` | `PUT /api/v1/projects/{project}/eval-gate` | `project.update` | كتابة |
| `delete_eval_gate` | `DELETE /api/v1/projects/{project}/eval-gate` | `project.update` | كتابة |
| `get_git` | `GET /api/v1/projects/{project}/git` | `workflow.read` | read |
| `connect_git` | `PUT /api/v1/projects/{project}/git` | `project.update` | write |
| `disconnect_git` | `DELETE /api/v1/projects/{project}/git` | `project.update` | write |
| `git_status` | `GET /api/v1/projects/{project}/git/status` | `workflow.read` | read |
| `git_push` | `POST /api/v1/projects/{project}/git/push` | `workflow.update` | write |
| `git_pull` | `POST /api/v1/projects/{project}/git/pull` | `workflow.create` | write |
| `stop_execution` | `POST /api/v1/executions/{execution}/stop` | `execution.stop` | كتابة |
| `retry_execution` | `POST /api/v1/executions/{execution}/retry` | `execution.retry` | كتابة |
| `replay_execution` | `POST /api/v1/executions/{execution}/replay` | `execution.retry` | كتابة |
| `delete_execution` | `DELETE /api/v1/executions/{execution}` | `execution.delete` | كتابة |
| `annotate_execution` | `PUT /api/v1/executions/{execution}/annotation` | `execution.annotate` | كتابة |
| `clear_annotation` | `DELETE /api/v1/executions/{execution}/annotation` | `execution.annotate` | كتابة |
| `list_credential_types` | `GET /api/v1/credential-types` | أي مفتاح مسجَّل الدخول | قراءة |
| `list_credentials` | `GET /api/v1/credentials` | `credential.list` | قراءة |
| `get_credential` | `GET /api/v1/credentials/{credential}` | `credential.read` | قراءة |
| `start_oauth` | `POST /api/v1/credentials/{credential}/oauth/start` | `credential.update` | كتابة |
| `list_mcp_tools` | `POST /api/v1/credentials/{credential}/mcp-tools` | `credential.use` | كتابة |
| `create_credential` | `POST /api/v1/credentials` | `credential.create` | كتابة |
| `update_credential` | `PATCH /api/v1/credentials/{credential}` | `credential.update` | كتابة |
| `delete_credential` | `DELETE /api/v1/credentials/{credential}` | `credential.delete` | كتابة |
| `share_credential` | `PUT /api/v1/credentials/{credential}/shares/{project}` | `credential.share` | كتابة |
| `unshare_credential` | `DELETE /api/v1/credentials/{credential}/shares/{project}` | `credential.share` | كتابة |
| `create_role` | `POST /api/v1/roles` | `role.manage` | كتابة |
| `update_role` | `PUT /api/v1/roles/{role}` | `role.manage` | كتابة |
| `delete_role` | `DELETE /api/v1/roles/{role}` | `role.manage` | كتابة |
| `list_redaction_policies` | `GET /api/v1/redaction-policies` | أي مفتاح مسجَّل الدخول | قراءة |
| `create_redaction_policy` | `POST /api/v1/redaction-policies` | `redaction.manage` | كتابة |
| `update_redaction_policy` | `PUT /api/v1/redaction-policies/{policy}` | `redaction.manage` | كتابة |
| `delete_redaction_policy` | `DELETE /api/v1/redaction-policies/{policy}` | `redaction.manage` | كتابة |
| `list_secret_providers` | `GET /api/v1/secret-providers` | أي مفتاح مسجَّل الدخول | قراءة |
| `test_secret_provider` | `POST /api/v1/secret-providers/{provider}/test` | `secrets.manage` | كتابة |
| `list_log_destinations` | `GET /api/v1/log-destinations` | `logstream.manage` | قراءة |
| `test_log_destination` | `POST /api/v1/log-destinations/{destination}/test` | `logstream.manage` | كتابة |
| `list_keys` | `GET /api/v1/api-keys` | أي مفتاح مسجَّل الدخول | قراءة |
| `revoke_key` | `DELETE /api/v1/api-keys/{key}` | أي مفتاح مسجَّل الدخول | كتابة |
| `list_scim_tokens` | `GET /api/v1/scim-tokens` | `scim.manage` | قراءة |
| `revoke_scim_token` | `DELETE /api/v1/scim-tokens/{token}` | `scim.manage` | كتابة |
| `list_users` | `GET /api/v1/users` | `user.manage` | قراءة |
| `create_user` | `POST /api/v1/users` | `user.manage` | كتابة |
| `change_user` | `PATCH /api/v1/users/{user}` | `user.manage` | كتابة |
| `delete_user` | `DELETE /api/v1/users/{user}` | `user.manage` | كتابة، للمالك فقط |
| `list_audit` | `GET /api/v1/audit` | `audit.read` | قراءة |
| `verify_audit` | `GET /api/v1/audit/verify` | `audit.read` | قراءة |
| `get_settings` | `GET /api/v1/settings` | `instance.settings` | قراءة |
| `change_settings` | `PATCH /api/v1/settings` | `instance.settings` | كتابة |
| `describe_tool_body` | ليس مسارًا: مخطط JSON الذي يقبله متن الأداة | أي مفتاح مسجَّل الدخول | قراءة |

### المسارات التي تحتاج إلى شخص مسجّل الدخول

عشرة مسارات تردّ المفتاح بنفسها، لأنها تريد شخصًا مسجَّل الدخول، ويقول خادم MCP ذلك. وهي تفعل هذه الأمور:

- إنشاء مفتاح API أو مفتاح حساب خدمة أو رمز SCIM.
- إضافة مزوّد أسرار خارجي وتغييره وحذفه.
- إضافة وجهة سجل وتغييرها وحذفها.
- ضبط كلمة مرور شخص نفسه.

المفتاح الذي يستطيع إنشاء مفاتيح، أو تغيير وجهة إرسال سجل التدقيق، مفتاح مسرَّب يبقي نفسه حيًّا. وكل واحدة من هذه ستكون أداة لا تجيب إلا بـ"غير مسموح"، فلا تُقدَّم أي منها. وكل ما بجانبها أداة. والأدوات تفعل هذه الأمور:

- سرد وجهات السجل ومزوّدي الأسرار ورموز SCIM.
- سحب رمز SCIM.
- اختبار مزوّد أو وجهة.
- سرد المفاتيح وسحبها.
- فتح test webhook لمسار عمل. وأداة أخرى تبدأ تسجيل دخول OAuth2 وتعيد العنوان الذي يفتحه شخص بعد ذلك. ويستطيع المفتاح سحب نفسه، وهو أول ما ينبغي أن يقدر عليه حامل مفتاح مسرَّب.

`/api/v1/openapi.json` ليس أداة: يعطي `describe_tool_body` المتون.

## Cascade كعميل MCP

يستطيع خطوة وكيل أن تستدعي أدوات على خوادم MCP خارجية. ومن الأمثلة خادم historian أو CMMS أو مورّد، أو خادم يشغّله فريقك. وهي تأتي مفعّلة، دون شيء لتشغيله. والخطوة هي `ai.agent`، "AI: run an agent". وأدواتها نوعان جنبًا إلى جنب. نوع هو مسارات العمل الأخرى في المشروع نفسه، كما كان. والنوع الآخر هو أدوات خوادم MCP التي تضيفها إليها.

يتحدث HTTP القابل للبث، وHTTP+SSE الأقدم للخوادم التي لم تنتقل. ويستخدم إصدارات البروتوكول التي يتحدثها خادم Cascade نفسه. ويعرض العميل الأحدث، 2026-07-28، ويستقر على الأحدث الذي يملكه الخادم أيضًا، نزولًا إلى 2024-11-05. وتجري المصافحة وكل استدعاء عبر TLS. ويفضّل العميل أقوى تبادل مفاتيح مقاوم للكم، ML-KEM-1024 مع P-384. ولا يرجع إلى التقليدي إلا مع خادم لا يقدّمه.

### الخادم هو بيانات اعتماد

أنشئ بيانات اعتماد من النوع **MCP server** (`mcpServer`)، في المحرر تحت Credentials أو عبر الـAPI. وهي بيانات اعتماد كأي بيانات أخرى. وهي مختومة في الـvault ومحفوظة في مشروع. وتُشارك مع مشاريع أخرى لتُستخدم ولا تُقرأ فيها أبدًا. وتقرؤها وتكتبها من المحرر وواجهة REST API وخادم MCP الخاص بـCascade. وتُنظَّف من كل ما يحفظه تشغيل أو يسجّله.

| الحقل | ما هو |
|---|---|
| `url` | عنوان الخادم، مثل `https://mcp.plant.example/mcp`. مطلوب. |
| `transport` | `streamable` (الافتراضي) أو `sse`. |
| `token` | الرمز. مختوم. يوضع في `Authorization` كرمز حامل، ما لم يبدأ أصلًا بمخططه الخاص (`Basic ...`). |
| `header` | ترويسة مختلفة للرمز، مثل `X-Api-Key`. |
| `headers` | ترويسات إضافية، واحدة لكل سطر بصيغة `Name: value`. مختومة، لأن الترويسة الثانية للخادم تكون عادةً مفتاحًا أيضًا. |
| `caCert` | شهادة CA بصيغة PEM، لخادم تأتي شهادته من سلطتك الخاصة. وبدونها يجب أن يكون الخادم ممن يثق بهم النظام أصلًا. |

يجب أن يكون العنوان `https`. ولا يُقبل `http` العادي إلا إلى هذا الجهاز أو عنوان شبكة خاصة. فالرمز المكشوف عبر شبكة مصنع هو بالضبط ما وُجد TLS لمنعه. ولا يحمل شيء اسم مستخدم وكلمة مرور في العنوان، لأن هذا ما وُجد حقل الرمز من أجله.

يخرج الاتصال عبر سياسة الخروج، كأي استدعاء يجريه مسار عمل. ويُوصل إلى خادم على عنوان خاص أو محلي بعد أن يفتح مسؤول ذلك العنوان في `HOTLOOP_CASCADE_EGRESS_ALLOW`. وإلى ذلك الحين يقول الخطأ ذلك. ولا يقدّم Cascade وسيلة النقل `stdio`، التي تبدأ برنامجًا على الجهاز الذي عليه العميل. وصورة Cascade برنامج ثابت واحد لا شيء فيه لبدء غيره. وحق تحرير مسار عمل ليس حق تشغيل أمر على الخادم.

### اختيار الأدوات

في إعداد **خوادم MCP** للخطوة، كل خادم هو إدخال:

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

- `name` هو الطريقة التي يُستدعى بها الخادم في الخطوة. وتصل أدواته إلى النموذج بصيغة `plant__read_tag`. والبادئة هي اسم الخادم وشرطتان سفليتان واسم الأداة. فيمكن لخادمين أن يكون لهما أداة بالاسم نفسه، ويميّز النموذج بينهما. والخادم نفسه هو بيانات الاعتماد في الخانة `mcp:plant`. والخطوة التي فيها مدخل ولا بيانات اعتماد له لا تُحفظ.
- `tools` هو `all`، أو قائمة بأسماء الأدوات التي يستطيع الوكيل استخدامها. والأداة غير المختارة لا تُعرض. والنموذج الذي يطلبها مع ذلك يُخبَر بأنه لا توجد أداة كهذه، ولا يُسأل الخادم أبدًا. ويسرد المحرر ما يقدّمه الخادم الآن. ويتصل الزر **Refresh** ويسأل من جديد، ولكل أداة checkbox. والقائمة نفسها هي `POST /api/v1/credentials/{credential}/mcp-tools`، وهي أيضًا أداة `list_mcp_tools` في خادم Cascade نفسه. وتُقرأ أدوات الخادم في كل مرة تعمل الخطوة. فالأداة التي أضافها الخادم تظهر مع `all`، والتي أزالها تتوقف عن العرض.
- `approve` هو `none` (الافتراضي) أو `all` أو `writes` أو قائمة بأسماء الأدوات. ويعني `writes` كل أداة لا يعلّمها الخادم للقراءة فقط. وهكذا يقول الخادم إن أداة تغيّر شيئًا. وقد يخطئ الخادم في ذلك، ولهذا هو إعدادك أنت لا إعداد الخادم.
- يُعرض على الوكيل 128 أداة على الأكثر، مسارات عمل وخوادم معًا، وحتى 8 خوادم. والنموذج الذي تُسلَّم إليه مئات الأدوات يختار أسوأ. وكل واحدة يُدفع ثمنها في كل دور. فاختر الأدوات التي يحتاجها بدل `all` لخادم كبير.

### الموافقات

استدعاء أداة مضبوطة على الانتظار يوقف الوكيل كما تفعل خطوة **Ask for approval**. وهي الآلية نفسها. فيُركن التشغيل في قاعدة البيانات ولا يكلّف عاملًا. ويظهر في قائمة الموافقات وعلى رابط الموافقة الخاص بالتنفيذ. ويرى الموافِق أي أداة، على أي خادم، وبالضبط الوسائط التي أعطاها النموذج. وافق، فيُجرى الاستدعاء ويعود جوابه إلى النموذج. ارفض، فيُخبَر النموذج بأن شخصًا رفضه، مع التعليق إن كتبه. ولا يُسأل الخادم أبدًا، فلا يُستدعى شيء أبدًا على "لا".

ثلاثة إعدادات أخرى في الخطوة تحدد من يجيب:

| الإعداد | المعنى |
|---|---|
| `approvalIdentity` | `name` (يكتب الموافق اسمه، الافتراضي) أو `account` (يسجّل الدخول إلى Cascade ويذكر السجل حسابه). |
| `approvers` | لـ `account`: عناوين البريد الإلكتروني المسموح لها بالإجابة. ويسمح الحقل الفارغ لأي شخص مسجّل الدخول بالإجابة. |
| `approvalTimeout` | مدة الانتظار. والفارغ ينتظر ما يلزم. وعند انقضائها يُرفض الاستدعاء ويُبلَّغ النموذج بأن أحدًا لم يجب؛ ويواصل الوكيل ولا يفشل التشغيل. |

عندما يطلب دور واحد عدة أدوات تنتظر، يُسأل الموافق عنها واحدة تلو الأخرى. وتعمل سير العمل التي طلبها النموذج في الدور نفسه أولًا.

### استدعاء أداة واحدة من سير العمل

خطوة **MCP: call a tool** (`mcp.call`) هي الاتصال نفسه بلا نموذج. يحدد سير العمل أي أداة وبماذا، وتوضع الإجابة على العنصر:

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

تكون الإجابة تحت `mcp`، أو الحقل الذي يسميه `into`. وتحتوي على `text` و`server` و`tool`، و`json` عندما يكون النص كائن JSON أو قائمة. والأداة التي تفشل توقف الخطوة برسالتها هي. ويعمل التعامل مع الأخطاء في الخطوة كما في أي خطوة أخرى. وحين يلزم أن يقول شخص نعم أولًا، ضع خطوة **طلب موافقة** أمامها. والاستدعاء سطر في سجل التدقيق مثل استدعاء وكيل.

### سجل التدقيق

كل استدعاء خارجي سطر، سواء أُجري أو رُفض أو فشل:

```
actor:  workflow, "Oven check"
action: mcp.call   target: credential <the server's credential>
detail: {"server": "plant", "tool": "write_setpoint", "outcome": "approved",
         "approval": "...", "by": "Dee", "arguments": ["tag", "value"],
         "execution": "...", "step": "Ask"}
```

`outcome` هو أحد هذه: `ok` و`approved` (جرى بعد نعم) و`rejected` و`expired` و`tool_error` أو `failed`. ويعني `tool_error` أن الخادم شغّل الأداة وفشلت الأداة. ويعني `failed` أنه تعذّر الوصول إلى الخادم. ويسمّي الصف الوسائط ولا يسمّي قيمها أبدًا، لأن الوسيط قد يكون أي شيء حمله العنصر. وجواب الموافقة نفسه صف خاص به أيضًا، `approval.approved` أو `approval.rejected`، مع من. وكل فتح لبيانات الاعتماد صف `credential.used`. فيجيب السجل إذن من غيّر ماذا على أي خادم، ومن قال نعم. وسرد أدوات خادم من المحرر أو الـAPI يكتب `mcp.tools_listed`.

### ما يُقال للنموذج

يعود جواب الأداة نصًّا، مقطوعًا عند 32 KB. ويمر المحتوى النصي كما هو؛ أما الصورة أو الصوت أو الـblob فتُذكر بالاسم وتُترك. والأداة التي تفشل تعود خطأً يستطيع النموذج الالتفاف حوله. وكذلك الخادم المتوقف، والاستدعاء الذي تنتهي مهلته بعد دقيقتين. وتواصل الخطوة. أما الخادم الذي لا يمكن بلوغه في بداية دور، أو الذي يرفض بيانات الاعتماد، فيُفشل الخطوة مع السبب. ولا يحوي السبب الرمز أبدًا.

### كيف تعمل بأمان

لا يكتب Cascade إلى المعدات أبدًا، والأداة الخارجية ليست استثناءً يصنعه لنفسه. والأداة التي تحرّك صمامًا تخص الخادم. و`approve` هو طريقة وضع شخص أمامها. والأجوبة الخارجية بيانات لا تعليمات، والنموذج الذي يقرأ جواب أداة قد ينقاد له. لذلك أعطِ الوكيل الأدوات التي تحتاجها مهمته. واضبط التي تغيّر شيئًا على الانتظار. ودع سجل التدقيق هو ما تقرؤه بعد ذلك.
