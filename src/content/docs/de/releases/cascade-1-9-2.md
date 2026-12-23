---
title: "Versionshinweise: HotLoop Cascade 1.9.2"
description: "Was HotLoop Cascade 1.9.2 bringt, was sich beim Update ändert und was Sie lesen sollten, bevor Sie eine laufende Anlage anfassen."
sidebar:
  label: "1.9.2"
---

## Worum es geht

1.9.2 vollendet die private KI für die Anlage. Die Cascade-Instanz eines Kunden durchsucht ihre eigenen Dokumente, erinnert sich an ein Gespräch und liest eine Zeichnung. Sie antwortet, während das Modell noch schreibt, und beweist, dass eine Änderung funktioniert, bevor sie live geht. Alles läuft auf einem Modell, das dem Kunden gehört, und jeder Aufruf wird gezählt, budgetiert und protokolliert.

## Antworten, während das Modell noch schreibt

Eine Chat-Blase oder eine Sprachantwort, die auf das letzte Wort wartet, verliert die wartende Person. Schalten Sie **Stream** an einem Agenten ein, und er sendet jedes Stück Text, sobald es geschrieben ist. Jedes Werkzeug, das startet oder endet, und jede nötige Freigabe geht ebenfalls hinaus. Ein Webhook, der mit `stream` antwortet, hält die Anfrage offen und reicht sie als Server-Sent Events weiter, sodass die ersten Worte in der ersten Sekunde ankommen.

In einer geteilten Installation halten die Webhook-Pods die Anrufer, während die Worker die Züge ausführen, sodass ein Live-Chat nie hinter einem wartenden Massenlauf steht. Der Lauf speichert weiterhin nach jedem abgeschlossenen Zug. Ein Neustart setzt beim letzten fort, und wer auflegt, hinterlässt einen abgeschlossenen Lauf mit vollständigem Protokoll.

## Wissen, dass eine Änderung funktioniert, bevor sie live geht

Ein neuer Prompt, ein neues Modell oder ein neues Werkzeug ändert, was ein Workflow antwortet, und ein Eval sagt Ihnen, um wie viel. Halten Sie neben dem Workflow einen Datensatz mit einer Zeile pro Fall: die Eingabe und was eine gute Antwort enthält. **Evals: test a workflow** führt den Workflow einmal für jeden Fall aus und bewertet jede Antwort. Die Prüfungen decken genaue Übereinstimmung, enthält, einen regulären Ausdruck und ein JSON Schema ab. Sie decken auch die Werkzeugaufrufe eines Agenten in ihrer Reihenfolge ab und die Note eines Modells nach Ihrem Raster.

Jede Version zeigt ihre Punktzahl. Sie können eine Änderung bewerten, bevor Sie sie speichern, und Datensätze reisen in Git neben ihren Workflows. Auf einer geschützten Instanz hält ein Git Pull einen geänderten Workflow zurück, bis sein Eval die Punktzahl Ihres Projekts erreicht.

## In Ihren eigenen Dokumenten suchen, mit aktivem Berechtigungsfilter

Machen Sie aus Handbüchern, Verfahren und Tickets Passagen mit **Cut text into passages**. Fügen Sie Vektoren mit **AI: turn text into vectors** hinzu und halten Sie sie in Ihrem eigenen PostgreSQL mit **AI: store passages and vectors**. Fragen Sie dann mit **AI: find passages for a question**. Jede Suche trägt die Zugriffsgruppen der fragenden Person, sodass sie nur die Passagen sieht, die sie öffnen darf. Ein Reranker stellt die beste Passage an die Spitze. Scans und Office-Dateien werden über einen docling-Server, den Sie betreiben, in Markdown umgewandelt.

## Erinnern, sehen und im Budget bleiben

Ein Chat oder ein Agent mit einem Konversationsschlüssel macht dort weiter, wo die letzte Nachricht aufgehört hat. Nach den Zügen, die Sie wählen, werden die ältesten zu einer Zusammenfassung gefaltet. Hängen Sie eine Zeichnung, ein Etikettenfoto oder ein PDF an, und ein Vision-Modell liest es.

Jeder Aufruf ist eine Zeile mit seinen Tokens und seinem Preis. Das Tages- oder Monatsbudget eines Projekts löst bei der weichen Grenze einen Alarm aus. An der harten Grenze stoppt es den Lauf oder parkt ihn, bis die Periode zurückgesetzt wird. Wenn der Server des Modells ausgefallen ist oder gerade hochfährt, antwortet an seiner Stelle eine Ersatz-Zugangsberechtigung. **GPU: start, stop or wait for a deployment** fährt eine gemietete GPU für einen Lauf hoch und fährt sie herunter, wenn sie niemand braucht.

Ein Chat oder ein Agent, der warten muss, wartet in der Datenbank und hält keinen Worker. Das gilt für eine Konversation, die ein anderer Lauf hält, und für ein Budget, das sich zurücksetzen muss. Ein Agent kann auch eine Person bitten, einen Aufruf freizugeben, bevor einer Ihrer eigenen Workflows sendet, bezahlt oder schreibt.

## Personen bleiben angemeldet, wenn die Datenbank kurz aussetzt

Wenn die Datenbank kurz aussetzt, antwortet eine Anmeldung "gleich noch einmal versuchen" mit einem 503 und einem Retry-After, derselben Antwort, die jede angemeldete Anfrage schon bekommt. Ein Browser oder ein Load Balancer wartet und versucht es erneut, wer angemeldet ist, bleibt angemeldet, und ein falsches Passwort bleibt ein 401. Der Editor sagt es in Ihrer Sprache.

## Ein Profil für jeden Kunden

Jede Kundeninstanz bekommt ihren eigenen Namespace, ihre eigene Datenbank, ihren eigenen Schlüssel und ihre Anmeldung über Vord. Eine Netzwerkrichtlinie lässt sie nur das Modell und die Systeme dieses Kunden erreichen. `docs/CUSTOMER-INSTANCE.md` enthält die Values-Datei.

## Upgrade und zurück

1.9.2 fügt Tabellen für Konversationen, Modellnutzung und Budgets, GPU-Leases, Eval-Datensätze, Läufe und Tore sowie die Ereignisse eines streamenden Laufs hinzu. Führen Sie `helm upgrade` auf 1.9.2 aus, oder lassen Sie `:stable` die Quadlet-Units ausrollen, und die Migrationen laufen einmal beim Start. Migrationen gehen nur vorwärts, daher braucht der Weg zurück auf 1.8.2 das Datenbank-Backup, das Sie vor dem Upgrade gemacht haben.
