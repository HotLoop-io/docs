---
title: "Relay Referenz"
description: "Der kopflose Sparkplug-B-Knoten zum Abfragen und Weiterleiten: Funktionen, alle Einstellungen, Warteschlange auf der Platte, Flottenkonfiguration, Betrieb."
---

:::note[Deckt auch ab, was kommt]
Ein Teil dieser Seite ist neuer als HotLoop core 4.34.9, die [Versionshinweise](/de/releases/) sagen daher, was Ihre Installation enthält.
:::

Edge Relay heißt jetzt Relay, das Produkt ist also HotLoop Relay. HotLoop Edge ist ein anderes Produkt und bleibt, wie es war.

Eine Installation, die schon läuft, funktioniert weiter, und diese früheren Bezeichner tun weiterhin, was sie taten:

| <span class="sr-only">Details</span> | Jetzt | Funktioniert weiterhin |
|---|---|---|
| Image | `ghcr.io/hotloop-io/hotloop-relay` | `ghcr.io/hotloop-io/hotloop-edge-relay` ist dasselbe Image, einschließlich `:stable` |
| Helm-Chart | `hotloop-relay` | `hotloop-edge-relay` wird weiterhin veröffentlicht. Aktualisieren Sie ein bestehendes Release mit diesem Chart, damit der Pod-Selektor gleich bleibt. Eine Neuinstallation nutzt `hotloop-relay` |
| Binärdatei im Image | `/relay` | `/edge-relay` ist dieselbe Datei |
| Umgebung | `HOTLOOP_RELAY_DEVICES_FILE`, `HOTLOOP_RELAY_PUSHED_FILE`, `HOTLOOP_RELAY_LISTEN_ADDR`, `HOTLOOP_RELAY_UPDATE_MODE` | `HOTLOOP_EDGE_RELAY_*` wird gelesen, wenn der neue Name nicht gesetzt ist. Der neue Name gewinnt, wenn beide gesetzt sind |
| Quadlet | `deploy/quadlet/relay.container` | `edge-relay.container` installiert weiterhin `edge-relay.service` und behält das Volume `edge-relay-data`. Installieren Sie nicht beide Units |
| App Store | Karte „HotLoop Relay“, Chart `hotloop-relay`, Label `HotLoop-Relay` | das Chart `hotloop-edge-relay` aktualisiert weiterhin eine unter diesem Namen installierte App. Der Titel ihrer Karte ist HotLoop Relay. Ihr Label bleibt `HotLoop-Edge-Relay`, damit der Store das Symbol findet |
| Konfigurations-Topic | `hotloop/edge-relay-config/<group>/<node>` | unverändert. Ein bereits ausgerolltes Gateway und ein Relay sprechen dieses Topic |

Ein Relay leitet Ihre Messwerte durch einen Uplink-Ausfall hindurch weiter, von einer Box ohne Datenbank. Seit 4.6.0 ist es eine zweite Binärdatei, die für sich läuft. Es ist ein Sparkplug-B-Edge-Knoten, der abfragt und weiterleitet, ohne Datenbank, ohne Weboberfläche, ohne Authentifizierung und ohne Schreibpfad. Es läuft auf einer günstigen Box oder einem kleinen Industrie-PC am Rand. Von dort leitet es alles, was es liest, an ein volles Gateway weiter, das eine echte Datenbank hat. Der Publisher ist der Sparkplug-B-Publisher, den 4.5.0 hinzugefügt hat.

Die Notiz zu 4.5.0 sagte, Edge Publish sei ein Feature, das man im vollen Gateway-Prozess einschaltet. Sie nannte das Relay „noch nicht die eigenständige, leichtere Ausgabe“, und das Relay ist diese Ausgabe.

## Ein Relay bindet nur ein, was es zum Abfragen und Weiterleiten braucht

**Eine andere Binärdatei, mit einer viel kleineren Menge an Abhängigkeiten.** Sie trägt keine Datenbank, keine Weboberfläche, keine Authentifizierung und keinen MCP-Server oder -Client. Sie hat keine Automatisierungs-Engine und kein Entitätsregister. Im Gateway sitzt kein Schalter `HOTLOOP_RELAY_MODE`, der Funktionen abschaltet. Ein Test prüft es. Er schlägt fehl, wenn eines dieser Pakete über ein gemeinsames hineinrutscht.

**Ein Relay liest und leitet weiter, und sonst nichts.** Eine Oberfläche auszuliefern, einen Schreibzugriff anzunehmen oder einen MCP-Werkzeugaufruf zu beantworten braucht jemanden, dem man die Aktion zuordnen kann. Diese Binärdatei hat absichtlich keinen, denn ein Relay entscheidet nichts und bestätigt einem Menschen nichts zurück.

**Die Konfiguration kommt aus einer Datei, und ein Relay hat keine eigene Konfigurations-API.** Geräte und Tags kommen aus einer lokalen JSON-Datei, die beim Start gelesen wird. Sie können auch aus einer Datei kommen, die das Gateway über den Broker pusht und die live gilt (siehe [Konfigurations-Push](#konfigurations-push-480)). Nichts lauscht am Relay auf eine neue Konfiguration. Der einzige Weg hinein ist die Broker-Verbindung, die es ohnehin nach außen aufbaut.

## Wie alles zusammenspielt

Intern nutzt das Relay die echte Abfrage-Engine des Gateways wieder und baut sie nicht nach. Der Code für Worker, Wiederverbindung, Backoff und Abfrageschleife läuft hier unverändert, wie er in der Produktion im Gateway läuft. Was sich unterscheidet, ist, *wohin Konfiguration und Verlauf gehen*. Das Schreiben des Verlaufs tut nichts, denn diese Binärdatei leitet weiter, statt zu speichern. Die Systemprotokoll-Aufrufe, die das Gateway in eine Datenbanktabelle schicken würde, werden zu einer strukturierten Logzeile.

Alles hinter einer Abfrage ist exakt derselbe Code, den das Gateway nutzt, wenn `HOTLOOP_EDGE_PUBLISH_ENABLED` gesetzt ist. Das umfasst den Treiber, den Tag-Bus, den Sparkplug-Publisher und die Weiterleitungswarteschlange auf der Platte. Was dieser Publisher tut, steht auf der Seite Edge Publish. Es umfasst Births, Sequenznummern, das Puffern durch einen Ausfall und das Nachspielen bei Wiederverbindung. Nichts davon hat sich hier geändert, denn diese Binärdatei ist ein anderer Weg, beim selben Aufruf `Offer()` anzukommen.

## Geräte und Tags in einer Datei beschreiben

```json
{
  "devices": [
    {
      "id": "press-01",
      "name": "Press 1",
      "protocol": "opcua",
      "address": "opc.tcp://press-01.local:4840",
      "enabled": true,
      "pollIntervalMs": 1000
    }
  ],
  "tags": [
    {
      "deviceId": "press-01",
      "name": "Zone1_Temp",
      "address": "ns=2;s=Zone1.Temp",
      "dataType": "float",
      "enabled": true
    }
  ]
}
```

Ein Tag nimmt alles, was die Tags des Gateways nehmen, `noData` eingeschlossen. Das ist eine Liste roher Werte, die „keine Messung“ bedeuten (die 0x8005 eines Recorders), jeder mit einem Grund. Ein toter Kanal liest sich dann am Relay und im Sparkplug-Strom als schlecht, statt als Zahl. Siehe [Keine-Daten-Werte](/de/iot/protocols/#werte-ohne-daten).

Die Datei nutzt dieselben JSON-Formen `Device` und `Tag`, die die eigene API des Gateways annimmt. Dieselben Regeln prüfen sie, ein Gerät braucht also ein bekanntes Protokoll und ein Tag ein Gerät, das existiert. Eine einzelne Datei kann zwei Fehler machen, die eine Datenbank fangen würde, also prüft das Relay auf beide. Es sind eine doppelt deklarierte Geräte-ID und ein Tag, das auf ein nie deklariertes Gerät zeigt.

Alle einundzwanzig Protokolltreiber des Gateways sind einkompiliert:

- OPC UA, Modbus, MQTT/Sparkplug B, EtherNet/IP, S7comm, MTConnect, HTTP, BACnet/IP, CODESYS und SNMP.
- OPC UA PubSub, Box health, Shelly, IEC 61850, ONVIF, Bambu Lab, die Text- und seriellen Protokolle und Firmata.
- UniFi Network, UniFi Protect und UniFi Access.

Das Format der Gerätedatei ist das des Gateways.

### Discovery (4.18.10)

Ein Relay kann einen MQTT-Broker nach Geräten abhören, die sich selbst melden, wie es das Gateway tut (siehe [MQTT-Erkennung](/de/iot/mqtt-discovery/)). Es liest und leitet weiter, was immer es hört, nennen Sie die Broker also in der Gerätedatei:

```json
{
  "devices": [],
  "tags": [],
  "discovery": [
    {
      "id": "yard",
      "broker": "10.0.0.5:1883",
      "username": "hotloop",
      "password": "...",
      "prefix": "homeassistant",
      "listenOnly": true,
      "tasmota": true,
      "shelly": true
    }
  ]
}
```

`id` besteht aus 1 bis 63 Kleinbuchstaben, Ziffern und `-` und ist nicht `embedded`. `broker`, `username`, `password`, `useTls` und `insecureSkipVerify` entsprechen dem, was die Gateway-Einstellungen unter MQTT annehmen, geprüft vom selben Code. `prefix` ist standardmäßig `homeassistant`, und `tasmota` und `shelly` sind standardmäßig an. Eine Datei ohne Broker ändert nichts daran, wie ein Relay läuft.

Was das Relay hört, wird zu Geräten und Tags, gemacht vom Code, den das Gateway ausführt. Dieser Code liest das Format `homeassistant/`, das eigene von Tasmota und die Status von Shelly. Sie werden wie alle anderen abgefragt und über Sparkplug weitergeleitet. Die ID eines Geräts kommt aus der ID des Brokers und daraus, wer das Gerät zu sein sagt. Sie ist jedes Mal dieselbe (`disc-<identity>-<hash>`), sodass ein Relay, das neu startet, seine Metriken gleich benennt. Ein Gerät erscheint ein paar Sekunden, nachdem es sich meldet. Ein zurückgezogenes hinterlässt im Birth des Knotens ein Rebirth. Beides kostet weder die Sparkplug-Sitzung noch die Weiterleitungswarteschlange. Auch eine gepushte Datei, die einen Broker hinzufügt oder entfernt, gilt live.

**Nichts, was es entdeckt, lässt sich scharfstellen, und keine Prüfung ist der Grund.** Jedes Tag, das die Erkennung macht, ist schreibgeschützt, wie am Gateway. Jedes Gerät, das sie anlegt, ist nicht akzeptiert, denn an einem Relay kann niemand eines akzeptieren. Ein Relay hat überhaupt keinen Schreibpfad. Ein Befehl an einen entdeckten Punkt oder an irgendeinen Punkt wird abgelehnt, bevor er in die Nähe eines Geräts kommt. Der Test bittet ein Relay mit erlaubten Schreibzugriffen, eine entdeckte Pumpe zu schalten. Dann prüft er, dass das Befehls-Topic der Pumpe still blieb.

Ein Gerät, das Sie befehligen können, erreicht ein Relay auf dem umgekehrten Weg. Sie akzeptieren es an einem Gateway, schalten die Punkte scharf, die Sie meinen, und pushen die Datei. Zwei Geräte zählen als dasselbe, wenn sie eine Identität und eine Broker-ID oder Adresse teilen. Hat die Datei eines davon, gewinnt ihre Kopie. Das Relay macht keine entdeckte Kopie, sodass ein Gerät nie zweimal weitergeleitet wird.

`listenOnly` ist standardmäßig an, das Relay veröffentlicht also nichts an diesen Broker:

- Keine Birth-Nachricht, die einen Publisher dazu bringt, sich erneut anzukündigen.
- Kein Shelly-`status_update`.
- Keine Tasmota-Leistungsabfrage.

Ein Gerät, das nur spricht, wenn es sich ändert, liest sich als unbekannt, bis es das tut. Schalten Sie `listenOnly` aus, und das ist alles, was das Relay sendet, an die Topics, die DISCOVERY.md nennt.

Ein Relay behält nichts darüber, was es gehört hat. Die Konfigurationen `homeassistant/` und von Tasmota sind auf ihrem Broker retained, sie kommen also zurück, wenn er startet. Ein Shelly nennt seine Status, wann immer sich etwas ändert. Eines, das seit dem Start des Relays still war, erscheint, wenn es spricht. Das, und keine Datenbank zu haben, um sich ein akzeptiertes Gerät zu merken, ist der Unterschied zum Gateway.

Für jeden Broker sagt `/status` unter `discovery`, ob er lauscht und verbunden ist. Es gibt auch die empfangenen, verworfenen und abgelehnten Nachrichten, die Probleme darauf und die angelegten Geräte und Tags. Wo ein Broker ist und auf welchem Topic ein Problem war, hält es aus dem Bericht heraus.

### Zugangsdaten in der Gerätedatei (4.15.0)

Der OPC-UA-Treiber des Relays ist der des Gateways. Ein Gerät kann in seinem Block `config` einen OPC-UA-`username` und ein `password` tragen. Das kann auch ein Gerät jedes anderen Protokolls: MQTT- und HTTP-Passwörter, HTTP-Header und Zugangsdaten in einer Adresse. Die Sicherheitsoptionen stehen unter [Native Treiber](/de/iot/protocols/#opc-ua-sicherheit-und-zugangsdaten). Die Zugangsdaten stehen in der Gerätedatei im Klartext, und das Relay hat keine API, hinter der man sie verbergen könnte. Die API-Schwärzung, die das Gateway in 4.15.1 bekam, gilt dafür nicht (siehe [Authentifizierung und Benutzer](/de/iot/authentication/#wo-zugangsdaten-noch-im-klartext-liegen)). Es kommt also darauf an, wo die Datei liegt:

- **Nutzen Sie im Helm-Chart `devicesSecret`.** Das Chart rendert Geräte und Tags aus seinen Werten in eine ConfigMap. Jeder, der ConfigMaps im Namespace lesen kann, kann sie lesen, und Helm hält eine Kopie im Release-Eintrag. Legen Sie für Geräte mit Zugangsdaten die ganze Gerätedatei in ein Secret unter dem Schlüssel `devices.json`. Nennen Sie dieses Secret in `devicesSecret`, und es wird anstelle der ConfigMap eingehängt, die dann nicht angelegt wird.
- **Auch eine gepushte Gerätedatei trägt sie.** Eine Datei, die mit `POST /api/fleet/{id}/config` gepusht wird, wird retained auf ein MQTT-Topic veröffentlicht. Der Broker muss TLS tragen und einschränken, wer `hotloop/edge-relay-config/#` lesen kann. Sonst kann jeder, der es abonnieren kann, jedes Zugangsdatum darin lesen. Das Relay schreibt eine gepushte Datei mit dem Modus `0600` auf sein Daten-Volume. Das ist `/data/pushed-devices.json` im Chart und in der Quadlet-Unit. Sie liegt also auch auf dem PVC und nicht in einem Secret.
- **Ein gesichertes OPC-UA-Gerät behält ein Zertifikat und einen Trust Store.** Sie liegen unter `/data/opcua-client-pki` (`HOTLOOP_OPCUA_CLIENT_PKI_DIR`), auf demselben Persistenz-Volume wie die Weiterleitungswarteschlange. Bei ausgeschalteter Persistenz des Charts ist das ein emptyDir, also macht jeder neue Pod ein neues Zertifikat. Jeder gesicherte Server muss ihm wieder vertrauen (siehe „Ohne persistentes Volume laufen“ unten). Ein anonymes Gerät auf einem ungesicherten Kanal stört das nicht. Geben Sie das Zertifikat eines Servers frei wie am Gateway, indem Sie es von `rejected/` nach `trusted/` verschieben. Tun Sie es auf dem Volume des Relays.

## Remote-Befehle (4.7.0)

Das Relay nimmt drei Sparkplug-NCMD-Befehle an. Alle drei kommen über die Verbindung, die es ohnehin nach außen aufbaut, es wird also keine eingehende Verbindung gebraucht:

- **Neustart** (`Node Control/Reboot`) gibt es seit 4.7.0. Das Relay veröffentlicht sein eigenes geordnetes NDEATH und beendet sich. Sein Supervisor bringt es wieder hoch: das `Restart=always` einer Quadlet-Unit oder das standardmäßige `restartPolicy: Always` eines Deployments.

- **Update** (`Node Control/Update`) ist ein Bediener, der das Image-Update freigibt, auf das ein Relay wartet. Es wirkt auf ein Relay, das Updates zurückhält. Siehe [Ein Relay aktualisieren](#ein-relay-aktualisieren).

Nichts auf der eigenen Seite des Relays entscheidet, wer diese senden darf. Die Flottenverwaltungsseite beschreibt den Flottenmanager am Gateway, der sie sendet. Sie nennt auch die ACL-Anforderung am Broker, die die eigentliche Autorisierungsgrenze ist.

## Ein Relay aktualisieren

Das Gateway aktualisiert kein Relay, denn es hat keinen Weg auf die Box. Das Relay kann seinen eigenen Container nicht ersetzen. „Remote-Update“ heißt daher für die beiden Installationsarten etwas anderes. Diese Seite sagt, was, denn ein Versprechen, das die Plattform nicht halten kann, ist schlimmer als keines.

**Jede HotLoop-Box folgt einer Regel: `:stable` verfolgen, nie festlegen.** Ein auf `4.17.0` festgelegtes Relay ist genau so alt wie der Tag, an dem es jemand installiert hat. Niemand denkt daran, in ein Werk zurückzugehen und es anzuheben. Das Image, dem ein Relay folgt, ist also `ghcr.io/hotloop-io/hotloop-relay:stable`, und jedes Release verschiebt dieses Tag. Was sich unterscheidet, ist, wer das Relay darauf neu startet.

### Quadlet auf einer günstigen Box oder einem kleinen Industrie-PC: Es aktualisiert sich selbst

Die Unit in [`deploy/quadlet`](/de/install/quadlet/) folgt `:stable` und trägt das Label, nach dem Podmans Auto-Update sucht. Schalten Sie den Timer einmal pro Rechner ein:

```sh
sudo systemctl enable --now podman-auto-update.timer
```

Wenn der Timer feuert, zieht Podman `:stable`. Hat sich der Digest geändert, startet es die Unit auf dem neuen Image neu. Drei Dinge machen das sicher genug, um es allein zu lassen, und alle drei wurden durch Ausführen nachgewiesen:

- **Ein Relay, das nicht zurückkommen kann, wird zurückgesetzt.** Die Unit hat einen Healthcheck (`/relay --healthcheck`, denn das Image hat keine Shell und kein curl, um einen auszuführen). Sie sagt systemd, dass sie nicht oben ist, bis er besteht. Besteht das neue Image ihn nie, setzt Podman das vorherige Image unter `:stable` zurück und startet dieses. Ein Release, das nicht starten kann, kostet auf einer Box ein paar Minuten, und das Relay bleibt nicht aus. Auf Podman 4.9 (Ubuntu 24.04) tut `Notify=healthy` allein das nicht. Podman liest es als einfaches `true` und nennt das Relay oben, sobald sein Container startet. Dann meldet es das Update als Erfolg, während das Relay tot ist. Die Unit setzt aus diesem Grund ausdrücklich `--sdnotify=healthy`.
- **Das Gateway sieht jedes Update.** Ein Relay setzt seine Version und den Digest seines Images in jedes Birth. Die Flottenliste des Gateways zeigt beide pro Relay. Es schreibt eine Zeile ins Systemprotokoll, wenn sich eines ändert. Die Zeile nennt, was es war, was es jetzt ist und beide Digests. Das ist der Audit-Verlauf, und er deckt ein Update aus jeder Ursache ab, auch eines Bedieners an der Box.
- **Ein Update lässt die Daten in Ruhe.** Die Weiterleitungswarteschlange und eine gepushte Gerätedatei liegen auf dem Daten-Volume, das ein neues Image in Ruhe lässt. Die Kosten sind das Abfragen, während das Relay neu startet, höchstens ein paar Sekunden.

Der Digest, den ein Relay meldet, ist das, was `podman image inspect --format '{{.Digest}}'` auf dieser Box ausgibt. Das Auto-Update folgt diesem Digest. Podman kann ein Image unter mehr als einem Digest kennen und listet sie unter `RepoDigests`. Das geschieht, wenn eine Registry ein anderes Manifestformat speichert als das, mit dem Podman arbeitet. Vergleichen Sie den Digest auf jedem Relay auf dieselbe Weise und nicht mit dem Header einer Registry.

### Quadlet, Updates zurückhalten, bis ein Operator freigibt (optional)

Manche Werke wollen lieber sagen, wann, etwa ein Relay an einer Linie, die während einer Schicht nicht blinken darf. Diese Wahl ist `relay-hold.conf`, ein systemd-Drop-in, und sie ist nie der Standard. Damit meldet das Relay `"updateMode": "approve"`, und der Timer ist aus. Nichts wird aktualisiert, bis ein Administrator `POST /api/fleet/{id}/update` vom Gateway sendet. Das Relay beendet sich dann mit Status 75, und systemd startet es auf dem Image, das es hat, neu. Ein separater Job wartet, bis es gesund ist, und führt `podman auto-update` aus. Das bringt das neue Image, falls es eines gibt, mit demselben Rollback. Gibt es keines, hat das Relay umsonst geblinkt. Es wurde mit einem echten Update nachgewiesen, das 30 Sekunden zurückgehalten wurde, während das Relay unberührt lief, und dann auf Freigabe übernommen wurde.

Das Zurückhalten hat zwei Kosten, die man kennen sollte:

- Der Timer muss für die ganze Maschine aus sein. Das Auto-Update von Podman wirkt auf jeden beschrifteten Container und lässt sich nicht anweisen, einen zu überspringen. Eine Box, die es für andere Dinge laufen lassen muss, kann dieses Relay nicht zurückhalten.
- Das Gateway listet, was jedes Relay jetzt ausführt, vergleichen Sie die Flottenliste also mit dem, was `:stable` ist, bevor Sie freigeben. Eine Freigabe trägt kein Image, denn dem Relay kann nur gesagt werden, auf das zu aktualisieren, dem seine eigene Unit folgt.

### Helm: Sie führen `helm upgrade` aus

Ein Pod kann sich nicht selbst ersetzen, und ein Deployment ändert Helm. Das Chart hat also kein Remote-Update. Das `image.tag` des Charts ist standardmäßig sein `appVersion`, also das Release, daher:

```sh
helm repo update
helm upgrade relay hotloop/hotloop-relay --reuse-values
```

rollt den Pod auf das neue Release aus. Die Strategie des Charts stoppt den alten Pod, bevor sie den neuen startet (`maxSurge: 0`). Die Weiterleitungswarteschlange ist eine Datei mit einem einzigen Schreiber auf einem Volume, also entsteht eine Lücke, während der neue Pod startet. Das Gateway sieht die neue Version im nächsten Birth des Relays trotzdem und protokolliert die Änderung. Unter Helm meldet ein Relay seine Version und keinen Image-Digest. Ein Container kann seinen eigenen Digest nicht sehen, und Kubernetes reicht ihn nicht nach unten. `Node Control/Update` tut hier nichts, und das Relay sagt das in seinem Log, denn Helm ist die Freigabe.

### Was das Relay dem Gateway überlässt, und warum

- **Signierte Images und eine Digest-Allowlist.** Das Gateway kann keines von beiden auf einer Box durchsetzen, auf die es keinen Weg hat. Eine Prüfung, die das Relay an sich selbst ausführt, überspringt ein kompromittiertes Relay. Podman prüft Signaturen beim Ziehen (`policy.json`), und das ist der Ort, der funktioniert. Sie richten diese Richtlinie ein, und `:stable` wird so vertraut wie jedem Tag.
- **Gestaffelter Rollout.** Jedes Relay auf einer Box folgt demselben Tag auf seinem eigenen Timer. Eine Flotte aktualisiert sich also über die Streuung des Timers und nicht in Wellen. Der Rollback oben begrenzt ein schlechtes Release. Um absichtlich zu staffeln, halten Sie die Werke, die warten sollen, mit dem Hold-Drop-in zurück und geben Sie sie in Ihrer Reihenfolge frei.

## Konfigurations-Push (4.8.0)

Eine neue Gerätedatei kann auf einem eigenen, einfachen (nicht Sparkplug) retained MQTT-Topic gepusht werden. Die Seite der Flottenverwaltung hat im Abschnitt „Konfigurations-Push“ die Seite des Gateways. Bis 4.17 hat ein Push die Datei nur bereitgestellt, das Relay fragte also bis zu einem Neustart weiter die alte Liste ab. Das machte jede Änderung an dem, was ein Relay abfragt, zu einem Neustart des Relays. Der Neustart kostete seine Broker-Sitzung und jede Gerätesitzung, die es hielt. Eine Box wie diese soll monatelang unberührt dastehen. Jetzt gilt ein Push in dem Moment, in dem er ankommt.

- **Gepusht, während dieses Relay läuft:** Die Bytes werden mit denselben Regeln geprüft, die `LoadDeviceFile` beim Booten anwendet. Sie werden in `HOTLOOP_RELAY_PUSHED_FILE` gespeichert, oder über `HOTLOOP_RELAY_DEVICES_FILE`, wenn das nicht gesetzt ist (siehe unten), und live angewendet. Das Relay speichert zuerst. Eine Liste, die lief, aber nie gespeichert wurde, würde beim nächsten Boot stillschweigend zurückfallen.
- **Ein schlechter Push wird abgelehnt, und die alte Liste läuft weiter.** Ein Push, der sich nicht parsen lässt, die Prüfung nicht besteht oder nicht gespeichert werden kann, ändert nichts. Die laufenden Geräte und die Datei auf der Platte bleiben beide, wie sie waren. Ungültig heißt ein doppeltes Gerät, ein Tag an einem Gerät, das niemand deklariert hat, oder ein unbekanntes Protokoll. Das Log sagt warum. Ebenso `/status` unter `config.rejected`, wo es der Flottenbildschirm des Gateways aufgreift.
- **Gepusht, während das Relay offline ist:** Nichts ist da, um es bis zum nächsten Boot zu empfangen. Bei diesem Boot wartet das Relay ein paar Sekunden auf einen retained Push und lädt dann seine lokale Gerätedatei. Kommt einer an, bootet es direkt darin. Ein Push, der nach diesen zwei Sekunden auftaucht, gilt live wie jeder andere.
- **Der Broker gibt den retained Push bei jeder Wiederverbindung zurück.** Das Relay kennt die Datei, die es ausführt, an ihrem sha256, also ändert dieselbe Bytefolge, die erneut ankommt, nichts.

### Was ein Live-Apply beibehält und was er ändert

Das Relay berechnet, was sich zwischen der Datei, die es ausführt, und der neuen geändert hat, Gerät für Gerät. Es berührt nur das:

- **Ein Gerät, das sich nicht geändert hat, behält seine Sitzung.** Es behält dieselbe TCP-Verbindung zur SPS und dasselbe OPC-UA-Abonnement. Seine Messwerte haben keine Lücke.
- **Ein geändertes Gerät** (Adresse, Protokoll, Abfrageintervall, Timeout, Konfigurationsblock oder Tags) wird mit der neuen Definition neu verbunden.
- **Ein neues Gerät** wird verbunden und beginnt mit der Abfrage.
- **Ein entferntes Gerät** (oder eines, das jetzt `"enabled": false` hat) wird getrennt.
- **Die Sparkplug-Sitzung bleibt bestehen.** Kein NDEATH, keine Wiederverbindung, dasselbe bdSeq, und die Weiterleitungswarteschlange bleibt unberührt. Ein Neuladen während eines Broker-Ausfalls lässt jeden gepufferten Messwert in der Warteschlange. Sie läuft leer, sobald der Broker zurück ist, genau wie ohne Neuladen.

Auf der Leitung ist das Relay ein einzelner Sparkplug-B-Edge-Node, und jedes Tag ist eine Node-Metrik mit dem Namen `device/tag`. Was sich ändert, ist der Metriksatz des Nodes. Sparkplug gibt einem Node genau einen Weg, ihn zu ändern, ein neues NBIRTH, das das letzte ganz ersetzt. Also gilt:

- **Metriken, die entfallen**, sind ein entferntes Gerät oder ein entferntes oder deaktiviertes Tag. Sie gehen noch einmal als Null in einem NDATA hinaus. Danach macht der Node ein Rebirth ohne sie, mit derselben Sitzung, demselben bdSeq und seq wieder bei 0. Das ist dasselbe Rebirth, das ein `Node Control/Rebirth` auslöst. Ein Host darf den letzten Wert einer Metrik behalten, die ein neues Birth auslässt. Der Sparkplug-Host des Gateways tut genau das, darum gibt es die Null. Mit ihr bleibt ein Ventil, das Sie vom Relay genommen haben, nicht für immer auf seinem letzten guten Messwert stehen und sieht gesund aus.
- **Neue Metriken** gehen beim ersten Abruf ihres Geräts in ein Birth, wie jede Metrik beim Booten. Ein Birth nennt nie eine Metrik, bevor ein Messwert dahintersteht.
- **Messwerte eines entfernten Tags in der Weiterleitungswarteschlange** werden verworfen, wenn die Warteschlange abfließt. Eine Logzeile zählt sie. Das Birth des Nodes trägt diese Metrik nicht mehr. Sparkplug kennt keinen gültigen Weg, Messwerte für eine Metrik zu senden, die das Birth nicht trägt. Sie zu senden hieße, einen Alias zu benutzen, von dem nie ein Host erfahren hat.

Die lokale Gerätedatei von Hand zu ändern braucht weiterhin einen Neustart. Das Relay liest sie beim Boot und wenn ein Push gelöscht wird, und beobachtet sie nicht. Unter dem Chart ist das ohnehin, was ein `helm upgrade` mit geänderten `devices` tut.

### Wo eine gepushte Datei liegt und welche Datei gewinnt

Beide unterstützten Installationsarten hängen die lokale Gerätedatei schreibgeschützt ein. Das Chart hängt sie aus einer ConfigMap (oder einem Secret) ein, die Quadlet-Unit als `:ro`-Bind. Beide laufen außerdem auf einem schreibgeschützten Root-Dateisystem. Bis 4.16.0 schrieb das Relay einen Push direkt neben diese Datei. Auf beiden Installationsarten hieß das, dass jeder einzelne Push scheiterte mit

```
a pushed config was rejected; keeping the current one and continuing to run
error="write /etc/relay/devices.json.tmp: open /etc/relay/devices.json.tmp: read-only file system"
```

und das Relay fragte weiter die alte Liste ab, obwohl das Gateway `config pushed` meldete und der Neustart durchlief. Der Fix gibt dem Push ein eigenes Zuhause:

- **`HOTLOOP_RELAY_PUSHED_FILE`** ist der Ort, an den ein Push geschrieben wird. Das Chart setzt ihn auf `/data/pushed-devices.json` auf dem PVC (`pushedDevicesFile` in values.yaml). Die Quadlet-Unit setzt denselben Pfad auf ihrem benannten Daten-Volume. Beide überdauern den Container, und das PVC überdauert ein Umplanen, was Absicht ist. Ein emptyDir wäre auch beschreibbar, ist aber weg, sobald der Pod umzieht. Ein Relay, das nach einem Node-Drain stillschweigend zu seiner alten Geräteliste zurückkehrt, hat denselben Fehler. Er braucht nur mehr Schritte.
- **Die gepushte Datei gewinnt.** Beim Boot lädt das Relay die gepushte Datei, wenn sie existiert, und sonst die lokale. Das gilt nach einem Neustart und nach einem Umplanen. Es gilt, nachdem der Broker den retained Push verloren hat (ein Mosquitto-Neustart ohne Persistenz). Es gilt auch nach einem `helm upgrade`, der `devices` oder `tags` ändert. Der Push ist die neuere, bewusste Änderung. Der Broker würde die retained Kopie ohnehin beim nächsten Boot gleich zurückgeben. Die lokale Datei gewinnen zu lassen, hielte nur einen Neustart lang. Die ersten Zeilen des Logs nennen die Datei, aus der gebootet wurde. Bei einem Push steht dort `booting from the pushed device file; the local one is ignored until the push is cleared`.
- **Zurück zur lokalen Datei** (`devices` des Charts oder `/etc/relay/devices.json` unter Quadlet) geht mit `DELETE /api/fleet/{id}/config` am Gateway. Das Löschen entfernt den retained Push am Broker, sodass ihn kein späterer Boot anwendet. Ein Relay, das gerade verbunden ist, lädt seine lokale Datei und löscht seine gepushte Datei. Es protokolliert `the config push was cleared; the local device file takes over`. Es wendet die lokale Datei live an, so wie es einen Push anwendet. Lässt sich die lokale Datei nicht laden, behält das Relay die gepushte Datei in Betrieb und auf der Platte. Es sagt das im Log und in `/status`. Sie zuerst zu löschen ließe ein Relay zurück, das bei seinem nächsten Neustart in eine defekte Datei bootet. Korrigieren Sie die lokale Datei und senden Sie das Löschen erneut. Tun Sie es, solange das Relay **online** ist, denn ein Löschen wird nicht retained. Ein Relay, das dabei offline war, erfährt nie davon und behält seine gepushte Datei. Fahren Sie es hoch und senden Sie das Löschen noch einmal, das ist gefahrlos wiederholbar.
- Eine gepushte Datei, die existiert, sich aber nicht laden lässt, wird als Fehler protokolliert. Das passiert bei einem Plattenfehler oder bei einem späteren Release mit strengeren Regeln. Das Relay bootet aus der lokalen Datei und bleibt oben.
- Ist `HOTLOOP_RELAY_PUSHED_FILE` nicht gesetzt, überschreibt ein Push `HOTLOOP_RELAY_DEVICES_FILE` selbst, so wie in 4.8.0. Das passt nur zu einer reinen Binärdatei mit beschreibbarer Gerätedatei. Dann gibt es keine getrennte Kopie, die ein Löschen verwerfen könnte.

Hat ein Push „nicht gegriffen“, sehen Sie zuerst ins Log des Relays. Es sagt, aus welcher Datei es gebootet hat, oder warum der Push abgelehnt wurde.

## Die Gesundheit des Relays über HTTP lesen

Das Relay beantwortet zwei Endpunkte, beide ohne Authentifizierung und beide nur lesend:

- `GET /healthz` sagt, dass der Prozess läuft, und nichts weiter. Ein getrenntes Gerät heißt nicht, dass dieser Prozess ungesund ist.
- `GET /status` ist ein Schnappschuss dessen, was das Relay gerade tut. Er ist eine Überwachungsfläche und keine kleinere Kopie des Glass-Bildschirms des Gateways. Er trägt keine Tag-Werte, keine Geräteadressen und keine Konfiguration.

Der `/status`-Schnappschuss gibt Ihnen:

- Gerätezahlen nach Verbindungsstatus, die Tag-Zahl, die Tiefe der Weiterleitungswarteschlange und die einkompilierte Protokollliste.
- `uplink`, das sagt, ob der Broker verbunden ist und ob ein Replay läuft. Es sagt auch, was die Weiterleitungswarteschlange hält, wie viel sie auf der Platte wiegt und was sie an ihrer Grenze verworfen hat. Siehe die Seite Edge publish, „When the uplink is down“.
- `version`, `imageDigest` und `updateMode`, die sagen, welcher Build es ist und ob es Updates zurückhält.
- `config`, das sagt, welche Gerätedatei läuft: `source` (`local` oder `pushed`), `path`, ihren sha256-`digest`, `appliedAt` und `rejected`. Das Feld `rejected` ist die letzte Datei, die das Relay abgelehnt hat, samt Grund, bis ein Push danach greift.
- `discovery`, wenn die Datei einen Broker nennt. Es sagt, wie es jedem geht und wie viele Geräte er gefunden hat (siehe [Discovery](#discovery-41810)).

`/status` meldet den Digest und nicht die Datei, sodass das Gateway ihn mit dem abgleichen kann, was es gepusht hat. Adressen und Zugangsdaten der Datei gehen nie über einen Port ohne Authentifizierung hinaus.

Vor keinem der beiden Endpunkte steht eine Authentifizierung. Ein Relay hat keine Benutzerdatenbank, keinen Sitzungsspeicher und kein Identitätssystem, aus dem man eine bauen könnte. Ein einziges gemeinsames Token wäre Theater und keine Sicherheit für zwei Endpunkte, die nichts Sensibles preisgeben. Betreiben Sie das Relay hinter dem Netzwerkperimeter, hinter dem das Gerät selbst steht. Der eigene `auth.insecure`-Modus des Gateways dokumentiert dieselbe Erwartung für einen Betrieb hinter einem vertrauenswürdigen Proxy.

## Konfiguration

| Variable | Standard | <span class="sr-only">Details</span> |
|---|---|---|
| `HOTLOOP_RELAY_DEVICES_FILE` | n/a | Erforderlich. Pfad zur oben beschriebenen Gerätedatei |
| `HOTLOOP_RELAY_PUSHED_FILE` | unset | Wo eine gepushte Gerätedatei liegt; sie gewinnt gegenüber der obigen, solange sie existiert. Muss beschreibbar und persistent sein; das Chart und die Quadlet-Unit verwenden `/data/pushed-devices.json`. Siehe [Wo eine gepushte Datei liegt](#wo-eine-gepushte-datei-liegt-und-welche-datei-gewinnt) |
| `HOTLOOP_RELAY_LISTEN_ADDR` | `:8081` | Der Server für `/healthz` und `/status` |
| `HOTLOOP_RELAY_UPDATE_MODE` | `auto` | `auto` überlässt das Aktualisieren dem Supervisor und ignoriert eine Freigabe vom Gateway; `approve` hält Updates zurück, bis eine eintrifft. Siehe [Ein Relay aktualisieren](#ein-relay-aktualisieren) |
| `HOTLOOP_IMAGE_DIGEST` | unset | Der Digest des Images, mit dem dieses Relay läuft, wie sein Supervisor ihn kennt. Die Quadlet-Unit setzt ihn vor jedem Start. Wird in `/status` und in jedem Birth gemeldet; leer ist in Ordnung |
| `HOTLOOP_LOG_LEVEL` | `info` | |
| `HOTLOOP_POLL_INTERVAL` | `5s` | Standard-Abfrageintervall; das eigene `pollIntervalMs` eines Geräts hat Vorrang |
| `HOTLOOP_MIN_POLL_INTERVAL` | `100ms` | Untergrenze, die für jedes Gerät gilt, unabhängig von seiner eigenen Einstellung |
| `HOTLOOP_POLL_TIMEOUT` | `10s` | Standard-Timeout pro Abfrage; das eigene `timeoutMs` eines Geräts hat Vorrang |
| `HOTLOOP_MAX_CONCURRENT_POLLS` | `32` | Geräte, die gleichzeitig mitten im Abruf sein können |
| `HOTLOOP_RECONNECT_MIN` / `HOTLOOP_RECONNECT_MAX` | `1s` / `60s` | Backoff-Grenzen zwischen Wiederverbindungsversuchen, mit Jitter |
| `HOTLOOP_RING_SIZE` | `120` | Messwerte pro Tag, die für Diagnosen rund um `/status` gehalten werden |
| `HOTLOOP_OPCUA_CLIENT_PKI_DIR` | `/data/opcua-client-pki` | Das Zertifikat des OPC-UA-Treibers und seine Speicher `trusted/` und `rejected/`; das eigene `pkiDir` eines Geräts hat Vorrang. Nur ein gesichertes OPC-UA-Gerät berührt es |

Die Variablennamen und Standardwerte sind mit dem `RuntimeConfig` des Gateways selbst identisch. Im Abschnitt „Polling“ der Seite zu k3s und Helm finden Sie dieselben Einstellungen als Helm-Werte. Beide Binärdateien laden diese Konfiguration über dieselbe Funktion `config.LoadRuntimeConfig()`, also gibt es keine zwei Kopien, die auseinanderlaufen könnten.

Jede `HOTLOOP_EDGE_PUBLISH_*`-Variable, die die Seite Edge publish beschreibt, gilt auch hier, mit einem Unterschied. `HOTLOOP_EDGE_PUBLISH_ENABLED` wird ignoriert, und die Weiterleitung ist immer an, denn das Veröffentlichen dessen, was es liest, ist der ganze Zweck dieser Binärdatei. Anders als am Gateway ist es keine Funktion, die man zuschaltet.

## Wogegen es gelaufen ist

HotLoop wurde mit echten Geräten und echten Servern betrieben, und am 2026-11-17 auf echter Hardware.

## Mit Helm oder Quadlet bereitstellen

Zwei unterstützte Wege, beide als Container, starten das Relay und halten es am Laufen, auch nachdem die Shell, die es gestartet hat, längst weg ist:

- **`charts/hotloop-relay`** ist ein k3s-Helm-Chart, getrennt vom eigenen Chart des Gateways (`charts/hotloop`). Ein Relay ist ein wirklich anderes Artefakt. Es läuft oft in einem anderen, kleineren Cluster als das Gateway, an das es weiterleitet. Sie deklarieren Geräte und Tags in `values.yaml`, und das Chart rendert sie in eine ConfigMap. Die Weiterleitungswarteschlange liegt auf einem kleinen PVC (lesen Sie unten „Ohne persistentes Volume laufen“, bevor Sie es abschalten).
- **`deploy/quadlet`** ist eine Podman-Quadlet-Unit. Sie ist für eine günstige Box oder einen kleinen Industrie-PC außerhalb jedes k3s-Clusters. Quadlet macht aus dem Container einen echten systemd-Dienst, der beim Boot startet, bei einem Fehler neu startet und in journald protokolliert. Die Installationsschritte stehen in der README dieses Verzeichnisses.

Beide nutzen dasselbe Image und dieselben oben dokumentierten Umgebungsvariablen.

Jedes Release veröffentlicht beides, ab 4.16.0. Das Image ist `ghcr.io/hotloop-io/hotloop-relay`:

- Tags: die Release-Version sowie `major.minor`, `major`, `latest` und `stable`. Die Quadlet-Unit folgt `stable` (siehe [Ein Relay aktualisieren](#ein-relay-aktualisieren)).
- Architekturen: amd64 und arm64, dazu 32-Bit-arm (arm/v7) ab dem ersten Release nach 4.17.0. Eine 32-Bit-OS-Installation ist genau die Box, auf der ein Relay landet.

Das Chart liegt im selben Helm-Repository wie das des Gateways:

```sh
helm repo add hotloop https://hotloop.io/hotloop/
helm install relay hotloop/hotloop-relay \
  --namespace hotloop --create-namespace \
  --set edgePublish.broker=tcp://gateway.example.local:1883 \
  --set edgePublish.group=Plant1
```

### Ohne persistentes Volume laufen

Mit `persistence.enabled=false` läuft ein Relay ohne PVC. Unter 4.16.0 lief es dann nicht einmal. Unter `/data` war nichts eingehängt, und das Root-Dateisystem ist schreibgeschützt. Das Relay starb beim Boot mit `open forward queue at /data/forward.db: no such file or directory`. Jetzt ist `/data` ein emptyDir, begrenzt auf `persistence.size`, und alles, was das Relay schreibt, landet dort.

Ein emptyDir lebt so lange wie der Pod. Ein Container-Neustart im selben Pod behält es, ein neuer Pod nicht. Einen neuen Pod bekommen Sie bei einem Node-Drain, dem Ausfall eines Nodes, einer Eviction oder einem `kubectl delete pod`. Sie bekommen ihn auch bei jedem `helm upgrade`, der das Deployment neu ausrollt. Jedes Mal verlieren Sie:

- **Die Weiterleitungswarteschlange.** Jeder Messwert, der gepuffert wurde, während der Broker aus war, ist weg, und auf der Gateway-Seite weiß nichts, dass er fehlt.
- **Eine gepushte Gerätedatei.** Das Relay bootet ohne Beanstandung wieder aus den `devices` des Charts. Das hält, bis das Gateway erneut pusht oder der Broker einen retained Push wieder einspielt. Genau dieses Versagen soll das PVC verhindern, und es abzuschalten führt Sie wieder hinein.
- **Das OPC-UA-Client-Zertifikat und den Trust-Store.** Jeder gesicherte Server muss dem neuen Zertifikat vertrauen, und der Operator muss das Zertifikat jedes Servers erneut genehmigen.

Eine unbegrenzte Warteschlange (`queueMaxBytes: 0`, der Standard sind 64 MiB) füllt bei einem langen Ausfall die Obergrenze. Dann wird der Pod evicted, und alle drei gehen auf einmal verloren. Das ist immer noch besser, als die Platte des Nodes unter allem anderen darauf zu füllen. Die Installationshinweise geben eine Warnung aus, wenn die Persistenz aus ist. Für einen Test passt das. Geben Sie einem Relay, auf dessen Messwerte es ankommt, das PVC.

### Aus dem EmberNET App Store

Der Store führt das Relay als HotLoop Relay, eines pro Node. Eine Bereitstellung aus dem Store gibt dem Chart drei Dinge mit: den Anzeigenamen (den Release-Namen), einen Node-Selector und die Tenant-Labels. Der Store hat kein Formular, um etwas anderes abzufragen. Das Relay kann ohne Broker und Sparkplug-Gruppe nicht laufen. Eine Store-Bereitstellung des Relays endet also beim Rendern. Der Fehler im Log des helm-install-Jobs nennt, was fehlt, und gibt den genauen Befehl zur Behebung aus.

Das Chart hat keinen Standard-Broker, denn kein Broker stimmt für jedes Werk. Ein Relay, das auf eine erfundene Adresse zeigt, sähe bereitgestellt aus und leitete nichts weiter. Das Relay kann auch nicht auf eine gepushte Gerätedatei warten. Ein Push kommt über die Broker-Verbindung, die es noch nicht hat.

Die Lösung ist, die beiden Werte in das einzutragen, was der Store geschrieben hat, und die Installation versucht es von selbst erneut:

```sh
# a node on the local cluster: add them under spec.valuesContent
kubectl -n default edit helmchart hotloop-relay-<node>

# a tenant on its own cluster (Fleet): add them under spec.helm.values
kubectl -n fleet-default edit helmop hotloop-relay-<node>
```

```yaml
edgePublish:
  broker: tcp://<gateway-or-broker>:1883
  group: <sparkplug group id>
```

Sobald es läuft, erscheint es in Running Apps unter dem Namen, den der Store vergeben hat. Es trägt das HotLoop-Icon, gehört zum Tenant, der es bereitgestellt hat, und hat keinen LAUNCH-Button. Das Chart setzt das Label `embernet.ai/gui-type: none`. `/healthz` und `/status` sind für eine Probe und das curl eines Bedieners da, nicht für eine Seite in einem iframe.

Relay und Gateway teilen eine Versionsnummer. Ein Release startet nicht, solange nicht beide Charts die Version des Tags tragen. Auch die Quadlet-Unit des Relays muss `:stable` folgen. Das Relay bekommt also mit jedem Release eine neue Version, ob sich sein eigener Code geändert hat oder nicht. Sie haben eine Nummer, nach der Sie fragen können, und kein Relay-Chart, das auf ein Relay-Image zeigt, das niemand veröffentlicht hat.
