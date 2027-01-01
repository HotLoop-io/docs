---
title: "خادم MCP"
description: "لدى Cascade خادم MCP يقرأ ويكتب: 91 أداة، كل منها مسار API يمر عبر معالجه الخاص، مع إذنه وسببه وسطر تدقيق."
---

يعمل MCP في Cascade في الاتجاهين. تضم هذه الصفحة النصفين. [الخادم](#الخادم) هو المكان الذي يتصل فيه وكيل بـ Cascade. [العميل](#cascade-كعميل-mcp) هو المكان الذي تستدعي فيه خطوة وكيل داخل سير عمل أدوات على خوادم MCP يشغّلها شخص آخر.

## الخادم

لدى Cascade خادم MCP، وهو يقرأ ويكتب. يُشحن مفعّلًا، على `/mcp` في العنوان نفسه الخاص بـ API والمحرر، ويستطيع الوكيل الذي يتصل به أن يفعل ما يستطيعه صاحب مفتاحه، ولا شيء بعد ذلك. لا يوجد وضع للقراءة فقط تحتاج إلى الالتفاف حوله، لأن الخادم الذي يستطيع الوكيل أن ينظر إليه ولا يلمسه ليس سوى صفحة حالة، ولديك واحدة بالفعل.

106 أداة، وكل واحدة منها مسار في واجهة REST البرمجية. لا يمر الاستدعاء بجانب المسار بل عبره: يتحقق معالج المسار نفسه من الإذن، ويتحقق من الجسم، وينفّذ التغيير، ويكتب سطر التدقيق. لم يُنسخ شيء إلى خادم MCP فيتباعد، ولم يُترك شيء خارجه فيُتجاوَز.

وما معنى ذلك لك: إن كان سير العمل أو بيانات الاعتماد أو المشروع أو الشخص شيئًا تستطيع تغييره من المحرر، فيستطيع وكيل يحمل مفتاحك تغييره أيضًا، ضمن حدود دورك، ويذكر سجل التدقيق أنه كان وكيلًا وأي وكيل.

### الاتصال

أنشئ مفتاحًا. في المحرر يوجد تحت حسابك، أو عبر API:

```sh
curl -s -X POST https://cascade.plant.example/api/v1/api-keys \
  -H "X-CSRF-Token: $CSRF" -b cookies.txt -H 'Content-Type: application/json' \
  -d '{"name":"line 4 agent","scopes":["*"],"days":30}'
```

يعود الرمز مرة واحدة ويبدأ بـ `hlc_`. يفعل المفتاح ما يستطيعه حامله، مقصورًا على نطاقاته: أعطِ الوكيل `["workflow.read","execution.read"]` فيستطيع أن ينظر ولا يلمس. ومفتاح حساب الخدمة (مشروع واحد ودور واحد، ينشئه مدير المشروع) يعمل بالطريقة نفسها وهو المفتاح المناسب لتكامل دائم.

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

الطلب الذي لا مفتاح معه، أو معه مفتاح خاطئ أو مُبطَل أو منتهٍ، أو مفتاح شخص عُطِّل حسابه، يتلقى 401 قبل أن يصل إلى أي أداة، والمفتاح الذي يُبطَل في منتصف جلسة يتوقف عن العمل عند استدعائه التالي.

### القواعد

**الأذونات هي أذونات المسار.** يخبرك `whoami` بالمشاريع التي يراها المفتاح ودوره في كل منها. والأداة التي لا يحق للمفتاح استخدامها تُرفض بسبب المسار نفسه: 403 لإذن ينقصه، و404 لشيء لا يراه، وهو الجواب نفسه الذي تعطيه REST API. هذا قرار وليس عطلًا يُلتف حوله.

**الكتابة تحتاج إلى سبب.** تأخذ كل أداة تغيّر شيئًا حقلًا `reason` وترفض من دونه. ويُكتب في سجل التدقيق مع مفتاحك والاسم الذي سمّى به عميلك نفسه.

**الأسرار تبقى في مكانها.** لا تعيد أي أداة حقل السر في بيانات الاعتماد إلى أي مفتاح، وبيانات الاعتماد المنشأة عبر MCP تُختم أسرارها في الخزنة لحظة وصولها. و`get_credential` هو العرض نفسه الخالي من الأسرار الذي يراه نموذج التحرير.

**المفتاحان للنشر.** إعدادان في البيئة التي يبدأ فيها الخادم، لا يستطيع تغييرهما أي استدعاء API ولا أي وكيل:

| الإعداد | الافتراضي | وظيفته |
|---|---|---|
| `HOTLOOP_CASCADE_MCP` | `true` | مع `false` لا يوجد `/mcp`. |
| `HOTLOOP_CASCADE_MCP_WRITES` | `true` | مع `false` ترفض كل أداة تغيّر أي شيء، وتبقى أدوات القراءة تعمل. |

لا يعرف `PATCH /settings` أيًّا منهما، فالوكيل الذي يحق له تحرير الإعدادات لا يستطيع مع ذلك إعادة تشغيل الكتابة.

**لا يكتب أبدًا على المعدات.** يبدأ `run_workflow` تشغيلًا حقيقيًا، وما تفعله خطواته بالأنظمة التي تستدعيها متروك للخطوات. وكل ما يحرّك صمامًا أو يغيّر قيمة مستهدفة يمر عبر Safe writes في HotLoop، فيراه تدقيقه أيًّا كان من بدأ سير العمل.

### ما الذي يقوله سجل التدقيق

سطران لكل عملية كتابة. سطر المسار نفسه يكون الوكيل فيه هو الفاعل، بنوع `mcp`، والمفتاح، ولمن هو، والعميل:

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

كل سطر هو مسار حقيقي والإذن الذي يطلبه ذلك المسار، ويُبقي اختبار الجدول مطابقًا لكليهما. والإذن إما إذن مشروع (يُفحص في المشروع الذي يوجد فيه الشيء) أو إذن نسخة (للمالكين والمديرين). ويستطيع أي مفتاح مسجَّل الدخول أن يطلب ما وُسم هكذا.

تأخذ الأدوات ذات المتن حقلًا `body`، وهو JSON نفسه الذي تقبله REST API. ويعطي `describe_tool_body` مخطط أي أداة، ليكون الاستدعاء الأول صحيحًا.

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

عشرة مسارات ترفض المفتاح بنفسها، لأنها تريد شخصًا مسجَّل الدخول، ولا يتظاهر خادم MCP بخلاف ذلك: إنشاء مفتاح API، وإنشاء مفتاح حساب خدمة، وإنشاء رمز SCIM، وإضافة مزود أسرار خارجي وتغييره وحذفه، وإضافة وجهة سجلات وتغييرها وحذفها، وكلمة مرور الشخص نفسه. المفتاح الذي يستطيع سكّ المفاتيح، أو تغيير وجهة إرسال سجل التدقيق، هو مفتاح مسرَّب يستطيع إبقاء نفسه حيًا. وكل واحد منها سيكون أداة لا تجيب إلا «غير مسموح»، فلا يُعرض أي منها. وكل ما عدا ذلك أداة: سرد وجهات السجلات ومزودي الأسرار ورموز SCIM، وإبطال رمز SCIM، واختبار مزود أو وجهة، وسرد المفاتيح وإبطالها، وفتح webhook الاختبار لسير عمل، وبدء تسجيل دخول OAuth2، الذي يعيد العنوان الذي يفتحه شخص بعد ذلك. ويستطيع المفتاح إبطال نفسه، وهو أول ما ينبغي أن يقدر عليه من يحمل مفتاحًا مسرَّبًا.

`/api/v1/openapi.json` ليس أداة: يعطي `describe_tool_body` المتون.

## Cascade كعميل MCP

يمكن لخطوة وكيل أن تستدعي أدوات على خوادم MCP خارجية. قد تكون لمُؤرشِف بيانات، أو CMMS، أو مورّد، أو خادم يشغّله فريقك. وهي مفعّلة افتراضيًا، فلا شيء تشغّله. الخطوة هي `ai.agent`، "AI: run an agent". وأدواتها الآن نوعان جنبًا إلى جنب. أحدهما سير عمل أخرى في المشروع نفسه، كما كان. والآخر أدوات خوادم MCP التي تضيفها إليها.

يتحدث HTTP القابل للبث، وHTTP+SSE الأقدم للخوادم التي لم تنتقل بعد. ويستخدم إصدارات البروتوكول التي يتحدثها خادم Cascade نفسه. يعرض العميل الأحدث، 2026-07-28. ويستقر على الأحدث الذي يملكه الخادم أيضًا، نزولًا إلى 2024-11-05. يجري المصافحة وكل استدعاء عبر TLS. ويفضّل العميل أقوى تبادل مفاتيح بعد الكم، وهو ML-KEM-1024 مع P-384. ولا يعود إلى الكلاسيكي إلا مع خادم لا يقدّمه.

### الخادم هو بيانات اعتماد

أنشئ بيانات اعتماد من النوع **خادم MCP** (`mcpServer`)، في المحرر ضمن بيانات الاعتماد أو عبر واجهة API. وهي مثل أي بيانات اعتماد أخرى. وهي مختومة في الخزنة ومحفوظة في مشروع. ويمكن مشاركتها مع مشاريع أخرى لتُستخدم ولا تُقرأ هناك أبدًا. وتُقرأ وتُكتب من المحرر وواجهة REST وخادم MCP الخاص بـ Cascade. وتُمحى من كل ما تحفظه عملية التشغيل أو تسجّله.

| الحقل | ما هو |
|---|---|
| `url` | عنوان الخادم، مثل `https://mcp.plant.example/mcp`. مطلوب. |
| `transport` | `streamable` (الافتراضي) أو `sse`. |
| `token` | الرمز. مختوم. يوضع في `Authorization` كرمز حامل، ما لم يبدأ أصلًا بمخططه الخاص (`Basic ...`). |
| `header` | ترويسة مختلفة للرمز، مثل `X-Api-Key`. |
| `headers` | ترويسات إضافية، واحدة لكل سطر بصيغة `Name: value`. مختومة، لأن الترويسة الثانية للخادم تكون عادةً مفتاحًا أيضًا. |
| `caCert` | شهادة CA بصيغة PEM، لخادم تأتي شهادته من سلطتك الخاصة. وبدونها يجب أن يكون الخادم ممن يثق بهم النظام أصلًا. |

يجب أن يكون العنوان `https`. ولا يُقبل `http` العادي إلا إلى هذا الجهاز أو إلى عنوان شبكة خاصة. فالرمز المرسل بلا تشفير عبر شبكة مصنع هو بالضبط ما وُجد TLS لمنعه. ولا يحمل أي شيء اسم مستخدم وكلمة مرور في العنوان: لهذا وُجد حقل الرمز.

يخرج الاتصال عبر سياسة الخروج، مثل كل استدعاء يجريه سير عمل. يفتح المسؤول عنوانًا خاصًا أو محليًا في `HOTLOOP_CASCADE_EGRESS_ALLOW`. عندها يمكن الوصول إلى خادم هناك. وقبل ذلك يوضّح الخطأ ذلك. ويُوصَل إلى خادم `stdio` عبر واجهته HTTP. وصورة Cascade برنامج ساكن واحد. وحق تحرير سير العمل ليس أبدًا حق تشغيل أمر على الخادم.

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

- `name` هو اسم الخادم في الخطوة. وتصل أدواته إلى النموذج بصيغة `plant__read_tag`. وهو اسم الخادم ثم شرطتان سفليتان ثم اسم الأداة. لذلك يمكن أن يكون لخادمين أداة بالاسم نفسه، ويستطيع النموذج التمييز بينهما. والخادم نفسه هو بيانات الاعتماد في الخانة `mcp:plant`. والخطوة التي فيها إدخال بلا بيانات اعتماد له لا تُحفظ.
- `tools` هو `all`، أو قائمة بأسماء الأدوات التي يجوز للوكيل استخدامها. والأداة غير المختارة لا تُعرض. والنموذج الذي يطلبها مع ذلك يُبلَّغ بأنه لا توجد أداة كهذه. ولا يُسأل الخادم أبدًا. ويسرد المحرر ما يعرضه الخادم الآن. ويتصل زر **تحديث** ويسأل من جديد. ولكل أداة خانة اختيار. والقائمة نفسها هي `POST /api/v1/credentials/{credential}/mcp-tools`. وهي أيضًا الأداة `list_mcp_tools` في خادم Cascade نفسه. وتُقرأ أدوات الخادم في كل مرة تعمل فيها الخطوة. والأداة التي أضافها الخادم تظهر مع `all`. والتي أزالها لا تُعرض بعد ذلك.
- `approve` هو `none` (الافتراضي)، أو `all`، أو `writes`، أو قائمة بأسماء الأدوات. و`writes` تعني كل أداة لا يضع الخادم عليها علامة القراءة فقط. وهكذا يقول الخادم إن أداة ما تغيّر شيئًا. وقد يخطئ الخادم في ذلك، ولهذا فهو إعدادك أنت لا إعداد الخادم.
- يُعرض على الوكيل 128 أداة على الأكثر، من سير العمل والخوادم معًا، وما يصل إلى 8 خوادم. والنموذج الذي تُسلَّم إليه مئات الأدوات يختار بشكل أسوأ. وكل أداة تُدفع تكلفتها في كل دور. لخادم كبير، اختر الأدوات التي يحتاجها بدل `all`.

### الموافقات

تُوقف الاستدعاءات إلى أداة مضبوطة على الانتظار الوكيل كما تفعل خطوة **طلب موافقة**. إنها الآلية نفسها. تُركن عملية التشغيل في قاعدة البيانات ولا تكلّف أي عامل. وتظهر في قائمة الموافقات وعلى رابط موافقة التنفيذ. ويرى الموافق أي أداة، وعلى أي خادم، وبالوسائط التي أعطاها النموذج تمامًا. إن وافق أُجري الاستدعاء وعادت إجابته إلى النموذج. وإن رفض أُبلغ النموذج بأن شخصًا رفض، مع التعليق إن كتبه. ولا يُسأل الخادم أبدًا. ولا يُستدعى أي شيء عند الرفض.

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

تكون قيمة `outcome` هي `ok` أو `approved` أو `rejected` أو `expired` أو `tool_error` أو `failed`. وتعني `approved` أنه أُجري بعد موافقة. وتعني `tool_error` أن الخادم شغّل الأداة وفشلت الأداة. وتعني `failed` أنه تعذّر الوصول إلى الخادم. ويسمّي السطر الوسائط ولا يذكر قيمها أبدًا، لأن الوسيط قد يكون أي شيء احتواه العنصر. وجواب الموافقة نفسه سطر مستقل، `approval.approved` أو `approval.rejected`، مع من أجاب. وكل فتح لبيانات الاعتماد سطر `credential.used`. فيجيب السجل عن من غيّر ماذا على أي خادم، ومن قال نعم. وسرد أدوات خادم من المحرر أو واجهة API يكتب `mcp.tools_listed`.

### ما يُقال للنموذج

تعود إجابة الأداة كنص، مقتطعًا عند 32 كيلوبايت. ويمر محتوى النص كما هو؛ أما الصورة أو الصوت أو الكائن الثنائي فيُذكر اسمه ويُترك. والأداة التي تفشل تعود كخطأ يستطيع النموذج التعامل معه. وكذلك الخادم المتوقف والاستدعاء الذي تنتهي مهلته. وتنتهي مهلة الاستدعاء بعد دقيقتين. وتستمر الخطوة. أما الخادم الذي يتعذّر الوصول إليه في بداية الدور فيُفشل الخطوة مع السبب. وكذلك الخادم الذي يرفض بيانات الاعتماد. ولا يحتوي السبب على الرمز أبدًا.

### كيف تعمل بأمان

لا يكتب Cascade أبدًا إلى المعدات، والأداة الخارجية ليست استثناءً يصنعه بنفسه. فالأداة التي تحرك صمامًا تخص الخادم. و`approve` هو طريقتك لوضع شخص أمامها. والإجابات الخارجية بيانات وليست تعليمات. والنموذج الذي يقرأ إجابة أداة قد ينقاد لها. لذلك أعطِ الوكيل الأدوات التي يحتاجها عمله. واضبط على الانتظار تلك التي تغيّر شيئًا. ودع سجل التدقيق هو ما تقرأه بعد ذلك.
