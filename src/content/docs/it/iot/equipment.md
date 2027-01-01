---
title: "Albero dell'impianto"
description: "Un unico albero ISA-95 dall'impresa all'apparecchiatura, più etichette, perché regole e agenti parlino della pompa e non del registro 40001."
---

Uno stabilimento si organizza già da sé, e ogni SCADA, MES e storico che possiede usa l'ISA-95. I livelli sono azienda, sito, area, linea, cella, unità e apparecchiatura. HotLoop usa quest'unico albero, e non un elenco per i piani, un altro per le aree e un terzo per i dispositivi. Vedi [Entità](/it/iot/entities/) per ciò che vi si appende.

## Sette livelli coprono un'azienda fino a un motore

| Livello | Che cosa è di solito |
|---|---|
| `enterprise` | L'azienda |
| `site` | Uno stabilimento |
| `area` | Un reparto o un edificio: Confezionamento, Servizi ausiliari, Parco serbatoi |
| `line` | Una linea di produzione |
| `cell` | Una cella di lavoro su una linea, o una cella di processo in un impianto a lotti |
| `unit` | Un'unità di produzione: un reattore, un refrigeratore, un forno |
| `equipment` | Una macchina o una sua parte: una pompa, uno skid, un motore |

Un figlio è sempre di livello inferiore al suo genitore, quindi un sito non va mai sotto una linea. Può saltare dei livelli: un'unità direttamente sotto un'area va bene, come una linea direttamente sotto un sito in uno stabilimento senza aree. L'unica eccezione è `equipment` dentro `equipment`, perché uno skid contiene pompe e una pompa contiene un motore. L'ISA-95 smette di nominare livelli molto prima che uno stabilimento smetta di annidare le cose. Un nodo può stare alla radice a qualsiasi livello, e la maggior parte degli stabilimenti parte da `site`.

Due fratelli con lo stesso livello e nome sono lo stesso posto, quindi l'albero rifiuta il secondo.

Un nodo non può mai diventare il proprio antenato, quindi spostare un nodo sotto se stesso o sotto qualsiasi suo discendente viene rifiutato. L'unico modo per ottenere un anello è modificare a mano la tabella `equipment`. Se qualcuno lo fa, nulla di ciò che percorre l'albero si blocca. Modificare un nodo dell'anello viene rifiutato: il messaggio nomina i nodi e dice di impostare a NULL il `parent_id` di uno di essi.

## Il testo di sito, area e linea funziona ancora e resta allineato all'albero

Ogni dispositivo ha campi di testo libero `site`, `area` e `line` da prima che esistesse l'albero. Non spariscono. L'editor dei dispositivi della 4.15 li scrive. `list_devices` e `describe_device` li leggono, come ogni agente e script scritto contro di essi. HotLoop tiene quindi allineati testo e albero, in entrambe le direzioni, nella stessa transazione della modifica.

**Salvare un dispositivo con testo e senza `equipmentId`** trova il sito, l'area e la linea che il testo nomina, o li crea. Ognuno va sotto il precedente, e il dispositivo finisce sul più profondo. Due dispositivi con lo stesso testo finiscono sullo stesso nodo, e nulla viene mai duplicato. Il testo inviato è il testo memorizzato, esattamente. Un client che non sa nulla dell'albero riceve ciò che ha sempre ricevuto, più un `equipmentId` che può ignorare.

**Salvare un dispositivo con un `equipmentId` che lo sposta** prende il testo dal percorso del nodo. Il testo che lo accompagnava viene sostituito. Metti un dispositivo su una cella sotto `Plant A / Packing / Line 2`: il suo testo diventa `Plant A`, `Packing` e `Line 2`.

Due dettagli lo rendono sicuro per i client che non conoscono l'albero:

* Un testo che dice ancora ciò che dice il nodo attuale del dispositivo lo lascia dov'è. Il testo ha solo tre colonne: un dispositivo su una cella o su una macchina sotto la sua linea può quindi dire solo la linea. Salvarlo con lo stesso testo non lo riporta alla linea.
* Un client può leggere un dispositivo e rimandarlo intero, `equipmentId` compreso, con il testo modificato. Ottiene la modifica del testo. L'`equipmentId` che ha rimandato è quello che il dispositivo aveva già, quindi non è uno spostamento. Decide il testo.

Un sito viene trovato ovunque sia, non solo alla radice. Mettere `Plant A` sotto un'azienda non fa creare un secondo sito al prossimo dispositivo che dice `Plant A`.

**Rinominare o spostare un nodo** riscrive il testo di ogni dispositivo in quel nodo o sotto di esso, nella stessa transazione. Se qualcosa fallisce, nulla è accaduto. Tenere allineati i due serviva a evitare un albero che dice una cosa e un testo di dispositivo che ne dice un'altra. La risposta e il registro di sistema elencano ogni dispositivo il cui testo è cambiato.

### L'aggiornamento costruisce l'albero dal testo che hai già

L'aggiornamento costruisce l'albero dal testo che ogni dispositivo esistente porta già:

* Un sito per ogni nome di sito distinto.
* Un'area per ogni nome di area distinto sotto il suo sito.
* Una linea per ogni linea distinta sotto la sua area.
* Ogni dispositivo sul nodo più profondo che il suo testo nomina.

Un dispositivo con un'area e senza sito riceve un'area alla radice. Un dispositivo con una linea e senza area riceve una linea direttamente sotto il suo sito. Un testo fatto solo di spazi non nomina nulla.

L'aggiornamento usa il testo esattamente com'è memorizzato, spazi e maiuscole compresi. Sono i nomi dell'albero a riscrivere poi il testo. Tagliare durante l'aggiornamento rinominerebbe in silenzio ogni dispositivo che aveva uno spazio in più. Il testo di nessun dispositivo cambia nell'aggiornamento. Ogni dispositivo che l'aggiornamento ha collocato, salvato di nuovo senza modifiche, resta dov'è e non aggiunge nulla all'albero.

## Un nodo con qualcosa sotto non può essere cancellato

**Un nodo con qualcosa sotto viene rifiutato**, siano nodi figli o dispositivi collocati su di esso. Spostali prima. Il rifiuto nomina ciò che è d'intralcio.

L'alternativa era riassegnare i figli al genitore del nodo cancellato. Questo sposta ogni dispositivo sotto e riscrive il loro testo, sotto un nodo che nessuno ha toccato. Può anche mettere una linea direttamente sotto un sito senza un'area in mezzo, e nessuno ha disegnato quell'albero. Togliere invece la collocazione ai dispositivi lascerebbe il loro testo a nominare un posto che non esiste più: il salvataggio successivo di uno di loro ricreerebbe in silenzio il nodo. Entrambe sono sorprese, e un rifiuto che dice cosa spostare non lo è.

Le entità collocate su un nodo cancellato perdono la collocazione e tornano a seguire il loro dispositivo.

## Anche le entità stanno nell'albero: un tag può vivere nel forno mentre il suo PLC vive nelle Utenze

Ogni risposta di entità porta altri tre campi:

| Campo | Che cosa |
|---|---|
| `equipment_id` | Dove è collocata l'entità stessa, oppure null quando va semplicemente dove va il suo dispositivo |
| `area_id` | L'`area` più vicina al nodo dell'entità o sopra di esso, oppure il nodo del suo dispositivo quando non ne ha uno. Tutto ciò che raggruppa per area legge questo campo. Null quando non c'è nessuna area sopra |
| `labels` | I label_id dell'entità |

Il posto proprio di un'entità vince su quello del suo dispositivo. Conta per un dispositivo che è un intero PLC: il suo tag di temperatura appartiene al forno, e il suo tag del refrigeratore alle Utenze. Colloca un'entità con `PUT /api/entities/{entity_id}`:

```json
{ "equipment_id": 42, "labels": ["critical"] }
```

`"equipment_id": null` torna a seguire il dispositivo, e `labels` sostituisce l'intero insieme. Entrambi richiedono `entities.write`, come ogni altro campo del registro.

## Le etichette marcano dispositivi ed entità con i nomi che il tuo team usa già

Un'etichetta è un tag nel senso comune, come `critical`, `line 1 utilities` o `calibrate quarterly`. Dispositivi ed entità ne portano quante se ne vogliono.

Un'etichetta ha un `label_id` e un `name`. HotLoop ricava il `label_id` dal nome la prima volta, con lettere minuscole, cifre e trattini bassi. Una collisione riceve `_2`, poi `_3`. Non cambia mai, perché automazioni e schermate vi fanno riferimento. Il nome può cambiare quando vuoi. Puoi anche scegliere tu il `label_id` alla creazione.

Eliminare un'etichetta la toglie da tutto ciò che la porta.

Le etichette dei dispositivi si impostano con `PUT /api/devices/{id}/labels`, non con `POST /api/devices`. Ogni client che oggi salva un dispositivo invia il dispositivo intero senza etichette: le cancellerebbe a ogni salvataggio.

## Ogni route di apparecchiature ed etichette, con il suo permesso

Gli endpoint di apparecchiature ed etichette usano nomi di campo in snake_case, come gli endpoint delle entità. L'albero è il registro delle aree del modello di entità, modellato per gli stessi consumatori. Il nuovo campo del dispositivo è `equipmentId`, in camelCase, come il resto dell'API dei dispositivi.

| Endpoint | Autorizzazione | Che cosa |
|---|---|---|
| `GET /api/equipment` | `equipment.read` | Ogni nodo, con il suo `path` di nomi dalla radice. Filtro: `?level=` |
| `GET /api/equipment/{id}` | `equipment.read` | `{"equipment", "children", "devices", "entities"}`: il nodo, i nodi direttamente sotto di esso e ciò che è collocato direttamente su di esso |
| `POST /api/equipment` | `equipment.write` | `{"parent_id", "level", "name", "description"}` |
| `PUT /api/equipment/{id}` | `equipment.write` | Uno qualsiasi tra `name`, `description`, `level`, `parent_id` (null per la radice). Risponde `{"equipment", "devices_rewritten"}` |
| `DELETE /api/equipment/{id}` | `equipment.write` | Rifiutato con 409 finché c'è qualcosa sotto |
| `GET /api/labels` | `equipment.read` | Ogni etichetta |
| `GET /api/labels/{label_id}` | `equipment.read` | `{"label", "devices", "entities"}` che la portano |
| `POST /api/labels` | `equipment.write` | `{"label_id"?, "name", "color", "icon", "description"}` |
| `PUT /api/labels/{label_id}` | `equipment.write` | Nome, colore, icona, descrizione. Mai il label_id |
| `DELETE /api/labels/{label_id}` | `equipment.write` | La toglie da tutto |
| `PUT /api/devices/{id}/labels` | `equipment.write` | `{"labels": [...]}`, l'intero insieme |
| `POST /api/devices` | `devices.write` | Acquisisce l'`equipmentId` facoltativo, come sopra |
| `GET /api/devices/{id}` | `devices.read` | Acquisisce `labels` accanto a `device` e `tags` |

Due permessi governano le route:

* Ogni ruolo possiede `equipment.read`, perché il sito e l'area di un dispositivo dicevano già a un viewer dove sono le cose.
* Solo l'admin possiede `equipment.write`, perché rinominare o spostare un nodo è configurazione: riscrive sito, area e linea di ogni dispositivo sotto di esso.

Ogni modifica finisce nel registro di sistema, categoria `config`, soggetto `equipment:<id>` o `label:<label_id>`.

## Gli agenti MCP vedono lo stesso testo di sempre, più l'albero

`list_devices` e `describe_device` rispondono dal testo, come sempre, e il loro output non cambia. Puoi riorganizzare l'albero attorno a un dispositivo senza spostare nulla di ciò che vede un agente: metti un'azienda sopra il suo sito, una cella sotto la sua linea, o aggiungi un'etichetta. Quando l'albero cambia il testo, come fa una rinomina, un agente vede il nuovo testo, come se qualcuno l'avesse digitato nel dispositivo.

`list_entities` è il posto in cui gli agenti vedono l'albero. Filtra per nodo e tutto ciò che sta sotto, e dà il posto di ogni entità. Vedi [Accesso degli agenti](/it/iot/mcp/#entità).

## I backup portano l'albero, e i vecchi si ripristinano ancora

`equipment`, `labels`, `entity_labels` e `device_labels` sono nel backup, come le nuove colonne `equipment_id`. `equipment` fa riferimento a se stessa (`parent_id`), cosa che un ripristino non sa ordinare: dopo lo spostamento di un nodo, un genitore può facilmente essere memorizzato dopo il suo figlio. Il vincolo è `DEFERRABLE INITIALLY DEFERRED`, quindi viene controllato alla conferma del ripristino, con tutte le righe già dentro. Lo stesso vale per qualsiasi altra cosa che riscrive l'albero in più istruzioni.

Un backup fatto prima di questa versione si ripristina ancora, anche se i suoi file `devices` e `entities` hanno una colonna in meno. Una nuova colonna viene sempre aggiunta in fondo, quindi il ripristino li carica nelle prime colonne della tabella, e la nuova prende il valore predefinito. Il ripristino colloca poi ogni dispositivo ripristinato nell'albero in base al suo testo, come avrebbe fatto l'aggiornamento.

## Costruisci l'albero sulla schermata Plant

La schermata Plant mostra l'albero di lato, con una scheda per il nodo scelto. La scheda contiene il suo percorso, i dispositivi su di esso, le entità collocate e ciò che sta sotto. Un admin può:

* Aggiungere un nodo alla radice o sotto quello scelto.
* Rinominare un nodo, cambiarne il livello, spostarlo o cancellarlo.
* Collocare un dispositivo su un nodo o toglierlo.
* Impostare le etichette di un dispositivo.

L'elenco dei livelli offre solo i livelli che le regole consentono, sia rispetto al genitore sia rispetto ai figli già sotto. Uno spostamento offre solo i genitori sotto cui può andare un nodo di quel livello: mai il nodo stesso né nulla sotto di esso. Il server ricontrolla tutto. Un rifiuto, come una cancellazione con qualcosa ancora sotto, viene mostrato esattamente come l'ha scritto il server. Spostare un dispositivo è lo stesso salvataggio dell'editor dei dispositivi, con un `equipmentId`, e il testo segue l'albero come descritto sopra.

Le etichette si gestiscono in fondo alla schermata. Ognuna ha un nome, un colore e una descrizione, e il `label_id` viene scelto una volta e resta fisso. Le entità ricevono il loro posto e le loro etichette dal cassetto sulla schermata Entità.

Tutti gli altri vedono la stessa schermata senza nulla da premere.
