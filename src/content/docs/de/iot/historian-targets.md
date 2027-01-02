---
title: "Historian-Ziele"
description: "Schreiben Sie jede Messung, die HotLoop speichert, zusätzlich in die PostgreSQL, TimescaleDB, SQL Server, InfluxDB, MySQL oder MariaDB des Werks."
---

Ihr Werk hat schon eine Datenbank. Die IT sichert sie, patcht sie, richtet Power BI darauf und steht in einem Audit dafür ein. HotLoop hält auch seinen eigenen Verlauf, und der bleibt. Niemand sollte eine zweite Datenbank übernehmen müssen, um einen Trend zu bekommen, also schreibt HotLoop den Verlauf auch in Ihre hinaus.

Jeder Messwert, den der eingebaute Historian behält, geht an jedes Ziel. Es sind dieselben Messwerte, nach demselben Totband, mit derselben Qualität. Ein Trend aus dem Ziel und einer in HotLoop stimmen überein, denn es sind dieselben Zeilen.

Ziele gibt es in HotLoop IoT, Edge und Gateway. Das Relay hat keinen eigenen Verlauf, von dem aus es ein Ziel nachholen könnte. Seine ganze Aufgabe ist, Messwerte zu einem Gateway zu bringen, das sie überallhin schreiben kann.

HotLoop schreibt in diese Datenbanken:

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

Gehen Sie zu **Einstellungen, Historian-Ziele, Ziel hinzufügen**, oder rufen Sie `POST /api/historian/targets` auf (siehe [die HTTP-API](/de/iot/api/#historian-ziele)). Nur ein Administrator kann eines hinzufügen. Ein Ziel ist ein Ort, an den Werksdaten gehen, und darüber zu entscheiden ist die Entscheidung eines Administrators. Alle, die die Einstellungen lesen können, sehen die Ziele und wie es jedem geht.

Ein Ziel ist eine Art, eine Adresse (`host` oder `host:port`), eine Datenbank, eine Tabelle und ein Login. HotLoop versiegelt das Passwort mit demselben Schlüssel wie die Zugangsdaten der Geräte (`HOTLOOP_SECRET_KEY_FILE`, siehe [Sicherungen und Wiederherstellung](/de/iot/backup/)). Die API gibt es nie zurück. Ohne Schlüssel wird ein Ziel mit Passwort abgelehnt. Ein Datenbank-Login im Klartext in einer Sicherung ist genau das, was dieser Schlüssel verhindern soll.

HotLoop legt die Tabelle an, wenn sie nicht da ist. Angenommen, die Tabelle ist da und HotLoop hat sie nicht angelegt, sodass ihr die sechs Spalten unten fehlen. Dann ist das Ziel ausgefallen und nennt die fehlenden Spalten. Das schlägt, jeden Messwert einzeln abzulehnen.

## Prüfen, was in der Tabelle des Ziels ankommt

Die Tabelle hat dieselben sechs Spalten wie der eigene Verlauf von HotLoop, sodass eine Abfrage, die für den einen geschrieben ist, den anderen liest:

| Spalte | <span class="sr-only">Details</span> |
|---|---|
| `ts` | Wann die Messung aufgenommen wurde, UTC, auf die Mikrosekunde |
| `device_id` | Das Gerät |
| `tag_name` | Der Tag |
| `value` | Die Zahl, oder leer bei einer Textmessung |
| `string_val` | Der Text, oder leer bei einer Zahl |
| `quality` | `good`, `bad` oder `uncertain` |

Der Primärschlüssel ist `(device_id, tag_name, ts)`. Gerät und Tag stehen zuerst, weil ein Trend ein Tag über die Zeit abfragt. Der Schlüssel ist auch der Grund, warum es harmlos ist, einen Messwert zweimal zu senden: Es ist eine Zeile. Das Nachholen unten stützt sich darauf.

## Was mit den Messwerten passiert, wenn ein Ziel ausfällt

Hier steht genau, was passiert, wenn ein Ziel ausgefallen ist, denn das ist der Teil, auf den es ankommt.

**Das Abfragen wartet nie auf ein Ziel.** Messwerte gehen über eine Warteschlange im Speicher an ein Ziel, bemessen wie die des eingebauten Historians (`HOTLOOP_HISTORIAN_QUEUE_SIZE`). Einen Messwert zu übergeben blockiert nie. Eine volle Warteschlange wirft ihren ältesten Messwert weg, um Platz zu machen. Der eingebaute Historian folgt derselben Regel aus demselben Grund. Eine unbegrenzte Warteschlange auf einem Pod mit Speicherlimit endet in einem OOM-Kill. Sie verlieren den Rückstand, die Live-Daten und den Prozess. Ein Ziel hinter einer Firewall, die jedes Paket verschluckt, ist darauf getestet, nichts aufzuhalten. Das Abfragen, der eingebaute Historian und ein Herunterfahren laufen weiter.

**Es holt nach, wenn es wieder da ist.** Was in der Warteschlange wartete, geht zuerst. Dann kommen die Messwerte, die die Warteschlange verwerfen musste, aus dem eigenen Verlauf von HotLoop, der jeden davon enthält. Sie bemessen keine zweite Kopie auf der Platte und füllen keine. Das Nachholen funktioniert so lange, wie HotLoop seinen Verlauf behält (`HOTLOOP_HISTORIAN_RETENTION_DAYS`, standardmäßig 90 Tage).

**Ein Neustart mittendrin vergisst nichts.** Was einem Ziel geschuldet wird, ist ein Zeitbereich, der in seiner Zeile steht. Es ist kein Haufen Messwerte im Speicher. Ein sauberes Beenden schreibt genau auf, was geschuldet wird. Ein Absturz kann das nicht, also schreibt HotLoop auf, wo die Schwierigkeit begann, mit offenem Ende. Das tut es in dem Moment, in dem ein Ziel ausfällt oder anfängt zu verwerfen. Der nächste Start sendet alles ab dort.

**Es sagt laut, was es nicht senden kann.** Zwei Dinge lassen sich nicht nachholen, und beide gehen ins Systemprotokoll, mit Anzahl und Zeitpunkt:

- Messwerte, die bei der Rückkehr des Ziels älter sind als die eigene Aufbewahrung von HotLoop. Sie sind auch aus HotLoop verschwunden, und das Protokoll nennt den genauen Bereich.
- Messwerte, die die Datenbank des Ziels glatt ablehnt. Ein Beispiel ist ein Wert, den ihre Spalte nicht halten kann, oder eine Check-Constraint, die jemand auf die Tabelle gelegt hat. HotLoop teilt den Stapel, bis es die Messwerte findet, die die Datenbank nicht annimmt. Ein schlechter Messwert hält nie den Rest auf, und HotLoop zählt diese als abgelehnt. Es sagt das höchstens einmal pro Minute, denn ein Tag, das die Datenbank nicht halten kann, wird bei jeder Abfrage abgelehnt.

Eine Datenbank, die HotLoop gar nicht hineinlässt, ist **ausgefallen** und nie „lehnt ab“. Das umfasst ein falsches Passwort, fehlende Einfügerechte und eine Tabelle, der eine Spalte fehlt. Die Messwerte warten, und in dem Moment, in dem es jemand behebt, kommen sie an. HotLoop gibt einen Messwert nur auf, wenn die Ablehnung den Messwert selbst betrifft.

Eine Datenbank, die die Verbindung annimmt und nie antwortet, ist ebenfalls **ausgefallen**, und HotLoop hält darauf höchstens drei wartende Versuche. Der Status sagt warum, und der nächste Versuch beginnt in dem Moment, in dem einer der drei endet. Eine Werksbox mit einer Datenbank, die einen Tag lang hängt, hält stetig drei offene Verbindungen und keinen wachsenden Haufen.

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

Die Karte in den Einstellungen zeigt dasselbe live. Sie zeigt den Zustand (`writing`, `catching up`, `down`, `off`) und warum es ausgefallen ist. Sie zeigt, wie viel wartet und was noch geschuldet wird.

Das Nachholen bleibt eine Minute hinter dem neuesten geschuldeten Messwert zurück. Es wartet auch darauf, dass der eingebaute Historian mitkommt. Ein Messwert, der noch in dieser Warteschlange ist, steht noch nicht in der Datenbank. Darüber hinauszulesen würde ihn für immer überspringen.

## Ein Ziel abschalten, ändern oder entfernen

Ausgeschaltet bekommt ein Ziel nichts, und ihm wird für die Zeit des Ausschaltens nichts geschuldet. Was ihm schon geschuldet wurde, bleibt geschuldet. Eine Änderung (ein neues Passwort, eine neue Adresse) startet das Ziel mit den neuen Einstellungen neu. Was ihm geschuldet wurde, bleibt geschuldet. Beim Entfernen eines Ziels wird vergessen, was ihm geschuldet wurde, und was es schon enthält, bleibt in seiner Datenbank.

Nur das HotLoop, das die Oberfläche bedient, schreibt in Ziele. Ein `--mcp-stdio`-Helfer, der daneben läuft, tut das nicht, denn sonst ginge alles doppelt hinaus.

## PostgreSQL und TimescaleDB

```json
{"id":"plant-pg","name":"Plant historian","kind":"postgres","address":"db.plant.local","database":"plant",
 "username":"hotloop","password":"...","useTls":true}
```

- Der Port ist standardmäßig 5432 und die Tabelle `hotloop_history`. Die Tabelle kann ein Schema tragen (`history.hotloop`), das existieren muss.
- Hat die Datenbank die TimescaleDB-Erweiterung, ist die Tabelle, die HotLoop anlegt, eine Hypertable auf `ts`. Schlägt das fehl, bleibt die Tabelle einfach und nimmt trotzdem jeden Messwert an, und das Systemprotokoll sagt warum.
- Das Login muss sich verbinden, beim ersten Mal die Tabelle anlegen und darin einfügen. Sie können die Tabelle selbst mit den sechs Spalten oben anlegen. Mehr braucht das Login nicht. Ein Login, das die Tabelle lesen, aber nicht darin einfügen kann, ist ein Ziel, das ausgefallen ist. Es ist keines, das Messwerte ablehnt.
- `useTls` prüft das Zertifikat des Servers (`sslmode=verify-full`), während `insecureSkipVerify` verschlüsselt, ohne es zu prüfen (`sslmode=require`). Ohne `useTls` ist die Verbindung nicht verschlüsselt (`sslmode=disable`).
- NaN und die Unendlichkeiten gehen so hinein, wie sie sind, denn `double precision` hält sie.
- Statements werden nicht vorbereitet, ein PgBouncer im Transaktionsmodus vor der Datenbank ist also in Ordnung.

Hier ist die Tabelle, falls Sie sie lieber selbst anlegen:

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

- Der Port ist standardmäßig 1433 und die Tabelle `hotloop_history` im Schema `dbo`. Ein vorangestelltes Schema (`history.hotloop`) wird wie angegeben verwendet und muss existieren.
- Die Datenbank muss existieren, denn HotLoop legt die Tabelle an und nicht die Datenbank.
- Die Tabelle, die HotLoop anlegt, hat `ts` als `datetime2(6)` und die Namen als `nvarchar`. Sie hat `value` als `float` und `string_val` als `nvarchar(max)`. Der Primärschlüssel ist `(device_id, tag_name, ts)`. Dieser Schlüssel ist der Grund, warum ein Tag-Name höchstens 380 Zeichen haben kann. HotLoop lehnt einen längeren als Messwert ab und sagt das, denn ein gruppierter Schlüssel darf 900 Bytes haben.
- Das Login muss sich verbinden, beim ersten Mal die Tabelle anlegen und darin einfügen. Sie können die Tabelle selbst mit diesen sechs Spalten anlegen. Ein Login, das die Tabelle lesen, aber nicht einfügen kann, ist ein Ziel, das ausgefallen ist. Es ist keines, das Messwerte ablehnt.
- **NaN und die Unendlichkeiten gehen mit ihrer Zeit und Qualität und ohne Zahl hinein.** Das `float` von SQL Server kann sie nicht halten, also ist der Messwert da, und `value` ist NULL.
- SQL Server verschlüsselt das Login selbst, das Passwort geht also nie im Klartext über die Leitung. `useTls` verschlüsselt auch die Messwerte und prüft das Zertifikat des Servers. `insecureSkipVerify` verschlüsselt, ohne es zu prüfen.
- Ein Messwert, der schon da ist, wird übersprungen, zweimal gesendet ist also eine Zeile.

Hier ist die Tabelle, falls Sie sie lieber selbst anlegen:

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

Eine Art deckt beide ab. Sie sprechen dasselbe Protokoll und nehmen hier dieselben Statements an, und beide laufen in der Testsuite.

- Der Port ist standardmäßig 3306 und die Tabelle `hotloop_history`. Ein Name mit vorangestellter Datenbank (`other.hotloop`) wird wie angegeben verwendet. Die Datenbank muss existieren, denn HotLoop legt die Tabelle an und nicht die Datenbank.
- Die Tabelle, die HotLoop anlegt, ist InnoDB. Ihr `ts` ist `DATETIME(6)` in UTC, ihr `value` ist `DOUBLE` und ihr `string_val` ist `LONGTEXT`. Der Primärschlüssel ist `(device_id, tag_name, ts)`. Die Namen sind `utf8mb4_bin`. Die Tag-Namen von HotLoop unterscheiden Groß- und Kleinschreibung, und die Standard-Kollation der Server tut es nicht, also wären `Temp` und `TEMP` ein Schlüssel. Dieser Schlüssel ist der Grund, warum ein Tag-Name höchstens 512 Zeichen haben kann. HotLoop lehnt einen längeren als Messwert ab und sagt das.
- **INSERT ist das einzige Recht, das es braucht**, sobald die Tabelle da ist. Fügen Sie CREATE beim ersten Mal hinzu, wenn HotLoop die Tabelle lieber anlegen soll. HotLoop liest die Tabelle nicht und nutzt kein `ON DUPLICATE KEY UPDATE`, das auch UPDATE verlangen würde. Ein Messwert, der schon da ist, ist ein Duplikat auf dem Primärschlüssel, und HotLoop überspringt ihn.
- **NaN und die Unendlichkeiten gehen mit ihrer Zeit und Qualität und ohne Zahl hinein.** `DOUBLE` kann sie nicht halten, also ist `value` NULL.
- Ein Duplikat auf einem anderen Unique-Index, den jemand hinzugefügt hat, ist nicht derselbe Messwert. HotLoop lehnt ihn ab und sagt das, wie bei einer Check-Constraint.
- `useTls` verschlüsselt und prüft das Zertifikat des Servers, während `insecureSkipVerify` verschlüsselt, ohne es zu prüfen. Ohne `useTls` geht das Passwort trotzdem nicht im Klartext über die Leitung. Das Standard-Login von MySQL 8 sendet es mit dem Schlüssel des Servers verschlüsselt. Jemand in der Mitte kann diesen Schlüssel aber austauschen. Sagen Sie `useTls` für alles, was nicht auf dem eigenen Draht des Werks liegt.

Hier ist die Tabelle, falls Sie sie lieber selbst anlegen:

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

Ein Ziel spricht mit InfluxDB 2 und InfluxDB 3, über einfaches HTTP (`/api/v2/write`, Line Protocol, Zeitstempel in Mikrosekunden). Beide antworten darauf, also gibt es keinen Treiber festzulegen und nichts zu wählen.

- Der Port ist standardmäßig 8086, der von InfluxDB 2. InfluxDB 3 lauscht auf 8181, sofern Sie das nicht geändert haben, geben Sie also den Port an.
- `database` ist der Bucket. `org` ist die Organisation von InfluxDB 2, und InfluxDB 2 will eine. Ohne sie ist jeder Schreibzugriff ein 400, der das sagt, und das Ziel ist mit dieser Meldung ausgefallen. InfluxDB 3 hat keine Organisationen, lassen Sie sie also weg.
- `password` ist das API-Token, und es braucht Schreibrecht auf den Bucket (InfluxDB 2) oder die Datenbank (InfluxDB 3). HotLoop legt den Bucket nicht an. Ein Bucket, der nicht da ist, ist ein 404, das heißt Ziel ausgefallen und keine abgelehnten Messwerte. InfluxDB 3 legt eine Datenbank an, wenn hineingeschrieben wird.
- `table` ist das Measurement, `hotloop_history`, sofern Sie nichts anderes sagen.
- Ein Messwert ist ein Punkt. Das Gerät und das Tag sind Tags, jedes HotLoop-Tag ist also eine Serie. Die Zahl (`value`) oder der Text (`string_val`) und die Qualität (`quality`) sind Felder. Einen Messwert zweimal zu senden überschreibt sich selbst.
- **NaN und die Unendlichkeiten gehen mit ihrer Zeit und Qualität und ohne `value`-Feld hinein.** Das Line Protocol kann sie nicht schreiben.
- InfluxDB hält den Typ eines Feldes für immer (pro Shard in 2, pro Spalte in 3). Angenommen, etwas anderes hat schon eine Zahl in `string_val` oder Text in `value` geschrieben. Die Messwerte der anderen Art von HotLoop werden dann abgelehnt, gezählt und im Systemprotokoll benannt. Der Rest geht hinein.
- Ein 401 oder 403 ist ein ausgefallenes Ziel und keine Ablehnung. Es bedeutet ein Token, das HotLoop nicht kennt, oder eines, das nicht schreiben kann. HotLoop wirft nichts weg, und die Messwerte gehen hinein, sobald das Token stimmt.
- `useTls` schaltet auf `https` um und prüft das Zertifikat, und `insecureSkipVerify` prüft es nicht.

### Aus dem Chart

Eine Bereitstellung kann ihr InfluxDB benennen, damit niemand es in den Einstellungen hinzufügen muss. Im Chart ist das `historian.influx`: `address` (host:port), `database` (der Bucket), `org` und `existingSecret`, das das API-Token hält. Es ist standardmäßig an und wartet auf eine Adresse, so wie der Edge-Publisher auf einen Broker wartet. Beim Start legt HotLoop ein Ziel an, das `historian.influx.id` benennt. Das ist `influxdb`, sofern Sie es nicht ändern. Ist das Ziel schon da, aktualisiert HotLoop es.

Das Chart besitzt, was es benennt: die Adresse, den Bucket, die Organisation und das Token. Ein Ziel, das jemand in den Einstellungen abgeschaltet hat, bleibt aus. Der Starter Unified namespace des EmberNET App Store füllt das aus. Er nutzt das InfluxDB, das er neben HotLoop und Grafana installiert, damit der Verlauf dort landet, wo Grafana liest.

## Kafka-API (Ereignisstrom)

Ein Kafka-Ziel ist ein Stream und keine Datenbank. Jeder Messwert, den der Historian behält, geht an ein Kafka-Topic. Geben Sie ihm ein zweites Topic, und jede Zeile, die HotLoop in sein eigenes Systemprotokoll schreibt, geht auch dorthin. Das umfasst Alarme, Geräte, die hoch- und herunterfahren, und Konfigurationsänderungen. Es spricht die Kafka-API, also nehmen Apache Kafka, Redpanda und alles andere, das dieses Protokoll beantwortet, es an. Es nutzt dieselbe Warteschlange und dasselbe Nachholen aus dem eigenen Verlauf von HotLoop wie jedes andere Ziel. Es gibt auch dasselbe Versprechen: Ein Broker, der ausgefallen ist, bremst nichts.

```json
{"id":"plant-stream","name":"Plant event stream","kind":"kafka","address":"kafka1.plant.local:9093,kafka2.plant.local:9093",
 "table":"hotloop.tags","username":"hotloop","password":"...","useTls":true,
 "options":{"sasl":"scram-sha-512","caCert":"-----BEGIN CERTIFICATE-----...","eventsTopic":"hotloop.events"}}
```

- `address` ist eine Liste von Brokern, durch Kommas getrennt, Port 9092, sofern nicht angegeben. Einer genügt zum Start, denn der Broker sagt, wo der Rest ist.
- `table` ist das Topic für Messwerte (`hotloop.tags`, sofern Sie nichts anderes sagen). `options.eventsTopic` ist das Topic für Ereignisse. Es ist `hotloop.events`, wenn Sie das Ziel über das Formular anlegen oder es im API-Aufruf weglassen. Es ist leer für keine Ereignisse. Die beiden dürfen nicht dasselbe Topic sein.
- HotLoop legt die Topics an, wenn sie nicht da sind, mit den eigenen Standard-Partitionen und der Replikation des Brokers. Ein Login, das sie nicht anlegen kann, ist ein Ziel, das mit dem Grund des Brokers ausgefallen ist. Legen Sie die Topics zuerst an, wenn Ihres es nicht kann.
- `options.sasl` ist `scram-sha-512`, `scram-sha-256` oder `plain`, mit `username` und `password`. PLAIN sendet das Passwort, wie es ist, also lehnt HotLoop es ohne `useTls` ab. Ein Login, das der Broker abweist, ist **ausgefallen**, mit „the broker refused the login“ im Status. Es ist nie „Messwerte abgelehnt“.
- `useTls` prüft das Zertifikat des Brokers, und ein Zertifikat Ihrer eigenen CA kommt als PEM in `options.caCert`. `insecureSkipVerify` verschlüsselt, ohne zu prüfen.
- Mutual TLS, Kerberos, OAuth und eine Schema-Registry werden auf dieselbe Weise eingerichtet, in den Abschnitten unten.

### Anmelden

Alles hier steht auf demselben Formular wie der Rest (Einstellungen, Historian-Ziele) und im selben API-Body. HotLoop schreibt Geheimnisse und liest sie nie zurück, und die API sagt, welche gespeichert sind (`secretsSet`). Ein Geheimnis, das in einem Update fehlt, bleibt, wie es ist, und `""` löscht es. HotLoop versiegelt sie mit dem Schlüssel in `HOTLOOP_SECRET_KEY_FILE`, genau wie das Passwort.

**Mutual TLS.** Nutzen Sie es für einen Broker, der von jedem Client ein Zertifikat verlangt (`ssl.client.auth=required`). Legen Sie das Client-Zertifikat und jede Kette dahinter als PEM in `options.clientCert`. Legen Sie seinen Schlüssel in `secrets.clientKey`. Es funktioniert mit oder ohne SASL-Login obendrauf und braucht `useTls`. Ein Broker, der ein Zertifikat will und keines bekommt, ist **ausgefallen**, mit seinen eigenen Worten (`tls: certificate required`).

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

**OAuth (SASL/OAUTHBEARER).** Setzen Sie `options.sasl` auf `oauthbearer`. HotLoop ist ein Client Ihres Identitätsanbieters, und alles mit dem Client-Credentials-Grant funktioniert (Keycloak, Entra ID, Okta). `username` ist die Client-ID und `options.oauthTokenUrl` ist der Token-Endpunkt. `secrets.oauthSecret` ist das Client-Geheimnis, und `options.oauthScope` ist ein optionaler Scope. HotLoop holt ein Token, wenn sich eine Verbindung anmeldet, und behält es, bis es fast endet. Es braucht `useTls`, denn ein Bearer-Token ist für jeden, der es liest, so gut wie ein Passwort. Ein Geheimnis, das der Identitätsanbieter abweist, ist **ausgefallen**, mit seiner Antwort. Ein Token, das der Broker nicht akzeptiert, ist Sache des Brokers.

```json
{"kind":"kafka","address":"kafka.plant.local:9096","username":"hotloop-kafka","useTls":true,
 "options":{"sasl":"oauthbearer","oauthTokenUrl":"https://idp.plant.local/realms/plant/protocol/openid-connect/token"},
 "secrets":{"oauthSecret":"..."}}
```

### Über eine Schema-Registry schreiben

Geben Sie `options.registryUrl` an, und die Datensätze tragen ihr Schema als Nummer, so wie die Serializer von Confluent sie schreiben, sodass Confluents eigene Consumer, ksqlDB, Flink, Spark und kcat sie ohne Code von uns lesen. Es funktioniert mit jeder Registry, die die REST-API von Confluent spricht: Confluent Schema Registry, Apicurio Registry (ihre Adresse `/apis/ccompat/v7`), Karapace, die von Redpanda.

- `options.registryFormat` ist `avro` (der Standard, sobald es eine Registry-URL gibt), `json` (JSON Schema) oder `protobuf`.
- `options.registryUser` und `secrets.registryPassword` sind das Basic-Login der Registry, wenn sie eines hat.
- HotLoop registriert seine Schemas unter `<topic>-value` (die Standardbenennung der Registry für Subjects), jedes Mal, wenn sich das Ziel verbindet. Zu registrieren, was die Registry schon hält, tut nichts. Hält das Subject ein Schema, mit dem dieses kollidiert, ist das Ziel **ausgefallen**, mit den Worten der Registry. Es schreibt keine Datensätze, die niemand lesen kann.
- Mit `https` gelten `caCert` und `insecureSkipVerify` des Ziels auch für die Registry.

Der Wert jedes Datensatzes ist das Wire-Format: Byte `0`, die 4-Byte-Schema-ID aus der Registry (Big Endian), bei Protobuf der Nachrichtenindex `0`, dann die Nutzlast: Avro-Binärformat, Protobuf oder, bei JSON Schema, dasselbe JSON wie oben. Der Schlüssel bleibt `deviceId/tag`. `content-type` sagt `application/avro`, `application/x-protobuf` oder `application/json`.

Die Schemas sagen dasselbe wie das JSON, Feld für Feld. Ein Messwert ist `ts` (`timestamp-micros` in Avro, `ts_micros` in Protobuf, ein Datum-Zeit-String in JSON Schema), `deviceId`, `tag`, `value` (nullable), `text` (nullable), `nonFinite`, `quality` und `unit`; ein Ereignis ist `at`, `severity`, `category`, `subject`, `actor`, `message` und `detail`, das ist das JSON, das die Zeile in Avro und Protobuf als Text trug. Ein Feld wird immer nur hinzugefügt, mit einem Standardwert, sodass eine auf Abwärtskompatibilität eingestellte Registry sie weiter annimmt.

Avro ist der eigene Encoder von HotLoop auf Basis von [hamba/avro](https://github.com/hamba/avro) (MIT); Protobuf wird mit der Wire-Kodierung der Go-Protobuf-Bibliothek geschrieben.

**Was auf dem Messwert-Topic landet.** HotLoop schreibt ein JSON-Objekt pro Messwert. Der Schlüssel ist `deviceId/tag`, sodass die Messwerte eines Tags in einer Partition in Reihenfolge bleiben:

```json
{"ts":"2026-10-31T12:00:00.123456Z","deviceId":"press-01","tag":"Zone1_Temp","value":21.5,"quality":"good","unit":"°C"}
{"ts":"2026-10-31T12:00:00Z","deviceId":"press-01","tag":"Program","value":null,"text":"Grade A","quality":"good"}
{"ts":"2026-10-31T12:00:00Z","deviceId":"press-01","tag":"Speed","value":null,"nonFinite":"NaN","quality":"bad"}
```

Eine Zahl ist `value`, und Text ist `text` mit `value` null. JSON kann NaN oder eine Unendlichkeit nicht tragen, also sagen diese `nonFinite` (`NaN`, `+Inf`, `-Inf`) und `value` ist null. HotLoop fügt dem immer nur ein Feld hinzu und ändert nie eines. Die Header sind `hotloop-type: reading` und `content-type: application/json`. Der eigene Zeitstempel des Datensatzes ist, wann er erzeugt wurde, und die Zeit des Messwerts ist `ts`.

**Was auf dem Ereignis-Topic landet.** HotLoop schreibt ein JSON-Objekt pro Zeile des Systemprotokolls. Der Schlüssel ist sein Subject oder, wenn es keines hat, seine Kategorie, und der Header ist `hotloop-type: event`:

```json
{"at":"2026-10-31T12:00:00.456Z","severity":"warning","category":"alarm","subject":"press-01/Zone1_Temp",
 "actor":"system","message":"Zone 1 is over 250","detail":{"limit":250,"value":251.5}}
```

`detail` ist das JSON, das die Zeile trug, als JSON, oder Text, wenn es kein JSON war. HotLoop lässt Zeilen über die Historian-Ziele selbst weg, denn ein Broker, der ausgefallen ist, würde sich selbst als ausgefallen melden.

**Messwerte sind mindestens einmal, Ereignisse nach bestem Bemühen.**

- Messwerte: Alle synchronen Replikate des Brokers bestätigen die Zustellung. Das Nachholen nach einem Ausfall überlappt mit dem, was vorher hinausging, ein Messwert kann also zweimal ankommen. `deviceId`, `tag` und `ts` benennen ein Duplikat, und ein Verbraucher, dem das wichtig ist, wirft die Wiederholung weg. Ein Messwert, der den Broker nie erreicht, ist geschuldet und wird aus dem eigenen Verlauf von HotLoop gesendet, wie bei einer Datenbank.
- Ereignisse sind der Live-Feed, ohne Verlauf zum Nachholen. Eines, das erzeugt wird, während der Broker weg ist, oder über einen vollen Puffer hinaus, geht verloren. Der Status des Ziels zählt es (`eventsLost`), und die Einstellungskarte sagt es.
- Ein Broker, der mitten in einem Schreibzugriff verschwindet, macht das Ziel innerhalb von 25 Sekunden **ausgefallen**. Die Messwerte in diesem Schreibzugriff sind geschuldet. franz-go würde sonst ewig auf einen Schreibzugriff warten, von dem es nicht beweisen kann, dass er nicht angekommen ist. HotLoop lässt es aufgeben, und darum ist ein Duplikat möglich.
- Ein Messwert, der größer ist, als eine Nachricht sein kann, ist einer, den der Broker nie annehmen wird. HotLoop lehnt ihn von sich aus ab, zählt ihn und benennt ihn im Systemprotokoll. Der Rest seines Stapels geht trotzdem hinaus.

## Azure Event Hubs und Microsoft Fabric

Senden Sie Messwerte an Azure Event Hubs oder an einen Microsoft-Fabric-Eventstream über seinen benutzerdefinierten Endpunkt. Beide antworten auf der Kafka-API an Port 9093. Es sind zwei Arten, `eventhubs` und `fabric`. Alles oben gilt für sie. Das JSON auf dem Topic, die Warteschlange, das Nachholen und das Mindestens-einmal-Versprechen sind alle gleich. Was sie für Sie festlegen, ist das Login.

```json
{"id":"cloud","name":"Plant to Azure","kind":"eventhubs",
 "password":"Endpoint=sb://plant.servicebus.windows.net/;SharedAccessKeyName=send;SharedAccessKey=...;EntityPath=press-line"}
```

- Das Passwort ist die **Verbindungszeichenfolge**, die Azure für den Event Hub ausgibt. Sie steht unter Einstellungen, Shared Access Policies. Bei Fabric ist es der benutzerdefinierte Endpunkt des Eventstreams, Reiter Kafka. HotLoop liest den Namespace aus `Endpoint=` und den Hub aus `EntityPath=`, die Zeichenfolge allein ist also ein ganzes Ziel. Geben Sie auch `address` (`name.servicebus.windows.net`) und `table` (den Hub) an, wenn die Zeichenfolge die des Namespaces ist. Sie hat keinen `EntityPath`.
- TLS ist an, das Login ist SASL PLAIN mit dem Benutzer `$ConnectionString`, und der Port ist 9093. Nichts davon lässt sich bei diesen Arten ändern, und `insecureSkipVerify` wird ignoriert.
- **Der Event Hub muss existieren.** Azure legt keinen an, wenn ein Kafka-Client darum bittet, also versucht HotLoop es nicht. Ein Hub, der nicht da ist, ist das Ziel ausgefallen, mit „there is no event hub named ...“. Es verbindet sich von selbst, sobald der Hub angelegt ist.
- Der Feed des Systemprotokolls (`eventsTopic`) ist aus, sofern Sie ihn nicht über die API auf einen zweiten Hub setzen, den Sie angelegt haben.
- Der Producer bittet jedes Replikat zu bestätigen. Er bittet nicht um einen idempotenten Schreibzugriff. Ein Wiederholungsversuch kann zweimal ankommen, was der Stream schon sagt: `deviceId`, `tag` und `ts` benennen es.
- Eine Shared Access Policy mit **Send** genügt. Ein Namespace in der Basic-Stufe hat überhaupt keinen Kafka-Endpunkt (eine Grenze von Azure), nutzen Sie also Standard oder höher.

**Verifiziert:** das Login, die Verbindungszeichenfolge, der fehlende Hub und der Zielvertrag, gegen Apache Kafka 4.4.0. Der Vertrag umfasst Ausfall, Neustart, hängenden Broker und Aufbewahrung. Der Broker lief mit TLS, dem Login `$ConnectionString` und ausgeschaltetem automatischem Anlegen von Topics. **Als Nächstes:** derselbe Vertrag gegen einen Azure-Event-Hubs-Namespace und einen Fabric-Eventstream.

## Amazon S3 und S3-kompatible Speicher

Sie können Messwerte als Objekte an Amazon S3 oder an alles schreiben, was dessen API spricht. Das umfasst Garage (den Store, den EmberNET selbst betreibt), MinIO, Ceph, Wasabi und Cloudflare R2. Jeder Stapel ist ein Objekt aus zeilenweise getrenntem JSON, mit einem Messwert pro Zeile. Es ist dasselbe JSON, das die Kafka-Art auf ein Topic legt (siehe oben). Was das eine liest, liest also auch das andere, und Athena, Fabric, Spark und DuckDB lesen es alle so, wie es liegt.

```json
{"id":"archive","name":"Plant archive","kind":"s3","address":"","database":"plant-archive","table":"hotloop",
 "username":"AKIA...","password":"<secret access key>","options":{"region":"us-east-2"}}
```

- `address` ist der Endpunkt. Leer heißt Amazon S3 in `options.region` (`s3.us-east-2.amazonaws.com`, über TLS). Ein eigener Store ist `host:port`, mit `useTls` an oder aus, je nachdem, wie er eingerichtet ist. Die eigenen Endpunkte von Amazon setzen den Bucket in den Hostnamen. Jeder andere Endpunkt setzt ihn in den Pfad, was Garage und MinIO wollen.
- `database` ist der Bucket und `table` der Ordner darin (`hotloop`, sofern Sie nichts anderes sagen). Der Bucket muss existieren, denn HotLoop legt keinen an.
- `username` ist die Access-Key-ID und `password` der Secret Access Key. Der Schlüssel braucht `s3:PutObject` und `s3:ListBucket`, denn HotLoop sieht sich den Bucket an, wenn es sich verbindet, und schreibt.
- `options.region` ist die Region, für die die Anfrage signiert wird, `us-east-1`, sofern Sie nichts anderes sagen. Garage antwortet nur auf die, mit der es eingerichtet wurde, und sagt das.
- Die CA eines Stores mit eigenem Zertifikat kommt in `options.caCert`, wie bei Kafka.

**Wie die Schlüssel aussehen:** `hotloop/dt=2026-12-06/hh=14/20261206T143000.123456Z-1a2b3c4d.jsonl`. Der Ordner und die Stunde sind die des ersten Messwerts im Stapel (UTC). Der Rest sind acht Hexziffern des Hashes des Stapels selbst. Derselbe Stapel zweimal gesendet ist derselbe Schlüssel und ersetzt sich selbst. Das Nachholen nach einem Ausfall überlappt mit dem, was live hinausging. Ein Stapel, der nur überlappt, ist ein anderes Objekt, der Stream ist also mindestens einmal, wie der der Kafka-Art. `deviceId`, `tag` und `ts` benennen ein Duplikat. Die Ordner `dt=` und `hh=` sind das, was Athena und Spark als Partitionen lesen.

Ein falscher Schlüssel ist das Ziel ausgefallen. Ebenso ein falsches Geheimnis, eine falsche Region und ein Bucket, der nicht da ist. Der Status sagt, was S3 gesagt hat. In HotLoop ist kein Amazon-SDK. HotLoop signiert die Anfragen selbst mit Signature Version 4, und sein Test hält den Signierer an die eigenen durchgerechneten Beispiele von Amazon.

**Verifiziert:** der ganze Zielvertrag, die Ablehnungen von Login und Region und jedes Objekt, zurückgelesen, gegen Garage 2.4.1. Der Vertrag umfasst Ausfall, Neustart, hängenden Store und Aufbewahrung. Der Signierer wurde gegen zwei Beispiele aus der Dokumentation von Amazon geprüft. **Als Nächstes:** derselbe Vertrag gegen Amazon S3 selbst.

HotLoop spricht die Kafka-API über [franz-go](https://github.com/twmb/franz-go) (BSD-3-Clause), mit dessen Kerberos-Paket auf [gokrb5](https://github.com/jcmturner/gokrb5) (permissiv lizenziert) und golang.org/x/oauth2 (BSD-3-Clause) für das OAuth-Token, alles in `NOTICE` aufgeführt. Es hat dem Binary etwa 5 MiB hinzugefügt.

## Womit es getestet wurde

Jede Art von Ziel wurde gegen die echte Datenbank oder den echten Broker ausgeführt, durch einen Ausfall, der wirklich getrennt und wiederhergestellt wurde: Das Ziel enthält am Ende genau das, was HotLoop enthält, ein Neustart während des Ausfalls holt beim nächsten Start nach, und ein Ziel, das hängt, hält weder das Abfragen noch den eingebauten Historian auf.
