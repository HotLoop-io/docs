---
title: "Der eingebettete MQTT-Broker"
description: "Ein Broker im selben Prozess, sodass eine kleine Box die ganze Installation sein kann, mit Listenern, Konten und den Einstellungen, die ihn einschalten."
---

:::note[Enthält auch, was noch kommt]
Diese Seite behandelt auch einige Dinge, die neuer sind als HotLoop core 4.33.1, das aktuelle Release. Teile davon sind in Ihrer Installation womöglich noch nicht enthalten. Die [Versionshinweise](/de/releases/) sagen, was sich geändert hat.
:::

Eine kleine Installation sollte keine zweite Box nur für MQTT brauchen. Darum betreibt HotLoop seit 4.11.0 einen eigenen MQTT-Broker im selben Prozess. Er ist standardmäßig aktiv (`HOTLOOP_BROKER_ENABLED`), im Binary und im Helm-Chart. Er lauscht auf :1883.

Der Service der Helm-Charts veröffentlicht immer 1883, und 8883 bei aktivem TLS. Die Ports sind `broker.service.port` und `broker.tls.service.port`, und beide zeigen auf die benannten Ports des Containers. Läuft auf Ihrem Knoten schon ein Broker auf 1883? Setzen Sie `broker.port`, damit der Pod woanders lauscht. Erreichbar bleibt er unter `<release>-broker:1883`.

Belegt ein anderer Broker den Port, bleibt der eingebettete Broker untätig und schreibt das ins Log. HotLoop startet trotzdem. Setzen Sie `HOTLOOP_BROKER_LISTEN_ADDR` auf eine freie Adresse, oder schalten Sie ihn ab. Ein von Ihnen gewählter Port, der sich nicht binden lässt, bleibt ein Fehler. Eine Bereitstellung, in der schon Mosquitto oder EMQX läuft, hat nichts, worauf sie das richten müsste. Ein zweiter Broker neben einem bestehenden ist kein sicherer Standard, den man sich einfach ausdenkt.

## Warum HotLoop selbst einen Broker betreibt

Edge-Publish und Flottenverwaltung verbinden sich beide nach außen über `BrokerAddress` mit einem MQTT-Broker. Edge-Publish ist das Gateway als Sparkplug-Edge-Knoten, und die Flottenverwaltung verfolgt registrierte Relays. Keines von beiden hat je selbst einen Broker betrieben, was in Ordnung ist, wenn eine Bereitstellung schon einen hat. Das kann eine vorhandene Mosquitto-Instanz sein oder eine, die aus anderen Gründen neben HotLoop läuft. Als einzige Möglichkeit ist das nicht in Ordnung. HotLoop gibt es, um die beweglichen Teile zu verringern, von denen eine Fertigung abhängt. Eine zweite Infrastrukturkomponente nur für den Sparkplug-Hub eines Gateways bringt durch die Hintertür ein bewegliches Teil zurück.

Mit `HOTLOOP_BROKER_ENABLED=true` lauscht derselbe Prozess auf seiner eigenen Adresse auf MQTT-Verbindungen. Richten Sie Edge-Publish, die Flottenverwaltung oder den `HOTLOOP_EDGE_PUBLISH_BROKER` eines externen Relays stattdessen auf `localhost:1883`. Im Cluster nehmen Sie die Service-Adresse des Gateways selbst.

## Den eingebetteten Broker oder einen dedizierten wählen

**Nutzen Sie ihn** für ein einzelnes Gateway, eine Handvoll Relays und Verkehr, den ein eingebetteter Broker bewältigt. Er teilt sich einen Prozess mit dem Historian, der Alarm-Engine und der HTTP-API. Das ist der Normalfall, auf den dieses ganze Projekt zielt: ein Werk, eine Box, minimale Infrastruktur.

**Nutzen Sie einen dedizierten Broker**, wenn Sie echte Skalierung brauchen. Das heißt mehrere unabhängige Sparkplug-Host-Anwendungen, sehr hohes Fan-out, Bridging zwischen Standorten, Clustering oder horizontale Skalierung. Es heißt auch die eigenen Betriebswerkzeuge eines Brokers: detaillierte Metriken, dynamische ACLs, Plugin-Ökosysteme. Betreiben Sie Mosquitto, EMQX oder einen anderen dedizierten Broker. Richten Sie die `EdgePublishConfig` und die `FleetConfig` des Gateways darauf aus, wie in jeder anderen Bereitstellung. Der eingebettete Broker ist für die Bereitstellungen, die sonst gar keinen Broker hätten.

## Anmeldungen und worauf jede zugreifen darf

Drei Arten von Anmeldungen kommen hinein, und sie sind nicht gleich.

**In HotLoop angelegte Anmeldungen** (Settings, MQTT, oder `/api/broker/logins` in [Die HTTP-API](/de/iot/api/)) tragen Regeln: die Topics, auf die die Anmeldung veröffentlichen darf, und die, die sie abonnieren darf. `%u` in einer Regel ist der eigene Name der Anmeldung und `%p` das Discovery-Präfix. Sie beginnen mit einem Profil und lassen sich danach von Ihnen bearbeiten:

| Profil | Veröffentlichen | Abonnieren | Für |
|---|---|---|---|
| `shelly` | `%u/#`, `shellies/announce` | `%u/#`, `shellies/command`, `%p/status` | einen Shelly Gen2 oder neuer, Anmeldung nach dem Präfix seines MQTT-Topics benannt |
| `esphome` | `%u/#`, `%p/+/%u/+/config`, `esphome/discover/%u` | `%u/#`, `%p/status`, `esphome/discover` | einen ESPHome-Knoten, Anmeldung nach dem Knoten benannt |
| `tasmota` | `tele/%u/#`, `stat/%u/#`, `tasmota/discovery/+/config`, `tasmota/discovery/+/sensors` | `cmnd/%u/#`, `cmnd/tasmotas/#` | ein Tasmota-Gerät, Anmeldung nach seinem Topic benannt |
| `zigbee2mqtt` | `%u/#`, `%p/#` | `%u/#`, `%p/status` | eine Zigbee2MQTT-Bridge, Anmeldung nach ihrem Basis-Topic benannt |
| `integration` | nichts | `#` | ein Dashboard, ein Historian, Sie mit MQTT Explorer |
| `full` | `#` | `#` | alles, das ganze Werk |

Benennen Sie den Login eines Shelly nach seinem Topic-Präfix, dann meldet und berichtet er sich als er selbst. Er kann nicht auf `cmnd/boiler/POWER` veröffentlichen. Er kann kein Gerät im Namen eines anderen ankündigen. Er kann nicht `#` abonnieren und die Anlage mitlesen. Der Broker prüft jede Veröffentlichung, jedes Abonnement und jede ausgehende Nachricht, sodass ein raffinierter Platzhalter keine Regel dehnen kann. Er prüft auch das Last Will, wenn sich der Client verbindet. Die Broker-Bibliothek veröffentlicht Wills, ohne jemanden zu fragen. Darum kommt eine Anmeldung nicht herein, deren Will auf ein Ziel zeigt, auf das sie nicht veröffentlichen darf. Sonst würde eine billige Steckdose ein retained `ON` am Heizkessel hinterlassen und sich selbst den Stecker ziehen.

Eine Änderung an einer Anmeldung greift mit dem nächsten Paket dieses Clients. Schränken Sie sie ein, verliert das verbundene Gerät die Topics sofort. Löschen Sie sie, kann der noch verbundene Client nichts mehr tun und sich nicht erneut verbinden. Passwörter sind bcrypt-Hashes in `broker_logins`, das in jedem Backup steckt, und die API antwortet nie mit einem von beiden.

Zigbee2MQTT ist der Sonderfall. Eine Bridge meldet jedes Gerät an ihrem Funkmodul an, darum darf ihr Profil überall unter dem Präfix veröffentlichen. Das ist die Aufgabe der Bridge, und deshalb zeigt der Bildschirm Discovered, wer was angekündigt hat.

**`HOTLOOP_BROKER_USERS`** ist die alte Liste von `user:password`-Paaren. Nur der erste Doppelpunkt trennt, ein Passwort kann also einen enthalten. Jedes darf alles, auf jedem Topic, genau wie in 4.16 und 4.17. Niemand soll auf eine Anlage upgraden, deren Sparkplug-Verkehr plötzlich an einer ACL abprallt, die er nie geschrieben hat. Es macht aber auch jeden dieser Logins zu einem Schlüssel für die ganze Anlage. Stellen Sie Geräte auf in HotLoop angelegte Anmeldungen um. Behalten Sie die Umgebungsvariablen-Logins für das, was alles braucht: die Flotte, einen Relay, den Edge-Publisher. HotLoop prüft sie in konstanter Zeit und weist einen Benutzernamen mit falschem Passwort ab.

**Anonym** lässt jeden, der den Port erreicht, alles tun. Die Einstellung heißt `HOTLOOP_BROKER_ALLOW_ANONYMOUS`, Standard `false`. Sie schalten es pro Bereitstellung ein, für ein vertrauenswürdiges LAN oder einen Testaufbau. HotLoop entscheidet nie von sich aus, dass es in Ordnung ist, und der Bildschirm Discovered sagt es in Rot, solange es aktiv ist. Es lockert nichts für einen Client, der einen Benutzernamen sendet: Ein falsches Passwort bleibt ein falsches Passwort.

Ein Broker ohne `HOTLOOP_BROKER_USERS` und mit ausgeschaltetem anonymem Zugang startet problemlos. Bis jemand in HotLoop eine Anmeldung anlegt, kann sich nur HotLoop selbst verbinden.

Andere Broker setzen ihre eigenen ACLs durch, dieselbe Grenze, die [die Flottenverwaltung](/de/gateway/fleet/) zieht. Auf Mosquitto oder EMQX enthält [MQTT Discovery](/de/iot/mqtt-discovery/) eine ACL für den eigenen Login von HotLoop.

## Geräte am Broker entdecken, mit dem eigenen Login von HotLoop

Ist der Broker an, hört HotLoop auf ihm auf Geräte, die sich melden (siehe [MQTT Discovery](/de/iot/mqtt-discovery/)). Der Broker vermerkt, welcher Login und welcher Client jede Discovery-Konfiguration veröffentlicht hat, und der Bildschirm Discovered zeigt es. Ein Gerät, das von einem Login akzeptiert und von einem anderen angekündigt wurde, wird für eine Person zurückgehalten. Das Log trägt eine Warnung: "Kitchen re-announced by login garage-node; it was accepted from kitchen-node". Entweder hat jemand das Gerät auf einen neuen Login umgezogen, oder ein Login gibt sich als ein Gerät aus, das er nicht ist. Ein Mensch entscheidet.

Der eigene Client von HotLoop an diesem Broker ist der Discovery-Listener und die Treiber der entdeckten Geräte. Er meldet sich mit einem Login an, den der Broker bei jedem Start erzeugt und nur im Speicher hält. Er darf alles. Dafür gibt es nichts zu konfigurieren, nichts auf der Platte und nichts in einem Backup. Nach jedem Neustart ist es ein anderer.

## Broker-Verbindungen mit TLS verschlüsseln

Ein unverschlüsselter TCP-Listener (`HOTLOOP_BROKER_LISTEN_ADDR`, Standard `:1883`) ist immer verfügbar, sobald der Broker aktiv ist. Setzen Sie `HOTLOOP_BROKER_TLS_ENABLED=true`, um einen zweiten, unabhängigen Listener hinzuzufügen. Richten Sie `HOTLOOP_BROKER_TLS_CERT_FILE` und `HOTLOOP_BROKER_TLS_KEY_FILE` auf sein Zertifikat und seinen Schlüssel. Der Listener ist `HOTLOOP_BROKER_TLS_LISTEN_ADDR`, Standard `:8883`. Beide Listener laufen gleichzeitig, wenn TLS aktiv ist, und nichts schließt den unverschlüsselten. Um nur TLS zu erlauben, erzwingen Sie es auf der Netzwerkebene, mit einer NetworkPolicy oder einer Firewall-Regel. Die weitergehende Netzwerkfreigabe überlässt das Chart ebenso `networkPolicy.ingress`.

Ein Broker, der Zugangsdaten nur im Klartext akzeptiert, hat dasselbe Problem wie ein SMTP-Kanal, der das tut. Hier ist das Problem direkter, weil dieser Prozess das Passwort abfragt. Der TLS-Listener ist ein zweiter, getrennter Socket. Mosquitto, EMQX und die meisten MQTT-Broker nutzen dieselbe Form für einen Klartext-Port neben einem TLS-Port. Das passt zu MQTT, das kein weit verbreitetes eigenes In-Band-Upgrade hat.

HotLoop erzeugt kein eigenes Zertifikat, weder selbstsigniert noch anderweitig, weil nichts dahinter einem erfundenen vertrauen würde. Sie stellen ein echtes Zertifikat bereit, aus einer internen CA, von `cert-manager` oder aus jeder anderen Quelle.

## Den Broker ohne Neustart aus- und einschalten

Ein Administrator schaltet den Broker unter Settings, Built-in services aus oder wieder ein. Das `save_settings` von MCP tut dasselbe mit `ui.brokerEnabled`, true oder false. Ausgeschaltet schließt es den MQTT-Port und trennt jeden Client. Die Geräte, die über den Broker kamen, lesen sich als bad, mit dem Hinweis, dass ihr Broker hier nicht läuft. Eingeschaltet öffnet es den Port wieder mit einem neuen internen Login. Discovery lauscht wieder, und diese Geräte verbinden sich neu, ohne Neustart. Die in HotLoop angelegten Anmeldungen bleiben erhalten. Die Wahl liegt in der Datenbank und hat Vorrang vor `HOTLOOP_BROKER_ENABLED`. Sie übersteht einen Neustart und ein Upgrade. Die Variable ist nur der Standard für eine Installation, die nie gewählt hat. Der Eintrag zeigt, ob der Broker läuft. Ist er an und läuft nicht, steht dort der Grund, zum Beispiel dass ein anderer Broker auf der Box seinen Port belegt. Jede Änderung steht mit dem Urheber im Systemlog.

## Einstellungen, die den Broker steuern

| Variable | Standard | <span class="sr-only">Details</span> |
|---|---|---|
| `HOTLOOP_BROKER_ENABLED` | `true` | Im Binary und im Chart an; `false` schaltet den Broker aus. Eine in den Einstellungen getroffene Wahl hat Vorrang |
| `HOTLOOP_BROKER_LISTEN_ADDR` | `:1883` | Der TCP-Listener im Klartext |
| `HOTLOOP_BROKER_TLS_ENABLED` | `false` | Fügt einen zweiten, unabhängigen TLS-Listener hinzu |
| `HOTLOOP_BROKER_TLS_LISTEN_ADDR` | `:8883` | Wird nur verwendet, wenn TLS aktiviert ist |
| `HOTLOOP_BROKER_TLS_CERT_FILE` / `_KEY_FILE` | n/a | Erforderlich, wenn TLS aktiviert ist |
| `HOTLOOP_BROKER_ALLOW_ANONYMOUS` | `false` | Opt-in pro Installation; setzen Sie dies nie als Standard |
| `HOTLOOP_BROKER_USERS` | keine | `user:password,user2:password2`. Jeder darf alles; siehe oben. Anmeldungen mit Regeln werden in HotLoop angelegt |
| `HOTLOOP_BROKER_DISCOVERY` | `true` | Lauscht auf Geräte, die sich ankündigen; siehe [MQTT-Erkennung](/de/iot/mqtt-discovery/) |
| `HOTLOOP_BROKER_DISCOVERY_PREFIX` | `homeassistant` | Das Topic-Präfix, unter dem die Ankündigungen eintreffen |

## Wogegen es gelaufen ist

HotLoop wurde mit echten Geräten und echten Servern betrieben, und am 2026-11-17 auf echter Hardware.
