---
title: "Presenza e famiglia"
description: "Entità persona e zona che seguono ogni telefono, zone con raggio, ruoli domestici e regole come quando Kim torna a casa."
---

Dove sono le persone della casa è ciò che una regola vuole sapere. Un telefono dice dov'è la sua persona, e HotLoop ricava di quale zona si tratta. Le entità `person.<id>` e `zone.<id>` ne seguono, e una regola, una dashboard e l'assistente vocale le leggono come ogni altro stato. Prova «quando Kim torna a casa», «c'è qualcuno?» e «chi è a scuola?».

## Un'entità persona e un'entità zona dicono chi è dove

| Entità | Stato | Attributi |
|---|---|---|
| `person.kim` | la zona in cui si trova Kim: `home`, l'id di un'altra zona, `not_home`, o `unknown` finché il suo telefono non ha riferito una volta | `friendly_name`, `zone_name`, `since`, `last_report`, `gps_accuracy`, `battery`, `source`, `user` |
| `zone.home` | quante persone ci sono | `persons` (i loro id), `radius` |

Nessuna accetta un servizio. Nessuno viene spostato da una chiamata: solo il rapporto del telefono sposta una persona.

**Le coordinate non sono attributi.** Ogni ruolo che legge le entità leggerebbe dov'è qualcuno al metro. `GET /api/presence` le restituisce e richiede `presence.read`, che un adult e un admin possiedono. Un kid o un guest no.

## Le zone sono cerchi, e il cerchio più piccolo vince

`home` esiste non appena il sito ha una posizione. Impostala con `HOTLOOP_SITE_LATITUDE` e `HOTLOOP_SITE_LONGITUDE`: è un cerchio di 100 m su quel punto. Ridisegnalo, e aggiungi la scuola, l'ufficio e il capanno, con `PUT /api/presence/zones` ([L'API HTTP](/it/iot/api/#presenza)). Una zona è un centro e un raggio da 10 m a 100 km. Dove le zone si sovrappongono, una posizione è nella più piccola che la contiene: un edificio dentro un campus è quindi l'edificio.

## Un telefono segnala una posizione o una zona

`POST /api/presence/report` accetta uno di questi:

* **Una posizione**: `latitude`, `longitude` e `accuracyM`. HotLoop ricava la zona.
* **Una zona**: `zone` è un id di zona o `not_home`. È per un telefono il cui geofence ha già deciso: lo fa uno Shortcut dell'iPhone o un'automazione Android che gira all'arrivo e alla partenza.

Accetta anche `battery` e `source`, entrambi facoltativi. Una rilevazione peggiore di 200 m non può dire da quale lato del bordo di una zona si trovi la persona: viene conservata come ultima rilevazione e non sposta nessuno. Risponde `202` con `zoneChanged: false`. Un telefono segnala per la persona a cui è collegato il suo account, e solo un admin segnala per qualcun altro.

`since` è il momento in cui la persona è entrata nella zona in cui si trova. Così «a casa dalle 17:40» sopravvive a un telefono che riferisce ogni pochi minuti.

## Imposta una casa con una sola chiamata

`PUT /api/presence/persons` crea le persone, e ciascuna può essere collegata all'account HotLoop con cui accede. Due persone non possono condividere un account. Il ruolo dell'account decide cosa possono fare ([Autenticazione e utenti](/it/iot/authentication/#ruoli-domestici)), e il collegamento decide di chi è il telefono che segnala per loro.

## Una persona è un'entità, quindi ogni trigger di stato legge una persona

| Quando | Trigger |
|---|---|
| Kim torna a casa | stato di `person.kim` a `home` |
| Kim esce | stato di `person.kim` da `home` |
| non c'è nessuno a casa | stato di `zone.home` a `0` |
| arriva qualcuno | stato di `zone.home` da `0` |
| Ben arriva a scuola | stato di `person.ben` a `school` |

## Ogni cambio di zona è nel registro e nello storico

Ogni cambio di zona di una persona è un cambio di stato. È nel registro («person Kim changed to home (was not_home)») e nello storico. L'assistente vocale lo rilegge come una cronologia parlata. I rapporti stessi non vengono conservati oltre l'ultimo.

## Dove HotLoop tiene i dati di presenza, e come un telefono li raggiunge

Persone, zone e ultime posizioni sono conservate nelle impostazioni del database. Il Gateway e un processo agente accanto vedono la stessa casa. Il Gateway riceve i rapporti, e ogni processo rilegge tutto ogni tre secondi.

L'uso remoto avviene solo attraverso la mesh EmberNET. Un telefono lontano da casa raggiunge HotLoop con la propria identità di mesh, e nessuna porta è aperta sulla casa.
