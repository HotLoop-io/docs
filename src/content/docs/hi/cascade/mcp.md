---
title: "MCP सर्वर"
description: "Cascade में एक MCP सर्वर है जो पढ़ता और लिखता है: 106 टूल, हर एक API रूट जो अपने हैंडलर, अनुमति, कारण और ऑडिट पंक्ति से होकर चलता है।"
---

Cascade में MCP दोनों दिशाओं में चलता है, और इस पेज पर दोनों हिस्से हैं। [सर्वर](#सर्वर) वह जगह है जहाँ कोई एजेंट Cascade से जुड़ता है। [क्लाइंट](#mcp-क्लाइंट-के-रूप-में-cascade) वह जगह है जहाँ वर्कफ़्लो के भीतर एक एजेंट स्टेप किसी और के चलाए MCP सर्वरों के टूल कॉल करता है।

## सर्वर

Cascade में एक MCP सर्वर है, और वह पढ़ता व लिखता है। यह चालू भेजा जाता है, API और एडिटर वाले ही पते पर `/mcp` पर। इससे जुड़ा एजेंट वह सब कर सकता है जो उसकी कुंजी के पीछे का व्यक्ति कर सकता है, और उससे आगे कुछ नहीं। इसमें ऐसा कोई रीड-ओनली मोड नहीं है जिसके इर्द-गिर्द से निकलना पड़े। जिस सर्वर को एजेंट देख सके पर छू न सके वह एक स्टेटस पेज है, और वह आपके पास पहले से है।

106 टूल, और हर एक REST API का एक रूट है। कॉल रूट से होकर जाती है, उसके बगल से कभी नहीं। रूट का अपना हैंडलर अनुमति जाँचता है, बॉडी मान्य करता है, बदलाव करता है और ऑडिट पंक्ति लिखता है। MCP सर्वर में कुछ नहीं कॉपी किया गया जो भटक जाए, और कुछ नहीं छोड़ा गया जिसे लाँघा जा सके।

आपके लिए इसका मतलब है कि आपकी कुंजी रखने वाला एजेंट वह सब बदल सकता है जो आप एडिटर से बदल सकते हैं, चाहे वह वर्कफ़्लो हो, क्रेडेंशियल, प्रोजेक्ट या कोई व्यक्ति। वह आपकी भूमिका की सीमाओं के भीतर काम करता है, और ऑडिट लॉग बताता है कि वह एजेंट था और कौन सा।

### कनेक्ट करना

एक कुंजी बनाएँ। एडिटर में यह आपके खाते के नीचे है, या API से:

```sh
curl -s -X POST https://cascade.plant.example/api/v1/api-keys \
  -H "X-CSRF-Token: $CSRF" -b cookies.txt -H 'Content-Type: application/json' \
  -d '{"name":"line 4 agent","scopes":["*"],"days":30}'
```

टोकन एक बार लौटता है, और `hlc_` से शुरू होता है। कुंजी वही करती है जो उसका धारक कर सकता है, उसके स्कोप तक छाँटा हुआ। किसी एजेंट को `["workflow.read","execution.read"]` दें तो वह देख सकता है, छू नहीं सकता। सर्विस अकाउंट कुंजी भी इसी तरह काम करती है, एक प्रोजेक्ट, एक भूमिका और उसे बनाने वाले एक प्रोजेक्ट एडमिन के साथ। स्थायी इंटीग्रेशन के लिए यही सही कुंजी है।

फिर क्लाइंट को `/mcp` की ओर करें और कुंजी को bearer टोकन के रूप में भेजें। जो ट्रांसपोर्ट वह बोलता है वह स्ट्रीम करने योग्य HTTP है:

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

बिना कुंजी वाला, गलत कुंजी वाला, रद्द या समाप्त कुंजी वाला, या ऐसी कुंजी वाला अनुरोध जिसका व्यक्ति बंद कर दिया गया है, किसी टूल तक पहुँचने से पहले 401 पाता है। सत्र के बीच में रद्द की गई कुंजी अपनी अगली कॉल पर काम करना बंद कर देती है।

### नियम

**अनुमतियाँ रूट की हैं।** `whoami` बताता है कि कुंजी कौन से प्रोजेक्ट देख सकती है और हर एक में उसकी भूमिका क्या है। जिस टूल का कुंजी उपयोग नहीं कर सकती, उसे रूट के अपने कारण के साथ नकार दिया जाता है। अनुमति न होने पर 403 और जो दिख नहीं सकता उस पर 404, वही जवाब जो REST API देता है। यह एक निर्णय है, ऐसी खामी नहीं जिसके इर्द-गिर्द से निकला जाए।

**लिखने के लिए कारण चाहिए।** जो भी टूल कुछ बदलता है वह `reason` लेता है, और उसके बिना मना कर देता है। यह आपकी कुंजी और आपके क्लाइंट के अपने रखे नाम के साथ ऑडिट लॉग में लिखा जाता है।

**सीक्रेट अपनी जगह रहते हैं।** कोई टूल किसी क्रेडेंशियल का सीक्रेट फ़ील्ड किसी भी कुंजी को नहीं लौटाता। MCP से बनाए गए क्रेडेंशियल के सीक्रेट आते ही वॉल्ट में सील हो जाते हैं। `get_credential` वही बिना-सीक्रेट वाला दृश्य है जो संपादन फ़ॉर्म में है।

**स्विच डिप्लॉयमेंट के हैं।** दो सेटिंग उस परिवेश में रहती हैं जिसमें सर्वर शुरू होता है, किसी भी API कॉल या एजेंट की पहुँच से बाहर:

| सेटिंग | डिफ़ॉल्ट | क्या करती है |
|---|---|---|
| `HOTLOOP_CASCADE_MCP` | `true` | `false` पर `/mcp` नहीं रहता। |
| `HOTLOOP_CASCADE_MCP_WRITES` | `true` | `false` पर कुछ भी बदलने वाला हर टूल मना कर देता है, और पढ़ने वाले चलते रहते हैं। |

`PATCH /settings` इनमें से किसी को नहीं जानता, इसलिए सेटिंग संपादित कर सकने वाला एजेंट भी लिखना वापस चालू नहीं कर सकता।

**यह उपकरणों में कभी नहीं लिखता।** `run_workflow` एक असली रन शुरू करता है, और इसके स्टेप जिन सिस्टम को कॉल करते हैं उनके साथ क्या करते हैं, यह स्टेप पर निर्भर है। जो कुछ भी वाल्व हिलाता है या सेटपॉइंट बदलता है वह HotLoop के Safe writes से गुज़रता है। उस गेट का ऑडिट उसे देखता है, चाहे वर्कफ़्लो किसी ने भी शुरू किया हो।

### ऑडिट लॉग क्या बताता है

एक लिखाई के लिए दो पंक्तियाँ। रूट की अपनी पंक्ति में एजेंट कर्ता के रूप में है, प्रकार `mcp`, कुंजी, वह किसकी है और क्लाइंट के साथ:

```
actor:  mcp, "line 4 agent (service@plant.example) via claude-desktop"
action: workflow.created
```

और टूल की एक पंक्ति, कारण के साथ, जो तब भी लिखी जाती है जब रूट ने हाँ कहा हो या मना किया हो:

```
action: mcp.write   target: create_workflow
detail: {"reason": "the line 4 oven needs a setpoint workflow", "method": "POST", "path": "/api/v1/workflows", "status": 201}
```

`action=mcp.write` के साथ `list_audit` वह हर बदलाव है जो किसी एजेंट ने किया और क्यों।

### टूल

हर पंक्ति एक असली रूट है और वह अनुमति जो वह रूट माँगता है। एक टेस्ट तालिका को दोनों पर टिकाए रखता है। अनुमति या तो प्रोजेक्ट अनुमति है, उस प्रोजेक्ट में जाँची जाती है जिसमें वह चीज़ है, या इंस्टेंस अनुमति है, जो मालिकों और एडमिन के पास होती है। कोई भी साइन-इन की हुई कुंजी वे माँग सकती है जो इस तरह चिह्नित हैं।

बॉडी वाले टूल एक `body` लेते हैं, वही JSON जो REST API लेता है। `describe_tool_body` किसी भी टूल का स्कीमा देता है, ताकि पहली कॉल सही हो।

| टूल | रूट | अनुमति | प्रकार |
|---|---|---|---|
| `get_version` | `GET /api/v1/version` | साइन इन की गई कोई भी कुंजी | पढ़ना |
| `whoami` | `GET /api/v1/me` | साइन इन की गई कोई भी कुंजी | पढ़ना |
| `list_permissions` | `GET /api/v1/permissions` | साइन इन की गई कोई भी कुंजी | पढ़ना |
| `list_roles` | `GET /api/v1/roles` | साइन इन की गई कोई भी कुंजी | पढ़ना |
| `get_role` | `GET /api/v1/roles/{role}` | साइन इन की गई कोई भी कुंजी | पढ़ना |
| `list_projects` | `GET /api/v1/projects` | `project.read` | पढ़ना |
| `get_project` | `GET /api/v1/projects/{project}` | `project.read` | पढ़ना |
| `create_project` | `POST /api/v1/projects` | `project.create` | लिखना |
| `rename_project` | `PATCH /api/v1/projects/{project}` | `project.update` | लिखना |
| `delete_project` | `DELETE /api/v1/projects/{project}` | `project.delete` | लिखना |
| `list_members` | `GET /api/v1/projects/{project}/members` | `project.read` | पढ़ना |
| `set_member` | `PUT /api/v1/projects/{project}/members/{user}` | `project.members` | लिखना |
| `remove_member` | `DELETE /api/v1/projects/{project}/members/{user}` | `project.members` | लिखना |
| `list_service_accounts` | `GET /api/v1/projects/{project}/service-accounts` | `project.members` | पढ़ना |
| `list_workflows` | `GET /api/v1/workflows` | `workflow.read` | पढ़ना |
| `get_workflow` | `GET /api/v1/workflows/{workflow}` | `workflow.read` | पढ़ना |
| `create_workflow` | `POST /api/v1/workflows` | `workflow.create` | लिखना |
| `save_workflow` | `PUT /api/v1/workflows/{workflow}` | `workflow.update` | लिखना |
| `delete_workflow` | `DELETE /api/v1/workflows/{workflow}` | `workflow.delete` | लिखना |
| `listen_workflow` | `POST /api/v1/workflows/{workflow}/listen` | `workflow.execute` | लिखना |
| `activate_workflow` | `POST /api/v1/workflows/{workflow}/activate` | `workflow.activate` | लिखना |
| `deactivate_workflow` | `POST /api/v1/workflows/{workflow}/deactivate` | `workflow.activate` | लिखना |
| `run_workflow` | `POST /api/v1/workflows/{workflow}/run` | `workflow.execute` | लिखना |
| `move_workflow` | `PUT /api/v1/workflows/{workflow}/folder` | `workflow.update` | लिखना |
| `list_workflow_versions` | `GET /api/v1/workflows/{workflow}/versions` | `workflow.read` | पढ़ना |
| `get_workflow_version` | `GET /api/v1/workflows/{workflow}/versions/{version}` | `workflow.read` | पढ़ना |
| `diff_workflow_versions` | `GET /api/v1/workflows/{workflow}/diff` | `workflow.read` | पढ़ना |
| `restore_workflow_version` | `POST /api/v1/workflows/{workflow}/versions/{version}/restore` | `workflow.update` | लिखना |
| `label_workflow_version` | `PUT /api/v1/workflows/{workflow}/versions/{version}/label` | `workflow.update` | लिखना |
| `preview_expression` | `POST /api/v1/workflows/{workflow}/preview` | `workflow.read` | पढ़ना |
| `list_expression_functions` | `GET /api/v1/expression/functions` | साइन इन की गई कोई भी कुंजी | पढ़ना |
| `list_step_types` | `GET /api/v1/step-types` | साइन इन की गई कोई भी कुंजी | पढ़ना |
| `shape_step` | `POST /api/v1/step-types/{type}/{version}/shape` | साइन इन की गई कोई भी कुंजी | पढ़ना |
| `list_folders` | `GET /api/v1/folders` | `folder.read` | पढ़ना |
| `create_folder` | `POST /api/v1/folders` | `folder.create` | लिखना |
| `update_folder` | `PATCH /api/v1/folders/{folder}` | `folder.update` | लिखना |
| `delete_folder` | `DELETE /api/v1/folders/{folder}` | `folder.delete` | लिखना |
| `list_variables` | `GET /api/v1/variables` | `variable.read` | पढ़ना |
| `create_variable` | `POST /api/v1/variables` | `variable.create` | लिखना |
| `update_variable` | `PUT /api/v1/variables/{variable}` | `variable.update` | लिखना |
| `delete_variable` | `DELETE /api/v1/variables/{variable}` | `variable.delete` | लिखना |
| `list_executions` | `GET /api/v1/executions` | `execution.read` | पढ़ना |
| `get_execution` | `GET /api/v1/executions/{execution}` | `execution.read` | पढ़ना |
| `get_step_output` | `GET /api/v1/executions/{execution}/steps/{step}/output` | `execution.read` | पढ़ना |
| `get_insights` | `GET /api/v1/insights` | `execution.read` | पढ़ना |
| `list_approvals` | `GET /api/v1/approvals` | `execution.read` | read |
| `get_ai_usage` | `GET /api/v1/ai-usage` | `execution.read` | पढ़ना |
| `list_ai_budgets` | `GET /api/v1/projects/{project}/ai-budgets` | `execution.read` | पढ़ना |
| `set_ai_budgets` | `PUT /api/v1/projects/{project}/ai-budgets` | `project.update` | लिखना |
| `list_conversations` | `GET /api/v1/projects/{project}/conversations` | `execution.read` | पढ़ना |
| `delete_conversation` | `DELETE /api/v1/projects/{project}/conversations` | `execution.delete` | लिखना |
| `get_eval_dataset` | `GET /api/v1/workflows/{workflow}/eval-dataset` | `workflow.read` | पढ़ना |
| `set_eval_dataset` | `PUT /api/v1/workflows/{workflow}/eval-dataset` | `workflow.update` | लिखना |
| `delete_eval_dataset` | `DELETE /api/v1/workflows/{workflow}/eval-dataset` | `workflow.update` | लिखना |
| `list_eval_runs` | `GET /api/v1/workflows/{workflow}/evals` | `workflow.read` | पढ़ना |
| `run_eval` | `POST /api/v1/workflows/{workflow}/evals` | `workflow.execute` | लिखना |
| `get_eval_run` | `GET /api/v1/evals/{run}` | `workflow.read` | पढ़ना |
| `get_eval_gate` | `GET /api/v1/projects/{project}/eval-gate` | `project.read` | पढ़ना |
| `set_eval_gate` | `PUT /api/v1/projects/{project}/eval-gate` | `project.update` | लिखना |
| `delete_eval_gate` | `DELETE /api/v1/projects/{project}/eval-gate` | `project.update` | लिखना |
| `get_git` | `GET /api/v1/projects/{project}/git` | `workflow.read` | read |
| `connect_git` | `PUT /api/v1/projects/{project}/git` | `project.update` | write |
| `disconnect_git` | `DELETE /api/v1/projects/{project}/git` | `project.update` | write |
| `git_status` | `GET /api/v1/projects/{project}/git/status` | `workflow.read` | read |
| `git_push` | `POST /api/v1/projects/{project}/git/push` | `workflow.update` | write |
| `git_pull` | `POST /api/v1/projects/{project}/git/pull` | `workflow.create` | write |
| `stop_execution` | `POST /api/v1/executions/{execution}/stop` | `execution.stop` | लिखना |
| `retry_execution` | `POST /api/v1/executions/{execution}/retry` | `execution.retry` | लिखना |
| `replay_execution` | `POST /api/v1/executions/{execution}/replay` | `execution.retry` | लिखना |
| `delete_execution` | `DELETE /api/v1/executions/{execution}` | `execution.delete` | लिखना |
| `annotate_execution` | `PUT /api/v1/executions/{execution}/annotation` | `execution.annotate` | लिखना |
| `clear_annotation` | `DELETE /api/v1/executions/{execution}/annotation` | `execution.annotate` | लिखना |
| `list_credential_types` | `GET /api/v1/credential-types` | साइन इन की गई कोई भी कुंजी | पढ़ना |
| `list_credentials` | `GET /api/v1/credentials` | `credential.list` | पढ़ना |
| `get_credential` | `GET /api/v1/credentials/{credential}` | `credential.read` | पढ़ना |
| `start_oauth` | `POST /api/v1/credentials/{credential}/oauth/start` | `credential.update` | लिखना |
| `list_mcp_tools` | `POST /api/v1/credentials/{credential}/mcp-tools` | `credential.use` | लिखना |
| `create_credential` | `POST /api/v1/credentials` | `credential.create` | लिखना |
| `update_credential` | `PATCH /api/v1/credentials/{credential}` | `credential.update` | लिखना |
| `delete_credential` | `DELETE /api/v1/credentials/{credential}` | `credential.delete` | लिखना |
| `share_credential` | `PUT /api/v1/credentials/{credential}/shares/{project}` | `credential.share` | लिखना |
| `unshare_credential` | `DELETE /api/v1/credentials/{credential}/shares/{project}` | `credential.share` | लिखना |
| `create_role` | `POST /api/v1/roles` | `role.manage` | लिखना |
| `update_role` | `PUT /api/v1/roles/{role}` | `role.manage` | लिखना |
| `delete_role` | `DELETE /api/v1/roles/{role}` | `role.manage` | लिखना |
| `list_redaction_policies` | `GET /api/v1/redaction-policies` | साइन इन की गई कोई भी कुंजी | पढ़ना |
| `create_redaction_policy` | `POST /api/v1/redaction-policies` | `redaction.manage` | लिखना |
| `update_redaction_policy` | `PUT /api/v1/redaction-policies/{policy}` | `redaction.manage` | लिखना |
| `delete_redaction_policy` | `DELETE /api/v1/redaction-policies/{policy}` | `redaction.manage` | लिखना |
| `list_secret_providers` | `GET /api/v1/secret-providers` | साइन इन की गई कोई भी कुंजी | पढ़ना |
| `test_secret_provider` | `POST /api/v1/secret-providers/{provider}/test` | `secrets.manage` | लिखना |
| `list_log_destinations` | `GET /api/v1/log-destinations` | `logstream.manage` | पढ़ना |
| `test_log_destination` | `POST /api/v1/log-destinations/{destination}/test` | `logstream.manage` | लिखना |
| `list_keys` | `GET /api/v1/api-keys` | साइन इन की गई कोई भी कुंजी | पढ़ना |
| `revoke_key` | `DELETE /api/v1/api-keys/{key}` | साइन इन की गई कोई भी कुंजी | लिखना |
| `list_scim_tokens` | `GET /api/v1/scim-tokens` | `scim.manage` | पढ़ना |
| `revoke_scim_token` | `DELETE /api/v1/scim-tokens/{token}` | `scim.manage` | लिखना |
| `list_users` | `GET /api/v1/users` | `user.manage` | पढ़ना |
| `create_user` | `POST /api/v1/users` | `user.manage` | लिखना |
| `change_user` | `PATCH /api/v1/users/{user}` | `user.manage` | लिखना |
| `delete_user` | `DELETE /api/v1/users/{user}` | `user.manage` | राइट, केवल स्वामी |
| `list_audit` | `GET /api/v1/audit` | `audit.read` | पढ़ना |
| `verify_audit` | `GET /api/v1/audit/verify` | `audit.read` | पढ़ना |
| `get_settings` | `GET /api/v1/settings` | `instance.settings` | पढ़ना |
| `change_settings` | `PATCH /api/v1/settings` | `instance.settings` | लिखना |
| `describe_tool_body` | रूट नहीं है: वह JSON स्कीमा जो किसी टूल की बॉडी लेती है | साइन इन की गई कोई भी कुंजी | पढ़ना |

### ऐसे रूट जिनके लिए साइन इन किया व्यक्ति चाहिए

दस रूट खुद कुंजी को लौटा देते हैं, क्योंकि उन्हें साइन इन किया हुआ व्यक्ति चाहिए, और MCP सर्वर यह बताता है। वे API कुंजी बनाते हैं, सर्विस अकाउंट कुंजी बनाते हैं, SCIM टोकन बनाते हैं, बाहरी सीक्रेट प्रदाता जोड़ते, बदलते और हटाते हैं, लॉग गंतव्य जोड़ते, बदलते और हटाते हैं, और किसी व्यक्ति का अपना पासवर्ड सेट करते हैं। जो कुंजी कुंजियाँ गढ़ सके, या ऑडिट लॉग कहाँ भेजा जाता है यह बदल सके, वह लीक हुई कुंजी है जो खुद को ज़िंदा रखती है। इनमें से हर एक ऐसा टूल होता जो हमेशा केवल "अनुमति नहीं" कहता, इसलिए कोई नहीं दिया जाता। इनके बगल की हर चीज़ एक टूल है। टूल लॉग गंतव्य, सीक्रेट प्रदाता और SCIM टोकन सूचीबद्ध करते हैं, SCIM टोकन रद्द करते हैं, प्रदाता या गंतव्य का परीक्षण करते हैं, कुंजियाँ सूचीबद्ध और रद्द करते हैं, और वर्कफ़्लो का टेस्ट वेबहुक खोलते हैं। एक और OAuth2 साइन-इन शुरू करता है और वह पता लौटाता है जिसे व्यक्ति फिर खोलता है। कुंजी खुद को रद्द कर सकती है, जो लीक हुई कुंजी के धारक को सबसे पहले कर पाना चाहिए।

`/api/v1/openapi.json` टूल नहीं है: `describe_tool_body` बॉडी देता है।

## MCP क्लाइंट के रूप में Cascade

एक एजेंट स्टेप बाहरी MCP सर्वरों पर टूल कॉल कर सकता है, जैसे किसी हिस्टोरियन, CMMS, वेंडर, या आपकी अपनी टीम के चलाए किसी सर्वर के। यह चालू भेजा जाता है, बदलने को कुछ नहीं। स्टेप `ai.agent` है, "AI: run an agent"। इसके टूल दो तरह के साथ-साथ आते हैं: पहले की तरह उसी प्रोजेक्ट के अन्य वर्कफ़्लो, और वे MCP सर्वर जिन्हें आप इसमें जोड़ते हैं उनके टूल।

यह स्ट्रीम करने योग्य HTTP बोलता है, और उन सर्वरों के लिए पुराना HTTP+SSE जो आगे नहीं बढ़े हैं। यह वही प्रोटोकॉल संस्करण इस्तेमाल करता है जो Cascade का अपना सर्वर बोलता है, इसलिए क्लाइंट सबसे नया, 2026-07-28, पेश करता है और उस सबसे नए पर ठहरता है जो सर्वर के पास भी है, 2024-11-05 तक नीचे। हैंडशेक और हर कॉल TLS पर चलती है। क्लाइंट सबसे मज़बूत पोस्ट-क्वांटम कुंजी आदान-प्रदान, P-384 के साथ ML-KEM-1024, को प्राथमिकता देता है, और केवल ऐसे सर्वर के लिए क्लासिकल पर लौटता है जो उसे न दे।

### सर्वर एक क्रेडेंशियल है

**MCP server** (`mcpServer`) प्रकार का क्रेडेंशियल बनाएँ, एडिटर में Credentials के अंतर्गत या API से। यह किसी भी और क्रेडेंशियल जैसा क्रेडेंशियल है। यह वॉल्ट में सील रहता है, प्रोजेक्ट में रखा जाता है, और दूसरे प्रोजेक्ट में उपयोग के लिए साझा होता है, वहाँ कभी पढ़ा नहीं जाता। इसे एडिटर, REST API और Cascade के अपने MCP सर्वर से पढ़ा और लिखा जा सकता है, और रन जो कुछ सहेजता या लॉग करता है उसमें से यह मिटा दिया जाता है।

| फ़ील्ड | यह क्या है |
|---|---|
| `url` | सर्वर का पता, जैसे `https://mcp.plant.example/mcp`। ज़रूरी। |
| `transport` | `streamable` (डिफ़ॉल्ट) या `sse`। |
| `token` | टोकन। सील किया हुआ। यह `Authorization` में बेयरर टोकन के रूप में जाता है, जब तक वह पहले से अपनी स्कीम (`Basic ...`) से शुरू न हो। |
| `header` | टोकन के लिए एक अलग हेडर, जैसे `X-Api-Key`। |
| `headers` | और हेडर, हर पंक्ति में एक `Name: value`। सील किए हुए, क्योंकि सर्वर का दूसरा हेडर भी आम तौर पर एक कुंजी होता है। |
| `caCert` | PEM में एक CA प्रमाणपत्र, उस सर्वर के लिए जिसका प्रमाणपत्र आपके अपने प्राधिकरण से आता है। इसके बिना, सर्वर ऐसा होना चाहिए जिस पर सिस्टम पहले से भरोसा करता हो। |

पता `https` होना चाहिए। सादा `http` केवल इसी मशीन या किसी निजी नेटवर्क पते के लिए स्वीकार होता है। प्लांट नेटवर्क पर खुला टोकन ठीक वही है जिसे रोकने के लिए TLS है। पते में कुछ भी यूज़र नेम और पासवर्ड नहीं रखता, क्योंकि टोकन फ़ील्ड इसी के लिए है।

कनेक्शन एग्रेस नीति से होकर बाहर जाता है, वर्कफ़्लो की हर कॉल की तरह। निजी या लोकल पते पर मौजूद सर्वर तब पहुँचा जाता है जब कोई एडमिन उस पते को `HOTLOOP_CASCADE_EGRESS_ALLOW` में खोल दे, और तब तक त्रुटि यही बताती है। Cascade `stdio` ट्रांसपोर्ट नहीं देता, जो क्लाइंट वाली मशीन पर एक प्रोग्राम शुरू करता है। Cascade की इमेज एक स्थैतिक प्रोग्राम है जिसमें दूसरा शुरू करने को कुछ नहीं है, और वर्कफ़्लो संपादित करने का अधिकार सर्वर पर कमांड चलाने का अधिकार नहीं है।

### टूल चुनना

स्टेप की **MCP सर्वर** सेटिंग में हर सर्वर एक प्रविष्टि है:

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

- `name` वह है जिस नाम से स्टेप में सर्वर को पुकारा जाता है। इसके टूल मॉडल तक `plant__read_tag` के रूप में पहुँचते हैं। उपसर्ग सर्वर का नाम, दो अंडरस्कोर और टूल का नाम है, इसलिए दो सर्वरों में एक ही नाम का टूल हो सकता है और मॉडल उन्हें अलग पहचान सकता है। सर्वर खुद `mcp:plant` स्लॉट का क्रेडेंशियल है, और जिस स्टेप में प्रविष्टि है पर उसका क्रेडेंशियल नहीं, वह सहेजा नहीं जाता।
- `tools` `all` है, या उन टूल नामों की सूची जिन्हें एजेंट इस्तेमाल कर सकता है। जो टूल चुना नहीं गया उसे पेश नहीं किया जाता, और जो मॉडल फिर भी माँगे उसे बताया जाता है कि ऐसा कोई टूल नहीं है, जबकि सर्वर से कभी पूछा नहीं जाता। एडिटर सूची देता है कि सर्वर अभी क्या पेश करता है। **Refresh** बटन जुड़कर फिर पूछता है, और हर टूल का एक चेकबॉक्स है। वही सूची `POST /api/v1/credentials/{credential}/mcp-tools` है, और यह Cascade के अपने सर्वर का `list_mcp_tools` टूल भी है। सर्वर के टूल हर बार स्टेप चलने पर पढ़े जाते हैं, इसलिए सर्वर का जोड़ा टूल `all` के साथ दिखता है और हटाया टूल पेश होना बंद हो जाता है।
- `approve` या तो `none` (डिफ़ॉल्ट), `all`, `writes`, या टूल नामों की सूची है। `writes` का मतलब है हर वह टूल जिसे सर्वर केवल-पढ़ने वाला चिह्नित नहीं करता। सर्वर इसी तरह बताता है कि कोई टूल कुछ बदलता है। सर्वर इसमें गलत हो सकता है, इसलिए यह आपकी सेटिंग है, सर्वर की नहीं।
- एजेंट को अधिकतम 128 टूल पेश किए जाते हैं, वर्कफ़्लो और सर्वर मिलाकर, और 8 सर्वर तक। जिस मॉडल को सैकड़ों टूल थमाए जाएँ वह बदतर चुनता है, और हर एक का खर्च हर बार उठाना पड़ता है। बड़े सर्वर के लिए `all` के बजाय वे टूल चुनें जिनकी उसे ज़रूरत है।

### अनुमोदन

प्रतीक्षा पर सेट किए टूल की कॉल एजेंट को वैसे ही रोकती है जैसे **Ask for approval** स्टेप। यह वही मशीनरी है। रन डेटाबेस में टिका रहता है और कोई वर्कर नहीं लेता, और यह मंज़ूरी सूची में तथा निष्पादन के मंज़ूरी लिंक पर दिखता है। मंज़ूर करने वाला देखता है कि कौन सा टूल, किस सर्वर पर, मॉडल के दिए ठीक उन्हीं तर्कों के साथ। मंज़ूर करें, तो कॉल की जाती है और उसका जवाब मॉडल को लौटता है। अस्वीकार करें, तो मॉडल को बताया जाता है कि किसी व्यक्ति ने मना किया, टिप्पणी के साथ अगर लिखी हो। सर्वर से कभी पूछा नहीं जाता, इसलिए ना पर कभी कुछ कॉल नहीं होता।

स्टेप की तीन और सेटिंग बताती हैं कि जवाब कौन देता है:

| सेटिंग | मतलब |
|---|---|
| `approvalIdentity` | `name` (अनुमोदक अपना नाम लिखता है, डिफ़ॉल्ट) या `account` (वह Cascade में साइन इन करता है और रिकॉर्ड में उसका खाता दर्ज होता है)। |
| `approvers` | `account` के लिए: वे ईमेल पते जो जवाब दे सकते हैं। खाली रखने पर साइन इन किया कोई भी व्यक्ति जवाब दे सकता है। |
| `approvalTimeout` | कितना इंतज़ार करना है। खाली रखने पर जितना लगे उतना इंतज़ार होता है। समय बीतने पर कॉल अस्वीकार हो जाती है और मॉडल को बताया जाता है कि किसी ने जवाब नहीं दिया; एजेंट आगे बढ़ता है और रन विफल नहीं होता। |

जब एक टर्न कई प्रतीक्षारत टूल माँगता है, तो अनुमोदक से उनके बारे में एक-एक करके पूछा जाता है। उसी टर्न में मॉडल के माँगे वर्कफ़्लो पहले चलते हैं।

### वर्कफ़्लो से एक टूल कॉल करना

**MCP: call a tool** स्टेप (`mcp.call`) वही कनेक्शन है, बिना मॉडल के। वर्कफ़्लो बताता है कि कौन सा टूल और किसके साथ, और जवाब आइटम पर आ जाता है:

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

जवाब `mcp` के नीचे आता है, या उस फ़ील्ड में जिसका नाम `into` देता है। उसमें `text`, `server`, `tool` होते हैं, और `json` तब जब टेक्स्ट JSON ऑब्जेक्ट या सूची हो। जो टूल विफल होता है वह स्टेप को टूल के अपने संदेश के साथ रोक देता है। स्टेप की त्रुटि-संचालन व्यवस्था किसी भी और स्टेप की तरह काम करती है। जब पहले किसी व्यक्ति को हाँ कहनी हो, तो सामने **अनुमोदन माँगें** स्टेप रखें। कॉल ऑडिट लॉग की एक पंक्ति है, जैसे एजेंट की।

### ऑडिट लॉग

हर बाहरी कॉल एक पंक्ति है, चाहे वह हुई हो, अस्वीकार हुई हो या विफल रही हो:

```
actor:  workflow, "Oven check"
action: mcp.call   target: credential <the server's credential>
detail: {"server": "plant", "tool": "write_setpoint", "outcome": "approved",
         "approval": "...", "by": "Dee", "arguments": ["tag", "value"],
         "execution": "...", "step": "Ask"}
```

`outcome` `ok`, `approved` (हाँ के बाद की गई), `rejected`, `expired`, `tool_error` (सर्वर ने टूल चलाया और टूल विफल हुआ) या `failed` (सर्वर तक पहुँचा नहीं जा सका) होता है। पंक्ति तर्कों के नाम बताती है और उनके मान कभी नहीं, क्योंकि तर्क वह कुछ भी हो सकता है जो आइटम में था। मंज़ूरी का अपना जवाब भी अपनी पंक्ति है, `approval.approved` या `approval.rejected`, किसने के साथ। क्रेडेंशियल का हर खुलना एक `credential.used` पंक्ति है, इसलिए लॉग बताता है कि किसने किस सर्वर पर क्या बदला, और किसने हाँ कहा। एडिटर या API से किसी सर्वर के टूल सूचीबद्ध करने पर `mcp.tools_listed` लिखा जाता है।

### मॉडल को क्या बताया जाता है

टूल का जवाब टेक्स्ट के रूप में लौटता है, 32 KB पर कटा हुआ। टेक्स्ट सामग्री जैसी है वैसी आती है; तस्वीर, ऑडियो या ब्लॉब का नाम बताया जाता है और उसे छोड़ दिया जाता है। विफल टूल ऐसी त्रुटि बनकर लौटता है जिसके इर्द-गिर्द मॉडल निकल सकता है, और बंद सर्वर या दो मिनट बाद टाइमआउट होने वाली कॉल भी ऐसे ही लौटती है, और स्टेप आगे बढ़ता है। जो सर्वर किसी टर्न की शुरुआत में पहुँच से बाहर हो, या क्रेडेंशियल नकार दे, वह कारण के साथ स्टेप को विफल करता है, और कारण में टोकन कभी नहीं होता।

### सुरक्षित रखना

Cascade उपकरणों में कभी नहीं लिखता, और बाहरी टूल ऐसा अपवाद नहीं जो वह खुद बना ले। वाल्व हिलाने वाला टूल सर्वर का है, और `approve` वह तरीका है जिससे आप उसके आगे किसी व्यक्ति को बिठाते हैं। बाहरी जवाब डेटा हैं, निर्देश नहीं, और टूल का जवाब पढ़ने वाला मॉडल उससे बहक सकता है। इसलिए एजेंट को वे टूल दें जो उसके काम को चाहिए, जो कुछ बदलते हैं उन्हें प्रतीक्षा पर सेट करें, और ऑडिट लॉग को वह रहने दें जो आप बाद में पढ़ते हैं।
