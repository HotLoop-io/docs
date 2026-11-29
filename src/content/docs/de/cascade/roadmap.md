---
title: "Roadmap von Cascade"
description: "Was Cascade heute bietet, von Identität und Freigaben bis zu Git und KI-Schritten, und was als Nächstes kommt."
---

Cascade ist Workflow-Automatisierung für die Anlage, in einer Binärdatei. Alles hier ist kostenlos, ohne Bezahlstufe und ohne Lizenzprüfung im Code. Alles unter Heute enthalten ist heute in Cascade. Als Nächstes sagt, was jeder Punkt tun wird, sobald er da ist.

## Heute enthalten

- **Die Engine.** Dauerhafte Ausführungen, eine Postgres-Warteschlange und Worker, Ausdrücke, ein Code-Schritt im eigenen Käfig, ein Zugangsdaten-Tresor mit OAuth2, Webhooks, Zeitpläne und MQTT-Auslöser.
- **Identität und Governance.** Benutzer mit erzwungener MFA, OIDC, SAML, LDAP und Active Directory, SCIM, eigene Rollen, Projekte und RBAC, Audit, Versionsverlauf, externe Geheimnisse, Log-Streaming, Variablen, Ordner, Insights und Schwärzungsrichtlinien für Ausführungen.
- **Der Editor in 14 Sprachen.** Englisch, Spanisch, Französisch, Italienisch, Deutsch, Norwegisch Bokmål, Bulgarisch, Griechisch, Koreanisch, Japanisch, Vietnamesisch, Hindi, vereinfachtes Chinesisch und Arabisch, Arabisch von rechts nach links. Datum, Zahlen und Dauern folgen der Sprache.
- **Ein MCP-Server.** Ein Agent bedient Cascade von außen, mit Werkzeugen für die Bildschirme des Editors und zum Löschen einer Person.
- **Formulare mit menschlicher Freigabe.** Ein Ask-for-approval-Schritt hält einen Lauf an und fragt eine Person auf dem Telefon, dann geht es weiter von Genehmigt oder Abgelehnt mit wer geantwortet hat, wann und was die Person sagte.
- **Git, Umgebungen und geschützte Instanzen.** Die Workflows eines Projekts liegen in einem Git-Repository, eine Datei pro Workflow. Push und Pull über einen Bildschirm, die API oder MCP, und eine geschützte Instanz bekommt ihre Workflows nur aus Git.
- **Konnektoren als Dateien.** Beschreiben Sie jede Web-API in einer Datei, und jeder Aufruf wird zu einem Schritt, mit den Werkzeugen zum Schreiben, Ausprobieren, Veröffentlichen und Installieren.
- **KI-Schritte.** Ask a model und Run an agent, mit Ihrem eigenen Modell, lokal oder gehostet mit Ihrem Schlüssel.
- **Skalierung.** Eine Webhook-Rolle, ein Parallelitätslimit pro Workflow und viele Haupt-Instanzen gegen eine Datenbank, die jeden geplanten Slot genau einmal auslösen.
- **Ein neuer Editor.** Neu geschrieben in Astro mit Svelte-Inseln, eingebettet in die eine Binärdatei, in den Farben von HotLoop und im hellen oder dunklen Modus Ihres Systems.

## Als Nächstes

- **Ein Workflow-Builder mit Ihrem eigenen Modell.** Beschreiben Sie einen Workflow in einfachen Worten und lassen Sie Ihr eigenes Modell ihn bauen, ohne etwas Gehostetes.
