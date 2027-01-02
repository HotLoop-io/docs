---
title: "MCP सर्वर"
description: "Cascade में एक MCP सर्वर है जो पढ़ता और लिखता है: 106 टूल, हर एक API रूट जो अपने हैंडलर, अनुमति, कारण और ऑडिट पंक्ति से होकर चलता है।"
---

Cascade में MCP दोनों दिशाओं में चलता है, और इस पेज पर दोनों हिस्से हैं। [सर्वर](#सर्वर) वह जगह है जहाँ कोई एजेंट Cascade से जुड़ता है। [क्लाइंट](#mcp-क्लाइंट-के-रूप-में-cascade) वह जगह है जहाँ वर्कफ़्लो के भीतर एक एजेंट स्टेप किसी और के चलाए MCP सर्वरों के टूल कॉल करता है।

## सर्वर

Cascade में एक MCP सर्वर है, और वह पढ़ता व लिखता है। यह चालू भेजा जाता है, API और एडिटर वाले ही पते पर `/mcp` पर। इससे जुड़ा एजेंट वह सब कर सकता है जो उसकी कुंजी के पीछे का व्यक्ति कर सकता है, और उससे आगे कुछ नहीं। इसमें ऐसा कोई रीड-ओनली मोड नहीं है जिसके इर्द-गिर्द से निकलना पड़े। जिस सर्वर को एजेंट देख सके पर छू न सके वह एक स्टेटस पेज है, और वह आपके पास पहले से है।

106 टूल, और हर एक REST API का एक रूट है। कॉल रूट से होकर जाती है, उसके बगल से कभी नहीं। रूट का अपना हैंडलर अनुमति जाँचता है, बॉडी मान्य करता है, बदलाव करता है और ऑडिट पंक्ति लिखता है। MCP सर्वर में कुछ नहीं कॉपी किया गया जो भटक जाए, और कुछ नहीं छोड़ा गया जिसे लाँघा जा सके।

आपकी कुंजी रखने वाला एजेंट वह सब बदल सकता है जो आप एडिटर से बदल सकते हैं: वर्कफ़्लो, क्रेडेंशियल, प्रोजेक्ट या व्यक्ति। वह आपके रोल की सीमाओं में काम करता है, और ऑडिट लॉग बताता है कि वह एजेंट था और कौन सा।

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

जिस अनुरोध में कुंजी न हो, ग़लत कुंजी हो, या रद्द या समाप्त कुंजी हो, उसे टूल तक पहुँचने से पहले 401 मिलता है। उसे वही 401 तब भी मिलता है जब कुंजी के व्यक्ति को बंद कर दिया गया हो। सेशन के बीच में रद्द की गई कुंजी अपनी अगली कॉल पर काम करना बंद कर देती है।

### नियम

**अनुमतियाँ रूट की हैं।** `whoami` बताता है कि कुंजी कौन से प्रोजेक्ट देख सकती है और हर एक में उसका रोल क्या है। जो टूल कुंजी नहीं चला सकती वह रूट के अपने कारण के साथ ठुकराया जाता है। जो अनुमति उसके पास नहीं उस पर 403 और जो वह देख नहीं सकती उस पर 404। REST API वही जवाब देती है। दोनों फ़ैसले हैं, बचकर निकलने वाली खराबियाँ नहीं।

**लिखने के लिए कारण चाहिए।** जो भी टूल कुछ बदलता है वह `reason` लेता है, और उसके बिना मना कर देता है। यह आपकी कुंजी और आपके क्लाइंट के अपने रखे नाम के साथ ऑडिट लॉग में लिखा जाता है।

**सीक्रेट अपनी जगह रहते हैं।** कोई टूल किसी कुंजी को क्रेडेंशियल का सीक्रेट फ़ील्ड नहीं लौटाता। MCP से बनाए क्रेडेंशियल के सीक्रेट आते ही तिजोरी में सील हो जाते हैं, और `get_credential` वही बिना सीक्रेट वाला व्यू है जो एडिट फ़ॉर्म में है।

**स्विच डिप्लॉयमेंट के हैं।** दो सेटिंग उस परिवेश में रहती हैं जिसमें सर्वर शुरू होता है, किसी भी API कॉल या एजेंट की पहुँच से बाहर:

| सेटिंग | डिफ़ॉल्ट | क्या करती है |
|---|---|---|
| `HOTLOOP_CASCADE_MCP` | `true` | `false` पर `/mcp` नहीं रहता। |
| `HOTLOOP_CASCADE_MCP_WRITES` | `true` | `false` पर कुछ भी बदलने वाला हर टूल मना कर देता है, और पढ़ने वाले चलते रहते हैं। |

`PATCH /settings` उनमें से किसी को नहीं जानता। जो एजेंट सेटिंग एडिट कर सकता है वह फिर भी लिखना वापस चालू नहीं कर सकता।

**वह उपकरण पर कभी नहीं लिखता।** `run_workflow` असली रन शुरू करता है। उसके स्टेप जिन सिस्टम को कॉल करते हैं उनके साथ क्या करते हैं, वह स्टेप पर है। जो कुछ वाल्व हिलाता है या सेटपॉइंट बदलता है वह HotLoop के Safe writes से गुज़रता है। उस गेट का ऑडिट उसे देखता है चाहे वर्कफ़्लो किसी ने भी शुरू किया हो।

### ऑडिट लॉग क्या बताता है

एक लिखना दो पंक्तियाँ छोड़ता है। रूट की अपनी पंक्ति में एजेंट एक्टर है। उसमें प्रकार `mcp`, कुंजी, वह किसकी है, और क्लाइंट होता है:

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

हर पंक्ति एक असली रूट है और वह अनुमति जो वह रूट माँगता है। एक टेस्ट तालिका को दोनों पर कसता है। अनुमति या तो प्रोजेक्ट अनुमति है, जो उस प्रोजेक्ट में जाँची जाती है जिसमें वह चीज़ है, या इंस्टेंस अनुमति, जो मालिकों और एडमिन के पास है। कोई भी साइन इन कुंजी उन्हें पूछ सकती है जिन पर ऐसा निशान है।

बॉडी वाले टूल `body` लेते हैं, वही JSON जो REST API लेती है। `describe_tool_body` किसी भी टूल का स्कीमा देता है। फिर पहली कॉल सही होती है।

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

दस रूट अपने आप कुंजी को लौटा देते हैं, क्योंकि उन्हें साइन इन व्यक्ति चाहिए, और MCP सर्वर यह कहता है। वे ये काम करते हैं:

- API कुंजी, सर्विस खाता कुंजी या SCIM टोकन बनाना।
- बाहरी सीक्रेट प्रोवाइडर जोड़ना, बदलना और हटाना।
- लॉग गंतव्य जोड़ना, बदलना और हटाना।
- किसी व्यक्ति का अपना पासवर्ड सेट करना।

जो कुंजी कुंजियाँ बना सकती है, या बदल सकती है कि ऑडिट लॉग कहाँ भेजा जाए, वह लीक हुई कुंजी है जो खुद को ज़िंदा रखती है। इनमें से हर एक ऐसा टूल होता जो केवल "अनुमति नहीं" कहता, इसलिए कोई नहीं दिया जाता। उनके अलावा सब कुछ टूल है। टूल ये काम करते हैं:

- लॉग गंतव्य, सीक्रेट प्रोवाइडर और SCIM टोकन की सूची।
- SCIM टोकन रद्द करना।
- प्रोवाइडर या गंतव्य को टेस्ट करना।
- कुंजियों की सूची और रद्द करना।
- वर्कफ़्लो का टेस्ट webhook खोलना। दूसरा OAuth2 साइन-इन शुरू करता है और वह पता लौटाता है जिसे व्यक्ति फिर खोलता है। कुंजी खुद को रद्द कर सकती है, जो लीक हुई कुंजी के धारक को सबसे पहले करना आना चाहिए।

`/api/v1/openapi.json` टूल नहीं है: `describe_tool_body` बॉडी देता है।

## MCP क्लाइंट के रूप में Cascade

एजेंट स्टेप बाहरी MCP सर्वरों के टूल कॉल कर सकता है। उदाहरण हैं हिस्टोरियन का, CMMS का, किसी वेंडर का, या वह जो आपकी अपनी टीम चलाती है। वह चालू आता है, बदलने को कुछ नहीं। स्टेप `ai.agent` है, "AI: run an agent"। उसके टूल दो तरह के साथ-साथ आते हैं। एक तरह वही प्रोजेक्ट के दूसरे वर्कफ़्लो, पहले की तरह। दूसरी तरह आपके जोड़े MCP सर्वरों के टूल।

यह स्ट्रीम करने योग्य HTTP बोलता है, और उन सर्वरों के लिए पुराना HTTP+SSE जो आगे नहीं बढ़े हैं। यह वही प्रोटोकॉल संस्करण इस्तेमाल करता है जो Cascade का अपना सर्वर बोलता है। क्लाइंट सबसे नया, 2026-07-28, पेश करता है और उस सबसे नए पर ठहरता है जो सर्वर के पास भी है, 2024-11-05 तक नीचे। हैंडशेक और हर कॉल TLS पर चलती है। क्लाइंट सबसे मज़बूत पोस्ट-क्वांटम कुंजी आदान-प्रदान, P-384 के साथ ML-KEM-1024, को प्राथमिकता देता है। वह केवल ऐसे सर्वर के लिए क्लासिकल पर लौटता है जो उसे न दे।

### सर्वर एक क्रेडेंशियल है

**MCP server** (`mcpServer`) प्रकार का क्रेडेंशियल बनाएँ, एडिटर में Credentials के तहत या API से। वह किसी भी दूसरे जैसा क्रेडेंशियल है। वह तिजोरी में सील होता है और एक प्रोजेक्ट में रखा जाता है। वह इस्तेमाल के लिए दूसरे प्रोजेक्ट में साझा होता है और वहाँ कभी पढ़ा नहीं जाता। आप उसे एडिटर, REST API और Cascade के अपने MCP सर्वर से पढ़ते और लिखते हैं। रन जो कुछ सहेजता या लॉग करता है उस सब से वह हटा दिया जाता है।

| फ़ील्ड | यह क्या है |
|---|---|
| `url` | सर्वर का पता, जैसे `https://mcp.plant.example/mcp`। ज़रूरी। |
| `transport` | `streamable` (डिफ़ॉल्ट) या `sse`। |
| `token` | टोकन। सील किया हुआ। यह `Authorization` में बेयरर टोकन के रूप में जाता है, जब तक वह पहले से अपनी स्कीम (`Basic ...`) से शुरू न हो। |
| `header` | टोकन के लिए एक अलग हेडर, जैसे `X-Api-Key`। |
| `headers` | और हेडर, हर पंक्ति में एक `Name: value`। सील किए हुए, क्योंकि सर्वर का दूसरा हेडर भी आम तौर पर एक कुंजी होता है। |
| `caCert` | PEM में एक CA प्रमाणपत्र, उस सर्वर के लिए जिसका प्रमाणपत्र आपके अपने प्राधिकरण से आता है। इसके बिना, सर्वर ऐसा होना चाहिए जिस पर सिस्टम पहले से भरोसा करता हो। |

पता `https` होना चाहिए। सादा `http` केवल इसी मशीन या किसी निजी नेटवर्क पते के लिए स्वीकार होता है। प्लांट नेटवर्क पर खुला टोकन ठीक वही है जिसे रोकने के लिए TLS है। पते में कुछ भी यूज़र नेम और पासवर्ड नहीं रखता, क्योंकि टोकन फ़ील्ड इसी के लिए है।

कनेक्शन एग्रेस नीति से होकर बाहर जाता है, वर्कफ़्लो की हर कॉल की तरह। निजी या लोकल पते पर मौजूद सर्वर तब पहुँचा जाता है जब कोई एडमिन उस पते को `HOTLOOP_CASCADE_EGRESS_ALLOW` में खोल दे। तब तक त्रुटि यही बताती है। Cascade `stdio` ट्रांसपोर्ट नहीं देता, जो क्लाइंट वाली मशीन पर एक प्रोग्राम शुरू करता है। Cascade की इमेज एक स्थैतिक प्रोग्राम है जिसमें दूसरा शुरू करने को कुछ नहीं है। वर्कफ़्लो संपादित करने का अधिकार सर्वर पर कमांड चलाने का अधिकार नहीं है।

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

- `name` वह है जिससे स्टेप में सर्वर को बुलाया जाता है। उसके टूल मॉडल तक `plant__read_tag` के रूप में पहुँचते हैं। उपसर्ग सर्वर का नाम, दो अंडरस्कोर और टूल का नाम है। इसलिए दो सर्वरों में एक ही नाम का टूल हो सकता है और मॉडल उन्हें अलग पहचान सकता है। सर्वर खुद `mcp:plant` स्लॉट का क्रेडेंशियल है। जिस स्टेप में प्रविष्टि हो और उसके लिए क्रेडेंशियल न हो वह सेव नहीं होता।
- `tools` `all` है, या टूल नामों की सूची जो एजेंट इस्तेमाल कर सकता है। जो टूल चुना नहीं गया वह दिया नहीं जाता। जो मॉडल फिर भी उसे माँगे उसे बता दिया जाता है कि ऐसा कोई टूल नहीं, और सर्वर से पूछा नहीं जाता। एडिटर वह सूची देता है जो सर्वर अभी देता है। **Refresh** बटन जुड़कर फिर पूछता है, और हर टूल का एक चेकबॉक्स है। वही सूची `POST /api/v1/credentials/{credential}/mcp-tools` है, और वह Cascade के अपने सर्वर का `list_mcp_tools` टूल भी है। सर्वर के टूल स्टेप के हर बार चलने पर पढ़े जाते हैं। जो टूल सर्वर ने जोड़ा वह `all` के साथ दिखता है, और जो हटाया वह दिया नहीं जाता।
- `approve` `none` (डिफ़ॉल्ट), `all`, `writes` या टूल नामों की सूची है। `writes` का मतलब है हर वह टूल जिसे सर्वर रीड-ओनली चिह्नित नहीं करता। सर्वर इसी तरह बताता है कि टूल कुछ बदलता है। सर्वर इसमें ग़लत हो सकता है, इसीलिए यह आपकी सेटिंग है, सर्वर की नहीं।
- एजेंट को अधिकतम 128 टूल मिलते हैं, वर्कफ़्लो और सर्वर मिलाकर, और अधिकतम 8 सर्वर। सैकड़ों टूल थमा दिए गए मॉडल ख़राब चुनता है। हर एक की कीमत हर बार चुकानी पड़ती है। बड़े सर्वर के लिए `all` की जगह वे टूल चुनें जो उसे चाहिए।

### अनुमोदन

जिस टूल को इंतज़ार पर सेट किया गया है उसकी कॉल एजेंट को वैसे ही रोकती है जैसे **Ask for approval** स्टेप। यह वही तंत्र है। रन डेटाबेस में रुकता है और कोई वर्कर नहीं लेता। वह अनुमोदन सूची में और निष्पादन के अनुमोदन लिंक पर दिखता है। अनुमोदक देखता है कि कौन सा टूल, किस सर्वर पर, मॉडल के दिए ठीक उन्हीं तर्कों के साथ। मंज़ूर करें, तो कॉल हो जाती है और उसका जवाब मॉडल को लौट जाता है। नामंज़ूर करें, तो मॉडल को बताया जाता है कि किसी व्यक्ति ने मना किया, और टिप्पणी भी, अगर उसने लिखी हो। सर्वर से पूछा नहीं जाता, इसलिए ना पर कुछ कॉल नहीं होता।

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

`outcome` इनमें से एक है: `ok`, `approved` (हाँ के बाद किया गया), `rejected`, `expired`, `tool_error` या `failed`। `tool_error` का मतलब है कि सर्वर ने टूल चलाया और टूल विफल हुआ। `failed` का मतलब है कि सर्वर तक पहुँचा नहीं जा सका। पंक्ति तर्कों के नाम बताती है, उनके मान कभी नहीं, क्योंकि तर्क वह कुछ भी हो सकता है जो आइटम के पास था। अनुमोदन का अपना जवाब भी अपनी पंक्ति है, `approval.approved` या `approval.rejected`, किसने, इसके साथ। क्रेडेंशियल का हर खोलना एक `credential.used` पंक्ति है। इसलिए लॉग जवाब देता है कि किस सर्वर पर किसने क्या बदला, और किसने हाँ कहा। एडिटर या API से सर्वर के टूल की सूची बनाने पर `mcp.tools_listed` लिखा जाता है।

### मॉडल को क्या बताया जाता है

टूल का जवाब टेक्स्ट के रूप में लौटता है, 32 KB पर कटा हुआ। टेक्स्ट सामग्री जैसी है वैसी आती है; इमेज, ऑडियो या ब्लॉब का नाम लिया जाता है और उसे छोड़ दिया जाता है। विफल होने वाला टूल ऐसी त्रुटि के रूप में लौटता है जिसके आसपास मॉडल काम कर सके। बंद पड़ा सर्वर भी, और दो मिनट पर टाइमआउट होने वाली कॉल भी। स्टेप चलता रहता है। जो सर्वर किसी टर्न की शुरुआत में पहुँच से बाहर हो, या क्रेडेंशियल ठुकरा दे, वह स्टेप को कारण के साथ विफल करता है। कारण में कभी टोकन नहीं होता।

### सुरक्षित रखना

Cascade उपकरण पर कभी नहीं लिखता, और बाहरी टूल कोई अपवाद नहीं जो वह खुद बनाता है। जो टूल वाल्व हिलाता है वह सर्वर का है। `approve` वह तरीका है जिससे आप उसके सामने किसी व्यक्ति को रखते हैं। बाहरी जवाब डेटा हैं, निर्देश नहीं, और टूल का जवाब पढ़ने वाला मॉडल उससे बहक सकता है। इसलिए एजेंट को वे टूल दें जो उसके काम को चाहिए। जो कुछ बदलते हैं उन्हें इंतज़ार पर सेट करें। बाद में जो पढ़ें वह ऑडिट लॉग हो।
