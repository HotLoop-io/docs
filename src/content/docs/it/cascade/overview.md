---
title: "Cascade: job che sopravvivono al riavvio"
description: "Fai parlare l'impianto con tutto il resto con workflow a punti di controllo, dove un nuovo tentativo è una riga nel database, in un binario Go statico."
---

Cascade fa parlare l'impianto con tutto il resto, e lo tiene in conversazione quando un collegamento si rompe. Un allarme, un webhook, una pianificazione, una nuova riga o una raffica MQTT diventa un lotto di elementi. Gli elementi passano attraverso passi che chiamano sistemi reali con credenziali reali. Se la macchina si riavvia o un worker muore a metà, un altro worker riprende dal prossimo passo non finito. Ogni passo concluso ha un punto di controllo, quindi il job riparte entro un minuto. Un passo interrotto viene eseguito di nuovo con la stessa chiave di idempotenza. Se un'API è ferma, un passo con una politica di nuovi tentativi aspetta e riprova. Ogni tentativo è una riga nel database, quindi sopravvive a un riavvio.

È un solo binario Go statico. Eseguilo su SQLite su una macchina a basso costo, oppure su Postgres con quanti worker k3s vuoi. Postgres è anche la coda, quindi un cluster d'impianto non ha un Redis da gestire.

## Ciò che Cascade tiene sicuro e aperto

Cascade tiene l'impianto in conversazione con tutto il resto, e quattro scelte lo rendono sicuro per le tue apparecchiature e per il tuo team.

**Le tue apparecchiature si muovono solo tramite Safe writes.** Cascade legge e si sottoscrive, mentre tutto ciò che muove una valvola o cambia un setpoint passa per Safe writes di HotLoop. L'audit della porta vede quindi ogni scrittura, qualunque workflow l'abbia avviata. La tua traccia di audit resta onesta perché nessun workflow ha una porta sul retro verso il PLC.

**Le espressioni restano piccole, sicure e finite.** Le espressioni di campo usano expr, lo stesso piccolo linguaggio delle automazioni di HotLoop. Termina sempre e non tocca sistema operativo, rete né filesystem, quindi expr è sicuro in ogni campo. JavaScript vive in un solo posto. Il passo Code lo esegue in un processo separato e isolato, senza segreti, senza rete e senza filesystem. Tenere JavaScript fuori da ogni altro campo tiene fuori da essi l'esecuzione di codice remoto.

**Ogni funzione arriva a tutti.** SSO, MFA obbligatoria, RBAC, audit, cronologia delle versioni, chiavi API con ambito e worker ad alta disponibilità arrivano a tutti. Nel codice non c'è alcun controllo di licenza, quindi nulla viene ritirato in seguito.

**Cascade funziona senza il cloud.** Non c'è un server di licenze né una dipendenza dal cloud. Le uniche connessioni che escono dalla macchina sono le chiamate dei tuoi passi e l'endpoint OTLP che indichi. Ogni chiamata di un passo passa da un'unica politica di uscita. Non viene inviato nulla finché non lo indichi.

## Metti Cascade al lavoro nel tuo impianto

Ogni passo concluso ha un punto di controllo, quindi un job riparte da dove si era fermato dopo un'interruzione. [Esegui Cascade](/it/cascade/running/), eseguilo [con Podman Quadlet](/it/cascade/quadlet/) o leggi [la roadmap di Cascade](/it/cascade/roadmap/). Lo usi in un impianto? [Usare HotLoop in un'azienda](/it/business/) spiega le licenze e come contattarci.
