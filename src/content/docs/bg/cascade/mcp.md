---
title: "MCP сървърът"
description: "Cascade има MCP сървър, който чете и записва: 106 инструмента, всеки маршрут на API със собствен обработчик, свое право, причина и ред в одита."
---

MCP работи в двете посоки в Cascade и тази страница има двете половини. [Сървърът](#сървърът) е мястото, където агент се свързва с Cascade. [Клиентът](#cascade-като-mcp-клиент) е мястото, където стъпка на агент във вътрешността на работен процес извиква инструменти на MCP сървъри, които някой друг поддържа.

## Сървърът

Cascade има MCP сървър и той чете и пише. Доставя се включен, на `/mcp` на същия адрес като API и редактора. Агент, който се свърже с него, може да прави каквото може човекът зад ключа му, и нищо отвъд това. Няма режим само за четене, който да заобикаляте. Сървър, който агент може да гледа и да не пипа, е страница за състоянието, а такава вече имате.

106 инструмента и всеки от тях е маршрут на REST API. Извикването минава през маршрута и никога встрани от него. Собственият обработчик на маршрута проверява разрешението, валидира тялото, прави промяната и записва реда за одит. Нищо не е копирано в MCP сървъра, за да се разминава, и нищо не е оставено извън него, за да се прескача.

За вас това означава, че агент, който държи ключа ви, може да променя всичко, което можете да променяте от редактора, било то работен процес, идентификационни данни, проект или човек. Той работи в границите на вашата роля, а журналът за одит казва, че е бил агент и кой.

### Свързване

Направете ключ. В редактора е под вашия акаунт, или чрез API:

```sh
curl -s -X POST https://cascade.plant.example/api/v1/api-keys \
  -H "X-CSRF-Token: $CSRF" -b cookies.txt -H 'Content-Type: application/json' \
  -d '{"name":"line 4 agent","scopes":["*"],"days":30}'
```

Токенът се връща веднъж и започва с `hlc_`. Ключът прави каквото може неговият притежател, ограничено до обхватите му. Дайте на агент `["workflow.read","execution.read"]` и той може да гледа и да не пипа. Ключът на служебен акаунт работи по същия начин, с един проект, една роля и администратор на проект, който го е направил. Това е правилният ключ за постоянна интеграция.

След това насочете клиента към `/mcp` и изпратете ключа като bearer токен. Транспортът, който говори, е streamable HTTP:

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

Заявка без ключ, с грешен, с отнет или изтекъл, или такъв, чийто човек е изключен, получава 401, преди да стигне до инструмент. Ключ, отнет по средата на сесия, спира да работи при следващото си извикване.

### Правилата

**Разрешенията са на маршрута.** `whoami` казва кои проекти може да вижда ключът и ролята му във всеки. Инструмент, който ключът не може да ползва, се отказва със собствената причина на маршрута. Това е 403 за разрешение, което липсва, и 404 за нещо, което не може да види, същите отговори, които дава REST API. Това е решение, а не грешка, която да се заобикаля.

**Записът изисква причина.** Всеки инструмент, който променя нещо, приема `reason` и отказва без него. Записва се в журнала за одит с вашия ключ и името, което клиентът ви си е дал.

**Тайните остават на мястото си.** Никой инструмент не връща тайното поле на идентификационни данни на никой ключ. Идентификационни данни, създадени през MCP, имат тайните си запечатани в трезора още при пристигането. `get_credential` е същият изглед без тайни, който има формата за редакция.

**Превключвателите са на внедряването.** Две настройки седят в средата, в която стартира сървърът, извън обсега на всяко API извикване или агент:

| Настройка | По подразбиране | Какво прави |
|---|---|---|
| `HOTLOOP_CASCADE_MCP` | `true` | При `false` `/mcp` го няма. |
| `HOTLOOP_CASCADE_MCP_WRITES` | `true` | При `false` всеки инструмент, който променя нещо, отказва, а тези, които четат, продължават да работят. |

`PATCH /settings` не познава никоя от двете, така че агент, който може да редактира настройките, все пак не може да включи записите обратно.

**Никога не пише към оборудване.** `run_workflow` започва истинско изпълнение, а какво правят стъпките му със системите, които извикват, зависи от стъпките. Всичко, което движи клапан или променя зададена стойност, минава през Safe writes на HotLoop. Одитът на тази порта го вижда, който и да е започнал работния процес.

### Какво казва журналът за одит

Два реда за един запис. Собственият ред на маршрута има агента като действащо лице, с тип `mcp`, ключа, чий е той, и клиента:

```
actor:  mcp, "line 4 agent (service@plant.example) via claude-desktop"
action: workflow.created
```

И един ред на инструмента, с причината, записан независимо дали маршрутът е казал да или е отказал:

```
action: mcp.write   target: create_workflow
detail: {"reason": "the line 4 oven needs a setpoint workflow", "method": "POST", "path": "/api/v1/workflows", "status": 201}
```

`list_audit` с `action=mcp.write` е всяка промяна, направена от агент, и защо.

### Инструментите

Всеки ред е истински маршрут и разрешението, което този маршрут иска. Тест държи таблицата вярна и за двете. Разрешението е разрешение на проект, проверявано в проекта, в който е обектът, или на инстанция, държано от собственици и администратори. Всеки влязъл ключ може да поиска отбелязаните така.

Инструментите с тяло приемат `body`, същия JSON, който приема REST API. `describe_tool_body` дава схемата на всеки инструмент, така че първото повикване да е вярно.

| Инструмент | Маршрут | Право | Вид |
|---|---|---|---|
| `get_version` | `GET /api/v1/version` | всеки ключ с вписан потребител | четене |
| `whoami` | `GET /api/v1/me` | всеки ключ с вписан потребител | четене |
| `list_permissions` | `GET /api/v1/permissions` | всеки ключ с вписан потребител | четене |
| `list_roles` | `GET /api/v1/roles` | всеки ключ с вписан потребител | четене |
| `get_role` | `GET /api/v1/roles/{role}` | всеки ключ с вписан потребител | четене |
| `list_projects` | `GET /api/v1/projects` | `project.read` | четене |
| `get_project` | `GET /api/v1/projects/{project}` | `project.read` | четене |
| `create_project` | `POST /api/v1/projects` | `project.create` | запис |
| `rename_project` | `PATCH /api/v1/projects/{project}` | `project.update` | запис |
| `delete_project` | `DELETE /api/v1/projects/{project}` | `project.delete` | запис |
| `list_members` | `GET /api/v1/projects/{project}/members` | `project.read` | четене |
| `set_member` | `PUT /api/v1/projects/{project}/members/{user}` | `project.members` | запис |
| `remove_member` | `DELETE /api/v1/projects/{project}/members/{user}` | `project.members` | запис |
| `list_service_accounts` | `GET /api/v1/projects/{project}/service-accounts` | `project.members` | четене |
| `list_workflows` | `GET /api/v1/workflows` | `workflow.read` | четене |
| `get_workflow` | `GET /api/v1/workflows/{workflow}` | `workflow.read` | четене |
| `create_workflow` | `POST /api/v1/workflows` | `workflow.create` | запис |
| `save_workflow` | `PUT /api/v1/workflows/{workflow}` | `workflow.update` | запис |
| `delete_workflow` | `DELETE /api/v1/workflows/{workflow}` | `workflow.delete` | запис |
| `listen_workflow` | `POST /api/v1/workflows/{workflow}/listen` | `workflow.execute` | запис |
| `activate_workflow` | `POST /api/v1/workflows/{workflow}/activate` | `workflow.activate` | запис |
| `deactivate_workflow` | `POST /api/v1/workflows/{workflow}/deactivate` | `workflow.activate` | запис |
| `run_workflow` | `POST /api/v1/workflows/{workflow}/run` | `workflow.execute` | запис |
| `move_workflow` | `PUT /api/v1/workflows/{workflow}/folder` | `workflow.update` | запис |
| `list_workflow_versions` | `GET /api/v1/workflows/{workflow}/versions` | `workflow.read` | четене |
| `get_workflow_version` | `GET /api/v1/workflows/{workflow}/versions/{version}` | `workflow.read` | четене |
| `diff_workflow_versions` | `GET /api/v1/workflows/{workflow}/diff` | `workflow.read` | четене |
| `restore_workflow_version` | `POST /api/v1/workflows/{workflow}/versions/{version}/restore` | `workflow.update` | запис |
| `label_workflow_version` | `PUT /api/v1/workflows/{workflow}/versions/{version}/label` | `workflow.update` | запис |
| `preview_expression` | `POST /api/v1/workflows/{workflow}/preview` | `workflow.read` | четене |
| `list_expression_functions` | `GET /api/v1/expression/functions` | всеки ключ с вписан потребител | четене |
| `list_step_types` | `GET /api/v1/step-types` | всеки ключ с вписан потребител | четене |
| `shape_step` | `POST /api/v1/step-types/{type}/{version}/shape` | всеки ключ с вписан потребител | четене |
| `list_folders` | `GET /api/v1/folders` | `folder.read` | четене |
| `create_folder` | `POST /api/v1/folders` | `folder.create` | запис |
| `update_folder` | `PATCH /api/v1/folders/{folder}` | `folder.update` | запис |
| `delete_folder` | `DELETE /api/v1/folders/{folder}` | `folder.delete` | запис |
| `list_variables` | `GET /api/v1/variables` | `variable.read` | четене |
| `create_variable` | `POST /api/v1/variables` | `variable.create` | запис |
| `update_variable` | `PUT /api/v1/variables/{variable}` | `variable.update` | запис |
| `delete_variable` | `DELETE /api/v1/variables/{variable}` | `variable.delete` | запис |
| `list_executions` | `GET /api/v1/executions` | `execution.read` | четене |
| `get_execution` | `GET /api/v1/executions/{execution}` | `execution.read` | четене |
| `get_step_output` | `GET /api/v1/executions/{execution}/steps/{step}/output` | `execution.read` | четене |
| `get_insights` | `GET /api/v1/insights` | `execution.read` | четене |
| `list_approvals` | `GET /api/v1/approvals` | `execution.read` | read |
| `get_ai_usage` | `GET /api/v1/ai-usage` | `execution.read` | четене |
| `list_ai_budgets` | `GET /api/v1/projects/{project}/ai-budgets` | `execution.read` | четене |
| `set_ai_budgets` | `PUT /api/v1/projects/{project}/ai-budgets` | `project.update` | запис |
| `list_conversations` | `GET /api/v1/projects/{project}/conversations` | `execution.read` | четене |
| `delete_conversation` | `DELETE /api/v1/projects/{project}/conversations` | `execution.delete` | запис |
| `get_eval_dataset` | `GET /api/v1/workflows/{workflow}/eval-dataset` | `workflow.read` | четене |
| `set_eval_dataset` | `PUT /api/v1/workflows/{workflow}/eval-dataset` | `workflow.update` | запис |
| `delete_eval_dataset` | `DELETE /api/v1/workflows/{workflow}/eval-dataset` | `workflow.update` | запис |
| `list_eval_runs` | `GET /api/v1/workflows/{workflow}/evals` | `workflow.read` | четене |
| `run_eval` | `POST /api/v1/workflows/{workflow}/evals` | `workflow.execute` | запис |
| `get_eval_run` | `GET /api/v1/evals/{run}` | `workflow.read` | четене |
| `get_eval_gate` | `GET /api/v1/projects/{project}/eval-gate` | `project.read` | четене |
| `set_eval_gate` | `PUT /api/v1/projects/{project}/eval-gate` | `project.update` | запис |
| `delete_eval_gate` | `DELETE /api/v1/projects/{project}/eval-gate` | `project.update` | запис |
| `get_git` | `GET /api/v1/projects/{project}/git` | `workflow.read` | read |
| `connect_git` | `PUT /api/v1/projects/{project}/git` | `project.update` | write |
| `disconnect_git` | `DELETE /api/v1/projects/{project}/git` | `project.update` | write |
| `git_status` | `GET /api/v1/projects/{project}/git/status` | `workflow.read` | read |
| `git_push` | `POST /api/v1/projects/{project}/git/push` | `workflow.update` | write |
| `git_pull` | `POST /api/v1/projects/{project}/git/pull` | `workflow.create` | write |
| `stop_execution` | `POST /api/v1/executions/{execution}/stop` | `execution.stop` | запис |
| `retry_execution` | `POST /api/v1/executions/{execution}/retry` | `execution.retry` | запис |
| `replay_execution` | `POST /api/v1/executions/{execution}/replay` | `execution.retry` | запис |
| `delete_execution` | `DELETE /api/v1/executions/{execution}` | `execution.delete` | запис |
| `annotate_execution` | `PUT /api/v1/executions/{execution}/annotation` | `execution.annotate` | запис |
| `clear_annotation` | `DELETE /api/v1/executions/{execution}/annotation` | `execution.annotate` | запис |
| `list_credential_types` | `GET /api/v1/credential-types` | всеки ключ с вписан потребител | четене |
| `list_credentials` | `GET /api/v1/credentials` | `credential.list` | четене |
| `get_credential` | `GET /api/v1/credentials/{credential}` | `credential.read` | четене |
| `start_oauth` | `POST /api/v1/credentials/{credential}/oauth/start` | `credential.update` | запис |
| `list_mcp_tools` | `POST /api/v1/credentials/{credential}/mcp-tools` | `credential.use` | запис |
| `create_credential` | `POST /api/v1/credentials` | `credential.create` | запис |
| `update_credential` | `PATCH /api/v1/credentials/{credential}` | `credential.update` | запис |
| `delete_credential` | `DELETE /api/v1/credentials/{credential}` | `credential.delete` | запис |
| `share_credential` | `PUT /api/v1/credentials/{credential}/shares/{project}` | `credential.share` | запис |
| `unshare_credential` | `DELETE /api/v1/credentials/{credential}/shares/{project}` | `credential.share` | запис |
| `create_role` | `POST /api/v1/roles` | `role.manage` | запис |
| `update_role` | `PUT /api/v1/roles/{role}` | `role.manage` | запис |
| `delete_role` | `DELETE /api/v1/roles/{role}` | `role.manage` | запис |
| `list_redaction_policies` | `GET /api/v1/redaction-policies` | всеки ключ с вписан потребител | четене |
| `create_redaction_policy` | `POST /api/v1/redaction-policies` | `redaction.manage` | запис |
| `update_redaction_policy` | `PUT /api/v1/redaction-policies/{policy}` | `redaction.manage` | запис |
| `delete_redaction_policy` | `DELETE /api/v1/redaction-policies/{policy}` | `redaction.manage` | запис |
| `list_secret_providers` | `GET /api/v1/secret-providers` | всеки ключ с вписан потребител | четене |
| `test_secret_provider` | `POST /api/v1/secret-providers/{provider}/test` | `secrets.manage` | запис |
| `list_log_destinations` | `GET /api/v1/log-destinations` | `logstream.manage` | четене |
| `test_log_destination` | `POST /api/v1/log-destinations/{destination}/test` | `logstream.manage` | запис |
| `list_keys` | `GET /api/v1/api-keys` | всеки ключ с вписан потребител | четене |
| `revoke_key` | `DELETE /api/v1/api-keys/{key}` | всеки ключ с вписан потребител | запис |
| `list_scim_tokens` | `GET /api/v1/scim-tokens` | `scim.manage` | четене |
| `revoke_scim_token` | `DELETE /api/v1/scim-tokens/{token}` | `scim.manage` | запис |
| `list_users` | `GET /api/v1/users` | `user.manage` | четене |
| `create_user` | `POST /api/v1/users` | `user.manage` | запис |
| `change_user` | `PATCH /api/v1/users/{user}` | `user.manage` | запис |
| `delete_user` | `DELETE /api/v1/users/{user}` | `user.manage` | запис, само собственик |
| `list_audit` | `GET /api/v1/audit` | `audit.read` | четене |
| `verify_audit` | `GET /api/v1/audit/verify` | `audit.read` | четене |
| `get_settings` | `GET /api/v1/settings` | `instance.settings` | четене |
| `change_settings` | `PATCH /api/v1/settings` | `instance.settings` | запис |
| `describe_tool_body` | не е маршрут: JSON схемата, която приема тялото на инструмента | всеки ключ с вписан потребител | четене |

### Маршрути, които изискват влязъл човек

Десет маршрута сами отхвърлят ключ, защото искат влязъл човек, и MCP сървърът го казва. Те създават API ключ, създават ключ на служебен акаунт, създават SCIM токен, добавят, променят и изтриват външен доставчик на тайни, добавят, променят и изтриват дестинация за логове и задават собствената парола на човек. Ключ, който може да сече ключове или да променя къде се изпращат одитните логове, е изтекъл ключ, който се поддържа жив. Всеки от тях би бил инструмент, който винаги ще отговаря само „не е позволено“, така че никой не се предлага. Всичко до тях е инструмент. Инструменти изброяват дестинациите за логове, доставчиците на тайни и SCIM токените, отнемат SCIM токен, тестват доставчик или дестинация, изброяват и отнемат ключове и отварят тестовата уеб кука на работен процес. Друг започва OAuth2 вход и връща адреса, който човек след това отваря. Ключ може да отнеме самия себе си, което е първото, което притежателят на изтекъл ключ трябва да може.

`/api/v1/openapi.json` не е инструмент: `describe_tool_body` дава телата.

## Cascade като MCP клиент

Стъпка на агент може да извиква инструменти на външни MCP сървъри, например на историк, на CMMS, на доставчик или на такъв, който вашият екип поддържа. Доставя се включена, без нищо за превключване. Стъпката е `ai.agent`, „AI: run an agent“. Инструментите ѝ са от два вида един до друг: други работни процеси в същия проект, както преди, и инструментите на MCP сървърите, които ѝ добавите.

Говори поточен HTTP и по-старото HTTP+SSE за сървъри, които не са преминали. Използва версиите на протокола, които говори собственият сървър на Cascade, така че клиентът предлага най-новата, 2026-07-28, и се спира на най-новата, която има и сървърът, чак до 2024-11-05. Ръкостискането и всяко извикване минават през TLS. Клиентът предпочита най-силната постквантова обмяна на ключове, ML-KEM-1024 с P-384, и се връща към класическа само за сървър, който не я предлага.

### Сървърът е идентификационни данни

Създайте идентификационни данни от тип **MCP server** (`mcpServer`), в редактора под Credentials или през API. Те са идентификационни данни като всички останали. Запечатани са в трезора, пазят се в проект и се споделят в други проекти, за да се ползват и никога да не се четат там. Четат се и се пишат от редактора, REST API и собствения MCP сървър на Cascade и се изчистват от всичко, което изпълнението запазва или записва в лога.

| Поле | Какво е |
|---|---|
| `url` | Адресът на сървъра, например `https://mcp.plant.example/mcp`. Задължително. |
| `transport` | `streamable` (по подразбиране) или `sse`. |
| `token` | Токенът. Запечатан. Отива в `Authorization` като bearer токен, освен ако вече не започва със собствена схема (`Basic ...`). |
| `header` | Друг хедър за токена, например `X-Api-Key`. |
| `headers` | Още хедъри, по един `Name: value` на ред. Запечатани, защото вторият хедър на сървъра обикновено също е ключ. |
| `caCert` | CA сертификат в PEM, за сървър, чийто сертификат идва от ваш собствен орган. Без него сървърът трябва да е такъв, на който системата вече се доверява. |

Адресът трябва да е `https`. Обикновен `http` се приема само към тази машина или адрес от частна мрежа. Токен в чист вид през заводска мрежа е точно това, което TLS е там, за да предотврати. Нищо не носи потребителско име и парола в адреса, защото за това е полето за токена.

Връзката излиза през политиката за изходящ трафик, като всяко извикване на работен процес. Сървър на частен или локален адрес се достига, след като администратор е отворил този адрес в `HOTLOOP_CASCADE_EGRESS_ALLOW`, и дотогава грешката го казва. Cascade не предлага транспорта `stdio`, който стартира програма на машината, на която е клиентът. Образът на Cascade е една статична програма без нищо, с което да се стартира друга, а правото да редактираш работен процес не е право да изпълняваш команда на сървъра.

### Избор на инструменти

В настройката **MCP сървъри** на стъпката всеки сървър е запис:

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

- `name` е как се нарича сървърът в стъпката. Инструментите му стигат до модела като `plant__read_tag`. Представката е името на сървъра, две долни черти и името на инструмента, така че два сървъра могат да имат инструмент със същото име и моделът може да ги различи. Самият сървър е идентификационните данни в слота `mcp:plant`, а стъпка със запис и без идентификационни данни за него не се запазва.
- `tools` е `all` или списък с имената на инструментите, които агентът може да ползва. Инструмент, който не е избран, не се предлага, а на модел, който го поиска все пак, се казва, че няма такъв инструмент, докато сървърът никога не се пита. Редакторът изброява какво предлага сървърът сега. Бутонът **Refresh** се свързва и пита отново, а всеки инструмент има квадратче. Същият списък е `POST /api/v1/credentials/{credential}/mcp-tools` и е също инструментът `list_mcp_tools` на собствения сървър на Cascade. Инструментите на сървъра се четат при всяко изпълнение на стъпката, така че инструмент, който сървърът е добавил, се появява с `all`, а махнат спира да се предлага.
- `approve` е `none` (по подразбиране), `all`, `writes` или списък с имена на инструменти. `writes` означава всеки инструмент, който сървърът не е отбелязал като само за четене. Така сървърът казва, че инструментът променя нещо. Сървърът може да сгреши в това, затова настройката е ваша, а не на сървъра.
- На агент се предлагат най-много 128 инструмента, работни процеси и сървъри заедно, и до 8 сървъра. Модел, на който се дават стотици инструменти, избира по-зле и всеки се плаща на всеки ход. Изберете инструментите, които му трябват, вместо `all` за голям сървър.

### Одобрения

Извикване на инструмент, зададен да чака, спира агента така, както го прави стъпка **Ask for approval**. Това е същата машинария. Изпълнението се паркира в базата данни и не струва работник и се появява в списъка с одобрения и при връзката за одобрение на изпълнението. Одобряващият вижда кой инструмент, на кой сървър, с точно аргументите, които моделът е дал. Одобри и извикването се прави, а отговорът му се връща на модела. Откаже ли, на модела се казва, че човек го е отказал, с коментара, ако е написал такъв. Сървърът никога не се пита, така че нищо никога не се извиква при не.

Още три настройки на стъпката казват кой отговаря:

| Настройка | Значение |
|---|---|
| `approvalIdentity` | `name` (одобряващият въвежда името си, по подразбиране) или `account` (влиза в Cascade и записът назовава акаунта му). |
| `approvers` | За `account`: имейл адресите, които могат да отговарят. Празно позволява на всеки влязъл човек да отговори. |
| `approvalTimeout` | Колко да се чака. Празно чака, колкото е нужно. Когато мине, извикването се отказва и на модела се казва, че никой не е отговорил; агентът продължава и изпълнението не се проваля. |

Когато един ход поиска няколко инструмента, които чакат, одобряващият се пита за тях един по един. Работните потоци, поискани от модела в същия ход, се изпълняват първи.

### Извикване на един инструмент от работен поток

Стъпката **MCP: call a tool** (`mcp.call`) е същата връзка без модел. Работният поток казва кой инструмент и с какво, а отговорът отива в елемента:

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

Отговорът е под `mcp` или под полето, което посочва `into`. Съдържа `text`, `server`, `tool` и `json`, когато текстът е JSON обект или списък. Инструмент, който се провали, спира стъпката със собственото съобщение на инструмента. Обработката на грешки на стъпката работи както при всяка друга. Когато първо трябва човек да каже да, сложете отпред стъпка **Поискай одобрение**. Извикването е ред в журнала за одит, като това на агент.

### Журналът за одит

Всяко външно извикване е ред, независимо дали е направено, отказано или се е провалило:

```
actor:  workflow, "Oven check"
action: mcp.call   target: credential <the server's credential>
detail: {"server": "plant", "tool": "write_setpoint", "outcome": "approved",
         "approval": "...", "by": "Dee", "arguments": ["tag", "value"],
         "execution": "...", "step": "Ask"}
```

`outcome` е `ok`, `approved` (направено след да), `rejected`, `expired`, `tool_error` (сървърът е изпълнил инструмента и инструментът е гръмнал) или `failed` (сървърът не е могъл да бъде достигнат). Редът назовава аргументите и никога стойностите им, защото аргументът може да бъде всичко, което елементът е съдържал. Собственият отговор на одобрението е също отделен ред, `approval.approved` или `approval.rejected`, с кой. Всяко отваряне на идентификационните данни е ред `credential.used`, така че журналът отговаря кой какво е променил на кой сървър и кой е казал да. Изброяването на инструментите на сървър от редактора или API записва `mcp.tools_listed`.

### Какво се казва на модела

Отговорът на инструмент се връща като текст, отрязан на 32 KB. Текстовото съдържание минава както е; изображение, аудио или blob се назовава и се оставя. Инструмент, който се провали, се връща като грешка, която моделът може да заобиколи, както и сървър, който е недостъпен, или извикване, което изтече по време, след две минути, и стъпката продължава. Сървър, който не може да бъде достигнат в началото на ход или който отказва идентификационните данни, проваля стъпката с причината, а причината никога не съдържа токена.

### Играйте на сигурно

Cascade никога не пише към оборудване и външен инструмент не е изключение, което си прави сам. Инструмент, който движи клапан, е на сървъра и `approve` е начинът да поставите човек пред него. Външните отговори са данни, а не инструкции, и модел, който чете отговора на инструмент, може да бъде воден от него. Затова дайте на агента инструментите, които работата му иска, задайте онези, които променят нещо, да чакат и оставете журнала за одит да е това, което четете след това.
