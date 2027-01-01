---
title: "Importazione Perspective"
description: "Dai a HotLoop un progetto Ignition Perspective. Ogni vista diventa una schermata Glass con layout, binding, pulsanti, faceplate e controlli di ruolo."
---

:::note[Comprende anche ciò che sta arrivando]
Questa pagina comprende anche alcune novità successive a HotLoop core 4.33.1, l'ultimo rilascio. Alcune parti potrebbero non essere in ciò che hai installato. Le [note di rilascio](/it/releases/) dicono cosa è cambiato.
:::

I tuoi operatori conducono già la linea da un progetto Ignition Perspective, e nessuno vuole ricostruire ogni vista a mano. Consegna il progetto a HotLoop e ogni vista arriva come schermata Glass. Ognuna mantiene il suo layout e i suoi componenti, e i suoi colori e testi seguono ancora l'impianto. I suoi pulsanti scrivono, e i suoi frontali, popup, navigazione tra pagine e controlli di ruolo restano tutti. La linea gira da HotLoop Edge, Gateway o IoT. Le vecchie schermate sono dati del cliente, importati e mai parte del prodotto.

## Consegna il progetto a HotLoop: prima una prova a secco, poi l'importazione

Prendi un backup del gateway (il `.gwbk` che scrive Ignition) oppure esporta il progetto dal Designer (un `.zip`). L'importazione è una chiamata API e uno strumento MCP, non una schermata. Crea decine di schermate in una volta.

```sh
curl -X POST -H "Authorization: Bearer $TOKEN" --data-binary @gateway.gwbk \
  'https://gateway/api/dashboards/import/perspective?provider=edge:plc-1&dryRun=true'
```

`provider` dice quale dispositivo HotLoop è ogni provider di tag di Ignition. Per esempio, `[edge]Motor1/Sts_Run` è il tag `Motor1/Sts_Run` sul dispositivo `plc-1`. Eseguilo prima con `dryRun=true`, perché il rapporto dice tutto e non salva nulla. Poi eseguilo senza. Controlla ogni schermata e ogni tag prima di salvare la prima, quindi un'importazione con un qualsiasi problema non salva nulla. La route è [`POST /api/dashboards/import/perspective`](/it/iot/api/), e un agente dispone di `perspective_import` ([Accesso degli agenti](/it/iot/mcp/)), che è una prova a secco salvo diversa indicazione.

L'importazione richiede due cose dall'installazione. La prima sono i tag che le schermate leggono e scrivono, importati prima sul dispositivo: quelli del progetto arrivano con l'importazione dei tag del dispositivo. La seconda è un dispositivo per ogni provider. Ogni tag che manca è elencato nel rapporto.

## Viste, binding, gestori e popup passano com'erano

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

## Il rapporto nomina ogni vista ed elemento che non è passato

Niente viene scartato in silenzio. Il rapporto elenca, con la vista e l'elemento:

* ogni componente senza equivalente (un `ia.display.gauge`, per esempio),
* ogni proprietà e stile che un pannello non imposta,
* ogni gestore che chiama qualcosa che Glass non esegue (`system.net.httpGet`, `system.db.runQuery`, `system.perspective.login`), per nome,
* ogni binding o trasformazione che non si legge,
* ogni immagine ridotta per starci,
* ogni provider di tag senza dispositivo, e ogni tag che non c'è.

Dice anche cosa è passato: vedi gli elementi per tipo, i binding, i gestori e quali tag le schermate scrivono. Elenca i livelli di sicurezza che il progetto controlla e in quanti punti ognuno viene controllato.

## L'importazione arma esattamente i tag che i tuoi pulsanti scrivono

I tag di Ignition sono in lettura e scrittura salvo indicazione contraria. HotLoop importa i tag di un dispositivo in sola lettura, e non arma mai qualche migliaio di punti in una volta. L'importazione trova i tag che le schermate scrivono eseguendo ogni gestore con i parametri che gli dà chi lo apre: un frontale di motore che costruisce `devicePath/OCmd_Start` dal percorso con cui è stato aperto viene quindi trovato, anche se nessun gestore nomina il tag in modo esplicito. Marca esattamente quei tag come scrivibili, e la risposta li elenca come `armed`. Un punto su un dispositivo scoperto che nessuno ha accettato non viene armato, quindi accetta prima il dispositivo. Un tag che Ignition marca Read_Only resta di sola lettura.

Ogni scrittura incontra comunque il gate di scrittura, l'intervallo del tag, il ruolo e la traccia di controllo. Un pulsante non è mai un modo per aggirarli.

## Livelli di sicurezza

L'`isAuthorized` di Ignition controlla i livelli di sicurezza di una persona. HotLoop ha gli stessi ([Autenticazione e utenti](/it/iot/authentication/)): i livelli hanno un nome, una persona li possiede, e un livello è un percorso come `Authenticated/Roles/Maintenance`. Una persona che possiede un livello soddisfa anche i livelli sopra di esso lungo il suo percorso.

L'importazione legge ciò che chiede la protezione di ogni gestore. Un tag che un gestore scrive solo per una persona autorizzata riceve quei livelli come `writeLevels`. Il server rifiuta allora una scrittura di chiunque non ne possieda nessuno, qualunque schermata o client l'abbia inviata. Un tecnico di manutenzione ottiene esattamente le scritture di manutenzione, un operatore ottiene le scritture davanti a cui non c'era alcuna protezione, e un admin possiede ogni livello. Il rapporto li elenca come `levelled`. Dai a una persona i suoi livelli in Impostazioni, Utenti, oppure con `securityLevels` tramite l'API. I nomi sono quelli che il progetto usa già.

## Ciò che l'importazione lascia indietro

* Utenti e ruoli del gateway: il rapporto conta i livelli in uso. Le persone si creano in HotLoop e Vord.
* Script del gateway (la libreria del progetto): un gestore che ne chiama uno viene elencato.
* Finestre Vision e tag client.
* Le pipeline degli allarmi e i profili di notifica: HotLoop ha una propria gestione degli allarmi e proprie notifiche, impostate sulle loro schermate.
* Storico dei tag: portalo con [l'importazione dello storico](/it/iot/api/), dallo storico SQL di Ignition o da un suo export.

## Limiti: quanto può essere grande un backup, una schermata e un pannello

Un backup di gateway può arrivare a 64 MB. Una schermata che contiene un pannello è al massimo di 4 MiB con le sue immagini dentro. Un'immagine è al massimo di 2 MiB, ridotta per starci quando è più grande. Un pannello ha fino a 6.000 elementi, annidati fino a 12 livelli. Un gestore esegue al massimo 200.000 passi.
