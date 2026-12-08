---
title: "Versionshinweise: HotLoop Cascade 1.7.1"
description: "Was HotLoop Cascade 1.7.1 bringt, was sich beim Update ändert und was Sie lesen sollten, bevor Sie eine laufende Anlage anfassen."
sidebar:
  label: "1.7.1"
---

## Worum es geht

1.7.1 macht Cascade zu einem MCP-Client. Bisher konnte ein Agent Cascade von außen über den MCP-Server bedienen. Jetzt kann ein Workflow auch in die andere Richtung greifen: Ein KI-Agent-Schritt kann die Werkzeuge von MCP-Servern nutzen, die jemand anderes betreibt, etwa ein Historian, ein Instandhaltungssystem oder der Dienst eines Herstellers, so wie er Ihre anderen Workflows nutzt.

## Einen Server hinzufügen, seine Werkzeuge wählen

Ein MCP-Server ist eine neue Art von Zugangsdaten, MCP-Server. Seine Adresse und sein Token liegen im Zugangsdaten-Tresor wie jedes andere Geheimnis, versiegelt, nie wieder angezeigt und nie in einem Protokoll. Er spricht die aktuellen MCP-Transporte über TLS, geht wie jeder Aufruf eines Workflows durch die Egress-Richtlinie hinaus und nimmt ein CA-Zertifikat an, wenn der Server Ihre eigene Zertifizierungsstelle nutzt.

Fügen Sie am Agent-Schritt den Server hinzu und drücken Sie Werkzeuge laden. Cascade verbindet sich, listet auf, was der Server anbietet, und Sie haken die Werkzeuge an, die der Agent nutzen darf, oder lassen alle aktiv. Aktualisieren fragt den Server erneut. Ein Werkzeug, das Sie nicht gewählt haben, wird nie angeboten, und wenn das Modell es trotzdem verlangt, erfährt es, dass es kein solches Werkzeug gibt, und der Server wird nie aufgerufen.

## Eine Person kann zuerst Ja sagen

Für jeden Server wählen Sie, wann ein Aufruf wartet: nie, für jedes Werkzeug, für jedes Werkzeug, das etwas ändert, oder für die Werkzeuge, die Sie ankreuzen. Ein Aufruf, der wartet, hält den Lauf an, so wie es Freigabe anfordern tut, auf derselben Seite, mit dem Werkzeug, dem Server und den genauen Argumenten vor der freigebenden Person. Gibt sie frei, geht der Aufruf hinaus. Lehnt sie ab oder lässt die Zeit ablaufen, erfährt der Agent, dass es abgelehnt wurde, und macht weiter. Bei einem Nein wird nichts aufgerufen.

Jeder Aufruf ist eine Zeile im Audit-Protokoll: welcher Server, welches Werkzeug, wie er endete und wer ihn freigegeben hat. Es nennt die Argumente und nie ihre Werte.

## Ein Werkzeug aus einem Workflow

Der neue Schritt MCP: call a tool ruft ein einzelnes Werkzeug mit den Argumenten auf, die Sie angeben, ganz ohne Modell, und legt die Antwort am Element ab. Setzen Sie einen Schritt Freigabe anfordern davor, wenn eine Person entscheiden soll.

## Außerdem in dieser Version

All das ist im Editor in allen vierzehn Sprachen. Der MCP-Server markiert jetzt die Werkzeuge, die nur lesen, als schreibgeschützt, sodass eine Agentenplattform, die vor einer Änderung fragt, sie unterscheiden kann. Die API hat eine neue Route, `POST /api/v1/credentials/{credential}/mcp-tools`, und der MCP-Server ein neues Werkzeug, `list_mcp_tools`, womit es 92 sind. Die MCP-Seite enthält die ganze Client-Hälfte.

## Upgrade und zurück

Keine Migrationen. Führen Sie `helm upgrade` auf 1.7.1 aus oder lassen Sie `:stable` die Quadlet-Units aktualisieren. Auf 1.6.3 zurückzugehen ist sicher, weil sich in der Datenbank nichts geändert hat, auch wenn ein Workflow, der einen MCP-Server nutzt, dort nicht läuft.
