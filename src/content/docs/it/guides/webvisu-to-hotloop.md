---
title: "Convertire CODESYS WebVisu in HTML5"
description: "Convertite CODESYS WebVisu in HTML5 in HotLoop: esportate la visualizzazione dall'IDE e importatela come schermata Glass sulle stesse variabili del PLC."
sidebar:
  label: "Da WebVisu a HotLoop"
---

I vostri operatori hanno già una schermata CODESYS. Ecco come convertire CODESYS WebVisu in HTML5: la schermata gira in HotLoop, in qualsiasi browser e fuori dal runtime, sulle stesse variabili del PLC.

## Prima di iniziare

HotLoop deve leggere il PLC. [HotLoop for CODESYS](/it/codesys/overview/) lo fa tramite il server OPC UA del runtime stesso, senza installare nulla in CODESYS. Il PLC pubblica le variabili con una Symbol Configuration nell'IDE, e la schermata le legge con i nomi che il programmatore ha dato loro.

## 1. Esportare dall'IDE

Selezionate la visualizzazione nell'albero del progetto e usate **Progetto, Esporta**, che scrive un file `.export`. Non usate **Esporta PLCopenXML**, che non contiene alcuna visualizzazione, e HotLoop lo dice se lo scegliete. Un file `.TcVIS` di TwinCAT passa dallo stesso convertitore.

## 2. Leggere il file

Nella schermata Glass scegliete **Importa**, selezionate il file `.export` e premete **Leggi il file**. Prima che qualcosa venga salvato, vi dice:

- la visualizzazione trovata, e quale scegliere se il file ne contiene più di una,
- ogni tag che la schermata legge e che questa installazione non ha,
- **da controllare**: ogni elemento che non ha potuto mettere sulla schermata, con il motivo.

## 3. Associare le variabili

Le variabili arrivano come `plc/<GVL>.<variable>`. Associate il dispositivo `plc` al dispositivo HotLoop su cui si trova il PLC e tutti i tag si spostano insieme, oppure associateli uno per uno.

## 4. Importare

Non viene salvato nulla finché nulla è di intralcio. Un pulsante o un setpoint su un tag non marcato come scrivibile viene rifiutato, come in una build, così la schermata non ha mai un controllo che il punto di scrittura rifiuterebbe.

## Che cosa ottenete

Passano indicatori, etichette, spie, interruttori, pulsanti, strumenti e le tubazioni e i serbatoi dietro di essi, ogni elemento al suo posto al pixel e la schermata disegnata come un'unica immagine scalata, così mantiene la forma su un pannello a parete come su un telefono. Le variabili Invisible e Toggle color diventano regole sui simboli. [Importazione schermate CODESYS](/it/iot/codesys-screen-import/) ha la tabella completa e l'elenco di ciò che non passa, detto in una riga ciascuno all'importazione e mai scartato in silenzio.

## Poi

Aprite la schermata, controllate gli indicatori sull'impianto e mettete le schede di setpoint e di pulsante dove i vostri operatori se le aspettano. Da qui una schermata importata e una costruita a mano sono uguali: si esporta come [file di schermata](/it/iot/screen-file/), tiene le versioni a ogni salvataggio e va a un'altra installazione allo stesso modo.
