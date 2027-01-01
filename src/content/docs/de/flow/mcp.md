---
title: "MCP in beide Richtungen"
description: "Ein Agent kann einen Flow als Werkzeug aufrufen, ein Flow ein Werkzeug auf jedem MCP-Server, mit drei Knoten und einem Konfigknoten."
---

Ein Agent, der das Model Context Protocol spricht, kann einen Flow als Werkzeug aufrufen. Ein Flow kann auch ein Werkzeug auf jedem MCP-Server aufrufen, auch auf dem von HotLoop selbst. Drei Knoten und ein Konfigknoten erledigen das. `mcp tool` und `mcp result` stellen einen Flow bereit, und `mcp client` auf einer Verbindung `hotloop-flow-mcp-server` ruft nach außen. Wenn Sie nur Sensoren an Dashboards anschließen, können Sie das alles überspringen. Ein Flow ohne diese Knoten macht nie einen MCP-Aufruf, und die einzigen Werkzeuge, die Flow selbst bereitstellt, sind die, die seine Flows lesen und ändern ([unten](#die-eigenen-werkzeuge-von-flow)).

Das Protokoll stammt aus dem Go-SDK (`github.com/modelcontextprotocol/go-sdk` v1.8.0, freizügig lizenziert, einige Dateien noch unter MIT, während das Projekt die Umlizenzierung abschließt). Das MCP-Projekt pflegt es. Es spricht die aktuelle Revision der Spezifikation, 2026-07-28, die keinen Handshake hat und die Version in jeder Anfrage mitführt. Die Handshake-Revisionen bis 2025-11-25 funktionieren am selben Endpunkt. Ein Client bekommt die, mit der er beginnt, also ist nichts einzustellen.

## Flows als Werkzeuge

Ein `mcp tool`-Knoten deklariert ein Werkzeug mit einem Namen, einer Beschreibung für das Modell, das sie liest, und einem Eingabeschema. Solange der Flow bereitgestellt ist, stellt Flow es unter `/mcp` bereit (unter dem Admin-Root, falls Sie ihn verschoben haben). Ein Aufruf wird zu einer Nachricht aus dem Knoten. `msg.payload` sind die Argumente des Aufrufs und `msg.topic` ist der Werkzeugname. `msg.mcp` enthält `tool`, `caller` und `callId`. Ein `mcp result`-Knoten weiter unten im Flow schickt die Antwort zurück, so wie `http response` auf `http in` antwortet. Alles dazwischen ist ein Flow wie jeder andere.

```json
[
  {"id": "t1", "type": "tab", "label": "Line"},
  {"id": "tool", "type": "mcp tool", "z": "t1", "toolName": "line_status",
   "description": "Status of a production line: its state and speed.",
   "schema": "{\"type\":\"object\",\"properties\":{\"line\":{\"type\":\"string\",\"enum\":[\"L1\",\"L2\",\"L3\"]}},\"required\":[\"line\"],\"additionalProperties\":false}",
   "x": 100, "y": 100, "wires": [["status"]]},
  {"id": "status", "type": "function", "z": "t1", "name": "status", "outputs": 1,
   "func": "msg.payload = {line: msg.payload.line, state: 'running', askedBy: msg.mcp.caller};\nreturn msg;",
   "x": 300, "y": 100, "wires": [["answer"]]},
  {"id": "answer", "type": "mcp result", "z": "t1", "x": 500, "y": 100, "wires": []}
]
```

**Das Schema wird geprüft, bevor der Flow läuft.** Es ist JSON Schema und wird so gelesen, wie der `json`-Knoten eines liest. Der Entwurf ist 2020-12, sofern das Schema keinen anderen nennt, und ein `$ref` auf eine andere URL ist ein Fehler. Ein ungültiges Schema, eine Wurzel, die kein Objekt ist, ein Werkzeugname, den MCP nicht erlaubt, oder zwei Knoten mit demselben Namen lassen die Bereitstellung dieses Knotens scheitern. Die Bereitstellung nennt den Grund. Ein Aufruf mit unpassenden Argumenten wird als Werkzeugfehler beantwortet, der das falsche Feld nennt, `arguments.line: value must be one of "L1", "L2", "L3"`. Das Modell kann es korrigieren und erneut versuchen, und der Flow sieht den fehlerhaften Aufruf nie. Eine Objekt-Payload geht als Objekt und als JSON-Text zurück, Text geht als Text zurück. Ein `mcp result`, das von einem Catch-Knoten gespeist wird oder bei dem „The work failed“ angehakt ist, antwortet als Werkzeugfehler mit den eigenen Worten des Fehlers. Ein Aufruf, den nichts beantwortet, erhält nach dem Antwort-Timeout eine entsprechende Meldung, 30 Sekunden, wenn Sie nichts anderes setzen. Der Fehler geht an einen Catch-Knoten. Eine erneute Bereitstellung wartet auf laufende Aufrufe.

**Ein Agent ist ein Aufrufer wie jeder andere.** `/mcp` akzeptiert dieselben Tokens wie die Admin-API, ein Sitzungs-Token oder ein API-Token. Jeder Aufruf hat einen Aufrufer. Kein Token ergibt ein 401, ein Token, das Flow nicht kennt, ergibt ein 401, und ein Token ohne die Berechtigung `mcp.call` ergibt ein 403, alles bevor das Protokoll die Anfrage sieht. Eine Instanz, die mit `HOTLOOP_FLOW_INSECURE` läuft, antwortet auf jede `/mcp`-Anfrage mit 403, weil ein Werkzeugaufruf einen Aufrufer für den Audit-Trail braucht. Ein Token für einen Agenten ist ein Token wie jedes andere:

```yaml
auth:
  tokens:
    - name: agent
      hash: sha256:...          # from: hotloop-flow token -name agent
      permissions: ["mcp.call"]
      rateLimit: {calls: 60, per: 1m}   # optional; no rateLimit, no limit
```

Der Aufruf läuft mit den Rechten dieser Identität, also braucht jeder Aufrufer `mcp.call` (oder `mcp.*` oder `*`). Tragen Sie eine weitere Berechtigung in das Feld „Extra permission“ eines Werkzeugs ein, etwa `mcp.line3`. Dann braucht der Aufrufer auch diese und sieht das Werkzeug ohne sie nicht in der Liste. Zwei Agenten können sich einen Flow teilen und unterschiedliche Werkzeuge sehen.

**Ein Token lässt sich auf eine bestimmte Zahl von Aufrufen begrenzen.** `rateLimit` an einem API-Token in `auth.tokens` ist `calls` in einem Fenster, `per`, und das Fenster ist eine Minute, wenn Sie es weglassen. Das Fenster beginnt mit dem ersten Aufruf des Tokens. Ein Aufruf über der Zahl wird abgewiesen, bis das Fenster endet, dann beginnt die Zählung neu. Ein abgewiesener Aufruf erreicht den Flow nie. Er wird als Werkzeugfehler beantwortet, der sagt, wie viele Sekunden zu warten sind, sodass ein Agent in einer Schleife in Worten, die er liest, zum Bremsen aufgefordert wird. Die Spezifikation nennt dafür keinen Fehler, also nutzt Flow den Werkzeugfehler, den sie für einen nicht ausführbaren Aufruf schon definiert. Ein Token ohne `rateLimit` wird nie gedrosselt, und ein Sitzungs-Token ist ebenfalls nicht begrenzt, weil es einer Person gehört. Jedes Token zählt für sich, und die Zählung liegt im Speicher, ein Neustart beginnt sie also neu. Eine Abweisung ist eine `mcp.refused`-Zeile mit dem Grund `rate limit exceeded`, sodass auch eine Flut im Audit-Trail sichtbar wird.

**Jeder Aufruf steht im Audit-Trail, unter dem Namen des Aufrufers.** `mcp.call` wird vor dem Lauf des Flows geschrieben, mit Werkzeug, Knoten und einer Aufruf-ID. `mcp.result` folgt mit dem Ergebnis und den Millisekunden. `mcp.refused` hält ein falsches Token fest, ein Token ohne die Berechtigung, ein Werkzeug, das es nicht aufrufen darf, oder Argumente, die nicht passten. Die Argumente selbst werden nie geschrieben. Eine Anfrage ganz ohne Token wird ebenfalls nicht geschrieben, weil am anderen Ende niemand zu nennen ist. `GET /audit?event=mcp.` liest alles, und `?user=token:agent` grenzt auf einen Agenten ein.

Probieren Sie es mit dem Inspector des MCP-Projekts selbst, der nichts von Flow braucht:

```bash
npx @modelcontextprotocol/inspector@2.12.0 --cli http://localhost:1880/mcp \
  --transport http --header "Authorization: Bearer $TOKEN" \
  --method tools/call --tool-name line_status --tool-arg line=L3
```

Ein Flow-Test legt die Nachricht, die ein Aufruf erzeugt hätte, dorthin, wo der `mcp tool`-Knoten sitzt. `mcp result` übergibt dem Test, was es geantwortet hätte, als `{isError, text, structuredContent}`, sodass der Flow ohne Server getestet wird.

## Die eigenen Werkzeuge von Flow

Ein Agent muss die Flows auch sehen und ändern können, deshalb stellt Flow am selben `/mcp` 45 eigene Werkzeuge bereit, neben den Werkzeugen der Flows. Sie lesen und sie schreiben. Sieben betreffen die Flows, in der Tabelle unten, der Rest sind die übrigen Routen der Admin-API. Sie decken die Einstellungen, die Palette, den Audit-Trail, Bereitstellungsdetails und Diffs, den Export, die Flow-Tests, die Nachrichtenspuren, die Zahlen der Laufzeit und das Zurücksetzen des zweiten Faktors ab. Sie decken auch die Diagramme und Instrumente ab: ein Diagramm auflisten und lesen, starten und stoppen, seinen Debugger steuern, ein Bedienelement auf seinem Panel setzen und die Schreibvorgänge eines Instruments umschalten. Die MCP-Seite hat jedes Werkzeug mit Route und Berechtigung sowie die wenigen Routen, die keine Werkzeuge sind, und warum.

| Werkzeug | Zweck | Berechtigung |
|---|---|---|
| `list_flows` | jeder Tab und Subflow: ID, Bezeichnung, deaktiviert, Knotenzahl und die Revision | `flows.read` |
| `get_flows` | die ganze bereitgestellte Menge, wie der Editor sie liest, mit der Revision | `flows.read` |
| `get_flow` | ein Tab oder Subflow mit seinen Knoten, nach ID | `flows.read` |
| `deploy_flows` | **deploy**: ersetzt die ganze Menge, mit der Revision, die Sie gelesen haben, und einer Notiz | `flows.write` |
| `list_deployments` | der Bereitstellungsverlauf, neueste zuerst | `flows.read` |
| `rollback_deployment` | **roll back** auf eine frühere Bereitstellung, als neue Bereitstellung | `flows.write` |
| `inject_node` | **press** eines inject-Knotens, mit einer eigenen Nachricht | `inject.write` |

Keines davon ist eine zweite Implementierung. Jedes führt den eigenen Handler der Admin-API für dieselbe Aufgabe aus, als der Aufrufer, den der Endpunkt authentifiziert hat. Eine Bereitstellung trifft daher auf alles, was auch eine Bereitstellung aus dem Editor trifft. Das Dokument muss sich parsen lassen, und die Revision muss die aktuelle sein (eine leere überschreibt). Leitungen, die sich über das Transportierte nicht einig sind, werden abgewiesen, nicht erlaubte Plugins werden abgewiesen, und fehlschlagende Flow-Tests verweigern die Bereitstellung, jeweils mit den Worten der Route. Der Bereitstellungsverlauf hält Aufrufer und Notiz fest. Der Audit-Trail hat die Zeile `deploy` oder `inject` unter dem Namen des Aufrufers, neben den Zeilen `mcp.call` und `mcp.result`, die jeder Werkzeugaufruf hinterlässt. Ein Aufrufer braucht `mcp.call` und die eigene Berechtigung des Werkzeugs, und ein Werkzeug, das er nicht aufrufen kann, steht nicht in seiner Liste. Die Werkzeuge bleiben über eine Bereitstellung hinweg bestehen, die nur die Werkzeuge der Flows entfernt. Ein Flow kann keinen ihrer Namen bereitstellen.

`deploy_flows` ersetzt die ganze Menge, also liest ein Agent zuerst `get_flows`. Er schickt die Menge verändert zurück, mit der `rev`, die er bekommen hat.

## Werkzeuge auf anderen Servern aufrufen

Ein `mcp client`-Knoten ruft ein Werkzeug auf, wenn eine Nachricht eintrifft, über eine `hotloop-flow-mcp-server`-Verbindung. Die Verbindung hält die MCP-Adresse des Servers, bei Bedarf ein Bearer-Token und ein Timeout. Das Werkzeug und seine Argumente sind typisierte Eingaben, sodass beide aus der Nachricht kommen können. `msg.payload` ist die strukturierte Antwort des Werkzeugs, wenn es eine hat, der Text, wenn alles, was es sagte, Text war, und der Inhalt, wie er kam, wenn es etwas anderes war. `msg.mcp` enthält den Server, das Werkzeug und die ganze Antwort. Die andere Operation, „List the tools“, legt jedes Werkzeug des Servers mit Beschreibung und Eingabeschema in `msg.payload`.

Ein Werkzeug, das einen Fehler meldet, löst einen mit den Worten des Servers aus, sodass ein Catch-Knoten sieht, was das Modell gesehen hätte. **Ein Aufruf wird nie zweimal gesendet.** Ein Werkzeug kann Anlagen bewegen, und eine abgebrochene Verbindung sagt nicht, ob der Server es ausgeführt hat. Der Fehler sagt, dass die Verbindung fehlgeschlagen ist, und die nächste Nachricht verbindet sich neu. Das Token geht an die Adresse, die Sie angegeben haben, und nirgendwohin sonst, deshalb wird einer Umleitung nicht gefolgt und ein Fehler wiederholt das Token nie. Die Verbindung vertraut den Zertifikatswurzeln des Systems und sonst nichts.

Bei HotLoop ist es die Adresse seines `/mcp` und das `mcp-token` aus seinem Release-Secret. Jedes Werkzeug in HotLoops MCP-Dokumentation ist dort:

```json
{"id": "plant", "type": "mcp client", "z": "t1", "server": "hotloop",
 "tool": "get_plant_status", "toolType": "str", "arguments": "{}", "argumentsType": "json",
 "x": 300, "y": 100, "wires": [["use"]]}
```

HotLoop sieht den Aufruf als den eines MCP-Clients, nach seinen eigenen Regeln. MCP liest und schreibt durch dasselbe Gate wie alle anderen. Ein `write_tag` auf einen scharfen Tag im Bereich geht durch, sobald HotLoops eigene Schreibvorgänge eingeschaltet sind. Eines, das HotLoop ablehnt, etwa ein Tag, das niemand als beschreibbar markiert hat, kommt als Fehler des Knotens in HotLoops Worten zurück. Um aus einem Flow ohne MCP durch HotLoops Gate zu schreiben, nutzen Sie die HotLoop-Knoten oben.

## Wogegen es getestet wurde

**Der Server** wird mit dem eigenen Client des Go-SDK über echtes HTTP getestet, in beiden Epochen. Die Tests decken Auflisten, Aufruf, abgewiesene Argumente, eine abgewiesene Berechtigung, ein abgewiesenes Token, die Audit-Zeilen und ein Werkzeug ab, das verschwindet, wenn sein Knoten stoppt. Sie lassen auch den ganzen Admin-Server davor laufen, mit echten API- und Sitzungs-Tokens und dem Audit-Log auf der Platte. Die Inspector-CLI 2.12.0 des MCP-Projekts listete die Werkzeuge eines laufenden Flow auf und rief sie auf. Flow wies sie ohne Token und mit einem erfundenen ab. Der `mcp client`-Knoten lief gegen ein echtes HotLoop 4.18.10 (das veröffentlichte IoT-Image). Er listete alle 27 Werkzeuge, rief `get_plant_status`, `list_devices` und `get_states` auf und verwertete die Antworten. HotLoop wies ihn mit einem falschen Token und ohne Token ab und gab seinen eigenen Fehler für ein Werkzeug, das es nicht gibt, und für ein Schreiben, das MCP nicht machen darf. Ein vom Inspector aufgerufenes Flow-Werkzeug ließ einen Flow laufen, der HotLoops MCP aufrief und mit dessen Antwort antwortete.

Ein Bearer-Token ist der Weg hinein, in beide Richtungen. HotLoop 4.18.10 spricht die Handshake-Revisionen, und der Knoten trifft es so. Ein Handshake-Server, der eine Sitzung vergisst, etwa nach einem Neustart, lässt den ersten Aufruf danach einmal scheitern. Der nächste verbindet sich neu. Das Rate-Limiting gilt pro API-Token und beginnt, wenn Sie es setzen. Ein Token ohne `rateLimit` wird von den Warteschlangen begrenzt, die schon eine Obergrenze haben, und von der Anfragegröße, 4 MiB.
