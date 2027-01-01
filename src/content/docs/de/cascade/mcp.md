---
title: "Der MCP-Server"
description: "Cascade hat einen MCP-Server, der liest und schreibt: 106 Werkzeuge, jedes eine API-Route mit Handler, Berechtigung, Begründung und Audit-Zeile."
---

MCP läuft in Cascade in beide Richtungen, und diese Seite hat die beiden Hälften. Der [Server](#der-server) ist der Ort, an dem sich ein Agent mit Cascade verbindet. Der [Client](#cascade-als-mcp-client) ist der Ort, an dem ein Agentenschritt in einem Workflow Werkzeuge von MCP-Servern aufruft, die jemand anderes betreibt.

## Der Server

Cascade hat einen MCP-Server, und er liest und schreibt. Er ist eingeschaltet, unter `/mcp` auf derselben Adresse wie die API und der Editor. Ein Agent, der sich mit ihm verbindet, kann tun, was die Person hinter seinem Schlüssel tun kann, und nichts darüber hinaus. Einen Nur-Lese-Modus, den man umgehen müsste, gibt es nicht. Ein Server, den ein Agent ansehen und nicht anfassen kann, ist eine Statusseite, und die haben Sie schon.

106 Werkzeuge, und jedes davon ist eine Route der REST-API. Ein Aufruf geht durch die Route und nie daran vorbei. Der eigene Handler der Route prüft die Berechtigung, validiert den Body, führt die Änderung aus und schreibt die Audit-Zeile. Nichts wurde in den MCP-Server kopiert, das auseinanderdriften könnte, und nichts ausgelassen, das sich überspringen ließe.

Für Sie heißt das: Ein Agent mit Ihrem Schlüssel kann alles ändern, was Sie im Editor ändern können, sei es ein Workflow, eine Zugangsdaten, ein Projekt oder eine Person. Er arbeitet innerhalb der Grenzen Ihrer Rolle, und das Audit-Log sagt, dass es ein Agent war und welcher.

### Verbinden

Erstellen Sie einen Schlüssel. Im Editor finden Sie ihn unter Ihrem Konto, oder mit der API:

```sh
curl -s -X POST https://cascade.plant.example/api/v1/api-keys \
  -H "X-CSRF-Token: $CSRF" -b cookies.txt -H 'Content-Type: application/json' \
  -d '{"name":"line 4 agent","scopes":["*"],"days":30}'
```

Das Token kommt einmal zurück und beginnt mit `hlc_`. Ein Schlüssel tut, was sein Inhaber tun kann, beschnitten auf seine Scopes. Geben Sie einem Agenten `["workflow.read","execution.read"]`, und er kann ansehen und nichts anfassen. Ein Dienstkontoschlüssel funktioniert genauso, mit einem Projekt, einer Rolle und einem Projektadministrator, der ihn erstellt hat. Er ist der richtige Schlüssel für eine dauerhafte Integration.

Richten Sie dann den Client auf `/mcp` und senden Sie den Schlüssel als Bearer-Token. Gesprochen wird der Streamable-HTTP-Transport:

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

Eine Anfrage ohne Schlüssel, mit einem falschen, einem widerrufenen oder abgelaufenen oder einem, dessen Person abgeschaltet wurde, bekommt ein 401, bevor sie ein Werkzeug erreicht. Ein Schlüssel, der mitten in einer Sitzung widerrufen wird, funktioniert beim nächsten Aufruf nicht mehr.

### Die Regeln

**Berechtigungen sind die der Route.** `whoami` sagt, welche Projekte der Schlüssel sehen kann und welche Rolle er in jedem hat. Ein Werkzeug, das der Schlüssel nicht nutzen kann, wird mit der eigenen Begründung der Route abgelehnt. Das ist 403 für eine fehlende Berechtigung und 404 für etwas, das er nicht sehen kann, dieselben Antworten, die die REST-API gibt. Das ist eine Entscheidung, kein Fehler, den man umgehen müsste.

**Ein Schreibvorgang braucht eine Begründung.** Jedes Werkzeug, das etwas ändert, nimmt einen `reason` und lehnt ohne ihn ab. Er wird mit Ihrem Schlüssel und dem Namen, den Ihr Client sich gegeben hat, ins Audit-Log geschrieben.

**Secrets bleiben, wo sie sind.** Kein Werkzeug gibt das geheime Feld einer Zugangsdaten an irgendeinen Schlüssel zurück. Eine über MCP angelegte Zugangsdaten hat ihre Secrets beim Eintreffen im Tresor versiegelt. `get_credential` ist dieselbe Ansicht ohne Secrets, die auch das Bearbeitungsformular hat.

**Die Schalter gehören dem Deployment.** Zwei Einstellungen sitzen in der Umgebung, in der der Server startet, außerhalb der Reichweite jedes API-Aufrufs oder Agenten:

| Einstellung | Standard | Was sie bewirkt |
|---|---|---|
| `HOTLOOP_CASCADE_MCP` | `true` | Bei `false` gibt es `/mcp` nicht. |
| `HOTLOOP_CASCADE_MCP_WRITES` | `true` | Bei `false` lehnt jedes Werkzeug ab, das etwas ändert, und die lesenden funktionieren weiter. |

`PATCH /settings` kennt keine von beiden, sodass ein Agent, der die Einstellungen bearbeiten kann, Schreibvorgänge trotzdem nicht wieder einschalten kann.

**Er schreibt nie auf Anlagen.** `run_workflow` startet einen echten Lauf, und was seine Schritte mit den Systemen tun, die sie aufrufen, liegt an den Schritten. Alles, was ein Ventil bewegt oder einen Sollwert ändert, geht durch HotLoops Safe writes. Das Audit dieser Schranke sieht es, wer auch immer den Workflow gestartet hat.

### Was das Audit-Protokoll sagt

Zwei Zeilen für einen Schreibvorgang. Die eigene Zeile der Route hat den Agenten als Akteur, mit dem Typ `mcp`, dem Schlüssel, wem er gehört, und dem Client:

```
actor:  mcp, "line 4 agent (service@plant.example) via claude-desktop"
action: workflow.created
```

Und eine Zeile des Werkzeugs, mit der Begründung, geschrieben, egal ob die Route zugestimmt oder abgelehnt hat:

```
action: mcp.write   target: create_workflow
detail: {"reason": "the line 4 oven needs a setpoint workflow", "method": "POST", "path": "/api/v1/workflows", "status": 201}
```

`list_audit` mit `action=mcp.write` zeigt jede Änderung, die ein Agent gemacht hat, und warum.

### Die Werkzeuge

Jede Zeile ist eine echte Route und die Berechtigung, die diese Route verlangt. Ein Test hält die Tabelle an beides. Eine Berechtigung ist eine Projektberechtigung, geprüft in dem Projekt, in dem das Objekt liegt, oder eine Instanzberechtigung, die Eigentümer und Administratoren halten. Jeder angemeldete Schlüssel kann die so markierten abfragen.

Werkzeuge mit Body nehmen einen `body`, dasselbe JSON, das die REST-API nimmt. `describe_tool_body` liefert das Schema jedes Werkzeugs, damit schon der erste Aufruf stimmt.

| Werkzeug | Route | Berechtigung | Art |
|---|---|---|---|
| `get_version` | `GET /api/v1/version` | jeder angemeldete Schlüssel | lesen |
| `whoami` | `GET /api/v1/me` | jeder angemeldete Schlüssel | lesen |
| `list_permissions` | `GET /api/v1/permissions` | jeder angemeldete Schlüssel | lesen |
| `list_roles` | `GET /api/v1/roles` | jeder angemeldete Schlüssel | lesen |
| `get_role` | `GET /api/v1/roles/{role}` | jeder angemeldete Schlüssel | lesen |
| `list_projects` | `GET /api/v1/projects` | `project.read` | lesen |
| `get_project` | `GET /api/v1/projects/{project}` | `project.read` | lesen |
| `create_project` | `POST /api/v1/projects` | `project.create` | schreiben |
| `rename_project` | `PATCH /api/v1/projects/{project}` | `project.update` | schreiben |
| `delete_project` | `DELETE /api/v1/projects/{project}` | `project.delete` | schreiben |
| `list_members` | `GET /api/v1/projects/{project}/members` | `project.read` | lesen |
| `set_member` | `PUT /api/v1/projects/{project}/members/{user}` | `project.members` | schreiben |
| `remove_member` | `DELETE /api/v1/projects/{project}/members/{user}` | `project.members` | schreiben |
| `list_service_accounts` | `GET /api/v1/projects/{project}/service-accounts` | `project.members` | lesen |
| `list_workflows` | `GET /api/v1/workflows` | `workflow.read` | lesen |
| `get_workflow` | `GET /api/v1/workflows/{workflow}` | `workflow.read` | lesen |
| `create_workflow` | `POST /api/v1/workflows` | `workflow.create` | schreiben |
| `save_workflow` | `PUT /api/v1/workflows/{workflow}` | `workflow.update` | schreiben |
| `delete_workflow` | `DELETE /api/v1/workflows/{workflow}` | `workflow.delete` | schreiben |
| `listen_workflow` | `POST /api/v1/workflows/{workflow}/listen` | `workflow.execute` | schreiben |
| `activate_workflow` | `POST /api/v1/workflows/{workflow}/activate` | `workflow.activate` | schreiben |
| `deactivate_workflow` | `POST /api/v1/workflows/{workflow}/deactivate` | `workflow.activate` | schreiben |
| `run_workflow` | `POST /api/v1/workflows/{workflow}/run` | `workflow.execute` | schreiben |
| `move_workflow` | `PUT /api/v1/workflows/{workflow}/folder` | `workflow.update` | schreiben |
| `list_workflow_versions` | `GET /api/v1/workflows/{workflow}/versions` | `workflow.read` | lesen |
| `get_workflow_version` | `GET /api/v1/workflows/{workflow}/versions/{version}` | `workflow.read` | lesen |
| `diff_workflow_versions` | `GET /api/v1/workflows/{workflow}/diff` | `workflow.read` | lesen |
| `restore_workflow_version` | `POST /api/v1/workflows/{workflow}/versions/{version}/restore` | `workflow.update` | schreiben |
| `label_workflow_version` | `PUT /api/v1/workflows/{workflow}/versions/{version}/label` | `workflow.update` | schreiben |
| `preview_expression` | `POST /api/v1/workflows/{workflow}/preview` | `workflow.read` | lesen |
| `list_expression_functions` | `GET /api/v1/expression/functions` | jeder angemeldete Schlüssel | lesen |
| `list_step_types` | `GET /api/v1/step-types` | jeder angemeldete Schlüssel | lesen |
| `shape_step` | `POST /api/v1/step-types/{type}/{version}/shape` | jeder angemeldete Schlüssel | lesen |
| `list_folders` | `GET /api/v1/folders` | `folder.read` | lesen |
| `create_folder` | `POST /api/v1/folders` | `folder.create` | schreiben |
| `update_folder` | `PATCH /api/v1/folders/{folder}` | `folder.update` | schreiben |
| `delete_folder` | `DELETE /api/v1/folders/{folder}` | `folder.delete` | schreiben |
| `list_variables` | `GET /api/v1/variables` | `variable.read` | lesen |
| `create_variable` | `POST /api/v1/variables` | `variable.create` | schreiben |
| `update_variable` | `PUT /api/v1/variables/{variable}` | `variable.update` | schreiben |
| `delete_variable` | `DELETE /api/v1/variables/{variable}` | `variable.delete` | schreiben |
| `list_executions` | `GET /api/v1/executions` | `execution.read` | lesen |
| `get_execution` | `GET /api/v1/executions/{execution}` | `execution.read` | lesen |
| `get_step_output` | `GET /api/v1/executions/{execution}/steps/{step}/output` | `execution.read` | lesen |
| `get_insights` | `GET /api/v1/insights` | `execution.read` | lesen |
| `list_approvals` | `GET /api/v1/approvals` | `execution.read` | read |
| `get_ai_usage` | `GET /api/v1/ai-usage` | `execution.read` | lesen |
| `list_ai_budgets` | `GET /api/v1/projects/{project}/ai-budgets` | `execution.read` | lesen |
| `set_ai_budgets` | `PUT /api/v1/projects/{project}/ai-budgets` | `project.update` | schreiben |
| `list_conversations` | `GET /api/v1/projects/{project}/conversations` | `execution.read` | lesen |
| `delete_conversation` | `DELETE /api/v1/projects/{project}/conversations` | `execution.delete` | schreiben |
| `get_eval_dataset` | `GET /api/v1/workflows/{workflow}/eval-dataset` | `workflow.read` | lesen |
| `set_eval_dataset` | `PUT /api/v1/workflows/{workflow}/eval-dataset` | `workflow.update` | schreiben |
| `delete_eval_dataset` | `DELETE /api/v1/workflows/{workflow}/eval-dataset` | `workflow.update` | schreiben |
| `list_eval_runs` | `GET /api/v1/workflows/{workflow}/evals` | `workflow.read` | lesen |
| `run_eval` | `POST /api/v1/workflows/{workflow}/evals` | `workflow.execute` | schreiben |
| `get_eval_run` | `GET /api/v1/evals/{run}` | `workflow.read` | lesen |
| `get_eval_gate` | `GET /api/v1/projects/{project}/eval-gate` | `project.read` | lesen |
| `set_eval_gate` | `PUT /api/v1/projects/{project}/eval-gate` | `project.update` | schreiben |
| `delete_eval_gate` | `DELETE /api/v1/projects/{project}/eval-gate` | `project.update` | schreiben |
| `get_git` | `GET /api/v1/projects/{project}/git` | `workflow.read` | read |
| `connect_git` | `PUT /api/v1/projects/{project}/git` | `project.update` | write |
| `disconnect_git` | `DELETE /api/v1/projects/{project}/git` | `project.update` | write |
| `git_status` | `GET /api/v1/projects/{project}/git/status` | `workflow.read` | read |
| `git_push` | `POST /api/v1/projects/{project}/git/push` | `workflow.update` | write |
| `git_pull` | `POST /api/v1/projects/{project}/git/pull` | `workflow.create` | write |
| `stop_execution` | `POST /api/v1/executions/{execution}/stop` | `execution.stop` | schreiben |
| `retry_execution` | `POST /api/v1/executions/{execution}/retry` | `execution.retry` | schreiben |
| `replay_execution` | `POST /api/v1/executions/{execution}/replay` | `execution.retry` | schreiben |
| `delete_execution` | `DELETE /api/v1/executions/{execution}` | `execution.delete` | schreiben |
| `annotate_execution` | `PUT /api/v1/executions/{execution}/annotation` | `execution.annotate` | schreiben |
| `clear_annotation` | `DELETE /api/v1/executions/{execution}/annotation` | `execution.annotate` | schreiben |
| `list_credential_types` | `GET /api/v1/credential-types` | jeder angemeldete Schlüssel | lesen |
| `list_credentials` | `GET /api/v1/credentials` | `credential.list` | lesen |
| `get_credential` | `GET /api/v1/credentials/{credential}` | `credential.read` | lesen |
| `start_oauth` | `POST /api/v1/credentials/{credential}/oauth/start` | `credential.update` | schreiben |
| `list_mcp_tools` | `POST /api/v1/credentials/{credential}/mcp-tools` | `credential.use` | schreiben |
| `create_credential` | `POST /api/v1/credentials` | `credential.create` | schreiben |
| `update_credential` | `PATCH /api/v1/credentials/{credential}` | `credential.update` | schreiben |
| `delete_credential` | `DELETE /api/v1/credentials/{credential}` | `credential.delete` | schreiben |
| `share_credential` | `PUT /api/v1/credentials/{credential}/shares/{project}` | `credential.share` | schreiben |
| `unshare_credential` | `DELETE /api/v1/credentials/{credential}/shares/{project}` | `credential.share` | schreiben |
| `create_role` | `POST /api/v1/roles` | `role.manage` | schreiben |
| `update_role` | `PUT /api/v1/roles/{role}` | `role.manage` | schreiben |
| `delete_role` | `DELETE /api/v1/roles/{role}` | `role.manage` | schreiben |
| `list_redaction_policies` | `GET /api/v1/redaction-policies` | jeder angemeldete Schlüssel | lesen |
| `create_redaction_policy` | `POST /api/v1/redaction-policies` | `redaction.manage` | schreiben |
| `update_redaction_policy` | `PUT /api/v1/redaction-policies/{policy}` | `redaction.manage` | schreiben |
| `delete_redaction_policy` | `DELETE /api/v1/redaction-policies/{policy}` | `redaction.manage` | schreiben |
| `list_secret_providers` | `GET /api/v1/secret-providers` | jeder angemeldete Schlüssel | lesen |
| `test_secret_provider` | `POST /api/v1/secret-providers/{provider}/test` | `secrets.manage` | schreiben |
| `list_log_destinations` | `GET /api/v1/log-destinations` | `logstream.manage` | lesen |
| `test_log_destination` | `POST /api/v1/log-destinations/{destination}/test` | `logstream.manage` | schreiben |
| `list_keys` | `GET /api/v1/api-keys` | jeder angemeldete Schlüssel | lesen |
| `revoke_key` | `DELETE /api/v1/api-keys/{key}` | jeder angemeldete Schlüssel | schreiben |
| `list_scim_tokens` | `GET /api/v1/scim-tokens` | `scim.manage` | lesen |
| `revoke_scim_token` | `DELETE /api/v1/scim-tokens/{token}` | `scim.manage` | schreiben |
| `list_users` | `GET /api/v1/users` | `user.manage` | lesen |
| `create_user` | `POST /api/v1/users` | `user.manage` | schreiben |
| `change_user` | `PATCH /api/v1/users/{user}` | `user.manage` | schreiben |
| `delete_user` | `DELETE /api/v1/users/{user}` | `user.manage` | Schreiben, nur Eigentümer |
| `list_audit` | `GET /api/v1/audit` | `audit.read` | lesen |
| `verify_audit` | `GET /api/v1/audit/verify` | `audit.read` | lesen |
| `get_settings` | `GET /api/v1/settings` | `instance.settings` | lesen |
| `change_settings` | `PATCH /api/v1/settings` | `instance.settings` | schreiben |
| `describe_tool_body` | keine Route: das JSON-Schema, das der Body eines Werkzeugs erwartet | jeder angemeldete Schlüssel | lesen |

### Routen, die eine angemeldete Person brauchen

Zehn Routen weisen einen Schlüssel selbst ab, weil sie eine angemeldete Person wollen, und der MCP-Server sagt das. Sie erstellen einen API-Schlüssel, erstellen einen Dienstkontoschlüssel, erstellen ein SCIM-Token, fügen einen externen Secret-Anbieter hinzu, ändern und löschen ihn, fügen ein Log-Ziel hinzu, ändern und löschen es und setzen das eigene Passwort einer Person. Ein Schlüssel, der Schlüssel prägen oder ändern kann, wohin das Audit-Log geschickt wird, ist ein geleakter Schlüssel, der sich selbst am Leben hält. Jede davon wäre ein Werkzeug, das immer nur »nicht erlaubt« antworten würde, also wird keine angeboten. Alles daneben ist ein Werkzeug. Werkzeuge listen die Log-Ziele, die Secret-Anbieter und die SCIM-Tokens, widerrufen ein SCIM-Token, testen einen Anbieter oder ein Ziel, listen und widerrufen Schlüssel und öffnen den Test-Webhook eines Workflows. Ein weiteres startet eine OAuth2-Anmeldung und gibt die Adresse zurück, die eine Person dann öffnet. Ein Schlüssel kann sich selbst widerrufen, was das Erste sein sollte, das der Inhaber eines geleakten Schlüssels tun kann.

`/api/v1/openapi.json` ist kein Werkzeug: `describe_tool_body` liefert die Bodys.

## Cascade als MCP-Client

Ein Agentenschritt kann Werkzeuge externer MCP-Server aufrufen, etwa von einem Historian, einem CMMS, einem Hersteller oder einem, den Ihr eigenes Team betreibt. Er ist eingeschaltet, ohne etwas umzuschalten. Der Schritt ist `ai.agent`, „AI: run an agent“. Seine Werkzeuge gibt es in zwei Arten nebeneinander: andere Workflows im selben Projekt, wie bisher, und die Werkzeuge der MCP-Server, die Sie ihm hinzufügen.

Er spricht Streamable HTTP und das ältere HTTP+SSE für Server, die noch nicht umgestiegen sind. Er nutzt die Protokollversionen, die Cascades eigener Server spricht, sodass der Client die neueste anbietet, 2026-07-28, und sich auf die neueste einigt, die auch der Server hat, bis hinunter zu 2024-11-05. Der Handshake und jeder Aufruf laufen über TLS. Der Client bevorzugt den stärksten Post-Quanten-Schlüsselaustausch, ML-KEM-1024 mit P-384, und fällt nur bei einem Server, der ihn nicht anbietet, auf klassisch zurück.

### Ein Server ist ein Zugangsdatensatz

Legen Sie Zugangsdaten vom Typ **MCP server** (`mcpServer`) an, im Editor unter Credentials oder über die API. Sie sind Zugangsdaten wie alle anderen. Sie sind im Tresor versiegelt, in einem Projekt abgelegt und werden in andere Projekte geteilt, um dort verwendet und nie gelesen zu werden. Sie sind aus dem Editor, der REST-API und Cascades eigenem MCP-Server les- und schreibbar und werden aus allem getilgt, was ein Lauf speichert oder protokolliert.

| Feld | Was es ist |
|---|---|
| `url` | Die Adresse des Servers, etwa `https://mcp.plant.example/mcp`. Pflicht. |
| `transport` | `streamable` (Standard) oder `sse`. |
| `token` | Das Token. Versiegelt. Es geht als Bearer-Token in `Authorization`, es sei denn, es beginnt schon mit einem eigenen Schema (`Basic ...`). |
| `header` | Ein anderer Header für das Token, etwa `X-Api-Key`. |
| `headers` | Weitere Header, je Zeile ein `Name: value`. Versiegelt, weil der zweite Header eines Servers meist auch ein Schlüssel ist. |
| `caCert` | Ein CA-Zertifikat im PEM-Format, für einen Server, dessen Zertifikat von Ihrer eigenen Zertifizierungsstelle stammt. Ohne es muss der Server einer sein, dem das System schon vertraut. |

Die Adresse muss `https` sein. Klartext-`http` wird nur zu diesem Rechner oder einer privaten Netzwerkadresse akzeptiert. Ein Token im Klartext über ein Werksnetz ist genau das, was TLS verhindern soll. Nichts trägt Benutzername und Passwort in der Adresse, denn dafür ist das Token-Feld da.

Die Verbindung geht durch die Egress-Richtlinie, wie jeder Aufruf eines Workflows. Ein Server auf einer privaten oder lokalen Adresse wird erreicht, sobald ein Administrator diese Adresse in `HOTLOOP_CASCADE_EGRESS_ALLOW` geöffnet hat, und bis dahin sagt der Fehler das. Cascade bietet den Transport `stdio` nicht an, der ein Programm auf dem Rechner startet, auf dem der Client läuft. Cascades Image ist ein einziges statisches Programm ohne etwas, womit sich eines starten ließe, und das Recht, einen Workflow zu bearbeiten, ist nicht das Recht, einen Befehl auf dem Server auszuführen.

### Werkzeuge auswählen

In der Einstellung **MCP-Server** des Schritts ist jeder Server ein Eintrag:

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

- `name` ist, wie der Server im Schritt heißt. Seine Werkzeuge erreichen das Modell als `plant__read_tag`. Das Präfix ist der Name des Servers, zwei Unterstriche und der Name des Werkzeugs, sodass zwei Server ein Werkzeug mit demselben Namen haben können und ein Modell sie unterscheiden kann. Der Server selbst sind die Zugangsdaten im Slot `mcp:plant`, und ein Schritt mit einem Eintrag und ohne Zugangsdaten dafür lässt sich nicht speichern.
- `tools` ist `all` oder eine Liste der Werkzeugnamen, die der Agent nutzen darf. Ein nicht gewähltes Werkzeug wird nicht angeboten, und einem Modell, das es trotzdem verlangt, wird gesagt, dass es kein solches Werkzeug gibt, während der Server nie gefragt wird. Der Editor listet, was der Server jetzt anbietet. Die Schaltfläche **Refresh** verbindet sich und fragt erneut, und jedes Werkzeug hat ein Kontrollkästchen. Dieselbe Liste ist `POST /api/v1/credentials/{credential}/mcp-tools`, und sie ist auch das Werkzeug `list_mcp_tools` von Cascades eigenem Server. Die Werkzeuge eines Servers werden bei jedem Lauf des Schritts gelesen, sodass ein vom Server hinzugefügtes Werkzeug mit `all` auftaucht und ein entferntes nicht mehr angeboten wird.
- `approve` ist `none` (Standard), `all`, `writes` oder eine Liste von Werkzeugnamen. `writes` heißt jedes Werkzeug, das der Server nicht als schreibgeschützt markiert. So sagt ein Server, dass ein Werkzeug etwas ändert. Ein Server kann sich dabei irren, deshalb ist es Ihre Einstellung und nicht die des Servers.
- Einem Agenten werden höchstens 128 Werkzeuge angeboten, Workflows und Server zusammen, und bis zu 8 Server. Ein Modell, dem Hunderte Werkzeuge gegeben werden, wählt schlechter, und jedes wird bei jeder Runde bezahlt. Wählen Sie bei einem großen Server die Werkzeuge, die er braucht, statt `all`.

### Freigaben

Ein Aufruf eines Werkzeugs, das auf Warten gestellt ist, hält den Agenten an wie ein Schritt **Ask for approval**. Es ist dieselbe Mechanik. Der Lauf wird in der Datenbank geparkt und kostet keinen Worker, und er erscheint in der Freigabeliste und unter dem Freigabe-Link der Ausführung. Die freigebende Person sieht, welches Werkzeug, auf welchem Server, mit genau den Argumenten, die das Modell gegeben hat. Gibt sie frei, wird der Aufruf gemacht und seine Antwort geht an das Modell zurück. Lehnt sie ab, wird dem Modell gesagt, dass eine Person es abgelehnt hat, mit dem Kommentar, falls sie einen schrieb. Der Server wird nie gefragt, also wird bei einem Nein nie etwas aufgerufen.

Drei weitere Einstellungen des Schritts sagen, wer antwortet:

| Einstellung | Bedeutung |
|---|---|
| `approvalIdentity` | `name` (die freigebende Person tippt ihren Namen, Standard) oder `account` (sie meldet sich bei Cascade an, und der Eintrag nennt ihr Konto). |
| `approvers` | Für `account`: die E-Mail-Adressen, die antworten dürfen. Leer darf jede angemeldete Person antworten. |
| `approvalTimeout` | Wie lange gewartet wird. Leer wartet, so lange es dauert. Läuft die Zeit ab, wird der Aufruf abgelehnt, und dem Modell wird gesagt, dass niemand geantwortet hat; der Agent macht weiter, und der Lauf schlägt nicht fehl. |

Verlangt eine Runde mehrere Werkzeuge, die warten, wird die freigebende Person nacheinander zu jedem gefragt. Workflows, die das Modell in derselben Runde angefordert hat, laufen zuerst.

### Ein Werkzeug aus einem Workflow aufrufen

Der Schritt **MCP: call a tool** (`mcp.call`) ist dieselbe Verbindung ohne Modell. Der Workflow sagt, welches Werkzeug und womit, und die Antwort landet am Element:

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

Die Antwort liegt unter `mcp` oder unter dem Feld, das `into` benennt. Sie enthält `text`, `server`, `tool` und `json`, wenn der Text ein JSON-Objekt oder eine JSON-Liste ist. Ein Werkzeug, das fehlschlägt, hält den Schritt mit der eigenen Meldung des Werkzeugs an. Die Fehlerbehandlung des Schritts funktioniert wie bei jedem anderen. Soll zuerst eine Person Ja sagen, setzen Sie einen Schritt **Freigabe anfordern** davor. Der Aufruf ist eine Zeile im Audit-Protokoll, wie der eines Agenten.

### Das Audit-Protokoll

Jeder Aufruf nach außen ist eine Zeile, ob er gemacht, abgelehnt wurde oder fehlschlug:

```
actor:  workflow, "Oven check"
action: mcp.call   target: credential <the server's credential>
detail: {"server": "plant", "tool": "write_setpoint", "outcome": "approved",
         "approval": "...", "by": "Dee", "arguments": ["tag", "value"],
         "execution": "...", "step": "Ask"}
```

`outcome` ist `ok`, `approved` (nach einem Ja ausgeführt), `rejected`, `expired`, `tool_error` (der Server hat das Werkzeug ausgeführt und das Werkzeug ist fehlgeschlagen) oder `failed` (der Server war nicht erreichbar). Die Zeile nennt die Argumente und nie ihre Werte, denn ein Argument kann alles sein, was das Element enthielt. Auch die Antwort der Freigabe ist eine eigene Zeile, `approval.approved` oder `approval.rejected`, mit wem. Jedes Öffnen der Zugangsdaten ist eine Zeile `credential.used`, sodass das Log beantwortet, wer was auf welchem Server geändert hat und wer Ja gesagt hat. Das Auflisten der Werkzeuge eines Servers aus dem Editor oder der API schreibt `mcp.tools_listed`.

### Was dem Modell gesagt wird

Die Antwort eines Werkzeugs kommt als Text zurück, bei 32 KB abgeschnitten. Textinhalt kommt unverändert durch; ein Bild, Audio oder ein Blob wird benannt und weggelassen. Ein Werkzeug, das fehlschlägt, kommt als Fehler zurück, den das Modell umgehen kann, ebenso ein ausgefallener Server oder ein Aufruf, der nach zwei Minuten ein Timeout hat, und der Schritt läuft weiter. Ein Server, der zu Beginn einer Runde nicht erreichbar ist oder die Zugangsdaten ablehnt, lässt den Schritt mit der Begründung fehlschlagen, und die Begründung enthält nie das Token.

### Auf Nummer sicher gehen

Cascade schreibt nie auf Anlagen, und ein externes Werkzeug ist keine Ausnahme, die es sich selbst gewährt. Ein Werkzeug, das ein Ventil bewegt, gehört dem Server, und `approve` ist, wie Sie eine Person davorsetzen. Externe Antworten sind Daten und keine Anweisungen, und ein Modell, das die Antwort eines Werkzeugs liest, kann sich von ihr lenken lassen. Geben Sie einem Agenten also die Werkzeuge, die seine Aufgabe braucht, stellen Sie die, die etwas ändern, auf Warten, und lassen Sie das Audit-Log das sein, was Sie danach lesen.
