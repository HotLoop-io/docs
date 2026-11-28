---
title: "Note di rilascio: HotLoop core 4.24.4"
description: "Cosa porta HotLoop core 4.24.4, cosa cambia all'aggiornamento e cosa leggere prima di toccare un impianto in funzione."
sidebar:
  label: "4.24.4"
---

Le schermate che costruisci in HotLoop hanno un nome: Glass. Il menu dice Glass, e ogni etichetta, titolo, stato vuoto e testo di aiuto che chiamava dashboard una schermata dice schermata Glass; si legge uguale nelle quattordici lingue, perché Glass è il nome del prodotto e resta Glass ovunque lo si legga. Costruita solo per amd64; la build multi-architettura segue come versione successiva.

## Cosa è cambiato

- **HotLoop Glass.** La voce Dashboard del menu è Glass, con i suoi pulsanti Nuova, Impostazioni, Esporta e Importa, i suoi stati vuoti e il suo testo di aiuto. Le parole intorno sono tradotte in modo semplice in spagnolo, francese, italiano, tedesco, norvegese, bulgaro, greco, coreano, giapponese, vietnamita, hindi, cinese e arabo. L'app installata su un telefono offre una scorciatoia a Glass accanto ad Allarmi. Vedi [HotLoop Glass](/it/iot/dashboards/), che conserva il suo nome così ogni link continua a funzionare.
- **Anche i messaggi dicono Glass.** La riga del Logbook che dice chi ha creato, salvato, importato o eliminato una schermata, il motivo che un pulsante di scrittura lascia nel registro di controllo (`Glass screen <id> / <card>`), gli errori con cui rispondono un salvataggio o un'importazione e le descrizioni degli strumenti MCP che creano, modificano, esportano e importano una schermata usano tutti il nuovo nome. Vedi [Accesso per gli agenti](/it/iot/mcp/) e [File di schermata](/it/iot/screen-file/).

## Migrazioni

Nessuna.

## Modifiche all'API

Nessuna. Nessuna route, permesso, impostazione, tabella del database o file di schermata è cambiato. `/api/dashboards`, `dashboards.read` e `dashboards.write`, l'indirizzo `#dashboards` della schermata, il soggetto `dashboard:<id>` nel Logbook e il formato di file `hotloop-screen` sono quelli di prima, quindi ogni script, segnalibro, indirizzo di pannello e schermata salvata continua a funzionare.

## Aggiornare dalla 4.24.3

Un semplice `helm upgrade`. Nessuna migrazione e nessun nuovo secret. La dicitura di una riga del Logbook o di un motivo di controllo scritto prima dell'aggiornamento non cambia; i nuovi dicono schermata Glass.

## Cosa non è provato

- Il testo delle schermate nelle tredici lingue diverse dall'inglese segue il glossario comune di HotLoop. Un lettore madrelingua di ciascuna lingua non lo ha riletto.
