---
title: "Geführte Integrationen"
description: "Richten Sie HotLoop auf ein Gerät mit bekannter Adresse, sehen Sie, was darauf ist, und behalten Sie die Punkte. SNMP, BACnet/IP, OPC UA, nur lesend."
---

Sie kennen die Adresse eines Geräts und wollen seine Messwerte heute Nachmittag auf einem Glass-Bildschirm sehen. Eine Integration bringt sie dorthin. Sie zeigen HotLoop das Gerät, beantworten ein paar Fragen und sehen, was darauf ist. Dann behalten Sie die Punkte, die Sie wollen, und die Integration legt das Gerät und seine Tags an. Entitäten ergeben sich aus den Tags, wie bei jedem Tag. Die neuen Punkte sind eine Minute später in der Entitäts-API, in Automatisierungen und auf Glass-Bildschirmen.

Es gibt drei Wege, wie ein Gerät in HotLoop kommt, und sie sind dafür gedacht, nebeneinander zu bestehen:

| <span class="sr-only">Details</span> | Wer es startet | Was es braucht |
|---|---|---|
| [MQTT-Erkennung](/de/iot/mqtt-discovery/) | Das Gerät, indem es sich an einem Broker ankündigt | Einen Publisher, der eines der Formate spricht |
| [Netzwerk-Erkennung](/de/iot/network-discovery/) | Das Netzwerk, indem es abgehört wird | Nichts vom Gerät; sie sagt Ihnen, was sie gehört hat und wie HotLoop mit ihm sprechen könnte |
| **Integrationen** (diese Seite) | Sie, mit einer Adresse | Ein Gerät, das sein eigenes Protokoll beantwortet |

Eine Integration schreibt beim Einrichten nie auf das Gerät. Nichts, was sie anlegt, ist scharf geschaltet. Ein gefundener Punkt ist ein Punkt, von dem noch niemand entschieden hat, dass er befehligt werden darf. Jedes Tag, das ein Setup anlegt, ist deshalb schreibgeschützt, bis jemand es scharf schaltet. Sie schalten Tags einzeln im Tag-Editor scharf, wie bei einem Tag aus jeder anderen Quelle. Sobald eine Person eines scharf geschaltet hat, wird es wie jedes Tag über Safe writes geschrieben.

## Vier Integrationen werden mitgeliefert, jede gegen einen echten Server nachgewiesen

| Integration | Protokoll | Geprüft mit |
|---|---|---|
| OPC-UA-Server (`opcua`) | [OPC UA](/de/iot/protocols/#opc-ua) | Einem echten OPC-UA-Server |
| SNMP-Gerät (`snmp`) | [SNMP](/de/iot/protocols/#snmp) | Einem echten SNMP-Agenten, v1, v2c und v3 |
| BACnet/IP-Gerät (`bacnet`) | [BACnet/IP](/de/iot/protocols/#bacnetip) | Einem unabhängigen BACnet-Stack |
| CODESYS-SPS (`codesys`) | [CODESYS](/de/iot/protocols/#codesys) | CODESYS Control for Linux SL 4.22.0.0, mit zwei echten SPS-Programmen, eines davon sehr viel größer |

Weitere kommen auf diesem Gerüst hinzu, sobald sie sich gegen einen echten Server beweisen lassen.

## HotLoops Messwerte hinaussenden, statt ein Gerät hereinzuholen

Eine Integration holt ein Gerät herein. Um die Messwerte und Ereignisse von HotLoop an einen Kafka-Broker zu senden, siehe [den Kafka-API-Ereignisstrom](/de/iot/historian-targets/#kafka-api-ereignisstrom) unter den Historian-Zielen. Er deckt Apache Kafka und Redpanda mit TLS, SASL, Client-Zertifikaten, Kerberos und OAuth ab. Er ergänzt eine Schema-Registry, wenn Sie eine betreiben, mit den Messwerten in einem Topic und dem Systemprotokoll in einem anderen.

Um sie als OPC UA PubSub (UADP über UDP) zu senden oder die eines Publishers zu lesen, siehe [OPC UA PubSub](/de/iot/protocols/#opc-ua-pubsub-uadp). Einen zu lesen ist ein Gerät mit dem Protokoll `opcua-pubsub`. Es hat keinen Einrichtungsablauf, denn ein Datagramm trägt Feldpositionen und keine Namen.

## SNMP

Nutzen Sie es für einen Switch, eine USV, eine PDU, einen Leistungsmesser oder alles, was einen SNMP-Agenten betreibt. Die Fragen richten sich nach der Version, und es gibt keine Standard-Community:

* Version 2c fragt nach einer Community.
* Version 3 fragt nach einem Benutzer und nur den Passphrasen, die ihre Sicherheitsstufe braucht.

Der Probe durchläuft die Systemgruppe, die Schnittstellentabellen, die Host-Ressourcen, die Lasttabelle und die Extend-Ausgaben eines SNMP-Agenten. Das sind die Objekte, die HotLoop benennen kann. Der Probe zeigt jedes mit dem, was der Agent sagte, dass er gerade hält. Er **schlägt** die vor, die jemand haben will, der auf ein neues Gerät zeigt:

* Name, Standort und Betriebszeit des Geräts, in Sekunden angezeigt und nicht in den Hundertsteln des Agenten.
* Den Betriebszustand und die Fehlerzähler jeder Schnittstelle.
* Die Byte-Zähler jeder Schnittstelle, die 64-Bit-Zähler, wo der Agent sie hat.
* Die Lastmittelwerte.
* Alle Extend-Zeilen.

Die Hinweise des Probes sagen, wie viele vorgeschlagene Punkte Zähler sind, denn ein Zähler in einem Diagramm will eine Rate.

Alles andere, was der Agent hat, bleibt lesbar. Richten Sie es von Hand als Tag ein, dessen Adresse die OID ist. [Der SNMP-Treiber](/de/iot/protocols/#snmp) behandelt, was ein Tag wird und was ein fehlendes Objekt bewirkt. Er sagt auch, warum eine falsche v2c-Community wie ein totes Gerät aussieht.

Die Einrichtung liest nur. Ein Tag, das Sie scharf schalten, wird mit einem SNMP-SET über Safe writes geschrieben: siehe [den SNMP-Treiber](/de/iot/protocols/#snmp).

## BACnet/IP

Nutzen Sie es für einen Gebäudeautomations-Controller, einen Zähler, einen Thermostat oder alles im IP-Netzwerk, das BACnet spricht. Die Fragen sind:

* Die Adresse des Geräts.
* Die Geräteinstanz, wenn Sie sie kennen. HotLoop lehnt dann ein anderes Gerät ab, das an dieser Adresse antwortet.
* Von welcher Netzwerkkarte gesendet wird, wenn der Rechner zwei hat.

Der Probe fragt das Gerät, wer es ist, und liest seine Objektliste. Dann liest er:

* Jedes analoge, binäre und Multi-State-Objekt, das er findet.
* Die Werte vom Typ Integer, Large Analog, Accumulator und Character String.

Bei jedem liest er den Namen, die Beschreibung, die Einheiten, den aktuellen Wert und die Statusflags. Er zeigt jedes mit dem, was er gerade gelesen hat, und schlägt die ersten hundert vor. Einheiten kommen als Bezeichnung und, wo sie eine meinen, als Geräteklasse herüber. Ein `degrees-celsius`-Eingang ist deshalb eine Temperatur in `°C`.

Die Hinweise des Probes sagen, wie viele Objekte einen Fehler melden und wie viele außer Betrieb sind. Ein Objekt mit Fehler liest sich schlecht, bis das Gerät ihn löscht. Ein Objekt außer Betrieb liest sich ungewiss, denn sein Wert ist das, was hineingeschrieben wurde. Die Beschreibung eines Multi-State-Objekts listet seine Zustände auf, und seine Stichprobe zeigt den Zustand ebenso wie die Zahl.

Die Einrichtung liest nur. Ein Tag, das Sie scharf schalten, wird mit WriteProperty über Safe writes geschrieben, mit der Priorität, die seine Adresse nennt. HotLoop erreicht kein Gerät hinter einem BACnet-Router. Siehe [den BACnet/IP-Treiber](/de/iot/protocols/#bacnetip), was abgedeckt ist und was nicht.

## CODESYS

Nutzen Sie es für eine SPS, die eine CODESYS-Control-Laufzeit betreibt. Die Fragen sind die von OPC UA. Es sind die Adresse, die Sicherheit und ein Benutzername und Passwort, wenn die Benutzerverwaltung der SPS an ist. Drei weitere sind optional:

* Der aufzulistende Teil der Anwendung.
* Die Namen von SPS und Anwendung.
* Wie viele Elemente eines Arrays aufgelistet werden.

Der Probe verbindet sich mit dem OPC-UA-Server der Laufzeit und findet die SPS und ihre Anwendung. Er listet die Variablen auf, die die Anwendung exportiert (ihre Symbolkonfiguration), unter den Namen, die der Programmierer geschrieben hat. Jede kommt mit ihrem Typ und damit, ob sie beschrieben werden kann. Er schlägt die eigenen Variablen der Anwendung vor und nicht die Elemente ihrer Puffer. Seine Hinweise sagen, wie viele Arrays er nur teilweise aufgelistet hat. Einer SPS, in der nichts exportiert ist, wird gesagt, wie man etwas exportiert.

Ein CODESYS-Gerät wird einmal pro Sekunde gelesen. So oft bittet der Treiber den OPC-UA-Server der Laufzeit, jede Variable anzusehen. Ein Bildschirm liegt deshalb etwa eine Sekunde hinter der SPS und nicht mehr. Der eigene Standard der Laufzeit ist fünf Sekunden, und das ist für einen Bildschirm langsam. Eine Pumpe startet, und die Seite sagt es fünf Sekunden später. Ändern Sie das Abfrageintervall des Geräts oder sein `samplingIntervalMs`, um mehr zu verlangen. Die Untergrenze, an die jedes Gerät gebunden ist, und die OperationLimits des Servers gelten weiterhin.

Fügen Sie der Einrichtungsanfrage `"dashboard": true` hinzu, und die Punkte, die Sie behalten, bekommen auch einen Glass-Bildschirm. Er ist nach dem Gerät benannt und hat:

* Eine Überschrift.
* Einen Trend der Zahlen, die sich bewegen.
* Die Alarme des Geräts.
* Eine Wertkarte für jeden Punkt, unter einer Überschrift für seine Variablenliste. Es ist ein erster Bildschirm, der aus dem Programm gebaut wird, wie es ist, und er wird wie jeder Glass-Bildschirm bearbeitet. Nichts darauf befehligt irgendetwas, und jedes Tag ist weiterhin schreibgeschützt, bis es scharf geschaltet wird.

Eine SPS mit neu startender Laufzeit oder einem neu heruntergeladenen Programm wird von selbst wieder aufgenommen. Siehe [den CODESYS-Treiber](/de/iot/protocols/#codesys).

## Drei Aufrufe führen von einer Adresse zu einem Gerät mit Tags

Die ersten beiden Aufrufe speichern nichts.

1. **Fragen.** `GET /api/integrations` listet jede Integration und ihre Fragen auf. Jede Frage hat eine Art (`text`, `number`, `bool`, `choice` oder `secret`), einen Standardwert und ob sie erforderlich ist. Wenn sie erst nach einer anderen Antwort zählt, hat sie `showWhen`. Ein Bildschirm wird daraus gezeichnet und aus nichts sonst, darum braucht eine neue Integration keinen neuen Bildschirm.
2. **Ansehen.** `POST /api/integrations/{id}/probe` nimmt die Antworten und prüft sie. Es verbindet sich mit dem Treiber der Integration mit dem echten Gerät und meldet, was es ist und was es hat. Der Bericht enthält einen vorgeschlagenen Namen, was das Gerät über sich selbst sagt, und lesenswerte Hinweise. Er enthält auch jeden gefundenen Punkt als Tag-förmigen Datensatz mit einem `sample` dessen, was gelesen wurde. Sie können das mit der Zahl auf der eigenen Anzeige der Maschine vergleichen.
3. **Behalten.** `POST /api/integrations/{id}/setup` nimmt dieselben Antworten und die Namen der Punkte, die behalten werden.
   * Keine genannten behält die mit der Markierung `suggested`.
   * Es legt das Gerät und seine Tags an und lädt die Laufzeit neu, damit das Gerät aktiviert ist und abgefragt wird.
   * Eine Integration, die einen ersten Glass-Bildschirm anlegen kann (CODESYS), tut das, wenn die Anfrage `"dashboard": true` enthält. Sie antwortet dann mit der ID des Glass-Bildschirms.

Die Einrichtung sieht das Gerät erneut an, statt dem Probe zu trauen. Die Vorstellung eines Clients davon, was er vor einer Minute gefunden hat, ist eine Behauptung. Die Punkte werden gegen das Gerät geprüft, wie es ist, wenn das Gerät angelegt wird. Ein Name, der nicht darauf ist, ist ein `400` und kein übersprungener Punkt, denn jemand hat ihn namentlich verlangt.

Eine Einrichtung, die auf halbem Weg scheitert, mit gespeichertem Gerät und ohne Tags, entfernt das Gerät, das sie gerade angelegt hat. Ein Gerät, das schon existiert, wird mit einem `400` abgelehnt und nie überschrieben. Um einem vorhandenen Gerät Punkte hinzuzufügen, nutzen Sie sein Browse und Import.

## Antworten werden geprüft, bevor etwas versucht wird

Das Framework prüft jede Antwort gegen ihre Frage, bevor eine Integration sie sieht, und meldet jedes Problem auf einmal. Ein Formular wird einmal korrigiert und nicht einmal pro Fehler:

* Eine erforderliche Frage, die leer ist, ist „X is required“.
* Eine Zahl muss eine ganze Zahl innerhalb des Bereichs der Frage sein.
* Eine Auswahl muss eine ihrer Auswahlmöglichkeiten sein.
* Ein Bool muss ein Bool sein.
* Eine Antwort auf eine Frage, die die Integration nicht stellt, wird abgelehnt und nicht ignoriert. Ein falsch geschriebenes `pasword`, das ohne ein Wort verworfen wird, ist ein Gerät, das sich ohne Hinweis nicht anmelden kann.
* Ein Secret darf nicht der Platzhalter `[redacted]` sein, den die API anstelle eines gespeicherten zeigt. Ihn zurückzusenden würde den Platzhalter als Passwort speichern.
* Eine Frage, die nicht angezeigt wird (`showWhen`), wird ignoriert und ist nicht erforderlich.

Zugangsdaten werden so gehalten wie die eines Geräts. Sie werden im Ruhezustand versiegelt, wenn HotLoop einen Siegelschlüssel hat, und vor jeder API-Antwort und jedem Fehler verborgen. Ein Probe speichert nie, was ihm gegeben wurde.

## Ein Gerät, das nicht antwortet, bekommt die eigene Meldung des Treibers

Die Antwort ist ein `502` mit dem, was schiefging, und sie lautet „could not reach the device: ...“, wenn sich nichts verbunden hat, und „connected, but could not list its points: ...“, wenn es sich verbunden und dann nicht geantwortet hat. Das ist die Antwort des Geräts zum Lesen, kein Fehler in HotLoop und keine schlechte Anfrage. Ein geschlossener Port, eine falsche Community oder eine Firewall enden alle hier, und die Meldung ist die des Treibers selbst.

## Wer proben und einrichten darf

Jedes Produkt trägt zwei Berechtigungen:

* `devices.write` für Probe und Einrichtung, die von der HotLoop-Box aus über das Netzwerk greifen. Auch das Speichern eines Geräts braucht sie.
* `devices.read` zum Auflisten.

Die Routen stehen in [der HTTP-API](/de/iot/api/#integrationen).

## Eine Integration für ein Protokoll hinzufügen, das Sie gegen einen echten Server nachweisen können

Eine Integration ist ein Go-Typ mit drei Methoden und einem `Register`-Aufruf in seinem `init`:

* `Info()` sagt, was sie ist: ID, Name, das Protokoll des Treibers, wie nach der Adresse gefragt wird, und die Fragen.
* `Configure()` macht aus geprüften Antworten eine Adresse und den eigenen Konfigurationsblock des Treibers. Es lehnt ab, was eine Frage nicht ausdrücken kann.
* `Discover()` erreicht das echte Gerät und meldet, was darauf ist.

Beim Start lehnt das Framework eine Integration ab, die kein Katalogeintrag sein kann. Das sind die Fälle:

* Eine doppelte ID.
* Ein Protokoll, das das Modell nicht deklariert.
* Eine Frage ohne Bezeichnung.
* Eine Auswahl ohne Auswahlmöglichkeiten.
* Ein Standardwert, der keine gültige Antwort ist.
* Ein `showWhen`, das eine Frage nennt, die es nicht gibt.

Ein Test bindet außerdem jede Integration an ein Protokoll mit einkompiliertem Treiber.

Wo es keinen echten Server zum Ausführen gibt, gibt es keine Integration. Die [Roadmap](/de/roadmap/) sagt, welche auf Hardware warten.
