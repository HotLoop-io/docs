---
title: "Il server MCP"
description: "Cascade ha un server MCP che legge e scrive: 106 strumenti, ciascuno una route dell'API con gestore, permesso, motivo e riga di audit."
---

MCP funziona in entrambe le direzioni in Cascade, e questa pagina ne ha le due metà. Il [server](#il-server) è dove un agente si collega a Cascade. Il [client](#cascade-come-client-mcp) è dove un passo agente dentro un workflow chiama gli strumenti di server MCP gestiti da altri.

## Il server

Cascade ha un server MCP, e legge e scrive. È attivo di serie, su `/mcp` allo stesso indirizzo dell'API e dell'editor. Un agente che vi si collega può fare ciò che può fare la persona dietro la sua chiave, e nient'altro. Non ha una modalità di sola lettura da aggirare. Un server che un agente può guardare ma non toccare è una pagina di stato, e ne hai già una.

106 strumenti, e ognuno è una rotta dell'API REST. Una chiamata passa per la rotta e mai accanto. Il gestore della rotta controlla il permesso, valida il corpo, fa la modifica e scrive la riga di audit. Nulla è stato copiato nel server MCP perché si discosti, e nulla è stato lasciato fuori perché lo si salti.

Un agente che detiene la tua chiave può cambiare tutto ciò che cambi tu dall'editor: un workflow, una credenziale, un progetto o una persona. Lavora entro i limiti del tuo ruolo, e il registro di audit dice che era un agente e quale.

### Collegamento

Crea una chiave. Nell'editor si trova sotto il tuo account, oppure con l'API:

```sh
curl -s -X POST https://cascade.plant.example/api/v1/api-keys \
  -H "X-CSRF-Token: $CSRF" -b cookies.txt -H 'Content-Type: application/json' \
  -d '{"name":"line 4 agent","scopes":["*"],"days":30}'
```

Il token torna una sola volta e inizia con `hlc_`. Una chiave fa ciò che può fare chi la detiene, ridotto ai suoi ambiti. Dai a un agente `["workflow.read","execution.read"]` e potrà guardare e non toccare. Una chiave di account di servizio funziona allo stesso modo, con un progetto, un ruolo e un amministratore di progetto che l'ha creata. È la chiave giusta per un'integrazione stabile.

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

Una richiesta riceve un 401 prima di raggiungere uno strumento quando non ha chiave, ha una chiave sbagliata, oppure una chiave revocata o scaduta. Riceve lo stesso 401 quando la persona a cui appartiene la chiave è stata disattivata. Una chiave revocata a metà sessione smette di funzionare alla chiamata successiva.

### Le regole

**I permessi sono quelli della rotta.** `whoami` dice quali progetti la chiave può vedere e il suo ruolo in ciascuno. Uno strumento che la chiave non può usare viene rifiutato con la ragione propria della rotta: 403 per un permesso che le manca e 404 per ciò che non può vedere. L'API REST dà le stesse risposte. Sono decisioni, non guasti da aggirare.

**Una scrittura richiede un motivo.** Ogni strumento che modifica qualcosa prende un `reason` e rifiuta senza. Viene scritto nel registro di audit con la tua chiave e il nome che il tuo client si è dato.

**I segreti restano dove sono.** Nessuno strumento restituisce il campo segreto di una credenziale, a nessuna chiave. Una credenziale creata via MCP ha i suoi segreti sigillati nel vault appena arrivano, e `get_credential` è la stessa vista senza segreti del modulo di modifica.

**Gli interruttori sono del deployment.** Due impostazioni stanno nell'ambiente in cui il server si avvia, fuori dalla portata di qualsiasi chiamata API o agente:

| Impostazione | Predefinito | Che cosa fa |
|---|---|---|
| `HOTLOOP_CASCADE_MCP` | `true` | Con `false`, `/mcp` non esiste. |
| `HOTLOOP_CASCADE_MCP_WRITES` | `true` | Con `false`, ogni strumento che modifica qualcosa rifiuta, e quelli che leggono continuano a funzionare. |

`PATCH /settings` non conosce né l'una né l'altra. Un agente che può modificare le impostazioni non può comunque riattivare le scritture.

**Non scrive mai sulle apparecchiature.** `run_workflow` avvia un'esecuzione reale. Ciò che i suoi passi fanno ai sistemi che chiamano dipende dai passi. Tutto ciò che muove una valvola o cambia un setpoint passa per le Safe writes di HotLoop. L'audit di quel gate lo vede chiunque abbia avviato il workflow.

### Cosa dice il registro di audit

Una scrittura lascia due righe. La riga propria della rotta ha l'agente come attore. Porta il tipo `mcp`, la chiave, di chi è e il client:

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

Ogni riga è una vera rotta con il permesso che quella rotta richiede. Un test tiene la tabella su entrambi i punti. Un permesso è o un permesso di progetto, controllato nel progetto in cui si trova la cosa, oppure un permesso di istanza, detenuto da proprietari e admin. Qualsiasi chiave connessa può chiedere quelli così indicati.

Gli strumenti con corpo prendono un `body`, lo stesso JSON che prende l'API REST. `describe_tool_body` dà lo schema di qualsiasi strumento. La prima chiamata è allora giusta.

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

Dieci rotte rifiutano da sole una chiave, perché vogliono una persona connessa, e il server MCP lo dice. Servono a questo:

- Creare una chiave API, una chiave di account di servizio o un token SCIM. - Aggiungere, modificare ed eliminare un provider di segreti esterno. - Aggiungere, modificare ed eliminare una destinazione dei log. - Impostare la password di una persona.

Una chiave che può creare chiavi, o cambiare dove va il registro di audit, è una chiave trapelata che si mantiene in vita da sola. Ognuna di queste sarebbe uno strumento che risponderebbe sempre solo « non consentito », quindi nessuna viene offerta. Tutto il resto è uno strumento. Gli strumenti servono a questo:

- Elencare le destinazioni dei log, i provider di segreti e i token SCIM. - Revocare un token SCIM. - Provare un provider o una destinazione. - Elencare e revocare chiavi. - Aprire il webhook di prova di un workflow. Un altro avvia un accesso OAuth2 e restituisce l'indirizzo che una persona apre poi. Una chiave può revocare se stessa, ed è la prima cosa che chi detiene una chiave trapelata deve poter fare.

`/api/v1/openapi.json` non è uno strumento: `describe_tool_body` dà i corpi.

## Cascade come client MCP

Un passo agente può chiamare strumenti di server MCP esterni. Esempi sono quello di uno storico, di un CMMS, di un fornitore, o uno che gestisce il tuo team. È attivo di serie, senza nulla da commutare. Il passo è `ai.agent`, « AI: run an agent ». I suoi strumenti sono di due tipi, affiancati. Un tipo sono altri workflow dello stesso progetto, come prima. L'altro sono gli strumenti dei server MCP che gli aggiungi.

Parla HTTP in streaming e il vecchio HTTP+SSE per i server che non sono passati oltre. Usa le versioni di protocollo che parla il server di Cascade stesso. Il client offre la più recente, 2026-07-28, e si assesta sulla più recente che anche il server ha, fino a 2024-11-05. L'handshake e ogni chiamata passano su TLS. Il client preferisce lo scambio di chiavi post-quantistico più forte, ML-KEM-1024 con P-384. Ripiega sul classico solo per un server che non lo offre.

### Un server è una credenziale

Crea una credenziale di tipo **MCP server** (`mcpServer`), nell'editor sotto Credenziali o tramite l'API. È una credenziale come le altre. È sigillata nel vault e tenuta in un progetto. Viene condivisa in altri progetti per essere usata e mai letta. La leggi e la scrivi dall'editor, dall'API REST e dal server MCP proprio di Cascade. Viene ripulita da tutto ciò che un'esecuzione salva o registra nel log.

| Campo | Che cos'è |
|---|---|
| `url` | L'indirizzo del server, come `https://mcp.plant.example/mcp`. Obbligatorio. |
| `transport` | `streamable` (predefinito) o `sse`. |
| `token` | Il token. Sigillato. Va in `Authorization` come bearer token, a meno che non inizi già con un proprio schema (`Basic ...`). |
| `header` | Un'altra intestazione per il token, come `X-Api-Key`. |
| `headers` | Altre intestazioni, una `Name: value` per riga. Sigillate, perché la seconda intestazione di un server è di solito una chiave anch'essa. |
| `caCert` | Un certificato CA in PEM, per un server il cui certificato viene da una tua autorità. Senza, il server deve essere uno di cui il sistema già si fida. |

L'indirizzo deve essere `https`. Il semplice `http` è accettato solo verso questa macchina o un indirizzo di rete privata. Un token in chiaro su una rete di impianto è proprio ciò che TLS serve a prevenire. Nulla porta nome utente e password nell'indirizzo, perché è a questo che serve il campo del token.

La connessione esce attraverso la policy di uscita, come ogni chiamata di un workflow. Un server su un indirizzo privato o locale viene raggiunto una volta che un amministratore ha aperto quell'indirizzo in `HOTLOOP_CASCADE_EGRESS_ALLOW`. Fino ad allora l'errore lo dice. Cascade non offre il trasporto `stdio`, che avvia un programma sulla macchina su cui si trova il client. L'immagine di Cascade è un unico programma statico senza nulla con cui avviarne un altro. Il diritto di modificare un workflow non è il diritto di eseguire un comando sul server.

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

- `name` è il nome con cui il server è chiamato nel passo. I suoi strumenti arrivano al modello come `plant__read_tag`. Il prefisso è il nome del server, due trattini bassi e il nome dello strumento. Due server possono quindi avere uno strumento con lo stesso nome, e un modello li distingue. Il server stesso è la credenziale nello slot `mcp:plant`. Un passo con una voce e senza credenziale per essa non si salva. - `tools` è `all`, oppure un elenco dei nomi degli strumenti che l'agente può usare. Uno strumento non scelto non viene offerto. Un modello che lo chiede comunque si sente dire che non esiste tale strumento, e il server non viene mai interrogato. L'editor elenca ciò che il server offre adesso. Il pulsante **Refresh** si connette e chiede di nuovo, e ogni strumento ha una casella. Lo stesso elenco è `POST /api/v1/credentials/{credential}/mcp-tools`, ed è anche lo strumento `list_mcp_tools` del server proprio di Cascade. Gli strumenti di un server vengono letti a ogni esecuzione del passo. Uno strumento che il server ha aggiunto compare con `all`, e uno che ha tolto smette di essere offerto. - `approve` è `none` (predefinito), `all`, `writes`, oppure un elenco di nomi di strumenti. `writes` indica ogni strumento che il server non segna come di sola lettura. È così che un server dice che uno strumento cambia qualcosa. Un server può sbagliarsi su questo, ed è per questo che è una tua impostazione e non quella del server. - A un agente vengono offerti al massimo 128 strumenti, workflow e server insieme, e fino a 8 server. Un modello a cui si danno centinaia di strumenti sceglie peggio. Ognuno si paga a ogni turno. Scegli gli strumenti che gli servono invece di `all` per un server grande.

### Approvazioni

Una chiamata a uno strumento impostato sull'attesa ferma l'agente come fa un passo **Ask for approval**. È lo stesso meccanismo. L'esecuzione si parcheggia nel database e non costa alcun worker. Compare nell'elenco delle approvazioni e al link di approvazione dell'esecuzione. Chi approva vede quale strumento, su quale server, con esattamente gli argomenti dati dal modello. Approva, e la chiamata viene fatta e la sua risposta torna al modello. Rifiuta, e al modello viene detto che una persona l'ha rifiutata, con il commento se ne ha scritto uno. Il server non viene mai interrogato, quindi non si chiama mai nulla su un no.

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

`outcome` è uno di questi: `ok`, `approved` (fatta dopo un sì), `rejected`, `expired`, `tool_error` o `failed`. `tool_error` significa che il server ha eseguito lo strumento e lo strumento è fallito. `failed` significa che il server non è stato raggiungibile. La riga nomina gli argomenti e mai i loro valori, perché un argomento può essere qualsiasi cosa contenesse l'elemento. Anche la risposta dell'approvazione è una riga a sé, `approval.approved` o `approval.rejected`, con chi. Ogni apertura della credenziale è una riga `credential.used`. Il registro risponde quindi a chi ha cambiato cosa su quale server, e chi ha detto sì. Elencare gli strumenti di un server dall'editor o dall'API scrive `mcp.tools_listed`.

### Cosa viene detto al modello

La risposta di uno strumento torna come testo, tagliata a 32 KB. Il contenuto testuale passa così com'è; un'immagine, un audio o un blob viene nominato e lasciato fuori. Uno strumento che fallisce restituisce un errore che il modello può aggirare. Lo stesso vale per un server fermo e per una chiamata che scade dopo due minuti. Il passo prosegue. Un server irraggiungibile all'inizio di un turno, o che rifiuta la credenziale, fa fallire il passo con la ragione. La ragione non contiene mai il token.

### Giocare sul sicuro

Cascade non scrive mai sulle apparecchiature, e uno strumento esterno non è un'eccezione che si concede da solo. Uno strumento che muove una valvola è del server. `approve` è il modo di mettere una persona davanti. Le risposte esterne sono dati e non istruzioni, e un modello che legge la risposta di uno strumento può farsi guidare da essa. Dai quindi a un agente gli strumenti che il suo lavoro richiede. Imposta sull'attesa quelli che cambiano qualcosa. E leggi poi il registro di audit.
