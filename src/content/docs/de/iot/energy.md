---
title: "Energie"
description: "Zähler in 15-Minuten-Takt, ein Tarif, der jeden Abschnitt beim Anlegen bepreist, Leistungspreis, Schichten und die Kosten einer gefertigten Einheit."
---

Eine Energierechnung, die einen Monat zu spät kommt, sagt Ihnen nichts über die Schicht, die sie verursacht hat. HotLoop zählt Kilowattstunden, Gas, Wasser und Druckluft, während sie verbraucht werden, bepreist sie und teilt durch das, was die Linie gefertigt hat, sodass Sie die Kosten einer Einheit auf einem Bildschirm sehen. Es braucht keine neue Hardware und kein neues Protokoll. Ein Zähler ist ein Tag, das HotLoop schon liest, und dies ist die Buchführung darüber: was das Tag gezählt hat, in der Datenbank gehalten und bepreist.

## Ein Zähler macht aus einem Tag eine verbrauchte Menge

Ein Zähler liest ein Tag als verbrauchte Menge, in einem von zwei Modi.

| Modus | Das Tag ist | Was verbraucht wurde, ist |
|---|---|---|
| `counter` | ein kumulierter Zählerstand: ein kWh-Register, ein Gas-Totalisator, die Impulse eines Wasserzählers | wie weit er sich bewegt hat, mal dem `factor` des Zählers |
| `power` | eine Rate: die gerade bezogenen kW, in `W`, `kW` oder `MW` | der Mittelwert zweier Messwerte über die Zeit zwischen ihnen |

`factor` ist, was ein Schritt eines Zählers in der Einheit des Zählers wert ist. `0.001` macht aus einem Register in Wh kWh, und `0.01` heißt, ein Impuls ist ein Hundertstel Kubikmeter. Weggelassen ist er 1. Ein Leistungsmesser nimmt keinen Faktor, denn sein `power_unit` und seine `unit` (`Wh`, `kWh` oder `MWh`) sagen, wie umzurechnen ist.

| Art | Für | Übliche Einheit |
|---|---|---|
| `electricity` | kWh | kWh |
| `gas` | Gas | m³ |
| `water` | Wasser | m³ |
| `air` | Druckluft | m³ |
| `heat` | Dampf, Warmwasser, Wärme | kWh |
| `production` | gefertigte Einheiten | Einheiten |

Ein `production`-Zähler zählt, was die Linie gefertigt hat. Er hat keinen Tarif, und die Kosten einer Einheit werden durch ihn geteilt.

Legen Sie einen auf dem Bildschirm Energie an (Neuer Zähler) oder mit `POST /api/energy/meters` (siehe [die HTTP-API](/de/iot/api/#energie)). Nur ein Administrator legt einen Zähler an, ändert oder entfernt ihn (`energy.write`), und alle lesen (`energy.read`). Das Tag muss existieren und eine Zahl sein. Wird das Tag später gelöscht, sagt der Zähler, dass er wartet, und er nimmt das Tag wieder auf, wenn es erneut angelegt wird.

## Ein Zuhause: Solar, ein Akku und jedes Gerät

Ein Stromzähler hat eine `role`. Weggelassen ist er das Netz: was das Zuhause bezieht und bezahlt, mit einem Tarif. Die anderen vier lesen daneben und zählen genauso, ohne Tarif, sodass nichts doppelt gezählt wird.

| `role` | Der Zähler liest | Bezeichnung in Home |
|---|---|---|
| `grid` (der Standard) | was das Haus aus dem Netz bezieht | Aus dem Netz |
| `solar` | was die Module erzeugt haben | Solar erzeugt |
| `battery_charge` | was in den Akku geflossen ist | In den Akku |
| `battery_discharge` | was aus dem Akku gekommen ist | Aus dem Akku |
| `device` | was ein Gerät verbraucht hat (den Zähler nach ihm benennen) | Was jedes Gerät verbraucht hat |

Eine andere Rolle als `grid` gibt es nur für `electricity`, und sie trägt keinen Tarif. Die Rechnung, die Kosten je erzeugter Einheit und der Leistungspreis bleiben also die des Netzes. Die Sensoren der Zähler tragen das Symbol der Rolle. `sensor.<meter>_today` ist das, was die Home-Bildschirme zeigen.

`GET /api/energy/home/{period}` (oder `?period=` oder `?from=&to=`) antwortet in den Worten eines Zuhauses. Alles ist in Kilowattstunden, egal welche Einheit jeder Zähler führt, mit `grid_kwh` und `grid_costs` sowie `solar_kwh` und `battery` nur, wenn das Zuhause einen Zähler dafür hat. Die Batterie hat `charged_kwh`, `discharged_kwh` und `net_kwh`. Es hat auch `devices`, mit dem größten Verbraucher zuerst. Das MCP-Werkzeug ist `get_home_energy`. Der Bildschirm Energie zeigt dieselben Kacheln. Die Karte eines Solar-, Batterie- oder Gerätezählers sagt, was er ist. Das [Home-Paket](/de/iot/home-pack/) baut aus den Zählern einen Bildschirm Home energy.

## Wie gezählt wird, damit ein Neustart nichts verliert und nichts doppelt gezählt wird

Alle zehn Sekunden liest die Engine das Tag jedes Zählers aus demselben Cache, den jeder Bildschirm liest, und berechnet, was jeder neue Messwert hinzufügt. Was sie hinzufügt, kommt in Abschnitte von 15 Minuten in der Datenbank, in derselben Transaktion wie der letzte Messwert des Zählers. Ein Neustart verliert also nichts und zählt nichts doppelt.

* **Ein Zähler** addiert, wie weit er sich seit dem letzten Messwert bewegt hat. Die Bewegung wird über die Zeit zwischen den beiden Messwerten verteilt, im Verhältnis zur Zeit in jedem Abschnitt.
* **Ein Zähler, der rückwärts läuft,** wurde zurückgesetzt oder ersetzt. Nichts sagt, wie viel verbraucht wurde, also wird nichts addiert. Der neue Wert ist der neue Ausgangspunkt, und der Zähler zählt das Zurücksetzen (`status.resets`).
* **Ein Zähler, der weiterzählte, während HotLoop aus war.** Die Bewegung ist echt, also wird alles davon behalten und gleichmäßig über die Lücke verteilt. Jeder Abschnitt, den sie berührt hat, wird als **geschätzt** markiert. Eine Lücke sind mehr als zehn Minuten zwischen zwei Messwerten.
* **Eine Leistung** ist der Mittelwert zweier Messwerte über die Zeit zwischen ihnen. Für eine Lücke von mehr als zehn Minuten gibt es nichts, denn der Zähler erfindet keine Leistung für Zeit, die niemand gelesen hat. Die Lücke wird gezählt (`status.gap_seconds`). Jeder Abschnitt sagt, wie viele seiner 900 Sekunden durch Messwerte gedeckt sind (`covered_seconds`), und der Bildschirm sagt „Für 63 % des Zeitraums gelesen“, wenn ein Leistungsmesser für einen Teil davon nicht gelesen wurde. Ein Leistungsmesswert, der nichts verbraucht hat, deckt trotzdem seine Zeit.
* **Ein schlechter Messwert** (die Qualität des Tags ist nicht gut) addiert nichts, und der Zähler sagt das auf seiner Karte mit dem Grund. Ein Zähler, der ungelesen war und zurückkommt, zählt, was er sich inzwischen bewegt hat, als Lücke.
* **Ein Messwert, der nicht gespeichert werden konnte,** wird beim nächsten Takt vom selben Ausgangspunkt aus neu berechnet.

## Was es kostet: Ein Tarif bepreist jeden Abschnitt, wenn er entsteht

Ein Tarif bepreist jeden Abschnitt, wenn er entsteht. Er hat einen festen `price` pro Einheit und optional `bands` für einen zeitabhängigen Tarif. Ein Band ist ein `from` und `to` auf einer Viertelstunde in der eigenen Uhr des Standorts, wobei ein `to` vor dem `from` über Mitternacht läuft. Es hat auch die `days`, an denen es gilt (`mon` bis `sun`, jeder Tag, wenn weggelassen), und einen `price`. Das erste Band, das im Moment gilt, gewinnt, und außerhalb jedes Bands gilt der feste Preis. Ein Abschnitt wird zur Mitte der Zeit bepreist, die jeder Messwert abdeckt.

Weil die Kosten mit dem Abschnitt gespeichert werden, **ändert ein später geänderter Preis nicht, was der letzte Monat gekostet hat.** Den Tarif eines Zählers zu ändern, ändert, was er von da an zählt.

`currency` ist ein Code oder ein Symbol. Kosten in zwei Währungen werden nie addiert, also hat die Zusammenfassung für jede Kosten.

### Ein Leistungspreis für die Spitzenviertelstunde

Ein Stromzähler in `Wh`, `kWh` oder `MWh` kann in seinem Tarif einen `demand_price` haben: was ein Kilowatt der höchsten Viertelstunde des Werks kostet. Über ein Fenster ist die Leistung eines Abschnitts die Kilowatt, die er im Mittel hatte, eine Viertelstunde mit 25 kWh hatte also im Mittel 100 kW. Ihre Gebühr ist das mal dem Leistungspreis, den der Zähler hatte, als der Abschnitt entstand. Die Gebühr des Fensters ist die höchste davon, bei einem Preis die Spitze mal dem Preis. Die Zusammenfassung gibt jedem solchen Zähler einen `demand` mit der Spitze in kW, wann sie begann und der Gebühr. Sie setzt die Gebühr in die Kosten des Fensters und die Kosten einer gefertigten Einheit ein, und die eigenen `cost` des Zählers bleiben, was die Energie kostete.

Wie der Energiepreis wird der Leistungspreis mit jedem Abschnitt gehalten, wenn er entsteht (Migration 0030). Eine **Änderung des Leistungspreises ändert also, was ab dann gezählt wird, und nie den Monat, der vorbei ist.** Abschnitte, die entstanden, bevor der Zähler einen Leistungspreis hatte, tragen keinen und zeigen eine Spitze und keine Gebühr.

Ein Versorger rechnet die Leistung über seinen Abrechnungsmonat ab, fragen Sie also `this_month` oder `last_month` ab, um die Zeile der Rechnung zu sehen. Ein kürzeres Fenster gibt die Gebühr der höchsten Viertelstunde darin. Wurde die Spitzenviertelstunde nicht ganz gelesen (`peak_covered_seconds` unter 900), ist die Spitze zu niedrig angegeben, und der Bildschirm sagt es. Die `Today`-Sensoren unten zählen nur Energie, denn eine Leistungsgebühr ist eine Zeile der Monatsrechnung und läuft nicht den ganzen Tag auf.

## Die Kosten einer gefertigten Einheit

Die Kosten einer Einheit sind die Kosten über ein Fenster der bepreisten Zähler, die Sie wählen, geteilt durch das, was ein Produktionszähler im selben Fenster gezählt hat. Die Zusammenfassung gibt eine für jeden Produktionszähler und jede Währung. Wurde nichts gefertigt, sind die Kosten pro Einheit `null` mit dem `reason` `nothing_made`, und der Bildschirm sagt „Nichts gefertigt“. Das ist keine Antwort, und es ist nicht null und keine Division durch null. Dasselbe gilt, wenn etwas gefertigt wurde und noch kein bepreister Zähler einen Verbrauch gezählt hat (`nothing_counted`, „Noch keine Energie gezählt“). Die Zähler werden nacheinander gelesen, ein Register, das sich noch nicht bewegt hat, ist also kein kostenloses Produkt. Ein Zähler, der etwas zu einem Preis von nichts gezählt hat, zählt trotzdem und gibt Kosten von nichts.

`GET /api/energy/summary?period=today&meters=line2-electricity,line2-air&per=line2-parts` berechnet es für eine Linie. `meters` nennt die Zähler, deren Kosten einfließen, und `per` nennt den Produktionszähler. Ohne sie deckt die Zusammenfassung jeden bepreisten Zähler über jedem Produktionszähler ab.

## Fenster: der eigene Tag, die Woche, der Monat und die Schicht des Werks

`period` ist `today`, `yesterday`, `this_week` (Wochen beginnen am Montag), `last_week`, `this_month`, `last_month`, `last_7_days` oder `last_30_days`, eine Schicht oder `from` und `to` als RFC 3339 (höchstens 400 Tage). Tage, Wochen und Monate sind die **des Standorts**, in seiner eigenen Zeitzone (`HOTLOOP_TIMEZONE`). Mitternacht ist die Mitternacht des Werks, und der Tag mit 23 oder 25 Stunden ist der wirkliche Tag. Eine Schicht wird `shift:06:00-14:00` geschrieben, mit von und bis auf einer Viertelstunde in der Uhr des Standorts, und ein `to`, das nicht nach dem `from` liegt, läuft über Mitternacht (`shift:22:00-06:00`). `shift:` ist die zuletzt begonnene, also die, die gerade läuft, wenn eine läuft. `last_shift:` ist die davor. Eine Schicht wird aus dem Kalendertag gebaut, die Nacht der Zeitumstellung ist also so lang, wie sie wirklich war. Der Bildschirm hat neben den Zeiträumen ein Feld Schicht, und dieselben Namen gehen in den Zeitraum der MCP-Werkzeuge. Reihen werden in Schritten `quarter` (höchstens 8 Tage), `hour`, `day` oder `month` geschnitten.

## Der Bildschirm Energie zeigt jeden Zähler und die Kosten des Zeitraums

Der Bildschirm Energie (Gruppe Werk) hat eine Zeitraumauswahl, die Kosten des Zeitraums, die Kosten pro gefertigter Einheit für jeden Produktionszähler und eine Karte für jeden Zähler. Eine Karte zeigt, was er verbraucht hat, was es gekostet hat und einen Balken für jede Stunde (oder jeden Tag). Wo es zutrifft, zeigt die Karte auch, ob der Zähler gelesen wird, ob ein Teil geschätzt ist und für wie viel des Zeitraums ein Leistungsmesser gelesen wurde. Ein Balken mit gestricheltem Rand ist geschätzt, und ein Zähler, der nicht gelesen werden kann, sagt warum. Jedes Wort gibt es in allen 14 Sprachen.

## Entitäten, die jeder Bildschirm und jede Regel nutzen kann

Jeder Zähler liefert Sensoren, die jeder Bildschirm und jede Regel verwenden kann:

| Entität | Zustand |
|---|---|
| `sensor.<meter>_today` | was der Zähler seit Mitternacht des Standorts verbraucht hat, in seiner Einheit |
| `sensor.<meter>_cost_today` | was das gekostet hat (ein bepreister Zähler) |
| `sensor.<production meter>_cost_per_unit_today` | die Kosten von heute geteilt durch die heute gefertigten Einheiten. `unknown`, bis etwas gefertigt wird, und wenn Zähler in zwei Währungen bepreist sind |

Sie gehören zur Plattform `energy`, sie lesen und nehmen keinen Dienst an. Ein Zähler, der aufgehört hat zu antworten, bleibt das, was er bis dahin verbraucht hat, mit der Qualität `uncertain` und `meter_status`, das sagt, warum.

## MCP-Werkzeuge für Agenten

Agenten lesen und verwalten Zähler über dieselben Routen:

| Werkzeug | Tut |
|---|---|
| `list_energy_meters`, `get_energy_meter` | die Zähler, wie jeder gelesen wird, und der Verbrauch und die Kosten von heute |
| `get_energy_summary` | was jeder Zähler über einen benannten Zeitraum verbraucht und gekostet hat, die Kosten in jeder Währung und die Kosten einer gefertigten Einheit |
| `get_energy_series` | den Verbrauch eines Zählers über einen benannten Zeitraum in Schritten |
| `create_energy_meter`, `update_energy_meter`, `delete_energy_meter` | einen Zähler anlegen, ändern und entfernen. Jedes braucht eine Begründung und wird protokolliert |

Die Filter `meters` und `per` der Kosten pro Einheit sind REST-Abfrageparameter.

## Sicherung und Updates behalten jeden Abschnitt

Drei Tabellen halten es (Migration 0029): `energy_meters`, `energy_meter_state` und `energy_buckets`, alle in der Sicherung. Migration 0030 fügt den Leistungspreis den Zählern und jedem Abschnitt hinzu. Die Migrationen fügen nur hinzu. Ein Abschnitt hat etwa 100 Byte, ein Zähler also etwa 3,5 MB im Jahr.

## Was Sie einrichten

* **Nennen Sie eine Schicht in der Anfrage.** Eine Schicht wird als `shift:06:00-14:00` genannt, auf einer Viertelstunde, weil die Intervalle Viertelstunden sind.
* **Die Leistung ist die höchste Viertelstunde.** Die Gebühr ist die höchste Viertelstunde im Fenster mal dem Preis. Ratchets, Mindestleistungen und Blindleistungsgebühren des Versorgers wendet der Versorger auf diese Zahlen an.
* **Zuerst kommt das Tag.** Fügen Sie das Gerät hinzu (Modbus, MQTT, OPC UA oder Emberburn für ein simuliertes) und legen Sie dann den Zähler an.
