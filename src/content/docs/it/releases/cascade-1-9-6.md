---
title: "Note di rilascio: HotLoop Cascade 1.9.6"
description: "Cosa include HotLoop Cascade 1.9.6, cosa cambia con l'aggiornamento e cosa leggere prima di toccare un impianto in funzione."
sidebar:
  label: "1.9.6"
---

## Di cosa si tratta

1.9.6 apre Cascade dentro la dashboard EmberNET con la tua sessione già attiva. La dashboard garantisce per te a ogni richiesta, così nessuno digita una password due volte.

## Cosa è cambiato

- **Accesso dalla dashboard.** Dai a Cascade la chiave pubblica della dashboard e verifica l'intestazione firmata che la dashboard invia. Il tuo ruolo nella dashboard diventa il tuo ruolo in Cascade, e una modifica nella dashboard vale dalla richiesta successiva.
- **Un solo controllo in tutto HotLoop.** Gateway, Flow e Cascade verificano il token della dashboard con lo stesso codice, così una correzione li raggiunge tutti e tre.
- **Si apre nel riquadro della dashboard.** Con l'accesso dalla dashboard attivo, le pagine dell'editor si caricano dentro la dashboard. Tutto il resto della content policy resta com'era.
- **Valori del chart.** Il chart riceve la chiave pubblica in `embernetSignin`, la monta e dice alla dashboard che fa accedere le persone.
- **Accanto agli altri accessi.** Account locali, OIDC, LDAP, SAML e SCIM funzionano esattamente come prima.

## Aggiornare, e tornare indietro

Nessuna migrazione. `helm upgrade` alla 1.9.6, oppure lascia che `:stable` aggiorni le unit Quadlet. Tornare alla 1.9.5 è sicuro, perché nel database non è cambiato nulla.
