---
title: "Versionshinweise: HotLoop Cascade 1.9.5"
description: "Was HotLoop Cascade 1.9.5 bringt, was sich beim Update ändert und was Sie lesen sollten, bevor Sie eine laufende Anlage anfassen."
sidebar:
  label: "1.9.5"
---

## Worum es geht

Mit 1.9.5 funktioniert ein Volume, das unter /data eingehängt ist, ohne weiteres. Das Image hält seine Daten in /data, sodass Datenbank, Schlüssel und Dateien auf dem Volume landen, das Sie ihm gegeben haben, ohne dass Sie sich eine Einstellung merken müssen.

## Was sich geändert hat

- **Daten standardmäßig in /data.** Das Image besitzt /data für den Nutzer ohne Rechte, sodass ein benanntes Volume oder ein eingehängter Ordner dort alles enthält, ohne HOTLOOP_CASCADE_DATA_DIR.
- **Bestehende Installationen behalten ihre Daten.** Eine Installation mit Datenbank oder Schlüssel im alten Ordner unter dem Home-Verzeichnis liest sie weiter, und HOTLOOP_CASCADE_DATA_DIR gilt weiterhin vorrangig, wenn Sie es setzen.
- **Die Identitätsseite.** Das SCIM-Discovery-Dokument nennt die Identitätsseite unter hotloop.io/docs, die mit 200 antwortet.

## Upgrade und zurück

Keine Migrationen. `helm upgrade` auf 1.9.5, oder lassen Sie `:stable` die Quadlet-Units ausrollen. 1.9.4 zurückzuspielen ist sicher, weil sich in der Datenbank nichts geändert hat.
