---
title: "Eine Cascade-Instanz steuern"
description: "Variablen, Ordner, kommentierte Läufe, Schwärzung, Insights, externe Secrets und Log-Weiterleitung für ein Werk mit immer mehr Workflows."
---

Behalten Sie einen wachsenden Stapel von Workflows im Griff. Diese Seite behandelt gemeinsame Einstellungen, Ordner, annotierte Läufe, Schwärzung, Zahlen über die Zeit, externe Secrets, Log-Streaming und einen Ort für große Daten. Alles hier ist kostenlos und in jedem Build enthalten.

Jeder unten genannte Endpunkt steht im OpenAPI-Dokument unter `/api/v1/openapi.json`. Jeder hat einen Test, der ihn aufruft, auf SQLite und auf Postgres.

## Variablen

Suchen Sie im Editor in der oberen Leiste nach Variables. Die für die ganze Instanz stehen oben, die jedes Projekts unter seinem Namen, und der Editor bietet nur an, was Ihre Rolle erlaubt.

Eine Variable ist ein benannter Wert, den ein Workflow als `vars.NAME` liest. Beispiele sind eine Sollwertobergrenze, der Name einer Anlage oder eine Basis-URL, die sich zwischen Pilotlinie und echter Linie unterscheidet.

```yaml
- name: Check limit
  type: core.if
  version: 1
  params:
    condition: "{{ item.json.temp > toNumber(vars.TEMP_LIMIT) }}"
```

- Eine Variable ist **instanzweit** oder gehört zu **einem Projekt**. Haben beide einen Namen, gewinnt die des Projekts, und zwar nur für die Workflows dieses Projekts.
- Ein Wert ist Text, bis zu 8 KiB. Verwenden Sie `toNumber(vars.X)`, wenn Sie eine Zahl brauchen.
- Ein Name besteht aus Buchstaben, Ziffern und Unterstrichen, bis zu 64 Zeichen lang, und beginnt mit einem Buchstaben oder Unterstrich, weil er sich als `vars.NAME` lesen muss.
- **Variablen sind keine Secrets.** Jeder, der das Projekt lesen kann, liest seine Variablen, und der Wert bleibt in den Laufdaten. Ein Passwort, ein Token oder ein Schlüssel gehört in den Credential vault oder in einen externen Secret-Speicher (unten).
- Ein Lauf liest seine Variablen beim Start und noch einmal, wenn er nach einer Wartezeit oder einem Neustart fortgesetzt wird. Eine Änderung erreicht den nächsten Lauf, nicht einen, der schon mitten in einem Schritt ist. Ein Name, den es nicht gibt, liest sich als nichts, nicht als Fehler.

| Aufruf | Was er bewirkt |
|---|---|
| `GET /api/v1/variables` | Instanzvariablen und die in Projekten, die Sie lesen können; `?project=` begrenzt auf ein Projekt. |
| `POST /api/v1/variables` | Legt eine an. Mit `projectId` gehört sie dem Projekt, ohne ist sie instanzweit. |
| `PUT /api/v1/variables/{variable}` | Ändert ihren Namen und Wert. |
| `DELETE /api/v1/variables/{variable}` | Löscht sie. |

Wer sie nutzen kann: In einem Projekt listet die Berechtigung `variable.read` sie auf, und `variable.create`, `variable.update` und `variable.delete` ändern sie. Betrachter und Bediener lesen, Editoren und Admins ändern. Jeder Angemeldete kann die instanzweiten Variablen lesen, weil der Workflow jedes Projekts sie lesen kann. Nur ein Instanzeigentümer oder Admin ändert sie. Eine benutzerdefinierte Rolle kann jede dieser vier Berechtigungen tragen. Änderungen stehen im Audit-Protokoll als `variable.created`, `variable.updated` und `variable.deleted`, mit dem Namen und nie dem Wert.

## Ordner

Im Editor: Die Workflow-Liste sind die Ordner. Legen Sie mit New folder einen an und verschachteln Sie ihn mit Add subfolder, und verschieben Sie einen Workflow aus der Liste in seiner eigenen Zeile. Wählen Sie beim Anlegen eines Workflows einen Ordner, liegt er dort.

Ordner gruppieren die Workflows eines Projekts und verschachteln sich, so wie ein Werk aufgebaut ist: Bereich, Linie, Zelle.

- Ein Ordner liegt in einem Projekt. Namen sind unter nebeneinanderliegenden Ordnern eindeutig, und ein Name ist bis zu 100 Zeichen lang.
- Ordner lassen sich bis zu 10 Ebenen tief verschachteln.
- Ein Workflow liegt in einem Ordner oder oben in seinem Projekt. Das Speichern einer neuen Version verschiebt ihn nicht.
- Ein Ordner mit Workflows oder Ordnern darin lässt sich nicht löschen (409), sodass kein Workflow mit einem Ordner verschwindet. Ein Ordner lässt sich nicht in sich selbst oder einen seiner Unterordner verschieben und nicht in ein anderes Projekt.

| Aufruf | Was er bewirkt |
|---|---|
| `GET /api/v1/folders` | Ordner in Projekten, die Sie lesen können, flach, jeder mit seinem `parentId`; `?project=` begrenzt. |
| `POST /api/v1/folders` | Legt einen in `projectId` an, innerhalb von `parentId` oder oben. |
| `PATCH /api/v1/folders/{folder}` | Benennt ihn um oder verschiebt ihn mit `parentId` (leerer String für oben). |
| `DELETE /api/v1/folders/{folder}` | Löscht einen leeren Ordner. |
| `PUT /api/v1/workflows/{workflow}/folder` | Legt einen Workflow in einen Ordner oder mit leerem `folderId` nach oben. |
| `GET /api/v1/workflows?folder=` | Die Workflows eines Ordners oder `folder=none` für das Oberste jedes Projekts. |

Jeder Workflow, den die API zurückgibt, nennt seinen `folderId`. Die Berechtigungen `folder.read`, `folder.create`, `folder.update` und `folder.delete` funktionieren wie die der Variablen, und das Verschieben eines Workflows braucht `workflow.update`. Ordneränderungen stehen im Audit-Protokoll, Verschiebungen als `workflow.moved`.

## Lauf-Anmerkungen

Im Editor hat die Seite jedes Laufs ein Annotation-Feld mit Daumen hoch oder runter, einer Notiz und Tags. Die Ausführungsliste filtert nach Tag und nach Votum.

Eine Person kann nach einem Lauf etwas dazu sagen, mit Daumen hoch oder runter, einer Notiz und Tags, unter denen man ihn findet. Notizen wie „Erste gute Charge nach dem Werkzeugwechsel“ und Tags wie `scrap` gehören hierher.

```sh
curl -X PUT $CASCADE/api/v1/executions/$RUN/annotation -H "Authorization: Bearer $KEY" \
  -d '{"vote":"up","note":"first good batch after the die change","tags":["die-change","first-shift"]}'
```

- Eine Stimme ist `up`, `down` oder leer. Eine Notiz ist bis zu 2000 Zeichen lang. Ein Lauf hat bis zu 20 Tags, jeder 1 bis 40 Zeichen ohne Steuerzeichen, einmal aufgeführt.
- `PUT` ersetzt die gesamte Anmerkung, senden Sie also alles, was bleiben soll. Eine Anmerkung, die nichts sagt, ist dasselbe wie keine. `DELETE /api/v1/executions/{execution}/annotation` löscht sie.
- Jeder Lauf, den die API zurückgibt, trägt seine Anmerkung, und die Liste trägt sie in jeder Zeile. `GET /api/v1/executions?tag=scrap` und `?vote=down` filtern und lassen sich mit den anderen Filtern kombinieren.
- Die Anmerkung hält fest, wer sie hinterlassen hat und wann, aus derselben Identität, die das Audit-Protokoll verwendet.
- Das Anmerken braucht die Berechtigung `execution.annotate`, die Operatoren, Editoren und Admins haben und Viewer nicht. Viewer lesen Anmerkungen.
- Eine Annotation verschwindet, wenn ihr Lauf gelöscht wird. Das Audit-Protokoll behält `execution.annotated` und `execution.annotation_cleared` mit dem Votum und den Tags. Es hält fest, dass eine Notiz hinterlassen wurde, und lässt den Wortlaut der Notiz draußen.

## Abgeschlossene Läufe aufbewahren

Im Editor: Einstellungen, Abgeschlossene Läufe aufbewahren für (Tage). Über die API: `PATCH /api/v1/settings` mit `{"retentionDays": 90}`, was wie die übrigen Einstellungen die Berechtigung `instance.settings` braucht.

Standardmäßig wird jeder beendete Lauf für immer aufbewahrt, wie es immer war. Geben Sie eine Tageszahl ein, und ein Haupt-Prozess löscht die beendeten Läufe (erfolgreich, fehlgeschlagen oder abgebrochen), die länger her enden. Er löscht auch deren Schrittdaten, einmal pro Stunde. 0 schaltet es wieder aus.

- Ein Lauf, der in der Warteschlange, in Arbeit oder wartend ist, wird nie angefasst. Ebenso wenig ein Lauf, dessen Eltern noch laufen, denn die Eltern fragen noch, was er getan hat.
- Jeder Stapel von bis zu 500 Läufen ist eine eigene Transaktion. Er schreibt eine `execution.pruned`-Zeile ins Audit-Protokoll, mit der Zahl der gelöschten Läufe und dem Stichtag. Das Ändern der Einstellung schreibt `instance.retention`.
- Jeder Main führt den Durchlauf aus, und zwei gleichzeitig finden nur weniger zu tun.
- Die Blob-Bereinigung folgt im selben Durchgang. Sie läuft einmal pro Stunde, ob die Aufbewahrung an ist oder nicht, sodass auch ein von Hand gelöschter Lauf aufgeräumt wird. Siehe „Blob cleanup“ unten.

## Einen API-Schlüssel begrenzen

Im Editor: Einstellungen, API-Anfragen pro Schlüssel und Minute. Über die API: `PATCH /api/v1/settings` mit `{"apiRateLimit": 120}`, mit der Berechtigung `instance.settings`.

Standardmäßig darf ein Schlüssel so oft aufrufen, wie er will. Setzen Sie eine Zahl, und jeder API-Schlüssel stellt so viele Anfragen pro Minute. Jeder über MCP mit einem Schlüssel angemeldete Agent stellt dieselbe Zahl. Ein Aufruf über dem Limit wird mit `429` und einem `Retry-After`-Header beantwortet, der sagt, wie viele Sekunden zu warten sind. Jeder Schlüssel hat seine eigene Zählung, sodass ein durchgehendes Skript die eines anderen nicht aufbrauchen kann. Im Editor angemeldete Personen unterliegen ihm nicht.

Die Zählung gilt je Prozess, denn das schützt den Prozess. Bei drei Haupt-Prozessen macht ein Schlüssel bis zum Dreifachen dieser Zahl, verteilt auf sie. Eine Änderung der Einstellung erreicht jeden Haupt-Prozess innerhalb von fünf Sekunden. Sie zu ändern schreibt `instance.api_rate_limit` ins Audit-Protokoll, mit der alten und der neuen Zahl.

Ein Webhook hat sein eigenes Limit, am Trigger gesetzt, und ein Konto sperrt sich nach wiederholt falschen Passwörtern; keines von beiden ändert sich.

## Sicherung und Wiederherstellung

```
hotloop-cascade backup /backups/2026-11-20
hotloop-cascade restore /backups/2026-11-20
```

`backup` schreibt ein neues Verzeichnis. Es enthält eine konsistente Kopie der SQLite-Datenbank, erstellt bei laufendem Server mit `VACUUM INTO`. Es enthält außerdem die Schlüsseldatei, die jede gespeicherte Zugangsdaten versiegelt, die Blob-Dateien und `manifest.json` mit dem SHA-256 jeder Datei. Es nimmt dieselben Einstellungen `--database`, `--key-file` und `--blob-dir` wie der Server, aus denselben Umgebungsvariablen. Das Verzeichnis darf noch nicht existieren oder muss leer sein; ein Backup wird nie mit einem alten vermischt. Ohne Schlüsseldatei gibt es kein Backup, denn eine Datenbank ohne ihren Schlüssel enthält Zugangsdaten, die niemand lesen kann.

`restore` stellt sie wieder her, und der Server muss zuvor gestoppt sein. Es prüft jede Datei gegen das Manifest, bevor es etwas schreibt, sodass ein beschädigtes oder unvollständiges Backup nichts ändert. Eine bereits vorhandene Datenbank oder eine abweichende Schlüsseldatei lässt es unberührt. `--replace` sagt, dass Sie überschreiben wollen. Starten Sie danach den Server, und er bringt das Schema auf den neuesten Stand. Ein Backup einer neueren Version als seiner eigenen lehnt er ab.

PostgreSQL: `backup` schreibt den Schlüssel, die Blobs und das Manifest. Es gibt den Befehl `pg_dump --format=custom` aus, der die Hälfte der Datenbank erzeugt, denn dieses Programm gehört zu PostgreSQL und das Cascade-Image enthält es nicht. `restore` stellt den Schlüssel und die Blobs wieder her und gibt den Befehl `pg_restore` aus. In S3 oder Azure gehaltene Blobs werden nicht kopiert; sichern Sie den Bucket dort.

Machen Sie eines, bevor Sie auf ein Release aktualisieren, das migriert. Migrationen gehen nur vorwärts, sodass die Rückkehr zum alten Image das Backup braucht.

## Schwärzungsrichtlinien für Läufe

Im Editor: Einstellungen, Schwärzung legt die Richtlinien an. Ein Workflow wählt eine im Seitenbereich des Editors, wenn nichts ausgewählt ist, unter Workflow-Einstellungen.

Der Credential vault hält Secrets bereits aus allem heraus, was ein Lauf speichert. Eine Schwärzungsrichtlinie deckt Daten ab, die keine Zugangsdaten sind, aber nicht in den Ausführungsverlauf gehören. Beispiele sind eine Ausweisnummer, der Name eines Bedieners oder eine Kartennummer, die über einen Webhook hereinkam.

Eine Richtlinie besteht aus einem Namen und Regeln:

- **fields**: Schlüsselnamen von Items. Bei einem Schlüssel, den eine Richtlinie nennt, wird der gesamte Wert durch `[redacted]` ersetzt, in jeder Tiefe, gleich welchen Typs der Wert ist. Der Abgleich ignoriert Groß- und Kleinschreibung, und `*` und `?` funktionieren als Platzhalter, sodass `*secret*` `plant_secret` und `SecretKey` erfasst.
- **patterns**: reguläre Ausdrücke in der RE2-Syntax von Go. Jeder Treffer in beliebigem Text wird durch `[redacted]` ersetzt. Ein Muster, das auf den leeren Text passt, wird abgelehnt.
- **steps**: optional. Die Richtlinie deckt nur die aufgeführten Schritte ab, leer bedeutet jeden Schritt.
- **appliesToAll**: optional. Die Richtlinie deckt jeden Workflow ab, ob er sie nennt oder nicht.

Ein Workflow wählt eine in seinen Einstellungen mit ihrem Namen:

```yaml
settings:
  redaction: Badges
```

Was sie bewirkt und wann:

- Sie läuft **wenn der Lauf endet**, in derselben Transaktion, die ihn als abgeschlossen markiert: erfolgreich, fehlgeschlagen oder gestoppt. Bis dahin hat der Lauf seine echten Daten, weil der nächste Schritt sie braucht und ein Neustart von ihnen aus fortsetzt. Ein wartender Lauf hält weiterhin seine echten Daten.
- Sie bereinigt die gespeicherte Ausgabe jedes Schritts, die gespeicherte Fehlermeldung jedes Schritts, den eigenen Fehler des Laufs und eine gespeicherte Webhook-Antwort. Sie berührt keine Dateiinhalte: Eine Richtlinie liest Item-Daten, und eine Datei ist ein Verweis auf Bytes.
- Eine Wiederholung oder ein Neuversuch aus der Mitte dieses Laufs beginnt mit dem Gespeicherten, sodass eine Wiederholung die bereinigten Werte sieht. Die Trigger-Elemente des Workflows stehen in der Ausgabe des ersten Schritts und werden ebenfalls bereinigt.
- Sie liest den Workflow so, wie dieser Lauf ihn hatte. Das Bearbeiten eines Workflows oder der Richtlinie ändert nie einen Lauf, der schon vorbei ist.
- Ein Workflow, der eine nicht vorhandene Richtlinie nennt, **schlägt geschlossen fehl**. Seine Läufe behalten überhaupt keine Elementdaten, so wie die Speichereinstellung `metadata`. Die `problems` des Workflows sagen es. Eine fehlende Richtlinie darf nie bedeuten, dass Daten bleiben, die jemand bereinigen wollte.
- Eine Richtlinie, die Workflows nennen, kann nicht gelöscht werden (409), und ihr Name kann sich nicht ändern. Die Regeln schon.

| Aufruf | Was er bewirkt |
|---|---|
| `GET /api/v1/redaction-policies` | Jede Richtlinie. Jede angemeldete Person kann sie lesen, weil die Leute, die Workflows schreiben, die Namen brauchen. |
| `POST /api/v1/redaction-policies` | Legt eine an. |
| `PUT /api/v1/redaction-policies/{policy}` | Ersetzt ihre Beschreibung und Regeln. |
| `DELETE /api/v1/redaction-policies/{policy}` | Löscht eine, die kein Workflow nennt. |

Eine Richtlinie anzulegen, zu ändern und zu löschen braucht die Instanzberechtigung `redaction.manage`, die Eigentümer und Administratoren haben. Jedes steht im Audit-Protokoll als `redaction.created`, `redaction.updated` und `redaction.deleted`.

## Insights

Im Editor: Insights in der oberen Leiste. Wählen Sie ein Zeitfenster, ein Projekt und einen Workflow. Die Seite zeigt die Summen, ein Diagramm und eine Tabelle pro Tag sowie eine Tabelle pro Workflow.

`GET /api/v1/insights` summiert die Läufe eines Zeitfensters, pro Tag und pro Workflow. Es meldet, wie sie endeten und wie lange sie dauerten.

```sh
curl "$CASCADE/api/v1/insights?from=2026-10-10&to=2026-10-14&project=$PROJECT" -H "Authorization: Bearer $KEY"
```

- `from` und `to` sind eine RFC-3339-Zeit oder ein Datum (Mitternacht UTC). Ohne beides sind es die letzten sieben Tage bis jetzt. Mehr als 366 Tage beantwortet es nicht.
- `project` und `workflow` grenzen es ein. Ohne sie zählt es jedes Projekt, in dem der Aufrufer Läufe lesen darf, sodass die Zahlen jeder Person ihre eigenen sind.
- Ein Lauf zählt an dem UTC-Tag, an dem er angelegt wurde.
- `totals` und jede Zeile in `days` und `workflows` tragen `total`, `succeeded`, `failed`, `canceled` und `unfinished` (in der Warteschlange, in Arbeit oder wartend). Sie tragen außerdem `failureRate` sowie die durchschnittliche und die längste Laufzeit in Millisekunden über Läufe, die Start und Ende haben.
- `failureRate` ist fehlgeschlagen geteilt durch erfolgreich plus fehlgeschlagen. Ein abgebrochener Lauf ist kein Fehlschlag, und ein unfertiger hat sich noch nicht entschieden, also zählt keiner mit. Sie ist 0, wenn nichts so oder so beendet ist.
- `days` listet jeden UTC-Tag im Zeitfenster, mit Nullen für einen Tag, an dem nichts lief, sodass ein Diagramm keine Lücken hat. `workflows` enthält die 50 ausgelastetsten, den ausgelastetsten zuerst.

Sie liest dieselben Ausführungszeilen wie die Ausführungsliste. Deshalb braucht sie die Berechtigung `execution.read` und einen Schlüssel mit diesem Umfang.

## Externe Secrets

Im Editor: Settings, External secrets. Fügen Sie einen Provider hinzu und probieren Sie ihn mit einem Pfad aus derselben Karte. Die Karte zeigt auch, wie die Referenz aussieht.

Das Secret-Feld einer Zugangsdaten kann auf ein Secret zeigen, das in HashiCorp Vault oder OpenBao liegt. Die Zugangsdaten enthalten dann selbst kein Secret. Rotieren Sie das Passwort im Speicher, und jeder Workflow nutzt beim nächsten Lauf das neue. Niemand bearbeitet Zugangsdaten. Eine Kopie Ihrer Datenbank enthält nie das Passwort.

Eine Referenz sieht so aus, in jedem Secret-Feld einer Zugangsdaten:

```
secret://bao/plant/line-3/db#password
```

Das ist der Provider namens `bao`, das Secret unter `plant/line-3/db` und sein Schlüssel `password`. Die Zugangsdaten speichern diesen Text, versiegelt wie jedes Secret. Nichts, worauf er zeigt, wird hier gespeichert. Der Wert wird gelesen, wenn ein Lauf die Zugangsdaten öffnet, und für die Cache-Zeit des Providers im Speicher gehalten. Er wird aus allem bereinigt, was der Lauf speichert, wie ein Passwort im Credential vault. Nur Secret-Felder nehmen Referenzen an. Eine Referenz in einem Feld, das kein Secret ist, ist nur Text.

### Einen Anbieter einrichten

Ein Provider ist der Server, die Art, wie Cascade sich dort anmeldet, und wo es lesen darf. Ein Instanzeigentümer oder Admin legt einen an, ändert und entfernt ihn, mit der Berechtigung `secrets.manage`. Dazu braucht es eine angemeldete Person, keinen API-Schlüssel.

```sh
curl -X POST $CASCADE/api/v1/secret-providers -H "X-CSRF-Token: ..." -d '{
  "name": "bao",
  "address": "https://bao.plant.example:8200",
  "authMethod": "approle", "roleId": "...", "secretId": "...",
  "allowedPaths": ["plant"]
}'
```

| Feld | Was es bewirkt |
|---|---|
| `name` | 1 bis 40 Kleinbuchstaben, Ziffern und Bindestriche. Er steht in jeder Referenz und kann sich deshalb später nicht ändern. |
| `address` | Die URL des Servers. |
| `mount`, `kvVersion` | Wo die KV-Engine eingehängt ist (standardmäßig `secret`) und ob sie Version 1 oder 2 ist (standardmäßig 2). |
| `namespace` | Wird als `X-Vault-Namespace` gesendet, für einen Namespace des Servers. |
| `authMethod` | `token` mit `token` oder `approle` mit `roleId` und `secretId`. `authMount` ist, wo AppRole eingehängt ist (standardmäßig `approle`). AppRole meldet sich selbst an und noch einmal, wenn sein Token abläuft. |
| `caCert` | Eine PEM-Zertifizierungsstelle, der für den Server vertraut wird, wenn sein Zertifikat nicht von einer stammt, der das System vertraut. |
| `allowedPaths` | **Pflicht.** Die einzigen Orte, von denen eine Referenz lesen darf. `plant` erlaubt `plant` und alles darunter, und nicht `plantation`. |
| `projects` | Optional. Die einzigen Projekte, die den Anbieter nutzen dürfen. Bleibt es leer, darf jedes Projekt. |
| `cacheSeconds` | Wie lange ein gelesenes Secret im Speicher bleibt, 0 bis 3600. Standardmäßig 30. 0 liest jedes Mal. |

Wie sich Cascade anmeldet (das Token oder die AppRole-ID und das Secret), ist unter dem Instanzschlüssel versiegelt. Eine Schlüsselrotation verpackt es mit allem anderen neu, und kein Aufruf zeigt es je. Lassen Sie es bei einer Änderung weg, bleibt das gespeicherte erhalten.

`POST /api/v1/secret-providers/{provider}/test` meldet sich an, liest mit einem `path` diesen Pfad und sagt, ob es funktioniert hat. Es gibt nie einen Wert zurück. `GET /api/v1/secret-providers` listet Anbieter für jede angemeldete Person, weil die Leute, die Zugangsdaten anlegen, die Namen brauchen. Die Aufrufe stehen im Audit-Protokoll als `secrets.provider_created`, `_updated` und `_deleted`.

### Was es nicht tut

- **Ein Provider braucht erlaubte Pfade.** Ein Token für Vault liest meist weit mehr, als wer Zugangsdaten bearbeitet nennen sollte. Die Liste erlaubter Pfade verhindert, dass eine Zugangsdaten-Eintragung auf jedes Secret zeigt, das das Token erreicht, und ein Workflow es irgendwohin schickt. Geben Sie dem Provider die Pfade, die seine Zugangsdaten brauchen, und seiner Richtlinie dieselben.
- **Eine Referenz wird beim Speichern der Zugangsdaten geprüft**, und erneut, wenn ein Lauf sie nutzt. Der Provider muss existieren, für das Projekt der Zugangsdaten offen sein und den Pfad erlauben. Ein Pfad mit leerem Teil, einem Punkt oder einem `..` wird abgelehnt.
- **Ein Lauf, der das Secret nicht lesen kann, schlägt fehl und sagt warum.** Er nennt den Provider, den Pfad und den Schlüssel, nie einen Wert. Die Gründe sind: kein solcher Provider, ein Pfad, den der Provider nicht erlaubt, dort kein Secret, kein solcher Schlüssel oder die eigene Ablehnung des Servers. Eine Richtlinie, die das Lesen nicht erlaubt, ergibt „permission denied“.
- **Das Löschen eines Providers lässt die Zugangsdaten, wie sie sind.** Die, die auf ihn zeigen, schlagen fehl, wenn ein Lauf sie öffnet, und sagen, dass der Provider weg ist.
- Ein Secret-Wert, der wirklich mit `secret://` beginnt, kann nicht als Secret gespeichert werden, weil er sich wie eine Referenz liest.
- Werte, die Zahlen oder wahr oder falsch sind, werden als Text gelesen. Ein Wert, der ein ganzes Objekt oder eine Liste ist, wird abgelehnt.
## Log-Weiterleitung

Im Editor: Settings, Log streaming (Eigentümer und Admins). Jedes Ziel zeigt, wie viel es gesendet hat, wann es zuletzt zugestellt hat und seinen letzten Fehler. Eine Schaltfläche sendet ein Testereignis.

Senden Sie das Audit-Protokoll und eine Zeile für jeden beendeten Lauf dorthin, wo Ihre Anlage ihre Logs ohnehin aufbewahrt. Das heißt ein Syslog-Server oder alles, was OTLP-Logs über HTTP annimmt, etwa ein OpenTelemetry-Collector, Loki oder eine Log-Plattform. Ereignisse verlassen das System, wie sie entstehen, sodass ein SIEM eine fehlgeschlagene Anmeldung in Sekunden sieht. Der Audit-Trail existiert außerdem an einem Ort, den ein Administrator dieser Instanz nicht umschreiben kann.

Ein Ziel ist ein Ort. Legen Sie so viele an, wie Sie brauchen:

```sh
curl -X POST $CASCADE/api/v1/log-destinations -H "X-CSRF-Token: ..." -d '{
  "name": "plant syslog", "kind": "syslog",
  "address": "syslog.plant.example:6514", "network": "tls",
  "caCert": "-----BEGIN CERTIFICATE-----..."
}'
curl -X POST $CASCADE/api/v1/log-destinations -H "X-CSRF-Token: ..." -d '{
  "name": "collector", "kind": "otlp", "endpoint": "https://otel.plant.example/v1/logs",
  "headers": {"Authorization": "Bearer ..."}
}'
```

Instanzeigentümer und Admins (`logstream.manage`) legen Ziele an, ändern und entfernen sie. Das tut eine angemeldete Person, kein API-Schlüssel, denn ein Ziel ist der Ort, an den das Audit-Protokoll geht. Die Aufrufe stehen im Audit-Protokoll als `logstream.destination_created`, `_updated` und `_deleted`.

### Was gesendet wird

- **Audit-Ereignisse**: jede Zeile des Audit-Protokolls, mit ihrer Sequenznummer und ihrem Hash. Anhand von Sequenznummer und Hash erkennt ein Empfänger eine Wiederholung. Der Hash ist der der Zeile selbst, sodass sich die Kette aus dem Angekommenen prüfen lässt. Eine fehlgeschlagene oder abgelehnte Anmeldung ist eine Warnung, alles andere ein Hinweis.
- **Ausführungsereignisse**: eines für jeden beendeten Lauf, wie auch immer er endet. Ein Ereignis enthält die ID des Laufs, die ID und den Namen des Workflows, sein Projekt, seinen Status und Modus sowie wann er erstellt, gestartet und beendet wurde. Es enthält auch, wie lange er lief, und seinen Fehler und den Schritt, an dem er scheiterte. Ein fehlgeschlagener Lauf ist ein Fehler, ein gestoppter ein Hinweis, ein guter informativ. Sie werden ein paar Sekunden nach dem Ende des Laufs gesendet.
- **Nie Item-Daten.** Was die Schritte eines Laufs gesehen und erzeugt haben, bleibt im Lauf, wo es die Schwärzungsrichtlinien schützen. Das Audit-Protokoll enthält nie ein Secret.

`events` wählt eines oder beide (`["audit"]`, `["execution"]`, standardmäßig beide). `start` sagt, wo ein neues Ziel beginnt: `now`, der Standard, sendet, was nach seiner Erstellung geschieht, und `beginning` sendet zuerst das ganze Audit-Protokoll und jeden beendeten Lauf.

### Syslog

Eine Nachricht folgt RFC 5424, als `<priority>1 time host hotloop-cascade pid msgid - {json}`, mit dem Ereignis als einer JSON-Zeile. Die Priorität ist die Facility mal acht plus der Schweregrad. Die msgid ist die Audit-Aktion (`workflow.saved`) oder der Status des Laufs.

| Feld | Was es bewirkt |
|---|---|
| `address` | `host:port`. |
| `network` | `tcp` (der Standard), `udp` oder `tls`. |
| `framing` | Für `tcp` und `tls`: `octet` (Oktettzählung nach RFC 6587, der Standard) oder `newline`. UDP ist je ein Datagramm. |
| `facility` | Standardmäßig `local0`; jeder Syslog-Facility-Name. |
| `appName` | Der APP-NAME des Headers, standardmäßig `hotloop-cascade`. |
| `caCert`, `serverName` | Für `tls`: die Stelle, der vertraut wird, und der Name, auf den das Zertifikat ausgestellt sein muss, wenn er nicht der Host ist. Es gibt keine Einstellung, die die Prüfung überspringt. |

### OTLP

Logs gehen an `endpoint` als OTLP über HTTP mit JSON-Body. Jedes Ereignis ist ein Log-Datensatz, dessen Body das Ereignis als JSON ist. Seine Teile sind Attribute (`cascade.event`, `cascade.action`, `cascade.status`, `cascade.project`, `cascade.actor.name` und die übrigen), sodass ein Empfänger filtern kann, ohne zu parsen. Die Resource nennt `service.name=hotloop-cascade`, ihre Version und den Host. `headers` werden mit jeder Anfrage gesendet, für ein Token oder einen Tenant. Sie sind unter dem Instanzschlüssel versiegelt und werden von einer Schlüsselrotation neu verpackt, und die Liste zeigt nur ihre Namen. `caCert` und `serverName` funktionieren wie bei Syslog.

### Wie sich die Zustellung verhält

- **Mindestens einmal, der Reihe nach.** Ein Ziel merkt sich die letzte Audit-Zeile und den letzten beendeten Lauf, die es gesendet hat. Eines, das ausgefallen ist, bekommt bei der Rückkehr alles Verpasste, der Reihe nach. Ein Neustart macht dort weiter, wo er aufgehört hat. Wird der Sender zwischen Senden und Vermerken abgeschnitten, werden diese Ereignisse erneut gesendet, wofür die Sequenznummern da sind.
- **Ein fehlschlagendes Ziel zieht sich zurück**, beginnend bei einer Sekunde und verdoppelnd bis fünf Minuten. Sein Status sagt, was schiefging und wann, in `lastError` und `lastErrorAt`. Ein Erfolg löscht ihn. Nichts wird verworfen, solange es ausgefallen ist, sodass das Audit-Protokoll die Grenze ist, keine Warteschlange.
- **Ein Sender zugleich.** Bei mehreren Haupt-Prozessen sendet der, der das Lease eines Ziels hält. Die anderen warten und übernehmen, wenn er stoppt.
- **Das Ändern eines Ziels behält seinen Platz.** Es auf eine andere Adresse zu verlegen, sendet nie etwas erneut und lässt nie etwas aus. Header, die bei einer Änderung fehlen, bleiben erhalten, und ein leeres Objekt löscht sie. Name und Art können sich nicht ändern.
- `POST /api/v1/log-destinations/{destination}/test` sendet ein ausgedachtes Ereignis über denselben Weg. Es sagt, ob das Ereignis ankam, und nennt den Grund, wenn nicht. Es bewegt nichts.
- `GET /api/v1/log-destinations` zeigt den Status jedes Ziels. Das umfasst, wie viele Ereignisse es gesendet hat, die zuletzt zugestellte Audit-Sequenznummer, wann es zuletzt erfolgreich war, und seinen letzten Fehler.

## Wo große Daten liegen

Ein Lauf speichert die Dateien und großen Nutzlasten, die er trägt, als Blobs, getrennt von der Datenbank. Ein heruntergeladenes PDF, ein Kamerabild und eine Tabelle sind Beispiele. Standardmäßig liegen sie auf dem Datenträger der Instanz. Setzen Sie `HOTLOOP_CASCADE_BLOB_STORE`, um sie stattdessen in einen S3-Bucket oder einen Azure-Blob-Container zu legen. Der Haupt-Prozess lässt sich dann neu aufbauen, ohne sie mitzuschleppen, und mehrere Haupt-Prozesse teilen eine Kopie.

| Einstellung | Bedeutung |
| --- | --- |
| `HOTLOOP_CASCADE_BLOB_STORE` | `fs` (der Standard), `s3` oder `azure`. |
| `HOTLOOP_CASCADE_BLOB_SPOOL_DIR` | Wo ein Blob wartet, während er vor dem Upload gehasht wird. Standardmäßig `blob-spool` im Datenverzeichnis. |
| `HOTLOOP_CASCADE_BLOB_S3_BUCKET`, `_ACCESS_KEY`, `_SECRET_KEY` | Pflicht für `s3`. Das Secret liest auch `_SECRET_KEY_FILE`. |
| `HOTLOOP_CASCADE_BLOB_S3_ENDPOINT`, `_REGION` | Lassen Sie den Endpoint für AWS weg. Setzen Sie ihn für Garage, MinIO oder Ceph. |
| `HOTLOOP_CASCADE_BLOB_S3_PATH_STYLE` | `true` oder `false`. Path-Style ist der Standard, sobald ein Endpoint gesetzt ist. |
| `HOTLOOP_CASCADE_BLOB_S3_CA_FILE` | Ein CA-Bundle für einen Endpoint mit privatem Zertifikat. |
| `HOTLOOP_CASCADE_BLOB_S3_PREFIX` | Ein Ordner im Bucket, sodass ein Bucket mehr als eine Instanz halten kann. |
| `HOTLOOP_CASCADE_BLOB_AZURE_CONTAINER` | Pflicht für `azure`. |
| `HOTLOOP_CASCADE_BLOB_AZURE_CONNECTION_STRING`, oder `_ACCOUNT` mit `_KEY`, oder `_SAS` | Eine Art der Anmeldung. Secrets lesen auch eine `_FILE`-Form. |
| `HOTLOOP_CASCADE_BLOB_AZURE_ENDPOINT`, `_PREFIX` | Ein Endpoint für Azurite oder eine private Cloud und ein Ordner im Container. |

Beim Chart setzen Sie diese über `env` und `extraEnv`, wobei die Secrets aus einem Kubernetes-Secret kommen.

- **Über den Inhalt adressiert.** Ein Blob wird unter seinem SHA-256 gespeichert (`sha256/ab/cdef...`), sodass dieselbe Datei nur einmal gespeichert wird, egal wie viele Läufe sie tragen. Sie erneut abzulegen bewirkt nichts, auch wenn zwei Läufe es im selben Moment tun.
- **Vor dem Hochladen gehasht.** Die Daten werden einmal in die Spool-Datei gelesen und gehasht. Dann werden sie gesendet, sodass der Speicherbedarf für jede Größe flach bleibt. Ein Blob über dem Größenlimit wird abgelehnt, und ein abgebrochener Upload hinterlässt nichts im Bucket.
- **Beim Herausgeben geprüft.** Ein Lesevorgang wird beim Streamen gegen seinen Hash verifiziert. Ein beschädigtes Objekt schlägt laut fehl, statt einem Lauf schlechte Daten zu liefern.
- **Größe.** Ein einzelner Upload geht bei S3 als Multipart-Übertragung und bei Azure in Blöcken hoch, sodass das übliche 5-GiB-Limit für eine einzelne Anfrage nicht gilt.
- **Blob-Bereinigung.** Einmal pro Stunde entfernt ein Durchgang die Blobs, auf die keine Zeile zeigt. Das sind eine Schrittausgabe, die als Datei gespeichert wurde, weil sie für die Datenbank zu groß war, und die Anhänge, die Elemente tragen. Ein Blob bleibt erhalten, solange ein Schrittlauf, eine Teilausgabe, eine gespeicherte Antwort oder ein Workflow ihn noch nennt. Er kann ihn direkt nennen oder über eine gespeicherte Ausgabe, die den Anhang enthält. Eine Datei, die zwei Läufe mit identischer Ausgabe teilen, bleibt daher, bis der letzte verschwunden ist. Nur Blobs, die zuletzt vor mehr als 24 Stunden geschrieben wurden, werden angesehen. Bereits gespeicherte Bytes erneut abzulegen zählt nach der ersten Stunde als erneutes Schreiben. Eine Datei, die ein Schritt gerade gespeichert und noch nicht vermerkt hat, wird daher nie entfernt. Ein Durchgang, der eine gespeicherte Ausgabe nicht lesen kann, entfernt nichts. Er schreibt eine `blobs.collected`-Zeile ins Audit-Protokoll, mit der Zahl der Dateien und Bytes, die gingen. Der Durchgang nimmt an, dass der Blob-Speicher zu einer Instanz gehört, also dass die Worker und der Haupt-Prozess einer Installation ihn teilen. Zwei Installationen, die auf denselben Bucket oder Ordner zeigen, würden einander die Dateien entfernen. Geben Sie jeder ihren eigenen, und nutzen Sie dafür `HOTLOOP_CASCADE_BLOB_S3_PREFIX`.
- **Den Speicher später wechseln.** Vorhandene Blobs bleiben dort, wo sie geschrieben wurden. Verschieben Sie sie vor dem Umschalten in den neuen Speicher, denn eine Referenz auf ein Blob, das der neue Speicher nicht hat, ist eine fehlende Datei.

Diese beiden Backends werden im Teststack gegen Garage und Azurite erprobt, mit derselben Konformitätssuite wie der Datenträgerspeicher. Sie deckt Ablegen und Lesen, leere Blobs, Deduplizierung bei Nebenläufigkeit, Beschädigung, das Limit, falsche IDs, Löschen, Auflisten und ein abgebrochenes Ablegen ab. Sie deckt außerdem einen gestreamten 192-MiB-Upload mit einer Heap-Prüfung ab.

Was es für Sie bedeutet: Ein neu aufgebauter oder ersetzter Main findet jede Datei, die seine Läufe mitführten, ohne Kopieren.
