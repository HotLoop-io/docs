---
title: "Presenza e famiglia"
description: "Entità persona e zona che seguono ogni telefono, zone con raggio, ruoli domestici e regole come quando Kim torna a casa."
---

Dove sono le persone della casa. Un telefono dice dove si trova la sua persona, HotLoop ricava di quale zona si tratta, e le entità `person.<id>` e `zone.<id>` la seguono. Una regola, una dashboard e l'assistente vocale le leggono come qualsiasi altro stato. Prova «quando Kim torna a casa», «c'è qualcuno?» e «chi è a scuola?».

## Cosa c'è

| Entità | Stato | Attributi |
|---|---|---|
| `person.kim` | la zona in cui si trova Kim: `home`, l'id di un'altra zona, `not_home`, o `unknown` finché il suo telefono non ha riferito una volta | `friendly_name`, `zone_name`, `since`, `last_report`, `gps_accuracy`, `battery`, `source`, `user` |
| `zone.home` | quante persone ci sono | `persons` (i loro id), `radius` |

Nessuna accetta servizi. Nessuno viene spostato da una chiamata. Il rapporto del telefono è l'unica cosa che sposta una persona. **Le coordinate non sono attributi.** Ogni ruolo che legge le entità leggerebbe dove si trova qualcuno al metro. Sono in `GET /api/presence`. Quella rotta richiede `presence.read`. Un adult e un admin lo hanno. Un kid o un guest no.

## Zone

`home` esiste appena il sito ha una posizione. Impostala con `HOTLOOP_SITE_LATITUDE` e `HOTLOOP_SITE_LONGITUDE`. È un cerchio di 100 m su quel punto. Ridisegnala, e aggiungi la scuola, l'ufficio e la baita, con `PUT /api/presence/zones` ([L'API HTTP](/it/iot/api/#presenza)). Una zona è un centro e un raggio da 10 m a 100 km. Dove le zone si sovrappongono, una posizione è nella più piccola che la contiene. Così un edificio dentro un campus è l'edificio.

## Cosa invia un telefono

`POST /api/presence/report` con una di queste due cose:

- **una posizione**: `latitude`, `longitude` e `accuracyM`. HotLoop ricava la zona.
- **una zona**: `zone` è un id di zona o `not_home`. Serve per un telefono il cui geofence ha già deciso. Lo fa un Comando rapido di iPhone o un'automazione Android che parte all'arrivo e alla partenza.

e facoltativamente `battery` e `source`. Una rilevazione peggiore di 200 m potrebbe cadere da una parte o dall'altra del bordo di una zona. Viene tenuta come ultima rilevazione e non sposta nessuno. Risponde `202` con `zoneChanged: false`. Un telefono riferisce per la persona a cui è collegato il suo account; solo un admin riferisce per un'altra.

`since` è il momento in cui la persona è entrata nella zona in cui si trova. Così «a casa dalle 17:40» sopravvive a un telefono che riferisce ogni pochi minuti.

## Impostare una casa

`PUT /api/presence/persons` crea le persone. Ognuna può essere collegata all'account HotLoop con cui accede. Due persone non possono condividerne uno. Il ruolo dell'account decide cosa possono fare ([Autenticazione e utenti](/it/iot/authentication/#ruoli-domestici)); il collegamento decide quale telefono riferisce per loro.

## Regole

Una persona è un'entità, quindi ogni trigger che legge uno stato legge una persona.

| Quando | Trigger |
|---|---|
| Kim torna a casa | stato di `person.kim` a `home` |
| Kim esce | stato di `person.kim` da `home` |
| non c'è nessuno a casa | stato di `zone.home` a `0` |
| arriva qualcuno | stato di `zone.home` da `0` |
| Ben arriva a scuola | stato di `person.ben` a `school` |

## Storico

Ogni cambio di zona di una persona è un cambio di stato. Compare nel registro («persona Kim è passata a home (era not_home)») e nello storico. L'assistente vocale lo rilegge come una cronologia parlata. I rapporti in sé non vengono conservati oltre l'ultimo.

## Dove vive

Le persone, le zone e le ultime posizioni sono conservate nelle impostazioni del database. Così il Gateway e un processo agente accanto vedono la stessa casa. Il Gateway riceve i rapporti; ogni processo rilegge ogni tre secondi.

L'uso remoto avviene solo tramite la mesh di EmberNet. Un telefono fuori casa raggiunge HotLoop con la propria identità mesh. Nessuna porta è aperta sulla casa.
