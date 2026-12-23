---
title: "Versionshinweise: HotLoop core 4.32.8"
description: "Was HotLoop core 4.32.8 bringt, was sich beim Update ändert und was Sie lesen sollten, bevor Sie eine laufende Anlage anfassen."
sidebar:
  label: "4.32.8"
---

Ein Alarm erreicht ein Handy ganz ohne App. Settings hat ein neues Ziel für Textnachrichten: Tragen Sie den Endpoint Ihrer EmberNet-Telefonanlage ein, das Token, das sie dieser Installation gegeben hat, und die Nummern, die erreicht werden sollen, und jeder Alarm mit der Priorität des Kanals kommt als kurze SMS mit Priorität, Name, Meldung und Quelle.

Eine Alarmflut wird zu einer SMS, die die ersten drei nennt und den Rest zählt, sodass ein Handy einmal summt und nicht vierzigmal. Eine Nummer, die scheitert, hält die anderen nie auf. Das Chart übernimmt dieselben Einstellungen unter `notify.sms`, und die SMS gibt es in jeder Sprache, die HotLoop spricht.

Aktualisieren Sie mit einem einfachen `helm upgrade`. Keine Migration und kein neues Secret.
