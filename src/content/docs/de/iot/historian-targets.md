---
title: "Historian-Ziele"
description: "Schreiben Sie jede Messung, die HotLoop speichert, zusätzlich in die PostgreSQL, TimescaleDB, SQL Server, InfluxDB, MySQL oder MariaDB des Werks."
---

HotLoop führt seine eigene Historie, und das bleibt so. Aber ein Werk hat bereits eine Datenbank. Die IT sichert sie, spielt Updates ein, bindet Power BI an und steht in einem Audit dafür gerade, und niemand stellt auf unsere um, nur um einen Verlauf zu sehen. Deshalb schreibt HotLoop die Historie zusätzlich in deren Datenbank.

Jede Messung, die der eingebaute Historian speichert, geht an jedes Ziel: dieselben Messungen, nach demselben Totband, mit derselben Qualität. Nicht mehr, nicht weniger. Ein Verlauf aus dem Ziel und einer aus HotLoop stimmen überein, weil es dieselben Zeilen sind.

Ziele gibt es in HotLoop IoT, Edge und Gateway. Nicht im Relay: Er hat keine eigene Historie, aus der er ein Ziel nachziehen könnte, und die ganze Aufgabe eines Relays ist es, Messungen zu einem Gateway zu bringen, das sie überallhin schreiben kann.

Datenbanken, in die HotLoop schreibt:

| Art | Getestete Versionen | <span class="sr-only">Details</span> |
|---|---|---|
| PostgreSQL und TimescaleDB | PostgreSQL 16 mit TimescaleDB 2.30 | [unten](#postgresql-und-timescaledb) |
| Microsoft SQL Server | SQL Server 2025 CU9 | [unten](#microsoft-sql-server) |
| InfluxDB 2 und 3 | InfluxDB 2.9.1 und InfluxDB 3 Core 3.12.0 | [unten](#influxdb-2-und-3) |
| MySQL und MariaDB | MySQL 26.7.0 und MariaDB 13.0.2 | [unten](#mysql-und-mariadb) |
| Kafka-API (Ereignisstrom) | Apache Kafka 4.4.0 und Redpanda 26.2.6; gegenseitiges TLS, Kerberos, OAuth und Avro-, JSON-Schema- und Protobuf-Registries auf Apache Kafka 4.4.0 | [unten](#kafka-api-ereignisstrom) |
| Amazon S3 und S3-kompatible Speicher | Garage 2.4.1 (in einer eigenen Region signiert); Amazon S3 selbst ist als Nächstes dran | [unten](#amazon-s3-und-s3-kompatible-speicher) |
| Azure Event Hubs und Microsoft Fabric Eventstream | Apache Kafka 4.4.0 mit der Anmeldung der Dienste; die Azure-Dienste selbst sind als Nächstes dran | [unten](#azure-event-hubs-und-microsoft-fabric) |

## Ein Ziel hinzufügen

**Einstellungen, Historian-Ziele, Ziel hinzufügen**, oder `POST /api/historian/targets` (siehe [die HTTP-API](/de/iot/api/#historian-ziele)). Das ist nur für Administratoren, denn ein Ziel ist ein Ort, an den Werksdaten gehen, und darüber entscheidet ein Administrator. Alle, die die Einstellungen lesen dürfen, sehen die Ziele und wie es jedem geht.

Ein Ziel besteht aus einer Art, einer Adresse (`host` oder `host:port`), einer Datenbank, einer Tabelle und einem Login. Das Passwort wird mit demselben Schlüssel wie die Zugangsdaten der Geräte verschlüsselt (`HOTLOOP_SECRET_KEY_FILE`, siehe [Sicherungen und Wiederherstellung](/de/iot/backup/)) und kommt nie wieder aus der API heraus. Ohne Schlüssel wird ein Ziel mit Passwort abgelehnt: Ein Datenbank-Login im Klartext in einer Sicherung ist genau das, was dieser Schlüssel verhindern soll.

HotLoop legt die Tabelle an, wenn sie fehlt. Gibt es sie, stammt aber nicht von HotLoop (ihr fehlen die sechs Spalten unten), ist das Ziel nicht erreichbar und nennt die fehlenden Spalten, statt jede Messung einzeln abzulehnen.

## Prüfen, was in der Tabelle des Ziels ankommt

Dieselben sechs Spalten wie in der eigenen Historie von HotLoop, damit eine Abfrage, die für die eine geschrieben ist, auch die andere liest:

| Spalte | <span class="sr-only">Details</span> |
|---|---|
| `ts` | Wann die Messung aufgenommen wurde, UTC, auf die Mikrosekunde |
| `device_id` | Das Gerät |
| `tag_name` | Der Tag |
| `value` | Die Zahl, oder leer bei einer Textmessung |
| `string_val` | Der Text, oder leer bei einer Zahl |
| `quality` | `good`, `bad` oder `uncertain` |

Der Primärschlüssel ist `(device_id, tag_name, ts)`, Gerät und Tag zuerst, weil ein Verlauf einen Tag über die Zeit abfragt. Dieser Schlüssel ist auch der Grund, warum es harmlos ist, eine Messung zweimal zu senden: Es ist eine Zeile. Das Nachholen unten stützt sich darauf.

## Was mit den Messwerten passiert, wenn ein Ziel ausfällt

Das ist der Teil, auf den es ankommt, deshalb hier genau, was passiert.

**Das Abfragen wartet nie darauf.** Messungen gehen über eine Warteschlange im Speicher an ein Ziel, so groß wie die des eingebauten Historians (`HOTLOOP_HISTORIAN_QUEUE_SIZE`). Eine Messung zu übergeben blockiert nie. Eine volle Warteschlange wirft ihre älteste Messung weg, um Platz zu machen, dieselbe Regel wie beim eingebauten Historian und aus demselben Grund: Eine unbegrenzte Warteschlange auf einem Pod mit Speicherlimit endet in einem OOM-Kill, und dann sind der Rückstand, die Live-Daten und der Prozess verloren. Ein Ziel hinter einer Firewall, die jedes Paket verschluckt, ist darauf getestet, nichts aufzuhalten: nicht das Abfragen, nicht den eingebauten Historian, nicht ein Herunterfahren.

**Es holt nach, wenn es wieder da ist.** Was in der Warteschlange wartete, geht zuerst. Was die Warteschlange verwerfen musste, geht danach, aus der eigenen Historie von HotLoop, die jede dieser Messungen bereits enthält. Es gibt keine zweite Kopie auf der Platte, die bemessen oder gefüllt werden müsste, und das Nachholen funktioniert so lange, wie HotLoop seine Historie behält (`HOTLOOP_HISTORIAN_RETENTION_DAYS`, 90 Tage, sofern Sie es nicht geändert haben), nicht so lange, wie ein Puffer reicht.

**Ein Neustart mittendrin vergisst nichts.** Was einem Ziel noch geschuldet wird, ist ein Zeitbereich, der in seiner Zeile steht, kein Haufen Messungen im Speicher. Ein sauberes Beenden schreibt genau auf, was geschuldet wird. Ein Absturz kann das nicht. Deshalb notiert HotLoop in dem Moment, in dem ein Ziel ausfällt oder anfängt zu verwerfen, wo es begann, mit offenem Ende. Der nächste Start sendet alles ab dort.

**Es sagt laut, was es nicht senden kann.** Zwei Dinge lassen sich nicht nachholen, und beide gehen ins Systemprotokoll, mit Anzahl und Aufnahmezeit:

- Messungen, die bei der Rückkehr des Ziels älter sind als die eigene Aufbewahrung von HotLoop. Sie sind auch aus HotLoop verschwunden, und das Protokoll nennt den genauen Bereich. - Messungen, die die Datenbank des Ziels glatt ablehnt: ein Wert, den ihre Spalte nicht halten kann, eine Check-Constraint, die jemand auf die Tabelle gelegt hat. Der Stapel wird geteilt, bis die Messungen gefunden sind, die sie nicht annimmt, sodass eine schlechte Messung nie den Rest aufhält, und diese werden als abgelehnt gezählt. Das wird höchstens einmal pro Minute gesagt, denn ein Tag, das die Datenbank nicht halten kann, wird bei jeder Abfrage abgelehnt.

Eine Datenbank, die HotLoop gar nicht hineinlässt (falsches Passwort, keine Einfügerechte, der Tabelle fehlt eine Spalte), ist **nicht erreichbar**, nie „lehnt ab“. Die Messungen warten, und sobald jemand es behebt, kommen sie an. Aufgegeben wird nur bei einer Ablehnung, die die Messungen selbst betrifft.

Jeder Schritt steht im Systemprotokoll, unter dem Betreff `historian/<id>`:

```
warning  Historian target plant-pg (Plant historian) is down: dial tcp 10.20.0.9:5432: connect: connection refused.
         Readings wait in memory, up to 50000 of them; past that they're sent from HotLoop's own history when it's back.
info     Historian target plant-pg is back after 41m12s down. What waited in memory goes first.
warning  Historian target plant-pg couldn't keep up, and its queue dropped readings taken between
         2026-10-03T10:12:40Z and 2026-10-03T10:43:19Z (182211 readings dropped since HotLoop started).
         They go out from HotLoop's own history next.
info     Historian target plant-pg caught up: 182211 readings taken between 2026-10-03T10:12:40Z and
         2026-10-03T10:43:19Z went out from HotLoop's own history.
```

Die Karte in den Einstellungen zeigt dasselbe live: den Zustand (`writing`, `catching up`, `down`, `off`), warum es ausgefallen ist, wie viel wartet und was noch geschuldet wird.

Das Nachholen bleibt eine Minute hinter der neuesten geschuldeten Messung zurück und wartet darauf, dass der eingebaute Historian mitkommt, denn eine Messung, die noch in dieser Warteschlange ist, steht noch nicht in der Datenbank. Darüber hinauszulesen würde sie für immer überspringen.

## Ein Ziel abschalten, ändern oder entfernen

Ausgeschaltet bekommt ein Ziel nichts und ihm wird für die Zeit des Ausschaltens nichts geschuldet. Was ihm schon geschuldet wurde, bleibt geschuldet. Eine Änderung (neues Passwort, neue Adresse) startet es mit den neuen Einstellungen neu, und was ihm geschuldet wurde, bleibt geschuldet. Beim Entfernen wird vergessen, was ihm geschuldet wurde. Was es schon enthält, bleibt in seiner Datenbank.

Nur das HotLoop, das die Oberfläche bedient, schreibt in Ziele. Ein `--mcp-stdio`-Helfer daneben tut das nicht, sonst ginge alles doppelt hinaus.

## PostgreSQL und TimescaleDB

```json
{"id":"plant-pg","name":"Plant historian","kind":"postgres","address":"db.plant.local","database":"plant",
 "username":"hotloop","password":"...","useTls":true}
```

- Der Port ist standardmäßig 5432 und die Tabelle `hotloop_history`. Die Tabelle kann ein Schema tragen (`history.hotloop`), das existieren muss. - Hat die Datenbank die TimescaleDB-Erweiterung, ist die Tabelle, die HotLoop anlegt, eine Hypertable auf `ts`. Schlägt das fehl, bleibt die Tabelle einfach, sie nimmt trotzdem jede Messung an, und das Systemprotokoll sagt warum. - Das Login muss sich verbinden, beim ersten Mal die Tabelle anlegen (oder Sie legen sie mit den sechs Spalten oben an) und darin einfügen. Nichts weiter. Ein Login, das die Tabelle lesen, aber nicht darin einfügen kann, ist ein Ziel, das ausgefallen ist, und keines, das Messungen ablehnt. - `useTls` prüft das Zertifikat des Servers (`sslmode=verify-full`). `insecureSkipVerify` verschlüsselt, ohne es zu prüfen (`sslmode=require`). Ohne `useTls` ist die Verbindung nicht verschlüsselt (`sslmode=disable`). - NaN und die Unendlichkeiten gehen so hinein, wie sie sind: `double precision` hält sie. - Statements werden nicht vorbereitet, ein PgBouncer im Transaktionsmodus vor der Datenbank ist also in Ordnung.

Die Tabelle, falls Sie sie lieber selbst anlegen:

```sql
CREATE TABLE hotloop_history (
    ts         timestamptz      NOT NULL,
    device_id  text             NOT NULL,
    tag_name   text             NOT NULL,
    value      double precision,
    string_val text,
    quality    text             NOT NULL,
    PRIMARY KEY (device_id, tag_name, ts)
);
```

## Microsoft SQL Server

```json
{"id":"plant-sql","name":"Plant historian","kind":"sqlserver","address":"sql.plant.local","database":"plant",
 "username":"hotloop","password":"...","useTls":true}
```

- Der Port ist standardmäßig 1433 und die Tabelle `hotloop_history` im Schema `dbo`. Ein vorangestelltes Schema (`history.hotloop`) wird wie angegeben verwendet und muss existieren. - Die Datenbank muss existieren. HotLoop legt die Tabelle an, nicht die Datenbank. - Die Tabelle, die HotLoop anlegt, hat `ts` als `datetime2(6)`, die Namen als `nvarchar`, `value` als `float`, `string_val` als `nvarchar(max)` und den Primärschlüssel `(device_id, tag_name, ts)`. Dieser Schlüssel ist der Grund, warum ein Tag-Name höchstens 380 Zeichen haben kann, und ein längerer wird als Messung abgelehnt und das wird gesagt: Ein gruppierter Schlüssel darf 900 Bytes haben. - Das Login muss sich verbinden, beim ersten Mal die Tabelle anlegen (oder Sie legen sie mit diesen sechs Spalten an) und darin einfügen. Ein Login, das die Tabelle lesen, aber nicht einfügen kann, ist ein Ziel, das ausgefallen ist, und keines, das Messungen ablehnt. - **NaN und die Unendlichkeiten gehen mit ihrer Zeit und Qualität und ohne Zahl hinein.** Das `float` von SQL Server kann sie nicht halten, also ist die Messung da, und `value` ist NULL. - SQL Server verschlüsselt das Login selbst, das Passwort geht also nie im Klartext über die Leitung. `useTls` verschlüsselt auch die Messungen und prüft das Zertifikat des Servers, `insecureSkipVerify` verschlüsselt, ohne es zu prüfen. - Eine Messung, die schon da ist, wird übersprungen, zweimal gesendet ist also eine Zeile.

Die Tabelle, falls Sie sie lieber selbst anlegen:

```sql
CREATE TABLE dbo.hotloop_history (
    ts         datetime2(6)  NOT NULL,
    device_id  nvarchar(64)  NOT NULL,
    tag_name   nvarchar(380) NOT NULL,
    value      float         NULL,
    string_val nvarchar(max) NULL,
    quality    varchar(16)   NOT NULL,
    CONSTRAINT PK_hotloop_history PRIMARY KEY CLUSTERED (device_id, tag_name, ts)
);
```

## MySQL und MariaDB

```json
{"id":"plant-mysql","name":"Plant historian","kind":"mysql","address":"mysql.plant.local","database":"plant",
 "username":"hotloop","password":"...","useTls":true}
```

Eine Art für beide: Sie sprechen dasselbe Protokoll und nehmen hier dieselben Anweisungen, und beide laufen in der Testsuite.

- Der Port ist standardmäßig 3306 und die Tabelle `hotloop_history`. Ein Name mit vorangestellter Datenbank (`other.hotloop`) wird wie angegeben verwendet. Die Datenbank muss existieren, HotLoop legt die Tabelle an, nicht die Datenbank. - Die Tabelle, die HotLoop anlegt, ist InnoDB mit `ts` als `DATETIME(6)` in UTC, `value` als `DOUBLE`, `string_val` als `LONGTEXT` und dem Primärschlüssel `(device_id, tag_name, ts)`. Die Namen sind `utf8mb4_bin`, denn die Tag-Namen von HotLoop unterscheiden Groß- und Kleinschreibung, und die Standard-Kollation der Server tut es nicht: `Temp` und `TEMP` wären ein Schlüssel. Dieser Schlüssel ist der Grund, warum ein Tag-Name höchstens 512 Zeichen haben kann, und ein längerer wird als Messung abgelehnt und das wird gesagt. - **INSERT ist das einzige Recht, das es braucht**, sobald die Tabelle da ist, und beim ersten Mal CREATE, wenn HotLoop sie lieber anlegen soll. Es liest die Tabelle nicht und nutzt kein `ON DUPLICATE KEY UPDATE`, das auch UPDATE verlangen würde: Eine Messung, die schon da ist, ist ein Duplikat auf dem Primärschlüssel, und das wird übersprungen. - **NaN und die Unendlichkeiten gehen mit ihrer Zeit und Qualität und ohne Zahl hinein.** `DOUBLE` kann sie nicht halten, also ist `value` NULL. - Ein Duplikat auf einem anderen Unique-Index, den jemand hinzugefügt hat, ist nicht dieselbe Messung: Es wird abgelehnt und das wird gesagt, wie bei einer Check-Constraint. - `useTls` verschlüsselt und prüft das Zertifikat des Servers, `insecureSkipVerify` verschlüsselt, ohne es zu prüfen. Ohne `useTls` geht das Passwort trotzdem nicht im Klartext über die Leitung (das Standard-Login von MySQL 8 sendet es mit dem Schlüssel des Servers verschlüsselt), aber jemand in der Mitte könnte diesen Schlüssel austauschen, sagen Sie also `useTls` für alles, was nicht auf dem eigenen Draht des Werks liegt.

Die Tabelle, falls Sie sie lieber selbst anlegen:

```sql
CREATE TABLE hotloop_history (
    ts         DATETIME(6)  NOT NULL,
    device_id  VARCHAR(64)  CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL,
    tag_name   VARCHAR(512) CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL,
    value      DOUBLE       NULL,
    string_val LONGTEXT     CHARACTER SET utf8mb4 NULL,
    quality    VARCHAR(16)  NOT NULL,
    PRIMARY KEY (device_id, tag_name, ts)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
```

## InfluxDB 2 und 3

```json
{"id":"plant-influx","name":"Plant historian","kind":"influxdb","address":"influx.plant.local:8086",
 "org":"plant","database":"hotloop","password":"<an API token>","useTls":true}
```

Dasselbe Ziel spricht mit InfluxDB 2 und mit InfluxDB 3, über einfaches HTTP (`/api/v2/write`, Line Protocol, Zeitstempel in Mikrosekunden). Beide antworten darauf, es gibt also keinen Treiber festzulegen und nichts auszuwählen.

- Der Port ist standardmäßig 8086, der von InfluxDB 2. InfluxDB 3 lauscht auf 8181, sofern Sie es nicht geändert haben, geben Sie also den Port an.
- `database` ist der Bucket. `org` ist die Organisation von InfluxDB 2, und InfluxDB 2 verlangt eine: Ohne sie ist jeder Schreibvorgang ein 400, der das sagt, und das Ziel ist mit dieser Meldung nicht erreichbar. InfluxDB 3 kennt keine Organisationen, lassen Sie sie also weg.
- `password` ist das API-Token. Es braucht Schreibrecht auf den Bucket (InfluxDB 2) oder auf die Datenbank (InfluxDB 3). HotLoop legt den Bucket nicht an. Ein fehlender Bucket ist ein 404, also ein nicht erreichbares Ziel, keine abgelehnten Messungen. InfluxDB 3 legt eine Datenbank an, wenn hineingeschrieben wird.
- `table` ist die Messung (Measurement), `hotloop_history`, sofern Sie nichts anderes angeben.
- Eine Messung ist ein Punkt. Gerät und Tag sind Tags, daher ist jeder HotLoop-Tag eine Serie. Die Zahl (`value`) oder der Text (`string_val`) und die Qualität (`quality`) sind Felder. Eine Messung zweimal zu senden überschreibt sie selbst.
- **NaN und die Unendlichkeiten werden mit Zeit und Qualität und ohne Feld `value` geschrieben.** Das Line Protocol kann sie nicht schreiben.
- InfluxDB legt den Typ eines Feldes für immer fest (in 2 je Shard, in 3 je Spalte). Hat schon etwas anderes eine Zahl in `string_val` oder Text in `value` geschrieben, werden die Messungen von HotLoop der anderen Art abgelehnt, gezählt und im Systemprotokoll genannt, und der Rest geht hinein.
- Ein 401 oder 403 (ein Token, das es nicht kennt oder das nicht schreiben darf) ist das nicht erreichbare Ziel, keine Ablehnung: Nichts wird weggeworfen, und die Messungen gehen hinein, sobald das Token stimmt.
- `useTls` schaltet auf `https` um und prüft das Zertifikat; `insecureSkipVerify` prüft es nicht.

### Aus dem Chart

Ein Deployment kann seine InfluxDB benennen, damit sie niemand in den Einstellungen hinzufügen muss. Im Chart ist das `historian.influx`: `address` (Host:Port), `database` (der Bucket), `org` und `existingSecret`, das den API-Token enthält. Es ist standardmäßig an und wartet auf eine Adresse, so wie der Edge-Publisher auf einen Broker wartet. Beim Start legt HotLoop ein Ziel mit dem Namen aus `historian.influx.id` an. Das ist `influxdb`, wenn Sie es nicht ändern. Existiert das Ziel schon, aktualisiert HotLoop es. Was das Chart benennt, Adresse, Bucket, Organisation und Token, gehört dem Chart. Ein Ziel, das jemand in den Einstellungen abgeschaltet hat, bleibt aus. Der Unified-namespace-Starter im EmberNET App Store füllt dies aus. Er nutzt die InfluxDB, die er neben HotLoop und Grafana installiert. So landet die Historie dort, wo Grafana sie liest.

## Kafka-API (Ereignisstrom)

Keine Datenbank: ein Strom. Jede Messung, die der Historian speichert, geht in ein Kafka-Topic und, wenn Sie ein zweites Topic angeben, auch jede Zeile, die HotLoop in sein eigenes Systemprotokoll schreibt (Alarme, Geräte, die ausfallen oder wiederkommen, Konfigurationsänderungen). Es spricht die Kafka-API, also nehmen es Apache Kafka, Redpanda und alles andere, das dieses Protokoll beantwortet. Dieselbe Warteschlange, dasselbe Nachholen aus der eigenen Historie von HotLoop, dasselbe „ein nicht erreichbarer Broker bremst nichts aus“ wie bei jedem anderen Ziel.

```json
{"id":"plant-stream","name":"Plant event stream","kind":"kafka","address":"kafka1.plant.local:9093,kafka2.plant.local:9093",
 "table":"hotloop.tags","username":"hotloop","password":"...","useTls":true,
 "options":{"sasl":"scram-sha-512","caCert":"-----BEGIN CERTIFICATE-----...","eventsTopic":"hotloop.events"}}
```

- `address` ist eine Liste von Brokern, durch Kommas getrennt, Port 9092, sofern nicht angegeben. Einer reicht zum Start: Der Broker sagt, wo die übrigen sind.
- `table` ist das Topic für Messungen (`hotloop.tags`, sofern Sie nichts anderes angeben). `options.eventsTopic` ist das Topic für Ereignisse, `hotloop.events`, wenn Sie das Ziel über das Formular hinzufügen oder es im API-Aufruf weglassen, und leer für keine Ereignisse. Beide dürfen nicht dasselbe Topic sein.
- HotLoop legt die Topics an, wenn sie fehlen, mit den Standard-Partitionen und der Standard-Replikation des Brokers. Ein Login, das sie nicht anlegen kann, ist ein Ziel, das mit dem Grund des Brokers nicht erreichbar ist, legen Sie sie also vorher an, wenn Ihres das nicht kann.
- `options.sasl` ist `scram-sha-512`, `scram-sha-256` oder `plain`, mit `username` und `password`. PLAIN sendet das Passwort unverändert, daher lehnt HotLoop es ohne `useTls` ab. Ein Login, das der Broker abweist, ist **nicht erreichbar**, mit „the broker refused the login“ im Status, nie „lehnt Messungen ab“.
- `useTls` prüft das Zertifikat des Brokers. Wurde es von Ihrer eigenen CA signiert, legen Sie die CA als PEM in `options.caCert` ab. `insecureSkipVerify` verschlüsselt ohne Prüfung.
- Gegenseitiges TLS, Kerberos, OAuth und eine Schema-Registry werden auf dieselbe Weise eingerichtet, in den Abschnitten direkt darunter.

### Anmelden

Alles in dieser Liste steht im selben Formular wie der Rest (Einstellungen, Historian-Ziele) und im selben API-Body. Geheimnisse werden geschrieben und nie zurückgelesen: Die API sagt, welche gespeichert sind (`secretsSet`), und ein bei einem Update weggelassenes Geheimnis bleibt, wie es ist, während `""` es löscht. Sie werden mit dem Schlüssel aus `HOTLOOP_SECRET_KEY_FILE` versiegelt, genau wie das Passwort.

**Gegenseitiges TLS.** Für einen Broker, der von jedem Client ein Zertifikat verlangt (`ssl.client.auth=required`). Legen Sie das Clientzertifikat und jede Kette dahinter als PEM in `options.clientCert` und den Schlüssel in `secrets.clientKey`. Es funktioniert mit oder ohne SASL-Anmeldung darüber und braucht `useTls`. Ein Broker, der ein Zertifikat will und keines bekommt, ist **down**, mit den eigenen Worten des Brokers (`tls: certificate required`).

```json
{"kind":"kafka","address":"kafka.plant.local:9095","useTls":true,
 "options":{"caCert":"-----BEGIN CERTIFICATE-----...","clientCert":"-----BEGIN CERTIFICATE-----..."},
 "secrets":{"clientKey":"-----BEGIN PRIVATE KEY-----..."}}
```

**Kerberos (SASL/GSSAPI).** `options.sasl` ist `gssapi`. `username` ist der Principal, `user` oder `user@REALM`. Geben Sie den Realm in `options.kerberosRealm` an (oder schreiben Sie ihn in den Principal) und den KDC in `options.kerberosKdc`, `host` oder `host:port` (88, wenn nicht angegeben), und HotLoop schreibt die `krb5.conf`; oder fügen Sie eine ganze eigene `krb5.conf` in `options.kerberosConfig` ein, die Vorrang hat. Der Dienstname des Brokers ist `kafka`, sofern `options.kerberosService` nichts anderes sagt, und das Ticket, das HotLoop anfordert, ist `service/broker-host`, mit dem Host genau so, wie der Broker ihn ankündigt. Melden Sie sich mit dem `password` an oder mit einem Keytab in `secrets.keytab` (die Keytab-Datei, base64). Es funktioniert über TLS (`SASL_SSL`) und ohne (`SASL_PLAINTEXT`). Ein KDC, der den Principal abweist, setzt das Ziel auf **down**, mit dem Grund des KDC.

```json
{"kind":"kafka","address":"kafka.plant.local:9093","username":"hotloop","useTls":true,
 "options":{"sasl":"gssapi","kerberosRealm":"PLANT.EXAMPLE","kerberosKdc":"kdc.plant.local"},
 "secrets":{"keytab":"BQIAAAA..."}}
```

**OAuth (SASL/OAUTHBEARER).** `options.sasl` ist `oauthbearer`. HotLoop ist ein Client Ihres Identitätsanbieters (Keycloak, Entra ID, Okta, alles mit dem Client-Credentials-Grant): `username` ist die Client-ID, `options.oauthTokenUrl` der Token-Endpunkt, `secrets.oauthSecret` das Client-Geheimnis und `options.oauthScope` ein optionaler Scope. HotLoop holt ein Token, wenn sich eine Verbindung anmeldet, und behält es, bis es fast abläuft. Es braucht `useTls`, weil ein Bearer-Token für jeden, der es liest, so gut ist wie ein Passwort. Ein Geheimnis, das der Identitätsanbieter abweist, macht das Ziel **down** mit dessen Antwort; ein Token, das der Broker nicht akzeptiert, ist Sache des Brokers.

```json
{"kind":"kafka","address":"kafka.plant.local:9096","username":"hotloop-kafka","useTls":true,
 "options":{"sasl":"oauthbearer","oauthTokenUrl":"https://idp.plant.local/realms/plant/protocol/openid-connect/token"},
 "secrets":{"oauthSecret":"..."}}
```

### Über eine Schema-Registry schreiben

Geben Sie `options.registryUrl` an, und die Datensätze tragen ihr Schema als Nummer, so wie die Serializer von Confluent sie schreiben, sodass Confluents eigene Consumer, ksqlDB, Flink, Spark und kcat sie ohne Code von uns lesen. Es funktioniert mit jeder Registry, die die REST-API von Confluent spricht: Confluent Schema Registry, Apicurio Registry (ihre Adresse `/apis/ccompat/v7`), Karapace, die von Redpanda.

- `options.registryFormat` ist `avro` (der Standard, sobald es eine Registry-URL gibt), `json` (JSON Schema) oder `protobuf`.
- `options.registryUser` und `secrets.registryPassword` sind die Basic-Anmeldung der Registry, falls sie eine hat.
- HotLoop registriert seine Schemas unter `<topic>-value` (der Standard-Subject-Name der Registry), jedes Mal wenn sich das Ziel verbindet. Das Registrieren dessen, was die Registry schon hat, tut nichts. Enthält das Subject ein Schema, mit dem dieses nicht kompatibel ist, ist das Ziel **down** mit den Worten der Registry, statt Datensätze zu schreiben, die niemand lesen kann.
- Mit `https` gelten `caCert` und `insecureSkipVerify` des Ziels auch für die Registry.

Der Wert jedes Datensatzes ist das Wire-Format: Byte `0`, die 4-Byte-Schema-ID aus der Registry (Big Endian), bei Protobuf der Nachrichtenindex `0`, dann die Nutzlast: Avro-Binärformat, Protobuf oder, bei JSON Schema, dasselbe JSON wie oben. Der Schlüssel bleibt `deviceId/tag`. `content-type` sagt `application/avro`, `application/x-protobuf` oder `application/json`.

Die Schemas sagen dasselbe wie das JSON, Feld für Feld. Ein Messwert ist `ts` (`timestamp-micros` in Avro, `ts_micros` in Protobuf, ein Datum-Zeit-String in JSON Schema), `deviceId`, `tag`, `value` (nullable), `text` (nullable), `nonFinite`, `quality` und `unit`; ein Ereignis ist `at`, `severity`, `category`, `subject`, `actor`, `message` und `detail`, das ist das JSON, das die Zeile in Avro und Protobuf als Text trug. Ein Feld wird immer nur hinzugefügt, mit einem Standardwert, sodass eine auf Abwärtskompatibilität eingestellte Registry sie weiter annimmt.

Avro ist der eigene Encoder von HotLoop auf Basis von [hamba/avro](https://github.com/hamba/avro) (MIT); Protobuf wird mit der Wire-Kodierung der Go-Protobuf-Bibliothek geschrieben.

**Was im Topic für Messungen landet.** Ein JSON-Objekt pro Messung, mit dem Schlüssel `deviceId/tag`, damit die Messungen eines Tags auf einer Partition in Reihenfolge bleiben:

```json
{"ts":"2026-10-31T12:00:00.123456Z","deviceId":"press-01","tag":"Zone1_Temp","value":21.5,"quality":"good","unit":"°C"}
{"ts":"2026-10-31T12:00:00Z","deviceId":"press-01","tag":"Program","value":null,"text":"Grade A","quality":"good"}
{"ts":"2026-10-31T12:00:00Z","deviceId":"press-01","tag":"Speed","value":null,"nonFinite":"NaN","quality":"bad"}
```

Eine Zahl ist `value`; Text ist `text` mit `value` null; JSON kann weder NaN noch eine Unendlichkeit tragen, daher geben diese `nonFinite` an (`NaN`, `+Inf`, `-Inf`) und `value` ist null. Dieses Format wird nur um Felder erweitert, nie geändert. Header: `hotloop-type: reading` und `content-type: application/json`. Der Zeitstempel des Datensatzes selbst ist der Zeitpunkt, an dem er erzeugt wurde; die Zeit der Messung ist `ts`.

**Was im Topic für Ereignisse landet.** Ein JSON-Objekt pro Zeile des Systemprotokolls, mit seinem Betreff als Schlüssel (oder seiner Kategorie, wenn es keinen hat), `hotloop-type: event`:

```json
{"at":"2026-10-31T12:00:00.456Z","severity":"warning","category":"alarm","subject":"press-01/Zone1_Temp",
 "actor":"system","message":"Zone 1 is over 250","detail":{"limit":250,"value":251.5}}
```

`detail` ist das JSON, das die Zeile trug, als JSON, oder Text, wenn es kein JSON war. Zeilen über die Historian-Ziele selbst bleiben draußen, sonst würde ein ausgefallener Broker seinen Ausfall an sich selbst melden.

**Es ist mindestens einmal, und Ereignisse sind nach bestem Bemühen.**
- Messungen: Die Zustellung wird von jedem synchronen Replikat bestätigt, und das Nachholen nach einem Ausfall überlappt mit dem, was schon hinausgegangen ist, daher kann eine Messung zweimal ankommen. `deviceId`, `tag` und `ts` bezeichnen ein Duplikat; ein Verbraucher, dem das wichtig ist, verwirft die Wiederholung. Eine Messung, die den Broker nie erreicht, ist geschuldet und wird aus der eigenen Historie von HotLoop gesendet, wie bei einer Datenbank.
- Ereignisse sind der Live-Strom. Es gibt keine Historie, aus der man sie nachholen könnte, daher geht ein Ereignis verloren, das erzeugt wird, während der Broker weg ist oder ein voller Puffer überschritten wird, und der Status des Ziels zählt es (`eventsLost`) und die Karte in den Einstellungen zeigt es.
- Ein Broker, der mitten in einem Schreibvorgang verschwindet, macht das Ziel innerhalb von 25 Sekunden **nicht erreichbar**, und die Messungen dieses Schreibvorgangs sind geschuldet. (franz-go würde sonst ewig auf einen Schreibvorgang warten, von dem es nicht beweisen kann, dass er nicht angekommen ist; HotLoop lässt es aufgeben, weshalb ein Duplikat möglich ist.)
- Eine Messung, die der Broker nie annehmen wird (größer, als eine Nachricht sein darf), wird für sich abgelehnt, gezählt und im Systemprotokoll genannt, und der Rest ihres Stapels geht trotzdem hinaus.

## Azure Event Hubs und Microsoft Fabric

Messwerte an Azure Event Hubs und über seinen benutzerdefinierten Endpunkt an einen Microsoft Fabric Eventstream. Beide antworten auf der Kafka-API an Port 9093. Es sind zwei Typen, `eventhubs` und `fabric`. Alles Obige gilt für sie. Es ist dasselbe JSON auf dem Topic, dieselbe Warteschlange, dasselbe Nachholen, dasselbe Mindestens-einmal. Was sie für Sie erledigen, ist die Anmeldung.

```json
{"id":"cloud","name":"Plant to Azure","kind":"eventhubs",
 "password":"Endpoint=sb://plant.servicebus.windows.net/;SharedAccessKeyName=send;SharedAccessKey=...;EntityPath=press-line"}
```

- Das Passwort ist die **Verbindungszeichenfolge**, die Azure für den Event Hub ausgibt. Sie steht unter Settings, Shared access policies. Bei Fabric ist es der benutzerdefinierte Endpunkt des Eventstreams, Registerkarte Kafka. HotLoop liest den Namespace aus `Endpoint=` und den Hub aus `EntityPath=`, die Zeichenfolge allein ist also ein ganzes Ziel. Geben Sie zusätzlich `address` (`name.servicebus.windows.net`) und `table` (den Hub) an, wenn die Zeichenfolge die des Namespace ist. Sie hat kein `EntityPath`.
- TLS ist an, die Anmeldung ist SASL PLAIN mit dem Benutzer `$ConnectionString`, und der Port ist 9093. Nichts davon lässt sich bei diesen Typen ändern, und `insecureSkipVerify` wird ignoriert.
- **Der Event Hub muss existieren.** Azure legt keinen an, wenn ein Kafka-Client danach fragt, also versucht HotLoop es nicht. Ein Hub, den es nicht gibt, ist das Ziel als nicht erreichbar, mit „there is no event hub named ...“. Es verbindet sich von selbst, sobald der Hub angelegt ist.
- Der Systemlog-Feed (`eventsTopic`) ist aus, sofern Sie ihn nicht über die API auf einen zweiten, von Ihnen angelegten Hub setzen.
- Der Producer verlangt von jedem Replikat eine Bestätigung und verlangt kein idempotentes Schreiben. Ein erneuter Versuch kann doppelt ankommen, was der Stream schon sagt: `deviceId`, `tag` und `ts` benennen es.
- Eine Shared-Access-Richtlinie mit **Send** genügt. Ein Namespace der Stufe Basic hat gar keinen Kafka-Endpunkt (Azures Grenze): Verwenden Sie Standard oder höher.

**Verifiziert:** die Anmeldung, die Verbindungszeichenfolge, der fehlende Hub und der gesamte Ziel-Vertrag (Ausfall, Neustart, hängender Broker, Aufbewahrung). Der Beleg ist ein echter Apache Kafka 4.4.0 mit TLS, der `$ConnectionString`-Anmeldung und abgeschalteter automatischer Topic-Erstellung. **Als Nächstes:** derselbe Vertrag gegen einen Azure-Event-Hubs-Namespace und einen Fabric Eventstream.

## Amazon S3 und S3-kompatible Speicher

Messwerte, die als Objekte in Amazon S3 geschrieben werden, oder in alles, was dessen API spricht. Das sind Garage (der Speicher, den EmberNET selbst betreibt), MinIO, Ceph, Wasabi und Cloudflare R2. Ein Objekt je Batch, zeilenweise getrenntes JSON, eine Messung pro Zeile. Es ist dasselbe JSON, das die Kafka-Art auf ein Topic legt (siehe oben). Was die eine liest, liest also auch die andere. Athena, Fabric, Spark und DuckDB lesen es, wie es liegt.

```json
{"id":"archive","name":"Plant archive","kind":"s3","address":"","database":"plant-archive","table":"hotloop",
 "username":"AKIA...","password":"<secret access key>","options":{"region":"us-east-2"}}
```

- `address` ist der Endpunkt. Leer heißt Amazon S3 in `options.region` (`s3.us-east-2.amazonaws.com`, über TLS). Ein eigener Speicher ist `host:port`, mit `useTls` an oder aus, je nach Einrichtung. Die Endpunkte von Amazon werden mit dem Bucket im Hostnamen angesprochen. Jeder andere Endpunkt hat ihn im Pfad, was Garage und MinIO wollen.
- `database` ist der Bucket und `table` der Ordner darin (`hotloop`, sofern Sie nichts anderes angeben). Der Bucket muss existieren: HotLoop legt keinen an.
- `username` ist die Zugriffsschlüssel-ID und `password` der geheime Zugriffsschlüssel. Der Schlüssel braucht `s3:PutObject` und `s3:ListBucket` (HotLoop sieht beim Verbinden in den Bucket und schreibt).
- `options.region` ist die Region, für die die Anfrage signiert wird, `us-east-1`, sofern Sie nichts anderes angeben. Garage antwortet nur auf die, mit der es eingerichtet wurde, und sagt das.
- Die CA eines Speichers mit eigenem Zertifikat kommt in `options.caCert`, wie bei Kafka.

**Wie die Schlüssel aussehen:** `hotloop/dt=2026-12-06/hh=14/20261206T143000.123456Z-1a2b3c4d.jsonl`. Ordner und Stunde sind die der ersten Messung im Batch (UTC). Der Schluss besteht aus acht Hexziffern des Hashs des Batches selbst. Derselbe zweimal gesendete Batch ergibt denselben Schlüssel und ersetzt sich selbst. Das Nachholen nach einem Ausfall überlappt mit dem, was live hinausging. Ein Batch, der sich nur überlappt, ist ein anderes Objekt. Der Stream ist also mindestens-einmal, wie der der Kafka-Art. `deviceId`, `tag` und `ts` benennen ein Duplikat. Die Ordner `dt=` und `hh=` sind das, was Athena und Spark als Partitionen lesen.

Ein falscher Schlüssel ist das Ziel als nicht erreichbar. Ebenso ein falsches Geheimnis, eine falsche Region und ein Bucket, den es nicht gibt. Der Status zeigt, was S3 gesagt hat. In HotLoop steckt kein Amazon-SDK. HotLoop signiert die Anfragen selbst mit Signature Version 4. Der Test misst den Signierer an Amazons eigenen durchgerechneten Beispielen.

**Verifiziert:** der gesamte Ziel-Vertrag (Ausfall, Neustart, hängender Speicher, Aufbewahrung), die Ablehnungen bei Anmeldung und Region und jedes zurückgelesene Objekt. Der Beleg ist Garage 2.4.1. Der Signierer wird an zwei Beispielen aus Amazons Dokumentation geprüft. **Als Nächstes:** derselbe Vertrag gegen Amazon S3 selbst.

HotLoop spricht die Kafka-API über [franz-go](https://github.com/twmb/franz-go) (BSD-3-Clause), mit dessen Kerberos-Paket auf [gokrb5](https://github.com/jcmturner/gokrb5) (permissiv lizenziert) und golang.org/x/oauth2 (BSD-3-Clause) für das OAuth-Token, alles in `NOTICE` aufgeführt. Es hat dem Binary etwa 5 MiB hinzugefügt.

## Womit es getestet wurde

Jede Art von Ziel wurde gegen die echte Datenbank oder den echten Broker ausgeführt, durch einen Ausfall, der wirklich getrennt und wiederhergestellt wurde: Das Ziel enthält am Ende genau das, was HotLoop enthält, ein Neustart während des Ausfalls holt beim nächsten Start nach, und ein Ziel, das hängt, hält weder das Abfragen noch den eingebauten Historian auf.
