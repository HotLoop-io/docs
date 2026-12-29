---
title: "Il server MCP"
description: "Cascade ha un server MCP che legge e scrive: 91 strumenti, ciascuno una route dell'API con gestore, permesso, motivo e riga di audit."
---

MCP funziona nei due sensi in Cascade. Questa pagina ha le due metà. Il [server](#il-server) è dove un agente si collega a Cascade. Il [client](#cascade-come-client-mcp) è dove un passo agente dentro un flusso chiama gli strumenti di server MCP gestiti da altri.

## Il server

Cascade ha un server MCP, e legge e scrive. Viene fornito attivo, su `/mcp`, allo stesso indirizzo dell'API e dell'editor, e un agente che si collega può fare ciò che può fare la persona titolare della sua chiave e nulla di più. Non c'è una modalità di sola lettura da aggirare, perché un server che un agente può guardare e non toccare è una pagina di stato, e ne hai già una.

106 strumenti, e ognuno è una rotta dell'API REST. Una chiamata non va accanto alla rotta, passa attraverso di essa: il gestore della rotta controlla il permesso, valida il corpo, fa la modifica e scrive la riga di audit. Nulla è stato copiato nel server MCP per divergere, e nulla è stato lasciato fuori per essere aggirato.

Che cosa significa per te: se un flusso di lavoro, una credenziale, un progetto o una persona è qualcosa che puoi modificare dall'editor, può modificarlo anche un agente che ha la tua chiave, con i limiti del tuo ruolo, e il registro di audit dice che è stato un agente e quale.

### Collegamento

Crea una chiave. Nell'editor si trova sotto il tuo account, oppure con l'API:

```sh
curl -s -X POST https://cascade.plant.example/api/v1/api-keys \
  -H "X-CSRF-Token: $CSRF" -b cookies.txt -H 'Content-Type: application/json' \
  -d '{"name":"line 4 agent","scopes":["*"],"days":30}'
```

Il token viene restituito una sola volta e inizia con `hlc_`. Una chiave fa ciò che potrebbe fare il suo titolare, ridotto ai suoi ambiti: dai a un agente `["workflow.read","execution.read"]` e potrà guardare e non toccare. Una chiave di account di servizio (un progetto, un ruolo, creata da un amministratore del progetto) funziona allo stesso modo ed è la chiave giusta per un'integrazione permanente.

Poi punta il client su `/mcp` e invia la chiave come token bearer. Il trasporto che parla è l'HTTP in streaming:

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

Una richiesta senza chiave, con una chiave sbagliata, revocata o scaduta, o la cui persona è stata disattivata riceve un 401 prima di arrivare a qualsiasi strumento, e una chiave revocata nel mezzo di una sessione smette di funzionare alla chiamata successiva.

### Le regole

**I permessi sono quelli della route.** `whoami` dice quali progetti la chiave può vedere e il suo ruolo in ciascuno. Uno strumento che la chiave non può usare viene rifiutato con il motivo della route stessa: 403 per un permesso che le manca, 404 per qualcosa che non può vedere, ossia la stessa risposta che dà l'API REST. È una decisione, non un guasto da aggirare.

**Una scrittura richiede un motivo.** Ogni strumento che modifica qualcosa prende un `reason` e rifiuta senza. Viene scritto nel registro di audit con la tua chiave e il nome che il tuo client si è dato.

**I segreti restano dove sono.** Nessuno strumento restituisce il campo segreto di una credenziale, a nessuna chiave, e una credenziale creata via MCP ha i suoi segreti sigillati nel caveau man mano che arrivano. `get_credential` è la stessa vista senza segreti che ha il modulo di modifica.

**Gli interruttori sono della distribuzione.** Due impostazioni, nell'ambiente in cui parte il server, che nessuna chiamata API e nessun agente può cambiare:

| Impostazione | Predefinito | Che cosa fa |
|---|---|---|
| `HOTLOOP_CASCADE_MCP` | `true` | Con `false`, `/mcp` non esiste. |
| `HOTLOOP_CASCADE_MCP_WRITES` | `true` | Con `false`, ogni strumento che modifica qualcosa rifiuta, e quelli che leggono continuano a funzionare. |

`PATCH /settings` non conosce nessuno dei due, quindi un agente che può modificare le impostazioni non può comunque riattivare le scritture.

**Non scrive mai sulle apparecchiature.** `run_workflow` avvia un'esecuzione vera, e ciò che i suoi passaggi fanno ai sistemi che chiamano dipende dai passaggi. Tutto ciò che muove una valvola o cambia un setpoint passa da Safe writes di HotLoop, quindi il suo audit lo vede, chiunque abbia avviato il flusso di lavoro.

### Cosa dice il registro di audit

Due righe per una scrittura. La riga della route ha l'agente come attore, con tipo `mcp`, la chiave, di chi è e il client:

```
actor:  mcp, "line 4 agent (service@plant.example) via claude-desktop"
action: workflow.created
```

E una riga dello strumento, con il motivo, scritta sia che la route abbia detto sì sia che abbia rifiutato:

```
action: mcp.write   target: create_workflow
detail: {"reason": "the line 4 oven needs a setpoint workflow", "method": "POST", "path": "/api/v1/workflows", "status": 201}
```

`list_audit` con `action=mcp.write` è ogni modifica fatta da un agente e perché.

### Gli strumenti

Ogni riga è una route vera e il permesso che quella route richiede, e un test tiene la tabella fedele a entrambi. Un permesso è di progetto (si controlla nel progetto in cui si trova la risorsa) o di istanza (proprietari e amministratori). Qualsiasi chiave autenticata può richiedere quelli così indicati.

Gli strumenti con corpo prendono un `body`, lo stesso JSON che prende l'API REST. `describe_tool_body` dà lo schema di qualsiasi strumento, così la prima chiamata è giusta.

| Strumento | Route | Permesso | Tipo |
|---|---|---|---|
| `get_version` | `GET /api/v1/version` | qualsiasi chiave autenticata | lettura |
| `whoami` | `GET /api/v1/me` | qualsiasi chiave autenticata | lettura |
| `list_permissions` | `GET /api/v1/permissions` | qualsiasi chiave autenticata | lettura |
| `list_roles` | `GET /api/v1/roles` | qualsiasi chiave autenticata | lettura |
| `get_role` | `GET /api/v1/roles/{role}` | qualsiasi chiave autenticata | lettura |
| `list_projects` | `GET /api/v1/projects` | `project.read` | lettura |
| `get_project` | `GET /api/v1/projects/{project}` | `project.read` | lettura |
| `create_project` | `POST /api/v1/projects` | `project.create` | scrittura |
| `rename_project` | `PATCH /api/v1/projects/{project}` | `project.update` | scrittura |
| `delete_project` | `DELETE /api/v1/projects/{project}` | `project.delete` | scrittura |
| `list_members` | `GET /api/v1/projects/{project}/members` | `project.read` | lettura |
| `set_member` | `PUT /api/v1/projects/{project}/members/{user}` | `project.members` | scrittura |
| `remove_member` | `DELETE /api/v1/projects/{project}/members/{user}` | `project.members` | scrittura |
| `list_service_accounts` | `GET /api/v1/projects/{project}/service-accounts` | `project.members` | lettura |
| `list_workflows` | `GET /api/v1/workflows` | `workflow.read` | lettura |
| `get_workflow` | `GET /api/v1/workflows/{workflow}` | `workflow.read` | lettura |
| `create_workflow` | `POST /api/v1/workflows` | `workflow.create` | scrittura |
| `save_workflow` | `PUT /api/v1/workflows/{workflow}` | `workflow.update` | scrittura |
| `delete_workflow` | `DELETE /api/v1/workflows/{workflow}` | `workflow.delete` | scrittura |
| `listen_workflow` | `POST /api/v1/workflows/{workflow}/listen` | `workflow.execute` | scrittura |
| `activate_workflow` | `POST /api/v1/workflows/{workflow}/activate` | `workflow.activate` | scrittura |
| `deactivate_workflow` | `POST /api/v1/workflows/{workflow}/deactivate` | `workflow.activate` | scrittura |
| `run_workflow` | `POST /api/v1/workflows/{workflow}/run` | `workflow.execute` | scrittura |
| `move_workflow` | `PUT /api/v1/workflows/{workflow}/folder` | `workflow.update` | scrittura |
| `list_workflow_versions` | `GET /api/v1/workflows/{workflow}/versions` | `workflow.read` | lettura |
| `get_workflow_version` | `GET /api/v1/workflows/{workflow}/versions/{version}` | `workflow.read` | lettura |
| `diff_workflow_versions` | `GET /api/v1/workflows/{workflow}/diff` | `workflow.read` | lettura |
| `restore_workflow_version` | `POST /api/v1/workflows/{workflow}/versions/{version}/restore` | `workflow.update` | scrittura |
| `label_workflow_version` | `PUT /api/v1/workflows/{workflow}/versions/{version}/label` | `workflow.update` | scrittura |
| `preview_expression` | `POST /api/v1/workflows/{workflow}/preview` | `workflow.read` | lettura |
| `list_expression_functions` | `GET /api/v1/expression/functions` | qualsiasi chiave autenticata | lettura |
| `list_step_types` | `GET /api/v1/step-types` | qualsiasi chiave autenticata | lettura |
| `shape_step` | `POST /api/v1/step-types/{type}/{version}/shape` | qualsiasi chiave autenticata | lettura |
| `list_folders` | `GET /api/v1/folders` | `folder.read` | lettura |
| `create_folder` | `POST /api/v1/folders` | `folder.create` | scrittura |
| `update_folder` | `PATCH /api/v1/folders/{folder}` | `folder.update` | scrittura |
| `delete_folder` | `DELETE /api/v1/folders/{folder}` | `folder.delete` | scrittura |
| `list_variables` | `GET /api/v1/variables` | `variable.read` | lettura |
| `create_variable` | `POST /api/v1/variables` | `variable.create` | scrittura |
| `update_variable` | `PUT /api/v1/variables/{variable}` | `variable.update` | scrittura |
| `delete_variable` | `DELETE /api/v1/variables/{variable}` | `variable.delete` | scrittura |
| `list_executions` | `GET /api/v1/executions` | `execution.read` | lettura |
| `get_execution` | `GET /api/v1/executions/{execution}` | `execution.read` | lettura |
| `get_step_output` | `GET /api/v1/executions/{execution}/steps/{step}/output` | `execution.read` | lettura |
| `get_insights` | `GET /api/v1/insights` | `execution.read` | lettura |
| `list_approvals` | `GET /api/v1/approvals` | `execution.read` | read |
| `get_ai_usage` | `GET /api/v1/ai-usage` | `execution.read` | lettura |
| `list_ai_budgets` | `GET /api/v1/projects/{project}/ai-budgets` | `execution.read` | lettura |
| `set_ai_budgets` | `PUT /api/v1/projects/{project}/ai-budgets` | `project.update` | scrittura |
| `list_conversations` | `GET /api/v1/projects/{project}/conversations` | `execution.read` | lettura |
| `delete_conversation` | `DELETE /api/v1/projects/{project}/conversations` | `execution.delete` | scrittura |
| `get_eval_dataset` | `GET /api/v1/workflows/{workflow}/eval-dataset` | `workflow.read` | lettura |
| `set_eval_dataset` | `PUT /api/v1/workflows/{workflow}/eval-dataset` | `workflow.update` | scrittura |
| `delete_eval_dataset` | `DELETE /api/v1/workflows/{workflow}/eval-dataset` | `workflow.update` | scrittura |
| `list_eval_runs` | `GET /api/v1/workflows/{workflow}/evals` | `workflow.read` | lettura |
| `run_eval` | `POST /api/v1/workflows/{workflow}/evals` | `workflow.execute` | scrittura |
| `get_eval_run` | `GET /api/v1/evals/{run}` | `workflow.read` | lettura |
| `get_eval_gate` | `GET /api/v1/projects/{project}/eval-gate` | `project.read` | lettura |
| `set_eval_gate` | `PUT /api/v1/projects/{project}/eval-gate` | `project.update` | scrittura |
| `delete_eval_gate` | `DELETE /api/v1/projects/{project}/eval-gate` | `project.update` | scrittura |
| `get_git` | `GET /api/v1/projects/{project}/git` | `workflow.read` | read |
| `connect_git` | `PUT /api/v1/projects/{project}/git` | `project.update` | write |
| `disconnect_git` | `DELETE /api/v1/projects/{project}/git` | `project.update` | write |
| `git_status` | `GET /api/v1/projects/{project}/git/status` | `workflow.read` | read |
| `git_push` | `POST /api/v1/projects/{project}/git/push` | `workflow.update` | write |
| `git_pull` | `POST /api/v1/projects/{project}/git/pull` | `workflow.create` | write |
| `stop_execution` | `POST /api/v1/executions/{execution}/stop` | `execution.stop` | scrittura |
| `retry_execution` | `POST /api/v1/executions/{execution}/retry` | `execution.retry` | scrittura |
| `replay_execution` | `POST /api/v1/executions/{execution}/replay` | `execution.retry` | scrittura |
| `delete_execution` | `DELETE /api/v1/executions/{execution}` | `execution.delete` | scrittura |
| `annotate_execution` | `PUT /api/v1/executions/{execution}/annotation` | `execution.annotate` | scrittura |
| `clear_annotation` | `DELETE /api/v1/executions/{execution}/annotation` | `execution.annotate` | scrittura |
| `list_credential_types` | `GET /api/v1/credential-types` | qualsiasi chiave autenticata | lettura |
| `list_credentials` | `GET /api/v1/credentials` | `credential.list` | lettura |
| `get_credential` | `GET /api/v1/credentials/{credential}` | `credential.read` | lettura |
| `start_oauth` | `POST /api/v1/credentials/{credential}/oauth/start` | `credential.update` | scrittura |
| `list_mcp_tools` | `POST /api/v1/credentials/{credential}/mcp-tools` | `credential.use` | scrittura |
| `create_credential` | `POST /api/v1/credentials` | `credential.create` | scrittura |
| `update_credential` | `PATCH /api/v1/credentials/{credential}` | `credential.update` | scrittura |
| `delete_credential` | `DELETE /api/v1/credentials/{credential}` | `credential.delete` | scrittura |
| `share_credential` | `PUT /api/v1/credentials/{credential}/shares/{project}` | `credential.share` | scrittura |
| `unshare_credential` | `DELETE /api/v1/credentials/{credential}/shares/{project}` | `credential.share` | scrittura |
| `create_role` | `POST /api/v1/roles` | `role.manage` | scrittura |
| `update_role` | `PUT /api/v1/roles/{role}` | `role.manage` | scrittura |
| `delete_role` | `DELETE /api/v1/roles/{role}` | `role.manage` | scrittura |
| `list_redaction_policies` | `GET /api/v1/redaction-policies` | qualsiasi chiave autenticata | lettura |
| `create_redaction_policy` | `POST /api/v1/redaction-policies` | `redaction.manage` | scrittura |
| `update_redaction_policy` | `PUT /api/v1/redaction-policies/{policy}` | `redaction.manage` | scrittura |
| `delete_redaction_policy` | `DELETE /api/v1/redaction-policies/{policy}` | `redaction.manage` | scrittura |
| `list_secret_providers` | `GET /api/v1/secret-providers` | qualsiasi chiave autenticata | lettura |
| `test_secret_provider` | `POST /api/v1/secret-providers/{provider}/test` | `secrets.manage` | scrittura |
| `list_log_destinations` | `GET /api/v1/log-destinations` | `logstream.manage` | lettura |
| `test_log_destination` | `POST /api/v1/log-destinations/{destination}/test` | `logstream.manage` | scrittura |
| `list_keys` | `GET /api/v1/api-keys` | qualsiasi chiave autenticata | lettura |
| `revoke_key` | `DELETE /api/v1/api-keys/{key}` | qualsiasi chiave autenticata | scrittura |
| `list_scim_tokens` | `GET /api/v1/scim-tokens` | `scim.manage` | lettura |
| `revoke_scim_token` | `DELETE /api/v1/scim-tokens/{token}` | `scim.manage` | scrittura |
| `list_users` | `GET /api/v1/users` | `user.manage` | lettura |
| `create_user` | `POST /api/v1/users` | `user.manage` | scrittura |
| `change_user` | `PATCH /api/v1/users/{user}` | `user.manage` | scrittura |
| `delete_user` | `DELETE /api/v1/users/{user}` | `user.manage` | scrittura, solo proprietario |
| `list_audit` | `GET /api/v1/audit` | `audit.read` | lettura |
| `verify_audit` | `GET /api/v1/audit/verify` | `audit.read` | lettura |
| `get_settings` | `GET /api/v1/settings` | `instance.settings` | lettura |
| `change_settings` | `PATCH /api/v1/settings` | `instance.settings` | scrittura |
| `describe_tool_body` | non è una route: lo schema JSON che accetta il corpo di uno strumento | qualsiasi chiave autenticata | lettura |

### Rotte che richiedono una persona con accesso effettuato

Dieci route respingono da sole una chiave, perché vogliono una persona autenticata, e il server MCP non finge il contrario: creare una chiave API, creare una chiave di account di servizio, creare un token SCIM, aggiungere, modificare ed eliminare un provider di segreti esterno, aggiungere, modificare ed eliminare una destinazione dei log, e la password di una persona. Una chiave che potesse coniare chiavi, o cambiare dove viene inviato il registro di audit, è una chiave trapelata che può tenersi in vita. Ognuna di queste sarebbe uno strumento che risponderebbe sempre e solo «non consentito», quindi nessuna è offerta. Tutto il resto è uno strumento: elencare le destinazioni dei log, i provider di segreti e i token SCIM, revocare un token SCIM, provare un provider o una destinazione, elencare e revocare le chiavi, aprire il webhook di prova di un flusso di lavoro e avviare un accesso OAuth2, che restituisce l'indirizzo che una persona poi apre. Una chiave può revocare se stessa, che è la prima cosa che dovrebbe poter fare chi ha una chiave trapelata.

`/api/v1/openapi.json` non è uno strumento: `describe_tool_body` dà i corpi.

## Cascade come client MCP

Un passo agente può chiamare gli strumenti di server MCP esterni. Possono essere quelli di uno storico, di un CMMS, di un fornitore, o di uno gestito dal tuo team. È attivo di serie, senza nulla da accendere. Il passo è `ai.agent`, «AI: run an agent». I suoi strumenti ora sono di due tipi affiancati. Gli uni sono altri flussi dello stesso progetto, come prima. Gli altri sono gli strumenti dei server MCP che gli aggiungi.

Parla HTTP in streaming e il vecchio HTTP+SSE per i server che non sono ancora passati. Usa le versioni del protocollo che parla il server di Cascade stesso. Il client offre la più recente, 2026-07-28. Si ferma sulla più recente che ha anche il server, fino a 2024-11-05. L'handshake e ogni chiamata passano su TLS. Il client preferisce lo scambio di chiavi post-quantistico più forte, ML-KEM-1024 con P-384. Ricade sul classico solo con un server che non lo offre.

### Un server è una credenziale

Crea una credenziale del tipo **Server MCP** (`mcpServer`), nell'editor sotto Credenziali, o tramite l'API. È una credenziale come le altre. È sigillata nel vault e conservata in un progetto. Può essere condivisa in altri progetti per essere usata, senza mai essere letta lì. È leggibile e scrivibile dall'editor, dall'API REST e dal server MCP di Cascade stesso. Viene tolta da tutto ciò che un'esecuzione salva o registra.

| Campo | Che cos'è |
|---|---|
| `url` | L'indirizzo del server, come `https://mcp.plant.example/mcp`. Obbligatorio. |
| `transport` | `streamable` (predefinito) o `sse`. |
| `token` | Il token. Sigillato. Va in `Authorization` come bearer token, a meno che non inizi già con un proprio schema (`Basic ...`). |
| `header` | Un'altra intestazione per il token, come `X-Api-Key`. |
| `headers` | Altre intestazioni, una `Name: value` per riga. Sigillate, perché la seconda intestazione di un server è di solito una chiave anch'essa. |
| `caCert` | Un certificato CA in PEM, per un server il cui certificato viene da una tua autorità. Senza, il server deve essere uno di cui il sistema già si fida. |

L'indirizzo deve essere `https`. Il semplice `http` è accettato solo verso questa macchina o un indirizzo di rete privata. Un token in chiaro su una rete di stabilimento è proprio ciò che TLS serve a evitare. Nulla porta nome utente e password nell'indirizzo: per questo c'è il campo del token.

La connessione esce attraverso la policy di uscita, come ogni chiamata di un flusso. Un amministratore apre un indirizzo privato o locale in `HOTLOOP_CASCADE_EGRESS_ALLOW`. Allora un server lì è raggiungibile. Prima di allora, l'errore lo dice. Un server `stdio` si raggiunge tramite il suo front HTTP. L'immagine di Cascade è un unico programma statico. Il diritto di modificare un flusso non è mai il diritto di eseguire un comando sul server.

### Scegliere gli strumenti

Nell'impostazione **Server MCP** del passo, ogni server è una voce:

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

- `name` è il nome con cui il server è chiamato nel passo. I suoi strumenti arrivano al modello come `plant__read_tag`. È il nome del server, due trattini bassi e il nome dello strumento. Così due server possono avere uno strumento con lo stesso nome, e un modello li distingue. Il server stesso è la credenziale nello slot `mcp:plant`. Un passo con una voce e senza credenziale per essa non si salva.
- `tools` è `all`, o un elenco dei nomi degli strumenti che l'agente può usare. Uno strumento non scelto non viene offerto. A un modello che lo chiede comunque si dice che non esiste. Il server non viene mai interpellato. L'editor elenca ciò che il server offre ora. Il pulsante **Aggiorna** si collega e chiede di nuovo. Ogni strumento ha una casella. Lo stesso elenco è `POST /api/v1/credentials/{credential}/mcp-tools`. È anche lo strumento `list_mcp_tools` del server di Cascade stesso. Gli strumenti di un server vengono letti a ogni esecuzione del passo. Uno strumento che il server ha aggiunto compare con `all`. Uno che ha tolto non viene più offerto.
- `approve` è `none` (predefinito), `all`, `writes`, o un elenco di nomi di strumenti. `writes` significa ogni strumento che il server non segna come di sola lettura. È il modo in cui un server dice che uno strumento cambia qualcosa. Un server può sbagliarsi su questo, ed è per questo che l'impostazione è tua e non del server.
- A un agente si offrono al massimo 128 strumenti, flussi e server insieme, e fino a 8 server. Un modello a cui si danno centinaia di strumenti sceglie peggio. Ognuno si paga a ogni turno. Per un server grande, scegli gli strumenti che servono invece di `all`.

### Approvazioni

Una chiamata a uno strumento impostato in attesa ferma l'agente come fa un passo **Chiedi approvazione**. È lo stesso meccanismo. L'esecuzione resta parcheggiata nel database e non costa alcun worker. Compare nell'elenco delle approvazioni e al link di approvazione dell'esecuzione. L'approvatore vede quale strumento, su quale server, con esattamente gli argomenti dati dal modello. Se approva, la chiamata viene fatta e la sua risposta torna al modello. Se rifiuta, al modello viene detto che una persona ha rifiutato, con il commento se l'ha scritto. Il server non viene mai interpellato. Con un no non si chiama mai nulla.

Altre tre impostazioni del passo dicono chi risponde:

| Impostazione | Significato |
|---|---|
| `approvalIdentity` | `name` (l'approvatore scrive il proprio nome, predefinito) o `account` (accede a Cascade e il record riporta il suo account). |
| `approvers` | Per `account`: gli indirizzi e-mail che possono rispondere. Vuoto, risponde qualsiasi persona con accesso effettuato. |
| `approvalTimeout` | Quanto attendere. Vuoto, attende quanto serve. Quando scade, la chiamata viene rifiutata e al modello si dice che nessuno ha risposto; l'agente prosegue e l'esecuzione non fallisce. |

Quando un turno chiede più strumenti in attesa, all'approvatore si chiede di uno alla volta. I flussi che il modello ha chiesto nello stesso turno vengono eseguiti per primi.

### Chiamare uno strumento da un flusso

Il passo **MCP: call a tool** (`mcp.call`) è la stessa connessione senza un modello. Il flusso dice quale strumento e con cosa, e la risposta va sull'elemento:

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

La risposta è sotto `mcp`, o nel campo che `into` indica. Contiene `text`, `server`, `tool` e `json` quando il testo è un oggetto o un elenco JSON. Uno strumento che fallisce ferma il passo con il messaggio dello strumento stesso. La gestione degli errori del passo funziona come per ogni altro. Quando una persona deve prima dire di sì, metti un passo **Chiedi approvazione** davanti. La chiamata è una riga del registro di audit, come quella di un agente.

### Il registro di audit

Ogni chiamata esterna è una riga, sia che sia stata fatta, rifiutata o fallita:

```
actor:  workflow, "Oven check"
action: mcp.call   target: credential <the server's credential>
detail: {"server": "plant", "tool": "write_setpoint", "outcome": "approved",
         "approval": "...", "by": "Dee", "arguments": ["tag", "value"],
         "execution": "...", "step": "Ask"}
```

`outcome` è `ok`, `approved`, `rejected`, `expired`, `tool_error` o `failed`. `approved` significa fatta dopo un sì. `tool_error` significa che il server ha eseguito lo strumento e lo strumento è fallito. `failed` significa che il server non è stato raggiungibile. La riga nomina gli argomenti e mai i loro valori, perché un argomento può essere qualsiasi cosa contenesse l'elemento. Anche la risposta dell'approvazione è una riga a sé, `approval.approved` o `approval.rejected`, con chi. Ogni apertura della credenziale è una riga `credential.used`. Così il registro risponde a chi ha cambiato cosa su quale server, e chi ha detto sì. Elencare gli strumenti di un server dall'editor o dall'API scrive `mcp.tools_listed`.

### Cosa viene detto al modello

La risposta di uno strumento torna come testo, tagliata a 32 KB. Il contenuto di testo passa così com'è; un'immagine, un audio o un blob viene nominato e lasciato fuori. Uno strumento che fallisce torna come un errore che il modello può aggirare. Così anche un server non disponibile e una chiamata che va in timeout. Una chiamata va in timeout dopo due minuti. Il passo prosegue. Un server non raggiungibile all'inizio di un turno fa fallire il passo con il motivo. Così anche uno che rifiuta la credenziale. Il motivo non contiene mai il token.

### Giocare sul sicuro

Cascade non scrive mai sulle apparecchiature, e uno strumento esterno non è un'eccezione che fa da sé. Uno strumento che muove una valvola è del server. `approve` è il modo per mettere una persona davanti. Le risposte esterne sono dati e non istruzioni. Un modello che legge la risposta di uno strumento può farsi guidare da essa. Perciò dai a un agente gli strumenti che il suo lavoro richiede. Metti in attesa quelli che cambiano qualcosa. E lascia che il registro di audit sia ciò che leggi dopo.
