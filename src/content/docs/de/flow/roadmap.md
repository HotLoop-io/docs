---
title: "Flow-Roadmap"
description: "Was Flow heute bietet, von Verlauf und Rollback bis zu Warm-Standby und FlowLab, und was als Nächstes kommt."
---

Flow verdrahtet die Anlage und lässt Sie sie wie Code prüfen. Jedes Deployment wird verglichen, getestet und ist einen Klick vom Rollback entfernt. Wenn um 3 Uhr nachts etwas schiefgeht, sehen Sie genau, welchen Weg eine Nachricht nahm und wie sie an jedem Hop aussah. Es läuft in einer einzigen statischen Binärdatei, klein genug für ein Board, und liest Ihre vorhandene `flows.json` unverändert.

Alles unter Heute enthalten ist heute in Flow. Als Nächstes sagt, was jeder Punkt tun wird, sobald er da ist.

## Heute enthalten

- **Verlauf, Vergleich und Rollback.** Jedes Deployment ist ein Eintrag, den Sie vergleichen und zurückspielen können, mit MFA und Audit-Log von der ersten Version an.
- **Flow-Tests neben den Flows.** Ein Flow kommt mit den Tests, die ihn belegen, und jedes Deployment führt sie aus.
- **Nachrichten-Trace und Replay.** Klicken Sie auf eine Debug-Nachricht, sehen Sie, wohin sie ging und wie sie an jedem Hop aussah, und spielen Sie sie in einen Entwurf zurück.
- **Dauerhafter Zustand.** Dauerhafte Leitungen, die einen Kill überleben, ein Kontextspeicher in SQLite ohne cgo und Zahlen, gemessen auf einem echten günstigen ARM-Board: Speicher, Startzeit und anhaltender Durchsatz.
- **Die Anlage.** Instrumentensitzungen über rohe Sockets und seriell, Analyseknoten, Unterdiagramme, Replay eines beendeten Laufs, ein dauerhaftes `postgres out` und Station Push, das eine Flow-Datei an jede Flow-Installation schickt, die ein Mandant in EmberNet betreibt.
- **Plugins ohne npm.** Signierte Plugins werden nur geladen, wenn sie signiert sind.
- **Typisierte Leitungen und Agentenzugriff.** Flows als Werkzeuge für Agenten, mit MCP in beide Richtungen.
- **Der Editor, neu geschrieben.** Ein neuer Editor in Astro und FlowLab für Diagramme, Prüfstände und Datenlogger.
- **Warm-Standby.** Aktiv und Standby über eine Lease mit Fencing-Nummer, sodass ein Standby seine Schreibzugriffe zurückhält, bis er übernimmt, und die Anlage nie von zwei Schreibern hört.
- **Vorhandene Flows, unverändert.** Eine `flows.json` wird Byte für Byte geladen und gespeichert.

## Als Nächstes

- **Zahlen für kleinere günstige ARM-Boards.** Speicher, Startzeit, Durchsatz und SD-Karten-Schreibvorgänge pro Stunde, veröffentlicht neben den Ergebnissen des Boards.
- **NI-Datenerfassung.** Der Datenerfassungs-Client, gelaufen gegen den eigenen Server von NI und ein Gerät.
- **Ein Tag auf einem günstigen Board.** Ein Lauf über einen Tag auf einem günstigen Board, veröffentlicht mit seinen Zahlen.
