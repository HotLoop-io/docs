---
title: "Importazione Perspective"
description: "Dai a HotLoop un progetto Ignition Perspective. Ogni vista diventa una schermata Glass con layout, binding, pulsanti, faceplate e controlli di ruolo."
---

I tuoi operatori conducono già la linea da un progetto Ignition Perspective. Dai il progetto a HotLoop e ogni vista arriva come una schermata Glass. Mantiene il suo layout, i suoi componenti, e i suoi colori e testi che seguono l'impianto. Mantiene i suoi pulsanti che scrivono, i suoi faceplate e popup, la sua navigazione tra le pagine e i suoi controlli di ruolo. La linea gira da HotLoop Edge, Gateway o IoT. Le vecchie schermate sono dati del cliente, importati e mai parte del prodotto.

## Come usarla

Prendi un backup del gateway (il `.gwbk` che scrive Ignition) oppure esporta il progetto dal Designer (un `.zip`). L'importazione è una chiamata API e uno strumento MCP, non una schermata. Crea decine di schermate in una volta.

```sh
curl -X POST -H "Authorization: Bearer $TOKEN" --data-binary @gateway.gwbk \
  'https://gateway/api/dashboards/import/perspective?provider=edge:plc-1&dryRun=true'
```

`provider` dice quale dispositivo HotLoop è ogni provider di tag di Ignition. Per esempio, `[edge]Motor1/Sts_Run` è il tag `Motor1/Sts_Run` del dispositivo `plc-1`. Eseguila prima con `dryRun=true`. Il rapporto dice tutto e non salva nulla. Poi eseguila senza. Controlla ogni schermata e ogni tag prima di salvare la prima. Un'importazione con un qualsiasi problema non salva nulla. La rotta è [`POST /api/dashboards/import/perspective`](/it/iot/api/). Un agente ha `perspective_import` ([Accesso degli agenti](/it/iot/mcp/)), che è una prova a secco se non si dice altrimenti.

L'importazione richiede due cose dall'installazione. Primo, i tag che le schermate leggono e scrivono, importati prima sul dispositivo. I tag del progetto arrivano con l'importazione dei tag del dispositivo. Secondo, un dispositivo per ogni provider. Un tag che non c'è viene elencato, ognuno, nel rapporto.

## Cosa passa

| Perspective | In HotLoop |
|---|---|
| Una vista | Una schermata Glass con una scheda **pannello** ([HotLoop Glass](/it/iot/dashboards/)) |
| Una pagina e il suo indirizzo | La `route` del pannello; la navigazione trova la pagina con essa |
| Dock superiore e inferiore condivisi (intestazione, barra di navigazione) | `docks`, disegnati su ogni pagina |
| Contenitori a coordinate, in percentuale e fissi | Caselle che posizionano i figli per frazione o per pixel |
| Etichette, pulsanti, interruttori, campi di testo, immissione numerica, immagini, barre di avanzamento | Gli stessi elementi, con lo stile che avevano |
| Stato degli allarmi e tabelle del giornale | La lista allarmi in tempo reale e lo storico degli allarmi |
| Una vista incorporata | Un pannello disegnato dentro il pannello, con i suoi parametri |
| Binding di espressione e di proprietà | Il linguaggio di espressioni che il pannello valuta in tempo reale: `tag()`, `if()`, `isGood()`, `getBit()`, `numberFormat()`, `isAuthorized()` e il resto |
| Trasformazioni script su un binding | Lo stesso script, eseguito sul valore collegato |
| Gestori di evento (pressione, rilascio, cambio, avvio) | Lo stesso Python, eseguito nel browser |
| `system.tag.readBlocking`, `writeBlocking`, `writeAsync` | Letture e scritture del tag tramite `POST /api/write`, con il nome della persona |
| `system.perspective.openPopup`, `closePopup`, `navigate` | Un faceplate si apre con i suoi parametri, si chiude, e la pagina cambia |
| `system.perspective.isAuthorized` | Un controllo dei livelli di sicurezza che la persona possiede |
| `system.alarm.queryStatus`, `system.date.*`, `time.sleep`, `invokeAsynchronous` | Lo stesso |
| Un'immagine nella cartella immagini del gateway | Dentro il pannello (un'immagine troppo grande per una schermata viene ridotta, e il rapporto lo dice) |

Un faceplate che serve tutti i motori di una linea è un unico pannello. Si apre con i parametri di ciascun motore, come prima.

## Il rapporto

Niente viene scartato in silenzio. Il rapporto elenca, con la vista e l'elemento:

* ogni componente senza equivalente (un `ia.display.gauge`, per esempio),
* ogni proprietà e stile che un pannello non imposta,
* ogni gestore che chiama qualcosa che Glass non esegue (`system.net.httpGet`, `system.db.runQuery`, `system.perspective.login`), per nome,
* ogni binding o trasformazione che non si legge,
* ogni immagine ridotta per starci,
* ogni provider di tag senza dispositivo, e ogni tag che non c'è.

Dice anche che cosa è passato. Sono gli elementi per tipo, i binding e i gestori. Elenca i livelli di sicurezza che il progetto controlla e in quanti punti ciascuno viene controllato. Elenca quali tag scrivono le schermate.

## I tag che i pulsanti scrivono

I tag di Ignition sono in lettura e scrittura salvo indicazione contraria. HotLoop importa i tag di un dispositivo in sola lettura, perché qualche migliaio di punti non va abilitato tutto insieme. L'importazione trova i tag che le schermate scrivono eseguendo ogni gestore con i parametri che gli dà chi lo apre. Un faceplate motore costruisce `devicePath/OCmd_Start` dal percorso con cui è stato aperto, quindi nessun gestore lo nomina direttamente. L'importazione segna esattamente quei tag come scrivibili. La risposta li elenca come `armed`. Un punto di un dispositivo scoperto che nessuno ha accettato non viene abilitato; accetta prima il dispositivo. Un tag che Ignition segna Read_Only resta in sola lettura.

Ogni scrittura incontra comunque il write gate, l'intervallo del tag, il ruolo e il registro di audit. Un pulsante non è un modo per aggirarli.

## Livelli di sicurezza

`isAuthorized` di Ignition controlla i livelli di sicurezza di una persona. HotLoop ha lo stesso ([Autenticazione e utenti](/it/iot/authentication/)). Una persona possiede livelli con nome, come il percorso `Authenticated/Roles/Maintenance`. Una persona che possiede un livello soddisfa anche i livelli sopra di esso sul suo percorso.

L'importazione legge ciò che chiede la guardia di ogni gestore. Un tag che un gestore scrive solo per una persona autorizzata riceve quei livelli come `writeLevels`. Il server rifiuta poi una scrittura su di esso da chiunque non ne possieda nessuno. Questo vale qualunque sia la schermata o il client da cui arriva la scrittura. Un tecnico di manutenzione ottiene esattamente le scritture di manutenzione. Un operatore ottiene le scritture davanti alle quali non c'era alcuna guardia. Un amministratore possiede ogni livello. Il rapporto li elenca come `levelled`. Dai a una persona i suoi livelli in Impostazioni, Utenti, oppure con `securityLevels` tramite l'API. I nomi sono quelli che il progetto usa già.

## Ciò che l'importazione lascia indietro

* Utenti e ruoli del gateway: il rapporto conta i livelli in uso. Le persone si creano in HotLoop e Vord.
* Script del gateway (la libreria del progetto): un gestore che ne chiama uno viene elencato.
* Finestre Vision e tag client.
* Pipeline di allarme e profili di notifica: HotLoop ha la sua gestione di allarmi e notifiche, impostata nelle loro schermate.
* Storico dei tag: portalo con l'importazione dello storico (HISTORIAN-IMPORT.md), dallo storico SQL di Ignition o da un'esportazione di esso.

## Limiti

Un backup di gateway fino a 64 MB. Una schermata che contiene un pannello è al massimo di 4 MiB con le sue immagini dentro. Un'immagine è al massimo di 2 MiB, ridotta per starci quando è più grande. Un pannello ha fino a 6.000 elementi, annidati fino a 12 livelli. Un gestore esegue al massimo 200.000 passi.
