---
title: "Serielle und Textprotokoll-Geräte"
description: "Bringen Sie AV-Receiver, Projektoren, Displays, Matrizen, Beleuchtung und Poolgeräte mit einem Treiber online. Definitionen schreiben, testen, teilen."
---

Jeder AV-Receiver, Projektor und Poolregler spricht sein eigenes Textprotokoll, ein Treiber pro Marke hört also nie auf. HotLoop hat einen Treiber für alle, `serialdef`, und das Protokoll lebt außerhalb des Treibers. Es ist eine **Definition**, die in HotLoop geschrieben wird. Eine kleine YAML-Datei hält die Rahmung, und ein optionales Lua-Skript in einer Sandbox hält, was eine Vorlage nicht sagen kann. Testvektoren müssen bestehen, bevor die Definition gespeichert wird. Etwa fünfundzwanzig Familien werden mitgeliefert, und jeder kann eine schreiben, hinzufügen und teilen.

Der Treiber deckt Anlagen ab, die Textzeilen oder einfache Frames über einen Socket oder eine serielle Schnittstelle sprechen. Dazu gehören AV-Receiver, Projektoren, Displays, Matrix-Umschalter, Lichtprozessoren sowie Pool- und Alarmregler.

## Ein Textprotokoll-Gerät in vier Schritten online bringen

1. Fügen Sie ein Gerät mit dem Protokoll `serialdef` hinzu.
2. Die Adresse sagt, wo und wie, wie diese Tabelle zeigt:

| Adresse | Was sie bewirkt |
|---|---|
| `192.168.1.40` oder `192.168.1.40:23` | ein Textprotokoll auf einem Socket, am Port der Definition, wenn keiner angegeben ist |
| `tcp://host:4999` | dasselbe, ausdrücklich gesagt; auch ein serieller Adapter in seinem einfachen Socket-Modus |
| `rfc2217://host:4001` | eine serielle Schnittstelle an einem Netzwerkadapter, der RFC 2217 spricht. Baudrate, Datenbits, Parität und Stoppbits werden an den Adapter gesendet, sodass die Einstellungen der Definition die Leitung erreichen |
| `serial:/dev/ttyUSB0`, `/dev/ttyUSB0`, `COM3` | eine serielle Schnittstelle dieses Rechners, etwa ein USB-Adapter |

3. Wählen Sie die Optionen, zum Beispiel `{"definition":"denon-avr-telnet"}`. Hier steht jede Option für Schritt 3.

* `definition` ist die ID.
* `version` legt eine Version fest, und leer ist die neueste.
* `transport` (`type`, `port`, `baud`, `dataBits`, `parity`, `stopBits`) überschreibt die eigenen Leitungseinstellungen der Definition.
* `username`, `password` und `setId` gehen an das Skript der Definition, das sie als `opts.username`, `opts.password` und `opts.id` liest.
* `staleSeconds` lässt einen Zustand, der älter ist, als schlecht gelten.

4. Fügen Sie Tags hinzu. Die Adresse eines Tags ist ein **Zustand**, den die Definition liest (`power`, `volume`). Sie kann auch eine **Aktion** sein, die die Definition sendet. Beispiele sind `action:power_on` und `action:output_set?id=3` mit festen Parametern. Ein Zustand ist schreibgeschützt, es sei denn, eine Aktion in der Definition sagt, dass sie ihn `sets`. Dann sendet das Schreiben des Tags diese Aktion mit dem geschriebenen Wert. Browse listet jeden Zustand und jede Aktion der Definition auf.

Dieselbe Definition läuft unverändert über einen Socket, einen seriellen Netzwerkadapter und einen seriellen USB-Port. Nur die Adresse und die Leitungseinstellungen ändern sich. Ein Gerät kann verstummen, während seine Leitung steht. HotLoop erklärt die Leitung für unten, sobald das Gerät das Dreifache seiner langsamsten Abfrage nichts gesagt hat. Die Laufzeit verbindet dann neu, wie bei jedem Treiber.

Modbus ist kein Textprotokoll. Der Modbus-Treiber von HotLoop spricht schon Modbus TCP, RTU und RTU getunnelt über TCP. Ein Adapter in seinem Modbus-Modus (ein USR-W610, ein Waveshare-Gateway, ein Elfin EW11) ist deshalb ein Modbus-Gerät. Nutzen Sie den Text-Treiber für die Raw- und RFC-2217-Modi des Adapters.

## Eine Definition ist eine YAML-Datei mit eigenem Nachweis

```yaml
id: denon-avr-telnet            # lower case; the name a device's options use
version: 1.0.0                  # semver; every save is a new version, never a replacement
label: Denon AVR (telnet or RS-232)
transport: { type: tcp, port: 23, baud: 9600 }     # tcp, rfc2217 or serial; the device can override
framing:
  encoding: ascii               # ascii, utf8 or binary
  terminator: "\r"              # ends a frame, both ways; send_terminator to differ
  idle_timeout_ms: 200          # or end a frame after this much silence
  gap_ms: 50                    # least time between two commands sent
checksum: none                  # none, sum8, neg8, xor8, crc16-modbus, crc16-xmodem, crc32
polling:
  - { command: "PW?", every_s: 30 }
map:
  - action: power_on
    format: "PWON"
  - action: volume_set
    format: "MV{volume:02d}"    # {name:03d}, {name:02x}, {name:.1f}, {name:s}; {{ and }} are braces
    param: volume               # what the one value written to a tag is called in the format
    sets: volume                # writing the tag called volume sends this
  - state: power
    match: "^PW(ON|STANDBY)$"   # a regular expression (Go's syntax)
    value: "$1"                 # default: group 1, or the whole match
tests:
  - { in: "PWON\r", state: { power: "ON" } }
  - { action: power_on, out: "PWON\r" }
```

Alles, was eine Definition sagen kann:

* **transport**: `type`, `port`, `baud`, `data_bits`, `parity` (`none`, `even`, `odd`) und `stop_bits`.
* **framing**: `encoding`, `terminator`, `send_terminator`, `fixed_length`, `idle_timeout_ms`, `max_frame`, `gap_ms` und `reply_timeout_ms`. `max_frame` ist standardmäßig 4096, und eine Zeile, die nie endet, wird dort abgeschnitten. `reply_timeout_ms` ist standardmäßig 2000, und ein Skript-`frame()` rahmt, was diese Schlüssel nicht können.
* **checksum**: ein Name oder `{type, encode: raw|hex, lower}`. Die Prüfsumme wird an das Gesendete angehängt, vor dem Terminator. Beim Empfangenen wird sie geprüft und entfernt. Ein Frame mit falscher Prüfung wird verworfen und gezählt, und seine Zustände werden nicht gelesen. `verify: false` behält das Entfernen und lässt die Prüfung weg.
* **connect**: Befehle, die bei jedem Öffnen der Sitzung gesendet werden.
* **chat**: `{match, send}`-Paare, die eine Eingabeaufforderung beantworten, die das Gerät ohne Zeilenende stehen lässt (`login:`), einmal pro Sitzung.
* **keepalive**: eine Abfrage, die nur auf einer ruhigen Leitung gesendet wird.
* **polling**: `command` (Klartext, mit angehängter Prüfsumme und Terminator) oder `action` (eine Aktion der Map), `every_s` und `reply`. `reply` ist ein Ausdruck, auf den die Antwort passen muss.
* **map**: `action`-Regeln (`format`, `param`, `sets`, `reply`) und `state`-Regeln (`match`, `value`, `lookup`). Ein Zustandsname trägt, was der Treffer gefunden hat, wie in `state: "zone${1}_volume"`. Jede Zustandsregel, die auf einen Frame passt, setzt ihren Zustand, ein Frame setzt also mehrere.
* **ref** (in einem Abfrageeintrag oder einer Abbildungsregel): die Stelle, an der das Dokument des Herstellers den Befehl zeigt, als `p.<page>: <text>`. Es ist Dokumentation, und der KI-Bauer füllt es aus.
* **discovery**: was über das Finden des Geräts bekannt ist (`method`, `name`). Es beschreibt das Gerät, und die Adresse verbindet.
* **tests**: Testvektoren. Der Vektor `{in, state}` speist Bytes ein (`in_hex` für Binär) und prüft die Zustände, die sie ergeben. Der Vektor `{in, ignored: true}` sagt, dass sie keine ergeben. Der Vektor `{in, dropped: true}` sagt, dass der Frame abgelehnt wird (eine falsche Prüfsumme). Der Vektor `{action, params, out}` prüft die Bytes, die eine Aktion sendet.
* **script**: Lua, unten.

HotLoop meldet jedes Problem auf einmal, nicht nur das erste. Das sind Fehler:

* Ein unbekannter Schlüssel.
* Ein regulärer Ausdruck, der sich nicht kompilieren lässt.
* Ein Format mit einem Feld, das es nicht füllen kann.
* Eine Prüfsumme, die HotLoop nicht hat.
* Eine Definition ohne Testvektoren.

## Ein Lua-Skript für das, was YAML nicht sagen kann

Ein Header mit vorangestellter Länge, eine Prüfsumme über einen Teil eines Frames, eine binäre Antwort und JSON brauchen alle ein Skript. Das Skript ist Lua 5.3, ausgeführt von einem in Go geschriebenen Lua, ohne cgo und ohne C-Bibliothek. Lua 5.3 hat, was ein Protokoll braucht: 64-Bit-Ganzzahlen und Bitoperatoren. Es hat auch `string.pack` und `string.unpack`.

Jeder Aufruf in ein Skript bekommt ein Budget an CPU-Ticks, Speicher und Echtzeit. Die VM stoppt das Skript in dem Moment, in dem eines davon verbraucht ist, wo immer es ist. Das stoppt ein `while true do end`, einen endlosen Musterabgleich und eine Zeichenkette, die verdoppelt wird, bis der Box der Speicher ausgeht. Der Fehler sagt, welches. Der Frame geht verloren, und der Treiber und jede andere Verbindung bleiben oben.

Ein Skript sieht `base`, `string`, `table`, `math` und `utf8`, und nichts sonst. Es hat kein `io`, `os`, `package`, `debug` oder `coroutine`. Es hat kein `load`, `dofile`, `loadfile`, `require` oder `print`. Es hat keine Datei, keinen Prozess und kein Netzwerk und kann keinen weiteren Code laden. Sein einziger Ausweg ist `hl`, das `hl.sum8`, `hl.neg8` und `hl.xor8` bietet. Es bietet `hl.crc16_modbus`, `hl.crc16_xmodem` und `hl.crc32`, und jede gibt die rohen Prüfbytes zurück. Es bietet auch `hl.md5`, `hl.sha256`, `hl.hex`, `hl.unhex`, `hl.json_decode`, `hl.json_encode` und `hl.log`. Das Gerät erreicht das Skript als `opts` (`opts.username`, `opts.password`, `opts.id`).

Die Hooks sind alle optional, und alle sind globale Funktionen:

| Hook | Aufgerufen | Liefert |
|---|---|---|
| `frame(buf)` | mit den bisher empfangenen Bytes | wie viele Bytes von `buf` ein vollständiger Frame sind; `0` für noch mehr nötig; eine negative Zahl, um so viele wegzuwerfen |
| `parse(frame)` | mit jedem Frame (Prüfsumme bereits geprüft und entfernt) | eine Tabelle aus `state = value`, oder nichts |
| `format(action, params)` | für eine Aktion, deren Map-Eintrag kein `format` hat | die zu sendenden Bytes, genau (das Skript besitzt die Rahmung) |
| `on_connect()` | wenn die Sitzung geöffnet wird | eine Liste von Byte-Strings zum Senden |
| `prepare(text)` | für ausgehenden Text, vor seiner Prüfsumme und seinem Terminator | der zu sendende Text: ein Längenpräfix, ein Login-Token |

Grenzen pro Aufruf: 5.000.000 Ticks, 16 MiB und 250 ms.

## Die Definition schreiben und gegen das echte Gerät laufen sehen

**Build, Serial protocols** ist die Bibliothek. Sie zeigt, was mitgeliefert wird, was dieses Werk geschrieben oder installiert hat, was jede spricht und wer sie nutzt. Öffnen Sie eine, um sie zu bearbeiten. Die Definition wird beim Tippen geprüft. Jedes Problem wird angezeigt, und jeder Testvektor läuft so, wie er im Treiber laufen würde. **Eine Definition lässt sich erst speichern, wenn ihre Testvektoren bestehen.** Das Speichern erzeugt immer eine neue Version, und die Version in der Datei muss höher sein als die neueste. Die mitgelieferten sind schreibgeschützt, kopieren Sie also eine, um sie zu ändern.

Die Konsole liegt rechts vom Editor. Geben Sie ihr eine Adresse, und sie verbindet sich mit dem Entwurf. Sie zeigt jedes gesendete und empfangene Byte (Text und Hex), jeden Zustand, den die Frames ergeben haben, und jeden Fehler. Sie sendet Text, mit hinzugefügtem Terminator und Prüfsumme, oder genau wie getippt, oder als Hex. Sie sendet eine Aktion mit ihren Parametern. Sie wartet auf eine Antwort, die zu einem Ausdruck passt, den Sie angeben. Sie können sich auch an ein Gerät hängen, das die Definition schon ausführt, um über seine eigene Sitzung zuzusehen und zu senden. Eine serielle Schnittstelle oder ein Gerät, das nur einen Client zulässt, lässt sich nicht zweimal öffnen. Die Konsole sendet Bytes an Anlagen, darum ist sie `protocols.console`, Administrator.

## Eine Definition als signiertes Bundle teilen

Eine Definition reist als **Bundle**, und ein Bundle trägt die Signatur eines Unterzeichners. `GET /api/protocols/defs/{id}/bundle` erzeugt die Datei, und `POST /api/protocols/defs/import` installiert eine. Die Unterzeichner, denen ein Knoten vertraut, stehen in der Datei, die `HOTLOOP_PROTOCOL_SIGNERS` nennt. Sie hält pro Zeile ein `name base64-ed25519-public-key`.

Ein Bundle, dessen Signatur stimmt, wird als **signed** installiert und läuft mit dem Vertrauen der mitgelieferten. Ein Bundle ohne Signatur wird als **community** installiert. Es läuft trotzdem, in der Sandbox mit halbem Budget und ohne Zugangsdaten (`opts` enthält nur `id`). Es trägt das Abzeichen, bis ein Prüfer es signiert. Eine Signatur, die da und falsch ist, wird abgelehnt. Ein Benutzer kann eine Definition immer privat halten, denn eine hier gespeicherte Definition gehört dem Werk.

### Eine geprüfte Definition aus der Bibliothek des App Store installieren

Der EmberNET App Store veröffentlicht einen **Katalog** von Definitionen. Der Index ist `https://hotloop.io/protocols/index.json`, und jede Definition hat ein Bundle unter `bundles/`. Der Store signiert jedes mit **ML-DSA-87** (FIPS 204). Der öffentliche Schlüssel des Stores ist in jedes HotLoop eingebaut, sodass dem, was er signiert hat, ohne Einrichtung vertraut wird. Ein klassischer Ed25519-Unterzeichner in `HOTLOOP_PROTOCOL_SIGNERS` funktioniert weiterhin als Fallback. Die Art einer Signatur erkennt man an ihrer Länge.

**Build, Serial protocols, App Store library** listet den Katalog. Es sagt für jeden Eintrag, ob er enthalten oder installiert ist, ein Update hat oder verfügbar ist. Ein Administrator installiert einen mit einem Klick. Der Knoten prüft die Prüfsumme des Bundles gegen den Index und seine Signatur, bevor irgendetwas gespeichert wird. Er führt dieselben Testvektoren aus wie beim Speichern. `HOTLOOP_PROTOCOL_CATALOGUE` richtet einen Knoten auf einen Spiegel.

Der Katalog trägt jede mitgelieferte Definition, sodass ein Knoten, der zurückliegt, sehen kann, was der Store hat. Er trägt auch die, die nur im Katalog leben (`protocols/` im Repository, etwa `atlona-matrix`). Eine mitgelieferte ID ist schreibgeschützt, ein Update dafür kommt also mit dem nächsten Release. Eine Definition, die nur im Katalog steht, aktualisiert sich selbst.

`protopublish publish` schreibt den Katalog. Es führt jeden Testvektor jeder Definition aus und lehnt eine ab, die scheitert. Es signiert, prüft die Signatur, die es gerade erzeugt hat, und schreibt die Dateien, die mit der Site des Stores veröffentlicht werden.

Das Teilen funktioniert auch in die andere Richtung. **Bundle** an jeder Definition schreibt die Datei. Die Prüfung des Stores ist der Signierschritt, eine geprüfte Definition kommt also wie der Rest im Katalog an.

### Eine Definition aus dem Protokolldokument des Herstellers entwerfen

Wählen Sie in **Build, Serial protocols** **Draft with AI** und sagen Sie, wofür die Definition ist. Wählen Sie das Protokolldokument des Herstellers, ein PDF oder eine Textdatei. Der Knoten liest die Seiten, die am meisten wie eine Befehlsreferenz aussehen. Er fragt ein Modell nach einer Definition und Testvektoren. Dann lässt er den Entwurf durch dieselben Prüfungen laufen wie den Entwurf eines Menschen. Der Entwurf lässt sich parsen, er ist in sich stimmig, und jeder Vektor besteht.

Das Dokument gewinnt. Jeder Befehl, jede Abfrage und jeder Polling-Eintrag des Entwurfs nennt die Seite, aus der er stammt, als `ref: "p.8: MV80"`. Jede Definition kann diesen Schlüssel tragen, und er ändert nichts daran, was der Treiber tut. Ein Entwurf wird gegen den Text geprüft, den das Modell bekommen hat. Er geht mit dem benannten Befehl zurück an das Modell, wenn eines davon zutrifft:

* Ein Befehl hat keine Quellenangabe.
* Ein Befehl nennt eine Seite, die dem Modell nicht gezeigt wurde.
* Zitierter Text steht nicht auf dieser Seite.
* Der eigene Text eines Befehls steht nicht auf der Seite.
* Ein Terminator widerspricht dem Dokument. Ein Beispiel sind Befehle, die auf CR enden, ohne dass irgendwo ein Zeilenvorschub steht, und ein CR-LF-Terminator.

Ein Entwurf, der eine Prüfung nicht besteht, geht mit dem, was scheiterte, bis zu dreimal an das Modell zurück. Was sich im Editor öffnet, ist der letzte Entwurf, mit seinen Problemen, falls er noch welche hat. Er ist ein Ausgangspunkt, den die Person besitzt. Probieren Sie ihn in der Live-Konsole gegen das Gerät aus, bevor Sie speichern.

Drei Einstellungen wählen das Modell:

* `HOTLOOP_AI_KEY` (oder `HOTLOOP_AI_KEY_FILE`) ist der Schlüssel.
* `HOTLOOP_AI_BASE_URL` ist jede OpenAI-kompatible API, standardmäßig die von DeepInfra.
* `HOTLOOP_AI_MODEL` ist das Modell. Das Dokument wird an diesen Dienst gesendet, und nur wenn jemand einen Entwurf anfordert.

## Mit einer von etwa fünfundzwanzig mitgelieferten Familien mit Testvektoren beginnen

Jede Definition wird mit Testvektoren geliefert, die bestehen müssen. Etwa fünfundzwanzig Familien sind in der Box:

| Familie | Wie sie spricht |
|---|---|
| Denon AVR (`denon-avr-telnet`) | ASCII, CR, TCP 23, mit `PW`, `MV` und seinem halben Schritt, `MU`, `SI`, `ZM` und `MS` |
| Marantz AVR (`marantz-avr-telnet`) | derselbe Befehlssatz wie Denon |
| Onkyo, Integra, Pioneer (`onkyo-eiscp`) | eISCP, TCP 60128, ein 16-Byte-Header, ein kurzes Skript |
| Yamaha YNCA (`yamaha-ynca`) | `@SUBUNIT:FUNCTION=VALUE`, CRLF, TCP 50000 |
| PJLink (`pjlink`) | ASCII, TCP 4352, mit dem md5-Passwort-Handshake, `POWR`, `AVMT` und der Fehlerantwort `ERRA` |
| Epson ESC/VP21 (`epson-escvp21`) | ASCII, CR, RS-232 |
| Sony ADCP (`sony-adcp-projector`) | ASCII, TCP 53595 |
| BenQ (`benq-projector-rs232`) | `\r*pow=on#\r` |
| Sony Bravia (`sony-bravia-simple-ip`) | Simple IP, 24-Byte-Zeilen, TCP 20060 |
| LG Gewerbe (`lg-commercial-display`) | `ka 00 01`, Antworten enden mit `x` |
| Samsung MDC (`samsung-mdc`) | binär, 0xAA, eine Summe, ein Skript |
| Lutron Integration (`lutron-integration`) | `#OUTPUT,3,1,75`, Telnet-Login |
| Global Cache iTach (`globalcache-itach`) | ASCII, TCP 4998 |
| Russound RIO (`russound-rio`) | `GET`/`SET`/`WATCH`, TCP 9621 |
| Nuvo Grand Concerto (`nuvo-grand-concerto`) | `*Z1VOL33`, `#Z1,ON,SRC4,VOL60`, 57600 |
| Pentair IntelliCenter (`pentair-intellicenter`) | zeilenweise getrenntes JSON, TCP 6681, ein Skript |
| Jandy AquaLink RS (`jandy-aqualink-rs`) | `#POOLTMP ?` und `!00 POOLTMP = 75 F` am RS Serial Adapter |
| CoolMasterNet (`coolmasternet`) | `ls2`, `on L1.100` |
| Elk M1 (`elk-m1`) | `06as0066`, eine Länge und eine zweistellige Prüfung, ein Skript |
| DSC IT-100 (`dsc-it100`) | dreistellige Befehle, eine zweistellige Prüfung |
| Extron SIS (`extron-sis`) | `2!`, `In2 All` |
| Kramer Protocol 3000 (`kramer-protocol-3000`) | `#ROUTE 1,1,2`, `~01@ROUTE 1,1,2 OK` |
| Victron VE.Direct (`victron-vedirect`) | Textmodus, ein Feld pro Zeile |
| Anthem MRX (`anthem-mrx`) | `Z1POW1;` |
| Rotel (`rotel-ascii`) | `power_on!`, `power=on$` |

Alles andere, was Text oder einfache Frames spricht, ist eine Definition, die Sie im Editor schreiben, gegen das Gerät. Die Transporte wurden gegen Software ausgeführt, die jemand anderes geschrieben hat: siehe [Text- und serielle Protokolle](/de/iot/protocols/).

## Einen Adapter finden und seine Leitung teilen

**Finden.** Schalten Sie aktives Probing für ein Netzwerk ein, und HotLoop sendet die eigene Suche der seriellen Server. Die Einstellung ist `HOTLOOP_NETDISC_PROBE_NETWORKS`, und [Netzwerkerkennung](/de/iot/network-discovery/) behandelt sie. Die Suche geht per UDP an die Broadcast-Adresse dieses Netzwerks auf Port 48899. Was antwortet, ist ein Fund auf dem Bildschirm Entdeckt. Einer ist ein USR IoT USR-W610 (Schlüsselwort `www.usr.cn`, aus seinem Handbuch). Ein anderer ist ein Hi-Flying-Modul, aus dem die Elfin-Reihe gebaut ist (`HF-A11ASSISTHREAD`). HotLoop scannt nie und fragt nie ein Netzwerk, das ihm nicht genannt wurde.

Ein Fund ist ein Vorschlag. HotLoop kann nicht wissen, was an der seriellen Leitung des Adapters hängt, also legt das Akzeptieren eines Fundes kein Gerät an. Die Karte sagt, eines mit dem Protokoll `serialdef`, der Adresse des Adapters und der Definition der Anlage hinzuzufügen. Nichts öffnet einen Port an einem Router. Der Knoten wählt den Adapter von innen im LAN an, der Verkehr des Adapters bleibt also dort.

**Die Leitung teilen.** Der TCP-Port eines seriellen Servers und ein serieller Port nehmen jeweils ein Programm auf einmal, und dieses Programm ist HotLoop. Setzen Sie `"virtualTty": "/run/hotloop/tty/avr"` in den Geräteoptionen, und HotLoop legt unter diesem Pfad ein serielles Gerät an:

* Es ist ein Link auf ein Pseudoterminal, nur unter Linux.
* Andere Programme auf dem Knoten öffnen es wie `/dev/ttyUSB0`.
* Was das Gerät auf der Leitung sagt, erreicht sie ebenso wie HotLoop.
* Was sie schreiben, geht über dieselbe Leitung hinaus.

Die Leitung wird geteilt und nicht besessen:

* Ein Programm, das darauf schreibt, spricht mitten in der Abfrage von HotLoop mit dem Gerät.
* Es hört auch die Antworten von HotLoop.
* Das Gerät wird bei jedem erneuten Verbinden von HotLoop am selben Pfad neu angelegt.
* Es wird entfernt, wenn das Gerät geschlossen wird.
* Ein Pfad, der kein Link dieser Art ist, wird nie ersetzt.
* Geben Sie unter einem Container dem anderen Programm dasselbe Verzeichnis.
