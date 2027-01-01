---
title: "Wo Cascade steht"
description: "Cascade ist veröffentlicht: was darin steckt und wo Image und Chart liegen."
---

Cascade 1.9.7 ist das Release von heute, für amd64 und arm64, und 1.9.6, 1.9.5, 1.9.4, 1.9.2, 1.8.2, 1.8.1, 1.8.0, 1.7.3, 1.7.1, 1.6.3, 1.6.2, 1.6.1, 1.6.0, 1.5.1, 1.5.0, 1.4.2, 1.4.1, 1.4.0, 1.3.1, 1.3.0, 1.2.1, 1.2.0, 1.1.1, 1.1.0, 1.0.2, 1.0.1 und 1.0.0 sind die siebenundzwanzig davor. Das kam mit jedem Schritt dazu.

- **1.0.0** ist das erste mit der Arbeit an Identität und Governance, jedes Stück gegen den echten Server erprobt, mit dem es spricht: SAML, LDAP und Active Directory, SCIM, benutzerdefinierte Rollen, externe Secrets, Log-Streaming, Variablen, Ordner, Auswertungen, Annotationen an Ausführungen, Schwärzungsrichtlinien sowie S3- und Azure-Blob-Speicher. Es bringt auch einen neuen Editor mit, sodass jedes davon einen Bildschirm hat.
- **1.0.1** hält Sie bei einem kurzen Datenbankausfall angemeldet. Cascade sagt, Sie sollen es erneut versuchen, und behält die Sitzung.
- **1.0.2** lässt einen Workflow mit einem als Zugangsdaten gespeicherten HMAC-Schlüssel signieren und prüfen. Außerdem darf ein öffentliches Formular auf einer anderen Website einen Webhook aus dem Browser aufrufen.
- **1.1.0** fügt den MCP-Server und die Bildschirme hinzu, die dem Editor fehlten: Zugangsdaten, Projekte, Benutzer, das Audit-Log, Einstellungen und Ihr Konto. Die Anmeldung ist jetzt die eigene Seite des Editors.
- **1.2.0** gibt dem MCP-Server seine letzten vier Werkzeuge.
- **1.3.0** bringt den Editor auf Englisch und in dreizehn weiteren Sprachen.
- **1.4.0** wartet beim Start auf die Datenbank, bewahrt beendete Läufe so lange auf, wie Sie es sagen, und räumt deren Dateien auf. Es kann begrenzen, wie oft ein API-Schlüssel Aufrufe macht, und sichert und stellt wieder her.
- **1.4.2** gibt der Anmeldeseite ein aufgeräumteres Aussehen.
- **1.5.0** lässt einen Eigentümer eine Person löschen, über Users, die API und den MCP-Server.
- **1.6.0** bringt Freigaben, die Sie vom Telefon aus beantworten, KI-Schritte mit Ihrem eigenen Modell, Git-Quellcodeverwaltung mit geschützten Instanzen und Connectors, die Dateien sind.
- **1.6.2** benennt Credential vault und Safe writes auf jedem Bildschirm und in jeder Sprache.
- **1.7.1** macht Cascade zu einem MCP-Client. Ein Agentenschritt kann die Werkzeuge von MCP-Servern aufrufen, die Sie hinzufügen, und ein Schritt ruft ein einzelnes Werkzeug auf.
- **1.8.0** gibt dem Editor eine echte Tastatur. Ctrl+K geht überallhin, ? listet jede Taste in Ihrer Sprache auf und Escape schließt, was oben liegt. Schritte lassen sich per Tastatur kopieren, einfügen, duplizieren, rückgängig machen, wiederherstellen und verschieben.
- **1.8.1** lässt den MCP-Client ML-KEM-1024 als seinen einzigen Post-Quanten-Austausch anbieten.
- **1.9.2** vollendet die private KI. Ein Agent antwortet, während das Modell noch schreibt, und Evaluierungen bewerten einen Workflow, bevor eine Änderung live geht. Sie durchsuchen Ihre eigenen Dokumente mit einem Berechtigungsfilter und behalten das Gesprächsgedächtnis. Ein Vision-Modell nimmt Bilder und Dateien an. Modellnutzung und Budgets, ein Ausweichmodell und eine GPU, die mit der Arbeit startet und stoppt, sind alle da. Eine Anmeldung während eines Datenbankausfalls antwortet, es gleich noch einmal zu versuchen.
- **1.9.5** lässt das Image seine Daten in `/data` halten, sodass ein dort eingehängtes Volume einfach funktioniert. Eine Installation mit ihrer Datenbank im alten Ordner liest diese weiter.
- **1.9.6** öffnet Cascade im EmberNET-Dashboard, mit bereits erfolgter Anmeldung.

Jede der Versionen 1.1.1, 1.2.1, 1.3.1, 1.5.1, 1.6.1, 1.6.3, 1.7.3, 1.8.2, 1.9.4 und 1.9.7 fügt das arm64-Image zur in dieser Liste unmittelbar davor liegenden Version hinzu. Zwischen 1.0.0 und 1.5.1 wird nichts migriert. 1.6.0 fügt drei Tabellen hinzu, 1.7.1 keine, 1.8.0 fügt keine Tabellen hinzu und 1.9.2 neun.

Was Cascade als Nächstes tut, steht in der <a href="/de/cascade/roadmap/">Roadmap</a>.

Das Repository ist privat. Das Image und das Chart sind öffentlich und lassen sich ohne Anmeldung ziehen. Das Image ist `ghcr.io/hotloop-io/hotloop-cascade`, mit den Tags `1.9.7`, `1.8`, `1`, `latest` und `stable`, für amd64 und arm64.
