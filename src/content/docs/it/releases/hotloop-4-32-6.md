---
title: "Note di rilascio: HotLoop core 4.32.6"
description: "Cosa porta HotLoop core 4.32.6, cosa cambia all'aggiornamento e cosa leggere prima di toccare un impianto in funzione."
sidebar:
  label: "4.32.6"
---

HotLoop legge una sottostazione. Il nuovo driver IEC 61850 porta in HotLoop i relè e gli interruttori di una sottostazione via MMS, e con esso arriva un IED software per provarlo senza una sottostazione. HotLoop TV ora gira su Roku oltre che su Android TV, disegnato in modo nativo dallo stesso abbinamento, dalla stessa playlist e dallo stesso feed live. Settings ha una scheda Wall TVs dove un admin digita il codice che mostra una TV, le dà un nome, sceglie le sue schermate Glass, e vede, rinomina e disabbina ogni TV abbinata.

Gli eventi della console ora arrivano sempre al registro, in ordine, archiviati sotto lo switch a cui un client si è unito, anche con il database occupato. Chiudere un cassetto o una richiesta non sposta più la pagina. Aggiorna con un semplice `helm upgrade`. Nessuna migrazione e nessun nuovo segreto.

La 4.32.5 è stata etichettata ma mai compilata, quindi questa versione porta tutto ciò che doveva portare.
