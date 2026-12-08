---
title: "Serielle und Textprotokoll-Geräte"
description: "Bringen Sie AV-Receiver, Projektoren, Displays, Matrizen, Beleuchtung und Poolgeräte mit einem Treiber online. Definitionen schreiben, testen, teilen."
---

Viele Geräte sprechen Textzeilen oder einfache Frames über einen Socket oder eine serielle Schnittstelle. Dazu zählen AV-Receiver, Projektoren, Displays, Matrixschalter, Lichtprozessoren sowie Pool- und Alarmsteuerungen. HotLoop hat einen Treiber für alle, `serialdef`, und das Protokoll steckt nicht im Treiber. Es ist eine **Definition**, die innerhalb von HotLoop geschrieben wird. Sie hat eine kleine YAML-Datei für die Rahmung. Sie hat ein optionales Lua-Skript in der Sandbox für das, was eine Vorlage nicht sagen kann. Sie hat Testvektoren, die vor dem Speichern bestehen müssen. Etwa fünfundzwanzig Familien sind enthalten. Jeder kann eine schreiben, hinzufügen und teilen.

## Ein Gerät hinzufügen

1. Fügen Sie ein Gerät mit dem Protokoll `serialdef` hinzu.
2. Die Adresse sagt, wo und wie, wie diese Tabelle zeigt:

| Adresse | Was sie bewirkt |
|---|---|
| `192.168.1.40` oder `192.168.1.40:23` | ein Textprotokoll auf einem Socket, am Port der Definition, wenn keiner angegeben ist |
| `tcp://host:4999` | dasselbe, ausdrücklich gesagt; auch ein serieller Adapter in seinem einfachen Socket-Modus |
| `rfc2217://host:4001` | eine serielle Schnittstelle an einem Netzwerkadapter, der RFC 2217 spricht. Baudrate, Datenbits, Parität und Stoppbits werden an den Adapter gesendet, sodass die Einstellungen der Definition die Leitung erreichen |
| `serial:/dev/ttyUSB0`, `/dev/ttyUSB0`, `COM3` | eine serielle Schnittstelle dieses Rechners, etwa ein USB-Adapter |

3. Die Optionen: `{"definition":"denon-avr-telnet"}`. Alle folgen hier. `definition` ist die Id. `version` legt eine Version fest, und leer ist die neueste. `transport` (`type`, `port`, `baud`, `dataBits`, `parity`, `stopBits`) überschreibt die Leitungseinstellungen der Definition. `username`, `password` und `setId` gehen an das Skript der Definition. Es liest sie als `opts.username`, `opts.password` und `opts.id`. `staleSeconds` lässt einen Zustand, der älter ist, als schlecht lesen.
4. Tags. Die Adresse eines Tags ist ein **Zustand**, den die Definition liest (`power`, `volume`). Oder sie ist eine **Aktion**, die die Definition senden kann. Beispiele sind `action:power_on` und `action:output_set?id=3` mit festen Parametern. Ein Zustand ist schreibgeschützt, es sei denn, eine Aktion der Definition sagt, dass sie ihn `sets`. Dann sendet das Schreiben des Tags diese Aktion mit dem geschriebenen Wert. Browse listet jeden Zustand und jede Aktion der Definition.

Dieselbe Definition läuft unverändert über einen Socket, einen seriellen Netzwerkadapter und eine serielle USB-Schnittstelle. Nur die Adresse (und die Leitungseinstellungen) ändern sich. Eine Verbindung, die steht, deren Gerät aber verstummt ist, gilt als unterbrochen. Das geschieht, wenn das Gerät dreimal so lange wie seine langsamste Abfrage nichts gesagt hat. Die Runtime verbindet sich dann neu, wie bei jedem Treiber.

Modbus ist kein Textprotokoll. Der Modbus-Treiber von HotLoop spricht bereits Modbus TCP, RTU und über TCP getunneltes RTU. Also ist ein Adapter in seinem Modbus-Modus (ein USR-W610, ein Waveshare-Gateway, ein Elfin EW11) ein Modbus-Gerät. Der Texttreiber ist für die Roh- und RFC-2217-Modi des Adapters.

## Eine Definition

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

* **transport**: `type`, `port`, `baud`, `data_bits`, `parity` (`none`, `even`, `odd`), `stop_bits`.
* **framing**: `encoding`, `terminator`, `send_terminator`, `fixed_length`, `idle_timeout_ms`, `max_frame`, `gap_ms` und `reply_timeout_ms`. `max_frame` ist standardmäßig 4096, und eine Zeile, die nie endet, wird dort abgeschnitten. `reply_timeout_ms` ist standardmäßig 2000. Ein Skript `frame()` kann rahmen, was diese nicht können.
* **checksum**: ein Name oder `{type, encode: raw|hex, lower}`. Sie wird an das Gesendete angehängt (vor dem Terminator), und beim Empfangenen wird sie geprüft und entfernt. Ein Frame mit falscher Prüfsumme wird verworfen und gezählt, und seine Zustände werden nicht gelesen. `verify: false` behält das Entfernen und lässt die Prüfung weg.
* **connect**: Befehle, die bei jedem Öffnen der Sitzung gesendet werden. **chat**: `{match, send}`-Paare, die auf eine Eingabeaufforderung antworten, die das Gerät ohne Zeilenende lässt (`login:`), einmal pro Sitzung. **keepalive**: eine Abfrage, die nur auf einer ruhigen Leitung gesendet wird.
* **polling**: `command` (Klartext, mit angehängter Prüfsumme und Terminator) oder `action` (eine Aktion der Map), `every_s` und `reply`. `reply` ist ein Ausdruck, auf den die Antwort passen muss.
* **map**: `action`-Regeln (`format`, `param`, `sets`, `reply`) und `state`-Regeln (`match`, `value`, `lookup`). Ein Zustandsname kann tragen, was der Treffer fand: `state: "zone${1}_volume"`. Jede Zustandsregel, die auf einen Frame passt, setzt ihren Zustand, ein Frame kann also mehrere setzen.
* **ref** (in einem Abfrageeintrag oder einer Abbildungsregel): die Stelle, an der das Dokument des Herstellers den Befehl zeigt, als `p.<page>: <text>`. Es ist Dokumentation, und der KI-Bauer füllt es aus.
* **discovery**: was zum Finden des Geräts bekannt ist (`method`, `name`); sie beschreibt, und die Adresse verbindet.
* **tests**: Testvektoren. Der Vektor `{in, state}` speist Bytes ein (`in_hex` für Binär) und prüft die Zustände, die sie ergeben. Der Vektor `{in, ignored: true}` sagt, dass sie keine ergeben. Der Vektor `{in, dropped: true}` sagt, dass der Frame abgelehnt wird (eine falsche Prüfsumme). Der Vektor `{action, params, out}` prüft die Bytes, die eine Aktion sendet.
* **script**: Lua, unten.

Ein Schlüssel, den eine Definition verwendet und den HotLoop nicht kennt, ist ein Fehler. Ebenso jeder reguläre Ausdruck, der nicht kompiliert. Ebenso ein Format mit einem Feld, das es nicht füllen kann. Ebenso eine Prüfsumme, die es nicht hat. Ebenso eine Definition ohne Testvektoren. Jedes Problem wird gemeldet, nicht nur das erste.

## Die Lua-Hälfte

Für das, was YAML nicht sagen kann: einen Header mit Längenpräfix, eine Prüfsumme über einen Teil eines Frames, eine binäre Antwort, JSON. Das Skript ist Lua 5.3, ausgeführt von einem in Go geschriebenen Lua, ohne cgo und ohne C-Bibliothek. Lua 5.3 hat, was ein Protokoll braucht: 64-Bit-Ganzzahlen und Bitoperatoren. Es hat `string.pack` und `string.unpack`. Jeder Aufruf in ein Skript erhält ein Budget an CPU-Ticks, Speicher und Echtzeit. Die VM stoppt ihn in dem Moment, in dem eines aufgebraucht ist, wo auch immer er steht. Das umfasst ein `while true do end` und eine Mustersuche, die nie endet. Es umfasst einen String, der verdoppelt wird, bis dem Rechner der Speicher ausgeht. Der Fehler sagt, welches. Der Frame geht verloren, und der Treiber und alle anderen Verbindungen bleiben oben.

Ein Skript sieht `base`, `string`, `table`, `math` und `utf8` und sonst nichts. Es hat kein `io`, `os`, `package`, `debug` und keine `coroutine`. Es hat kein `load`, `dofile`, `loadfile`, `require` oder `print`. Es gibt keine Datei, keinen Prozess, kein Netzwerk und keine Möglichkeit, weiteren Code zu laden. Sein einziger Ausgang ist `hl`. Es bietet `hl.sum8`, `hl.neg8` und `hl.xor8`. Es bietet `hl.crc16_modbus`, `hl.crc16_xmodem` und `hl.crc32`. Jede liefert die rohen Prüfbytes. Es bietet auch `hl.md5`, `hl.sha256`, `hl.hex`, `hl.unhex`, `hl.json_decode`, `hl.json_encode` und `hl.log`. Über das Gerät erfährt es als `opts` (`opts.username`, `opts.password`, `opts.id`).

Die Hooks, alle optional, alle globale Funktionen:

| Hook | Aufgerufen | Liefert |
|---|---|---|
| `frame(buf)` | mit den bisher empfangenen Bytes | wie viele Bytes von `buf` ein vollständiger Frame sind; `0` für noch mehr nötig; eine negative Zahl, um so viele wegzuwerfen |
| `parse(frame)` | mit jedem Frame (Prüfsumme bereits geprüft und entfernt) | eine Tabelle aus `state = value`, oder nichts |
| `format(action, params)` | für eine Aktion, deren Map-Eintrag kein `format` hat | die zu sendenden Bytes, genau (das Skript besitzt die Rahmung) |
| `on_connect()` | wenn die Sitzung geöffnet wird | eine Liste von Byte-Strings zum Senden |
| `prepare(text)` | für ausgehenden Text, vor seiner Prüfsumme und seinem Terminator | der zu sendende Text: ein Längenpräfix, ein Login-Token |

Grenzen pro Aufruf: 5.000.000 Ticks, 16 MiB und 250 ms.

## Der Editor und die Live-Konsole

**Build, Serial protocols** ist die Bibliothek. Sie zeigt, was mitgeliefert wird, was diese Anlage geschrieben oder installiert hat, was jede spricht und wer sie nutzt. Öffnen Sie eine, um sie zu bearbeiten. Die Definition wird beim Tippen geprüft. Jedes Problem wird gezeigt, und jeder Testvektor läuft so, wie er im Treiber liefe. **Eine Definition lässt sich erst speichern, wenn ihre Testvektoren bestehen**. Speichern erzeugt immer eine neue Version, und die Version in der Datei muss höher sein als die neueste. Die mitgelieferten sind schreibgeschützt; kopieren Sie eine, um sie zu ändern.

Die Konsole liegt rechts vom Editor. Geben Sie ihr eine Adresse, und sie verbindet sich mit dem Entwurf. Sie zeigt jedes gesendete und empfangene Byte (Text und Hex), jeden von den Frames gelieferten Zustand und jeden Fehler. Sie sendet Text (Terminator und Prüfsumme werden angefügt; "genau wie getippt" und Hex gibt es auch). Sie sendet eine Aktion mit ihren Parametern. Sie wartet auf eine Antwort, die zu einem Ausdruck passt, den Sie angeben. Oder hängen Sie sich an ein Gerät, das die Definition schon ausführt, um über dessen eigene Sitzung zu beobachten und zu senden. Eine serielle Schnittstelle oder ein Gerät, das nur einen Client erlaubt, lässt sich nicht zweimal öffnen. Die Konsole sendet Bytes an Anlagen, deshalb ist sie `protocols.console`, Administrator.

## Teilen

Eine Definition reist als **Bundle**. `GET /api/protocols/defs/{id}/bundle` erzeugt die Datei. `POST /api/protocols/defs/import` installiert eines. Ein Bundle trägt eine Signatur eines Signierers. Die Signierer, denen ein Knoten vertraut, stehen in der Datei, die `HOTLOOP_PROTOCOL_SIGNERS` nennt. Sie enthält ein `name base64-ed25519-public-key` pro Zeile. Ein Bundle mit geprüfter Signatur wird als **signed** installiert und läuft mit dem Vertrauen der mitgelieferten. Eines ohne Signatur wird als **community** installiert. Es läuft trotzdem, aber in der Sandbox mit halbem Budget und ohne Zugangsdaten (`opts` enthält nur `id`). Es trägt das Abzeichen, bis ein Prüfer es signiert. Eine vorhandene, aber falsche Signatur wird abgelehnt. Ein Benutzer kann eine Definition immer privat halten: Eine hier gespeicherte Definition gehört der Anlage selbst.

### Die App-Store-Bibliothek

Der EmberNet App Store veröffentlicht einen **Katalog** von Definitionen. Das sind `https://hotloop.io/protocols/index.json` und ein Bundle je Definition unter `bundles/`. Der Store signiert jedes mit **ML-DSA-87** (FIPS 204). Der öffentliche Schlüssel des Stores ist in jedes HotLoop eingebaut, sodass dem, was er signiert hat, ohne Einrichtung vertraut wird. Ein klassischer Ed25519-Signierer in `HOTLOOP_PROTOCOL_SIGNERS` funktioniert weiterhin als Rückfall. Die Art einer Signatur erkennt man an ihrer Länge. **Build, Serial protocols, App Store library** listet ihn auf. Sie sagt zu jedem Eintrag, ob er enthalten, installiert, aktualisierbar oder verfügbar ist. Ein Administrator installiert einen mit einem Klick. Der Knoten prüft die Prüfsumme des Bundles gegen den Index und seine Signatur, bevor etwas gespeichert wird. Er führt dieselben Testvektoren aus wie beim Speichern. `HOTLOOP_PROTOCOL_CATALOGUE` zeigt einem Knoten einen Mirror.

Der Katalog enthält jede Definition, die mitgeliefert wird, damit ein Knoten, der zurückliegt, sehen kann, was der Store hat. Er enthält auch die, die nur im Katalog leben (`protocols/` im Repository, etwa `atlona-matrix`). Eine mitgelieferte ID ist schreibgeschützt, ein Update dafür kommt also mit dem nächsten Release. Eine reine Katalogdefinition aktualisiert sich selbst. `protopublish publish` schreibt den Katalog. Es führt jeden Testvektor jeder Definition aus und lehnt eine ab, die fehlschlägt. Es signiert und prüft die Signatur, die es gerade erzeugt hat. Es schreibt die Dateien, die mit der Seite des Stores veröffentlicht werden.

Der andere Weg des Teilens: **Bundle** an einer beliebigen Definition schreibt die Datei. Die Prüfung durch den Store ist die Signatur. Eine geprüfte Definition kommt wie die übrigen in den Katalog.

### Der KI-Definitionsbauer

**Build, Serial protocols, Draft with AI**: Wählen Sie das Protokolldokument des Herstellers und sagen Sie, wofür es ist. Es kann eine PDF- oder Textdatei sein. Der Knoten liest die Seiten, die am meisten nach einer Befehlsreferenz aussehen. Er bittet ein Modell um eine Definition und Testvektoren. Er schickt den Entwurf durch dieselben Prüfungen wie den eines Menschen. Der Entwurf lässt sich parsen, er hält zusammen, und jeder Vektor besteht. Das Dokument gewinnt. Jeder Befehl, jede Abfrage und jeder Abfrageeintrag des Entwurfs nennt die Seite, aus der er stammt, als `ref: "p.8: MV80"`. Jede Definition darf diesen Schlüssel tragen, und er ändert nichts, was der Treiber tut. Ein Entwurf wird gegen den Text geprüft, den das Modell bekommen hat. Ein Befehl ohne Quellenangabe geht mit dem genannten Befehl an das Modell zurück. Ebenso ein Befehl, der eine Seite nennt, die dem Modell nicht gezeigt wurde. Ebenso zitierter Text, der nicht auf dieser Seite steht. Ebenso ein Befehl, dessen eigener Text nicht auf der Seite steht. Ein Terminator, dem das Dokument widerspricht, geht ebenfalls zurück. Ein Beispiel sind Befehle, die mit CR enden, nirgends ein Zeilenvorschub und ein CR-LF-Terminator. Ein Entwurf, der eine Prüfung nicht besteht, geht mit dem Fehlgeschlagenen bis zu dreimal an das Modell zurück. Was sich im Editor öffnet, ist der letzte Entwurf, mit seinen Problemen, falls er noch welche hat. Er ist ein Ausgangspunkt, den der Mensch besitzt. Erproben Sie ihn vor dem Speichern in der Live-Konsole am Gerät. Das Modell stammt aus drei Einstellungen. Das sind `HOTLOOP_AI_KEY` (oder `HOTLOOP_AI_KEY_FILE`), `HOTLOOP_AI_BASE_URL` und `HOTLOOP_AI_MODEL`. Die Basis-URL ist jede OpenAI-kompatible API, standardmäßig die von DeepInfra. Das Dokument wird an diesen Dienst gesendet, und nur dann, wenn jemand einen Entwurf anfordert.

## Was mitgeliefert wird

Jede Definition wird mit Testvektoren geliefert, die bestehen müssen. Etwa fünfundzwanzig Familien sind in der Box:

| Familie | Wie sie spricht |
|---|---|
| Denon AVR (`denon-avr-telnet`) | ASCII, CR, TCP 23 |
| Marantz AVR (`marantz-avr-telnet`) | derselbe Befehlssatz wie Denon |
| Onkyo, Integra, Pioneer (`onkyo-eiscp`) | eISCP, TCP 60128, ein 16-Byte-Header, ein kurzes Skript |
| Yamaha YNCA (`yamaha-ynca`) | `@SUBUNIT:FUNCTION=VALUE`, CRLF, TCP 50000 |
| PJLink (`pjlink`) | ASCII, TCP 4352, mit dem md5-Passwort-Handshake |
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

**Ihn finden.** Bei aktivem Probing für ein Netz (siehe [Netzwerkerkennung](/de/iot/network-discovery/)) sendet HotLoop die eigene Suche der seriellen Server. Die Einstellung ist `HOTLOOP_NETDISC_PROBE_NETWORKS`. Die Suche geht per UDP an die Broadcast-Adresse dieses Netzes auf Port 48899. Was antwortet, ist ein Fund auf dem Bildschirm Discovered. Einer ist ein USR IoT USR-W610 (Schlüsselwort `www.usr.cn`, aus seinem Handbuch). Ein anderer ist ein Hi-Flying-Modul, aus denen die Elfin-Reihe gemacht ist (`HF-A11ASSISTHREAD`). HotLoop scannt nie und fragt nie ein Netz, das ihm nicht genannt wurde. Ein Fund ist ein Vorschlag. HotLoop kann nicht wissen, was an der seriellen Leitung des Adapters hängt, also legt das Annehmen kein Gerät an. Die Karte sagt, dass man eines mit dem Protokoll `serialdef`, der Adresse des Adapters und der Definition der Ausrüstung hinzufügt. Nichts öffnet einen Port an einem Router. Der Knoten wählt den Adapter aus dem LAN heraus an, und der Verkehr des Adapters bleibt dort.

**Die Leitung teilen.** Der TCP-Port eines seriellen Servers und ein serieller Port nehmen jeweils nur ein Programm auf. HotLoop ist dieses Programm. Setzen Sie `"virtualTty": "/run/hotloop/tty/avr"` in den Geräteoptionen. HotLoop legt unter diesem Pfad ein serielles Gerät an. Es ist ein Link auf ein Pseudoterminal, nur Linux. Andere Programme auf dem Knoten öffnen es wie `/dev/ttyUSB0`. Was das Gerät auf der Leitung sagt, erreicht sie ebenso wie HotLoop. Was sie schreiben, geht über dieselbe Leitung hinaus. Die Leitung ist geteilt und nicht besessen. Ein Programm, das darauf schreibt, spricht mitten im Polling von HotLoop mit dem Gerät. Es hört auch die Antworten von HotLoop. Das Gerät wird bei jeder Wiederverbindung von HotLoop unter demselben Pfad neu angelegt und entfernt, wenn das Gerät geschlossen wird. Ein Pfad, der kein Link dieser Art ist, wird nie ersetzt. Geben Sie unter einem Container dem anderen Programm dasselbe Verzeichnis.
