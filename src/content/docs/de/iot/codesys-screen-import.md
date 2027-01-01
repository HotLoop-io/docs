---
title: "CODESYS-Bildschirmimport"
description: "CODESYS-Visualisierung aus der IDE exportieren und als HotLoop-Bildschirm auf SPS-Variablen importieren, nicht platzierbare Elemente zuerst."
---

:::note[Enthält auch, was noch kommt]
Diese Seite beschreibt auch einiges, das neuer ist als HotLoop core 4.33.1, die aktuelle Version. Manches davon steckt vielleicht noch nicht in Ihrer Installation. Die [Versionshinweise](/de/releases/) zeigen, was sich bewegt hat.
:::

Ihre Bediener kennen ihren CODESYS-Bildschirm schon, also kommt er mit. Exportieren Sie ihn aus der IDE und importieren Sie ihn in HotLoop. Er öffnet sich als HotLoop-Bildschirm auf den Variablen derselben SPS. Das ist der Weg weg von WebVisu. Die SPS führt ihr Programm weiter aus, während HotLoop es über den OPC-UA-Connector liest, und der Bildschirm gehört HotLoop. HotLoop for CODESYS betreibt den Edge, also ist das auch sein Import.

## Bildschirm exportieren, Datei importieren und lesen, was gefunden wurde, bevor etwas gespeichert wird

Wählen Sie in der CODESYS-IDE die Visualisierung im Projektbaum und nutzen Sie **Project, Export**. Das ist der native CODESYS-Export, eine `.export`-Datei. Lassen Sie **Export PLCopenXML** in Ruhe, denn diese Datei enthält keine Visualisierung. HotLoop sagt es Ihnen, wenn Sie sie wählen.

Wählen Sie auf dem Glass-Bildschirm **Import**, wählen Sie die `.export`-Datei und dann **Read the file**. Es zeigt Ihnen:

* die gefundene Visualisierung (bei einer Datei mit mehreren fragt es, welche),
* jedes Tag, das der Bildschirm liest und das diese Installation nicht hat. Die Variablen kommen als `plc/<GVL>.<variable>` an, ordnen Sie also das Gerät `plc` seinem HotLoop-Gerät zu, und jedes Tag zieht auf einmal um. Sie können die Tags auch einzeln zuordnen,
* **worth a look**: jedes Element, das es nicht auf den Bildschirm gebracht hat, mit dem Grund, bevor etwas gespeichert wird.

Nichts wird gespeichert, bevor nichts mehr im Weg ist. Der Import braucht `dashboards.write`. Eine Taste oder ein Sollwert auf einem Tag, das nicht beschreibbar ist, wird hier abgelehnt, wie bei einem Build. So hat der Bildschirm nie ein Bedienelement, das das Gate abweisen würde.

Über die API ist es `POST /api/dashboards/import`. Senden Sie `codesys` (den Text der Datei) anstelle von `file` und `visualization`, um eine von mehreren zu benennen:

```json
{"codesys": "<ExportFile>...", "visualization": "Overview", "dryRun": true,
 "remap": {"devices": {"plc": "line-3"}}}
```

Der Bericht hat die üblichen `problems`, `warnings` und `remapped`. Dazu kommt eine `conversion` mit `mapped` (jedes Element und was daraus wurde) und `unmapped` (jedes Element und warum nicht).

## Jedes Element behält seinen Platz, und das meiste der Toolbox kommt herüber

| CODESYS-Element | In HotLoop |
|---|---|
| Rechteck, abgerundetes Rechteck, Ellipse mit Text und einer Variablen (`Temperature: %2.1f C`) | eine Anzeige: das Tag der Variablen, der Text davor als Beschriftung, der Text danach als Einheit, die Dezimalstellen aus dem Format |
| Dasselbe mit Text und ohne Variable | eine Beschriftung |
| Lampe | eine Lampe, von der Variablen eingeschaltet und in der eigenen Farbe der Lampe gefärbt (Rot ist eine Störung, Gelb eine Warnung, Blau eine Information, alles andere eine Betriebslampe). `NOT x` liest das Tag andersherum |
| Zeigerinstrument, Potentiometer | eine Anzeige der Variablen. Ein Drehknopf, der einen Wert gesetzt hat, bekommt außerdem eine Sollwertkarte mit der Skala des Rads als Grenzen |
| Wippschalter, Kippschalter, Taster | eine Lampe, die den Zustand zeigt, und eine Tasterkarte: Ein und Aus für einen Schalter, der eine Wert für einen Tipp |
| Polygon, Polylinie und Formen ohne Text und ohne Variable (die Rohre, der Behälter, die Rahmen) | das Bild hinter den Symbolen, aus ihren Punkten und Farben gezeichnet |
| Gruppe | ihre Mitglieder, von der Ecke der Gruppe aus platziert |
| Die Variable **Invisible** eines Elements (`bInvisible`) oder die seiner Gruppe | eine `show`-Regel auf dem Symbol: Es wird nur gezeichnet, solange die Variable sagt, dass das Element sichtbar wäre (`NOT x` kehrt es um) |
| Die Variable **Toggle color** eines Elements | eine `colors`-Regel auf dem Symbol: Solange die Variable an ist, wird es im Ton gefärbt, der der eigenen Alarmfarbe des Elements am nächsten kommt (Rot ist `bad`, Gelb und Orange `warn`, Blau `info`, Grün `ok`; ein Element ohne eigene Alarmfarbe ist `bad`, wie der Standard-Alarmrahmen von CODESYS rot ist) |

Jedes Element behält seinen Pixelplatz. Die Seite ist die Symbolkarte, als ein skaliertes Bild gezeichnet. So behält der Bildschirm seine Form in jeder Größe und auf einem Handy.

## Was nicht herüberkommt, steht im Import, Zeile für Zeile

Nichts fällt stillschweigend weg. Der Import listet jedes davon mit seinem Grund, sodass Sie genau wissen, was Sie von Hand setzen:

* **Elemente ohne HotLoop-Symbol** werden mit ihrem Grund gelistet, Sie setzen also für jedes eine HotLoop-Karte. Das betrifft eine Kurve, eine Tabelle, einen Schieberegler, ein Bildelement und den Rest der Toolbox.
* **Eine Variable, die ein Ausdruck ist** (`Temp * 2`, `a AND b`, ein Array-Element). HotLoop zeigt ein Tag, legen Sie also ein Tag für den Ausdruck an und richten Sie eine Anzeige darauf.
* **Eine Variable für Unsichtbar oder Farbumschaltung an einer Form, die ins Hintergrundbild gezeichnet ist** (ein Rohr, ein Behälter, ein Rahmen). Das Bild ist ein einziges Bild, die Form bleibt also gezeichnet und behält ihre Farbe. Der Import sagt das mit der Variable.
* **Jede andere Einstellung, die ein SPS-Wert steuert**, wird gelistet. Das betrifft eine Farbvariable für Füllung, Rahmen oder Text, eine Bewegung, ein Blinken und eine Textliste. Das Symbol wird gezeichnet, wie es war, und die Regel wird gemeldet, wenn ihre Variable eine einfache ist.
* **Eine Bézierkurve** wird als gerade Linien zwischen ihren Punkten gezeichnet. Ein gedrehtes Element behält seinen Platz und wird ungedreht gezeichnet.
* **Die Seitengröße**, die der Export nicht enthält. Die Seite ist so groß wie das äußerste Element plus ein Rand.
* **Text über 40 Zeichen** wird gekürzt, und Zeigerinstrumente kommen als Zahlen an.

Die Textstile, Schriften und Farben des CODESYS-Stils sind die von HotLoop: Der Bildschirm folgt dem Theme von HotLoop.

## Wie es die Datei liest, damit kein Bildschirm als vollständig importiert wird, der es nicht ist

CODESYS dokumentiert, dass der native Export existiert und XML ist. Was in der Datei steht, dokumentiert es nicht. Der Leser hier folgt dem, was die IDE selbst schreibt (CODESYS 3.5 SP22, Visualization 4.10). Jedes Element speichert seine Einstellungen als Liste nummerierter Member. Die Nummer ist der CRC-32 des Pfads des Members in der Beschreibung des Elements, etwa `m_StaticPosition.iX`.

Die eigenen Elementbäume der IDE listen jeden Pfad mit seiner ID (`ITypeNode.CompletePath` und `CRCIdNumber`). Die IDs zweier Variablen stammen von dort: 2880254039 für die Unsichtbar-Variable (`m_pStateVariables..State.bInvisible`) und 1999528970 für die Farbumschalt-Variable (`m_pColorVariables..ToggleColor`). Die erste ist die ID, unter der das CODESYS-Beispiel Refrigerator das `NOT Glob_Var.DoorOpen` seiner Gruppe ablegt.

Der Leser wird gegen Werte geprüft, die aus dem eigenen Export der IDE stammen. Das CODESYS-Beispiel Refrigerator, sein Live_Visu, wird mit 23 von 27 Elementen platziert importiert. Die 4, die es meldet, sind Polygone, deren Gruppe die Tür-Variable ausblendet. Sie bleiben im Hintergrundbild, jedes im Import mit seinem Grund genannt. Eine Einstellung, die eine Variable trägt und nicht gelesen wird, wird wie oben gemeldet, sodass nie ein Bildschirm als vollständig importiert wird, der es nicht ist.

## Anzeigen mit der Anlage abgleichen und Bedienelemente dort platzieren, wo Bediener sie erwarten

Öffnen Sie den Bildschirm und gleichen Sie die Anzeigen mit der Anlage ab. Setzen Sie die Sollwert- und Tastenkarten dorthin, wo Ihre Bediener sie erwarten. Ein von Hand gebauter Bildschirm und ein importierter sind ab hier dasselbe. Er lässt sich als [Bildschirmdatei](/de/iot/screen-file/) exportieren und wird bei jedem Speichern versioniert. Auf eine andere Installation kommt er auf demselben Weg.

## Einen TwinCAT-.TcVIS-Bildschirm auf demselben Weg herüberholen

Eine TwinCAT-`.TcVIS`-Datei ist dieselbe Visualisierung im Objektarchiv-XML der IDE. Sie hat dieselben Elementtypen und dieselben Member-IDs, läuft also durch denselben Konverter. Sie wird am echten TwinCAT-PackML-Beispiel (Beckhoff-USA-Community/PackML_PLC_Example, MIT) mit seinen drei Bildschirmen geprüft.

- Tasten: Jede einfache Zuweisung in der Eingabeaktion einer Taste wird zu einer Tastenkarte, die diesen Wert nach X schreibt. Beispiele sind `X := 5`, `X := TRUE` und `X := E_PMLCommand.ePMLCommand_Start`. Die Beschriftung kommt als Label herüber. Ein konfigurierter Toggle-Eingang wird zum Tastenpaar Ein und Aus. Code, der mehr als eine Zuweisung ist (eine Bedingung, ein Aufruf, Arithmetik), wird mit seinem Text gemeldet.
- Aufzählungen: Die OMAC-PackML-Member (`E_PMLCommand`, `E_PMLUnitMode`) sind bekannt. Ihre Nummern stammen aus der Konfiguration PackML_HMI_Example von Beckhoff und der Deklaration `E_PMLUnitMode` der SPT-Libraries. Jede andere Aufzählung kommt in die `enums` des Imports (`{"E_Own.eOwn_Go": 7}`). Ein Member ohne bekannte Nummer wird mit seinem Namen geschrieben, und der Bericht sagt das.
- Ausdrücke: Die Variable einer Lampe und eine Unsichtbar-Variable können ein Tag mit einer Zahl, TRUE, FALSE oder einem Aufzählungsmember vergleichen. Die Operatoren sind `=`, `<>`, `<`, `<=`, `>` und `>=`. Sie können auch NOT, AND und OR mit Klammern verwenden. Sie werden zu einer Symbolregel. Siehe DASHBOARDS.md für die `lit`-Regel einer Lampe und die `show`- und `colors`-Regeln eines Symbols, die sich mit `all` und `any` kombinieren lassen. Ein Vergleich zweier Tags, Arithmetik und Aufrufe werden mit dem Teil gemeldet, den die Regel nicht ausdrücken kann.
- Frames: Ein Frame zeigt eine andere Visualisierung, senden Sie also die anderen Dateien des Projekts mit der ersten mit. In der API ist das `codesysRelated`, und im Dialog wählen Sie mehrere Dateien, und die erste ist der Bildschirm. Die Visualisierung des Frames wird in den Frame gesetzt, und jeder Eingang, den sie nimmt, wird an die Variable gebunden, die der Frame bekommen hat. So wird das `HMI` von V_Module zu `MAIN.VFFSDemo.Sealer.PackMLBaseModule_HMI`. Ein Frame, dessen Visualisierung nicht unter den Dateien ist, wird mit seinem Namen gemeldet.

Das PackML-Set (V_Main mit V_Module und V_MachineModule) bildet 60 Elemente ab, und keines bleibt unabgebildet.
