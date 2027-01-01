---
title: "Convertire CODESYS WebVisu in HTML5"
description: "Convertite CODESYS WebVisu in HTML5 in HotLoop: esportate la visualizzazione dall'IDE e importatela come schermata Glass sulle stesse variabili del PLC."
sidebar:
  label: "Da WebVisu a HotLoop"
---

I vostri operatori hanno già una schermata CODESYS. Convertite CODESYS WebVisu in HTML5 e fate girare la schermata in HotLoop, fuori dal runtime, sulle stesse variabili del PLC. Si apre in qualsiasi browser.

## Prima di iniziare: lasciate che HotLoop legga il PLC

[HotLoop for CODESYS](/it/codesys/overview/) legge il PLC attraverso il server OPC UA del runtime stesso, senza installare nulla in CODESYS. Il PLC pubblica le variabili con una Symbol Configuration nell'IDE. La schermata le legge con i nomi dati dal programmatore.

## 1. Esportare dall'IDE

Selezionate la visualizzazione nell'albero del progetto e usate **Project, Export**, che scrive un file `.export`. **Export PLCopenXML** non contiene alcuna visualizzazione, e HotLoop ve lo dice se scegliete quello. Un file `.TcVIS` di TwinCAT passa dallo stesso convertitore.

## 2. Leggete il file e vedete cosa arriva prima di salvare qualsiasi cosa

Nella schermata Glass scegliete **Importa**, selezionate il file `.export` e premete **Leggi il file**. Prima che qualcosa venga salvato, vi dice:

- la visualizzazione trovata, e quale scegliere se il file ne contiene più di una,
- ogni tag che la schermata legge e di cui questa installazione ha ancora bisogno,
- **Da controllare**: ogni elemento che ha lasciato fuori dalla schermata, con il motivo.

## 3. Associate le variabili del PLC ai vostri tag in un colpo solo

Associate il dispositivo `plc` al dispositivo HotLoop su cui si trova il PLC e tutti i tag si spostano con lui. Potete anche associarli uno per uno. Le variabili arrivano come `plc/<GVL>.<variable>`.

## 4. Importate quando non c'è più nulla di bloccante

Non viene salvato nulla finché qualcosa è di ostacolo. Un pulsante o un setpoint su un tag non contrassegnato come scrivibile viene rifiutato, come in una compilazione. La schermata non ha mai un controllo che il write gate rifiuterebbe.

## Cosa ottenete: l'intera schermata, al suo posto al pixel

Arrivano indicatori, etichette, spie, interruttori, pulsanti, strumenti, e le tubazioni e i serbatoi che stanno dietro. Ogni elemento resta al suo posto al pixel, e la schermata è disegnata come un'unica immagine scalata. Mantiene la sua forma su un pannello a parete e su un telefono. Le variabili di visibilità e di cambio colore diventano regole sui simboli. [L'importazione delle schermate CODESYS](/it/iot/codesys-screen-import/) ha la tabella completa e l'elenco di ciò che non arriva. L'importazione lo dice in una riga per ciascuno e non ne scarta mai uno in silenzio.

## Poi aprite la schermata e fatela vostra

Aprite la schermata. Confrontate gli indicatori con l'impianto, poi mettete le schede di setpoint e di pulsante dove i vostri operatori se le aspettano. Da qui in poi una schermata importata e una costruita a mano sono la stessa cosa. Ciascuna si esporta come [file di schermata](/it/iot/screen-file/) e tiene una versione a ogni salvataggio. Ciascuna passa a un'altra installazione allo stesso modo.
