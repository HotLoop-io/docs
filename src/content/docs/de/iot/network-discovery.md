---
title: "Netzwerk-Erkennung"
description: "HotLoop lauscht per mDNS, SSDP und DHCP und zeigt, was im Werksnetz ist, und sendet nichts, solange Sie kein Netzwerk zum Sondieren angeben."
---

Ein Gerät, das jemand angesteckt und vergessen hat, ist das, das Sie um drei Uhr nachts erwischt. HotLoop hört das Werksnetz ab und sagt Ihnen, was darin ist:

* Der ESPHome-Knoten im Hof.
* Der Shelly am Kompressor.
* Der OPC-UA-Server an Linie 3.
* Die UPnP-Box, an die sich keiner erinnert.
* Das Ding, das gerade um eine Adresse gebeten hat.

Jedes erscheint unter Geräte, Entdeckt, unter den Geräten, die sich selbst über MQTT angekündigt haben ([MQTT-Erkennung](/de/iot/mqtt-discovery/)). Es kommt mit dem, was es ist und wie HotLoop mit ihm spricht.

Dann entscheidet ein Mensch. Nichts, was im Netzwerk gehört wird, wird je von selbst hinzugefügt, und nichts wird je scharf geschaltet.

## Lauschen, nicht scannen: HotLoop sendet nichts, bis Sie ein Netzwerk eintragen

In einem OT-Netzwerk lesen Sie, Sie scannen nicht. Ein Portscan hat schon mehr als eine SPS umgeworfen, die ein Paket beantwortete, mit dem sie nie gerechnet hatte. „Es ist ja nur Erkennung“ ist um drei Uhr nachts kein Trost. Darum sendet HotLoop standardmäßig gar nichts:

* **mDNS** (an): Geräte kündigen ihre Dienste beim Start an. Jede Antwort auf die Frage von irgendwem geht per Multicast an das ganze Segment. Ein Telefon, das eine App öffnet, oder ein Laptop, der einen Drucker sucht, fragt, und HotLoop hört mit.
* **SSDP** (an): UPnP-Geräte senden per Multicast `NOTIFY ssdp:alive`, wenn sie beitreten, und danach alle paar Minuten. HotLoop hört auch diese mit.
* **DHCP** (aus, siehe unten): Ein Gerät, das dem Netzwerk beitritt, sendet per Broadcast eine Anfrage nach einer Adresse. Die Anfrage trägt seine MAC und meist seinen Namen.

Zu fragen heißt **Probing**. Die Bereitstellung schaltet es pro Netzwerk ein, und ein Knopf tut es nie:

| Variable | Standard | <span class="sr-only">Details</span> |
|---|---|---|
| `HOTLOOP_NETDISC_MDNS` | `true` | auf mDNS lauschen |
| `HOTLOOP_NETDISC_SSDP` | `true` | auf SSDP lauschen |
| `HOTLOOP_NETDISC_DHCP` | `false` | auf DHCP-Anfragen an UDP 67 lauschen |
| `HOTLOOP_NETDISC_PROBE_NETWORKS` | leer | die Netze, für die das Sondieren an ist, als CIDRs: `10.20.0.0/24,192.168.7.0/24` |
| `HOTLOOP_NETDISC_PROBE_INTERVAL` | `15m` | wie oft dort eine Sondierung läuft |

In einem eingetragenen Netzwerk tut ein Probe vier Dinge:

* Es sendet eine mDNS-Frage für jeden Diensttyp, einschließlich der Typen, für die HotLoop einen Namen hat.
* Es fragt erneut nach jedem Typ, der aufgetaucht ist.
* Es sendet ein einzelnes SSDP-`M-SEARCH`.
* Es liest die Beschreibung jedes UPnP-Geräts (Name, Hersteller und Modell) vom Gerät.

In jedem anderen Netzwerk sendet es nichts, und der Knopf Probe now wird abgelehnt, wo nichts eingetragen ist. Tragen Sie die Netzwerke ein, die Sie meinen. Ein /8 sind 16 Millionen Adressen, und HotLoop fragt darauf, wenn Sie es ihm sagen.

## Womit es sprechen kann

| Gehört | Es ist | Beim Akzeptieren |
|---|---|---|
| mDNS `_opcua-tcp._tcp` | ein OPC-UA-Server (OPC 10000-12 Anhang C: Der Endpoint ist Adresse und Port des SRV plus der `path` des TXT) | legt ein OPC-UA-Gerät an diesem Endpoint an, anfangs anonym und ungesichert, ohne Tags. Durchsuchen Sie es mit Discover tags und stellen Sie seine Sicherheit ein, bevor es etwas Wichtiges trägt |
| mDNS `_shelly._tcp`, oder `_http._tcp` mit `gen` | ein Shelly, Gen2 oder neuer (sein TXT `gen`, `app` und `ver`) | legt ein HTTP-Gerät an, das `http://<it>/rpc/Shelly.GetStatus` liest, Shellys eigenen Statusaufruf, schreibgeschützt, ohne Tags. Discover tags listet jeden Wert auf. Ein Shelly mit aktivierter Anmeldung will Digest-Authentifizierung, die der HTTP-Treiber nicht kann |
| mDNS `_esphomelib._tcp` | ein ESPHome-Knoten (sein TXT: `friendly_name`, `version`, `mac`, `platform`, `board`, `network`) | vermerkt ihn als bekannt und legt nichts an. HotLoop liest ESPHome über MQTT: Geben Sie dem Knoten einen `mqtt:`-Block, der auf den Broker von HotLoop zeigt, dann kündigt er sich an, und die Karte sagt es (über die MAC zugeordnet) |
| mDNS `_mqtt._tcp` | ein MQTT-Broker | vermerkt ihn. Fügen Sie ihn unter Settings, MQTT hinzu, um zu hören, was sich darauf ankündigt |
| mDNS `_http._tcp`, alles andere | eine Webseite oder ein Dienst, für den HotLoop kein Wort hat | vermerkt ihn |
| SSDP | ein UPnP-Gerät, nach seiner uuid: Gerätetypen, `SERVER` und, bei eingeschaltetem Sondieren, seine Beschreibung | vermerkt es |
| DHCP | ein Gerät, das eine Adresse anfragt: MAC, Hostname, Vendor Class | vermerkt es |
| eine UDP-Suche auf 48899 (Probing an) | ein serieller Server: ein USR IoT USR-W610 (Schlüsselwort `www.usr.cn`, antwortet mit IP, MAC, MID und Version, nach Search in LAN im Handbuch des USR-W610) oder ein Hi-Flying-Modul wie das Elfin EW11 (`HF-A11ASSISTHREAD`, antwortet `ip,mac,model`, so wie es die Erkennung anderer Projekte nutzt) | erfasst ihn und legt kein Gerät an: HotLoop kann nicht wissen, was an der seriellen Leitung des Adapters hängt. Die Karte sagt, wie Sie das Gerät hinzufügen (Protokoll `serialdef`, Adresse `tcp://` oder `rfc2217://` und die Definition der Ausrüstung, siehe [Serielle und Textprotokoll-Geräte](/de/iot/serial-protocols/)) |

„Es festhalten“ ist trotzdem einen Klick wert. In einem Werksnetz sollte jede Box eine sein, von der jemand weiß. Ein akzeptierter Fund ist eine Entscheidung mit Namen und Zeit. Das nächste unbekannte Ding fällt auf.

Eine Karte sagt, wenn zwei Funde dieselbe Box sind. Ein Beispiel ist die mDNS-MAC eines ESPHome-Knotens und seine MQTT-Ankündigung. Ein anderes ist eine DHCP-Anfrage und ein mDNS-Host an derselben Adresse.

Akzeptieren schaltet nichts scharf. Ein Gerät, das das Akzeptieren anlegt, hat keine Tags, bis jemand welche auswählt. Jeder Punkt darauf ist schreibgeschützt, bis jemand ihn im Tag-Editor scharf schaltet. Das Scharfschalten läuft über dieselben Safe writes wie alles andere. Die Adresse im Vorschlag stammt aus der eigenen Ankündigung des Geräts. Der Akzeptieren-Dialog zeigt sie, damit Sie prüfen können, dass es die Box ist, für die Sie sie halten.

**Ignore** blendet einen Fund aus und hält ihn ausgeblendet, wenn er wieder gehört wird. **Un-ignore** bringt ihn zurück.

## Jedes Paket ist nicht vertrauenswürdig, darum wird jede Zeichenkette bereinigt

Jeder, der ein Paket auf das Segment legen kann, kann behaupten, alles Mögliche zu sein. Darum behandelt HotLoop alles davon als nicht vertrauenswürdig:

* Jede Zeichenkette wird gekürzt und von Steuerzeichen befreit. Der Bildschirm setzt sie als Text auf die Seite, nie als HTML.
* Eine UPnP-Beschreibung wird nur von der Adresse gelesen, von der die Ankündigung kam. Sie wird nur in einem Probe-Netzwerk gelesen, nie über eine Weiterleitung und nie mehr als 64 KiB. Ein gefälschtes `NOTIFY`, das `LOCATION` auf die Webseite einer SPS oder auf HotLoop selbst richtet, bekommt nichts abgerufen.
* Jeder Listener nimmt 500 Datagramme pro Sekunde an und verwirft und zählt den Rest.
* Der Bestand hält 1.024 Funde. Neue darüber hinaus werden verworfen und gezählt, bis sich jemand um einige gekümmert hat, und der Bildschirm sagt es.
* Eine Frage im Netz ist die Frage von jemandem und keine Ankündigung. Die bekannten Antworten, die sie trägt, sind die Annahmen des Fragenden, und daraus wird nichts gemacht.

## HotLoop muss im Werkssegment sitzen, um etwas zu hören

Multicast und Broadcast überqueren keinen Router, kein NAT und kein Container-Netzwerk. HotLoop hört das Segment, in dem es sitzt, und nichts anderes:

* **Eine Box im Werksnetz** (das Binary oder Podman mit `--network host`) hört alles.
* **Kubernetes mit einem Pod-Netzwerk** hört nichts vom Werk. Der Bildschirm Entdeckt zeigt die Schnittstellen, auf denen es lauscht, so erfahren Sie es. Geben Sie dem Pod `hostNetwork: true` oder eine zweite Schnittstelle im Werkssegment, und er hört das Werk. Die zweite Schnittstelle ist Multus mit macvlan. Das Chart tut beides nicht für Sie. Einen Pod ins Netzwerk des Hosts zu setzen ist eine Entscheidung über den Knoten und kein Standard.

mDNS (5353) und SSDP (1900) sind gewöhnliche Ports über 1024, sie brauchen also keine Berechtigung. HotLoop teilt sie mit allem, was sie schon hält, auch mit einem avahi-daemon auf dem Host.

## DHCP braucht zwei Dinge, die ein Container nicht von Haus aus bekommt

Das Lauschen auf DHCP ist machbar und standardmäßig aus, weil es zwei Dinge braucht:

1. **Die Broadcasts des Werks.** Eine DHCP-Anfrage geht an 255.255.255.255, HotLoop muss also im Segment sein. Das heißt Host-Netzwerk oder eine Schnittstelle darin, wie oben.
2. **UDP-Port 67**, der unter 1024 liegt. Das Image von HotLoop läuft als uid 65532. Geben Sie entweder dem Binary `CAP_NET_BIND_SERVICE` mit `setcap cap_net_bind_service=+ep /hotloop`. Oder setzen Sie `net.ipv4.ip_unprivileged_port_start` des Hosts auf 67 oder niedriger. In Kubernetes macht das Hinzufügen von `NET_BIND_SERVICE` zu den Fähigkeiten eines Containers ohne Root sie nicht von selbst wirksam. Die Datei-Fähigkeit oder der sysctl tut das.

HotLoop braucht nie einen Raw-Socket oder einen privilegierten Container. Ein gewöhnlicher UDP-Socket auf Port 67 empfängt die Broadcasts. Er antwortet nie, bietet nie eine Adresse an und sendet nie ein Byte. Er teilt den Port, ein DHCP-Server auf demselben Host, der ihn ebenfalls teilt, arbeitet also weiter. Ein Server, der den Port für sich allein hält, lässt den Listener von HotLoop scheitern. Der Bildschirm sagt, warum, und der Server bleibt unberührt.

Das DHCP-Lauschen kann keine Verlängerungen sehen, die per Unicast an den Server gehen. HotLoop hört ein Gerät, wenn es beitritt, und nicht jede Stunde danach.

## Mehrere Replikate teilen sich einen Listener

Nur das Replikat, das die Sperre der Netzwerkerkennung hält, lauscht und probt. Die anderen versuchen es alle 30 Sekunden erneut, damit eines übernimmt, wenn der Halter ausfällt. Zwei, die proben, würden jedes Gerät doppelt fragen.

## Sicherungen behalten, wer was akzeptiert oder ignoriert hat

`net_finds` und `net_finds_adapters` sind in jeder Sicherung, und die seriellen Server haben eine eigene Tabelle. Beide halten, was gehört wurde und wer was akzeptiert oder ignoriert hat. Die Entscheidungen sind der Teil, den das Netzwerk nie wieder sagt.

## Die Erkennung lief in echten Netzwerken gegen echte Melder

Die Erkennung ist in echten Netzwerken gegen echte Melder gelaufen. Die Melder waren ESPHome-, Shelly- und OPC-UA-Knoten, ein UPnP-Medienserver und DHCP-Clients. Sie lief auch auf Bare Metal, am 2026-11-17.
