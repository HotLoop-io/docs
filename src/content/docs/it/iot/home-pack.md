---
title: "Il pacchetto casa"
description: "Una chiamata crea una schermata Home e una per ogni stanza da entità e aree. Eseguila di nuovo e le tue modifiche restano."
sidebar:
  badge:
    text: Next release
    variant: caution
---

:::caution[Nella prossima versione]
HotLoop core 4.25.7 è l'ultima versione e non ha ancora ciò che questa pagina descrive. Un'installazione di 4.25.7 non corrisponderà a questa pagina.
:::

Una casa parte con le schermate già pronte. Una chiamata legge le entità che hai e le stanze in cui si trovano. Crea una schermata Home e una per ogni stanza.

```
POST /api/home/dashboards?dry_run=true     what it would build, nothing changes
POST /api/home/dashboards                  build it
```

Richiede `dashboards.write`, quindi è cosa da amministratore ([L'API HTTP](/it/iot/api/)).

## Che cosa ottenete

**Home** (`home`) contiene la barra di stato e gli allarmi ancora aperti. Ha un pulsante per ogni script il cui id inizia con `scene_`, fino a dodici, per nome. Le scene arrivano da un'importazione di Home Assistant ([Importare un backup di Home Assistant](/it/iot/home-assistant-import/)). Arrivano anche da uno script che chiami così. Il pulsante è quello dello script. Chiede ciò che chiede lo script e passa dal write gate come qualsiasi esecuzione.

**Una schermata per ogni stanza** (`home_kitchen`): la stanza è un'area nell'albero delle apparecchiature. Un'entità appartiene all'area più vicina al suo livello o sopra. Le sue schede:

| Scheda | Contiene |
|---|---|
| Luci | luci |
| Interruttori | interruttori, ventilatori, booleani di ingresso, umidificatori |
| Porte, serrature e tapparelle | serrature, tapparelle, valvole, porte del garage |
| Clima | climatizzazione e scaldacqua |
| Sensori | sensori binari e sensori |
| Comandi | pulsanti, selettori, numeri |
| Altro | tutto ciò che una schermata di stanza può mostrare |

Una scheda contiene dodici entità, e una stanza con più entità ottiene un'altra scheda, "Luci (da 13 a 24)". Le entità nascoste, disabilitate e orfane restano fuori. Così anche gli script, le regole, le scene, gli aggiornamenti e gli eventi, che non sono cose di una stanza.

**Altre** (`home_other`): entità in nessuna area. Metti un dispositivo in una stanza ed esegui di nuovo il pacchetto.

## Eseguirlo di nuovo

Ogni schermata creata dal pacchetto ha una descrizione che inizia con "Home pack". Una seconda esecuzione le ricrea, così compare una nuova luce. Conserva i ruoli, i ruoli casa, i nomi delle schermate e la posizione che qualcuno ha dato alla schermata. Una schermata Glass con lo stesso id creata a mano viene lasciata com'è. La risposta dice `skip` e perché.

Una stanza senza più nulla dentro non viene rimossa. Elimina la sua schermata nella pagina delle schermate Glass se vuoi toglierla.
