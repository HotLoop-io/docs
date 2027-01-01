---
title: "Sicherungen und Wiederherstellung"
description: "Erstellen Sie logische Schnappschüsse der Datenbank, stellen Sie sie mit Schutz vor einem neueren Schema wieder her und sichern Sie den Schlüssel getrennt."
---

:::note[Enthält auch, was noch kommt]
Diese Seite beschreibt auch einiges, das neuer ist als HotLoop core 4.33.1, die aktuelle Version. Manches davon steckt vielleicht noch nicht in Ihrer Installation. Die [Versionshinweise](/de/releases/) zeigen, was sich bewegt hat.
:::

HotLoop sichert die Daten Ihrer Anlage jeden Tag und stellt sie mit einem Befehl wieder her. Eine tote Platte kostet Sie dann eine Wiederherstellung, keinen Neuaufbau. Es erstellt seit 4.12.0 logische Schnappschüsse des Historians, die nur Tabellendaten enthalten, und stellt sie wieder her. Sicherungen sind standardmäßig an, täglich (`HOTLOOP_BACKUP_ENABLED`, `HOTLOOP_BACKUP_INTERVAL` 24h), in der Binärdatei und im Helm-Chart. Sie liegen unter `HOTLOOP_BACKUP_DIR`, das standardmäßig `backups` im Datenverzeichnis von HotLoop ist. Das ist `HOTLOOP_DATA_DIR`, sonst `/data`, wenn beschreibbar, sonst `~/.local/share/hotloop`. Ein Einsatz ohne konfiguriertes Sicherungsvolume schreibt Sicherungen also nie stillschweigend in das flüchtige Dateisystem eines Containers.

## Was eine Sicherung Ihnen gibt

Eine Sicherung ist ein Schnappschuss jeder Zeile in jeder Tabelle mit Benutzerdaten. Jede Sicherung ist ein Verzeichnis mit einer Datei pro Tabelle und einer kleinen `manifest.json`. Das Manifest hält die HotLoop-Version, die Migrationen, die die Datenbank angewendet hatte, und den Zeitstempel. Außerdem hält es die Zeilenzahl jeder Tabelle und ihre Spalten mit ihren Typen.

## Wo Sicherungen enden und Ihr eigener Plan beginnt

- **Nicht `pg_dump`/`pg_restore`.** Das Runtime-Image des Gateways (`gcr.io/distroless/static-debian12:nonroot`) ist bewusst eine statische Binärdatei und sonst nichts. Es hat keine Shell, keinen Paketmanager und keine externen Binärdateien jeder Art. Alles hier läuft über dieselbe Datenbankverbindung, die die App ohnehin hält.
- **Keine Schema-Sicherung.** Das Schema wird bei jedem Start automatisch neu aufgebaut (`HOTLOOP_DB_MIGRATE`, standardmäßig an). Eine Sicherung erfasst nur die *Daten* der Tabellen, und eine Wiederherstellung setzt immer voraus, dass das Schema zuvor durch diese Migrationen aufgebaut wurde.
- **Keine Wiederherstellung zu einem beliebigen Zeitpunkt.** Es gibt kein WAL-Archiv und keine kontinuierliche Replikation, eine Sicherung ist also ein Schnappschuss zu dem Moment, in dem sie lief. Was danach und vor der nächsten Sicherung geschrieben wurde, ist nicht abgedeckt.
- **Kein Speicher außerhalb der Box.** Das Sicherungsverzeichnis (`HOTLOOP_BACKUP_DIR`, gestützt vom PVC `backup.persistence` des Charts) ist weiterhin ein Volume im selben Cluster. Die Sicherungen auf dauerhaften, replizierten oder Offline-Speicher zu bringen, ist Aufgabe des Betreibers. Kopieren Sie das Volume in einen Objektspeicher, machen Sie einen Schnappschuss des PVC oder nutzen Sie, was Ihre Infrastruktur bietet. HotLoop behandelt dauerhaften Speicher als Aufgabe der Infrastruktur und erfindet dafür keinen Multi-Cloud-Backend-Adapter.

## Sicherungsdateien schützen

Sicherungsdateien sind sensibel. Die Datei `users.copy` enthält bcrypt-Passwort- und Kiosk-PIN-Hashes. `sessions.copy` und `write_audit.copy` enthalten Sitzungsdatensätze und den Schreib-Audit-Trail. Dateien werden mit dem Modus `0640` angelegt (das Sicherungsverzeichnis mit `0750`). Eine bereits vorhandene Datei ist ein Fehler und wird nie überschrieben. Das ist eine Untergrenze, kein Ersatz dafür, das Volume zu schützen. Halten Sie das Sicherungsvolume auf verschlüsseltem Speicher und beschränken Sie, wer und was es lesen kann. Geben Sie jeder Kopie außerhalb der Box dieselbe Sorgfalt.

Die Datei `devices.copy` enthält Adresse und Protokollkonfiguration jedes Geräts, wie gespeichert. Das schließt die Zugangsdaten ein, mit denen sich die Treiber anmelden. Wie lesbar sie sind, hängt vom Schlüssel ab, siehe unten. Seit 4.15.1 verbirgt die API jede Gerätezugangsdaten vor jeder Rolle, auch vor Admin, aber eine Sicherungsdatei liegt nicht hinter der API. Siehe [Anmeldung und Benutzer](/de/iot/authentication/#wo-zugangsdaten-noch-im-klartext-liegen).

## Gerätezugangsdaten und der geheime Schlüssel

Eine Sicherung wird auf einen Laptop, eine Freigabe und in ein Ticket kopiert, daher sind die Zugangsdaten darin verschlüsselt. Der Schlüssel liegt nie in der Datenbank und nie in einer Sicherung.

- **Mit gesetztem `HOTLOOP_SECRET_KEY_FILE`** (das Chart setzt es, mit einem Schlüssel, den es bei der Installation erzeugt und über Upgrades und Deinstallationen behält) ist jede Schlüsselzugangsdaten in der Datenbank verschlüsselt. Das umfasst das `password` von OPC-UA-, CODESYS-, MQTT-, HTTP-, MTConnect- und UniFi-Geräten, die `community` und Passphrasen von SNMP-Geräten, HTTP- und MTConnect-Header-Werte wie API-Schlüssel, das Passwort jedes anderen MQTT-Brokers, den die Erkennung abhört, und das Passwort jedes Historian-Ziels. `devices.copy`, `mqtt_sources.copy` und `historian_targets.copy` enthalten den Chiffretext. Das Manifest listet den Schlüssel, mit dem verschlüsselt wurde, als `secretKeyIds`: eine ID, nie den Schlüssel.
- **Ohne ihn** liegen diese Zugangsdaten in der Datenbank und in `devices.copy` im Klartext, und HotLoop sagt das in seinem Startprotokoll. Ohne Schlüssel können Sie keine UniFi-Konsolen, keine MQTT-Broker mit Passwort und keine Historian-Ziele mit Passwort speichern. Setzen Sie einen und starten Sie neu, und alles bereits Gespeicherte wird bei diesem Start verschlüsselt.
- **Auch eine Zugangsdaten in einer URL oder in einem Text wird versiegelt**: `mqtt://user:pass@host`, ein Abfragewert `?token=` oder `?api_key=` oder ein HTTP-`body`, der ein Passwort erwähnt. Eine Adresse oder Option eines Geräts, die eines enthält, wird ganz versiegelt. Die Treiber bekommen sie genau so zurück, wie sie getippt wurde. Eine URL ohne Geheimes bleibt lesbar. Ohne Schlüssel liegen diese wie der Rest im Klartext, und das Startprotokoll sagt es. Mit Schlüssel wird alles bereits Gespeicherte bei diesem Start versiegelt. Die Passwort-Option ist weiterhin der bessere Platz dafür.

**Die Wiederherstellung braucht denselben Schlüssel.** `--restore-from` prüft das Manifest, bevor es eine Zeile lädt, und lehnt eine Sicherung ab, die mit einem Schlüssel verschlüsselt wurde, den das wiederherstellende HotLoop nicht hat. Der Fehler nennt den Schlüssel, den es braucht. Stellen Sie mit eingehängter Schlüsseldatei wieder her. Ist der Schlüssel für immer weg, fügen Sie `--restore-keep-unreadable-credentials` hinzu. Alles andere kommt zurück. Jedes Gerät, dessen Zugangsdaten sich nicht öffnen lassen, bleibt unten und sagt, welchen Schlüssel es braucht, bis jemand die Zugangsdaten neu eingibt. Eine Sicherung aus der Zeit vor dem Schlüssel lässt sich überall wiederherstellen. Ihre Zugangsdaten werden verschlüsselt, sobald die Wiederherstellung fertig ist.

**Bewahren Sie den Schlüssel dort auf, wo die Sicherung nicht liegt.** Ein Schlüssel neben seinen Sicherungen schützt nichts. Beim Chart ist es das Secret `<release>-secret-key`, das Sie getrennt sichern, wie die übrigen Secrets des Clusters.

## Was gesichert wird und in welcher Reihenfolge

Jede Tabelle mit Benutzerdaten, in der Reihenfolge der Fremdschlüssel-Abhängigkeiten (eine Tabelle kommt immer nach allen Tabellen, auf die ihre eigenen Fremdschlüssel zeigen):

```
devices → tags → tag_latest → alarm_definitions → alarm_state →
alarm_events → automations → automation_runs → blueprints → scripts → script_runs →
recipes → recipe_versions → recipe_applications → events → write_audit →
settings → users → sessions → user_certificates → energy_meters → energy_meter_state →
energy_buckets → fleet_members → report_definitions →
report_runs → entity_state_log → tag_history
```

Diese Liste ist gekürzt, und `backup.Tables` ist die ganze Liste, mit den Entitäts- und Anlagentabellen und `entity_last_state`. Das `entity_state_log` des Logbuchs ist in beiden Historienmodi monatsweise partitioniert. Es steht direkt vor `tag_history`, der einzigen größeren Tabelle. Eine Wiederherstellung lädt seine Zeilen, bevor eine seiner Monatspartitionen existiert, sodass sie in der Standardpartition landen. Startet ein aufzeichnendes Gateway, legt die Wartung des Logbuchs die Partitionen des letzten und des laufenden Monats um die Zeilen an, die dorthin gehören. Sie löscht ältere Zeilen aus der Standardpartition, sobald sie die Aufbewahrungsdauer überschreiten, sodass die Aufbewahrung jede wiederhergestellte Zeile erreicht. Siehe [Logbuch](/de/iot/logbook/).

Skripte kommen mit ihrer Historie zurück. Ein Lauf, den die Sicherung mittendrin erwischt hat, kommt als `running` zurück. Der erste Start des Gateways markiert ihn als abgebrochen, `interrupted by restart`, genau wie einen Lauf, den ein Absturz abgeschnitten hat, denn nichts setzt einen Lauf fort. Siehe [Skripte](/de/iot/scripts/).

Rezepte kommen mit jeder Version und jeder Anwendung zurück. Eine Anwendung, die die Sicherung auf halbem Weg erwischt hat, kommt als `applying` zurück. Der erste Start des Gateways markiert sie als `failed` und verweist auf ihre Call-ID im Schreib-Audit, denn nichts setzt eine fort und nichts macht eine rückgängig. Siehe [Sollwert-Rezepte](/de/iot/recipes/).

`schema_migrations` ist bewusst ausgenommen: `store.Migrate` baut sie samt dem DDL jeder Tabelle aus den eingebetteten Migrationen neu auf. Sie ist der einzige Eintrag in `backup.ExcludedTables`, das festhält, warum jede ausgenommene Tabelle ausgenommen ist.

Die Liste wird von Hand gepflegt, und so kann eine Migration eine Tabelle hinzufügen, die danach unbemerkt in jeder Sicherung fehlt. Zwei Tests schützen davor, und beide laufen gegen eine echte Datenbank in beiden Speichermodi. Die Tabellen der geplanten Berichte (`report_definitions`, `report_runs`) sind die ersten Tabellen, die unter diesen Schutzmaßnahmen hinzugekommen sind. Die Ausgabedateien der Berichte liegen auf dem Berichte-Volume und sind nicht Teil einer Datenbanksicherung. `tag_history` wird bei der Wiederherstellung zuletzt geladen: Sie hat keinen eigenen Fremdschlüssel und ist mit Abstand die größte Tabelle, sodass jede kleine Konfigurationstabelle früh scheitert, falls sie scheitern soll, bevor dieser lange Schritt überhaupt beginnt.

**`settings` hat eine bewusste Ausnahme.** Die Zeile `history_mode` schreibt `store.ensureHistorySchema` selbst, einmal, in dem Moment, in dem `Migrate` ein Schema aus dem Nichts baut. Sie hält fest, ob *dieser Server* `tag_history` als TimescaleDB-Hypertable oder als nativ partitionierte Tabelle gebaut hat, was eine Tatsache über die Datenbank ist, gegen die `Migrate` gerade lief, keine über die Anlage. Sie ist sowohl von der Sicherung als auch von der Wiederherstellung von `settings` ausgenommen: Die historische Entscheidung einer Quellinstallation auf ein Ziel mit anderen Fähigkeiten zu übertragen (oder auch nur auf einen frischen `Migrate`-Lauf gegen dieselbe Art Server) würde diese Zeile so umschreiben, dass sie eine Form beschreibt, die das Ziel gar nicht hat. Das eigene `Migrate` des Ziels hat die richtige Entscheidung schon getroffen, bevor `Restore` `settings` überhaupt ansieht, und diese Entscheidung bleibt unberührt.

## Eine Sicherung auf Abruf erstellen

- `POST /api/backup` (`backup.run`, nur Administratoren) erstellt sofort eine Sicherung und gibt das Manifest zurück.
- `GET /api/backup` (`backup.read`, nur Administratoren) listet auf, was auf dem Sicherungsvolume liegt: Name, Größe auf dem Datenträger und das Manifest (Tabellenliste, Zeilenzahlen, HotLoop-Version, Zeitstempel) jeder einzelnen.

Beide sind per Auslassung in der Operator-Rolle nur für Admins, dieselbe Einengung, die `fleet.restart`/`fleet.config`/`notify.test` schon bei anderen operativen "Jetzt ausführen"-Aktionen oder administrativ begrenzten Aktionen anwenden. Die Zeilenzahlen einer Sicherungsliste, auch `users` und `sessions`, lesen sich eher wie eine administrative Diagnose als wie die Lesezugriffe auf der Anlagenebene (Geräte, Tags, Alarme), die die Operator-Rolle sehen soll, daher wurde `backup.read` nicht wie manche Lesezugriffe in eine niedrigere Berechtigung ausgelagert; das ist eine Ermessensentscheidung, keine technische Vorgabe, und sie bleibt offen für eine Änderung, wenn ein echter Operator-Ablauf sie braucht.

## Sicherungen planen und festlegen, wie lange sie bleiben

`HOTLOOP_BACKUP_INTERVAL` (z. B. `24h`) startet eine Sicherung im festen Takt. Es ist bewusst ein schlichtes Intervall und kein Cron-Ausdrucks-Parser, denn der reale Bedarf lautet "sichere das alle paar Stunden", und dieses Projekt baut nichts für einen Bedarf, den noch niemand hat. Bleibt es ungesetzt (oder `0`), ist der Planer aus; der Endpunkt auf Abruf funktioniert weiterhin, für einen Operator oder einen externen Cron, der es lieber selbst auslöst.

`HOTLOOP_BACKUP_RETAIN` (Standard `7`) behält die neuesten N Sicherungsverzeichnisse und löscht nach jeder erfolgreichen Sicherung ältere. `0` oder weniger behält alles, eine Entscheidung, die ein Betreiber auf einem kleinen Volume bewusst treffen muss.

## Eine Sicherung wiederherstellen

**Auf einem laufenden Gateway stellt ein Administrator über die API oder MCP wieder her.** `POST /api/backup/{name}/restore` (`backup.restore`, nur Administratoren) und das MCP-Werkzeug `restore_backup` nehmen einen Namen aus der Sicherungsliste. Jede Tabelle, die die Sicherung enthält, wird geleert und in einer einzigen Transaktion daraus geladen, sodass eine Sicherung, die das Schema nicht aufnehmen kann, oder ein Fehler mittendrin die Datenbank genau so lässt, wie sie war. Beim Commit werden gespeicherte Geräte-Zugangsdaten mit dem Schlüssel dieses HotLoop versiegelt, und die Laufzeit lädt sich auf die wiederhergestellte Anlage neu. Ein optionaler Body, `{"keepUnreadableCredentials": true}`, stellt eine Sicherung wieder her, deren Zugangsdaten mit einem Schlüssel versiegelt sind, den dieses HotLoop nicht hat; jedes solche Gerät fragt dann erneut nach seinen Zugangsdaten. Die Sitzungstabelle gehört zur Sicherung, die angemeldeten Personen kommen also so zurück, wie sie waren, als sie erstellt wurde.

Auf einer neuen Maschine oder wenn nichts läuft, ist dieselbe Wiederherstellung ein Flag am Binary, einmal ausgeführt gegen eine frisch migrierte, leere Datenbank:

```sh
hotloop --restore-from=/data/backups/20260918T220000Z
```

Ein Standby macht bei jedem Start mit `--restore-latest-if-empty=/data/backups` dasselbe: Es lädt die neueste Sicherung im Verzeichnis nur dann, wenn die Datenbank nichts von diesen Daten enthält, und beendet sich mit 0, ohne etwas anzufassen, wenn sie welche enthält, wenn das Verzeichnis noch keine Sicherung hat oder wenn die neueste noch eintrifft (eine Sicherung zählt, sobald ihr Manifest da ist, und das Manifest wird zuletzt geschrieben). Eine Sicherung, die es nicht laden kann, aus einem neueren Schema oder mit einem Schlüssel versiegelt, den dieses HotLoop nicht hat, ist ein Fehler, und der Pod startet nicht leer. Das Chart führt es als Init-Container aus, wenn `backup.restoreLatestIfEmpty` true ist, was EmberCORE bei der zweiten Installation eines Redundanzpaars setzt.

Was dabei in welcher Reihenfolge geschieht:

1. Lädt die Konfiguration und verbindet sich genau wie bei einem gewöhnlichen Start mit der Datenbank: `store.Open` führt dieselben Migrationen aus und baut das Schema auf, in das die Wiederherstellung gleich Daten lädt.
2. **Lehnt eine Sicherung ab, die sie nicht laden kann, ohne etwas zu verlieren**: eine mit einem neueren Schema als dem dieser Datenbank oder eine mit einer Tabelle oder Spalte, die diese Version nicht mehr hat. Beides wird geprüft, bevor eine einzige Zeile geladen wird. Siehe „Auf eine andere Version wiederherstellen“ weiter unten.
3. **Das Flag verweigert sich, wenn eine Zieltabelle schon Daten hat**, über das hinaus, was `Migrate` gerade selbst angelegt hat (die eine Zeile `history_mode` in `settings`), sodass eine Tabelle mit auch nur einer vorhandenen Zeile die ganze Wiederherstellung stoppt, bevor irgendein `COPY FROM STDIN` läuft. Die API-Route ist der Weg, über eine Datenbank wiederherzustellen, die Daten enthält.
4. Lädt jede Tabelle in Abhängigkeitsreihenfolge in einer einzigen Transaktion in die Spalten, die das Manifest nennt.
5. Setzt die zugrunde liegende Sequenz jeder Tabelle mit `bigserial`-Primärschlüssel (`tags`, `alarm_events`, `automation_runs`, `events`, `write_audit`, `sessions`) auf einen Wert über der höchsten wiederhergestellten ID zurück: `COPY FROM STDIN` lädt explizite ID-Werte, ohne die Sequenz anzufassen, sodass ein Auslassen dazu führen würde, dass das allernächste gewöhnliche Einfügen mit einer wiederhergestellten Zeile kollidiert.
6. Zählt jede Tabelle neu und vergleicht mit den Zeilenzahlen des Manifests, innerhalb derselben noch offenen Transaktion.
7. Übernimmt erst, wenn jede Zahl gestimmt hat. Eine Abweichung oder ein Fehler in einem früheren Schritt macht die ganze Transaktion rückgängig. Die Zieldatenbank bleibt genau so leer, wie sie vorgefunden wurde, nie teilweise geladen.
8. Beendet sich. Sonst startet im Prozess nichts: kein Abfrage-Planer, keine Alarm-Engine, kein API-Server. Eine Wiederherstellung braucht keines davon, und die Laufzeit gegen eine Datenbank mitten in der Wiederherstellung zu starten wäre eine eigene Gefahr.

### Umzug auf PostgreSQL 17

Diese Sicherung erstellt die laufende Anwendung über ihre Verbindung zur laufenden Datenbank, sie kann also nicht die Sicherung für den Wechsel von PostgreSQL 16 auf 17 sein: Dieser Wechsel läuft, bevor die Datenbank startet. Die Sicherheit des Upgrades selbst besteht darin, dass es nie in das PostgreSQL-16-Verzeichnis schreibt, das es unversehrt als `pgdata.pg16` behält (die Seite zu k3s und Helm, „PostgreSQL 17“). Erstellen Sie diese Sicherung trotzdem vor dem Upgrade auf dem alten Release, denn sie ist die Kopie, die außerhalb des Geräts liegt. Sie in die neue Datenbank einzuspielen ist die gewöhnliche Wiederherstellung weiter unten: Sie überträgt Zeilen, nicht die Engine, und es ist ihr gleich, welche Hauptversion sie geschrieben hat.

### Auf eine andere Version wiederherstellen

Das Release, mit dem Sie wiederherstellen, ist selten das, das die Sicherung erstellt hat. Die Sicherung entstand vor Monaten mit dem, was damals lief, und das Gerät, das Sie neu aufbauen, führt das heutige aus. Hier ist also, was worauf wiederhergestellt wird.

**Eine ältere Sicherung auf einem neueren HotLoop: ja.** Das ist der Fall, auf den es ankommt, und er ist von jeder Schemastufe aus getestet, die es gab, von `0001_core` bis heute, auf TimescaleDB und auf reinem PostgreSQL, mit anschließend gestarteter Anwendung.

- Jedes Manifest hält die Spalten jeder Tabelle fest, Namen und Typen. Die Wiederherstellung lädt jede Datei genau in diese Spalten, nach Namen. Eine seit der Sicherung hinzugekommene Spalte erhält ihren Standardwert. `entity_id`, `service` und `call_id` von `write_audit` kommen bei jeder Audit-Zeile aus der Zeit vor den Entitätsdiensten leer zurück, was diese Zeilen waren: reine Tag-Schreibvorgänge.
- Eine seit der Sicherung hinzugekommene Tabelle bleibt leer, und die Anwendung füllt beim Start, was sie kann. Die erste Synchronisierung des Entitätsregisters gibt jedem wiederhergestellten Tag seine Lese-Entität, jedem scharfgeschalteten Tag seine Steuer-Entität und jeder Alarmdefinition ihre Alarm-Entität, mit den Namen, die das Register ihnen gegeben hätte. Geräte aus einer Sicherung, die älter ist als der Anlagenbaum, werden bei der Wiederherstellung selbst anhand ihres Standort-, Bereichs- und Linientexts darin eingeordnet, so wie das Upgrade sie eingeordnet hat. Was nie in der Sicherung war, kann nicht zurückkommen: Labels, zusammengesetzte Entitäten und Entitätsnamen, die ein Bediener nach der Sicherung angepasst hat.

**Eine neuere Sicherung auf einem älteren HotLoop: nein, abgelehnt.** Das Manifest hält jede Migration fest, die die Datenbank der Sicherung angewendet hatte. Hat sie eine, die diese Datenbank nie ausgeführt hat, stoppt die Wiederherstellung, bevor sie eine Zeile lädt, und sagt es:

```
refusing to restore: this backup was taken by HotLoop <its version> with the
database schema at <its newest migration>, which is newer than this database's
schema at <this database's newest migration> (HotLoop <this version>). ...
Restore it with HotLoop <its version> or a later release
```

„Neuer“ bedeutet Migrationen, nicht Versionszeichenfolgen. Eine Versionszeichenfolge sagt, welche Binärdatei die Sicherung erstellt hat, und Entwicklungs-Builds, Release-Kandidaten und Hotfix-Zweige machen ihren Vergleich zu einer Vermutung. Die Migrationen sagen, wie das Schema tatsächlich war, und sie werden als Menge verglichen, sodass eine fehlende Migration an jeder Stelle der Reihenfolge erkannt wird. Die Versionen stehen in der Meldung, weil die Version das ist, womit Sie etwas anfangen können: mit welchem Release wiederherzustellen ist.

**Eine Sicherung mit einer Spalte, die diese Version nicht mehr hat: abgelehnt, mit Namen.** An dem Tag, an dem eine Migration eine Spalte löscht, umbenennt oder ihren Typ ändert, enthält eine Sicherung davor Daten, für die die neue Tabelle keinen Platz hat. Die Wiederherstellung rät nicht. Sie nennt jede solche Spalte, über alle Tabellen hinweg, bevor sie irgendetwas lädt:

- eine Spalte, die die laufende Tabelle nicht hat, wird abgelehnt, es sei denn `backup.columnRenames` ordnet sie ihrem neuen Namen zu. Eine Migration, die eine Spalte umbenennt, fügt diesen Eintrag hinzu, und einen Test, der eine Sicherung aus der Zeit davor wiederherstellt, in derselben Änderung. Heute gibt es keine Umbenennungen, die Zuordnung ist also leer;
- eine Spalte, deren Typ sich geändert hat, wird abgelehnt. Binäres COPY trägt keine Typen, die Bytes würden also als der neue Typ gelesen oder auf halbem Weg abgewiesen;
- eine Spalte, die die laufende Tabelle als `NOT NULL` ohne Standardwert hinzugefügt hat, wird abgelehnt, weil nichts sie füllen kann.

Der Ausweg ist für alle drei derselbe: mit dem Release wiederherstellen, das die Sicherung erstellt hat, und diese Datenbank dann an Ort und Stelle aktualisieren, so wie die Migration diesen Daten begegnen sollte.

Das Laden nach Namen deckt auch die Änderung ab, die niemand bemerkt: eine gelöschte und neu hinzugefügte Spalte oder eine neu aufgebaute Tabelle, sodass die Spalten in anderer Reihenfolge stehen. Das Laden nach Position würde die Werte einer Spalte in eine andere schreiben, ohne Fehler, sobald die Typen passen. Nach Namen landet jede dort, wo sie hingehört.

**Sicherungen, die erstellt wurden, bevor Manifeste das alles festhielten** (jede Sicherung vor diesem Release), haben weder Spaltenlisten noch ein Schema. Sie lassen sich trotzdem wiederherstellen:

- Ohne Spaltenlisten fällt die Wiederherstellung auf die Position zurück. Eine Datei mit weniger Spalten als die Tabelle geht in die ersten Spalten der Tabelle, und der Rest erhält seine Standardwerte. Das stimmt für jedes Schema bisher, weil jede Migration bis heute nur Spalten hinzugefügt hat und `ALTER TABLE ADD COLUMN` immer hinten anfügt. Eine Datei mit mehr Spalten als die Tabelle lehnt PostgreSQL selbst ab.
- Ohne Schema nimmt die Wiederherstellung an, dass die Sicherung so neu ist, wie sie nur sein kann: `0007_service_audit.sql`, die neueste Migration, als Manifeste anfingen, sie festzuhalten. Diese Annahme kann nur eine Wiederherstellung ablehnen, die funktioniert hätte, und nie eine durchlassen, die nicht funktioniert hätte. In der Praxis lehnt sie nichts ab, denn jedes HotLoop mit dieser Prüfung hat schon jede Migration bis dorthin ausgeführt.

Die erste Sicherung, die dieses Release erstellt, hält alles fest, sodass die Rückfallregel nur für Sicherungen zählt, die bereits auf einem Sicherungsvolume liegen.

### Wiederherstellung, Schritt für Schritt

1. Bringen Sie das Sicherungsverzeichnis auf den Rechner oder das Volume, das die `hotloop`-Binärdatei des Ziel-Deployments lesen kann: Hier kommt die Kopie des Sicherungsvolumes außerhalb des Geräts, die ein Betreiber angelegt hat, wieder ins Spiel.
2. Richten Sie `HOTLOOP_DB_*` auf die **Ziel**datenbank. Sie muss erreichbar sein und in keiner der gesicherten Tabellen schon Daten haben (eine ganz neue, leere Datenbank ist der Normalfall; das Schema wird in Schritt 3 aufgebaut).
3. Führen Sie `hotloop --restore-from=<path to the backup directory>` aus.
4. Lesen Sie die letzte Protokollzeile: `restore complete` mit den Tabellen- und Zeilenzahlen oder einen Fehler, der genau erklärt, was abgelehnt wurde und warum.
5. Starten Sie `hotloop` normal gegen dieselbe Datenbank.

## Umzug zwischen Datenbanken

Eine Sicherung ist dasselbe, egal welche Datenbank sie erstellt hat: binäre COPY-Dateien von PostgreSQL und ein Manifest, das den Postgres-Typ jeder Spalte nennt. Ein Werk von einer Datenbank in eine andere zu bringen ist also eine Sicherung auf der alten und eine Wiederherstellung in der neuen. Sonst nichts.

- **SQLite nach Postgres oder TimescaleDB.** Für eine Box, die ihrer Datei entwachsen ist: Sicherung erstellen, `HOTLOOP_DB_*` auf den neuen Server zeigen lassen (`HOTLOOP_DB_TYPE=postgres`), wiederherstellen. Auf einem TimescaleDB-Server landet die Historie in einer Hypertable.
- **Postgres oder TimescaleDB nach SQLite.** Für eine Anlage, die auf eine kleine Box zurückgeht, dasselbe in die andere Richtung, mit `HOTLOOP_DB_TYPE=sqlite`.
- **Reines Postgres nach TimescaleDB und zurück.** Der Historienmodus ist festgelegt, wenn man also ein Gateway auf das reine Postgres eines IoT-Geräts richtet, behält es seine Partitionen. Für eine Hypertable stellen Sie in ein frisches TimescaleDB wieder her. In die andere Richtung erhalten Sie Partitionen.

Was beim Einspielen geprüft wird, ist das, was bei jeder Wiederherstellung geprüft wird: jede Spalte nach Namen und Typ gegen das Ziel, wobei die Spalten von SQLite als ihre Postgres-Typen gelesen werden, sodass eine Sicherung des einen in das andere wiederhergestellt wird oder aus demselben Grund abgelehnt wird wie überall. `history_mode` wird nie kopiert: Das Ziel behält, was seine eigenen Migrationen entschieden haben. Die Sequenzen stimmen auf beiden: Bei Postgres verschiebt sie `fixSequences`, und das AUTOINCREMENT von SQLite rückt von selbst über jede darin wiederhergestellte ID hinaus.

## Vor einem Update einen Schnappschuss machen

Standardmäßig eingeschaltet (`snapshot.enabled` im Chart, braucht `backup.enabled`). Wenn ein Helm-Upgrade das Release auf eine andere Chart-Version bringt, führt ein Pre-Upgrade-Job `hotloop --snapshot-to=/data/backups/snapshots/<the version it left>` aus, bevor etwas geändert wird, und hinterlässt eine Marker-ConfigMap namens `<release>-snap-<version>` (Punkte als Bindestriche), sobald der Snapshot vollständig ist. Der Snapshot ist eine Sicherung wie jede andere, in einem einzigen konsistenten Lesevorgang erstellt und in einem eigenen Verzeichnis abgelegt, damit die Aufbewahrung der täglichen Sicherungen ihn nie mitzählt oder löscht.

- **Zuerst läuft keine Migration.** Der Job ist das neue Image, das auf die alte Datenbank zeigt, also öffnet er die Datenbank ohne Migration und sichert die Tabellen, die diese Datenbank hat: Eine Tabelle, die das neue Release hinzufügt, ist nicht da und hat nichts zu verlieren. Das heißt auch, dass das erste Update auf ein Release mit dieser Funktion abgedeckt ist, selbst wenn das verlassene Release keinen Snapshot-Befehl hat.
- **Ein Snapshot, der nicht erstellt werden kann, stoppt das Update.** Ohne einen wird nichts geändert.
- **Das Zurückrollen bringt die Daten zurück.** Das Ein-Tipp-Zurückrollen des Dashboards auf eine Version, deren Marker existiert, setzt `snapshot.restore`, und das Chart führt `hotloop --snapshot-restore` in einem Init-Container aus, nachdem die Datenbank antwortet und bevor die App startet, wenn der neuere Pod weg ist. Es ersetzt alle Tabellen, die der Snapshot enthält, in einer Transaktion, genau wie die Wiederherstellung der API, und hinterlässt `.restored` im Verzeichnis des Snapshots mit dem Namen des zurückgespielten Snapshots, sodass ein Pod-Neustart nie denselben Snapshot über das legt, was das Werk seitdem geschrieben hat. Was das Werk nach dem Update und vor dem Zurückrollen geschrieben hat, wird durch den Snapshot ersetzt: Der Snapshot ist der Punkt, zu dem das Zurückrollen zurückgeht.
- **Was es erreichen kann.** Die Wiederherstellung ist Teil des Charts, zu dem Sie zurückrollen, also ist das erste Zurückrollen, das Daten zurückbringt, eines auf eine Version, die diese Funktion hat.

## Sicherungen aus- und einschalten

Ein Admin schaltet sie unter Einstellungen, Integrierte Dienste aus oder wieder ein, oder mit `save_settings` von MCP (`ui.backupEnabled`, true oder false). Aus hält den Zeitplan und die Schaltfläche Sicherung ausführen an (die Sicherungsrouten antworten, dass Sicherungen ausgeschaltet sind); an startet ab diesem Moment einen neuen Zeitplan. Die bereits erstellten Sicherungen bleiben in beiden Fällen auf dem Volume. Die Wahl wird in der Datenbank gehalten, hat Vorrang vor `HOTLOOP_BACKUP_ENABLED` und bleibt über einen Neustart und ein Upgrade erhalten; die Variable ist nur der Standard für eine Installation, die nie gewählt hat. Der Eintrag zeigt, ob sie läuft, und wenn sie an ist und nicht läuft, warum (eine Sicherung konnte nicht starten). Jede Änderung steht mit dem Urheber im Systemprotokoll.

## Konfiguration

| Variable | Standard | <span class="sr-only">Details</span> |
|---|---|---|
| `HOTLOOP_BACKUP_ENABLED` | `true` | Im Binary und im Chart an; `false` schaltet den Zeitplan und die API-Routen aus. Eine in den Einstellungen getroffene Wahl hat Vorrang |
| `HOTLOOP_BACKUP_DIR` | `/data/backups` | Wohin Sicherungen geschrieben werden; gedacht als PVC (`backup.persistence` im Chart) |
| `HOTLOOP_BACKUP_RETAIN` | `7` | Die neuesten N Sicherungen werden behalten; `0` oder weniger behält alles |
| `HOTLOOP_BACKUP_INTERVAL` | nicht gesetzt | z. B. `24h`; nicht gesetzt bedeutet nur auf Abruf |

`--restore-from=<dir>` ist eine Befehlszeilenoption der `hotloop`-Binärdatei, keine Umgebungsvariable, siehe „Eine Sicherung wiederherstellen“ oben.

## Wogegen es gelaufen ist

HotLoop wurde gegen echte Anlagen und echte Server betrieben, und am 2026-11-17 auf Bare Metal.
