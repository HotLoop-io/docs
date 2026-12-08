---
title: "Note di rilascio: HotLoop core 4.26.3"
description: "Cosa porta HotLoop core 4.26.3, cosa cambia all'aggiornamento e cosa leggere prima di toccare un impianto in funzione."
sidebar:
  label: "4.26.3"
---

La 4.26.3 include la 4.26.2, la 4.26.1 e la 4.26.0 e tutto ciò che contengono, perché nessuna delle tre è arrivata su `:stable`, e corregge la configurazione dei test che ha fermato la 4.26.2 prima della pubblicazione.

## Cosa è cambiato

- **Le funzioni di energia, telecamere, radio, protocolli e historian** della 4.26.0, della 4.26.1 e della 4.26.2 arrivano qui: l'importazione di backup della casa intelligente e il pacchetto casa, i contatori di energia, la registrazione delle telecamere, la procedura guidata per Matter, Thread, Zigbee e Z-Wave, la libreria di protocolli firmata con Draft with AI, la scoperta degli adattatori seriali, AWS IoT Core con TLS reciproco e gli historian Event Hubs, Fabric e S3.

## Aggiornare da 4.25.7

Un semplice `helm upgrade`. Le migrazioni da `0033` a `0036` si limitano ad aggiungere. Nessun nuovo secret, nessun valore predefinito cambiato.
