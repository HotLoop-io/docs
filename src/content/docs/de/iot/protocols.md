---
title: "Native Treiber für ein SPS-Gateway"
description: "Ein SPS-Gateway mit einundzwanzig nativen Treibern: OPC-UA-Gateway, Modbus-TCP-Gateway, MQTT Sparkplug B, EtherNet/IP-Gateway, S7comm, MTConnect und HTTP."
---

:::note[Enthält auch, was noch kommt]
Ein Teil dieser Seite ist neuer als HotLoop core 4.33.1, die [Versionshinweise](/de/releases/) sagen daher, was Ihre Installation enthält.
:::

Schließen Sie die Geräte an, die Sie schon betreiben, und wissen Sie vor dem Start genau, was das Gateway spricht und wie weit jeder Treiber verifiziert ist. Diese Seite sagt auch, was bei allem anderen zu tun ist. Lesen Sie sie zuerst, und vertrauen Sie ihr, wenn etwas ihr widerspricht.

Die Liste der nativen Protokolle stammt aus den Treibern, die in die Binärdatei kompiliert sind. `/api/protocols`, der Protokollbildschirm und das MCP-Tool `describe_protocol` lesen alle dieselbe Registry, sodass der Katalog nie ein Protokoll anbieten kann, das die Binärdatei nicht hat.

## EtherNet/IP-Gateway-Software für die Fertigung

Bringen Sie EtherNet/IP-Tags in denselben Namensraum wie Modbus, OPC UA und MQTT. [Richten Sie eine kostenlose Demo ein](https://hotloop.io/free-demo/).

## Ist HotLoop ein SPS-Gateway für mehr als Modbus?

Ja. HotLoop bringt einundzwanzig native Treiber mit, darunter OPC UA, Modbus TCP und RTU, MQTT und Sparkplug B, EtherNet/IP, S7comm, MTConnect, BACnet/IP und SNMP. Jeder Treiber nennt, wogegen er getestet wurde. Als SPS-Gateway ist es ein Modbus-TCP-Gateway, ein OPC-UA-Gateway, ein MQTT-Sparkplug-B-Gateway und ein Siemens-S7-Gateway in einem Programm.

## Native Treiber

HotLoop spricht einundzwanzig Protokolle nativ, alle in eine Binärdatei kompiliert. Das sind OPC UA, Modbus TCP/RTU, EtherNet/IP, S7comm, MTConnect, BACnet/IP und IEC 61850. Dazu kommen MQTT und Sparkplug B, OPC UA PubSub, HTTP und REST sowie SNMP. UniFi Network, UniFi Protect, UniFi Access, Shelly, Firmata, ONVIF und Bambu Lab gehören ebenfalls dazu. Ebenso CODESYS, Box health und die Text- und seriellen Protokolle. Ein Treiber deckt jedes Protokoll ab, das eine Definition beschreibt (siehe [Serielle und Textprotokoll-Geräte](/de/iot/serial-protocols/)). Sie installieren kein Plugin und kaufen kein Treiberpaket. Acht weitere Protokolle (PROFINET, EtherCAT, HART, DNP3, FINS, MELSEC/SLMP, CANopen und FANUC FOCAS) kommen über den [Gateway-Modus](#alles-andere-gateway-modus) herein.

## Wogegen jeder Treiber gelaufen ist

Jeder Treiber ist gegen das echte Protokoll gelaufen, und die Kerntreiber sind auf Bare Metal gelaufen (2026-11-17). Kafka geht als Ereignisstrom hinaus.

Hersteller unterscheiden sich bei ihren Standardwerten: welche Zertifikate und Token-Richtlinien ein OPC-UA-Server anbietet, was ein BACnet-Controller in seine Objektliste schreibt, welche MIBs ein SNMP-Gerät bereitstellt, wie eine SPS ihre Daten nummeriert. Ein neues Gerät an einem neuen Standort bleibt Inbetriebnahmearbeit. Vergleichen Sie also einen bekannten Wert an der Sonde der Integration mit der Anzeige des Geräts selbst, bevor Sie einer Ansicht vertrauen.

## Native Protokolle

### OPC UA

Bevorzugen Sie dieses, wenn ein Gerät die Wahl lässt. Es browst, ist ordentlich abgesichert und abonniert.

Der Treiber **abonniert, statt abzufragen**. Der Server sendet einen Wert, wenn er sich ändert, in einer Rate, die er durchhält. Ein Client stellt nicht mehr bei jedem Scan dieselbe Frage, ohne zu wissen, ob sich etwas bewegt hat. Lehnt ein Server ein Abonnement ab, fällt der Treiber auf gebündelte Lesezugriffe zurück, statt das Gerät ausfallen zu lassen.

Er fällt auch zurück, wenn ein Abonnement gar nichts liefert. Ein Server sendet den aktuellen Wert jedes Knotens bei seiner ersten Veröffentlichung und danach erst wieder, wenn er sich ändert. Eine verlorene erste Veröffentlichung bedeutet also einen Sollwert, der so lange schlecht liest, wie die Sitzung dauert. Vergehen zehn Veröffentlichungsintervalle (mindestens fünf Sekunden) ohne Wert aus dem Abonnement, schreibt der Treiber eine Warnung ins Protokoll und löscht das Abonnement. Danach liest er die Tags bei jeder Abfrage, bis sich das Gerät das nächste Mal neu verbindet. Die OPC-UA-Clientbibliothek, auf der dieser Treiber aufbaut, kann ihre Veröffentlichungsschleife auf einem ausgelasteten Host pausiert starten und nie eine Veröffentlichungsanfrage senden; für diesen Fall gibt es das.

Er fällt auch zurück, wenn ein Abonnement stoppt, nachdem Werte angekommen sind. Die Bibliothek behält ihre Keep-alives für sich, eine gestoppte Veröffentlichungsschleife sieht also genauso aus wie eine Anlage, in der sich nichts ändert. War ein Abonnement zehn Veröffentlichungsintervalle lang still (mindestens dreißig Sekunden), liest der Treiber jeden Knoten einmal und vergleicht ihn mit dem, was das Abonnement zuletzt geliefert hat. Weicht ein Knoten in Wert oder Qualität ab, hält der Server etwas zurück, das er gesendet hätte. Der Treiber schreibt dann eine Warnung, löscht das Abonnement und liest bei jeder Abfrage, bis sich das Gerät neu verbindet. Stimmen sie überein, macht er weiter und prüft nach derselben Stille erneut. Ein gesundes stilles Abonnement kostet alle dreißig Sekunden einen gebündelten Lesezugriff.

**Adressieren Sie die Knoten über den Namespace-URI.** Das ist wichtiger, als es aussieht:

```
nsu=http://opcua.edge.server;s=Zone1_Temperature    good
ns=3;s=Zone1_Temperature                            works until it doesn't
```

Ein Namespace-*Index* wird in der Reihenfolge vergeben, in der der Server seine Namespaces lädt. Fügen Sie einen Namespace hinzu, aktualisieren die Firmware, und Index 3 wird unbemerkt zu etwas anderem: Jede Messung ist dann falsch, ohne dass irgendwo ein Fehler erscheint. Der URI ist Teil des Modells und bewegt sich nicht. `Browse` liefert genau deshalb die URI-Form zurück.

Eine einfache Zeichenkette wird als Adresse abgelehnt. Als `ns=0;s=Temperature` gelesen, würde ein Tippfehler problemlos als ein Knoten geparst, der nicht existiert, und der Tag würde für immer als schlecht gelesen. Eine explizite Form ist vorgeschrieben, damit der Fehler beim Speichern auffällt.

**Tags entdecken deklariert jeden Tag mit dem Typ, den der Server für den Knoten angibt**: Boolean ist `bool`, die Ganzzahltypen behalten ihre Breite (`int16`, `uint16`, `int32`, `uint32`, `int64`, `uint64`; SByte und Byte nehmen die nächstgrößere Größe), Float und Double sind `float`, und String, DateTime, LocalizedText und die anderen Typen, die der Treiber als Text liest, sind `string`. Ein Typ, den der Server nicht nennt, oder einer ohne besseren Namen (eine Aufzählung, eine Struktur), bleibt `float`. Bis zur unten beschriebenen Ignition-Arbeit war jeder entdeckte Tag `float`. Der Treiber las den Text eines String-Knotens trotzdem, aber der Tag sagte float, und der OPC-UA-Server des Gateways selbst veröffentlicht einen Tag mit dem Typ, mit dem er deklariert ist; ein Client dieses Servers bekam also `Bad_TypeMismatch`. Ignition zeigte Emberburns `System_Status` genau so. Vor der Korrektur importierte Tags behalten ihren Typ: Stellen Sie einen Text-Tag von Hand auf `string` um.

Konfiguration: Die Optionen für Sicherheit, Identität und Zertifikate stehen unter [OPC UA: Sicherheit und Zugangsdaten](#opc-ua-sicherheit-und-zugangsdaten). Die übrigen sind `subscribe`, `publishIntervalMs`, `samplingIntervalMs`, `queueSize`, `sessionTimeoutMs`, `browseMaxNodes`, `browseRoot` und `browseServerNodes`. Ein Optionsname, den der Treiber nicht kennt, ist ein Fehler, der die bekannten auflistet. Er ist nie eine Einstellung, die stillschweigend ignoriert wird, denn ein Tippfehler in `securityMode` würde sonst ganz ohne Sicherheit verbinden und genau wie ein funktionierendes Gerät aussehen.

**Tags entdecken lässt das eigene `Server`-Objekt des Servers weg** (`i=2253`: sein Status, seine Fähigkeiten, Diagnose, das Namespace-Array und die Konfiguration). Jeder OPC-UA-Server hat eines, und es können Hunderte von Variablen sein, die sich mit denen der Anlage mischen. Setzen Sie `browseServerNodes` am Gerät auf `true`, um sie zurückzubekommen, oder setzen Sie `browseRoot` auf `i=2253`, um hineinzuschauen; ein Browse, der dort beginnt, durchläuft ihn trotzdem.

### OPC UA: Sicherheit und Zugangsdaten

Bis 4.15.0 machte der Treiber nur anonyme, ungesicherte Verbindungen und scheiterte an jedem Server, der der Spezifikation folgt. Er fragte den Server nie, welche Identity-Token-Richtlinien er anbot, und sendete daher eine leere Richtlinien-ID, die ein konformer Server ablehnt. Dazu gehörte auch der eigene OPC-UA-Server von HotLoop. Der Treiber ermittelt jetzt die Endpunkte des Servers, wählt einen, der zum Gerät passt, und gibt die Richtlinien-ID zurück, die dieser Endpunkt aufgeführt hat.

#### Geräteoptionen

| Option | Standard | Was sie bewirkt |
|---|---|---|
| `securityMode` | `None` | `None`, `Sign` oder `SignAndEncrypt`. Weggelassen bei einer `securityPolicy` ungleich `None`, ist es `SignAndEncrypt`. |
| `securityPolicy` | die beste, die der Server für den Modus anbietet | `None`, `Basic256Sha256`, `Aes128_Sha256_RsaOaep` oder `Aes256_Sha256_RsaPss`. `Basic128Rsa15` und `Basic256` werden abgelehnt. |
| `username`, `password` | anonym | Authentifizierung mit Benutzernamen. |
| `userCertificate`, `userPrivateKey` | keine | X.509-Benutzerauthentifizierung: Die Sitzung meldet sich als der Benutzer an, dem der Server dieses Zertifikat zuordnet, ohne Passwort. Beide als PEM, gemeinsam zu setzen. Der Schlüssel ist RSA (die OPC-UA-Bibliothek signiert nur mit RSA; ein EC-Schlüssel wird mit entsprechender Meldung abgelehnt) und ist ein Geheimnis wie das Passwort: im Ruhezustand versiegelt, in jeder API-Antwort geschwärzt, nie protokolliert. Das Zertifikat ist das des Benutzers, nicht das Client-Anwendungszertifikat in `certFile`. Ist zusätzlich ein `username` gesetzt, wird das Zertifikat verwendet. Beim eigenen Server von HotLoop muss das Zertifikat zuerst einem Benutzer zugeordnet werden ([OPC-UA-Server](/de/edge/opc-ua-server/#x509-benutzerzertifikate)). |
| `allowInsecureCredentials` | `false` | Erlaubt, ein Passwort über einen ungesicherten Kanal (`securityMode` `None`) zu senden, oder wenn nichts es verschlüsselt. |
| `certFile`, `keyFile` | erzeugt | Das Anwendungszertifikat dieses Clients und sein RSA-Schlüssel, für einen gesicherten Modus. Setzen Sie beide oder keines. |
| `pkiDir` | `HOTLOOP_OPCUA_CLIENT_PKI_DIR` (`/data/opcua-client-pki`) | Wo das erzeugte Zertifikat und die Speicher `trusted/` und `rejected/` liegen. |
| `serverCertThumbprints` | keine | SHA-1- (40 Hexziffern) oder SHA-256-Fingerabdrücke (64) von Serverzertifikaten, denen ohne Datei in `trusted/` vertraut wird. Doppelpunkte und Leerzeichen werden ignoriert. |
| `insecureSkipVerify` | `false` | Akzeptiert jedes Serverzertifikat. |

Ein Gerät ohne eine dieser Optionen ist, was es immer war: anonym, über einen ungesicherten Kanal.

#### Wie der Treiber einen Endpoint wählt

Der Treiber fragt den Server über einen ungesicherten Kanal nach seinen Endpunkten. Die Spezifikation verlangt, dass Server das für die Erkennung erlauben, und es enthält nichts Geheimes, denn die Endpunktliste ist von Haus aus öffentlich. Er behält die Endpunkte, deren Sicherheitsmodus und Richtlinie zum Gerät passen, und unter diesen die Token-Richtlinie für die Identität des Geräts (anonym oder Benutzername, wenn ein `username` gesetzt ist). Das Identity-Token, das er dann sendet, trägt die Richtlinien-ID, die dieser Endpunkt aufgeführt hat; eine leere sendet er nie.

- **Er wählt nie `Basic128Rsa15` oder `Basic256`.** Beide sind von der OPC Foundation als veraltet eingestuft. Das gilt auch, wenn eine davon die höchste Sicherheitsstufe der Liste hat, so ordnen Server sie ein, und wenn eine das Einzige ist, was der Server anbietet; dann scheitert die Verbindung mit einem Fehler, der das sagt. Ein Gerät lässt sich nicht so konfigurieren, dass es eine davon nutzt, und eine Token-Richtlinie, die ein Passwort mit einer davon verschlüsseln würde, wird ebenfalls abgelehnt. Der eigene Server von HotLoop bietet beide neben den modernen Richtlinien an und kann sie nicht abschalten; das wird also gegen einen echten Server geprüft, und die Tests stellen sicher, dass der URI keiner der beiden Richtlinien in dem auftaucht, was der Treiber sendet.
- **Nennt das Gerät keine Richtlinie, bevorzugt er `Basic256Sha256`, dann `Aes128_Sha256_RsaOaep`, dann `Aes256_Sha256_RsaPss`**, welche Sicherheitsstufe der Server ihnen auch gibt. Die Reihenfolge richtet sich danach, wie weit jede verbreitet ist, nicht nach ihrer Stärke. Manche Server können mit `Aes256_Sha256_RsaPss` keinen Kanal öffnen und schließen die Verbindung, ohne zu sagen, warum; sie wird deshalb nur verwendet, wenn ein Gerät sie nennt.
- **Passt nichts, listet der Fehler auf, was der Server tatsächlich anbietet**, mit Richtlinie und Token-Richtlinien-ID jedes Endpoints, sodass sich die Konfiguration allein anhand der Meldung korrigieren lässt.

#### Das eigene Zertifikat des Clients

Jeder gesicherte Modus braucht ein Anwendungszertifikat. Nennt das Gerät ein `certFile` und ein `keyFile`, werden sie nach Prüfungen unverändert verwendet (RSA, mindestens 2048 Bit, nicht abgelaufen). Andernfalls wird bei der ersten Verwendung ein selbstsigniertes erzeugt und im PKI-Verzeichnis abgelegt: RSA-2048, fünf Jahre, die Anwendungs-URI `urn:hotloop:client:<host name>` in den Subject Alternative Names, der Schlüssel mit Modus `0600`, das Zertifikat mit Modus `0644` und die Verzeichnisse mit `0750`. Das Layout spiegelt das des OPC-UA-Servers:

```
own/cert.pem, own/key.pem   this client's certificate
trusted/                    server certificates an operator has approved
rejected/                   server certificates the driver turned away
```

Es wird bei einem normalen Start nicht neu erzeugt, sodass einem Server, dem gesagt wurde, ihm zu vertrauen, das nicht erneut gesagt werden muss. Es wird, mit einer Warnung, dass jeder Server das neue genehmigen muss, nur ersetzt, wenn es nicht gelesen werden kann, kein RSA mit mindestens 2048 Bit ist oder weniger als 30 Tage Restlaufzeit hat. Geräte, die zum selben Zeitpunkt starten, teilen sich ein Zertifikat, statt dass jedes sein eigenes schreibt.

Das Verzeichnis muss beschreibbar und persistent sein. Im Helm-Chart ist das `opcuaClient.persistence.enabled` (standardmäßig aus, weil es einer bestehenden Installation ein Volume hinzufügt); am Relay ist es das vorhandene Volume `/data`. Ohne beschreibbares Verzeichnis meldet ein gesichertes Gerät einen Fehler, der die zu setzende Variable nennt, statt mit Zertifikaten zu verbinden, die beim nächsten Neustart verloren wären.

Der **Server** muss diesem Zertifikat ebenfalls vertrauen, was eine Einstellung des Servers selbst ist. Beim eigenen Server von HotLoop ist es derselbe Handgriff: Das Zertifikat des Treibers erscheint nach dem ersten abgelehnten Versuch im Verzeichnis `rejected/` des Servers, und das Verschieben nach `trusted/` genehmigt es. Schließt ein Server die Verbindung, während der gesicherte Kanal geöffnet wird, so weisen viele Server ein Zertifikat ab, dem sie nicht vertrauen; der Fehler nennt dann die Zertifikatsdatei dieses Clients und ihren Fingerabdruck, damit der Bediener weiß, wonach er am Server suchen muss.

#### Das Zertifikat eines Servers genehmigen

Für einen gesicherten Modus oder für ein Passwort, das mit dem Schlüssel des Servers verschlüsselt werden soll, **akzeptiert der Treiber nicht jedes Zertifikat, das der Server vorlegt.** Er vertraut dem Zertifikat nur, wenn es in `serverCertThumbprints` des Geräts angeheftet oder genau das Zertifikat in `trusted/` ist. Alles andere wird nach `rejected/<thumbprint>.der` geschrieben, und die Verbindung scheitert, bevor irgendeine Zugangsdate gesendet wird, mit einer Meldung wie dieser:

```
opcua: the server at opc.tcp://plc-01:4840 presented a certificate that is not
trusted (subject "CN=PLC01", SHA-1 thumbprint 5A6DB35A..., expires 2031-09-18).
It has been saved to /data/opcua-client-pki/rejected/5A6DB35A....der. To approve
it, first check that the thumbprint matches the one the server shows, then move
that file into /data/opcua-client-pki/trusted (the next connection attempt picks
it up; no restart is needed). Alternatively pin it by adding the thumbprint to
this device's serverCertThumbprints. Until then this device will not connect
```

Prüfen Sie den Fingerabdruck an der eigenen Anzeige des Servers, bevor Sie genehmigen: Dieser Vergleich ist die gesamte Vertrauensentscheidung. Verschieben Sie die Datei dann mit `mv` nach `trusted/` (PEM- und DER-Dateien werden beide gelesen), und das Gerät verbindet sich beim nächsten Versuch, der innerhalb des Wiederverbindungsintervalls der Runtime liegt. Einige Einzelheiten:

- Vertraut wird dem exakten Zertifikat, nicht einer Kette. Ein Server, dessen Zertifikat von einer CA ausgestellt ist, wird genehmigt, indem das eigene Zertifikat dieses Servers in `trusted/` abgelegt wird, genau wie bei einem selbstsignierten. Einer CA zu vertrauen wird nicht unterstützt.
- Ein abgelaufenes, aber von einem Bediener genehmigtes Zertifikat gilt weiterhin als vertrauenswürdig, mit einer Warnung im Log bei jeder Verbindung. Eines abzulehnen, das ein Bediener genehmigt hat, triebe ihn nur zu `insecureSkipVerify`.
- Eine Datei in `trusted/`, die kein Zertifikat ist, wird übersprungen und gemeldet und macht die anderen genehmigten Server nicht unerreichbar.
- `rejected/` enthält höchstens 256 Dateien, sodass ein Server, der bei jeder Verbindung ein anderes Zertifikat vorlegt, die Platte nicht füllen kann. Darüber hinaus wird die Verbindung weiterhin abgelehnt, und die Meldung sagt, dass die Datei nicht behalten wurde und wie sich das Zertifikat trotzdem genehmigen lässt.
- `insecureSkipVerify` schaltet die Prüfung ab. Eine Partei auf dem Weg kann dann den Server vortäuschen und mitlesen, was an ihn gesendet wird, auch das Passwort. Es ist standardmäßig aus und warnt bei jeder Verbindung mit dem Fingerabdruck des Zertifikats.

Ein anonymes Gerät auf einem ungesicherten Kanal braucht nichts davon, weil nichts mit dem Schlüssel des Servers signiert oder verschlüsselt wird.

#### Zugangsdaten

Ein Passwort wird vor dem Senden abgelehnt, es sei denn, der Kanal ist gesichert und etwas verschlüsselt das Passwort. Was der Treiber entscheidet, anhand dessen, was der Server für den passenden Endpoint anbietet:

| Kanal | Benutzernamen-Token-Richtlinie des Servers | Ergebnis |
|---|---|---|
| `SignAndEncrypt` | verschlüsselt das Passwort (der übliche Fall) | verbindet |
| `SignAndEncrypt` | tut es nicht | verbindet: Der verschlüsselte Kanal trägt es, und das Log sagt es |
| `Sign` | verschlüsselt das Passwort | verbindet |
| `Sign` | tut es nicht | **abgelehnt**, außer mit `allowInsecureCredentials`. `Sign` authentifiziert Nachrichten, verbirgt sie aber nicht. |
| `None` | verschlüsselt das Passwort | **abgelehnt**, außer mit `allowInsecureCredentials`. Auf einem ungesicherten Kanal stammt der Schlüssel, mit dem das Passwort verschlüsselt wird, aus einer Antwort, die nichts authentifiziert; jeder, der den Verkehr verändern kann, kann es also wiederherstellen. Mit dem Opt-in verbindet es, mit einer Warnung. |
| `None` | tut es nicht | **abgelehnt**, außer mit `allowInsecureCredentials` |

**Ein Benutzername über `securityMode` `None` wird auch dann abgelehnt, wenn die Token-Richtlinie des Servers das Passwort verschlüsselt.** Eine Verschlüsselung, deren Schlüssel ein Angreifer wählen kann, schützt nicht vor diesem Angreifer, und auf einem ungesicherten Kanal wird das Zertifikat, mit dem das Passwort verschlüsselt wird, der Antwort des Servers auf `CreateSession` entnommen, die nichts authentifiziert (der Test unten tauscht ein Zertifikat aus und gewinnt das Passwort zurück). Der Fehler sagt das und nennt die Lösung, `securityMode` `SignAndEncrypt`. Anonyme Sitzungen sind nicht betroffen.

`allowInsecureCredentials` ist der einzige Schalter, der ein Passwort unter diesen Bedingungen hinausgehen lässt. Er ist standardmäßig aus und warnt bei jeder Verbindung, wenn er es ist, der die Verbindung erlaubt hat. Wo die Token-Richtlinie das Passwort verschlüsselt, ändert er, was ein Lauscher lesen kann, nicht, was eine Partei kann, die den Verkehr verändert: siehe [was im Netzwerk übertragen wird](#was-im-netzwerk-übertragen-wird). Auch mit ihm muss das Zertifikat des Servers zuerst genehmigt werden, wenn das Passwort damit verschlüsselt wird.

Das Passwort ist überall ein Geheimnis, wo der Treiber und die API damit umgehen:

- **API-Antworten.** Es wird in jeder Antwort, die ein Gerät zurückgibt (`GET /api/devices`, `GET /api/devices/{id}` und die Antwort auf ein Speichern), durch `[redacted]` ersetzt, sodass ein Viewer, der `devices.read` besitzt, es nicht lesen kann. Ab 4.15.1 gilt das für jede Rolle, auch den Administrator, und für die Zugangsdaten jedes Protokolls, nicht nur dieses. Wird ein Gerät mit dem Platzhalter zurückgespeichert, bleibt das gespeicherte Passwort erhalten; ein neuer Wert ersetzt es; eine leere Zeichenkette löscht es; der Platzhalter für ein Gerät ohne Passwort wird abgelehnt, statt gespeichert zu werden. Das Weglassen des Felds behält es nun (in 4.15.0 löschte es). Die vollständigen Regeln stehen unter [Authentifizierung und Benutzer](/de/iot/authentication/#gerätezugangsdaten-sind-nur-schreibbar). Der Geräteeditor der Web-Oberfläche zeigt die Konfiguration so, wie die API sie zurückgibt, und speichert, was er zeigt, womit das umgegangen wird; das Bearbeiten eines Geräts verliert also sein Passwort nicht. (Die Tests prüfen das über die API, nicht über einen Browser.)
- **Logs und Fehler.** Weder die Logzeilen des Treibers noch irgendein Fehler, den er zurückgibt, tragen das Passwort: Die Meldungen werden aus Statuscodes und den nicht geheimen Einstellungen des Geräts gebaut. Die Tests erfassen das Prozess-Log, das Log des Servers und die Fehler und durchsuchen alle nach dem Passwort.
- **MCP-Werkzeuge und -Ressourcen, der Live-Ereignisstrom, das Systemlog.** Keines gibt die Konfiguration eines Geräts zurück (jedes beschreibt ein Gerät über einen festen Satz von Feldern), und die Tests rufen jedes Werkzeug und jede Ressource auf, öffnen den Strom und lesen das Systemlog bei konfiguriertem Passwort und finden es nirgends.
- **Die Datenbank und Backups.** Das Passwort wird in der Spalte `config` des Geräts gespeichert, wie die der anderen Treiber. Bis 4.16.0 liegt es dort im Klartext, und ein Backup enthält es. Ab 4.17.0 ist es mit einem Schlüssel verschlüsselt, der außerhalb der Datenbank liegt (siehe "Encrypted at rest" weiter unten), sodass ein Dump oder Backup Chiffretext enthält. In beiden Fällen siehe [Backups und Wiederherstellung](/de/iot/backup/#sicherungsdateien-schützen) und schützen Sie die Datenbank und das Backup-Volume entsprechend.
- **Das Relay.** Auch eine Gerätedatei trägt das Passwort. Legen Sie im Helm-Chart eine Gerätedatei mit Zugangsdaten in ein Secret und benennen Sie es in `devicesSecret`; Geräte, die direkt in den Werten des Charts gesetzt sind, landen in einer ConfigMap. Eine Gerätedatei, die per Fleet-Config-Push gesendet wird, wird retained auf einem MQTT-Topic veröffentlicht, sodass der Broker TLS verwenden und einschränken muss, wer dieses Topic lesen darf.

Ein falsches Passwort ist ein klarer Fehler, in einem Versuch, ohne Hängen und ohne Wiederholung im Treiber:

```
opcua: authentication rejected: the server at opc.tcp://plc-01:4840 rejected the
user name and password for "svc-hotloop" (StatusBadUserAccessDenied). ...
```

Die Runtime wartet dann **zehn Minuten** (mit Jitter zwischen fünf und zehn), bevor sie es erneut versucht, statt ihr übliches Wiederverbindungs-Backoff (`HOTLOOP_RECONNECT_MAX`, standardmäßig 60 Sekunden) zu durchlaufen. Zwei Dinge machen eine abgelehnte Anmeldung teurer in der Wiederholung als einen Netzwerkfehler. Ein Server, der ein Konto nach wenigen Fehlern sperrt, macht jeden schnellen Wiederholungsversuch zu einem Ausfall für alle anderen, die dieses Konto nutzen. Und jede abgelehnte Anmeldung kann eine **Sitzung hinterlassen, die erstellt und nie aktiviert wurde**, auf dem Server, die gegen sein Sitzungslimit zählt, bis sie abläuft (die Bibliothek fragt zwanzig Minuten an; `sessionTimeoutMs` ändert das): Gegen den eigenen Server von HotLoop füllte ein Gerät mit falschem Passwort, das alle paar Sekunden neu versuchte, dessen Standardlimit von zwanzig Sitzungen, danach lehnte der Server jeden anderen Client mit `BadTooManySessions` ab. Ein Controller mit einer kleinen Sitzungstabelle ist noch stärker gefährdet. Das Gerät hört nicht auf, es zu versuchen; ein Server, dessen Passwort auf seiner Seite korrigiert wird, erholt sich also innerhalb von zehn Minuten, ohne dass jemand HotLoop anfasst; das Korrigieren des Passworts am Gerät oder das Aus- und Einschalten startet einen neuen Worker, der sofort einen Versuch macht.

#### Was im Netzwerk übertragen wird

Gemessen, nicht geschlussfolgert: Die Tests setzen einen aufzeichnenden Proxy zwischen den Treiber und einen Server und durchsuchen jedes Byte in beide Richtungen. Die Suche findet Bytes, von denen bekannt ist, dass sie da sind (die Endpoint-Liste des Servers, im Klartext gesendet), woran sich zeigt, dass der Proxy die Unterhaltung aufgezeichnet hat.

| Konfiguration | Passwort | Benutzername | Knoten-IDs und Werte der Tags |
|---|---|---|---|
| `SignAndEncrypt` | nicht sichtbar | nicht sichtbar | nicht sichtbar |
| `Sign` | nicht sichtbar (die Token-Richtlinie verschlüsselt es) | **lesbar** | **lesbar** |
| `None`, Benutzername, Token-Richtlinie des Servers verschlüsselt (braucht `allowInsecureCredentials`) | nicht sichtbar | **lesbar** | **lesbar** |
| `None`, anonym | nicht zutreffend | nicht zutreffend | **lesbar** |
| ein Server, der ein unverschlüsseltes Passwort anbietet, mit `allowInsecureCredentials` | **lesbar** | **lesbar** | hängt vom Modus ab |

Die letzte Zeile wird gegen einen Server geprüft, der das in Wirklichkeit nicht anbietet: Eine Partei vor einem echten Server schreibt dessen Endpoint-Liste so um, dass sie sagt, das Passwort sei unverschlüsselt, auf dem Kanal, den die Erkennung nutzt und den nichts authentifiziert. So zeigen die Tests auch die Ablehnung: Ohne das Opt-in lehnt der Treiber ab, öffnet nur die Erkennungsverbindung, und keine Zugangsdaten gehen über die Leitung. Die Endpoint-Liste ist genau das, was eine Partei auf dem Weg umschreiben kann, weshalb die Regel des Treibers auf das angewendet wird, was ihm gesagt wird, und nicht dem Server zur Durchsetzung überlassen bleibt.

Ein ungesicherter Kanal mit einem Passwort hat eine Grenze, die die Tabelle nicht zeigt und ein Test schon; deshalb lehnt der Treiber diese Kombination ohne das Opt-in ab. Das Passwort wird mit dem Zertifikat des Servers verschlüsselt, was es vor einem Lauscher schützt, und der Treiber sendet es erst, wenn dieses Zertifikat genehmigt ist. Aber das Zertifikat, mit dem die OPC-UA-Bibliothek verschlüsselt, ist das in der Antwort des Servers beim Erstellen der Sitzung, und auf einem ungesicherten Kanal ist diese Antwort nicht authentifiziert. Eine Partei, die den Verkehr verändern kann, setzt ihr eigenes Zertifikat ein, und das Passwort wird dann mit dem Schlüssel dieser Partei verschlüsselt: Der Test tut das, entschlüsselt das Passwort mit dem ausgetauschten Schlüssel und bekommt es zurück. **Über `Sign` oder `SignAndEncrypt` kann dieselbe Partei das nicht**, weil die Antwort durch Schlüssel geschützt ist, die sie nicht hat. Ohne `allowInsecureCredentials` weigert sich der Treiber, das Passwort überhaupt zu senden, und der Test zeigt, dass dieselbe Partei dann nichts bekommt; mit ihm warnt der Treiber bei jeder Verbindung. Verwenden Sie `SignAndEncrypt`, wo immer der Server es anbietet; ein ungesicherter Kanal mit einem Passwort, per Opt-in zugelassen, schützt vor einem Lauscher und nicht mehr.

#### Wiederverbindung

Die eigene Wiederverbindung der OPC-UA-Bibliothek ist abgeschaltet, und die Runtime verbindet neu. Die Bibliothek öffnet, sobald eine Sitzung verloren ist, eine neue mit den Zugangsdaten, die sie bekommen hat, und versucht es, wenn der Server sie ablehnt, sofort ohne jede Verzögerung erneut: Gemessen wurden etwa zwanzig abgelehnte Anmeldungen in zwölf Sekunden, gegen einen Server, dessen Passwort geändert worden war. So wird ein Konto für alle gesperrt, die es teilen. Jetzt lässt eine verlorene Sitzung `Poll` einen Fehler melden, der Worker der Runtime schließt den Treiber und öffnet einen neuen, und der neue ermittelt die Endpoints, prüft das Zertifikat des Servers und meldet sich erneut an, mit dem Jitter-Backoff der Runtime und dem Zehn-Minuten-Warten nach einem Authentifizierungsfehler. Ein Neustart des Servers wird auf dieselbe Weise überstanden: Das Gerät liest nach dem Neustart den neuen Wert, nachdem es sich erneut angemeldet hat, was die Tests prüfen, indem sie die Anmeldungen des Servers zählen und den Wert nach dem Neustart ändern.

Ein Gerät ohne Tags hat nichts zu lesen, und bis 4.15.2 hieß das, dass seine Abfrage überhaupt nichts sendete. Der Server schloss die ruhende Sitzung nach seinem Sitzungs-Timeout, das Gerät meldete sich weiter als verbunden, weil niemand dem Server etwas gefragt hatte, und jeder Browse scheiterte mit `BadSessionIDInvalid`, bis der Prozess neu gestartet wurde. Das trifft jedes Gerät genau in dem Moment, in dem jemand es hinzufügt und auf Tags entdecken klickt. Ignition hat es erwischt. Jetzt liest ein Gerät ohne Tags bei jeder Abfrage den Zustand des Servers, was die Sitzung am Leben hält und bemerkt, wenn sie stirbt, und ein Browse, der die Sitzung weg findet, meldet das, damit die Runtime neu verbindet.

Ein Tag, der sich seit vor Beginn der Sitzung nicht geändert hat, liest jetzt seinen aktuellen Wert mit guter Qualität. Zuvor war die Platzhalter-Messung, die beim Warten auf den ersten Wert gemeldet wurde, neuer als der Quellzeitstempel des Werts selbst, und die Runtime behält die neueste Messung und verwarf den Wert, sodass ein stabiler Tag als schlecht gelesen wurde, bis er sich das nächste Mal änderte.

#### Was getestet wurde und was nicht

OPC UA wurde gegen Ignition 8.3.9 und gegen unabhängige OPC-UA-Server betrieben, mit anonymer Anmeldung und mit Benutzername und Passwort über `None`, `Sign` und `SignAndEncrypt`, und am 2026-11-17 auf echter Hardware. Jeder Produktionsserver hat seine eigenen Gewohnheiten, welche Richtlinien er anbietet und wie er ein Zertifikat abweist; behandeln Sie die erste Verbindung zu einem Server eines neuen Herstellers daher als Inbetriebnahme.

Was Sie wissen sollten:

- Jede Verbindung fragt jetzt zuerst den Server nach seinen Endpoints, und ein Gerät ohne Sicherheitsoptionen braucht einen ungesicherten Endpoint, der eine anonyme Token-Richtlinie mit einer ID aufführt. Ein Server, der anonyme Sitzungen akzeptierte, ohne eine aufzuführen, wird mit einem Fehler abgelehnt, der auflistet, was er anbietet.
- X.509-Zertifikats- und Issued-Token-Benutzerauthentifizierung ist für den Treiber nicht implementiert. Das `certFile` eines Geräts ist sein Anwendungszertifikat.
- Vertraut wird dem exakten Zertifikat. Einer Zertifizierungsstelle zu vertrauen und Zertifikatssperrung werden nicht unterstützt.
- Sicherheitsrichtlinien mit elliptischen Kurven werden nicht unterstützt, ebenso wenig Server, die die Erkennung auf einem ungesicherten Kanal ablehnen.
- Ein Netzwerkpfad, der wegfällt, ohne dass eine der beiden Seiten das Schließen sieht, lässt das Gerät auf seinen letzten Werten, bis das Betriebssystem die Verbindung aufgibt.
- Manche Server können mit `Aes256_Sha256_RsaPss` keinen Kanal öffnen.
- Der eigene Server von HotLoop akzeptiert Passwörter bis zu 72 Bytes. Ein anderer Server kann sein eigenes Limit haben.

#### Ignition 8.3

Verifiziert gegen **Ignition 8.3.9**, die aktuelle stabile Version, im eigenen Container-Image von Inductive Automation: der Treiber von HotLoop als Client, der OPC-UA-Server von Ignition am anderen Ende, `Basic256Sha256` mit `SignAndEncrypt`, angemeldet mit Benutzername und Passwort. Browse fand die Tags von Ignition unter `nsu=urn:inductiveautomation:ignition:opcua:tags`, und die Tags `[System]/Gateway` für Uhr, CPU, Speicher und Laufzeit wurden importiert und mit guter Qualität gelesen, per Abonnement geliefert.

Ein serienmäßiges Ignition-8.3-Gateway hält Sie viermal auf, bevor HotLoop ein Wort sagen kann:

1. **Sein OPC-UA-Server lauscht nur auf localhost.** Ab Werk bindet 8.3 Port 62541 an `localhost`, sodass ein HotLoop anderswo "Verbindung abgelehnt" bekommt und sonst nichts. Setzen Sie im Gateway unter den Einstellungen des OPC-UA-Servers Bind Addresses auf `0.0.0.0`.
2. **Tags sind standardmäßig nicht über OPC UA verfügbar.** Schalten Sie Expose Tag Providers ein, sonst findet ein Browse nur die eigene Diagnose des Servers und die Geräteordner.
3. **Zertifikate, in beide Richtungen.** HotLoop lehnt das Zertifikat von Ignition ab, bis Sie es genehmigen, wie oben. Ignition lehnt das von HotLoop ab, bis Sie ihm in den Zertifikaten des OPC-UA-Servers des Gateways vertrauen. Auf der Platte bedeutet das, es von `data/config/local/com.inductiveautomation.opcua/server/security/pki/rejected/certs` nach `.../trusted/certs` zu verschieben, ohne Neustart. **Ignition benennt diese Datei nicht nach dem SHA-1-Fingerabdruck, den HotLoop protokolliert.** Öffnen Sie das Zertifikat und vergleichen Sie seinen Fingerabdruck; der Dateiname wird nicht passen, und das ist kein Zeichen für einen Betrüger.
4. **Die OPC-UA-Anmeldung ist `opcuauser` / `password`** in der Benutzerquelle `opcua-module`, bei jeder frischen Installation. Ändern Sie sie, bevor sich etwas Echtes verbindet.

In dieser Richtung wurde nur geprüft, was der Server von 8.3 ab Werk anbietet: `Basic256Sha256` und `SignAndEncrypt`.

**Auch die andere Richtung ist verifiziert: Der OPC-UA-Client von Ignition 8.3.9 liest den OPC-UA-Server von HotLoop**, angemeldet als HotLoop-Viewer, über jede Sicherheitsrichtlinie und jeden Modus, die Ignition anbietet. Einrichtung, Zertifikatsvertrauen in beide Richtungen, Stolpersteine und die Richtlinienmatrix stehen unter [OPC-UA-Server](/de/edge/opc-ua-server/#ignition-83-als-client). Dabei wurden zwei HotLoop-Fehler gefunden, beide behoben: Der Server erzeugte bei jedem Neuanlegen seines Containers ein neues Zertifikat, was das Vertrauen von Ignition nach jedem Upgrade brach, und Tags entdecken deklarierte jeden Tag als float, sodass ein Text-Tag als `Bad_TypeMismatch` bei Ignition ankam (oben).

Die Roadmap-Tabelle enthält, was jeder Lauf geprüft hat.

### OPC UA PubSub (UADP)

Das andere OPC UA: nicht ein Client, der einen Server fragt, sondern ein Publisher, der DataSets als UDP-Datagramme an alle sendet, die zuhören, per Unicast oder Multicast (OPC 10000-14, die UADP-Kodierung). HotLoop abonniert als Gerät und veröffentlicht als Einstellung.

**Abonnieren.** Fügen Sie ein Gerät mit dem Protokoll `opcua-pubsub` hinzu. Die Adresse ist, worauf gehört wird: `udp://239.0.0.1:4840` tritt einer Multicast-Gruppe bei, `udp://:4840` lauscht auf Unicast. Die Adresse eines Tags ist `<DataSetWriterId>/<field index>`, die Position des Felds im DataSet des Publishers, ab 0 gezählt: `1000/3` ist das vierte Feld, das Writer 1000 veröffentlicht. UADP trägt keine Feldnamen (sie liegen in einem DataSetMetaData, das der Publisher auf anderem Weg bereitstellt oder gar nicht), die Position ist also das, was ein Datagramm sagen kann. Ein Feld, das ein Array ist, wird Element für Element gelesen: `1000/3[17]` ist der achtzehnte Wert des Arrays, das das vierte Feld ist. Browse listet die gehörten Felder mit ihren Typen auf und ein Array als seine Elemente (die ersten 1000).

```json
{"publisherId":"2234","writerGroupId":100,"interface":"eth0","timeoutMs":30000,
 "dataSets":[{"writerId":62541,"types":["Float","UInt16","Boolean","Int32","Double"]}]}
```

- `publisherId` und `writerGroupId` beschränken ein Gerät auf einen Publisher und eine Gruppe. Leer und null nehmen alles. So teilen sich mehrere Geräte eine Adresse: Ein Publisher, der zwei WriterGroups an `udp://:4840` sendet, sind dort zwei Geräte, eines mit `"writerGroupId":1` und eines mit `"writerGroupId":2`.
- Geräte können sich Adresse und Port teilen. HotLoop öffnet dafür einen Socket (einen Beitritt, bei einer Multicast-Gruppe auf einer Karte) und reicht jedes Datagramm an jedes Gerät darauf weiter. Jedes Gerät wendet dann seine eigenen `publisherId`, `writerGroupId` und `dataSets` an, sodass jedes den vollständigen Strom seines Publishers sieht und keiner zwischen Geräten aufgeteilt wird. Der Socket schließt, wenn das letzte Gerät darauf entfernt oder gestoppt wird, und das nächste, das startet, öffnet ihn erneut. Geräte werden über die Adresse wie geschrieben zugeordnet: `udp://:4840`, `udp://0.0.0.0:4840` und `udp://[::]:4840` sind für HotLoop drei Adressen, und ob sie nebeneinander bestehen können, hängt wie immer vom Betriebssystem ab. Eine Multicast-Gruppe, der auf zwei verschiedenen Karten beigetreten wird, sind zwei Sockets. Für ein Gerät, das allein an seiner Adresse ist, ändert sich nichts.
- Gruppe, Port und Karte gehören dem Gerät: Nichts ist in HotLoop fest verdrahtet. `udp://239.192.0.1:4850` mit `"interface":"eth0"` tritt dieser Gruppe auf dieser Karte bei, und `udp://127.0.0.1:4842` lauscht auf einen Publisher auf derselben Maschine. Mehrere Geräte können gleichzeitig auf verschiedenen Gruppen und Ports lauschen oder auf derselben.
- `interface` ist die Netzwerkkarte, auf der einer Multicast-Gruppe beigetreten wird, per Name (`eth0`, `lo`) oder über eine ihrer IPv4-Adressen (`127.0.0.1`). Eine Maschine mit mehr als einer Karte braucht es. Ein Publisher auf derselben Maschine, der per Loopback an eine Gruppe sendet (`IP_MULTICAST_IF` 127.0.0.1, TTL 0, Loopback an, keine Route), wird von einem Gerät mit `"interface":"lo"` oder `"127.0.0.1"` gehört; ohne genannte Schnittstelle und ohne Route schlägt der Beitritt mit `no such device` fehl und sagt das.
- `dataSets` gilt nur für RawData, das keine Typen auf der Leitung trägt: die Feldtypen des Publishers, in Reihenfolge, damit die Bytes gelesen werden können. Variant- und DataValue-Nachrichten tragen ihre eigenen. Jeder Eintrag ist ein Typname (`"Float"`) und kann auch angeben, wie ein Block von Werten angeordnet ist: `"Float*250"` sind 250 Felder hintereinander ohne vorangestellte Länge, so schreibt es eine SPS, die einen Block REALs als einzelne Felder sendet; `"Float[250]"` ist ein Array-Feld mit höchstens 250 Werten, so geschrieben, wie der OPC-Foundation-Stack ein RawData-Array schreibt (ein Int32-Zähler, die Werte und Nullauffüllung bis 250); und `"String(40)"` ist ein auf 40 Bytes aufgefüllter String, allein oder als `"String(40)[4]"`.
- Key Frames ersetzen die Felder eines DataSets; Delta Frames ändern die, die sie nennen; Keep Alives belegen, dass der Publisher lebt. Eine verlorene Nachricht (eine Lücke in den Sequenznummern) markiert die Tags dieses DataSetWriters bis zu seinem nächsten Key Frame als **unsicher**, da ein Delta mit ihr verloren gegangen sein kann. Eine Änderung der Konfigurationsversion des DataSets lässt alle Felder vergessen, bis ein Key Frame sagt, was sie jetzt bedeuten.
- Ein Writer, der `timeoutMs` lang schweigt (30 Sekunden, wenn nicht gesetzt), wird **schlecht** gelesen, mit dieser Angabe, und ein Gerät, von dessen Publisher innerhalb des Timeouts nichts gehört wurde, ist ausgefallen. Ein Feld, das der Publisher als Bad markiert, ist schlecht, und eines, das er als Uncertain markiert, ist unsicher; der Grund ist der Statuscode.
- Die Zeit der Messung ist die des Publishers, aus dem Feld, der DataSetMessage oder der NetworkMessage, wenn sie gesetzt ist und nicht mehr als eine Minute dieser Uhr voraus liegt, andernfalls die Ankunftszeit.
- Arrays werden in Variant- und DataValue-Nachrichten gelesen (ein Int32-Zähler und die Werte, OPC 10000-6 5.2.2.16; ein mehrdimensionales kommt flach, Zeile für Zeile) und, mit einem Layout, in RawData. Ein Zähler, den das Datagramm nicht fassen kann, wird abgelehnt, bevor dafür irgendetwas angelegt wird.
- Ein Subscriber liest Daten. Was man einen Publisher fragen kann und wie ein Gerät fragt, steht weiter unten unter Metadaten und Discovery; ein Datagramm, das das Gerät nicht liest, wird abgelehnt, nach Grund gezählt und nie erraten.

**Veröffentlichen.** Aus, bis `HOTLOOP_UADP_PUBLISH_ENABLED` gesetzt ist, in Edge und Gateway (den Produkten mit dem OPC-UA-Server). Es sendet die Tags, die ein Layout nennt:

```json
{"dataSets":[{"writerId":1,"name":"press","configMajor":1,"fields":[
  {"device":"press-01","tag":"Zone1_Temp","type":"Float"},
  {"device":"press-01","tag":"Cycle","type":"UInt32"}]}]}
```

| Variable | Standard | <span class="sr-only">Details</span> |
|---|---|---|
| `HOTLOOP_UADP_PUBLISH_ADDRESS` | | `udp://239.0.0.1:4840` für eine Multicast-Gruppe, `udp://host:4840` für einen einzelnen Abonnenten |
| `HOTLOOP_UADP_PUBLISH_LAYOUT_FILE` oder `_LAYOUT` | | das Layout von oben, als Datei oder inline (die Datei gewinnt) |
| `HOTLOOP_UADP_PUBLISH_PUBLISHER_ID` | `1` | eine Zahl oder ein Text |
| `HOTLOOP_UADP_PUBLISH_WRITER_GROUP_ID` | `1` | |
| `HOTLOOP_UADP_PUBLISH_INTERVAL` | `1s` | |
| `HOTLOOP_UADP_PUBLISH_KEY_FRAME_EVERY` | `10` | höchstens so viele Intervalle zwischen Key Frames |
| `HOTLOOP_UADP_PUBLISH_DATAVALUE` | `false` | DataValue-Felder (Wert, Status, Zeit) statt Variants |
| `HOTLOOP_UADP_PUBLISH_DELTA_FRAMES` | `false` | ein DataSet, das sich geändert hat, geht zwischen Key Frames als Delta Frame hinaus (nur die geänderten Felder) |
| `HOTLOOP_UADP_PUBLISH_METADATA_EVERY` | `10` | die Feldnamen und Typen jedes DataSets werden alle so viele Intervalle angekündigt; `0` sendet keine |
| `HOTLOOP_UADP_PUBLISH_INTERFACE`, `_TTL` | die des Systems, `1` | die Karte, über die Multicast hinausgeht, und sein Hop-Limit |

Ein DataSet-Feld ist ein Tag, ein Array aus mehreren Tags oder eine Struktur, deren Mitglieder Tags sind. Ein Tag ist eine Zahl oder ein Text, deshalb werden ein Array und eine Struktur im Layout aus Tags gebaut:

```json
{"dataSets":[{"writerId":9,"name":"motor","configMajor":1,"fields":[
  {"device":"mtr","tag":"Speed","type":"Float"},
  {"name":"Zones","type":"Float","elements":[{"device":"mtr","tag":"Z1"},{"device":"mtr","tag":"Z2"},{"device":"mtr","tag":"Z3"}]},
  {"name":"Phase","members":[
    {"name":"Volts","device":"mtr","tag":"V","type":"Float"},
    {"name":"Amps","device":"mtr","tag":"A","type":"UInt16"},
    {"name":"Label","device":"mtr","tag":"L","type":"String"}]}]}]}
```

`Zones` geht als Array-Variant aus drei Floats hinaus, und seine Metadaten sagen ValueRank 1 und eine Dimension von 3; `Phase` geht als ExtensionObject in der binären Kodierung hinaus, und seine Metadaten tragen eine StructureDescription (Namensraum `urn:hotloop:uadp:types`), sodass ein Subscriber, der es noch nie gesehen hat, es auslegen kann. Der Status eines Arrays oder einer Struktur ist der schlechteste seiner Tags: Eines, das schlecht ist oder noch nicht gelesen wurde, macht das ganze Feld Bad, und es geht als sein Status und ohne Wert hinaus; eines, das unsicher ist, macht es Uncertain; seine Zeit ist die neueste seiner Tags. Der eigene Subscriber von HotLoop adressiert die Mitglieder als `9/1[0]` und `9/2.Volts`.

Jedes DataSet geht über seinen eigenen DataSetWriter hinaus, je eine NetworkMessage. Ein DataSet, dessen Werte sich geändert haben, geht als Key Frame hinaus (jedes Feld), eines, das sich nicht geändert hat, als Keep Alive, und ein Key Frame mindestens alle `KEY_FRAME_EVERY` Intervalle, damit ein spät beigetretener Subscriber konvergiert. Ein Key Frame ist vollständig, ein verlorenes Datagramm kostet also ein Intervall und keinen falschen Wert. Mit `HOTLOOP_UADP_PUBLISH_DELTA_FRAMES=true` geht ein DataSet, das sich geändert hat, stattdessen als Delta Frame hinaus, der nur die seit der letzten Nachricht geänderten Felder und ihre Positionen trägt, und der Key Frame kommt weiterhin mindestens alle `KEY_FRAME_EVERY` Intervalle; ein verlorenes Delta kostet dann bis zu so viele Intervalle mit einem veralteten Feld, das ist der Preis einer kleineren Nachricht auf einer langsamen Verbindung. Der eigene Subscriber von HotLoop liest Delta Frames. value. Ein schlechtes Tag wird als sein Status veröffentlicht und nie als sein letzter Wert; eines, von dem noch nichts gelesen wurde, als `BadWaitingForInitialData`. Werte werden auf ihren veröffentlichten Typ begrenzt, nicht umgebrochen. Nachrichtensicherheit wird nicht unterstützt, das gehört also in ein Netz, dem das Werk vertraut. Die Tags desselben Layouts kann der eigene Subscriber von HotLoop auf einer anderen Maschine lesen.

**Was bewiesen wurde.** Ein unabhängiger OPC-UA-PubSub-Stack veröffentlicht an den Subscriber von HotLoop und abonniert den Publisher von HotLoop per Multicast, und der Publisher von HotLoop wird vom eigenen Subscriber von HotLoop korrekt gelesen. **Nachrichtensicherheit.** Ein Subscriber-Gerät kann verlangen, dass die NetworkMessages seines Publishers signiert oder signiert und verschlüsselt sind (OPC 10000-14 7.2.4.4.3), mit den beiden Richtlinien, die die Spezifikation definiert, `PubSub-Aes128-CTR` und `PubSub-Aes256-CTR`:

```json
{"publisherId":"2234","security":{"mode":"signAndEncrypt","policy":"PubSub-Aes128-CTR",
 "keys":[{"keyId":1,"signingKey":"<64 hex digits>","encryptingKey":"<32 hex digits>","keyNonce":"<8 hex digits>"}]}}
```

Von Hand gesetzte Schlüssel sind statisch: auf beiden Seiten unter einer SecurityTokenId (`keyId`) gesetzt, in Hex oder base64. Sie sind Geheimnisse, werden als `[redacted]` angezeigt und beim Speichern behalten. Ein Gerät, das zwei Schlüssel hält, nimmt einen Publisher an, der von einem zum anderen wechselt. Ist `security` gesetzt, wird eine Nachricht, die nicht signiert ist (oder bei `signAndEncrypt` nicht verschlüsselt), die unter einem anderen Schlüssel signiert ist oder unterwegs verändert wurde, abgelehnt und gezählt (`unsecured`, `signature`, `security_key`), bevor irgendetwas darin gelesen wird. Der Publisher signiert mit `HOTLOOP_UADP_PUBLISH_SECURITY_MODE` (`sign` oder `signAndEncrypt`), `_POLICY`, `_KEY_ID`, `_SIGNING_KEY`, `_ENCRYPTING_KEY` und `_KEY_NONCE`.

**Security Key Service.** Rotierende Schlüssel kommen von einem Security Key Service (OPC 10000-14, Abschnitt 8), dem Pull-Modell: Ein Publisher oder ein Subscriber ruft `GetSecurityKeys` (die Methode am PublishSubscribe-Objekt, `i=15215`) über eine signierte und verschlüsselte OPC-UA-Sitzung mit einem Benutzernamen auf und bekommt die Schlüssel einer SecurityGroup: die Policy, die erste SecurityTokenId, einen ByteString für jeden Schlüssel (der Signierschlüssel, der Verschlüsselungsschlüssel und die Key-Nonce hintereinander), die Zeit bis zum nächsten Schlüssel und die Lebensdauer des Schlüssels. Ein Gateway oder ein Edge ist einer: Er hält die Gruppen in `HOTLOOP_UADP_SKS_GROUPS` (eine JSON-Liste, eine Gruppe namens `default`, wenn nicht gesetzt; `HOTLOOP_UADP_SKS_ENABLED=false` schaltet ihn aus):

```json
[{"id":"press","policy":"PubSub-Aes256-CTR","keyLifetime":"30m","maxFutureKeys":2,"maxPastKeys":1,"users":["plc-gw"]}]
```

Der Dienst erzeugt einen neuen aktuellen Schlüssel, wenn die Lebensdauer des alten abgelaufen ist, und hält die künftigen schon bereit, sodass ein Client, der sie geholt hat, über den Wechsel hinweg weiterläuft; TokenIds steigen um eins und beginnen nach 4294967295 wieder bei 1. Die Methode wird nur auf einem Sign-and-Encrypt-Kanal beantwortet (sonst `BadSecurityModeInsufficient`), nie einer anonymen Sitzung, und nur einem HotLoop-Benutzer, der Tags lesen darf und die Berechtigung `pubsub.keys` hat (die Rolle admin hat jede Berechtigung; jeder andere Benutzer bekommt sie in einer ausdrücklichen Berechtigungsliste), für die Gruppen in der `users`-Liste der Gruppe oder für jede Gruppe, wenn sie keine nennt. Jeder Aufruf steht im Systemlog. Die Sitzung des Benutzers hat die Rolle SecurityKeyServerAccess, die Call hat und sonst nichts; das Konto ist außerdem ein Observer, liest also, was ein Observer liest. Eine Gruppe, die es nicht gibt, wird beantwortet wie eine, die der Benutzer nicht haben darf.

Ein Publisher holt seine Schlüssel von einem Dienst mit `HOTLOOP_UADP_PUBLISH_SKS_GROUP` und `HOTLOOP_UADP_PUBLISH_SECURITY_MODE`: Ist `_SKS_ENDPOINT` leer, ist es der Dienst dieses Prozesses selbst, sonst der eines anderen Servers (`_SKS_USER`, `_SKS_PASSWORD`, `_SKS_PKI_DIR`, `_SKS_POLICY_URI`, `_SKS_FUTURE_KEYS` und `_SKS_INSECURE_SKIP_VERIFY` für ein Labor). Ein Subscriber-Gerät holt sie mit `"security":{"mode":"signAndEncrypt","sks":{"endpoint":"opc.tcp://gw:4840","username":"plc-gw","password":"...","group":"press"}}`. Das Zertifikat des Clients ist das des OPC-UA-Treibers (`pkiDir`, beim ersten Gebrauch erzeugt) und muss vom Dienst als vertrauenswürdig geführt werden; das des Dienstes kommt in `trusted/` dieses Verzeichnisses oder wird nach `rejected/` geschrieben, um durch Verschieben freigegeben zu werden. Die Policy ist die der Gruppe. Ein Publisher ohne Schlüssel sendet nichts und sendet nie ungesichert, was er sichern sollte. Der Schlüssel-Client ist der des OPC-UA-Treibers (dieselbe Endpoint-Wahl und dieselbe Vertrauensliste für Zertifikate), sodass kein zweiter OPC-UA-Stack in IoT oder das Relay gelinkt wird. Die Schlüssel werden nach jeder Rotation neu geholt; ein fehlgeschlagenes Holen wird mit immer längerer Wartezeit bis zu fünf Minuten wiederholt, und die gehaltenen Schlüssel werden weiter benutzt, bis sie ablaufen. Das Passwort ist ein Geheimnis, angezeigt als `[redacted]`.

**Metadaten und Discovery.** Ein Publisher gibt bekannt, wie seine DataSets heißen und woraus sie bestehen, als Discovery-Antwort mit einem DataSetMetaData, bei großen in Stücken (7.2.4.4.4, 7.2.4.6). Ein Subscriber-Gerät liest sie: Die Felder werden im Browse benannt (`writer1001_<field name>`), ein RawData-DataSet braucht keine `dataSets`-Typen in der Konfiguration, weil die Metadaten es auslegen, und ein DataSet, das seine Konfigurationsversion ändert, beginnt mit seinem nächsten Key Frame von vorn. Die `dataSets` der Konfiguration haben weiterhin Vorrang, wenn beide da sind. **Discovery-Anfragen.** Ein Subscriber-Gerät fragt seinen Publisher in einer Discovery-Anfrage (7.2.4.6) nach dem, was ihm fehlt, und nach nichts anderem: das DataSetMetaData eines DataSetWriters, den es hört und für den es keine Metadaten hat (oder aller Writer, bevor es einen gehört hat), die OPC-UA-Endpoints des Publishers und die Konfiguration der DataSetWriter, die es gehört hat (die WriterGroup, die Namen der Writer, Key-Frame-Zählungen und Feldinhalt). Ein Multicast-Gerät fragt auf seiner Gruppe; ein Unicast-Gerät fragt die Adresse, von der seine Datagramme kommen, auf Port 4840 (`discoveryPort`). Jede Art wird höchstens alle zehn Sekunden gefragt, und ein Publisher, der nicht antwortet, wird seltener gefragt, bis zu alle fünf Minuten. `"discovery":false` in den Optionen des Geräts schaltet es aus. Was zurückkommt, steht in den Statistiken des Geräts (`Endpoints`, `WriterConfigs`). Ein Publisher antwortet (`HOTLOOP_UADP_PUBLISH_DISCOVERY`, an; `_DISCOVERY_LISTEN` für die Unicast-Adresse, auf der er hört, standardmäßig `udp://:4840`): die Metadaten der erfragten DataSets, eine Antwort, die `BadNotFound` für eine DataSetWriterId sagt, die er nicht hat, seine Endpoints (jeder Endpoint des OPC-UA-Servers dieses Prozesses, mit seinem Zertifikat) und ein WriterGroupDataType mit seinen DataSetWriters. Die Antwort geht an die Adresse, an die der Publisher publiziert, nie an den, der gefragt hat, sodass eine Anfrage ihn nicht auf jemand anderen richten kann, und eine Anfrage, die eben beantwortet wurde, wird nicht noch einmal beantwortet. Ein gesicherter Publisher hört nur Anfragen, die genauso gesichert sind. Ein Subscriber versiegelt jede Anfrage mit einem einzigen Sealer, sodass der Zähler der Nachrichten-Nonce von Anfrage zu Anfrage steigt (die Bibliothek der OPC Foundation verwirft einen Zähler, den sie schon gesehen hat). Eine Antwort wird gelesen, ob ihre Strukturen bloß sind, wie ein Siemens-Publisher sie schreibt, oder jede eine UInt32-Länge davor trägt, wie die Bibliothek der OPC Foundation sie schreibt (ihre Rahmung steht nicht in OPC 10000-14 1.05: 7.2.4.1, 7.2.4.6.4 Tabelle 170 und 7.2.4.6.6 Tabelle 172 geben die bloße Part-6-Kodierung an); HotLoop schreibt sie bloß.

**Strukturfelder, Ereignisse.** Ein Feld, das laut Metadaten eine Struktur ist, wird als seine Member gelesen, die ein Tag als `1001/0.Value` adressiert (und `1001/7[2].Angle` für ein Element eines Arrays von Strukturen); eine in einem Variant gesendete Struktur wird gelesen, wenn die Metadaten sie beschreiben. Strukturen mit optionalen Feldern und Unions werden namentlich gemeldet, nicht geraten. Eine Event-DataSetMessage wird wie die Felder angewandt, die sie trägt, und lässt den Rest in Ruhe (`Events` in den Statistiken des Geräts); ihr Layout ist das eines Key Frames (7.2.4.5.7), aus der Spezifikation gelesen. Manche Publisher schreiben einen FieldCount vor einen RawData-Key-Frame, was die Spezifikation nicht tut; dem Gerät wird das mit `"rawFieldCount":true` gesagt.

### CODESYS

Eine SPS, die eine CODESYS-Control-Runtime ausführt (Linux SL, ARM64, kostengünstiges ARM-Gerät, Windows, die virtuelle SPS), gelesen und geschrieben über die Namen, die ihr Programmierer den Variablen gegeben hat: `Application.GVL_Line.rTemp`, keine Knoten-ID. Es ist der OPC-UA-Treiber mit dem, was eine CODESYS-SPS zusätzlich braucht, sodass alles unter [OPC UA: Sicherheit und Zugangsdaten](#opc-ua-sicherheit-und-zugangsdaten) auch für ihn gilt und seine Optionen diese Optionen sind.

**Die eigenen Alarme der SPS.** Ein Projekt mit einer Alarm Configuration hält seine Alarme im Alarmmanager der SPS. Mit dem Baustein der HotLoop-Alarms-Bibliothek im Projekt (siehe [Alarme einer CODESYS-SPS](/de/iot/codesys-alarms/)) zeigt HotLoop diese Alarme in seiner Alarmliste, vom Moment an, in dem das Gerät verbunden ist, und eine in HotLoop gemachte Quittierung geht zurück an den Alarmmanager. Live geprüft gegen eine echte CODESYS-Control-for-Linux-SL-4.22.0.0-Laufzeit: Auslösen, Quittieren, Zurücksetzen und Bestätigen.

**Warum der OPC-UA-Server, und was das für die SPS bedeutet.** CODESYS dokumentiert einen einzigen Weg, wie ein Dritter die Variablen eines Controllers lesen kann, und das ist der OPC-UA-Server der Runtime selbst: Die Symbol Configuration der Anwendung (oder, ab CODESYS 3.5 SP18, ein IEC Symbol Set unter dem Communication Manager) sagt, welche Variablen mit welchem Zugriff veröffentlicht werden, und der Server stellt sie bereit. Das Kanalprotokoll des CODESYS Gateways ist für Dritte nicht dokumentiert, und dieser Treiber spricht es nicht. Die SPS muss also veröffentlichen, was Sie sehen wollen:

1. Fügen Sie in der IDE der Anwendung eine **Symbol Configuration** hinzu, mit eingeschaltetem *Support OPC UA features*, und haken Sie die Variablen an, oder markieren Sie sie in der Deklaration mit `{attribute 'symbol' := 'readwrite'}` (`'read'` für nur lesend).
2. Laden Sie herunter. Eine SPS ohne Symbol Configuration beantwortet die Einrichtung mit einer Meldung, die sagt, dass eine hinzugefügt werden muss.
3. Eine Variable ist von HotLoop aus nur beschreibbar, wenn ihr Symbol `readwrite` ist und der Benutzer, als der sie verbindet, sie schreiben darf (die *Symbol Rights* des Geräts). HotLoop liest die Zugriffsstufe und sagt, welches von beiden einen Schreibvorgang abgelehnt hat.

Quellen: [CODESYS help, Symbol Configuration](https://content.helpme-codesys.com/en/CODESYS%20Communication/_cds_symbolconfiguration.html) und [IEC Symbol Set](https://content.helpme-codesys.com/en/CODESYS%20Communication/_comm_symbol_configuration.html) (der Symbolname ist `<application>.<POU>.<variable>`, der Zugriff ist Lesen, Schreiben oder Ausführen pro Symbol, die Rechte der Gruppen stehen im Reiter Symbol Rights des Geräts, und OPC UA braucht ein Zertifikat auf dem Controller); das [PLCopen OPC UA information model for IEC 61131-3](https://www.plcopen.org/download_file/view/16bedd4c-ff89-4abd-917a-18f419a7a29e/) (Version 1.02, das Layout unten); OPC UA Part 5 (OperationLimits). Die Knoten-IDs sind die, die eine 4.22.0.0-Runtime beantwortet hat, gegen die dieser Treiber geschrieben wurde; die genaue Schreibweise von `|var|` ist die der Runtime, kein veröffentlichter Vertrag, weshalb ein Tag über das Symbol adressiert wird und der Treiber die Knoten-ID baut.

**Layout.** Die Runtime veröffentlicht im `DeviceSet` von OPC UA Device Integration ein Gerät für die SPS, darunter `Resources` und darunter die Anwendung, mit `GlobalVars` (den Variablenlisten) und `Programs` darunter. Der Knoten einer Variablen ist `ns=<n>;s=|var|<device>.<application>.<list or program>.<variable>` im Namespace `CODESYSSPV3/3S/IecVarAccess`. Der Treiber findet Gerät und Anwendung durch Browsen, sodass ein Tag überlebt, wenn das Projekt umbenannt wird.

**Adressen.** Ein IEC-Symbol, mit oder ohne die Anwendung:

```
Application.GVL_Line.rTemp        a variable of a variable list
GVL_Line.rTemp                    the same; the application is assumed
Application.PLC_PRG.nCount        a program's variable
GVL.motors[2].speed               a field of an element of an array of structures
nsu=CODESYSSPV3/3S/IecVarAccess;s=|var|CODESYS Control for Linux SL.Application.GVL.x
                                  a node id, if you have one
```

**Tags entdecken** listet auf, was die Anwendung exportiert, mit den Typen, die sie hat: Ein STRING ist `string`, ein BYTE `uint16`, eine TIME `int64` (Millisekunden), eine Aufzählung `int32`, die Ganzzahlbreiten behalten ihre, REAL und LREAL sind `float`. Die Runtime sagt, dass ein STRING, BYTE oder eine TIME ein Typ des PLCopen-Modells ist (zum Beispiel `ns=3;i=3013`); der Treiber folgt seinen `HasSubtype`-Referenzen bis zum Standardtyp, von dem er eine Art ist, wodurch auch ein Schreibvorgang auf ein BYTE als Byte gesendet wird. Jede Variable trägt den Zugriff, den ihr Symbol bekommen hat. Eine Struktur und ein Array werden durchlaufen: ein Punkt pro Feld und pro Element. Er lässt die eigenen Eigenschaften der Runtime (`|vprop|`), die Taskliste und das Server-Objekt weg.

Ein Array listet seine ersten 32 Elemente (`arrayElements`), weil ein Puffer mit tausend Elementen nicht tausend Dinge für eine Glass-Bildschirmseite ist und ein Tag ohnehin jedes Element über sein Symbol adressieren kann. Die Liste endet bei `browseMaxNodes` und sagt das; `browseRoot` auf ein Symbol gesetzt (`Application.GVL_Demo`) listet einen Teil der Anwendung. Das Browsen erfolgt breitenorientiert, sodass die Variablen einer Liste vor den Elementen ihrer Arrays kommen, und die Antworten werden auf eine Größe begrenzt, die die Runtime akzeptiert (sie schließt die Verbindung bei einer Antwort aus hundert Arrays mit tausend Elementen).

Konfiguration: die OPC-UA-Optionen, und `device` (der Name der SPS, nur wenn die Runtime mehr als eine auflistet), `application` (nur wenn keine Application heißt), `arrayElements`, `alarmSymbol` (der Block HotLoop Alarms, nur um seine Suche zu überspringen). Eine falsch geschriebene Option ist ein Fehler, der die gültigen auflistet. Das Passwort ist ein Geheimnis, gespeichert und geschwärzt wie jedes Gerätegeheimnis.

**Was die Runtime von einem Client verlangt.** Sie veröffentlicht `OperationLimits` von 100 für Lesevorgänge, Browses und überwachte Elemente pro Anfrage und lehnt eine größere mit `BadTooManyOperations` ab. Der Treiber liest diese Limits beim Verbinden und schneidet jede Anfrage darauf zu, für jedes OPC-UA-Gerät (eine CODESYS-Runtime war die erste, bei der das wichtig wurde: Davor meldete der Treiber jeden entdeckten Tag als float und las keinen der Tags eines Geräts mit mehr als 100). Das Sampling steht standardmäßig auf einer Sekunde und die Queue auf einem Element, weil eine SPS einen Zyklus einzuhalten hat und ein Ignition-Gateway, das sie schon liest, sie nicht weggenommen bekommen soll; setzen Sie `samplingIntervalMs`, um mehr anzufordern.

**Downloads, Neustarts und eine verlorene Verbindung.** Ein Neustart der Runtime oder ein neu geladenes Programm beendet die Sitzung. Das Gerät wird getrennt, jeder Tag wird mit dem Grund "die Runtime der SPS antwortet nicht" als schlecht gelesen, und HotLoop verbindet sich von selbst mit Backoff neu und liest die Symbole, wie sie jetzt sind. Ein Symbol, das gelesen wurde und zweimal hintereinander als verschwunden abgelehnt wird, gilt als Download, bei dem die Runtime die Sitzung behalten hat, und die Sitzung wird für dieselbe Wiederverbindung aufgegeben. Ein Tag für eine Variable, die das Programm nicht hat, wird mit dem Grund des Servers als schlecht gelesen und löst keine Wiederverbindung aus.

**Den OPC-UA-Server der Runtime absichern.** Eine CODESYS-Control-Runtime bietet nur ungesicherte Endpoints an, bis ihr OPC-UA-Server ein Zertifikat hat, und dann auch die Richtlinien ihrer `CommunicationPolicy` (standardmäßig AES128-SHA256-RSAOAEP, Basic256Sha256, AES256-SHA256-RSAPSS) mit Sign und SignAndEncrypt. CODESYS dokumentiert, wie man dieses Zertifikat im Security Screen erstellt (CODESYS Security Agent, Devices, der Controller, OPC UA Server) und einem Client vertraut, indem man sein Zertifikat von "Certificates in Quarantine" nach "Trusted Certificates" verschiebt. Die PLC-Shell der Linux-Runtime tut dasselbe ohne die IDE, mit Befehlen, die CODESYS für die PLC-Shell des Geräteeditors auflistet (`cert-getapplist`, `cert-genselfsigned <n>`, `cert-getcertlist quarantine`, `cert-export`, `cert-import trusted`), über den Unix-Socket, den die Linux-Runtime dafür dokumentiert (`/var/opt/codesyscontrolapi/plcshell.sock`, "Accessing the PLC Shell"). Stellen Sie das Gerät auf `securityMode` `SignAndEncrypt` mit einer `securityPolicy`, verbinden Sie einmal (das eigene Zertifikat von HotLoop landet in der Quarantäne der Runtime, und die Verbindung wird mit einer Meldung abgelehnt, die das sagt), vertrauen Sie diesem Zertifikat, und das Gerät liest.

**Eine Runtime ohne Lizenz stoppt sich selbst.** Eine CODESYS-Control-Runtime ohne Lizenz läuft im Demomodus und fährt nach etwa zwei Stunden herunter (das Log der Runtime sagt bei jedem Start `no runtime license - running in demo mode(~2 hours)`). Von der Seite von HotLoop aus ist das ein Neustart der Runtime wie jeder andere: Das Gerät wird getrennt mit "die Runtime der SPS antwortet nicht" und kommt von selbst zurück, sobald etwas die Runtime wieder startet (die Neustartrichtlinie eines Containers, eine systemd-Unit). Nichts in HotLoop zählt die zwei Stunden oder behandelt das Stoppen anders, und nichts startet die Runtime für Sie neu; eine Runtime, die nicht wieder gestartet wird, bleibt getrennt. Ausgeführt gegen eine 4.22.0.0-Runtime in einem Container ohne Lizenz: Sie stoppte sich selbst 2 Stunden 5 Minuten nach dem Start, mit Exit-Code 0; die Neustartrichtlinie des Containers startete sie 31 Sekunden später erneut, ihre Anwendung lief 82 Sekunden danach, und das Gerät las 35 Sekunden nach dem Start der Anwendung wieder gut (2 Minuten 28 Sekunden nach dem Stopp), ohne Handgriff.

**Schreiben.** Ein Tag ist schreibgeschützt, bis jemand es als beschreibbar markiert, wie bei jedem Gerät, und nichts, was ein Setup anlegt, ist es. Danach gilt Safe writes wie bei OPC UA, mit der Hälfte der SPS davor: Ein Schreibzugriff auf ein Symbol, das schreibgeschützt exportiert ist oder das der Benutzer nicht schreiben darf, wird in den Worten der SPS abgelehnt und nie gesendet.

**Einrichten über geführte Integrationen** (`codesys`): die Adresse der Laufzeit, die OPC-UA-Sicherheitsfragen und optional eine erste Glass-Seite der behaltenen Punkte (die Seite, die WebVisu gewesen wäre; siehe [Geführte Integrationen](/de/iot/integrations/#codesys)). Geprüft gegen eine 4.22.0.0-Laufzeit in einem Container; die Statustabelle sagt, was das nicht ist.

### Modbus TCP/RTU

Das Arbeitstier von 1979. SPSen, Frequenzumrichter, Energiezähler, RTUs und der Rückfall jedes Gateways, das nichts Besseres hat.

```
holding:100:float32:CDAB    a float across registers 100-101, word-swapped
holding:40:bit3             bit 3 of register 40
holding:200:string16        16 characters from register 200
input:12:int16              a signed input register
coil:5                      a single coil
```

**Die Wortreihenfolge** ist die Einstellung, die man am häufigsten falsch macht, und ein mit falscher Reihenfolge gelesener float ist auf einem Bildschirm nicht offensichtlich falsch, sondern eine plausible Zahl, die nicht der Wahrheit entspricht. Alle vier Permutationen werden unter den Namen unterstützt, die die Herstellerhandbücher drucken: `ABCD`, `CDAB`, `BADC`, `DCBA`. Setzen Sie einen Gerätestandard mit `byteOrder` und überschreiben Sie ihn pro Tag mit dem vierten Adressfeld.

**Die Adressierung** ist roh und nullbasiert. Wenn Ihre Pläne die traditionelle Nummerierung im Stil von 40001 verwenden, setzen Sie `oneBased: true` und schreiben Sie die Nummern aus den Plänen: `holding:40021` und `holding:400021` sind beide Register 20, `input:30002` ist Eingangsregister 1, und ein schlichtes `holding:21` ist ebenfalls Register 20. Sich um eins zu irren, ist der älteste Modbus-Fehler überhaupt.

Lesezugriffe werden zu Blöcken zusammengefasst: Benachbarte und fast benachbarte Register werden zu einer Anfrage. `maxGap` steuert, wie viele ungenutzte Register es wert sind, gelesen zu werden, um eine zweite Runde zu sparen (Standard 8), `maxBlock` begrenzt eine einzelne Anfrage (Standard 120, Protokollgrenze 125). `maxBitBlock` tut dasselbe für Coils und Discrete Inputs (Standard wie `maxBlock`, Protokollgrenze 2000). Hat eine Box einen Port, der mehrere VLANs mit demselben Subnetz führt, bindet `networkInterface` den Socket des Geräts an eines davon, etwa `enp2s0.14`, sodass jede Anfrage auf dem VLAN hinausgeht, das Sie genannt haben.

Das Schreiben eines einzelnen Bits eines Holding-Registers ist ein Read-Modify-Write, weil Modbus dort kein atomares Bit-Setzen kennt. Die anderen fünfzehn Bits bleiben erhalten.

### MQTT und Sparkplug B

Einfaches MQTT oder Sparkplug B als **vollständige primäre Host-Anwendung**.

Einfache Topics:
```
mqtt:plant/line1/temperature              a scalar payload
mqtt:plant/line1/state|data.temperature   JSON, extracted by path
mqtt:plant/+/flow                         wildcards work
```

Sparkplug-Metriken:
```
spb:GroupId|EdgeNodeId|DeviceId|Metric/Name
spb:Plant|Edge1||Node/Uptime               empty device = a node-level metric
```

Als primärer Host tut der Treiber, was die Spezifikation verlangt und die meisten Integrationen auslassen:

- Veröffentlicht eine retained `STATE`-Geburt mit passendem Will, damit Edge-Nodes den Ausfall des Hosts sehen, statt ihn aus einem Timeout zu erschließen. Standardmäßig die Sparkplug-3.0-Form (`spBv1.0/STATE/<host>` mit JSON); setzen Sie `legacyState` für die String-Form `ONLINE`/`OFFLINE` vor 3.0.
- Verfolgt die laufende Sequenznummer jedes Nodes und bittet einen Node um einen Rebirth, wenn er eine überspringt, weil eine Lücke bedeutet, dass Nachrichten verpasst wurden und der Alias-Tabelle nicht mehr zu trauen ist.
- Fordert nach seiner eigenen Wiederverbindung einen Rebirth an. Ein Host, der weg war, hat keine Ahnung, was sich geändert hat, während er fort war.
- Ordnet `NDEATH` über `bdSeq` dem `NBIRTH` zu, sodass ein Todeszertifikat, das von einer früheren Sitzung übrig ist, die aktuelle nicht beenden kann.

Die Nachrichtenreihenfolge wird erzwungen. Das gleichzeitige Zustellen von Sparkplug-Nachrichten ordnet sie um, was einen gesunden Node aussehen lässt, als verliere er Nachrichten, und einen Rebirth-Sturm auslöst.

### EtherNet/IP (CIP)

Allen-Bradley ControlLogix, CompactLogix und Micro820. Tags haben Namen, sodass der Controller gefragt werden kann, was er enthält.

```
Temperature                    type from the tag's declared dataType
Speed:dint                     an explicit type wins
Program:MainProgram.Speed      a program-scoped tag, the colon is part of the path
Zones[0].Heater.On:bool        array elements and UDT members
```

CIP ist stark typisiert, und der Controller lehnt einen Lesevorgang ab, dessen deklarierter Typ nicht passt, sodass der Typ von irgendwoher kommen muss. Er wird dem `dataType` des Tags entnommen oder einem Suffix `:type`, das Vorrang hat. Unbekanntes fällt auf `REAL` zurück, was die meisten Prozesswerte sind.

Lesevorgänge werden zu Multi-Service-Anfragen gebündelt und fallen auf einzelne Lesevorgänge zurück, wenn ein Bündel scheitert, damit ein fehlerhafter Tag-Pfad nicht die anderen neunzehn blind macht.

### S7comm

Siemens S7-300, 400, 1200 und 1500, über ISO-on-TCP nach Rack und Slot.

```
db1:0:real        a REAL at DB1.DBD0
db1:4:dint        a DINT at DB1.DBD4
db1:8.3:bool      bit 3 of DB1.DBB8
db2:20:string32   a 32-character STRING
m:10:word         merker word MW10
i:0.1:bool        input I0.1
q:2:byte          output byte QB2
```

Der Typ ist für alles erforderlich, was breiter als ein Byte ist. Das Protokoll kann nicht sagen, ob vier Bytes ein REAL oder ein DINT sind, das ist eine Tatsache über das SPS-Programm, nicht über die Leitung.

Standard ist Rack 0, Slot 1 (S7-1200/1500). S7-300/400 sind meist Slot 2. `connectType` ist standardmäßig 3 (S7 Basic), damit das Gateway nicht den PG-Verbindungsslot belegt, den ein Ingenieur für TIA Portal haben möchte.

Es gibt kein Browsen. Eine S7-CPU veröffentlicht nicht das Layout ihrer Datenbausteine, das liegt im TIA-Portal-Projekt.

### MTConnect

Nur lesende Telemetrie von Werkzeugmaschinen. MTConnect hat keinen Befehlskanal, und dieser Treiber tut nicht so, als wäre es anders.

Adressieren Sie über `dataItemId` oder über den Namen; Agents sind uneinheitlich darin, welches stabil ist, und die Maschinendokumentation zeigt das eine oder das andere.

Zwei Details, die eine funktionierende Integration von einer bloß plausiblen trennen: `UNAVAILABLE` ist der Agent, der ausdrücklich sagt, dass er keinen Messwert hat; es wird zu schlechter Qualität, nicht zum Text "UNAVAILABLE" und nicht zu null. Und die Bedeutung einer Condition ist ihr Elementname (`Normal`, `Warning`, `Fault`, `Unavailable`), nicht ihre Zeichendaten, die meist leer sind.

`Browse` liest `/probe` und durchläuft den Komponentenbaum in beliebiger Tiefe.

### HTTP / REST

Der Auffangbehälter, für Energiezähler, Umgebungssensoren, OEM-Controller und die REST-Seite eines Gateways, das darunter etwas Proprietäres spricht.

```
power.kw                      nested fields
readings[0].value             array indexing
zones[name=Zone1].temp        select an array element by a field value
result[metric.container=web].value[1]   select by a field inside the element (a Prometheus query answer)
$.data.temperature            a leading $. is accepted
```

Diese dritte Form ist die, auf die es ankommt: Diese APIs liefern gern ein ungeordnetes Array von `{name, value}`-Objekten, und das Indizieren nach Position ist ein Fehler, der auf ein Firmware-Update wartet.

Eine Anfrage bedient jeden Tag am Gerät. `Browse` durchläuft das Dokument und meldet jeden Skalar mit dem Pfad, der zu ihm führt.

### Zustand der Box

Die Maschine, auf der HotLoop läuft, als schreibgeschütztes Gerät: `cpu_util_pct` (nicht im Leerlauf verbrachte CPU-Zeit seit dem letzten Lesen), `mem_util_pct` (MemTotal gegenüber MemAvailable), `disk_util_pct` (die Platte der Maschine, ein statfs der schreibgeschützt in `diskPath` eingehängten Wurzel des Hosts, standardmäßig `/host`), `data_util_pct` (das Volume unter `dataPath`, `/data`, oder der nächste darüberliegende vorhandene Ordner, wenn dort noch nichts eingehängt ist), und `rtos_jitter_core1_us` bis `core3_us`, wenn `jitterFile` die JSON-Datei `{"core1_us":3.2,"core2_us":2.9,"core3_us":4.1}` nennt, die ein Echtzeit-Agent neu schreibt (eine Datei, die älter als fünf Minuten ist, liest sich als schlecht). CPU und Speicher kommen aus `procRoot` (`/proc`, oder `/host/proc`, wenn das des Hosts eingehängt ist). Ein Wert, der nicht gelesen werden kann, hat schlechte Qualität mit dem Grund, nie null. Das Gerät wird von `HOTLOOP_BOX_HEALTH_NODE` angelegt ([OPC-UA-Server](/de/edge/opc-ua-server/#gerätezustand-für-das-embernet-dashboard)).

### IEC 61850

Schaltanlagen-IEDs, gelesen über MMS auf TCP 102. Fügen Sie ein Gerät mit dem Protokoll `iec61850` und der Adresse des IED hinzu (der Port ist standardmäßig 102). Die Adresse eines Tags ist die Objektreferenz des Datenattributs mit seiner funktionalen Einschränkung in eckigen Klammern: `IED1PROT/MMXU1.TotW.mag.f[MX]` ist das logische Gerät `IED1PROT`, der logische Knoten `MMXU1`, das Datenobjekt `TotW`, das Attribut `mag.f` und die Einschränkung `MX`. Die MMS-Form, die das IED listet (`IED1PROT/MMXU1$MX$TotW$mag$f`), funktioniert ebenfalls. Durchsuchen listet jede Variable jedes logischen Geräts als Adressen, die ein Tag verwenden kann, und lässt Steuerungen (`CO`) und Einstellungen (`SP`) aus.

Ein Float wird als er selbst gelesen, ein Integer oder Bool als Zahl, ein Doppelpunkt wie die Stellung eines Leistungsschalters als die Zahl, die seine zwei Bits ergeben (`01` aus ist 1, `10` an ist 2, die Bits im Text), und ein Zeitstempel als Sekunden mit der Uhrzeit im Text. Eine Variable, die das IED verweigert, liest sich mit schlechter Qualität und dem Grund des IED, während die anderen in derselben Anfrage gut bleiben. Schreibzugriffe werden abgelehnt: Der Steuerdienst Operate ist nicht Teil dieses Treibers.

### Bambu-Lab-Drucker

Ein Drucker Bambu Lab X1, P1, A1 oder H2, direkt über sein eigenes lokales MQTT angesprochen, ohne Cloud und ohne einen Broker von uns dazwischen. Fügen Sie ein Gerät mit dem Protokoll `bambu`, der Adresse des Druckers und `{"serial":"<serial number>","accessCode":"<LAN access code from the printer's screen>"}` hinzu. Der Treiber verbindet sich auf Port 8883 als `bblp`, prüft das Zertifikat des Druckers gegen die CA von Bambu mit der Seriennummer als Servernamen, fragt einmal den ganzen Zustand ab und hält eine zusammengeführte Kopie jedes Berichts, sodass die Teilberichte eines P1 und die vollständigen eines X1 sich gleich lesen. Tags fügen sich selbst hinzu: State (0 untätig, 1 Vorbereiten oder Drucken, 2 pausiert, 3 fehlgeschlagen, 4 fertig, daneben das eigene Wort des Druckers), Tool0Temp und Tool0Target, BedTemp und BedTarget, ChamberTemp, Progress, Layer und LayerTotal, PrintTimeLeft (Minuten), File, SpeedLevel, die drei Lüfter, WifiSignal, ErrorCode, HmsList, AmsActiveTray, DeveloperMode (aus dem eigenen Feld `fun` des Druckers), Notice (die HMS-Meldungen des Druckers in einfachen Worten) und Job (der Name des Auftrags oder „No job“), und für jede AMS-Einheit, die der Drucker meldet, und jeden ihrer Slots ein Tag Filament, das in Worten sagt, was darin ist („PLA, red“ oder „Empty“), neben dem rohen Material, der Farbe und dem verbleibenden Prozentsatz, und für jede gemeldete AMS-Einheit ihre Luftfeuchtigkeit, Temperatur und je Slot Type, Color und Remain. Die Zustandsnamen entsprechen dem Drucker-Collector des EmberNET-Dashboards, sodass eine Glass-Karte zu beiden passt.

Die Autorisierungshinweise von Bambu sagen, dass Status-Pushes keine Autorisierung brauchen, das Starten eines Drucks, Bewegung, Temperaturen, Lüfter und AMS-Einstellungen aber schon, es sei denn, der Drucker ist im Modus LAN Only mit eingeschaltetem Developer Mode. Die Steuer-Tags sind JobControl (pause, resume, stop), NozzleSet (0 bis 300), BedSet (0 bis 120), SpeedSet (1 bis 4) und LightSet (das Kammerlicht). Sie sind schreibgeschützt, bis eine Person sie scharf schaltet, sie gehen wie jedes Tag durch das Schreib-Gate, und jedes wartet auf die eigene Antwort des Druckers. Der G-Code für eine Temperatur wird aus einer geprüften Zahl gebaut: Kein Tag nimmt G-Code von einer Person. Ist der Drucker verbunden, sendet der Treiber eine Anfrage, für den ganzen Zustand (`pushall`), und nichts, was die Befehlsverifizierung von Bambu braucht. Ein Drucker mit ausgeschaltetem Developer Mode beantwortet einen solchen Befehl mit HMS 0500-0500-0001-0007 auf seinem Bildschirm. Wenn diese Meldung gelistet ist, sagt Notice das in einfachen Worten und sagt, LAN Only und Developer Mode einzuschalten oder, wenn Developer Mode schon an ist, den Drucker neu zu starten, um sie zu löschen. Einen Druck zu starten (ein FTPS-Upload und `project_file`) ist der nächste Schritt und noch nicht in diesem Treiber.

### Shelly

Ein Shelly jeder Generation, direkt angesprochen, ohne Broker dazwischen. Siehe [Shelly-Geräte](/de/iot/shelly/). Fügen Sie ein Gerät mit dem Protokoll `shelly` und der Adresse des Geräts hinzu; hat es ein Login gesetzt, `{"password":"..."}` (der Benutzer ist `admin`; ein Gerät ab Gen2 wird mit seiner SHA-256-Digest-Challenge beantwortet und ein Gen1-Gerät mit Basic). `/shelly` sagt, welche Generation es ist. Ein Gen2-, Gen3- oder Gen4-Gerät wird mit `Shelly.GetStatus` (`POST /rpc`) gelesen, und jede Komponente, die es meldet, wird zu Tags, die sich selbst hinzufügen, schreibgeschützt, bis eine Person sie scharf schaltet: `switch:0.output`, `switch:0.apower`, `switch:0.aenergy.total`, `switch:0.temperature.tC`, `input:0.state`, `cover:0.current_pos`, `pm1:0.apower`, `em:0.total_act_power`, `temperature:100.tC`, `humidity:100.rh`, und die `sys.uptime` und `wifi.rssi` des Geräts. Ein Feld, das das Gerät nicht gesendet hat, wird nicht zu einem Tag. Der Ausgang eines Schalters (`Switch.Set`), Ausgang und Helligkeit eines Lichts, die Position einer Jalousie (`Cover.GoToPosition`) und der Sollwert eines Thermostats können zum Schreiben scharf geschaltet werden.

Ein Gerät ab Gen2 bekommt außerdem einen Websocket (`ws://<device>/rpc`): Der Treiber sendet einen Anfrage-Frame mit einem `src`, wie es die Seite zum RPC-Kanal von Shelly verlangt, bevor ein Gerät benachrichtigt, beantwortet einen 401-Frame mit dem dokumentierten `auth`-Objekt (SHA-256 über `dummy_method:dummy_uri`) und faltet `NotifyStatus` und `NotifyFullStatus` in seine Kopie des Status ein, sodass eine Änderung sofort das Tag erreicht und die Abfrage dazwischen die Kopie statt des Geräts liest. `NotifyEvent` (ein Tastendruck, eine Konfigurationsänderung) wird im Logbuch unter dem Gerät abgelegt. Wenn der Websocket unten ist oder den Status in letzter Zeit nicht bestätigt hat (45 Sekunden ohne Frame oder Pong, 2 Minuten ohne vollständiges Lesen), liest die Abfrage das Gerät über HTTP.

Ein Gen1-Gerät (`/status` und einfache GET-Steuerpfade, Basic-Login) bekommt aus seinen eigenen Worten dieselbe Form von Tags: `relay:0.output`, `meter:0.power`, `meter:0.total` (Wattminuten umgerechnet in Wh), `light:0.output` und `.brightness`, `roller:0.current_pos`, `input:0.state`, `temperature:0.tC`, und für Energiezähler und Sensoren `emeter:0.power`, `humidity:0.rh`, `flood:0.alarm`. Ein Relais wird mit `/relay/<id>?turn=on|off` geschrieben, ein Licht mit `/light/<id>?turn=&brightness=`, ein Rollladen mit `/roller/<id>?go=to_pos&roller_pos=`. Gebaut aus der veröffentlichten Shelly-Dokumentation für Gen1 und Gen2 und getestet gegen Aufzeichnungen echter Geräte (ein Plus 1, ein Plug S und eine Vintage-Lampe); noch nicht gegen ein Gerät auf dem Prüfstand. Die Felder für Energiezähler, Feuchte, Batterie und Wasser bei Gen1 stammen aus der Dokumentation und haben keine Aufzeichnung dahinter.

### Text- und serielle Protokolle

Jedes Gerät, das Textzeilen oder einfache Frames über einen Socket, einen RFC-2217-Seriellserver oder einen seriellen Port spricht, aus einer Definition, die in HotLoop geschrieben wird (YAML, ein optionales Lua-Skript in der Sandbox, Testvektoren). Siehe [Serielle und Textprotokoll-Geräte](/de/iot/serial-protocols/). Fügen Sie ein Gerät mit dem Protokoll `serialdef`, einer Adresse (`host:port`, `tcp://host:port`, `rfc2217://host:port` oder `serial:/dev/ttyUSB0`) und den Optionen `{"definition":"pjlink"}` hinzu; `transport` überschreibt die Leitungseinstellungen der Definition, und `username`, `password` und `setId` erreichen ihr Skript. Die Adresse eines Tags ist ein Zustand, den die Definition liest, oder `action:<name>`. Etwa fünfundzwanzig Familien werden mitgeliefert; jede trägt ihre eigenen Testvektoren, und `docs/SERIAL-PROTOCOLS.md` sagt für jede, woraus sie gebaut wurde. Gelaufen gegen ser2net (einen RFC-2217-Server) vor einer Pseudo-Terminal-Leitung: Die Baudrate und die Stoppbits, die der Treiber gesendet hat, wurden aus dem termios des Kernels an der Leitung zurückgelesen (ein Pseudo-Terminal hält Datenbits und Parität auf 8N, was man ihm auch sagt, sodass diese dort nicht zurückgelesen werden können), und Abfrage, Schreiben und Wiederverbinden funktionierten durchgehend über RFC 2217, einen einfachen Socket und ein serielles Gerät. Als Nächstes: ein echtes Gerät und ein physischer USB-Seriell-Adapter.

### Firmata

Ein Arduino oder jedes Board mit einer Firmata-Firmware, über USB seriell oder TCP, ohne Hostprogramm dazwischen. Siehe [Arduino-E/A](/de/iot/firmata/). Fügen Sie ein Gerät mit dem Protokoll `firmata` und dem seriellen Port (`/dev/ttyACM0`, `serial:/dev/ttyUSB0`) oder `host:port` hinzu; Optionen `{"baudRate":57600,"samplingMs":19,"bootWaitMs":5000}`. Der Treiber wartet auf die Protokollversion des Boards (er fragt alle 300 ms), fragt Firmware, Fähigkeiten und Analog-Map ab und legt für jeden digitalen Pin und jeden Analogeingang des Boards ein schreibgeschütztes Tag an. Die Adresse eines Tags sagt, was mit einem Pin geschehen soll: `D13`, `D2:in`, `D2:pullup`, `D13:out`, `D9:pwm`, `D10:servo`, `A0`, `I2C:0x48:0x00:2`. Der digitale Eingang ist der Port-Report, den das Board bei einer Änderung sendet, der analoge ist der Report jedes Abtastintervalls, und jede Abfrage fragt nach der Protokollversion, damit ein verschwundenes Board innerhalb einer Abfrage auffällt; ein Firmware-Report, der unaufgefordert eintrifft, ist ein Board, das neu gestartet hat. Ein Pin, den die Tags nicht erwähnen, wird nicht angefasst, und ein einfaches `D<n>`-Tag setzt seinen Pin auf Eingang, wenn der Treiber sich verbindet, und auf Ausgang bei seinem ersten Schreiben. Gebaut nach Protokoll 2.8.0 (protocol.md und i2c.md in github.com/firmata/protocol) und gelaufen gegen StandardFirmata 2.5.9 auf einem simulierten ATmega328P: Seine digitalen Pins, Pull-ups, Analogeingänge bei 0, 2.5 und 5 V, PWM-Vergleichsregister, der Pin eines Servos und die Register eines I2C-Geräts wurden jeweils aus dem Chip zurückgelesen, nicht aus dem Treiber. Als Nächstes: ein physisches Board.

### ONVIF

Eine IP-Kamera, ein Encoder oder ein NVR. Siehe [ONVIF-Kameras](/de/iot/onvif/). Fügen Sie ein Gerät mit dem Protokoll `onvif`, der Adresse der Kamera und `{"username":"...","password":"..."}` hinzu. Der Treiber liest zuerst GetSystemDateAndTime und stempelt sein WS-Security UsernameToken mit der eigenen Uhr der Kamera (Core Specification 5.12: Der Digest ist `base64(SHA-1(nonce + created + password))`), liest GetDeviceInformation und GetServices (GetCapabilities bei einer älteren Kamera), nutzt Media2, wenn die Kamera es auflistet, und Media, wenn nicht, und liest Encoder, Auflösung, Stream-Adresse und Snapshot-Adresse jedes Profils. Eine Kamera, die beim SOAP-Post HTTP Digest oder Basic will, wird damit beantwortet. Service-Adressen werden an dem Host erreicht, mit dem das Gerät hinzugefügt wurde, außer bei `"keepXAddrHosts":true`. Ein PTZ-Profil fügt `ptz.<token>.pan`, `.tilt`, `.zoom` und `.moving` aus GetStatus hinzu und die scharf schaltbaren Befehle `.move` (ContinuousMove, mit optionalem Timeout), `.absolute` (AbsoluteMove), `.goto_preset` (GotoPreset, nach Token oder Name), `.stop` und `.home`. Ereignisse kommen von einem Pull Point (CreatePullPointSubscription, PullMessages, Renew, Unsubscribe) und werden zu Tags `event.<topic>|<source>|<item>`, die sich selbst hinzufügen, mit jeder Änderung im Logbuch. Ein Snapshot ist `GET /api/onvif/<device>/profiles/<token>/snapshot`, und Discovery ist `POST /api/onvif/discover` (WS-Discovery, ein Multicast-Probe für `NetworkVideoTransmitter`).

Gebaut nach den Spezifikationen ONVIF Core, Media, Media2, PTZ und Event (onvif.org/specs). Jede Anfrage, die es sendet, ist gegen die WSDL- und XSD-Dateien von ONVIF gültig (xmllint, mit den 33 Typen und einem Element, die libxml2 wegen eindeutiger Partikelzuordnung ablehnt, gelockert, von denen keines in einer Anfrage vorkommt), und es läuft gegen onvif_srvd, einen unabhängigen ONVIF-Stack, der den WS-Security-Header parst, ihn aber nicht prüft, sodass der Digest des Logins stattdessen an dem von zeep 4.3.3 gemessen wird. Der Ereignisdienst und WS-Discovery haben nur nach der Spezifikation geschriebene Skripte, gegen die sie laufen. Als Nächstes: eine physische Kamera.

### UniFi Network

Das Anlagennetzwerk als Gerät: ein Standort auf einer UniFi-Konsole, seine Switches, jeder Switch-Port, PoE-Leistung, die WAN-Verbindungen und der Zustand des Standorts, als Tags, die sich selbst anlegen, wenn Geräte adoptiert werden, nur lesend, bis es scharf geschaltet wird. Eine Anmeldung pro Konsole, das Zertifikat angeheftet und das Konsolenpasswort in der Datenbank verschlüsselt. Es ändert die Konsole nur über die wenigen Befehls-Tags, die eine Person scharf schaltet (eine Locate-LED, ein Neustart, ein PoE-Power-Cycle eines Ports; siehe UNIFI.md). Es lauscht außerdem auf den Events-Websocket der Konsole, sodass ein ausfallender Switch im Logbuch steht, wenn es passiert, wobei die Abfrage darunter die Wahrheit bleibt, und der UniFi-Reiter zeichnet die Übersicht, die Karte, die Frontansichten, die Clients, die Netzwerke und das WLAN. Alles dazu steht unter [UniFi Network](/de/iot/unifi/).

### UniFi Protect

Die Kameras, Sensoren, Lichter und Sirenen eines Protect-NVR, über die Protect Integration API mit einem API-Schlüssel von der Integrations-Seite der Konsole (der Schlüssel steht in `{"apiKey":"..."}`, versiegelt wie ein Konsolenpasswort, und das Zertifikat wird mit `certFingerprint` angeheftet wie bei UniFi Network). Fügen Sie ein Gerät mit dem Protokoll `unifi-protect` und der Adresse der Konsole hinzu. Tags legen sich selbst an, schreibgeschützt bis zum Scharfschalten: `cam.<id>.online`, `.motion` und `.smart_person`, `.smart_vehicle`, `.smart_package`, `.smart_licensePlate`, `.smart_face` und `.smart_animal` für die Arten, die eine Kamera unterstützt; `sen.<id>.online`, `.open`, `.motion`, `.leak`, `.tamper`, `.temp_c`, `.humidity_pct`, `.light_lux`; `light.<id>.online`, `.on`, `.motion`; `siren.<id>.online`. Bewegung und smarte Erkennungen einer Kamera kommen aus dem Events-Websocket der Konsole, da der REST-Datensatz keine hat, daher lesen sie schlecht, nie "keine Bewegung", solange er down ist. Jedes Ereignis steht im Logbuch unter dem Gerät. Das `.play` einer Sirene ist zum Schreiben scharf geschaltet (`true` spielt, `false` stoppt), ebenso `alarm.<trigger>.fire`, das den Webhook des Alarm-Managers für die Trigger-ID sendet, die die Person in Protect angelegt hat, sodass ein HotLoop-Alarm, der es schreibt, die Kameras aufnehmen lässt. Der Schnappschuss einer Kamera ist `GET /api/unifi-protect/<device>/cameras/<camera>/snapshot`, ein JPEG, das auf Anfrage abgeholt wird. Ein Alarm auf dem Tag einer Kamera (`cam.<id>.motion` und die übrigen) geht per E-Mail hinaus, mit dem aktuellen Schnappschuss dieser Kamera als JPEG im Anhang; antwortet eine Kamera nicht innerhalb von zwei Sekunden, geht die E-Mail unverändert hinaus. Die Listen der Attrappe und die Aufrufe des Treibers werden von einem Test an das OpenAPI-Dokument von Ubiquiti für Protect 7.4.119 gebunden; der Treiber wurde zuerst für 7.4.102 geschrieben, und seine Pfade sind in beiden gleich. Noch nicht gegen eine Konsole gelaufen. Siehe [UniFi-Netzwerk](/de/iot/unifi/#unifi-protect).

### UniFi Access

Die Türen einer Access-Konsole, über die Access-Entwickler-API auf Port 12445 mit einem API-Token aus ihren erweiterten Einstellungen (`{"token":"..."}`, versiegelt). Fügen Sie ein Gerät mit dem Protokoll `unifi-access` und der Adresse der Konsole hinzu. Pro Tür `door.<id>.open` (der Positionssensor; eine Tür ohne einen liest schlecht, nie geschlossen), `door.<id>.unlocked` (das Schlossrelais) und `door.<id>.unlock`, das eine Person scharf schaltet und das die Tür entriegelt, wenn `true` geschrieben wird, über Safe writes und protokolliert wie jeder Schreibzugriff; die Konsole verriegelt sie nach ihrer eigenen Regel wieder. Der Benachrichtigungs-Websocket hält Position und Schloss zwischen den Abfragen aktuell, und jede Änderung ("1F - Front: opened", "unlocked") steht im Logbuch unter dem Gerät. Gebaut nach der API, wie sie der gepflegte offene Client (py-unifi-access, MIT) spricht; noch nicht gegen eine Konsole gelaufen. Siehe [UniFi-Netzwerk](/de/iot/unifi/#unifi-access).

### SNMP

Alles mit einem SNMP-Agenten: Switches, USVs, PDUs, Leistungsmesser und jeder Linux-Rechner, auf dem ein SNMP-Agent läuft. Es liest, und es schreibt: Ein Tag, das Sie scharf schalten, wird mit einem SNMP SET geschrieben, über Safe writes, als der Typ, den der Agent an dieser OID hält (ein Integer32 nimmt eine ganze Zahl, ein Gauge32 eine nicht negative, ein OCTET STRING Text). Ein Wert außerhalb des Typs wird vor dem Senden abgelehnt, und die eigene Zugriffskontrolle des Agenten entscheidet weiterhin: Eine schreibgeschützte Community oder ein v3-Benutzer bekommt `noAccess` oder `authorizationError`, und das liest der Bediener.

```
1.3.6.1.2.1.1.5.0             sysName
.1.3.6.1.2.1.1.3.0            sysUpTime, a leading dot is accepted
1.3.6.1.2.1.2.2.1.8.2         ifOperStatus of the interface with ifIndex 2
```

Die Adresse eines Tags ist die OID einer Instanz, durch Punkte getrennte Zahlen. Ein Skalar endet auf `.0`; eine Tabellenzelle endet auf den Index ihrer Zeile. Der `dataType` des Tags entscheidet, was daraus wird:

* Eine Zahl, die der Agent gesendet hat (Integer, Gauge32, Counter32, Counter64, TimeTicks), ist diese Zahl. Skalierung und Offset werden wie überall angewendet.
* Ein OCTET STRING ist Text, es sei denn, der Tag ist eine Zahl, dann wird er geparst. So kommt eine Lastzahl (`laLoad` ist der Text `0.15`) oder eine Temperatur hinter einem Agent an. Text, der keine Zahl ist, ist ein schlechter Messwert, der das sagt, nie null.
* Ein OCTET STRING, der nicht druckbar ist (eine MAC-Adresse), ist `0x` und Hex.

**Zähler sind roh.** Ein Counter32 oder Counter64 steigt nur und läuft über. Der Tag hält, was der Agent gesendet hat, und eine Rate ist Sache dessen, was den Tag liest. Counter64 wird als float gehalten, der bis 2^53 exakt ist; ein Port mit Leitungsgeschwindigkeit braucht Jahrzehnte, um dorthin zu kommen.

**TimeTicks sind Hundertstelsekunden**, sodass `sysUpTime`, als einfacher Tag gelesen, in 1/100 s steht. Die Integration skaliert es für Sie auf Sekunden; ein von Hand angelegter Tag sollte `scale` auf `0.01` setzen.

**Ein Objekt, das der Agent nicht hat, ist ein schlechter Messwert mit Grund**, und die anderen in derselben Anfrage werden trotzdem gelesen: v2c und v3 sagen, welche fehlten, und bei v1, das ein fehlendes Objekt mit einem Fehler für die ganze Anfrage beantwortet, nimmt der Treiber dieses heraus und fragt den Rest erneut an. Eine für den Agent zu große Antwort wird in Hälften erneut angefragt.

Geräteoptionen (`config`):

| Option | Bedeutung |
|---|---|
| `version` | `1`, `2c` oder `3`. Standard `2c` |
| `community` | Die Community für v1 und v2c. Für diese erforderlich, und **es gibt keinen Standard**: `public` ist, wie die Switches einer Anlage von jedem gelesen werden, der fragt. Ein Geheimnis |
| `username` | Der v3-Benutzer |
| `securityLevel` | `noAuthNoPriv`, `authNoPriv` oder `authPriv`. Standard: `authPriv` mit einer Privacy-Passphrase, `authNoPriv` mit nur einer Authentifizierungs-Passphrase, sonst `noAuthNoPriv` |
| `authProtocol` | `MD5`, `SHA`, `SHA224`, `SHA256`, `SHA384` oder `SHA512`. Standard `SHA` |
| `authPassword` | Die Authentifizierungs-Passphrase. Ein Geheimnis |
| `privProtocol` | `DES`, `AES`, `AES192`, `AES256`, `AES192C` oder `AES256C`. Standard `AES` |
| `privPassword` | Die Privacy-Passphrase. Ein Geheimnis |
| `contextName` | Der v3-Kontext. Fast immer leer |
| `transport` | `udp` (Standard) oder `tcp` |
| `retries` | Wie oft eine Anfrage ohne Antwort erneut gesendet wird, 0 bis 10. Standard 1 |
| `maxRepetitions` | Zeilen pro GETBULK bei einem Walk. Standard 10, was die kleinsten Agents beantworten |
| `browseRoots` | OIDs, die beim Entdecken von Punkten durchlaufen werden. Standard: system, die Interface-Tabellen, host resources, die Lasttabelle und die extend-Ausgaben eines SNMP-Agents |
| `browseMaxNodes` | Wo ein Browse aufhört. Standard 2000 |

Die Adresse ist `host` oder `host:port`, standardmäßig Port 161.

**Eine falsche Community bekommt keine Antwort.** Ein SNMPv1- oder v2c-Agent verwirft eine Anfrage mit einer Community, die er nicht kennt, sodass eine falsche Community, ein falscher Port, eine Firewall und ein ausgefallener Agent alle wie ein Timeout aussehen, und die Meldung von HotLoop nennt alle vier. SNMPv3 unterscheidet sie: Eine falsche Passphrase oder ein unbekannter Benutzer wird als solcher abgelehnt (`ErrAuthRejected`), und HotLoop wartet lange, bevor es dieselben Zugangsdaten erneut versucht.

`Browse` durchläuft die Teilbäume, die HotLoop benennen kann, und gibt jedem Objekt einen Namen: den der MIB, wie `sysName`, `ifOperStatus.2`, `ifHCInOctets.2`, `laLoad.1`, oder die OID als `oid.1.3.6.1...` für eines, das es nicht kennt. Die Namen und die dahinterstehenden OIDs, Typen und Einheiten stammen aus den MIBs, die sie definieren: SNMPv2-MIB (RFC 3418), IF-MIB (RFC 2863), HOST-RESOURCES-MIB (RFC 2790) und UCD-SNMP-MIB und NET-SNMP-EXTEND-MIB eines SNMP-Agents. Alles andere, was der Agent hat, lässt sich weiterhin lesen; fügen Sie es per OID als Tag hinzu.

Die Integration (siehe [Geführte Integrationen](/de/iot/integrations/#snmp)) übernimmt das Fragen für Sie.

### BACnet/IP

Ein Gebäudeautomations-Controller, ein Zähler, ein Thermostat: alles im IP-Netz, das BACnet spricht. Es liest, und es schreibt: Ein Tag, das Sie scharf schalten, wird mit WriteProperty geschrieben, über Safe writes. Ein Schreibzugriff landet auf einem steuerbaren Ausgang über sein Prioritätsarray, mit der Priorität, die die Adresse des Tags nennt (`ao:1@8`, und 16, wenn sie keine nennt). Schreiben Sie den Text `relinquish` ins Tag, und HotLoop sendet ein Null mit dieser Priorität, was sie freigibt: Der Ausgang fällt auf die nächstniedrigere Priorität oder seinen Relinquish-Default zurück, sodass nichts die Anlage festhält, nachdem der, der es gesetzt hat, nach Hause gegangen ist. Der Wert geht als der Typ, den die Eigenschaft jetzt hat (Real, Enumerated, Unsigned, Signed, Boolean, Zeichenkette), zuvor vom Gerät gelesen.

Es wird an Frames gemessen, die von einem echten Gerät aufgezeichnet wurden, dekodiert von Tests, die immer laufen, und im Test an diesem Gerät.

```
analog-input:1                present value of analog input 1
ai:1                          the same, abbreviated
av:3.units                    a property other than the present value, by name
analog-input:1.117            or by number
multi-state-value:2           present value of a multi-state value
```

Die Adresse eines Tags ist das Objekt, `<type>:<instance>`, und ein Punkt und eine Eigenschaft, wenn es nicht der Present Value ist. Die Typen, per Name oder Abkürzung: `analog-input` (`ai`), `analog-output` (`ao`), `analog-value` (`av`), `binary-input` (`bi`), `binary-output` (`bo`), `binary-value` (`bv`), `multi-state-input` (`msi`), `multi-state-output` (`mso`), `multi-state-value` (`msv`), `accumulator` (`acc`), `integer-value` (`iv`), `positive-integer-value` (`piv`), `large-analog-value` (`lav`) und `characterstring-value` (`csv`). Die Eigenschaften per Name sind `present-value`, `object-name`, `description`, `units`, `status-flags`, `out-of-service`, `reliability`, `number-of-states`, `state-text`, `object-type`, `object-identifier`, `object-list`, `vendor-name`, `vendor-identifier`, `model-name`, `firmware-revision` und `application-software-version`; jede andere Eigenschaft ist ihre Nummer.

Was ein Tag wird, richtet sich nach seinem `dataType`: Eine Zahl, die das Gerät gesendet hat (real, double, unsigned, signed, enumerated, boolean), ist diese Zahl, und das `active` eines binären Objekts ist 1 und das `inactive` 0; eine Zeichenkette ist Text oder eine Zahl, wenn der Tag eine ist und der Text eine Zahl ist; ein Present Value von `null` ist ein schlechter Messwert, der sagt, dass das Gerät nichts zu melden hat. Eine Eigenschaft, die mehr als einen Wert enthält (eine Objektliste), kann kein Tag sein.

**Status-Flags gehören zur Messung.** Jede Abfrage fragt die Status-Flags eines Objekts in derselben Anfrage wie seinen Present Value ab, und ein Objekt, dessen Flag **fault** gesetzt ist, liest **schlecht**, mit dem Grund. Eines, das **außer Betrieb** oder **überschrieben** ist, liest **unsicher**: Sein Present Value ist etwas, das ein Mensch oder ein Programm dort hingelegt hat, keine Messung, und die Trenddiagramme und Berichte lassen unsichere Messwerte wie schlechte weg (Lesequalität). **In alarm** allein ist ein guter Messwert eines Punkts, der im Alarm ist.

**Was das Gerät nicht hat, ist ein schlechter Messwert mit Grund, und der Rest wird trotzdem gelesen.** ReadPropertyMultiple beantwortet jede Eigenschaft für sich, sodass ein Objekt, das nicht da ist (`unknown-object`), oder eine Eigenschaft, die es nicht hat (`unknown-property`), diesen Tag scheitern lässt und keinen anderen. Ein Gerät, das ReadPropertyMultiple ablehnt, wird von da an eine Eigenschaft nach der anderen gelesen.

**Nichts wird segmentiert.** Der Client sagt dem Gerät, dass er keine segmentierte Antwort annehmen kann. Ein Gerät, dessen Antwort nicht in einen Frame passen würde, bricht ab (`segmentation-not-supported`), und HotLoop fragt halb so viele Objekte auf einmal an; ein Gerät, dessen Objektliste zu groß ist, um sie ganz zu senden, wird ein Element nach dem anderen gelesen.

Geräteoptionen (`config`):

| Option | Bedeutung |
|---|---|
| `deviceInstance` | Die Instanznummer, die das Gerät an dieser Adresse haben soll. Ist sie gesetzt und das Gerät nennt eine andere, wird die Verbindung abgelehnt: Ein anderes Gerät, das an einer wiederverwendeten Adresse antwortet, oder ein getauschter Controller ist, wie eine Anlage zu einer sauber aussehenden falschen Zahl kommt |
| `localAddress` | Die Adresse der Netzwerkkarte dieser Maschine, von der gesendet wird, für einen Host mit mehr als einer. Meist leer |
| `retries` | Wie oft eine Anfrage ohne Antwort erneut gesendet wird, 0 bis 10. Standard 1 |
| `browseMaxObjects` | Wo ein Browse aufhört. Standard 1000 |

Die Adresse ist `host` oder `host:port`, standardmäßig Port 47808. In BACnet/IP ist nichts eine Zugangsdate, es gibt also keine zu verbergen.

**Beim Verbinden wird das Gerät gefragt, wer es ist.** HotLoop sendet dem Gerät ein Unicast-Who-Is und entnimmt seine Geräteinstanz dem I-Am. Ein Gerät, das darauf nicht antwortet, wird nach seinem eigenen Geräteobjekt unter der Wildcard-Instanz (4194303) gefragt, auf die ein Gerät laut Standard als es selbst antwortet. Ein Gerät, das auf keines von beiden antwortet, wird mit beiden Versuchen gemeldet, weil die üblichen Gründe gleich aussehen: eine falsche Adresse oder ein falscher Port, eine Firewall, ein ausgefallenes Gerät oder ein Gerät in einem Netzwerk hinter einem Router.

**Ein BACnet-Netz.** HotLoop spricht mit jedem Gerät, dem es ein UDP-Datagramm senden kann. Für einen Controller an einem MS/TP-Strang hinter einem BACnet-Router adressieren Sie die BACnet/IP-Seite des Routers selbst oder setzen ein Gateway davor: siehe [Gateway-Modus](#alles-andere-gateway-modus).

`Browse` liest das eigene Objekt des Geräts (seinen Namen, Hersteller, sein Modell und seine Firmware), seine Objektliste und jedes Objekt, das HotLoop liest: Name, Beschreibung, Einheiten, Present Value und Status-Flags und den Statustext eines Multi-State-Objekts. Ein Tag wird nach dem eigenen Namen des Objekts benannt, mit der Adresse zusätzlich, wenn zwei Objekte ihn teilen. Einheiten werden zu einem Label und, wo sie eine bedeuten, zu einer Entitätsklasse: Grad Celsius ist `°C` und `temperature`, Prozent relative Feuchte ist `%` und `humidity`, Kilowattstunden ist `kWh` und `energy`. Eine Einheit, für die HotLoop kein Label hat, bleibt ohne Label und wird in der Beschreibung mit ihrer Nummer genannt. Die Nummern und Namen dieser Einheiten sind an einem echten Gerät geprüft, das die Nummer sendet, die seine eigene Tabelle jedem Namen gibt. Die Integration (siehe [Geführte Integrationen](/de/iot/integrations/#bacnetip)) übernimmt das Fragen für Sie.

## Nach draußen: die Kafka-API

Alles oben Genannte holt die Werte eines Geräts herein. HotLoop kann sie auch als Ereignisstrom an einen Kafka-Broker senden: jeden Messwert, den der Historian behält, und jede Zeile des Systemprotokolls (Alarme, Geräte, die ausfallen und zurückkehren, Änderungen), als JSON auf Topics, die Sie benennen. Es ist ein Historian-Ziel, eingerichtet unter Einstellungen, Historian-Ziele, und es nimmt Apache Kafka, Redpanda und alles, was die Kafka-API spricht, über TLS mit einer SASL-Anmeldung, einem Clientzertifikat, Kerberos oder OAuth und über eine Schema-Registry in Avro, JSON Schema oder Protobuf. Die Satzformate, was "mindestens einmal" hier bedeutet und was bewiesen ist und was nicht, stehen unter [Historian-Ziele](/de/iot/historian-targets/#kafka-api-ereignisstrom). Der Client ist [franz-go](https://github.com/twmb/franz-go).

## Alles andere: Gateway-Modus

**PROFINET · EtherCAT · HART · DNP3 · FINS · MELSEC/SLMP · CANopen · FANUC FOCAS**

Diese werden nicht nativ gesprochen, und es gibt keinen Treiber dafür. Das ist eine bewusste Entscheidung, keine Lücke, die darauf wartet, mit einem Stub gefüllt zu werden.

Standorte, die diese Protokolle nutzen, haben fast immer schon ein Gateway, das auf OPC UA oder Modbus neu veröffentlicht: einen PROFINET-IO-Controller mit einem OPC-UA-Server, einen HART-Multiplexer mit einer Modbus-Map. Richten Sie ein Gerät auf diesen Endpoint und konfigurieren Sie es als OPC UA oder Modbus.

Acht weitere Treiber zu schreiben, die jeweils das duplizieren, was das vorhandene Gateway eines Standorts schon tut, würde acht weitere Dinge hinzufügen, bei denen sich subtile Fehler einschleichen, für Protokolle, bei denen die Anlagen am schwersten zu testen sind. Wenn ein Standort wirklich kein Gateway hat und eines davon nativ braucht, ist das echte Arbeit, die eingeplant werden muss, keine Datei, die man hinzufügt und die "not implemented" protokolliert.

**In diesem Baum gibt es keine Platzhaltertreiber.** Ein Protokoll hat entweder eine funktionierende Implementierung oder steht in diesem Abschnitt. Ein Test erzwingt, dass jedes vom Modell deklarierte Protokoll einen einkompilierten Treiber hat und umgekehrt.

## Zugangsdaten von Geräten

`config` und `address` eines Geräts sind der Ort, an dem ein Treiber findet, womit er sich anmeldet. Das sind die Zugangsdaten, die jedes Protokoll liest, und alle sind über die API nur schreibbar (4.15.1): Sie erscheinen für jede Rolle als `[redacted]`, ein Speichern, das den Platzhalter sendet oder den Schlüssel weglässt, behält den gespeicherten Wert, und eine neue Zeichenkette ersetzt ihn. Die Regeln und was nicht über die API läuft, stehen unter [Authentifizierung und Benutzer](/de/iot/authentication/#gerätezugangsdaten-sind-nur-schreibbar).

| Protokoll | Zugangsdaten in der Konfiguration | Zugangsdaten in der Adresse |
|---|---|---|
| OPC UA | `password` (mit `username`) | keine: Benutzerinformationen in der Adresse werden verborgen, und der Treiber ignoriert sie |
| MQTT / Sparkplug B | `password` (mit `username`) | `mqtt://user:pass@host`, was der Client verwendet |
| HTTP / REST | `password` (mit `username`, als Basic Auth gesendet); jeder Wert in `headers` außer einfachen wie `Accept` und `Content-Type`, dort gehört ein API-Schlüssel oder ein `Authorization`-Header hin; `body` und `writeBody`, wenn sie eine Zugangsdate erwähnen | `http://user:pass@host` und Query-Werte im Stil von `?api_key=`, in der Adresse und in `writeUrl` |
| MTConnect | `password` (mit `username`); jeder Wert in `headers`, mit denselben Ausnahmen | `http://user:pass@host` und Query-Werte |
| UniFi Network | `password` (mit `username`). Nur verschlüsselt gespeichert: Ohne Schlüssel (unten) lässt sich das Gerät nicht speichern | keine: Die Adresse ist die `https://`-URL der Konsole |
| BACnet/IP | keine | keine: Die Adresse ist `host` oder `host:port` |
| CODESYS | `password` (mit `username`), wie bei OPC UA | keine: Benutzerinformationen in der Adresse werden verborgen, und der Treiber ignoriert sie |
| SNMP | `community` (v1, v2c); `authPassword` und `privPassword` (v3), mit `username` | keine: Die Adresse ist `host` oder `host:port` |
| Modbus, S7comm, EtherNet/IP | keine | keine: Benutzerinformationen in der Adresse werden verborgen, und der Treiber ignoriert sie |

**Verschlüsselt im Ruhezustand.** Mit gesetztem `HOTLOOP_SECRET_KEY_FILE` (das Chart setzt es, mit einem Schlüssel, den es erzeugt) wird jede Zugangsdate in der obigen Konfigurationsspalte in der Datenbank mit diesem Schlüssel verschlüsselt, der außerhalb der Datenbank liegt, sodass ein Dump oder Backup Chiffretext enthält. Der Rest von HotLoop und die Treiber sehen den Unterschied nie. Eine Zugangsdate, die in eine URL (`mqtt://user:pass@host`, `?api_key=`) oder in Freitext wie einen HTTP-`body` geschrieben ist, wird ebenfalls verschlüsselt: Die ganze Adresse oder Option wird versiegelt und kommt genau so zurück, wie sie eingegeben wurde, und eine URL ohne etwas Geheimes bleibt lesbar. Die Option `password` bleibt der ordentlichere Ort dafür. Siehe [Backups und Wiederherstellung](/de/iot/backup/#gerätezugangsdaten-und-der-geheime-schlüssel).

Jede andere Option, deren Name nach einer Zugangsdate aussieht (er enthält `password`, `token`, `secret`, `apikey`, `authorization`, `private`, `passphrase`, endet auf `key` oder hat ein ganzes Wort wie `pass`, `pw`, `auth`, `cred` oder `sig`, unter anderem), wird ebenfalls verborgen, in welchem Protokoll auch immer, sodass eine später zu einem Treiber hinzugefügte Option verborgen bleibt, bis jemand entscheidet, dass sie es nicht sein soll. Ein Test durchläuft die Optionen jedes Treibers und scheitert, bis jede in der Liste der Zugangsdaten oder in der Liste der bekanntermaßen unkritischen Optionen steht. Siehe [Authentifizierung und Benutzer](/de/iot/authentication/#gerätezugangsdaten-sind-nur-schreibbar) für die vollständigen Regeln.

## Ein Gerät hinzufügen

1. **Geräte → Gerät hinzufügen.** Wählen Sie das Protokoll, geben Sie ihm eine Adresse.
2. **Tags entdecken**, wo das Protokoll es unterstützt: OPC UA, EtherNet/IP, MTConnect, MQTT (nach einer Sparkplug-Geburt), HTTP, SNMP, BACnet/IP, CODESYS. Modbus und S7comm können ihre eigenen Punkte nicht aufzählen, deklarieren Sie diese also anhand der Gerätedokumentation.
3. Importierte Tags werden **schreibgeschützt** angelegt. Ein Punkt, den das Gerät zufällig anbietet, ist kein Punkt, von dem jemand entschieden hat, dass er angesteuert werden darf. Markieren Sie Tags einzeln und mit Absicht als beschreibbar.
4. Setzen Sie `scale` und `offset` für Rohwerte: `engineering = raw × scale + offset`. Sendet das Messgerät einen Code, wenn ein Kanal tot oder außerhalb des Bereichs ist, tragen Sie ihn unter [Werte ohne Daten](#werte-ohne-daten) ein, damit er als schlecht gelesen wird statt als Zahl.
5. Setzen Sie ein `deadband` auf alles, was rauscht. Es unterdrückt Historian-Schreibvorgänge bei Änderungen, die zu klein sind, um zu zählen, und ohne es schreibt ein 12-Bit-Sensor, der in seinem letzten Bit zittert, für immer in jedem Zyklus eine Zeile.

## Werte ohne Daten

Ein Schreiber mit durchgebranntem Thermoelement wird nicht still. Er antwortet weiter, und was er ins Register schreibt, ist ein Code: 0x8005 für "undefined", 0x7FFF für "over range". Als int16 mit einer Skalierung von 0,1 gelesen, sind 0x8005 -3276,3 Grad, und bevor wir das behoben haben, kam das mit **guter** Qualität zurück, ging als echte Temperatur in den Historian und blieb dort, damit die Alarme darüber urteilten. Ein toter Sensor sah aus wie ein kalter.

Ein Tag kann also die Rohwerte auflisten, die "keine Messung" bedeuten. Jeder hat einen Grund. Steht der Rohwert eines Messwerts auf der Liste, ist der Messwert **schlecht**, der Grund steht dabei, und Skalierung und Offset berühren ihn nie.

```json
{
  "deviceId": "dx-1", "name": "ch01", "address": "input:1:int16",
  "dataType": "float", "unit": "C", "scale": 0.1, "enabled": true,
  "noData": [
    {"raw": "0x7FFF", "reason": "+over"},
    {"raw": "0x8001", "reason": "-over"},
    {"raw": "0x8002", "reason": "skip"},
    {"raw": "0x8004", "reason": "error"},
    {"raw": "0x8005", "reason": "undefined"},
    {"raw": "0x7F7F", "reason": "power fail"},
    {"raw": "0x7FFA", "reason": "burnout up"},
    {"raw": "0x8006", "reason": "burnout down"}
  ]
}
```

Diese acht sind die Codes der Yokogawa-DX-Familie, aus dem Kommunikationshandbuch des DX (IM 04L41B01-17E, Abschnitt 4.3, Seite 4-35). Sie sind nichts Besonderes für HotLoop: Es ist dasselbe Feld an jedem Tag jedes Protokolls, und die DX-Liste ist nur die, die uns zuerst erwischt hat. Jeder steht am Tag, sodass ein Schreiberkanal, der in einer anderen Einheit wirklich 0x7F7F lesen kann, ihn als Messwert behält.

| Feld | <span class="sr-only">Details</span> |
|---|---|
| `raw` | Der Code des Geräts, so geschrieben, wie sein Handbuch ihn druckt: `"0x8005"` (hex), `"-32763"` oder `32773` (dezimal). Eine Zeichenkette oder eine einfache Zahl. Erforderlich |
| `reason` | Was die Qualität des Messwerts sagt. Bis zu 120 Zeichen. Weggelassen lautet er `raw value 0x8005 means no measurement`, sodass ein Messwert nie schlecht wird, ohne zu sagen, warum |

Im Tag-Editor ist es das Feld **Werte ohne Daten**: ein Code pro Zeile, der Code, ein Leerzeichen, der Grund.

### Welche Zahl Sie schreiben

Bei einem registergestützten Modbus-Punkt ist der Code die Ganzzahl, die das Gerät hält, nachdem die Byte- und Wortreihenfolge des Punkts angewendet wurde. Das ist dieselbe Zahl, zu der der Punkt dekodiert, sodass ein Handbuch, das sagt "das Messgerät liefert 8005h", hier genau `"0x8005"` bedeutet.

- **int16 und die anderen vorzeichenbehafteten Typen.** `0x8005` und `-32763` sind dasselbe Register, und `32773` ebenfalls. Schreiben Sie, was das Handbuch schreibt; alle drei passen. Ein Code, der nicht in den Typ passt (`0x10000` bei einem int16), wird beim Verbinden des Geräts abgelehnt, weil eine Liste, die nie passen kann, schlimmer ist als ein Fehler. Zwei Schreibweisen desselben Werts an einem Tag werden ebenfalls abgelehnt.
- **uint16 und die anderen vorzeichenlosen Typen.** `0` bis zum Maximum des Typs. Eine negative Zahl wird abgelehnt.
- **int32, uint32, int64, uint64.** Dieselben Regeln bei 32 und 64 Bit. `0x7FFFFFFF` bei einem int32 mit Wortreihenfolge `CDAB` ist der Wert, nachdem die Wörter richtig herum gelegt wurden, nicht die Reihenfolge, in der sie von der Leitung kamen.
- **float32 und float64.** Der Code ist das Bitmuster des Registers, er muss also hex sein: `0x7FC00000` für ein stilles NaN. Eine Dezimalzahl wird abgelehnt, weil 32773 als float und 32773 als Bitmuster verschiedene Dinge sind und wir nicht raten.
- **Bits, Coils, Discrete Inputs und Strings.** Keine Rohzahl zum Vergleichen, daher wird `noData` bei einem davon beim Verbinden des Geräts abgelehnt.

Die Prüfung erfolgt auf den Rohbits, vor dem Dekodieren, vor der Skalierung, vor dem Offset.

### Andere Protokolle

Jeder Treiber, der eine bereits dekodierte Zahl liefert, prüft dieselbe Liste: S7comm, EtherNet/IP, OPC UA, HTTP und MQTT (einschließlich entdeckter Geräte). Verglichen wird diese dekodierte Zahl als ganze Zahl, schreiben Sie sie also als die Zahl, die sie ist. Ein S7-INT mit 0x8005 ist -32763, schreiben Sie also `-32763`. Hex ist hier nur eine andere Schreibweise derselben Zahl, weil eine dekodierte Zahl ihre Breite verloren hat und nicht als Bitmuster zurückgelesen werden kann. Ein Bruchwert passt nie. Die Liste lohnt sich nur dort, wo das Gerät solche Codes sendet; das meiste, was MTConnect und UniFi melden, tut das nie.

### Was ein Sentinel bewirkt

- Die **Qualität** ist `bad`, und der Messwert trägt den Grund. Er erscheint in `GET /api/values` und im Live-Strom (`reason`), neben der Qualität in der Tags-Ansicht, und an den Entitäten des Tags als Attribut `quality_reason`.
- Der **Wert** ist leer, nicht null und nicht der skalierte Code. Skalierung und Offset werden nicht angewendet.
- Der **Historian** zeichnet die Qualität als schlecht auf, wie bei jedem anderen schlechten Messwert, und seine Wertspalte enthält nichts Aussagekräftiges. Ein Bucket ohne einen guten Messwert zeigt sich als Lücke im Trend, wie bei jedem schlechten Messwert.
- **Alarme.** Ein schlechter Messwert löst nie einen Wertalarm aus: hoch, niedrig, gleich, Änderungsrate behalten alle ihren vorherigen Zustand, wie bei jedem schlechten Messwert. Ein `bad-quality`-Alarm am Tag wird dagegen ausgelöst, und seine Standardmeldung trägt den Grund (`dx-1/ch01 bad-quality: undefined`). Verwenden Sie `{reason}` in Ihrer eigenen Meldung, um ihn dort einzusetzen.
- Das **Logbuch** zeichnet auf, dass die Entität des Tags schlecht wird, und der Grund ist das Attribut `quality_reason` der Entität.

### Wo es liegt

Am Tag, mit ihm gespeichert. Über die API ist es die Liste `noData` bei `POST /api/tags` (siehe [die HTTP-API](/de/iot/api/#post-apitags)), im Editor ist es das Feld oben, und in einem Relay ist es dasselbe JSON im Tag der Gerätedatei (siehe [Relay-Referenz](/de/relay/reference/)). Das Speichern des Tags lädt das laufende Gerät neu, sodass eine Änderung bei der nächsten Abfrage wirksam wird und nichts von Hand neu gestartet wird. Eine erneute Entdeckung lässt die Liste eines Tags unangetastet.

## Qualität

Jeder Messwert trägt `good`, `uncertain` oder `bad`.

**Schlecht heißt, dass der Wert nicht bekannt ist. Es heißt nicht null.** Ein Treiber, der einen Punkt nicht lesen kann, gibt trotzdem einen Messwert aus, als schlecht markiert, weil Stille von einem Wert, der sich nicht geändert hat, nicht zu unterscheiden ist, und in einem Trend ist der Unterschied zwischen "der Sensor liest 0" und "der Sensor antwortet nicht mehr" der Unterschied zwischen einem Prozessproblem und einem Instrumentenproblem.

Die Alarmauswertung behält bei einem schlechten Messwert ihren vorherigen Zustand, statt ihn auszuwerten. Ein Sensor, der auf null ausfällt, würde sonst jeden Niedrigalarm der Einheit auslösen und wie ein Prozessereignis aussehen.
