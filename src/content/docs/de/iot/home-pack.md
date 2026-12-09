---
title: "Das Home-Paket"
description: "Ein Aufruf baut aus Ihren Entitäten und Bereichen eine Home-Seite und eine Seite je Raum. Führen Sie ihn erneut aus, und Ihre Änderungen bleiben."
---

Ein Zuhause beginnt mit fertig gebauten Bildschirmseiten. Ein Aufruf liest die vorhandenen Entitäten und die Räume, in denen sie stehen. Er baut eine Home-Seite und eine Seite für jeden Raum.

```
POST /api/home/dashboards?dry_run=true     what it would build, nothing changes
POST /api/home/dashboards                  build it
```

Er braucht `dashboards.write`, ist also Sache eines Administrators ([Die HTTP-API](/de/iot/api/)).

## Was Sie bekommen

**Home** (`home`) enthält den Statusstreifen und die noch offenen Alarme. Es hat eine Schaltfläche für jedes Skript, dessen Id mit `scene_` beginnt, bis zu zwölf, nach Name. Szenen kommen aus einem Home-Assistant-Import ([Home-Assistant-Sicherung importieren](/de/iot/home-assistant-import/)). Sie kommen auch aus einem Skript, das Sie so benennen. Die Schaltfläche ist die des Skripts. Sie fragt, was das Skript fragt, und läuft wie jeder Lauf durch das Write Gate.

**Eine Bildschirmseite je Raum** (`home_kitchen`): Der Raum ist ein Bereich in der Anlagenstruktur. Eine Entität gehört zum nächstgelegenen Bereich auf ihrer Ebene oder darüber. Ihre Karten:

| Karte | Enthält |
|---|---|
| Lichter | Lichter |
| Schalter | Schalter, Ventilatoren, Eingabe-Booleans, Luftbefeuchter |
| Türen, Schlösser und Abdeckungen | Schlösser, Abdeckungen, Ventile, Garagentore |
| Klima | Klimageräte und Warmwasserbereiter |
| Sensoren | Binärsensoren und Sensoren |
| Bedienelemente | Tasten, Auswahlfelder, Zahlen |
| Mehr | alles andere, was eine Raumseite zeigen kann |

Eine Karte fasst zwölf Entitäten, und ein Raum mit mehr bekommt eine weitere Karte, "Lichter (13 bis 24)". Versteckte, deaktivierte und verwaiste Entitäten bleiben außen vor. Ebenso Skripte, Regeln, Szenen, Updates und Ereignisse, die keine Dinge in einem Raum sind.

**Home energy** (`home_energy`), wenn das Zuhause Energiezähler hat ([Energie](/de/iot/energy/#ein-zuhause-solar-ein-akku-und-jedes-gerät)). Eine Karte für jedes, was das Zuhause hat, und keine für das, was es nicht hat:

| Karte | Enthält |
|---|---|
| Aus dem Netz heute | was die Netzzähler verbraucht haben und was es gekostet hat |
| Solar heute | was die Module erzeugt haben |
| Akku heute | was in den Akku geflossen und was herausgekommen ist |
| Gas, Wasser und Wärme heute | die übrigen Zähler, mit dem, was sie kosten |
| Was jedes Gerät heute verbraucht hat | eine Zeile für jeden Gerätezähler |

Energiesensoren, die in keinem Raum sind, stehen auf diesem Bildschirm, nicht unter Other.

**Cameras** (`home_cameras`), wenn eine Kamera zur Aufzeichnung eingestellt ist ([ONVIF-Kameras](/de/iot/onvif/#auf-dem-knoten-aufzeichnen)). Er enthält ein Bild jeder verbundenen Kamera. Das Bild kommt von der Snapshot-Route des Knotens selbst und wird alle fünf Sekunden aktualisiert. Er enthält außerdem eine Motion-Karte und eine People-Karte mit dem Sensor jeder Kamera. Der Bildschirm zeigt, wer gerade gesehen wird, und eine Regel kann darauf starten. Eine Kamera, die in einem Raum ist, hat ihre Sensoren auch auf dem Bildschirm dieses Raums.

**Andere** (`home_other`): Entitäten ohne Bereich. Ordnen Sie ein Gerät einem Raum zu und führen Sie das Paket erneut aus.

## Szenen

Eine Szene ist, wie das Zuhause in einem Moment aussieht, festgehalten, damit sie wiederhergestellt werden kann. Beispiele: Gute Nacht, Film, Ich bin zu Hause.

```
POST /api/scenes/capture
{"name":"Good night","entities":["light.hall","light.porch","lock.front","cover.bedroom_blinds"]}
```

Daraus entsteht das Skript `scene_good_night`, das jedes davon auf den Stand von jetzt zurücksetzt. Lichter kommen mit ihrer Helligkeit wieder an, oder aus. Schalter, Ventilatoren mit ihrer Drehzahl und Schlösser kommen ebenfalls zurück. Abdeckungen und Ventile kehren offen, geschlossen oder auf einer Position zurück ([Die HTTP-API](/de/iot/api/)). Der nächste Lauf des Pakets legt seine Schaltfläche auf den Home-Bildschirm. Seinen Namen zu sagen führt es aus. Es ist ein Skript wie jedes andere. Jeder Schreibvorgang, den es macht, geht als `script:scene_good_night` durch das Schreib-Gate.

Eine Szene wird ganz oder gar nicht gespeichert. Ein unbekannter Zustand, eine schlechte Messung, ein Sensor: Die Aufnahme wird abgelehnt und sagt, welcher. Sie macht nie eine Szene, die mit etwas Ausgelassenem läuft. Dasselbe noch einmal aufzunehmen ersetzt die Szene durch den jetzigen Stand des Zuhauses. Ein Skript mit dieser ID, das jemand von Hand geschrieben hat, wird nie ersetzt.

## Erneut ausführen

Jede Bildschirmseite, die das Paket baut, hat eine Beschreibung, die mit "Home pack" beginnt. Ein zweiter Lauf baut sie neu, sodass ein neues Licht auftaucht. Er behält die Rollen, die Home-Rollen, die Seitennamen und die Position, die jemand der Seite gegeben hat. Eine Glass-Bildschirmseite mit derselben Id, die jemand von Hand gemacht hat, bleibt unverändert. Die Antwort sagt `skip` und warum.

Ein Raum, in dem nichts mehr ist, wird nicht entfernt. Löschen Sie seine Seite auf der Seite der Glass-Bildschirmseiten, wenn Sie ihn los sein wollen.
