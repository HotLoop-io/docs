---
title: "Versionshinweise: HotLoop core 4.25.0"
description: "Was HotLoop core 4.25.0 bringt, was sich beim Update ändert und was Sie lesen sollten, bevor Sie eine laufende Anlage anfassen."
sidebar:
  label: "4.25.0"
---

Ein Ignition-Perspective-Projekt kommt als Glass an, mit denselben Bildschirmen, denselben Faceplates und denselben Schaltflächen, und die Schaltflächen schreiben. Sicherheitsstufen entscheiden, welche Person welchen Schreibvorgang an welcher Anlage ausführen darf, und der Server setzt das durch. Glass-Panels bekommen Trends, bewegtes Material, ein Alarmbanner, helle und dunkle Themes und echte Layouts für das Telefon.

## Was sich geändert hat

- **Perspective-Import.** Ein Perspective-Projekt aus einer Gateway-Sicherung oder einem Projektexport kommt als Glass-Panels an. Jede Ansicht behält ihr Layout, ihre Komponenten, Farben, Bindings, Faceplates, Popups mit ihren Parametern, Docks, die Navigation und die Rollenprüfungen. Ausdrücke und Python-Ereignishandler kommen so an, wie sie geschrieben wurden, und laufen in der Seite so, wie der Server sie liest. Tags, die die Bildschirme schreiben, werden als beschreibbar markiert, und der Importbericht listet alles auf, was nicht abgebildet werden konnte. Nichts wird stillschweigend verworfen. `POST /api/dashboards/import/perspective` und das MCP-Werkzeug `perspective_import` sind ein Probelauf, sofern nichts anderes angegeben ist.
- **Die Glass-Panel-Karte.** Ein ganzer Bedienerbildschirm in einer Karte: Bindings, die der Anlage folgen, Schaltflächen, die über Safe writes schreiben, Popups, die sich über dem Bildschirm öffnen und die Parameter erhalten, die ihr Auslöser mitgibt, Docks und Navigation zwischen Panels.
- **Panel-Elemente und Layouts.** Ein Sparkline, der an einen Tag gebunden ist, Material, das entlang einer Linie fließt, ein Alarmbanner nach Priorität mit Quittierung, helle und dunkle Panel-Themes, ein für das Telefon gezeichnetes Layout, eine Telefon-Faceplate, tabellarische Ziffern für sich ändernde Zahlen und Popups, die scrollen, wenn sie höher sind als der Bildschirm.
- **Sicherheitsstufen.** Benannte Stufen, die eine Person innehat und die unter Einstellungen, Benutzer festgelegt werden, sowie Stufen, die ein Tag zum Schreiben verlangt. Der Server prüft jeden Schreibvorgang, von jedem Bildschirm, Client oder Token, und lehnt mit `403` und den nötigen Stufen ab. Administratoren erfüllen jede Stufe, sodass niemand einen Schreibvorgang verliert, den er hatte. Der Import setzt die Stufen aus den Schutzbedingungen, die die alten Bildschirme verwendet haben.
- **Große Anlagen öffnen schnell.** Equipment entities zeichnet jeweils ein Fenster aus Kacheln und lässt eine Suche zur Ruhe kommen. In einer Anlage mit 11.840 Tags öffnen Equipment entities und Tags jeweils innerhalb von 15 Sekunden, wo beide früher in den Timeout liefen.
- **OPC UA PubSub Security Key Service.** Schlüssel rotieren, und niemand tippt sie ein. Ein Gateway oder ein Edge beantwortet `GetSecurityKeys` über seinen OPC-UA-Server, standardmäßig aktiviert, und sein PubSub-Publisher und -Subscriber folgen diesem oder dem Key Service eines anderen Herstellers.
- **PubSub-Arrays, -Strukturen und -Discovery.** Der Publisher sendet ein Array oder eine Struktur als ein Feld, aufgebaut aus mehreren Tags. Ein Subscriber fragt einen Publisher nach seinen Metadaten, Endpunkten und der Writer-Konfiguration, und der Publisher antwortet, nachgewiesen gegen den .NET-Stack der OPC Foundation.
- **Schreibzugriffe auf den OPC-UA-Server.** Ein Client schreibt einen beschreibbaren Tag über den OPC-UA-Server, über Safe writes, mit derselben Scharfschaltung und demselben Audit wie jeder andere Schreibvorgang. Die Anmeldung per X.509-Zertifikat ist in der Binärdatei und in den Charts standardmäßig aktiviert.
- **SNMP set und BACnet WriteProperty.** Ein scharf geschalteter Tag wird mit einem SNMP set oder einem BACnet WriteProperty über Safe writes geschrieben, mit BACnet-Prioritäten und Relinquish, nachgewiesen an einem echten Agenten und einem echten Gerät.
- **Eine Sicherung auf einem laufenden Gateway wiederherstellen.** Ein Administrator stellt eine benannte Sicherung über die API oder MCP in einer Transaktion wieder her. Eine Sicherung, die das Schema nicht aufnehmen kann, oder ein Fehler mittendrin lässt die Datenbank so, wie sie war.
- **Dienstschalter in den Einstellungen.** Der OPC-UA-Server, Store and Forward, der Broker und die Sicherungen haben je einen Schalter im Einstellungsbildschirm, in allen vierzehn Sprachen.
- **UniFi.** HotLoop schaltet einen Switch-Port über die Konsole aus und wieder ein, für jeden Port und für das neueste unbekannte Gerät in einem OT-Netz. Die Overview zeichnet Download und Upload jedes WAN auf. Die OT-Überwachung kennt den Port, an dem eine SPS zuerst angeschlossen wurde, und löst einen Alarm aus, wenn ihr Kabel an einem anderen Port oder einem anderen Switch auftaucht, nachgewiesen an einer echten UDM Pro.
- **Der Broker-Service bleibt auf 1883.** Die Gateway- und Edge-Charts veröffentlichen den Broker auf 1883 und 8883, egal auf welchem Port der Pod lauscht, sodass ein Pod im Netz des Knotens neben dem eigenen Broker des Knotens alle Clients im Cluster am Laufen hält.

## Migrationen

- `0031_unifi_known_home`: wohin ein überwachter UniFi-Client gehört.
- `0032_security_levels`: `users.levels` und `tags.write_levels`.

Beide fügen nur hinzu. Ein Rollback auf 4.24.7 läuft auf dem neuen Schema; so wurde es getestet.

## API-Änderungen

- Neu: `POST /api/dashboards/import/perspective`, `GET /api/panels`, `GET /api/panels/compile`, `GET /api/tags/kinds`, `POST /api/backup/{name}/restore`.
- Neues Feld: `securityLevels` bei `POST /api/users` und `PUT /api/users/{username}` sowie in der Anmeldeantwort und in `GET /api/auth/session`. Ein `PUT`, das es weglässt, behält die Stufen der Person.
- Neues Feld: `writeLevels` an einem Tag. Ein ohne dieses Feld gespeicherter Tag behält seine Stufen.
- Neue Ablehnung: Ein Schreibvorgang auf einen Tag, dessen Stufen die Person nicht innehat, antwortet mit `403` und nennt die nötigen Stufen.
- Neues MCP-Werkzeug: `perspective_import`.
- OPC UA: `GetSecurityKeys` am Server und Schreibzugriffe auf beschreibbare Tags.

## Aktualisieren von 4.24.7

Ein einfaches `helm upgrade`. Die beiden Migrationen laufen beim ersten Start. Kein neues Secret.

Zwei Standardwerte ändern sich. Die X.509-Anmeldung am OPC-UA-Server ist aktiv (`opcuaServer.allowX509: true`), und ein Zertifikat meldet sich nur als der Benutzer an, dem es zugeordnet ist. Der Service des Brokers veröffentlicht 1883 und 8883 per Name, egal auf welchem Port der Pod lauscht.
