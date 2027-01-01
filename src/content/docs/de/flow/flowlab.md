---
title: "FlowLab: Prüfstände"
description: "Führen Sie einen Tab als Diagramm für Prüfstände und Datenlogger aus: Knoten mit Schleifen, Fehlerleitung, serielle Schnittstelle, Panel und Debugger."
---

Bauen Sie einen Prüfstand oder einen Datenlogger, indem Sie ihn zeichnen, und sehen Sie jeden Wert über die Leitung wandern. FlowLab ist der Teil von Flow für diese Aufgabe. Seine Einheit ist das Diagramm, die andere Art, wie Flow einen Tab ausführt. In einem Flow läuft eine Nachricht durch einen Node, und jeder Eingang weckt ihn. In einem Diagramm läuft jeder Node einmal pro Durchlauf, wenn jeder Eingang mit einer Leitung einen Wert enthält. Zwei Nodes ohne Leitung dazwischen laufen gleichzeitig. So bauen Sie einen Prüfstand oder einen Datenlogger: Sie lesen ein Gerät, werten es aus, entscheiden, ob es stabil ist, zeigen es an und schreiben es auf.

Flows bleiben von alldem unberührt. Ein Tab mit `ew_diagram` bleibt außerhalb der Nachrichten-Runtime, und jeder andere Tab läuft genau wie bisher.

Was das für Sie bedeutet: Sie zeichnen die Logik einmal, drücken Ausführen und sehen die Werte über die Leitungen wandern. Jeder mit der Panel-Adresse kann dieselbe Ausführung auf einem Telefon verfolgen.

## Die Datei

Ein Diagramm ist ein Tab mit einem `ew_diagram`-Objekt. Seine Nodes sind gewöhnliche Einträge der Flow-Datei. `wires` nennt wie immer den Node, zu dem eine Leitung führt. `ew_in` am Quell-Node sagt, auf welchem Eingang dieses Ziels jede Leitung ankommt, in derselben Form:

```json
{ "id": "a", "type": "dia-const", "z": "d", "value": "1", "x": 100, "y": 80,
  "ew_in": [["a"], []], "wires": [["sum"], []] }
```

Die Datei wird mit diesen Schlüsseln Byte für Byte geladen und gespeichert. Einstellungen des Tabs:

| Schlüssel | Was er bewirkt |
|---|---|
| `autostart` | `true` startet die Ausführung, wenn Flow startet und nach jedem Deployment, ohne dass ein Browser offen ist. |
| `role` | `"body"` für ein Diagramm, das eine Schleife ausführt. Ein Rumpf läuft nicht von selbst. |

Jeder Knoten hat außerdem einen optionalen Eingang `after` und einen Ausgang `done`. Verbinden Sie das `done` eines Knotens mit dem `after` eines anderen, und der zweite wartet auf den ersten, ohne dass etwas dazwischen liegt. Die Reihenfolge ist eine Leitung, die man sieht und per Diff vergleichen kann.

## Ausführung

Ein Diagramm läuft aus dem, was deployt ist, also öffnen Sie im Editor einen Diagramm-Tab und drücken Run. Die Leiste über der Zeichenfläche hat:

- **Highlight execution**: Jeder Node wartet einen Moment, bevor er läuft, damit Sie ihm folgen können. Die Leitung, die ein Wert durchquert hat, leuchtet auf und schaltet sich nach zehn Minuten von selbst ab.
- **Pause, Resume, Step into, Step over, Step out**: Schritt geht Node für Node, während Over den ganzen Rumpf einer Schleife ausführt und Into am ersten Node darin anhält.
- **Break on selected**: ein Haltepunkt am ausgewählten Node. Doppelklicken Sie eine Leitung, um sie abzufragen (sie behält ihre letzten 100 Werte) oder um anzuhalten, wenn ein Wert eintrifft. Eine Sonde verändert nie einen Durchlauf.
- **Panel öffnen**: die Seite des Bedieners.

Fahren Sie nach einer Ausführung über eine beliebige Leitung, um den letzten Wert zu sehen, den sie getragen hat. Die Schaltfläche für Probleme listet jeden Grund auf, warum ein Diagramm nicht laufen kann, jeweils mit Knoten und Eingang.

| Aufruf | Was er bewirkt |
|---|---|
| `GET /diagrams`, `GET /diagrams/{id}` | Was bereitgestellt ist, das Panel und der letzte Wert auf jeder Leitung. |
| `GET /diagrams/{id}/trace` | Was die letzte Ausführung getan hat, der Reihe nach: jeder Knoten, der gestartet oder beendet wurde, und jeder Wert, der über eine Leitung ging, mit den Millisekunden seit Beginn der Ausführung. Ein Diagramm, das seit der Bereitstellung nicht gelaufen ist, antwortet mit 404. |
| `POST /diagrams/{id}/run`, `/stop`, `/debug` | Braucht `diagram.run`. Jeder Aufruf steht mit dem Urheber im Audit-Protokoll. |
| `POST /diagrams/{id}/sub` | Senden Sie `{flows, nodes, name}` und erhalten Sie die Flow-Datei zurück, in der diese Knoten zu einem Unterdiagramm gemacht wurden. Liest und rechnet nur; nichts wird gespeichert oder bereitgestellt. |
| `PUT /diagrams/{id}/controls/{node}` | Setzt ein Bedienelement. Geprüft gegen Art, Bereich und Auswahl. |
| `PUT /diagrams/{id}/breakpoints`, `/probes` | Schlüssel sind eine Knoten-ID, `wire:<wire key>` oder `diagram:<tab>`. |

Ereignisse eines Durchlaufs nutzen den Socket des Editors, als `diagram/<id>/node`, `token`, `run`, `paused` und `values`.

## Knoten

| Knoten | Was er tut |
|---|---|
| `dia-const`, `dia-math`, `dia-compare`, `dia-logic` | Werte und Arithmetik. Rechenoperationen arbeiten bei Arrays Element für Element. |
| `dia-wait` | Wartet und gibt dann seinen Eingang weiter. |
| `dia-bundle`, `dia-field`, `dia-array` | Datensätze und Arrays. |
| `dia-while`, `dia-for` | Schleifen. Der Rumpf ist ein eigenes Diagramm, benannt nach seinem Tab. Mitgeführte Werte starten an einer Leitung oder bei Start values und kommen so heraus, wie sie im letzten Durchlauf waren. Eine for-Schleife nimmt eine Anzahl oder ein Array. Eine while-Schleife läuft mindestens einmal. |
| `dia-case` | Fallstruktur. Der Wert an `selector` wählt einen Rumpf, der läuft, und nur dieser Rumpf läuft. Ein Boolean wählt `true` oder `false`, eine Zahl wählt den Fall dieses Werts, wie auch immer sie geschrieben ist, und ein String oder ein Enum wählt den Fall mit diesem Namen. Die Fälle sind ein JSON-Objekt aus Fallname und Diagramm, und ein Wert, den kein Fall nennt, führt den Standardfall aus. Ohne Standardfall legt der Knoten einen Fehler auf seine Fehlerleitung, und das Deployment warnt, dass es keinen Standardfall gibt (ein Boolean mit beiden Fällen ist ausgenommen). Jeder Rumpf muss jedes Ergebnis unter demselben Namen ausgeben, und ein Rumpf, der das nicht tut, ist beim Deployment ein Problem. Der Ausgang `case` sagt, welcher Fall lief. |
| `dia-body-in`, `dia-body-out` | Die beiden Enden eines Rumpfs. `iter` ist die Nummer des Durchlaufs. `stop` beendet eine while-Schleife. Der Name eines mitgeführten Werts schickt ihn in die nächste Runde. |
| `dia-serial-open`, `dia-serial-read`, `dia-serial-write` | Eine serielle Schnittstelle. Lesevorgänge enden an einem Endezeichen oder nach einer Bytezahl. |
| `dia-instr-open`, `dia-instr-query`, `dia-scpi-parse` | Ein Prüfgerät, per Adresse. Siehe Messgeräte weiter unten. |
| `dia-parse-reading`, `dia-stable` | Ziehen eine Zahl und eine Einheit aus einer Zeile und sagen, ob die letzten Messwerte übereinstimmen. |
| `dia-log-text` | Hängt einen Datensatz als Zeile an eine Textdatei an, mit einer Zeitspalte. |
| `dia-daq-read` | Liest Samples aus einer Messdatenerfassungs-Task auf NI-Hardware über den gRPC Device Server von NI. Siehe Datenerfassung weiter unten. |
| `dia-mqtt-out` | Veröffentlicht seinen Wert über einen MQTT-Server, den die Flow-Datei konfiguriert, dieselbe Verbindung, die die MQTT-Knoten nutzen. Markieren Sie ihn als dauerhaft, und eine Nachricht, die der Broker verpasst, wird auf die Platte geschrieben und der Reihe nach gesendet, wenn der Broker wieder da ist, auch über einen Neustart hinweg. |
| `dia-postgres-out` | Schreibt einen Datensatz als eine Zeile einer Tabelle in PostgreSQL oder TimescaleDB, über den Server, den die Flow-Datei konfiguriert, dieselbe Verbindung, die der postgres-Knoten nutzt. Markieren Sie ihn als dauerhaft, und eine Zeile, die die Datenbank verpasst, bleibt auf der Platte und wird der Reihe nach geschrieben, wenn sie wieder da ist. Siehe Eine Datenbank, die ausfällt weiter unten. |
| `dia-log-tdms` | Hängt einen Datensatz an eine TDMS-Datei an, ein Kanal pro Feld. Siehe weiter unten. |
| `dia-control`, `dia-indicator`, `dia-chart` | Das Panel. |
| `dia-stats` | Mittelwert, Effektivwert, Minimum, Maximum und Standardabweichung eines Arrays. Die Standardabweichung teilt durch n minus eins und braucht daher zwei Messwerte. |
| `dia-integral` | Die Fläche unter einem Array nach der Trapezregel, als eine Zahl oder als laufende Fläche an jedem Sample. |
| `dia-derivative` | Die Steigung an jedem Sample eines Arrays. |
| `dia-filter` | Ein Butterworth-Tiefpass, -Hochpass, -Bandpass oder -Bandsperre der Ordnung 1 bis 10 mit einer Grenzfrequenz in Hertz. |

### Filter

Der filter-Node ist ein Butterworth-Filter: flach im Durchlassbereich, ohne Welligkeit und bei der Grenzfrequenz 3 dB tiefer. Sein Entwurf geht vom analogen Filter und der bilinearen Transformation aus. Die Grenzfrequenz wird vorverzerrt, sodass der 3-dB-Punkt genau auf der eingegebenen Frequenz liegt. Er läuft als Kette von Abschnitten zweiter Ordnung, sodass eine hohe Ordnung genau bleibt. Ein Bandpass oder eine Bandsperre der Ordnung n hat 2n Pole. Die Grenzfrequenz liegt über null und unter der halben Abtastrate. Ein Entwurf, der sich nicht bauen lässt, steht vor dem Lauf in der Problemliste. Die Abtastrate ist eine Eigenschaft oder ein Eingang, der sie übersteuert. Der Filter behält sein Gedächtnis von Aufruf zu Aufruf innerhalb eines Laufs. Ein Array, das eine Schleife in Stücke schneidet, kommt deshalb heraus, als wäre es im Ganzen gefiltert worden. Jeder neue Lauf beginnt aus der Ruhe.

Er ist kein linearphasiger Filter und verzögert deshalb verschiedene Frequenzen unterschiedlich stark. Er hat keinen nullphasigen Modus, der vorwärts und rückwärts filtert. Wählen Sie einen anderen Filter, wenn das Timing zwischen zwei Signalen übereinstimmen muss. Integral und Ableitung nehmen die Zeit zwischen Abtastwerten aus einem `dt`-Eingang in Sekunden oder einem `rate`-Eingang in Hertz. Die Eigenschaft Samples per second ist die dritte Quelle.

### Protokoll in TDMS

`dia-log-tdms` schreibt die Messungen eines Prüfstands in eine TDMS-Datei, ein Format, das Werkzeuge der Messdatenerfassung und -analyse öffnen. Legen Sie einen Datensatz an `row`. Jedes Feld des Datensatzes ist ein Kanal in einer Gruppe. Ein Datensatz aus `pressure`, `ok` und `operator` ergibt drei Kanäle. Eine Zahl wird als 64-Bit-Float gespeichert, wahr oder falsch als Bool und alles andere als Text. Ein Feld mit einer Zahlenliste fügt die ganze Liste hinzu, sodass ein Block Abtastwerte hineingeht. Einstellungen:

| Einstellung | Bedeutung |
|---|---|
| `path` | Die Datei. An eine vorhandene Datei wird angehängt, sodass Ausführung nach Ausführung eine einzige Datei aufbaut. |
| `group` | Die Gruppe, in die die Kanäle kommen. |
| `columns` | Die zu protokollierenden Felder, der Reihe nach. Leer protokolliert jedes Feld, nach Namen. |
| `properties` | Ein JSON-Objekt mit Eigenschaften für die Datei, etwa `{"title": "bench 4", "station": 4}`, geschrieben beim Start der Ausführung. |
| `sync` | Standardmäßig an: Jede Zeile erreicht die Platte, bevor der Knoten fertig ist. |

Jede Zeile ist ein Segment, in einem Stück geschrieben. Fällt mitten in einer der Strom aus, zeigt die Datei, wo sie abgeschnitten wurde. Ein Leser liefert alle Zeilen davor, und der nächste Lauf repariert das Dateiende und macht weiter. Der Typ eines Feldes wird von der ersten Zeile eines Laufs festgelegt. Eine spätere Zeile, die nicht passt, etwa Text in einer Zahlenspalte, geht als fehlerhafte Eingabe auf die Fehlerleitung. Die Datei bleibt, wie sie war. Eine fehlende Zahl wird als Not-a-Number geschrieben.

Zum Öffnen der Datei genügt jeder TDMS-Leser. Die Bibliothek unterstützt Kanaleigenschaften wie `unit_string` und die Wellenform-Eigenschaften `wf_start_time`, `wf_increment` und `wf_samples`. Der Node lässt sie ungesetzt.

Der Leser akzeptiert:

- Little-Endian- und Big-Endian-Segmente
- verschachtelte und zusammenhängende Daten
- Metadaten, die in einem Segment fehlen, wenn sie sich nicht geändert haben, und eine neue Objektliste
- 8-, 16-, 32- und 64-Bit-Ganzzahlen, 32- und 64-Bit-Gleitkommazahlen, Bools, Text und Zeitstempel

Diese lehnt er namentlich ab, ohne die Datei halb zu lesen:

- Rohdaten, die ein Messwerterfassungstreiber geschrieben hat
- skalierte oder komprimierte Daten
- Gleitkommazahlen erweiterter Genauigkeit
- Festkomma- und komplexe Zahlen

Der Schreiber schreibt zusammenhängende Little-Endian-Daten und dieselben Typen.

### Die Fehlerleitung

Nodes, die mit der Außenwelt sprechen, haben `err` ein und `err` aus. Ein Fehler ist ein Datensatz: ein Flag, ein numerischer Code, der Quelltext und der Node, von dem er kam. Ein Node mit eingehendem Fehler tut nichts und reicht den Fehler weiter. Ein einziger Fehler am Anfang einer Kette überspringt deshalb alles danach und erscheint einmal am Ende. Legen Sie einen Fehler an den `err`-Rumpfausgang einer Schleife, und die Schleife hält daran an. Der Fehler erscheint am Fehlerausgang der Schleife. Eine Fehleranzeige im Panel wird bei einem Fehler rot und löscht sich, wenn der nächste Wert ohne Fehler eintrifft.

### Ein Ziel, das ausfällt

Ein dauerhafter `dia-mqtt-out` sendet direkt an den Broker, solange er antwortet. Wird der Broker still, schreibt Flow die Nachricht in seinen dauerhaften Speicher, bevor der Node fertig ist. Eine Pumpe liefert die Warteschlange dann, älteste zuerst, sobald die Verbindung zurück ist. Alles, was hineinkommt, während andere warten, reiht sich hinter ihnen ein, sodass nichts überholt. Die Zustellung aus der Warteschlange ist at-least-once. Eine Nachricht, deren Senden abgelaufen ist, bevor der Client die verlorene Verbindung bemerkte, kann beim erneuten Verbinden trotzdem ankommen. Sie kann also doppelt ankommen. Die Warteschlange liegt im selben Speicher und unter demselben Plattenkontingent wie eine dauerhafte Leitung. Sie leert sich nach einem Neustart ohne Lauf und ohne Browser. Ohne dauerhaft ist eine Nachricht, die der Broker verpasst, ein Fehler auf der Fehlerleitung.

### Eine Datenbank, die ausfällt

`dia-postgres-out` schreibt jeden Datensatz, den er bekommt, als eine Zeile in die Tabelle, die Sie über einen `hotloop-flow-postgres`-Server nennen. Die Felder des Datensatzes gehen in die Spalten gleichen Namens. Ein Datensatz mit `n` und `sensor` füllt die Spalten `n` und `sensor`. Listen Sie die Spalten, durch Kommas getrennt, um nur einige zu schreiben oder ihre Reihenfolge festzulegen. Lassen Sie die Liste leer, verwendet der Node die Felder des Datensatzes. Der Node läuft bei jedem Durchgang einer Schleife einmal, sodass eine Schleife pro Durchgang eine Zeile schreibt. Eine Tabelle oder Spalte, die kein schlichter Name ist, ist beim Deploy ein Problem. Keine verirrte Anweisung erreicht einen Lauf. Eine ganze Zahl geht gleichermaßen in eine Integer-, Float- oder Numeric-Spalte. Ein Datensatz oder Array geht unverändert hinein, was eine json- oder jsonb-Spalte annimmt.

Nennen Sie eine **Zeitspalte**, und jede Zeile bekommt die Zeit, zu der sie am Node ankam. Das ist die Zeit, zu der der Messwert entstand, nicht die, zu der er geschrieben wurde. Eine Zeile, die fünf Minuten auf der Platte wartete, trägt trotzdem die Minute ihrer Entstehung.

Ohne **Keep what the database misses** ist eine Zeile, die die Datenbank nicht annimmt, ein Fehler auf der Fehlerleitung des Nodes. Mit der Option geht die Zeile direkt hinein, solange die Datenbank antwortet. Wird die Datenbank still, schreibt Flow die Zeile in seinen dauerhaften Speicher, bevor der Node fertig ist. Die `sent`-Ausgabe des Nodes sagt `false`. Die Zeilen warten auf der Platte und überstehen einen Neustart. Sie werden der Reihe nach geschrieben, sobald die Datenbank zurück ist, und nichts, was später hineinkommt, überholt sie. Ein Rückstau wird mit vielen Zeilen pro Anweisung geschrieben, bis zu 256. Ein Rückstau, der sich aufbaute, während die Datenbank weg war, holt in Sekunden auf und nicht mit einem Roundtrip pro Zeile. Der Test lässt 30,000 Zeilen auf der Platte warten, die Menge von fünf Minuten bei 100 pro Sekunde. Alle werden innerhalb von Sekunden nach der Rückkehr der Datenbank der Reihe nach geschrieben.

Die Zustellung von der Platte ist at-least-once. Eine Zeile, deren Insert gesendet wurde, als die Verbindung abriss, kann mit verlorener Antwort committet worden sein. Sie wird erneut gesendet, sodass sie zweimal geschrieben werden kann, höchstens einen Stapel lang. Um nur eine Kopie zu behalten, geben Sie der Tabelle einen eindeutigen Schlüssel und wählen Sie **Skip** für On conflict. Die Datenbank verwirft dann die zweite.

Die Datenbank lehnt manche Zeilen wegen ihres Inhalts ab. Beispiele sind ein Wert, der für seine Spalte zu groß ist, oder ein bereits vorhandener Schlüssel bei On conflict auf Error. Diese Zeilen würden jedes Mal abgelehnt. Flow lässt sie mit einem Audit-Ereignis `diagram.row_rejected` gehen, das die Zeile trägt, und schreibt die Zeilen dahinter. Eine fehlerhafte Zeile stoppt das Log also nie. Eine ausgefallene Datenbank, eine noch nicht vorhandene Tabelle und ein falsches Passwort sind anders, denn diese Zeilen warten.

### Messgeräte

`dia-instr-open` nimmt eine Adresse. Nutzen Sie `10.0.0.5:5025` für ein LAN-Gerät auf einem Raw-Socket, `serial:///dev/ttyUSB0?baud=19200&data=8&parity=E&stop=1` für ein serielles oder ein bloßes `/dev/ttyUSB0` oder `COM3` für 9600 8N1. Der Lauf schließt die Sitzung, wenn er endet. Reißt die Verbindung ab, öffnet die nächste Abfrage sie erneut, und der Abriss wird an der Sitzung gezählt.

`dia-instr-query` schreibt einen Befehl und das Abschlusszeichen und liest dann die Antwort. Wählen Sie Text (eine Zeile, aus `reply`), none (ein einfaches Schreiben) oder Block. Block liest einen binären `#41024...`-Block und gibt die Abtastwerte aus `samples` als Array aus, als int8, uint8, int16, uint16, int32, float32 oder float64, Big oder Little Endian. Ein unbestimmter `#0`-Block endet am ersten Zeilenende. Eine Antwort, die nicht rechtzeitig kommt, ist ein Timeout auf der Fehlerleitung mit der Adresse.

`dia-scpi-parse` liest eine Textantwort als Liste von Zahlen, als eine Zahl, als Identität oder als Statusbyte. Eine Identität (`*IDN?`) wird zu Hersteller, Modell, Seriennummer und Firmware, ein Statusbyte (`*STB?` oder `*ESR?`) zu den Namen seiner gesetzten Bits.

### Seriell

Ein Port, der verschwindet, ist ein Fehler auf der Fehlerleitung des Lesens, wie bei einem gezogenen Kabel oder abgezogenen Adapter. Das nächste Lesen versucht, ihn einmal pro Sekunde erneut zu öffnen, und zählt den Verlust und die Rückkehr. Unter Linux ist die Flusskontrolle eines Ports none, Hardware (RTS und CTS) oder Software (XON und XOFF). Sie wird am Terminal selbst eingestellt. Ein Pseudoterminal zeigt, dass die Einstellung ankommt.

### Datenerfassung

`dia-daq-read` liest einen Task von NI-Hardware, etwa einem CompactDAQ-Chassis, über NIs eigenen offenen gRPC Device Server. Flow spricht mit diesem Server über das Netzwerk, sodass die Hardware an einer anderen Maschine hängen kann. Flow braucht keinen NI-Treiber und keine eigene Herstellerbibliothek und bleibt eine einzige statische Binärdatei.

**Auf der Maschine, an der die Hardware hängt**, installieren Sie NIs DAQmx-Treiber und NIs gRPC Device Server (https://github.com/ni/grpc-device, MIT-lizenziert). Der Server lauscht nur auf dieser Maschine (`localhost`, Port 31763), bis seine Konfigurationsdatei etwas anderes sagt. Um ihn von Flow auf einer anderen Maschine zu erreichen, setzen Sie `address` in seiner `server_config.json` auf `[::]` oder die gewünschte Schnittstelle. Schalten Sie TLS ein, indem Sie `server_cert` und `server_key` setzen, für gegenseitiges TLS zusätzlich `root_cert`. Legen Sie die Dateien in den Ordner `certs` neben der Konfiguration. NIs README nennt die Einzelheiten für Ihre Version. Schließen Sie den ungesicherten Standardport des Servers in einem Anlagennetz, denn wer ihn erreicht, kann die Hardware bedienen.

**Im Knoten** stellen Sie ein:

* `address` auf `host:port` des Servers.
* `tls` auf einen von drei Werten:
  * `off`, nur für einen Server auf derselben Maschine.
  * `on`, wobei Flow das Zertifikat des Servers gegen `caFile` prüft, oder gegen die Zertifizierungsstellen des Systems, wenn das leer ist.
  * `mutual`, wobei Flow zusätzlich `certFile` und `keyFile` vorlegt, die der Server gegen sein `root_cert` prüft.
* `serverName` ist der Name, nach dem im Zertifikat des Servers gesucht wird, wenn er nicht der Host in `address` ist.
* `device` und `channels`, um die Hardware zu benennen, etwa `cDAQ1Mod1` und `ai0:3`, oder eine Liste wie `ai0, ai2`. `kind` ist `voltage`, `current` oder `thermocouple`, mit `min` und `max` für den erwarteten Bereich und `terminal` für die Verdrahtung. Thermoelemente nehmen einen `tcType` und eine `unit` und nutzen die Vergleichsstellenkompensation des Moduls selbst.
* `mode`, `rate` und `samples`. Der endliche Modus nimmt bei jedem Aufruf eine Erfassung von `samples` pro Kanal mit `rate` auf und startet sie jedes Mal neu. Der kontinuierliche Modus startet den Task beim ersten Aufruf. Jeder Aufruf liest dann die nächsten `samples`, sodass ein Node im Rumpf einer Schleife einen Stream Block für Block liest. `trigger` startet den Task an einer digitalen Flanke an einem Anschluss wie `/cDAQ1/PFI0`.

`y` ist ein Array von Abtastwerten für einen Kanal oder ein Array von Arrays, eines pro Kanal in der genannten Reihenfolge. `dt` sind die Sekunden zwischen den Abtastwerten, eins durch die Rate. Die Länge eines Blocks in Sekunden ist seine Abtastzahl mal `dt`. So decken 1,000 Abtastwerte bei 1,000 Abtastwerten pro Sekunde 1.000 s ab. Die Uhr des Geräts selbst gibt den Abtastwerten ihre Zeit, wie immer. Flow bewegt nur die Daten. Eine Ablehnung durch den Server oder den Treiber kommt auf `err` mit dem Code und Text des Treibers. Ein Server, der innerhalb von `callTimeoutSec` nicht antwortet, ist ein Timeout. Der Task lebt für den Lauf. Der Server räumt ihn am Ende des Laufs ab, sodass die Hardware wieder frei ist.

Analoger Spannungseingang, analoger Stromeingang und Thermoelement-Temperatureingang funktionieren, endlich oder kontinuierlich, mit einem Abtasttakt und einem optionalen digitalen Starttrigger.

Der Knoten ist gegen einen Ersatzserver gelaufen, der dieselben Aufrufe spricht und mit einer Sinuswelle antwortet, und auf echter Hardware (2026-11-17).

## Das Panel

`/panel/<diagram id>` auf einer Runtime öffnet eine Seite mit den Bedienelementen, Anzeigen und Diagrammen des Diagramms. Sie meldet sich genauso an wie der Editor. Sie ist für den Daumen gebaut: Nichts darauf ist kleiner als ein Finger. Ein Chart behält seine letzten 1,024 Punkte, solange Sie das nicht ändern, und sagt, wie viele es abgegeben hat. Ein Graph ersetzt seine Daten mit jedem Array. Ein XY-Chart trägt x gegen y auf und behält ebenfalls einen Verlauf. Ein Intensitäts-Chart nimmt ein Raster, ein Array gleich langer Zahlenzeilen, bis zu 512 mal 512. Es zeichnet jeden Wert als Farbe vom kleinsten bis zum größten. Jedes neue Raster ersetzt das Bild. Ein flaches Array oder ein unregelmäßiges Raster ist ein Fehler auf der Fehlerleitung des Nodes.

Mehrere Personen können eine Ausführung beobachten. Das Setzen eines Bedienelements im Browser braucht `diagram.run`, wird auf dem Server geprüft und ins Audit-Protokoll geschrieben.

## Bedienelemente

Ein `dia-control` hat eine **kind** (was es hält) und eine **look** (wie das Panel es zeichnet). Der Server prüft jeden Wert gegen die kind, gleich welche look gilt. Ein Skript, das `PUT /diagrams/{id}/controls/{node}` aufruft, unterliegt daher denselben Regeln wie ein Finger. Was ein Bediener einstellt, steht im Panel, sobald das Diagramm deployt ist, vor dem ersten Lauf. Der Control-Node übergibt dem Diagramm diesen Wert bei jedem Lauf.

| Art | Aussehen | Was das Diagramm liest |
|---|---|---|
| `number` | `entry` (getippt), `spin` (getippt, mit einer Minus- und einer Plus-Taste, die in Schritten von `step` gehen und am Bereichsende anhalten), `slider`, `knob` | eine Zahl, auf `min` und `max` begrenzt, wenn sie gesetzt sind |
| `bool` | `switch`, `button` (ein Druck setzt ihn auf true, und `latch` setzt ihn zurück, wenn das Diagramm ihn liest), `led` (eine LED, die man drückt) | wahr oder falsch |
| `string` | ein Textfeld | Text |
| `enum` | ein Dropdown aus `options` | eine der Optionen |
| `array` | eine Liste, der der Bediener Einträge hinzufügt und aus der er sie entfernt | eine Liste aus Zahlen, Schaltern oder Text, je nach `elem`; `min` und `max` begrenzen jede Zahl, und `maxlen` begrenzt die Länge |
| `record` | ein Eingabefeld pro Feld | ein Objekt mit genau den `fields` (`rate:number, on:bool, note:string`), jedes Feld immer vorhanden |

Ein Schieberegler und ein Drehknopf brauchen einen kleinsten und einen größten Wert. Ein Drehknopf ohne beide ist eine Warnung beim Deploy und wird als Tipp-Eingabe gezeichnet, bis er sie hat (ein Schieberegler tat das schon). Der Drehknopf ist ein Rad, das 270 Grad überstreicht: Ziehen Sie mit Maus oder Finger herum, drücken Sie darauf, um ihn dorthin zu setzen, oder nutzen Sie die Pfeiltasten (ein `step`), Bild auf und Bild ab (zehn Schritte), Pos1 und Ende. Er schreibt, wenn Sie loslassen. Der Startwert eines Arrays ist JSON (`[1, 2, 3]`) oder eine einfache Komma-Liste (`1, 2, 3`), und der Startwert eines Datensatzes ist ein JSON-Objekt (`{"rate": 3}`); ein ausgelassenes Feld startet leer. Ein Datensatz ohne Felder, ein unbekannter Feldname oder ein nicht passender Startwert ist beim Deploy ein Problem.

Jede Schaltfläche, Eingabe, jeder Schalter und jedes Rad im Panel ist in beiden Richtungen mindestens 44 Pixel groß. Die Seite scrollt auf einem Handy mit 390 Pixeln nicht seitwärts.

Ein Bedienelement wird geschrieben, wenn es geändert wird. Das Diagramm liest es, wenn der Control-Node läuft; kein Bedienelement startet einen Lauf oder löst von sich aus einen Node aus, wenn es sich ändert.

## Was das nicht ist

Ein Diagramm läuft in einem Go-Prozess auf einem Allzweck-Betriebssystem. Garbage Collection und Scheduler können einen Node um Millisekunden verzögern, sodass ein Node keine Frist zusagen kann. Arbeit, die eine einhalten muss, gehört in eine SPS oder eine dafür gebaute Runtime. Die Uhr des Geräts selbst gibt den Abtastwerten eines Messwerterfassungsgeräts ihre Zeit, und Flow bewegt nur die Daten.

## Tests eines Diagramms

Eine Flow-Testdatei kann neben den Nachrichtentests einen Test eines Diagramms enthalten. Er setzt die Bedienelemente des Diagramms, führt es einmal mit der echten Diagramm-Engine aus und sagt, was seine Anzeigen enthalten:

```yaml
tests:
  - name: weighs and flags a heavy load
    diagram:
      name: Scale logger          # the diagram's name or id
      controls: {Limit: 10}       # by label or id, checked like an operator's entry
      expect:
        Weight: 12.5              # a number matches to within a millionth
        Heavy: true
        Reading: {min: 12, max: 13}
```

Ein Bedienelement, das das Diagramm nicht hat, ein Wert, den es ablehnt, eine Anzeige, die keine ist, ein Name, den zwei Dinge teilen, und ein Diagramm, das nicht laufen kann, sind Fehler mit Begründung. Ein Diagrammtest lehnt einen Node ab, der über den Test hinausreichen würde, weil es dafür keinen Ersatz gibt. Das betrifft einen seriellen Port, ein Messgerät, ein Messwerterfassungsgerät, MQTT out, einen HotLoop-Schreibzugriff und eine Logdatei.

## Die Fehlerliste in CI/CD

`hotloop-flow test` und das Deploy-Gate führen die Prüfung des Editors für jedes Diagramm in der Flow-Datei aus. Ein Diagramm, das nicht laufen kann, wird als `--- DIAGRAM: <diagram>: <node> input <port>: <reason>` aufgeführt und lässt die Datei durchfallen, auch wenn jeder Test besteht. Der JUnit-Bericht führt jedes als Fehler vom Typ `diagram`. Eine Warnung, etwa eine Case-Struktur ohne Default, wird aufgeführt, und die Datei besteht trotzdem.

## Wellenformen

Eine Wellenform ist ein Block gleichmäßig verteilter Abtastwerte, der weiß, wann er begann und wie weit sie auseinanderliegen, als Datensatz auf der Leitung: `{"type": "waveform", "t0": "2026-11-14T12:00:00Z", "dt": 0.001, "y": [...], "attrs": {"unit_string": "V"}}`. `dia-wave` baut eine aus einem Array, wobei es den Schritt aus `dt`, sonst `rate`, sonst seiner Einstellung nimmt und den Start aus `t0`, sonst dem Moment, in dem es läuft. `dia-wave-parts` zerlegt eine, einschließlich der Spanne, die sie abdeckt. Eine Wellenform hält höchstens `maxSamples` Abtastwerte (standardmäßig 1,048,576), und der Rest wird abgeschnitten und bei `dropped` gezählt. Die Analyse-Nodes akzeptieren eine Wellenform dort, wo sie ein Array nehmen, und nutzen deren Schritt. `dia-log-tdms` schreibt eine Wellenformspalte als Kanal mit `wf_start_time`, `wf_increment`, `wf_samples` und den Attributen als Kanaleigenschaften.

## Unterdiagramme

`dia-sub` ist ein Diagramm, das als Node verwendet wird. Seine Ein- und Ausgänge sind der Konnektor. Jeder Eingang ist ein `dia-body-in` dieses Namens in seinem Rumpf, und jeder Ausgang ein `dia-body-out`. Ein Eingang ist erforderlich, es sei denn, sein Name endet auf `?` (optional) oder `~` (empfohlen: Er läuft auch ohne, und das Deploy warnt, wenn er nicht verdrahtet ist). Wählen Sie Nodes aus und machen Sie daraus ein Unterdiagramm (`POST /diagrams/{id}/sub`). Die Nodes wandern in einen neuen Rumpf-Tab, und ein `dia-sub` nimmt ihren Platz ein. Der Konnektor ergibt sich aus den Leitungen, die die Kante der Auswahl kreuzen: ein Eingang für jeden Quellausgang, der die Auswahl speist, und ein Ausgang für jeden ausgewählten Ausgang, der die Nodes außerhalb speist. Die Leitungen außerhalb werden wieder verbunden, sodass ein Lauf dieselben Antworten gibt wie zuvor.

## Gemeinsame Datensatztypen

Ein Datensatztyp wird einmal benannt, in den Einstellungen eines Diagramm-Tabs unter `types`. Jedes `dia-bundle` oder `dia-field`, das `shape` auf seinen Namen setzt, wird gegen diese eine Definition geprüft:

```json
{"types": {"Reading": {"fields": {"pressure": "number", "ok": "boolean", "state": {"enum": ["idle", "run"]}}}}}
```

Ein Feld ist `number`, `integer`, `boolean`, `string`, `timestamp`, `array`, `waveform`, `record:Name` (ein anderer gemeinsamer Typ) oder ein Enum. Benennen Sie ein Feld in der Definition um, und jedes Bundle, das noch den alten Namen nutzt, ist beim nächsten Deploy ein Problem. Es erscheint in derselben Fehlerliste wie ein nicht verdrahteter Eingang und nennt den Node und das Feld. Ein Bundle hält jeden Wert beim Lauf an die Art seines Feldes. Die Fehlerleitung trägt einen Wert, der nicht passt. `Set.Schema` gibt denselben Typ als JSON Schema aus, das prüfen typisierte Leitungen.

## Rotation und Aufbewahrung

`dia-log-text` und `dia-log-tdms` beginnen eine neue Datei, wenn die aktive `rotateMB` Megabyte oder `rotateHours` Stunden erreicht. Sie behalten die neuesten `keep` fertigen Dateien. Die fertige Datei erhält den Namen des Logs mit der Zeit des Schließens vor der Endung (`bench.csv` wird zu `bench-20261114T120000Z.csv`). Das Log geht in `bench.csv` weiter, mit neuer Kopfzeile oder bei TDMS mit erneut geschriebenen Dateieigenschaften. Die Aufbewahrung löscht nur Dateien, die zu diesem Muster passen. Das aktive Log und jede Datei, die nur daneben liegt, bleiben. Das Alter zählt ab dem ersten Schreiben eines Laufs in die Datei. Das Text-Log öffnet sich in einer Tabellenkalkulation, und das TDMS-Log ist das Binärformat für große Daten.

## Eine Fallstruktur bearbeiten und ein Diagramm auswählen

Die Fälle einer Case-Struktur sind Zeilen aus einem Fallnamen und einer Diagrammauswahl. Eine zweite Auswahl setzt den Standardfall. Auch die Eigenschaft, die das Diagramm benennt, das eine Schleife oder ein Unterdiagramm ausführt, ist eine Auswahl. Die Auswahlen listen die FlowLab-Diagramme der Flow-Datei und speichern die ID des Tabs. Ein von Hand geschriebener Name in einer älteren Flow-Datei wird als dieser Tab angezeigt und als seine ID gespeichert. Die Runtime liest beides gleich. Die gespeicherten Werte sind dasselbe JSON wie zuvor (`cases` ist ein Objekt von Fallname zu Diagramm). Eine im Dialog bearbeitete Flow-Datei und eine von Hand bearbeitete sind daher dieselbe Datei.

## Ein Unterdiagramm an Ort und Stelle öffnen

Ein Unterdiagramm-Node hat ein kleines Kästchen an seiner oberen rechten Ecke. Drücken Sie es, oder wählen Sie den Node und drücken Sie in der Diagrammleiste **Open in place**, und der Node wird dort geöffnet gezeichnet, wo er war: ein Rahmen mit dem Namen des Unterdiagramms, seinem Konnektor an den beiden Kanten benannt (die Eingänge links, die Ausgänge rechts, mit den Ports `after` und `done` und der Fehlerleitung wie bei jedem Node), und darin die Nodes und Leitungen seines Rumpfs. Nichts öffnet sich in einem zweiten Fenster, und der Tab, auf dem Sie sind, ändert sich nicht. Leitungen, die zum Node führten, führen zum Konnektor des Rahmens. Eine feine gestrichelte Linie läuft von jedem Konnektornamen zum body-in- oder body-out-Node dieses Namens. Das Kästchen in der Titelleiste des Rahmens (oder **Close in place**) schließt ihn wieder.

Was im Rahmen gezeichnet wird, sind die eigenen Nodes des Rumpfs, keine Kopie. Wählen Sie einen aus, ziehen Sie ihn, doppelklicken Sie für seine Eigenschaften, ändern Sie seinen Wert oder löschen Sie ihn. Das bearbeitet den Rumpf als einen rückgängig zu machenden Schritt. Ein Deploy speichert ihn. Den Rahmen an seiner Titelleiste zu verschieben, verschiebt den Unterdiagramm-Node, und der Rumpf geht mit. Eine Leitung verbindet zwei Nodes eines Diagramms. Eine Leitung von einem Node außerhalb zu einem Node innen wird mit Worten abgelehnt. Verdrahten Sie zum Konnektor am Rahmen. Zoom, Verschieben, Einpassen und Rahmenauswahl funktionieren wie überall sonst.

Welche Unterdiagramme offen sind, ist Ihre Art, das Diagramm zu betrachten. Es steht nicht in der Flow-Datei und ist kein Rückgängig-Schritt. Ein Neuladen schließt alle, sodass das Öffnen eines nie ändert, was ein Deploy sendet. Ein Unterdiagramm in einem offenen hat sein eigenes Kästchen und kann ebenfalls geöffnet werden, drei Ebenen tief. Ein Rumpf, der schon irgendwo offen ist, wird nicht ein zweites Mal geöffnet, und ein Unterdiagramm, dessen Rumpf zu einem bereits offenen Diagramm zurückführt, wird geschlossen gezeichnet, sodass ein Diagramm, das sich selbst enthält, den Editor nicht in eine Schleife schicken kann. Ein Rumpf, der von nichts oder von einem Namen benannt wird, den zwei Diagramme teilen, hat kein Kästchen, weil die Runtime ihn nicht findet. Schleifen und Case-Strukturen besitzen ebenfalls Rümpfe und lassen sich noch nicht an Ort und Stelle öffnen.

## Ein Unterdiagramm im Editor erstellen

Mit ausgewählten Knoten in einem Diagramm fragt **Auswahl in Unterdiagramm** in der Leiste nach einem Namen, ruft `POST /diagrams/{id}/sub` mit der Flow-Datei auf, die der Editor hält, und lädt die Antwort als eine rückgängig zu machende Änderung: Die Knoten wandern in einen eigenen Tab, und ein Unterdiagramm-Knoten nimmt ihren Platz ein, mit Eingängen und Ausgängen, die aus den Leitungen abgeleitet werden, die die Auswahl kreuzen. Nichts wird gespeichert, bis bereitgestellt wird.

## Eine Ausführung wiedergeben

Highlight execution verlangsamt einen Lauf, während er läuft. **Replay last run** unten an der Zeichenfläche spielt einen beendeten Lauf aus dem ab, was er aufgezeichnet hat, sodass Sie ihm nachträglich folgen können. Es lässt die Leitungen aufleuchten und markiert die Nodes, wie es der Live-Lauf tat, ein Ereignis nach dem anderen, in der gewählten Geschwindigkeit (Slow, Normal, Fast oder Very fast), und am Ende zeigt die Zeichenfläche, was der Lauf hinterlassen hat. **Stop replay** beendet es vorzeitig. Es ändert nichts in der Runtime und startet nichts. Die Schaltfläche ist aus, solange ein Lauf läuft, und eine Wiedergabe endet, wenn Sie zu einem anderen Tab wechseln.

Jeder Lauf zeichnet Start und Ende seiner Nodes und jeden Wert auf, der eine Leitung kreuzte, bis zu 20,000 Ereignisse. Ein längerer Lauf behält seine ersten 20,000, sagt es bei der Wiedergabe, und die Wiedergabe zeigt diesen Anfang, denn eine Wiedergabe, die mittendrin begänne, hätte nichts, woraus sie starten könnte. Werte werden als die kurzen Vorschauen aufbewahrt, die die Leitungen zeigen. Ein Array aus Tausenden Abtastwerten ist seine Länge und seine ersten Werte. Die Aufzeichnung ist die des letzten Laufs, und ein neuer Lauf ersetzt sie; sie wird über einen Neustart nicht gespeichert. `GET /diagrams/{id}/trace` ist dieselbe Aufzeichnung für ein Skript.

## Aufgeräumtes Layout

**Tidy layout** in der Tab-Leiste ordnet die sichtbaren Nodes so, dass sich die Daten von links nach rechts lesen. Keine Leitung läuft durch einen Node. Die Spalte eines Nodes ist die längste Kette von Leitungen, die zu ihm führt. Eine Leitung, die Spalten überspringt, bekommt eine Bahn durch sie, die Nodes einer Spalte werden so geordnet, dass die Kreuzungen sich entwirren, und dann wird jede lange Leitung entlang der Kurve, mit der sie tatsächlich gezeichnet wird, gegen die Nodes der Spalten geprüft, die sie kreuzt, und ein im Weg stehender Node wird beiseitegeschoben. Der Block behält seine obere linke Ecke, und das Ganze ist eine einzige rückgängig zu machende Änderung. Eine Schleife in der Verdrahtung lässt ihre schließende Leitung aus der Rangordnung heraus. Sie läuft rückwärts, statt das Layout in eine Schleife zu schicken.

## Leitungsnamen

Eine Leitung eines Diagramms wird in ihrer Mitte benannt, nach dem Ausgang, aus dem sie kommt (`sum`, `result`, `iterations`). Ihr Typ steht neben dem Namen, wenn eines der Enden einen deklariert. Fährt man über die Leitung, zeigt sie weiterhin den letzten Wert, den sie trug.

## Zoom

Die Zeichenfläche zoomt von 5 Prozent bis 400 Prozent um den Zeiger. Ihren Zoom liefert sie als `data-zoom` an der Zeichenfläche.

## Ein Panel-Objekt nach Namen setzen

`dia-panel-set` ändert eine Eigenschaft eines Bedienelements oder einer Anzeige, während das Diagramm läuft, über die Beschriftung des Objekts (oder seine ID). `visible` und `enabled` nehmen true oder false, `color` nimmt red, amber, green, blue, gray oder default, `label` nimmt Text, und `min` und `max` nehmen eine Zahl für ein Zahl-Bedienelement. Ein deaktiviertes Bedienelement lehnt ab, was ein Bediener einstellt, und ein verstecktes Objekt wird nicht gezeichnet. Das Panel, das ein Bediener offen hat, folgt. Ein Name, der auf kein Objekt oder auf mehr als eines passt, ist ein Problem beim Deploy, wenn er am Node getippt wird. Es ist ein Fehler auf der Leitung, wenn er hereinverdrahtet wird. Ein Lauf beginnt mit dem Panel, wie es entworfen wurde.

## Symbole

Jeder FlowLab-Node-Typ wird mit einem eigenen Symbol in der Mitte seines Körpers gezeichnet, neben seiner Textbeschriftung. Ein Plus steht für Mathematik, ein Sigma für Statistik, eine Sinuskurve für eine Wellenform und ein Stecker für einen seriellen Port. Es sind schlichte Striche, gezeichnet in `web/src/lib/symbols.ts`. Ein Test schlägt fehl, wenn ein Diagramm-Node-Typ ein Symbol nennt, das nicht gezeichnet ist.

## An Anlagen schreiben: Safe writes

Ein Diagramm steuert Anlagen auf eine einzige Weise: `dia-hotloop-write`. Er sendet seinen Wert an einen Tag in HotLoop (`device/tag`, am Node gesetzt oder hereinverdrahtet) über die Safe writes von HotLoop. Safe writes prüft in seiner eigenen Reihenfolge, dass Schreibzugriffe eingeschaltet sind, dass der Tag scharf ist und dass der Wert im Bereich liegt. Flow schreibt nie selbst auf eine Maschine. HotLoop protokolliert jeden Versuch, abgelehnt oder nicht, mit dem Grund `flow:<diagram>/<node id>`, sodass sein Audit-Trail das Diagramm und den Node nennt. Eine Ablehnung ist ein Fehler auf der Fehlerleitung des Nodes mit dem eigenen Grund des Gates (Code 5006). Ebenso ein nicht erreichbares HotLoop. In beiden Fällen findet das Schreiben nicht statt, und der Node verweigert das Deploy ohne ausgewähltes HotLoop. Die rohen seriellen und Instrument-Nodes sprechen mit Bench-Geräten (Messgeräte, Netzteile, Lasten). Die haben keinen Tag in HotLoop, also haben sie einen eigenen Schalter (unten).

## Der Schreibschalter für Messgeräte

Ein Gerät zu lesen ändert nichts und ist immer offen. Eines zu beschreiben kann etwas ändern: den Ausgang eines Netzteils, die Hochspannung eines Hipots, den Strom einer Last. Deshalb beginnt jedes Gerät mit **ausgeschalteten** Schreibzugriffen. Ein Schreibzugriff aus einem Diagramm wird abgelehnt, bis jemand mit der Berechtigung `instrument.write` die Schreibzugriffe dieses Geräts einschaltet. Das geschieht Gerät für Gerät.

- **Was als Schreiben zählt.** `dia-serial-write` ist immer ein Schreiben. `dia-instr-query` ist ein Lesen, wenn sein Befehl eine Abfrage ist, also jede SCPI-Anweisung darin mit `?` endet, wie `*IDN?` oder `MEAS:VOLT?;MEAS:CURR?`. Sonst ist es ein Schreiben, etwa `OUTP ON`, `VOLT 5`, `*RST` oder `VOLT 5;MEAS:VOLT?`. Ein hereinverdrahteter Befehl zählt als Schreiben.
- **Welches Gerät.** Das Gerät ist seine Adresse, `tcp://host:port` oder `serial:///dev/ttyUSB0`, ohne die seriellen Einstellungen. Ein auf zwei Arten geöffnetes Gerät ist daher ein Schalter.
- **Eine Ablehnung** ist ein Fehler auf der Fehlerleitung des Nodes (Code 5007), der sagt, dass Schreibzugriffe auf dieses Gerät ausgeschaltet sind. Das Gerät hört den Befehl nie.
- **Einschalten.** `PUT /instruments/writes` mit `{"instrument": "tcp://10.0.0.5:5025", "allowed": true, "note": "bench 2"}`, wofür `instrument.write` nötig ist (ein Admin hat es). Es wird in `instrument-writes.json` im Datenverzeichnis gehalten, sodass ein Neustart nichts ändert. `GET /instruments` listet jedes Gerät mit einem Schalter oder einem deployten Diagramm, das darauf schreiben würde. Es zeigt, wer den Schalter gesetzt hat und welche Diagramme und Nodes beteiligt sind.
- **Audit.** Jede Schalteränderung ist `instrument.switch`. Jeder Schreibzugriff eines Diagramms ist `instrument.write`, oder `instrument.refused`, wenn er abgelehnt wird. Jeder trägt das Diagramm, den Node, das Gerät und den Befehl.
- **Das Deploy sagt es.** Ein Node, der auf ein Gerät schreiben würde, ist ein Hinweis am Diagramm. Er erscheint in den **notes** der Leiste und in der Liste, die `hotloop-flow test` ausgibt. Der Hinweis nennt das Gerät und sagt, dass seine Schreibzugriffe aus sind, bis jemand sie einschaltet. Flow-Dateien, die nur lesen, bleiben unverändert.

## Ein LabVIEW-VI übernehmen

Importieren Sie ein `.vi` im Import-Dialog des Editors (oder `import_vi` über MCP, oder `POST /flows/import-vi`). FlowLab liest, was es kann, und listet, bevor etwas hinzugefügt wird, was es nicht übernimmt. Lesen Sie docs/labview-import.md: Es sagt genau, was übernommen wird und was nicht. Die Kurzfassung: Name, Beschreibung und Version des VI, die Namen des Frontpanels und die aufgerufenen VIs kommen als Hinweis auf einem eigenen Flow an. Die Leitungen und Primitive des Blockdiagramms nicht, sodass Sie das Diagramm mit diesen Namen daneben selbst zeichnen.
