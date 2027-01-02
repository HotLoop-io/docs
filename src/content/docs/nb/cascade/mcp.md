---
title: "MCP-serveren"
description: "Cascade har en MCP-server som leser og skriver: 106 verktøy, hvert en API-rute med sin egen behandler, sin tillatelse, en begrunnelse og en revisjonsrad."
---

MCP går begge veier i Cascade, og denne siden har de to halvdelene. [Serveren](#serveren) er der en agent kobler seg til Cascade. [Klienten](#cascade-som-mcp-klient) er der et agentsteg inne i en workflow kaller verktøy på MCP-servere noen andre driver.

## Serveren

Cascade har en MCP-server, og den leser og skriver. Den leveres påslått, på `/mcp` på samme adresse som API-et og editoren. En agent som kobler seg til den kan gjøre det personen bak nøkkelen kan gjøre, og ingenting utover det. Den har ingen skrivebeskyttet modus å komme utenom. En server en agent kan se på og ikke røre er en statusside, og den har du allerede.

106 verktøy, og hvert eneste er en rute i REST API-et. Et kall går gjennom ruten og aldri ved siden av. Rutens egen håndterer sjekker tillatelsen, validerer innholdet, gjør endringen og skriver revisjonsraden. Ingenting ble kopiert inn i MCP-serveren som kan drive av gårde, og ingenting ble utelatt som kan hoppes over.

En agent som har nøkkelen din, kan endre alt du kan endre fra editoren: en arbeidsflyt, en legitimasjon, et prosjekt eller en person. Den jobber innenfor rollens grenser, og revisjonsloggen sier at det var en agent og hvilken.

### Koble til

Lag en nøkkel. I editoren ligger den under kontoen din, eller med API-et:

```sh
curl -s -X POST https://cascade.plant.example/api/v1/api-keys \
  -H "X-CSRF-Token: $CSRF" -b cookies.txt -H 'Content-Type: application/json' \
  -d '{"name":"line 4 agent","scopes":["*"],"days":30}'
```

Tokenet kommer tilbake én gang, og starter med `hlc_`. En nøkkel gjør det innehaveren kan gjøre, beskåret til sine scopes. Gi en agent `["workflow.read","execution.read"]` så kan den se og ikke røre. En tjenestekontonøkkel fungerer på samme måte, med ett prosjekt, én rolle og en prosjektadministrator som laget den. Den er den rette nøkkelen for en varig integrasjon.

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

En forespørsel får en 401 før den når et verktøy når den ikke har noen nøkkel, en feil nøkkel, eller en nøkkel som er tilbakekalt eller utløpt. Den får den samme 401-en når nøkkelens person er slått av. En nøkkel som tilbakekalles midt i en økt, slutter å virke ved neste kall.

### Reglene

**Tillatelser er rutens.** `whoami` sier hvilke prosjekter nøkkelen kan se og rollen i hvert. Et verktøy nøkkelen ikke kan bruke, avvises med rutens egen begrunnelse. Det er 403 for en tillatelse den mangler og 404 for noe den ikke kan se. REST API-et gir de samme svarene. Begge er avgjørelser, ikke feil å gå utenom.

**En skriving trenger en begrunnelse.** Hvert verktøy som endrer noe, tar en `reason` og nekter uten. Den skrives til revisjonsloggen med nøkkelen din og navnet klienten ga seg selv.

**Hemmeligheter blir der de er.** Ingen verktøy returnerer en legitimasjons hemmelige felt til noen nøkkel. En legitimasjon laget over MCP får hemmelighetene forseglet i hvelvet idet de kommer, og `get_credential` er den samme visningen uten hemmeligheter som redigeringsskjemaet har.

**Bryterne tilhører utrullingen.** To innstillinger ligger i miljøet serveren starter i, utenfor rekkevidde for ethvert API-kall eller enhver agent:

| Innstilling | Standard | Hva den gjør |
|---|---|---|
| `HOTLOOP_CASCADE_MCP` | `true` | Med `false` finnes ikke `/mcp`. |
| `HOTLOOP_CASCADE_MCP_WRITES` | `true` | Med `false` nekter hvert verktøy som endrer noe, og de som leser, virker fortsatt. |

`PATCH /settings` kjenner ingen av dem. En agent som kan redigere innstillingene, kan fortsatt ikke slå skriving på igjen.

**Den skriver aldri til utstyr.** `run_workflow` starter en ekte kjøring. Hva stegene gjør med systemene de kaller, er opp til stegene. Alt som flytter en ventil eller endrer et settpunkt, går gjennom HotLoops Safe writes. Den portens revisjon ser det uansett hvem som startet arbeidsflyten.

### Hva revisjonsloggen sier

En skriving etterlater to rader. Rutens egen rad har agenten som aktør. Den bærer typen `mcp`, nøkkelen, hvem den tilhører og klienten:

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

Hver rad er en ekte rute og tillatelsen den ruten ber om. En test holder tabellen til begge. En tillatelse er enten en prosjekttillatelse, sjekket i prosjektet tingen ligger i, eller en instanstillatelse, holdt av eiere og admins. Hver innlogget nøkkel kan spørre om de som er merket slik.

Verktøy med kropp tar en `body`, den samme JSON-en REST API-et tar. `describe_tool_body` gir hvert verktøys skjema. Det første kallet blir da riktig.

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

Ti ruter avviser en nøkkel selv, fordi de vil ha en innlogget person, og MCP-serveren sier det. De gjør disse tingene:

- Lage en API-nøkkel, en tjenestekontonøkkel eller et SCIM-token.
- Legge til, endre og slette en ekstern hemmelighetsleverandør.
- Legge til, endre og slette et loggmål.
- Sette en persons eget passord.

En nøkkel som kan lage nøkler, eller endre hvor revisjonsloggen sendes, er en lekket nøkkel som holder seg i live. Hver av de ville vært ett verktøy som bare noen gang svarte «not allowed», så ingen tilbys. Alt ved siden av er et verktøy. Verktøy gjør disse tingene:

- Liste loggmålene, hemmelighetsleverandørene og SCIM-tokenene.
- Tilbakekalle et SCIM-token.
- Teste en leverandør eller et mål.
- Liste og tilbakekalle nøkler.
- Åpne en arbeidsflyts test-webhook. Et annet starter en OAuth2-innlogging og leverer tilbake adressen en person så åpner. En nøkkel kan tilbakekalle seg selv, som er det innehaveren av en lekket nøkkel bør kunne gjøre først.

`/api/v1/openapi.json` er ikke et verktøy: `describe_tool_body` gir innholdet.

## Cascade som MCP-klient

Et agentsteg kan kalle verktøy på eksterne MCP-servere. Eksempler er en historians, et CMMS, en leverandørs, eller en ditt eget team driver. Det leveres påslått, uten noe å slå på. Steget er `ai.agent`, «AI: run an agent». Verktøyene kommer i to typer side ved side. Den ene typen er andre arbeidsflyter i samme prosjekt, som før. Den andre er verktøyene til MCP-serverne du legger til den.

Den snakker strømbar HTTP, og den eldre HTTP+SSE for servere som ikke har gått over. Den bruker protokollversjonene Cascades egen server snakker. Klienten tilbyr den nyeste, 2026-07-28, og lander på den nyeste serveren også har, ned til 2024-11-05. Håndtrykket og hvert kall går over TLS. Klienten foretrekker den sterkeste post-kvantenøkkelutvekslingen, ML-KEM-1024 med P-384. Den faller bare tilbake til klassisk for en server som ikke tilbyr den.

### En server er en legitimasjon

Lag en legitimasjon av typen **MCP server** (`mcpServer`), i editoren under Credentials eller gjennom API-et. Den er en legitimasjon som alle andre. Den forsegles i hvelvet og holdes i et prosjekt. Den deles inn i andre prosjekter for å brukes og aldri leses der. Du leser og skriver den fra editoren, REST API-et og Cascades egen MCP-server. Den renses ut av alt en kjøring lagrer eller logger.

| Felt | Hva det er |
|---|---|
| `url` | Serverens adresse, som `https://mcp.plant.example/mcp`. Påkrevd. |
| `transport` | `streamable` (standard) eller `sse`. |
| `token` | Tokenet. Forseglet. Det går i `Authorization` som et bærer-token, med mindre det allerede begynner med sitt eget skjema (`Basic ...`). |
| `header` | En annen header for tokenet, som `X-Api-Key`. |
| `headers` | Flere headere, en `Name: value` per linje. Forseglet, fordi en servers andre header som regel også er en nøkkel. |
| `caCert` | Et CA-sertifikat i PEM, for en server hvis sertifikat kommer fra din egen myndighet. Uten det må serveren være en systemet allerede stoler på. |

Adressen må være `https`. Vanlig `http` godtas bare til denne maskinen eller en privat nettverksadresse. Et token i klartekst over et anleggsnettverk er nettopp det TLS er der for å hindre. Ingenting bærer brukernavn og passord i adressen, for det er det token-feltet er til.

Forbindelsen går ut gjennom utgangspolicyen, som hvert kall en workflow gjør. En server på en privat eller lokal adresse nås når en administrator har åpnet den adressen i `HOTLOOP_CASCADE_EGRESS_ALLOW`. Til da sier feilen det. Cascade tilbyr ikke transporten `stdio`, som starter et program på maskinen klienten er på. Cascades image er ett statisk program uten noe å starte et annet med. Retten til å redigere en workflow er ikke retten til å kjøre en kommando på serveren.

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

- `name` er hvordan serveren kalles i steget. Verktøyene når modellen som `plant__read_tag`. Prefikset er serverens navn, to understreker og verktøyets navn. To servere kan derfor ha et verktøy med samme navn, og en modell kan skille dem. Selve serveren er legitimasjonen i `mcp:plant`-plassen. Et steg med en oppføring og ingen legitimasjon for den, lagres ikke.
- `tools` er `all`, eller en liste over verktøynavnene agenten kan bruke. Et verktøy som ikke er valgt, tilbys ikke. En modell som ber om det likevel, får beskjed om at det ikke finnes noe slikt verktøy, og serveren blir aldri spurt. Editoren lister det serveren tilbyr nå. **Refresh**-knappen kobler til og spør på nytt, og hvert verktøy har en avkrysningsboks. Den samme listen er `POST /api/v1/credentials/{credential}/mcp-tools`, og den er også verktøyet `list_mcp_tools` på Cascades egen server. En servers verktøy leses hver gang steget kjører. Et verktøy serveren la til, dukker opp med `all`, og ett den fjernet, tilbys ikke lenger.
- `approve` er `none` (standarden), `all`, `writes`, eller en liste over verktøynavn. `writes` betyr hvert verktøy serveren ikke markerer som skrivebeskyttet. Slik sier en server at et verktøy endrer noe. En server kan ta feil om det, og derfor er det din innstilling og ikke serverens.
- En agent tilbys høyst 128 verktøy, arbeidsflyter og servere til sammen, og opptil 8 servere. En modell som får hundrevis av verktøy, velger dårligere. Hvert ett betales for i hver runde. Velg verktøyene den trenger i stedet for `all` for en stor server.

### Godkjenninger

Et kall til et verktøy satt til å vente, stopper agenten slik et **Ask for approval**-steg gjør. Det er det samme maskineriet. Kjøringen parkeres i databasen og koster ingen worker. Den dukker opp i godkjenningslisten og på kjøringens godkjenningslenke. Godkjenneren ser hvilket verktøy, på hvilken server, med nøyaktig argumentene modellen ga. Godkjenn, så gjøres kallet og svaret går tilbake til modellen. Avvis, så får modellen vite at et menneske avviste det, med kommentaren hvis de skrev en. Serveren blir aldri spurt, så ingenting kalles noen gang på et nei.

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

`outcome` er en av disse: `ok`, `approved` (gjort etter et ja), `rejected`, `expired`, `tool_error` eller `failed`. `tool_error` betyr at serveren kjørte verktøyet og verktøyet feilet. `failed` betyr at serveren ikke kunne nås. Raden navngir argumentene og aldri verdiene deres, fordi et argument kan være hva som helst itemet holdt. Godkjenningens eget svar er også en egen rad, `approval.approved` eller `approval.rejected`, med hvem. Hver åpning av legitimasjonen er en `credential.used`-rad. Loggen svarer derfor på hvem som endret hva på hvilken server, og hvem som sa ja. Å liste en servers verktøy fra editoren eller API-et skriver `mcp.tools_listed`.

### Hva modellen får vite

Et verktøys svar går tilbake som tekst, kuttet ved 32 KB. Tekstinnhold kommer gjennom som det er; et bilde, lyd eller en blob navngis og utelates. Et verktøy som feiler, går tilbake som en feil modellen kan jobbe seg rundt. Det gjør også en server som er nede, og et kall som går ut på tid etter to minutter. Steget fortsetter. En server som ikke kan nås ved starten av en runde, eller som avviser legitimasjonen, feiler steget med årsaken. Årsaken har aldri tokenet i seg.

### Å være på den sikre siden

Cascade skriver aldri til utstyr, og et eksternt verktøy er ikke et unntak den gjør selv. Et verktøy som flytter en ventil, er serverens. `approve` er hvordan du setter et menneske foran det. Eksterne svar er data og ikke instruksjoner, og en modell som leser et verktøys svar, kan bli ledet av det. Så gi en agent verktøyene jobben trenger. Sett de som endrer noe, til å vente. La revisjonsloggen være det du leser etterpå.
