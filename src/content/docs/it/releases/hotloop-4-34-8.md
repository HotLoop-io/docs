---
title: "Note di rilascio: HotLoop core 4.34.8"
description: "Cosa porta HotLoop core 4.34.8, cosa cambia all'aggiornamento e cosa leggere prima di toccare un impianto in funzione."
sidebar:
  label: "4.34.8"
---

Il tunnel Flux che gira accanto a HotLoop conserva il suo certificato post-quantistico a ogni riavvio. Ora parte da un piccolo volume tutto suo. Il certificato ML-DSA che gli viene emesso resta con lui quando il pod viene ricreato. Così ogni collegamento accede con chiavi post-quantistiche.

Una destinazione dello storico il cui database accetta connessioni e non risponde mai tiene al massimo tre tentativi in attesa. Resta Down e dice perché. Un box d'impianto ne aggiungeva uno circa ogni minuto per tutta la durata del guasto.

L'elenco allarmi si legge in linguaggio semplice. Vedi « active, not acknowledged » e « cleared, not acknowledged », non la parola di stato del server.

HotLoop aggiunge un driver per stampanti Bambu Lab sul MQTT locale della stampante stessa. Verifica la stampante contro la CA di Bambu. Ogni stato, temperatura, lavoro e slot AMS è un tag, e cinque tag di comando si armano su richiesta. Il lavoro, il filamento e l'avviso di una stampante compaiono come testo su ogni scheda Glass. Uno slot AMS dice a parole cosa contiene.

Eseguite un semplice `helm upgrade`, e ogni impostazione e ogni lettura vengono conservate. Non ci sono nuove migrazioni.
