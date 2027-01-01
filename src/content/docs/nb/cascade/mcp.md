---
title: "MCP-serveren"
description: "Cascade har en MCP-server som leser og skriver: 91 verktøy, hvert en API-rute med sin egen behandler, sin tillatelse, en begrunnelse og en revisjonsrad."
---

MCP går begge veier i Cascade. Denne siden har de to halvdelene. [Serveren](#serveren) er der en agent kobler seg til Cascade. [Klienten](#cascade-som-mcp-klient) er der et agentsteg i en arbeidsflyt kaller verktøy på MCP-servere som noen andre driver.

## Serveren

Cascade har en MCP-server, og den leser og skriver. Den leveres på, på `/mcp` på samme adresse som API-et og editoren, og en agent som kobler til den, kan gjøre det personen bak nøkkelen kan gjøre, og ingenting utover det. Det finnes ingen skrivebeskyttet modus å komme seg rundt, for en server en agent kan se på men ikke røre, er en statusside, og den har du allerede.

106 verktøy, og hvert av dem er en rute i REST-API-et. Et kall går ikke ved siden av ruten, det går gjennom den: rutens egen behandler sjekker tillatelsen, validerer innholdet, gjør endringen og skriver revisjonsraden. Ingenting er kopiert inn i MCP-serveren for å drive fra hverandre, og ingenting er utelatt for å gå utenom.

Hva det betyr for deg: hvis en arbeidsflyt, en legitimasjon, et prosjekt eller en person er noe du kan endre fra editoren, kan en agent med nøkkelen din endre det også, innenfor rollens grenser, og revisjonsloggen sier at det var en agent og hvilken.

### Koble til

Lag en nøkkel. I editoren ligger den under kontoen din, eller med API-et:

```sh
curl -s -X POST https://cascade.plant.example/api/v1/api-keys \
  -H "X-CSRF-Token: $CSRF" -b cookies.txt -H 'Content-Type: application/json' \
  -d '{"name":"line 4 agent","scopes":["*"],"days":30}'
```

Tokenet kommer tilbake én gang og starter med `hlc_`. En nøkkel gjør det innehaveren kunne gjøre, beskåret til sine omfang: gi en agent `["workflow.read","execution.read"]`, så kan den se og ikke røre. En tjenestekontonøkkel (ett prosjekt, én rolle, laget av en prosjektadministrator) fungerer likt og er riktig nøkkel for en fast integrasjon.

Pek så klienten mot `/mcp` og send nøkkelen som bearer-token. Transporten den snakker, er streamable HTTP:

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

En forespørsel uten nøkkel, med feil nøkkel, med en tilbakekalt eller utløpt nøkkel, eller der personen er slått av, får en 401 før den når noe verktøy, og en nøkkel som tilbakekalles midt i en økt, slutter å virke ved neste kall.

### Reglene

**Tillatelsene er rutens.** `whoami` sier hvilke prosjekter nøkkelen kan se og rollen den har i hvert. Et verktøy nøkkelen ikke har lov å bruke, avvises med rutens egen begrunnelse: 403 for en tillatelse den mangler, 404 for noe den ikke kan se, som er samme svar REST-API-et gir. Det er en beslutning, ikke en feil å komme seg rundt.

**En skriving trenger en begrunnelse.** Hvert verktøy som endrer noe, tar en `reason` og nekter uten. Den skrives til revisjonsloggen med nøkkelen din og navnet klienten ga seg selv.

**Hemmeligheter blir der de er.** Ingen verktøy returnerer det hemmelige feltet i en legitimasjon, til noen nøkkel, og en legitimasjon laget over MCP får hemmelighetene sine forseglet i hvelvet idet de kommer inn. `get_credential` er den samme visningen uten hemmeligheter som redigeringsskjemaet har.

**Bryterne tilhører utrullingen.** To innstillinger, i miljøet serveren starter i, som ingen API-kall og ingen agent kan endre:

| Innstilling | Standard | Hva den gjør |
|---|---|---|
| `HOTLOOP_CASCADE_MCP` | `true` | Med `false` finnes ikke `/mcp`. |
| `HOTLOOP_CASCADE_MCP_WRITES` | `true` | Med `false` nekter hvert verktøy som endrer noe, og de som leser, virker fortsatt. |

`PATCH /settings` kjenner ingen av dem, så en agent som kan redigere innstillingene, kan likevel ikke slå skriving på igjen.

**Den skriver aldri til utstyr.** `run_workflow` starter en ekte kjøring, og hva trinnene gjør med systemene de kaller, er opp til trinnene. Alt som flytter en ventil eller endrer et settpunkt, går gjennom HotLoops Safe writes, så revisjonen der ser det uansett hvem som startet arbeidsflyten.

### Hva revisjonsloggen sier

To rader for en skriving. Rutens egen rad har agenten som aktør, med typen `mcp`, nøkkelen, hvem den tilhører og klienten:

```
actor:  mcp, "line 4 agent (service@plant.example) via claude-desktop"
action: workflow.created
```

Og én rad fra verktøyet, med begrunnelsen, skrevet enten ruten sa ja eller nektet:

```
action: mcp.write   target: create_workflow
detail: {"reason": "the line 4 oven needs a setpoint workflow", "method": "POST", "path": "/api/v1/workflows", "status": 201}
```

`list_audit` med `action=mcp.write` er hver endring en agent har gjort og hvorfor.

### Verktøyene

Hver rad er en ekte rute og tillatelsen ruten ber om, og en test holder tabellen til begge deler. En tillatelse er enten en prosjekttillatelse (den sjekkes i prosjektet tingen ligger i) eller en instanstillatelse (eiere og administratorer). Enhver innlogget nøkkel kan be om de som er merket slik.

Verktøy med innhold tar en `body`, den samme JSON-en REST-API-et tar. `describe_tool_body` gir skjemaet til ethvert verktøy, så det første kallet blir riktig.

| Verktøy | Rute | Tillatelse | Type |
|---|---|---|---|
| `get_version` | `GET /api/v1/version` | enhver innlogget nøkkel | lesing |
| `whoami` | `GET /api/v1/me` | enhver innlogget nøkkel | lesing |
| `list_permissions` | `GET /api/v1/permissions` | enhver innlogget nøkkel | lesing |
| `list_roles` | `GET /api/v1/roles` | enhver innlogget nøkkel | lesing |
| `get_role` | `GET /api/v1/roles/{role}` | enhver innlogget nøkkel | lesing |
| `list_projects` | `GET /api/v1/projects` | `project.read` | lesing |
| `get_project` | `GET /api/v1/projects/{project}` | `project.read` | lesing |
| `create_project` | `POST /api/v1/projects` | `project.create` | skriving |
| `rename_project` | `PATCH /api/v1/projects/{project}` | `project.update` | skriving |
| `delete_project` | `DELETE /api/v1/projects/{project}` | `project.delete` | skriving |
| `list_members` | `GET /api/v1/projects/{project}/members` | `project.read` | lesing |
| `set_member` | `PUT /api/v1/projects/{project}/members/{user}` | `project.members` | skriving |
| `remove_member` | `DELETE /api/v1/projects/{project}/members/{user}` | `project.members` | skriving |
| `list_service_accounts` | `GET /api/v1/projects/{project}/service-accounts` | `project.members` | lesing |
| `list_workflows` | `GET /api/v1/workflows` | `workflow.read` | lesing |
| `get_workflow` | `GET /api/v1/workflows/{workflow}` | `workflow.read` | lesing |
| `create_workflow` | `POST /api/v1/workflows` | `workflow.create` | skriving |
| `save_workflow` | `PUT /api/v1/workflows/{workflow}` | `workflow.update` | skriving |
| `delete_workflow` | `DELETE /api/v1/workflows/{workflow}` | `workflow.delete` | skriving |
| `listen_workflow` | `POST /api/v1/workflows/{workflow}/listen` | `workflow.execute` | skriving |
| `activate_workflow` | `POST /api/v1/workflows/{workflow}/activate` | `workflow.activate` | skriving |
| `deactivate_workflow` | `POST /api/v1/workflows/{workflow}/deactivate` | `workflow.activate` | skriving |
| `run_workflow` | `POST /api/v1/workflows/{workflow}/run` | `workflow.execute` | skriving |
| `move_workflow` | `PUT /api/v1/workflows/{workflow}/folder` | `workflow.update` | skriving |
| `list_workflow_versions` | `GET /api/v1/workflows/{workflow}/versions` | `workflow.read` | lesing |
| `get_workflow_version` | `GET /api/v1/workflows/{workflow}/versions/{version}` | `workflow.read` | lesing |
| `diff_workflow_versions` | `GET /api/v1/workflows/{workflow}/diff` | `workflow.read` | lesing |
| `restore_workflow_version` | `POST /api/v1/workflows/{workflow}/versions/{version}/restore` | `workflow.update` | skriving |
| `label_workflow_version` | `PUT /api/v1/workflows/{workflow}/versions/{version}/label` | `workflow.update` | skriving |
| `preview_expression` | `POST /api/v1/workflows/{workflow}/preview` | `workflow.read` | lesing |
| `list_expression_functions` | `GET /api/v1/expression/functions` | enhver innlogget nøkkel | lesing |
| `list_step_types` | `GET /api/v1/step-types` | enhver innlogget nøkkel | lesing |
| `shape_step` | `POST /api/v1/step-types/{type}/{version}/shape` | enhver innlogget nøkkel | lesing |
| `list_folders` | `GET /api/v1/folders` | `folder.read` | lesing |
| `create_folder` | `POST /api/v1/folders` | `folder.create` | skriving |
| `update_folder` | `PATCH /api/v1/folders/{folder}` | `folder.update` | skriving |
| `delete_folder` | `DELETE /api/v1/folders/{folder}` | `folder.delete` | skriving |
| `list_variables` | `GET /api/v1/variables` | `variable.read` | lesing |
| `create_variable` | `POST /api/v1/variables` | `variable.create` | skriving |
| `update_variable` | `PUT /api/v1/variables/{variable}` | `variable.update` | skriving |
| `delete_variable` | `DELETE /api/v1/variables/{variable}` | `variable.delete` | skriving |
| `list_executions` | `GET /api/v1/executions` | `execution.read` | lesing |
| `get_execution` | `GET /api/v1/executions/{execution}` | `execution.read` | lesing |
| `get_step_output` | `GET /api/v1/executions/{execution}/steps/{step}/output` | `execution.read` | lesing |
| `get_insights` | `GET /api/v1/insights` | `execution.read` | lesing |
| `list_approvals` | `GET /api/v1/approvals` | `execution.read` | read |
| `get_ai_usage` | `GET /api/v1/ai-usage` | `execution.read` | lesing |
| `list_ai_budgets` | `GET /api/v1/projects/{project}/ai-budgets` | `execution.read` | lesing |
| `set_ai_budgets` | `PUT /api/v1/projects/{project}/ai-budgets` | `project.update` | skriving |
| `list_conversations` | `GET /api/v1/projects/{project}/conversations` | `execution.read` | lesing |
| `delete_conversation` | `DELETE /api/v1/projects/{project}/conversations` | `execution.delete` | skriving |
| `get_eval_dataset` | `GET /api/v1/workflows/{workflow}/eval-dataset` | `workflow.read` | lesing |
| `set_eval_dataset` | `PUT /api/v1/workflows/{workflow}/eval-dataset` | `workflow.update` | skriving |
| `delete_eval_dataset` | `DELETE /api/v1/workflows/{workflow}/eval-dataset` | `workflow.update` | skriving |
| `list_eval_runs` | `GET /api/v1/workflows/{workflow}/evals` | `workflow.read` | lesing |
| `run_eval` | `POST /api/v1/workflows/{workflow}/evals` | `workflow.execute` | skriving |
| `get_eval_run` | `GET /api/v1/evals/{run}` | `workflow.read` | lesing |
| `get_eval_gate` | `GET /api/v1/projects/{project}/eval-gate` | `project.read` | lesing |
| `set_eval_gate` | `PUT /api/v1/projects/{project}/eval-gate` | `project.update` | skriving |
| `delete_eval_gate` | `DELETE /api/v1/projects/{project}/eval-gate` | `project.update` | skriving |
| `get_git` | `GET /api/v1/projects/{project}/git` | `workflow.read` | read |
| `connect_git` | `PUT /api/v1/projects/{project}/git` | `project.update` | write |
| `disconnect_git` | `DELETE /api/v1/projects/{project}/git` | `project.update` | write |
| `git_status` | `GET /api/v1/projects/{project}/git/status` | `workflow.read` | read |
| `git_push` | `POST /api/v1/projects/{project}/git/push` | `workflow.update` | write |
| `git_pull` | `POST /api/v1/projects/{project}/git/pull` | `workflow.create` | write |
| `stop_execution` | `POST /api/v1/executions/{execution}/stop` | `execution.stop` | skriving |
| `retry_execution` | `POST /api/v1/executions/{execution}/retry` | `execution.retry` | skriving |
| `replay_execution` | `POST /api/v1/executions/{execution}/replay` | `execution.retry` | skriving |
| `delete_execution` | `DELETE /api/v1/executions/{execution}` | `execution.delete` | skriving |
| `annotate_execution` | `PUT /api/v1/executions/{execution}/annotation` | `execution.annotate` | skriving |
| `clear_annotation` | `DELETE /api/v1/executions/{execution}/annotation` | `execution.annotate` | skriving |
| `list_credential_types` | `GET /api/v1/credential-types` | enhver innlogget nøkkel | lesing |
| `list_credentials` | `GET /api/v1/credentials` | `credential.list` | lesing |
| `get_credential` | `GET /api/v1/credentials/{credential}` | `credential.read` | lesing |
| `start_oauth` | `POST /api/v1/credentials/{credential}/oauth/start` | `credential.update` | skriving |
| `list_mcp_tools` | `POST /api/v1/credentials/{credential}/mcp-tools` | `credential.use` | skriving |
| `create_credential` | `POST /api/v1/credentials` | `credential.create` | skriving |
| `update_credential` | `PATCH /api/v1/credentials/{credential}` | `credential.update` | skriving |
| `delete_credential` | `DELETE /api/v1/credentials/{credential}` | `credential.delete` | skriving |
| `share_credential` | `PUT /api/v1/credentials/{credential}/shares/{project}` | `credential.share` | skriving |
| `unshare_credential` | `DELETE /api/v1/credentials/{credential}/shares/{project}` | `credential.share` | skriving |
| `create_role` | `POST /api/v1/roles` | `role.manage` | skriving |
| `update_role` | `PUT /api/v1/roles/{role}` | `role.manage` | skriving |
| `delete_role` | `DELETE /api/v1/roles/{role}` | `role.manage` | skriving |
| `list_redaction_policies` | `GET /api/v1/redaction-policies` | enhver innlogget nøkkel | lesing |
| `create_redaction_policy` | `POST /api/v1/redaction-policies` | `redaction.manage` | skriving |
| `update_redaction_policy` | `PUT /api/v1/redaction-policies/{policy}` | `redaction.manage` | skriving |
| `delete_redaction_policy` | `DELETE /api/v1/redaction-policies/{policy}` | `redaction.manage` | skriving |
| `list_secret_providers` | `GET /api/v1/secret-providers` | enhver innlogget nøkkel | lesing |
| `test_secret_provider` | `POST /api/v1/secret-providers/{provider}/test` | `secrets.manage` | skriving |
| `list_log_destinations` | `GET /api/v1/log-destinations` | `logstream.manage` | lesing |
| `test_log_destination` | `POST /api/v1/log-destinations/{destination}/test` | `logstream.manage` | skriving |
| `list_keys` | `GET /api/v1/api-keys` | enhver innlogget nøkkel | lesing |
| `revoke_key` | `DELETE /api/v1/api-keys/{key}` | enhver innlogget nøkkel | skriving |
| `list_scim_tokens` | `GET /api/v1/scim-tokens` | `scim.manage` | lesing |
| `revoke_scim_token` | `DELETE /api/v1/scim-tokens/{token}` | `scim.manage` | skriving |
| `list_users` | `GET /api/v1/users` | `user.manage` | lesing |
| `create_user` | `POST /api/v1/users` | `user.manage` | skriving |
| `change_user` | `PATCH /api/v1/users/{user}` | `user.manage` | skriving |
| `delete_user` | `DELETE /api/v1/users/{user}` | `user.manage` | skriving, bare eier |
| `list_audit` | `GET /api/v1/audit` | `audit.read` | lesing |
| `verify_audit` | `GET /api/v1/audit/verify` | `audit.read` | lesing |
| `get_settings` | `GET /api/v1/settings` | `instance.settings` | lesing |
| `change_settings` | `PATCH /api/v1/settings` | `instance.settings` | skriving |
| `describe_tool_body` | ikke en rute: JSON-skjemaet som innholdet til et verktøy bruker | enhver innlogget nøkkel | lesing |

### Ruter som trenger en pålogget person

Ti ruter avviser en nøkkel selv, fordi de vil ha en innlogget person, og MCP-serveren later ikke som noe annet: å lage en API-nøkkel, å lage en tjenestekontonøkkel, å lage et SCIM-token, å legge til, endre og slette en ekstern hemmelighetsleverandør, å legge til, endre og slette et loggmål, og en persons eget passord. En nøkkel som kunne lage nøkler, eller endre hvor revisjonsloggen sendes, er en lekket nøkkel som kan holde seg selv i live. Hver av dem ville vært et verktøy som bare svarte «ikke tillatt», så ingen tilbys. Alt ved siden av er et verktøy: å liste loggmålene, hemmelighetsleverandørene og SCIM-tokenene, å tilbakekalle et SCIM-token, å teste en leverandør eller et mål, å liste og tilbakekalle nøkler, å åpne en arbeidsflyts testwebhook og å starte en OAuth2-innlogging, som gir tilbake adressen en person så åpner. En nøkkel kan tilbakekalle seg selv, som er det første innehaveren av en lekket nøkkel bør kunne gjøre.

`/api/v1/openapi.json` er ikke et verktøy: `describe_tool_body` gir innholdet.

## Cascade som MCP-klient

Et agentsteg kan kalle verktøy på eksterne MCP-servere. Det kan være en historikers, et CMMS, en leverandørs, eller en som ditt eget team driver. Det er slått på fra start, uten noe å skru på. Steget er `ai.agent`, «AI: run an agent». Verktøyene er nå av to slag side om side. Det ene er andre arbeidsflyter i samme prosjekt, som før. Det andre er verktøyene til MCP-serverne du legger til.

Den snakker streambar HTTP, og den eldre HTTP+SSE for servere som ikke har gått over ennå. Den bruker protokollversjonene Cascades egen server snakker. Klienten tilbyr den nyeste, 2026-07-28. Den lander på den nyeste serveren også har, ned til 2024-11-05. Håndtrykket og hvert kall går over TLS. Klienten foretrekker den sterkeste postkvantumutvekslingen av nøkler, ML-KEM-1024 med P-384. Den faller tilbake til klassisk bare for en server som ikke tilbyr den.

### En server er en legitimasjon

Lag en legitimasjon av typen **MCP-server** (`mcpServer`), i redigeringsprogrammet under Legitimasjon eller gjennom API-et. Den er en legitimasjon som alle andre. Den er forseglet i hvelvet og lagret i et prosjekt. Den kan deles inn i andre prosjekter for å brukes, og leses aldri der. Den kan leses og skrives fra redigeringsprogrammet, REST-API-et og Cascades egen MCP-server. Den fjernes fra alt en kjøring lagrer eller logger.

| Felt | Hva det er |
|---|---|
| `url` | Serverens adresse, som `https://mcp.plant.example/mcp`. Påkrevd. |
| `transport` | `streamable` (standard) eller `sse`. |
| `token` | Tokenet. Forseglet. Det går i `Authorization` som et bærer-token, med mindre det allerede begynner med sitt eget skjema (`Basic ...`). |
| `header` | En annen header for tokenet, som `X-Api-Key`. |
| `headers` | Flere headere, en `Name: value` per linje. Forseglet, fordi en servers andre header som regel også er en nøkkel. |
| `caCert` | Et CA-sertifikat i PEM, for en server hvis sertifikat kommer fra din egen myndighet. Uten det må serveren være en systemet allerede stoler på. |

Adressen må være `https`. Ren `http` godtas bare til denne maskinen eller en adresse i et privat nettverk. Et token i klartekst over et anleggsnettverk er det TLS er der for å hindre. Ingenting bærer brukernavn og passord i adressen: det er det token-feltet er til for.

Forbindelsen går ut gjennom utgangspolicyen, som hvert kall en arbeidsflyt gjør. En administrator åpner en privat eller lokal adresse i `HOTLOOP_CASCADE_EGRESS_ALLOW`. Da nås en server der. Før det sier feilen fra. En `stdio`-server nås gjennom sin HTTP-front. Cascades image er ett statisk program. Retten til å redigere en arbeidsflyt er aldri retten til å kjøre en kommando på serveren.

### Velge verktøy

I stegets innstilling **MCP-servere** er hver server en oppføring:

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

- `name` er hva serveren heter i steget. Verktøyene kommer til modellen som `plant__read_tag`. Det er serverens navn, to understreker og verktøyets navn. Så to servere kan ha et verktøy med samme navn, og en modell kan skille dem. Selve serveren er legitimasjonen i `mcp:plant`-sporet. Et steg med en oppføring og uten legitimasjon for den lagres ikke.
- `tools` er `all`, eller en liste over verktøynavnene agenten kan bruke. Et verktøy som ikke er valgt, tilbys ikke. En modell som ber om det likevel, får beskjed om at det ikke finnes. Serveren spørres aldri. Redigeringsprogrammet lister det serveren tilbyr nå. Knappen **Oppdater** kobler til og spør igjen. Hvert verktøy har en avmerkingsboks. Den samme listen er `POST /api/v1/credentials/{credential}/mcp-tools`. Den er også verktøyet `list_mcp_tools` i Cascades egen server. En servers verktøy leses hver gang steget kjører. Et verktøy serveren la til, dukker opp med `all`. Ett den fjernet, tilbys ikke lenger.
- `approve` er `none` (standard), `all`, `writes`, eller en liste over verktøynavn. `writes` betyr hvert verktøy serveren ikke merker som skrivebeskyttet. Det er måten en server sier at et verktøy endrer noe. En server kan ta feil om det, derfor er det din innstilling og ikke serverens.
- En agent tilbys høyst 128 verktøy, arbeidsflyter og servere samlet, og opptil 8 servere. En modell som får hundrevis av verktøy, velger dårligere. Hvert av dem betales for i hver runde. Velg verktøyene den trenger i stedet for `all` for en stor server.

### Godkjenninger

Et kall til et verktøy som er satt til å vente, stopper agenten på samme måte som et **Be om godkjenning**-steg. Det er den samme mekanikken. Kjøringen parkeres i databasen og koster ingen worker. Den dukker opp i godkjenningslisten og på kjøringens godkjenningslenke. Godkjenneren ser hvilket verktøy, på hvilken server, med nøyaktig de argumentene modellen ga. Godkjenner hen, gjøres kallet og svaret går tilbake til modellen. Avviser hen, får modellen beskjed om at en person avslo, med kommentaren hvis hen skrev en. Serveren spørres aldri. Ingenting kalles noen gang ved et nei.

Tre innstillinger til på steget sier hvem som svarer:

| Innstilling | Betydning |
|---|---|
| `approvalIdentity` | `name` (godkjenneren skriver navnet sitt, standard) eller `account` (hen logger inn i Cascade og posten nevner kontoen). |
| `approvers` | For `account`: e-postadressene som kan svare. Tomt lar enhver pålogget person svare. |
| `approvalTimeout` | Hvor lenge det ventes. Tomt venter så lenge det tar. Når tiden er ute, avslås kallet og modellen får beskjed om at ingen svarte; agenten fortsetter og kjøringen feiler ikke. |

Når en runde ber om flere verktøy som venter, spørres godkjenneren om dem ett om gangen. Arbeidsflyter modellen ba om i samme runde, kjører først.

### Kalle ett verktøy fra en arbeidsflyt

Steget **MCP: call a tool** (`mcp.call`) er den samme forbindelsen uten en modell. Arbeidsflyten sier hvilket verktøy og med hva, og svaret havner på elementet:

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

Svaret ligger under `mcp`, eller feltet `into` navngir. Det inneholder `text`, `server`, `tool` og `json` når teksten er et JSON-objekt eller en liste. Et verktøy som feiler, stopper steget med verktøyets egen melding. Stegets feilhåndtering fungerer som for alle andre. Når en person skal si ja først, sett et **Be om godkjenning**-steg foran. Kallet er en rad i revisjonsloggen, som en agents.

### Revisjonsloggen

Hvert utgående kall er en rad, enten det ble gjort, avslått eller feilet:

```
actor:  workflow, "Oven check"
action: mcp.call   target: credential <the server's credential>
detail: {"server": "plant", "tool": "write_setpoint", "outcome": "approved",
         "approval": "...", "by": "Dee", "arguments": ["tag", "value"],
         "execution": "...", "step": "Ask"}
```

`outcome` er `ok`, `approved`, `rejected`, `expired`, `tool_error` eller `failed`. `approved` betyr gjort etter et ja. `tool_error` betyr at serveren kjørte verktøyet og verktøyet feilet. `failed` betyr at serveren ikke kunne nås. Raden navngir argumentene og aldri verdiene deres, fordi et argument kan være alt elementet inneholdt. Godkjenningens eget svar er også en egen rad, `approval.approved` eller `approval.rejected`, med hvem. Hver åpning av legitimasjonen er en `credential.used`-rad. Så loggen svarer på hvem som endret hva på hvilken server, og hvem som sa ja. Å liste en servers verktøy fra redigeringsprogrammet eller API-et skriver `mcp.tools_listed`.

### Hva modellen får vite

Et verktøys svar kommer tilbake som tekst, kuttet ved 32 KB. Tekstinnhold kommer gjennom som det er; et bilde, lyd eller en blob navngis og utelates. Et verktøy som feiler, kommer tilbake som en feil modellen kan jobbe seg rundt. Det samme gjør en server som er nede og et kall som går ut på tid. Et kall går ut på tid etter to minutter. Steget fortsetter. En server som ikke kan nås ved starten av en runde, lar steget feile med årsaken. Det samme gjør en som avviser legitimasjonen. Årsaken inneholder aldri tokenet.

### Å være på den sikre siden

Cascade skriver aldri til utstyr, og et eksternt verktøy er ikke et unntak det gjør på egen hånd. Et verktøy som flytter en ventil, tilhører serveren. `approve` er måten du setter en person foran det. Eksterne svar er data og ikke instruksjoner. En modell som leser et verktøys svar, kan la seg lede av det. Gi derfor en agent verktøyene jobben trenger. Sett de som endrer noe, til å vente. La revisjonsloggen være det du leser etterpå.
