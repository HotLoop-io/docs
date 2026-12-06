---
title: "Das Home-Paket"
description: "Ein Aufruf baut aus Ihren Entitäten und Bereichen eine Home-Seite und eine Seite je Raum. Führen Sie ihn erneut aus, und Ihre Änderungen bleiben."
sidebar:
  badge:
    text: Next release
    variant: caution
---

:::caution[Kommt mit der nächsten Version]
HotLoop core 4.25.7 ist die neueste Version und enthält noch nicht, was diese Seite beschreibt. Eine Installation von 4.25.7 stimmt nicht mit dieser Seite überein.
:::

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

**Andere** (`home_other`): Entitäten ohne Bereich. Ordnen Sie ein Gerät einem Raum zu und führen Sie das Paket erneut aus.

## Erneut ausführen

Jede Bildschirmseite, die das Paket baut, hat eine Beschreibung, die mit "Home pack" beginnt. Ein zweiter Lauf baut sie neu, sodass ein neues Licht auftaucht. Er behält die Rollen, die Home-Rollen, die Seitennamen und die Position, die jemand der Seite gegeben hat. Eine Glass-Bildschirmseite mit derselben Id, die jemand von Hand gemacht hat, bleibt unverändert. Die Antwort sagt `skip` und warum.

Ein Raum, in dem nichts mehr ist, wird nicht entfernt. Löschen Sie seine Seite auf der Seite der Glass-Bildschirmseiten, wenn Sie ihn los sein wollen.
