---
title: "Versionshinweise: HotLoop Cascade 1.9.6"
description: "Was HotLoop Cascade 1.9.6 bringt, was sich beim Update ändert und was Sie lesen sollten, bevor Sie eine laufende Anlage anfassen."
sidebar:
  label: "1.9.6"
---

## Worum es geht

1.9.6 öffnet Cascade im EmberNET-Dashboard mit Ihrer bestehenden Anmeldung. Das Dashboard bürgt bei jeder Anfrage für Sie, sodass niemand ein Passwort zweimal eingibt.

## Was sich geändert hat

- **Anmeldung über das Dashboard.** Geben Sie Cascade den öffentlichen Schlüssel des Dashboards, und es prüft den signierten Header, den das Dashboard sendet. Ihre Dashboard-Rolle wird zu Ihrer Cascade-Rolle, und eine Änderung im Dashboard gilt ab Ihrer nächsten Anfrage.
- **Eine Prüfung für ganz HotLoop.** Gateway, Flow und Cascade prüfen das Token des Dashboards mit demselben Code, sodass eine Korrektur daran alle drei erreicht.
- **Öffnet sich im Rahmen des Dashboards.** Ist die Anmeldung über das Dashboard aktiv, laden die Seiten des Editors innerhalb des Dashboards. Der Rest der Content-Richtlinie bleibt, wie er war.
- **Chart-Werte.** Das Chart nimmt den öffentlichen Schlüssel in `embernetSignin` entgegen, bindet ihn ein und teilt dem Dashboard mit, dass es Personen anmeldet.
- **Neben Ihren anderen Anmeldungen.** Lokale Konten, OIDC, LDAP, SAML und SCIM funktionieren genau wie zuvor.

## Upgrade und zurück

Keine Migrationen. `helm upgrade` auf 1.9.6, oder lassen Sie `:stable` die Quadlet-Units ausrollen. 1.9.5 zurückzuspielen ist sicher, weil sich in der Datenbank nichts geändert hat.
