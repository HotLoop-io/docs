---
title: "Il pacchetto casa"
description: "Una chiamata crea una schermata Home e una per ogni stanza da entità e aree. Eseguila di nuovo e le tue modifiche restano."
---

Una casa parte con le schermate già pronte. Una chiamata legge le entità che hai e le stanze in cui si trovano. Crea una schermata Home e una per ogni stanza.

```
POST /api/home/dashboards?dry_run=true     what it would build, nothing changes
POST /api/home/dashboards                  build it
```

Richiede `dashboards.write`, quindi lo esegue un admin ([L'API HTTP](/it/iot/api/)).

## Il pacchetto costruisce una schermata Casa, una per ogni stanza, e altro

**Casa** (`home`) contiene la barra di stato e gli allarmi ancora aperti. Ha anche pulsanti di scena:

* Un pulsante, per nome, per ogni script il cui id inizia con `scene_`. Ne compaiono al massimo dodici.
* Le scene vengono da un'importazione Home Assistant ([Importa un backup di Home Assistant](/it/iot/home-assistant-import/)) o da uno script che chiami così.
* Il pulsante è quello dello script. Chiede ciò che chiede lo script e passa dal gate di scrittura come ogni esecuzione.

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

**Energia della casa** (`home_energy`) compare quando la casa ha contatori di energia ([Energia](/it/iot/energy/#una-casa-fotovoltaico-una-batteria-e-ogni-dispositivo)). Ha una scheda per ogni cosa che la casa possiede, e nessuna per ciò che non ha:

| Scheda | Contiene |
|---|---|
| Dalla rete oggi | ciò che i contatori di rete hanno usato e quanto è costato |
| Solare oggi | ciò che hanno prodotto i pannelli |
| Batteria oggi | ciò che è entrato nella batteria e ciò che è uscito |
| Gas, acqua e calore oggi | gli altri contatori, con quanto costano |
| Quanto ha usato oggi ogni dispositivo | una riga per ogni contatore di dispositivo |

I sensori di energia che non sono in nessuna stanza stanno in questa schermata, non in Other.

**Telecamere** (`home_cameras`) compare quando una telecamera è impostata per essere registrata ([Telecamere ONVIF](/it/iot/onvif/#registrare-sul-nodo)). Contiene un'immagine di ogni telecamera connessa. L'immagine viene dalla route di snapshot propria di questo nodo e si aggiorna ogni cinque secondi. Contiene anche una scheda Movimento e una scheda Persone con il sensore di ogni telecamera. La schermata mostra chi viene visto adesso, e una regola può scattare su di esso. Una telecamera che si trova in una stanza ha i suoi sensori anche sulla schermata di quella stanza.

**Altro** (`home_other`) contiene le entità che non sono in nessuna area. Metti un dispositivo in una stanza ed esegui di nuovo il pacchetto.

## Cattura una scena e rimetti la casa com'era

Una scena è come appare la casa in un momento, conservata per poterla ripristinare. Esempi: Buonanotte, Film, Sono a casa.

```
POST /api/scenes/capture
{"name":"Good night","entities":["light.hall","light.porch","lock.front","cover.bedroom_blinds"]}
```

Questo crea lo script `scene_good_night`, che riporta ognuno di quelli a ciò che è adesso:

* Le luci tornano accese alla loro luminosità, o spente.
* Tornano anche gli interruttori, le ventole alla loro velocità e le serrature.
* Le tapparelle e le valvole tornano aperte, chiuse o a una posizione ([L'API HTTP](/it/iot/api/)).

La prossima esecuzione del pacchetto mette il suo pulsante sulla schermata Casa, e dirne il nome lo esegue. È uno script come gli altri: ogni scrittura che fa passa dal gate di scrittura come `script:scene_good_night`.

Una scena viene conservata intera o per niente. Uno stato sconosciuto, una lettura non valida, un sensore: la cattura viene rifiutata e dice quale. Non crea mai una scena che gira con qualcosa lasciato fuori. Catturare di nuovo lo stesso nome sostituisce la scena con com'è la casa adesso. Uno script con quell'id che qualcuno ha scritto a mano non viene mai sostituito.

## Esegui di nuovo il pacchetto ogni volta che compare una nuova luce

Ogni schermata creata dal pacchetto ha una descrizione che inizia con "Home pack". Una seconda esecuzione le ricrea, così compare una nuova luce. Conserva i ruoli, i ruoli casa, i nomi delle schermate e la posizione che qualcuno ha dato alla schermata. Una schermata Glass con lo stesso id creata a mano viene lasciata com'è. La risposta dice `skip` e perché.

Una stanza in cui non è rimasto nulla non viene rimossa. Cancella la sua schermata nella pagina delle schermate Glass se vuoi che sparisca.
