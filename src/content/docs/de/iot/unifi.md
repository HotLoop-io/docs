---
title: "UniFi-Netzwerk"
description: "Switches, Ports, PoE, WAN-Failover und Clients einer UniFi-Konsole als Tags, mit Bildschirmen, Ereignissen und Befehlen, die erst scharfgeschaltet wirken."
---

:::note[Enthält auch, was noch kommt]
Diese Seite beschreibt auch einiges, das neuer ist als HotLoop core 4.33.1, die aktuelle Version. Manches davon steckt vielleicht noch nicht in Ihrer Installation. Die [Versionshinweise](/de/releases/) zeigen, was sich bewegt hat.
:::

Das Netzwerk einer Anlage ist selbst Betriebsmittel. Wenn eine SPS verstummt, lautet die erste Frage: Liegt es an der SPS oder an ihrem Switch-Port? Bisher stand die Antwort in der UniFi-App auf irgendjemandes Handy. Deshalb liest HotLoop die UniFi-Konsole selbst. Jeder Switch, jeder Port, die PoE-Leistung, die WAN-Verbindungen und der Zustand des Standorts kommen als ganz normale Tags an. So funktionieren Alarme, Trends, Entitäten, Automationen, OPC UA und MCP darauf, ohne dass sie von UniFi wissen müssen.

Diese Seite behandelt den Treiber und die OT-Überwachung darüber, dazu die Bildschirme, den Ereignisstrom und die ersten Befehle (U1 bis U5 auf der [Roadmap](/de/roadmap/)). **HotLoop liest das Netzwerk und ändert es nur, wenn ein Mensch dafür ein Tag scharfgeschaltet hat.** Jedes Tag ist schreibgeschützt angelegt. Die wenigen Punkte, die Befehle sind (unten, "Commands"), laufen wie jedes Tag über Safe writes. Nichts wird gesendet, bis jemand dieses Tag als beschreibbar markiert. Die Konsole selbst weist ein Konto mit der Rolle View Only ab. Für alles außer den Befehlen darf das verwendete Konto View Only sein.

## UniFi-Konsole hinzufügen

Ein HotLoop-Gerät ist **ein Standort auf einer Konsole**. Der Cloud Gateway und der Express dahinter sind zwei Konsolen, also zwei Geräte mit zwei Anmeldungen, weil jede Konsole ihre eigenen lokalen Konten hat.

1. **Legen Sie auf der Konsole ein lokales Konto an.** Settings, Admins & Users, Add Admin, **Restrict to Local Access Only** anhaken, Rolle **View Only**. Ein Ubiquiti-Cloud-Konto kann sich nur über die App anmelden. Es verlangt MFA, und die Konsole beantwortet ein Skript mit 403. Unseres heißt `hotloop-ro`.
2. **Fügen Sie das Gerät hinzu.** Nehmen Sie das Protokoll `unifi` und als Adresse die URL der Konsole. Für eine Konsole mit UniFi OS (Cloud Gateway, Dream Machine, UniFi OS Server) ist das `https://host`. Für die selbst betriebene Network Application ist es `https://host:8443`. Ein Abfrageintervall von 15 s passt gut. Der Treiber liest eine Konsole nie öfter als alle 10 s, egal was im Intervall steht.
3. **Speichern Sie ohne Fingerabdruck.** Die erste Verbindung schlägt fehl und nennt den Fingerabdruck des Zertifikats, das die Konsole vorgezeigt hat. Prüfen Sie, dass es Ihre Konsole ist: Die Konsole zeigt ihr Zertifikat an, und den Fingerabdruck können Sie auch von Hand berechnen. Leiten Sie `openssl s_client -connect host:443` durch `openssl x509 -pubkey -noout`, dann durch `openssl pkey -pubin -outform der`, dann durch `sha256sum`. Tragen Sie das Ergebnis in `certFingerprint` ein und speichern Sie.
4. Die Tags legen sich bei der nächsten Abfrage von selbst an. Siehe unten.

HotLoop speichert ein UniFi-Gerät nur, wenn es einen Schlüssel hat, mit dem es das Passwort verschlüsselt. Das ist `HOTLOOP_SECRET_KEY_FILE`, das das Chart von selbst einrichtet. Siehe [Backups und Wiederherstellung](/de/iot/backup/#gerätezugangsdaten-und-der-geheime-schlüssel).

| Option | Standard | Was sie bewirkt |
|---|---|---|
| `site` | `default` | Der Kurzname des Standorts, der in den URLs der Konsole steht. `default` ist der erste Standort jeder Konsole |
| `username`, `password` | erforderlich | Das lokale Konto. Das Passwort ist über die API nur schreibbar und in der Datenbank verschlüsselt |
| `certFingerprint` | keiner | Der SHA-256 des öffentlichen Schlüssels im Zertifikat der Konsole, als Hex. Doppelpunkte, Leerzeichen und Großbuchstaben sind in Ordnung |
| `caFile` | keine | Vertraut einer CA statt einem Pin, für Konsolen mit echten Zertifikaten |
| `insecureSkipVerify` | `false` | Vertraut jedem Zertifikat. Für einen Prüfstand, nie für ein Werk |
| `clientTimeoutSec` | `90` | Wie lange nach der letzten Sichtung durch die Konsole ein Client noch als im Netzwerk gilt. Untergrenze 30. Siehe [Clients](#clients-ot-netzwerke-und-wo-eine-sps-eingesteckt-ist) |

### Warum das Zertifikat angeheftet wird

Konsolen werden mit selbstsignierten Zertifikaten ausgeliefert, und die bequeme Antwort lautet, die Prüfung zu überspringen. Das geht bei einem Zählerwert, aber nicht bei einer Anmeldung, die das ganze Anlagennetz sieht. Ab den Schreib-PRs kann sie auch Ports aus- und wieder einschalten. Eine angeheftete Konsole, die ein anderes Zertifikat vorzeigt, wird schon im TLS-Handshake abgewiesen. Das geschieht **bevor Benutzername oder Passwort gesendet werden**. Der Fehler nennt beide Fingerabdrücke. Der Pin sitzt auf dem öffentlichen Schlüssel, daher funktioniert eine Konsole weiter, die ihr Zertifikat mit demselben Schlüssel neu ausstellt.

Ein stilles "Trust on first use" gibt es nicht. Ein Zertifikat zu vertrauen hat nur dann Bedeutung, wenn ein Mensch es vor sich hat, und genau dann geschieht es.

## Anmeldungen: einmal, und nicht wieder, außer es ist nötig

Bei jeder Prüfung neu anzumelden brachte unser eigenes Cloud Gateway dazu, mit 429 zu antworten und das Konto zu sperren. Zweimal. Deshalb:

- **Eine Sitzung pro Konsole und Prozess.** Jede Abfrage und jeder Standort der Konsole läuft über dieselbe Anmeldung. Zwei Geräte für zwei Standorte auf einer Konsole mit demselben Konto sind eine Sitzung.
- **Es meldet sich nur neu an, wenn die Konsole sagt, dass die Sitzung weg ist** (401). Ein Aufrufer macht das zur Zeit, und **nie öfter als einmal pro Minute**. Stirbt eine Sitzung zweimal innerhalb einer Minute, liest das Gerät schlecht, bis die Minute um ist. Diesen Kompromiss wollen wir.
- **Eine abgelehnte Anmeldung wird nicht wiederholt.** Ein falsches Passwort, ein Cloud-Konto oder eine 429-Sperre wartet mindestens fünf Minuten. Länger, wenn das `Retry-After` der Konsole es verlangt. Der Fehler des Geräts sagt, welcher Fall es war. Das Gerät aus- und wieder einzuschalten bringt keinen weiteren Versuch: Der Prozess merkt es sich.
- Es meldet sich ab, wenn das letzte Gerät einer Konsole stoppt, damit Neustarts keine Sitzungen anhäufen.
- **Ein `--mcp-stdio`-Helfer meldet sich nie an.** Er läuft neben dem Gateway, das die Sitzung schon hält. Eine zweite Anmeldung von derselben Box ist genau das, was die 429 auslöst. Seine UniFi-Geräte bleiben dort unten, während sie im Gateway laufen.

## Jeder Switch, Port und jede WAN-Verbindung kommt als Tag an

Der Treiber legt jedes Tag an, und es ist schreibgeschützt, bis ein Mensch es scharfschaltet. Die Namen stammen aus MAC-Adressen und Portnummern, nie aus Anzeigenamen, daher bricht eine Umbenennung in der UniFi-App nichts. Hier ist `<mac>` die MAC des Geräts in Kleinbuchstaben ohne Trennzeichen und `<nn>` die zweistellige Portnummer.

| Tag | Typ | Was es ist |
|---|---|---|
| `d.<mac>.state` | Text | `connected`, `disconnected`, `pending`, `upgrading`, `provisioning`, `heartbeat_missed`, `adopting`, ... |
| `d.<mac>.online` | bool, connectivity | Mit der Konsole verbunden |
| `d.<mac>.uptime_s` | int, s | Betriebszeit |
| `d.<mac>.cpu_pct`, `.mem_pct` | float, % | CPU und Speicher |
| `d.<mac>.temp_c` | float, °C | Temperatur, bei Geräten mit Sensor |
| `d.<mac>.clients` | int | Über das Gerät verbundene Clients |
| `d.<mac>.fw` | Text | Firmware-Version |
| `d.<mac>.wan<N>.up` | bool, connectivity | WAN N ist nach den eigenen Zustandsprüfungen des Gateways **am Leben** (`last_wan_interfaces`, dann `last_wan_status`). Nicht das `up` des WAN-Blocks, das »konfiguriert« bedeutet. Eine Konsole, die keines von beiden liefert, liest schlecht, nie up |
| `d.<mac>.wan<N>.latency_ms` | float, ms | Die Latenz, gut nur, solange das WAN am Leben ist |
| `d.<mac>.wan<N>.rx_bps`, `.tx_bps` | float, bit/s | Was das WAN gerade trägt, Download und Upload, aus `rx_bytes-r` und `tx_bytes-r` des Gateways selbst im WAN-Block. Nur gültig, solange das WAN lebt. Die Übersicht zeichnet für jedes eine Kurve |
| `d.<mac>.wan<N>.availability_pct` | float, % | Verfügbarkeit nach den eigenen Monitoren des Gateways über sein Fenster (einen Tag), wenn es eine meldet |
| `d.<mac>.wan.active` | Text | Welches WAN den Verkehr trägt: das WAN des Uplinks, wenn es lebt, sonst das erste lebende, `none`, wenn keines lebt |
| `d.<mac>.wan.failover` | bool, problem | Der Verkehr läuft über etwas anderes als das erste WAN: Das Werk hängt am Backup |
| `p.<mac>.<nn>.up` | bool, connectivity | Link des Ports |
| `p.<mac>.<nn>.enabled` | bool | Der Port ist eingeschaltet. Beschreibbar: `false` schaltet den Port aus (siehe Befehle) |
| `p.<mac>.<nn>.speed_mbps` | int, Mbit/s | Link-Geschwindigkeit; 0, gut, bei einem Port ohne Link |
| `p.<mac>.<nn>.rx_bps`, `.tx_bps` | float, bit/s | Datenverkehr |
| `p.<mac>.<nn>.errors` | int | Empfangs- plus Sendefehler |
| `p.<mac>.<nn>.poe_w` | float, W, power | PoE-Leistung, bei Ports, die PoE liefern können |
| `p.<mac>.<nn>.poe_mode` | Text | `auto`, `off`, `pasv24`, `passthrough` |
| `site.<subsystem>.status` | Text | Der Zustand des Standorts: `wan`, `www`, `lan`, `wlan`, `vpn` |
| `site.www.latency_ms` | float, ms | Internet-Latenz, wenn gemeldet |
| `site.network_version` | Text | Die Network-Version, die die Konsole ausführt |
| `site.events_live` | bool, connectivity | Der Ereignis-Websocket der Konsole ist verbunden. 0 heißt, HotLoop fragt nur ab, was Geschwindigkeit kostet und sonst nichts |
| `site.last_event` | Text | Das neueste Ereignis, das die Konsole für den Standort gemeldet hat, in ihren eigenen Worten |
| `d.<mac>.last_event` | Text | Das neueste Ereignis zu diesem Gerät. Leer, bis es eines hatte |

Die Geräteklassen gehen in die Entitäten über, sodass Links zu Konnektivitätssensoren und die PoE-Leistung zu Leistungssensoren werden. Niemand muss das einstellen.

**Tags legen sich selbst an und verschwinden nie von allein.** Ein Switch, der nächste Woche adoptiert wird, erscheint bei der nächsten Abfrage als Tags, in derselben Sitzung und ohne Neustart. Ein ausgesteckter Switch liest `online` 0, und seine Ports gehen auf schlechte Qualität. Ein Alarm darauf meldet das, statt mit ihm zu verschwinden. Seine Tags zu löschen ist die Entscheidung eines Menschen. Ein Tag, das jemand abgeschaltet hat, bleibt aus: Der Treiber hat dabei keine Stimme.

Nur adoptierte Geräte bekommen Tags. Ein Switch, den jemand eingesteckt und niemand adoptiert hat, gehört noch nicht zum Netz der Anlage. Ein Punkt, den die Konsole nicht meldet, liest schlecht und nie als erfundene Null. Meldet ein Switch keine PoE-Leistung, lesen seine `poe_w`-Tags schlecht.

Auch das Relay kann eine Konsole abfragen. Es liest die Tags, die seine Gerätedatei deklariert, und legt keine an, weil es keinen Ort hat, sie aufzubewahren.

## Scharfschalten, bevor HotLoop einen Befehl sendet

Acht Arten von Punkten sind Befehle. Jeder wird wie jedes andere Tag schreibgeschützt angelegt und tut nichts, bis jemand ihn als beschreibbar markiert. Das Konto, mit dem sich HotLoop anmeldet, muss dafür ein lokaler Administrator sein. Als View Only antwortet die Konsole mit HTTP 403, und HotLoop sagt das. Es ändert sich nichts.

| Tag | Schreiben | Was die Konsole tut |
|---|---|---|
| `d.<mac>.locate` | `true` oder `false` | Lässt die LED des Geräts blinken, bis sie ausgeschaltet wird. Liest zurück, was die Konsole sagt. |
| `d.<mac>.restart` | `true` | Startet das Gerät neu, wenn es sich das nächste Mal meldet. `false` tut nichts. Liest 0. |
| `p.<mac>.<nn>.power_cycle` | `true` | Schaltet das PoE des Ports aus und wieder ein. `false` tut nichts. Liest 0. |
| `p.<mac>.<nn>.poe_mode` | `auto`, `off`, `pasv24` oder `passthrough` | Setzt den PoE-Modus des Ports. Die übrigen Porteinstellungen des Switches werden zuerst gelesen und mit der Änderung zurückgeschickt, sodass keine verloren geht. `off` wird an einem Port abgelehnt, der das Netzwerk trägt, so wie ein Power-Cycle. |
| `p.<mac>.<nn>.enabled` | `false` oder `true` | Schaltet den Port aus oder wieder ein. Ein Port, der das Netz trägt (ein Uplink oder einer, an dem ein anderes Gerät hängt), wird nie ausgeschaltet, wie bei einem Spannungszyklus. Das Wiedereinschalten entfernt, was die Konsole hinzugefügt hat, sodass ein Port ohne Einstellungen wieder keine hat, und ein Name oder eine andere Einstellung, die jemand dem Port gegeben hat, bleibt. |
| `n.<network>.unknown_port_enabled` | `false` oder `true` | `false` schaltet den Switch-Port des neuesten unbekannten kabelgebundenen Geräts in einem OT-Netz aus, sodass ein Fremder am SCADA-Switch nicht nur benannt, sondern abgeschaltet ist. Abgelehnt, wenn der Fremde nicht allein am Port ist, wenn er an einem Port hängt, der das Netz trägt, und wenn das Gerät nicht kabelgebunden ist. `true` schaltet jeden so ausgeschalteten Port wieder ein. Liest 1, solange keiner aus ist. |
| `w.<id>.enabled` | `true` oder `false` | Schaltet ein WLAN ein oder aus. Es wird nur dieses eine Feld gesendet, sodass die Passphrase und alle anderen Einstellungen bleiben. `<id>` ist die Kennung des Netzwerks auf der Konsole, die eine Umbenennung nicht ändert. |
| `c.<mac>.blocked` | `true` oder `false` | Sperrt einen beobachteten Client im Netzwerk oder lässt ihn wieder hinein. Der Punkt existiert für einen Client, den die Konsole gesehen hat. |

Es hat weder Locate noch PoE-Modus noch Port-Deaktivierung, und seine Client-Aktionen decken nur die Gastfreigabe ab. Ein Update des Wifi Broadcast ersetzt das ganze Netz, und die API verlangt einen Schlüssel, also ein zweites Credential. Deshalb sendet HotLoop all das über die eigenen Befehle der Konsole. Es nutzt eine Sitzung und eine Anmeldung für alles, so wie es die Weboberfläche tut.

**So wird ein Port abgeschaltet.** Der "Disabled"-Portzustand der Konsole ist ein Port-Override mit eingeschaltetem `port_security_enabled`. Die Liste der erlaubten MAC-Adressen ist leer (`port_security_mac_address`). Kein Gerät kommt durch. Die Konsole schreibt dann selbst `forward: "disabled"` und `tagged_vlan_mgmt: "block_all"`, und die Porttabelle zeigt `enabled` false. Ein Port-Override allein mit `forward: "disabled"` wird als `all` zurückgespeichert. Die Konsole hat kein eingebautes Disabled-Portprofil, auf das man einen Port zeigen könnte, denn `rest/portconf` ist leer. Deshalb schien 10.6 es nicht zu können. Es ist dieselbe Form, auf die sich der gepflegte Terraform-Provider für UniFi geeinigt hat (<https://github.com/ubiquiti-community/terraform-provider-unifi/pull/470>). Nimmt man den Override wieder weg, geht der Port an.

Ein Power-Cycle kann einer Anlage schaden, denn eine Automation, die eine SPS alle zwei Minuten zyklisch ausschaltet, brät deren Netzteil. Deshalb gelten zwei Regeln, egal wer fragt. Ein Port wird höchstens einmal in 15 Minuten gezykelt. Der Zeitpunkt des letzten Zyklus steht in der Datenbank, ein Neustart vergisst ihn also nicht. HotLoop lehnt einen Zyklus ab, dessen Zeit es nicht prüfen kann. Ein Port, der das Netzwerk trägt, wird nie gezykelt. Das ist ein Uplink und jeder Port, an dem laut Topologie der Konsole ein anderes Gerät hängt. Der Port, der ein 5G-Backup speist, gehört dazu. Eine Ablehnung nennt die Regel. Ein Befehl, den die Konsole selbst ablehnt, verbraucht die Sperrzeit nicht.

## Clients, OT-Netzwerke und wo eine SPS eingesteckt ist

Zwei Aufgaben, beide schreibgeschützt.

**Wo ist es eingesteckt?** Eine SPS verstummt, und die erste Frage lautet: SPS oder Switch-Port? Verknüpfen Sie das HotLoop-Gerät einmal mit seinem Client im Netzwerk. In seiner Schublade steht dann "on USW Lite 8 PoE port 5, link down", noch bevor jemand die UniFi-App öffnet. Die Verknüpfung gibt dem Client außerdem Tags am Gerät der Konsole. So wird der Zustand des Ports als Trend erfasst und alarmiert neben den Modbus-Werten, die ausgefallen sind.

**Was hängt im SCADA-Netz?** Markieren Sie ein Netzwerk als OT und akzeptieren Sie, was dazugehört. Alles andere, das dort auftaucht, löst einen Alarm mit seinem Namen aus. Jemand steckt um 2 Uhr nachts einen Laptop in den SCADA-Switch, und Sie wissen es um 2 Uhr nachts.

### Nichts wird über die IP geführt

Es gilt also:

- **Ein Client ist seine MAC.** Beim Verknüpfen wird ein Client über die IP vorgeschlagen, weil Sie die von Ihrer SPS kennen. Ein Mensch bestätigt das einmal, und ab dann ist die MAC der Schlüssel. Das IP-Tag zeigt, dass es die Meinung der Konsole ist.
- **Online heißt nicht "steht in der Liste".** Ein Client ist online, wenn die Konsole ihn innerhalb von `clientTimeoutSec` (90 s) gesehen hat. Ein Client am Kabel braucht **zusätzlich** einen Link an seinem Switch-Port. Der Port ist die schnelle Hälfte davon. Ziehen Sie das Kabel, liest der Port bei der nächsten Abfrage down, während die Liste noch nachzieht.

### Ein Gerät verknüpfen

Öffnen Sie die Schublade eines Geräts. Listet eine UniFi-Konsole, die HotLoop liest, einen Client mit der IP des Geräts, schlägt ihn der Abschnitt Network vor. Ein Admin klickt auf **Link**. Ein Gerät, das per Name adressiert ist, hat keine IP als Anhaltspunkt, verknüpfen Sie es dann per MAC. Über die API geht es auch, `PUT /api/devices/{id}/network`, siehe [die HTTP-API](/de/iot/api/#put-apidevicesidnetwork).

Der Client eines verknüpften Geräts bekommt Tags und einen Alarm, **"PLC-07 off the network"**, mit Priorität 1. Der Alarm hat 120 s Einschaltverzögerung, damit eine SPS beim Neustart niemanden anpiept.

### OT-Netzwerke und die Liste der Bekannten

Markieren Sie ein Netzwerk als OT (`PUT /api/unifi/{id}/networks/{network}` mit `{"ot": true}`). Akzeptieren Sie dann, was darin ist, entweder alles auf einmal (`POST .../accept-all`) oder Gerät für Gerät. Die Markierung erzeugt den Alarm **"Unknown device on SCADA"**, Priorität 1, auf `n.<network>.unknown`. `n.<network>.unknown_last` nennt den neuesten Fremden. Es gibt die MAC, seinen eigenen Namen, seine IP und den Switch-Port oder die SSID an, über die er hereingekommen ist.

Ein bekanntes Gerät können Sie **beobachten** (`"watch": true`). Es bekommt dieselben Tags und denselben Alarm "off the network" wie ein verknüpftes. Ein beobachtetes Gerät am Kabel gehört an den Switch-Port, an dem es beim Akzeptieren steckte. Ein zweiter Alarm, **"PLC-07 on a different port"**, löst aus, sobald es woanders auftaucht. Das kann ein anderer Port sein, ein anderer Switch oder die Luft. Jemand hat das Kabel umgesteckt, oder jemand steht am Schrank. Mit Absicht umgezogen? Akzeptieren Sie es erneut wie es ist, mit `{"watch": true, "rehome": true}`, und dieser Port ist sein Zuhause. Ein Gerät, das in den ersten Sekunden im Netz akzeptiert wurde, hat die Konsole noch nicht zugeordnet. Sein Zuhause ist der erste Port, auf den die Konsole es setzt. Eine SPS wird beobachtet. Einen Wartungslaptop, der ins Netz darf, aber kommt und geht, halten Sie bekannt und nicht beobachtet. Sonst piept er jedes Mal jemanden an, wenn er geht.

Die Alarme sind gewöhnliche Alarmdefinitionen. Sie können sie zurückstellen, quittieren, an Discord senden und ihre Verzögerung ändern. Nehmen Sie die Beobachtung, die Verknüpfung oder die OT-Markierung weg, entfernt HotLoop den Alarm, den es dafür erzeugt hat. Ein Tag, das niemand mehr liest, hält nie einen Alarm offen. Einen, den ein Admin von Hand geschrieben hat, fasst es nie an.

Der Datensatz gehört HotLoop, in dessen eigener Datenbank (`unifi_networks`, `unifi_known`, `unifi_links`, alle in den Backups), nie der Konsole. Eine Änderung erreicht den laufenden Treiber bei seiner nächsten Abfrage, in der Sitzung, die er schon hat. Das Gerät wird nicht neu gestartet. Ein Neustart meldet ab, und das Anmeldebudget von einmal pro Minute würde es eine Minute lang draußen halten.

### Die Tags

| Tag | Typ | Was es ist |
|---|---|---|
| `n.<network>.clients` | int | Clients jetzt im Netzwerk, online nach dem Test oben. Jedes LAN-Netzwerk bekommt einen |
| `n.<network>.unknown` | int | In einem OT-Netzwerk: Online-Clients, die nicht auf seiner Liste der Bekannten stehen |
| `n.<network>.unknown_last` | Text | Der neueste davon, in Worten. Leer, wenn es keinen gibt |
| `n.<network>.unknown_port_enabled` | bool | In einem OT-Netz: 1, solange über es kein Port für ein unbekanntes Gerät ausgeschaltet wurde. Beschreibbar (siehe Befehle) |
| `c.<mac>.online` | bool, connectivity | Beobachteter oder verknüpfter Client im Netzwerk |
| `c.<mac>.ip` | Text | Seine IP, wie die Konsole sie zuletzt sah |
| `c.<mac>.sw_mac`, `.sw_port` | Text, int | Der Switch und Port, an dem ein kabelgebundener Client hängt. Bleibt nach dem Abziehen erhalten: wo er *war*, ist der Punkt |
| `c.<mac>.port_up` | bool, connectivity | Der Link dieses Ports. Schlecht, wenn der Switch selbst von der Konsole abgefallen ist, denn dann weiß es niemand |
| `c.<mac>.last_seen_s` | int, s | Sekunden seit der letzten Sichtung durch die Konsole |
| `c.<mac>.home` | text | Der Switch und Port, zu dem es gehört: wo es war, als es als überwacht akzeptiert wurde (oder erneut mit `"rehome": true` akzeptiert) |
| `c.<mac>.moved` | bool, problem | Es ist von einem anderen Port als seinem Zuhause im Netz, oder über Funk, obwohl es an ein Kabel gehört. Nicht im Netz ist nicht umgezogen: Das ist Sache des Offline-Alarms |

`<network>` ist die ID des Netzwerks auf der Konsole, sodass das Umbenennen von SCADA in der App nichts kaputt macht. Ein als OT markiertes Netzwerk, das die Konsole inzwischen gelöscht hat, liest schlecht mit diesem Grund, nie eine stille Null. Ein Client, den die Konsole nie gesehen hat, liest `online` 0 und den Rest schlecht, und sagt das.

Nur beobachtete und verknüpfte Clients bekommen `c.*`-Tags, damit ein Gast-WLAN mit 300 wechselnden Handys nicht 300 Tag-Sätze erzeugt.

### Lesen, ohne die Konsole zu fragen

`GET /api/unifi/{id}/networks`, `/clients` und `/known`, die Schublade und das MCP-Tool `find_network_client` lesen alle die letzte Abfrage des Treibers. Keines davon stellt eine eigene Anfrage, sie berühren die Konsole also nie. Ein offen gelassener Bildschirm oder ein Agent, der in einer Schleife fragt, kostet die Konsole nichts und löst keine 429 aus. Die Kehrseite: Ein `--mcp-stdio`-Helfer, der sich nie anmeldet, meldet, dass es in seinem Prozess keine Konsolenabfrage gibt.

## Bildschirme für das Netzwerk

Der UniFi-Reiter hat sechs Ansichten und eine Konsolenauswahl. Alles darauf ist die letzte Abfrage des Treibers an die Konsole. Ihn offen zu lassen kostet die Konsole nichts und löst keine 429 aus. Er fragt HotLoop alle paar Sekunden neu und zeichnet nur neu, wenn sich etwas geändert hat. Eine Karte, die jemand in die Ecke geschoben hat, bleibt dort, wo sie hingehört.

- **Overview.** Es gibt eine Karte pro Konsole, und die Karte eines Gateways beginnt mit dem WAN-Streifen, ein Segment pro WAN. Ein Segment ist grün, wenn der eigene Gesundheitscheck des Gateways das WAN für lebendig hält, und rot, wenn nicht. Das Segment, das den Verkehr trägt, ist umrandet. Läuft der Standort auf einem Backup, wird der ganze Streifen gelb und nennt, welches und seit wann. Dieses "seit" ist der Zeitpunkt, an dem HotLoop es zum ersten Mal so gelesen hat, nicht der Moment, in dem das Gateway umgeschaltet hat. Ein HotLoop, das startete, als der Standort schon auf dem 5G lief, sagt das ab seinem eigenen Start. Eine Zeit, die wir nicht haben, drucken wir nicht. Darunter sehen Sie die Geräte online, die Clients kabelgebunden und drahtlos und die Clients pro Netzwerk. Außerdem sehen Sie die Geräte, die die Konsole verloren hat, und die letzten Ereignisse. Ein WAN, zu dem die Konsole nichts sagt, ist grau und meldet "no liveness reported", nie grün. Jedes WAN, das eine Latenz meldet, hat neben der Zahl eine Kurve. Es ist dieselbe Linie, die die Entitätskacheln zeichnen, aus dem eigenen Puffer von HotLoop für dieses Tag. Jedes aktive WAN hat außerdem Download und Upload, jeweils mit eigener Kurve. Sie stammen aus den eigenen Zählern des Gateways, in Mbit/s oder Gbit/s. Ein Admin bekommt unten auf der Karte **Create the usual alarms**, siehe [die Starter-Alarme](#die-start-alarme).
- **Map.** Sie läuft von links nach rechts ab dem Gateway und wird jedes Mal gleich angeordnet. Es ist ein aufgeräumter Baum ohne Physik, sodass eine Abfrage ein Bild zeichnet und eine Wandtafel ruhig bleibt. Die Kabel sind die `downlink_table` der Konsole: Ein Switch hängt nur deshalb an einem anderen, weil die Konsole es sagt. Ein Gerät, das nirgends als eingesteckt gelistet ist, steht für sich und meldet "no uplink listed". HotLoop hängt es nicht auf Verdacht ans Gateway. Eine Vermutung läge falsch, wohin das Netz der SPS führt. Clients am Kabel sitzen auf dem Switch und Port, auf dem die Konsole sie gelernt hat. Drahtlose sitzen an ihrem AP und ihrer SSID, gezählt in einem Chip auf der Karte. Klicken Sie ein Gerät an, und alles, was nicht unterhalb davon liegt, wird abgedunkelt. Das Seitenfeld listet, was unterhalb liegt, seine Clients und die Zeilen des Plant-Baums, die es speist. Das sind die HotLoop-Geräte, die mit einem Client darunter verknüpft sind, jeweils mit dem Anlagenpfad, an dem sie sitzen. Die Karte lässt sich zoomen und verschieben. Spreizen Sie zwei Finger, ziehen Sie mit einem oder scrollen Sie mit Strg. Das Spreizen auf dem Trackpad zoomt um den Zeiger, und die Tasten Plus, Minus und Fit funktionieren ebenfalls. Es reicht von der ganzen Karte bis zum Achtfachen. Es ist reines SVG und bleibt bei jedem Maßstab scharf. Wo Sie die Karte hingelegt haben, bleibt sie beim Aktualisieren. Ein Ziehen, das auf einem Gerät endet, wählt es nicht aus. **Plant overlay** legt die HotLoop-Geräte, die mit einem Client verknüpft sind, in einen gestrichelten Kasten pro Zeile des Plant-Baums. Der Kasten sitzt rechts vom Netzwerk und trägt den Pfad der Zeile. Jedes Gerät hat ein Kabel zum Switch-Port, an dem es steckt. Es zeigt auch, was das Netzwerk über es sagt (up, down oder nicht gesehen) und was HotLoop über es sagt. Ein verknüpftes Gerät ohne Zeile steht in einem Kasten namens "Not on the Plant tree". Es bleibt eingeschaltet, sobald Sie es angeschaltet haben. Zwei Konsolen sind ein Bild. Eine Box einer anderen Konsole, die HotLoop liest, wird hier mit ihrem eigenen Teilbaum gezeichnet, gestrichelt und als "separate console" markiert. Diese Konsole listet sie als Client am Kabel. Die Karte lässt sich als SVG für den Anlagenordner exportieren.
- **Devices.** Es ist eine Tabelle, und ein Klick auf ein Gerät öffnet seine Frontplatte. Die Frontplatte zeichnet die Ports wie das Frontpanel. Ein kleiner Switch bekommt eine Reihe, 24 und 48 Ports bekommen zwei, die ungeraden über den geraden. Grün bedeutet Link, grau keinen. Rot bedeutet einen Port, der oben war und ausgefallen ist, wobei HotLoop sich merkt, dass er oben war, seit es zuschaut. Gestrichelt bedeutet einen deaktivierten Port. Ein PoE-Blitz markiert PoE, mit den Watt im Tooltip und in den Details des Ports, und ein Pfeil markiert den Uplink. Klicken Sie einen Port an, sehen Sie, wer daran hängt und was eingesteckt ist. Sie sehen auch PoE-Modus, Watt und Verkehr, mit einer Kurve dessen, was er empfangen und gesendet hat. Ein Gerät, das die Konsole verloren hat, zeigt keine Zahlen und keine Port-Links, weil das, was es zuletzt gesagt hat, nicht mehr aktuell ist.
- **Clients.** Suchen Sie nach Name, MAC oder IP, und jeder Client zeigt, wo er ist und wann die Konsole ihn zuletzt gesehen hat. In einem OT-Netzwerk zeigt er bekannt oder unbekannt und das mit ihm verknüpfte HotLoop-Gerät. Admins akzeptieren einen unbekannten direkt in der Zeile.
- **Networks.** Hier gibt es den OT-Schalter pro Netzwerk und "accept all as they are", die beide den Datensatz von HotLoop ändern, nicht die Konsole.
- **WiFi.** Die SSIDs, ob jede sendet, in welchem Netzwerk sie liegt und wie viele Clients daran hängen. Zeigt die Konsole dem Konto ihre WLANs nicht, sagt der Bildschirm das, statt zu behaupten, es gebe keine.

Die Routen dahinter sind `GET /api/unifi/consoles`, `.../overview`, `.../topology`, `.../devices`, `.../wifi` und `.../events`, dokumentiert in [Die HTTP-API](/de/iot/api/).

### Die Start-Alarme

Das sind die Alarme, die eine Anlage auf ihrem Netzwerk haben will, bevor jemand darüber nachdenken musste. HotLoop erzeugt sie aus dem, was die Konsole gerade hat. **Create the usual alarms** in der Overview (oder `POST /api/unifi/{id}/starter-alarms`, siehe [die HTTP-API](/de/iot/api/)) erzeugt:

| Alarm | Auf | Priorität | Einschaltverzögerung |
|---|---|---|---|
| ein Gerät offline | `d.<mac>.online`, für jeden adoptierten Switch, AP und jedes Gateway | 2 | 60 s, damit ein Firmware-Neustart niemanden anpiept |
| ein Uplink down | `p.<mac>.<nn>.up` an dem Port, über den jedes Gerät mit seinem Upstream verbunden ist | 1 | 10 s |
| ein Gateway auf einem Backup-WAN | `d.<mac>.wan.failover`, für ein Gateway mit zwei oder mehr WANs | 2 | 30 s |
| ein PoE-Port über einem Limit | `p.<mac>.<nn>.poe_w`, nur wenn Sie ein Limit in Watt angeben | 3 | 30 s |

Es sind gewöhnliche Alarmdefinitionen, Sie können sie also zurückstellen, quittieren, bearbeiten oder löschen und an Discord senden. Drücken Sie den Knopf nach dem Adoptieren weiterer Geräte erneut, kommen nur die neuen Geräte dazu. Ein Tag, das schon einen Alarm hat, von Hand oder durch einen früheren Druck, bleibt unberührt. Der PoE-Alarm nimmt ein Limit, das Sie angeben, keines, das HotLoop wählt. Keine Konsole, die wir lesen, nennt das Budget eines Ports. Eine geratene Zahl wäre eine Zahl, auf die sich jemand verlässt. Der Knopf erzeugt nicht "Unknown device on an OT network" und nicht "a watched client off the network". Diese Tags legt HotLoop an, sobald ein Netzwerk OT ist oder ein Gerät beobachtet oder verknüpft wird.

## Ereignisse

Der Events-Websocket der Konsole teilt sich die Sitzung mit allen anderen Aufrufen. Sein Pfad ist `/proxy/network/wss/s/<site>/events` auf UniFi OS und `/wss/s/<site>/events` auf der selbst betriebenen Anwendung. Er meldet sich nie von selbst an. Ein abgelehnter Handshake mit 401 läuft durch dasselbe Anmeldebudget wie eine Abfrage. HotLoop wartet eine abgelehnte Anmeldung ab, statt es erneut zu versuchen.

**Die Abfrage bleibt die Wahrheit.** Ein Ereignis schreibt nie ein Tag, es tut Folgendes:

1. Es landet im **Logbuch**, sobald es eintrifft, mit dem eigenen Satz des Controllers ("Switch[...] was disconnected") und seinem Schlüssel. Ein ausfallender Switch erscheint auf der Zeitleiste, wenn es passiert, nicht erst, wenn die nächste Abfrage es bemerkt. Es wird unter dem Switch, Access Point oder Gateway abgelegt, um das es geht, nicht unter dem eigenen Gerät der Konsole. Die Konsole ist die Box, auf der der Controller läuft, nicht das, was ausgefallen ist. Ein Ereignis, das nur einen Client nennt, wird unter dem Switch oder AP abgelegt, auf den die letzte Abfrage ihn gesetzt hat. Die Konsole sagt, wer beigetreten ist, nicht wo. Ist der Client neu, wartet es bis zu dreißig Sekunden auf die Abfrage, die das Ereignis gerade angefordert hat. Hat auch diese den Client nicht, landet das Ereignis unter der Konsole. Der Where-Filter des Logbuchs findet ein Ereignis aus der Anlage. Gehen Sie von einem HotLoop-Gerät aus, das mit seinem Client verknüpft ist, oder von dem Switch, auf den die Konsole den Client setzt. Sie können auch von jedem Switch zwischen dort und dem Gateway laut der Downlink-Tabelle der Konsole ausgehen. Ein ausgefallener Switch steht auf der Zeitleiste jeder Zeile, die er speist, und auf keiner, die er nicht speist. Die Konsole selbst abzufragen funktioniert wie immer. Das Systemprotokoll mit `subject` gleich der ID der Konsole liefert alle Ereignisse dieser Konsole, auch die der einzelnen Switches. Das Logbuch mit der Konsole unter den Geräten im Umfang tut es auch.
2. Es kommt in das Protokoll, das die Overview zeigt, und in `site.last_event` und `d.<mac>.last_event`. Eine Automation kann auf beide triggern.
3. Es fordert die nächste Abfrage sofort an. Das Mindestintervall beträgt zehn Sekunden, und ein Ereignis verkürzt es auf fünf. So holen Tags und Entitäten bei der nächsten Abfrage auf und nicht erst bis zu zehn Sekunden später. Ein ausgelastetes WLAN schickt für jedes vorbeilaufende Handy ein Ereignis. Die Konsole wird nicht für jedes einzelne gelesen.

Der Controller markiert die Ereignisse, die bedeuten, dass etwas schiefgegangen ist (`is_negative`), und die sind im Logbuch Warnungen. Ein Switch, der den Kontakt verliert, ist eines, ein Client, der sich abmeldet, nicht. Alles andere ist Information, auch Schlüssel, die HotLoop noch nie gesehen hat.

**Ein toter Websocket kostet Tempo, nie Korrektheit.** Er verbindet sich mit einem Backoff von zwei Sekunden bis zu einer Minute neu und sendet Pings. Ein Stream, der 90 Sekunden lang nichts beantwortet, ist tot, was das Netzwerk auch sagt, daher schließt HotLoop ihn und öffnet ihn neu. Solange er down ist, liest `site.events_live` 0, und die Overview zeigt "polling only" mit dem Grund. Die Abfrage läuft unverändert weiter.
## SmartPower-PDU-Steckdosen

Ein SmartPower PDU wird wie jedes Gerät in die Network Application adoptiert. Seine `outlet_table` erzeugt die Tags seiner Steckdosen, im selben Gerät. Eine Steckdose heißt `o.<mac>.<nn>.…`:

| Tag | Schreiben | Was es ist |
|---|---|---|
| `o.<mac>.<nn>.on` | `true` oder `false` | Das Relais der Steckdose. Es zu schreiben schaltet die Steckdose um: Das gesamte Array `outlet_overrides` der PDU wird zuerst gelesen und mit der einen Änderung zurückgeschickt (das PUT der Konsole ersetzt das Array, sodass sonst der Name einer Steckdose verloren ginge). |
| `o.<mac>.<nn>.cycle` | `true` | Schaltet die Steckdose aus, wartet fünf Sekunden und schaltet sie wieder ein. Die Steckdose wird immer wieder eingeschaltet, auch wenn die Anfrage mittendrin abgebrochen wird. Höchstens einmal in 15 Minuten, dieselbe Abkühlzeit wie beim Power-Cycle eines Ports, auf dieselbe Weise geführt. Liest 0. |
| `o.<mac>.<nn>.power_w`, `.current_a`, `.voltage_v`, `.pf` | | Was die Steckdose misst. |
| `d.<mac>.pdu_power_w` | | Die Gesamtaufnahme der PDU, die in die Energiearbeit einfließt. |

An einer Steckdose kann eine Maschine hängen. Deshalb schaltet hier nichts eine, es sei denn, ein Mensch hat dieses Tag scharfgeschaltet, und jeder Schreibzugriff läuft durch das Gate. Der eigene Zyklus der Steckdose (die Auto-Recovery des PDU, `cycle_enabled`) bleibt unberührt. Die PDU-Tests laufen gegen eine Konsole, die den Zustand behält und den PUT annimmt. Eine Konsole lernt die Steckdosentabelle eines PDU nur aus dem eigenen Inform des Geräts, also liefern die Tests sie so.

## UniFi Protect

Ein eigenes Gerät mit dem Protokoll `unifi-protect`, denn Protect hat seine eigene API und seinen eigenen Schlüssel. Tags, Ereignisse und Schreibzugriffe stehen unter [Native drivers](/de/iot/protocols/#unifi-protect). Die Integration API ist die, die die Konsole dokumentiert (`/proxy/protect/integration/v1`, der Schlüssel im Header `X-API-KEY`). Den Schlüssel erzeugen Sie auf der Integrations-Seite der Konsole. Sie können ihn einzeln widerrufen, ohne die Anmeldung für Network zu berühren. Das Zertifikat wird wie beim Network-Gerät angeheftet. Kamerabewegung braucht den Events-Websocket: Solange er down ist, liest die Bewegung der Kamera schlecht und `site.events_live` 0. Der eigene Zustand der Sensoren steht im REST-Datensatz und bleibt gut.

## UniFi Access

Es ist ein eigenes Gerät mit dem Protokoll `unifi-access`, mit seinem API-Token und dem Port 12445 (siehe [Native drivers](/de/iot/protocols/#unifi-access)). Entriegeln ist ein Schreibzugriff wie jeder andere. Ein Mensch schaltet `door.<id>.unlock` scharf, und Safe writes und das Audit gelten, ob vom Bildschirm, aus einer Automation oder über MCP.

## Wogegen es gelaufen ist

Der UniFi-Treiber und die Bildschirme wurden gegen echte UniFi Network Applications und UniFi-OS-Konsolen betrieben, schreibgeschützt mit einem View-Only-Konto, und am 2026-11-17 auf echter Hardware: die Anmeldung und ihre eine Sitzung, die Tags für Gerät, Port, PoE, WAN und Client, der Live-Ereignisstrom und die darauf aufbauenden Bildschirme.
