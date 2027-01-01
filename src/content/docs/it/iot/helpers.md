---
title: "Helper"
description: "I valori che appartengono alla gente dell'impianto, come l'obiettivo del lotto o il turno: interruttori, numeri, scelte, testi, contatori, timer, orari"
---

Una parte di ciò su cui gira uno stabilimento non vive mai in un registro:

* «La linea 2 è in cambio formato.»
* «L'obiettivo del lotto di oggi è 1.250 kg.»
* «Il turno B è in servizio.»
* «Dodici pezzi scartati dall'ultimo azzeramento.»
* «Alla pulizia restano nove minuti.»

Quei valori appartengono alle persone dello stabilimento, e regole e schermate ne hanno bisogno comunque. Un helper è un valore che appartiene alle persone dello stabilimento, e HotLoop ne ha sette tipi.

Un helper è un'entità come le altre, con un `entity_id`, uno stato, attributi e servizi. Sta nell'albero dell'impianto e compare in:

* `/api/states`.
* La schermata Entità.
* `list_entities` via MCP.
* Il trigger di stato di un'automazione.

Ciò che cambia è dove vive il suo valore: HotLoop lo tiene nel database, e **nessun servizio di un helper scrive mai un tag**.

## Sette tipi di helper coprono interruttori, numeri, scelte, testi, conteggi, timer e orari

| Dominio | Stato | Opzioni | Servizi |
|---|---|---|---|
| `input_boolean` | `on` / `off` | `initial` (true/false), `restore` | `turn_on`, `turn_off`, `toggle` |
| `input_number` | il numero, `"1250"` | `min`, `max` (entrambi obbligatori), `step` (predefinito 1), `mode` (`slider` o `box`), `initial`, `restore` e una `unit_of_measurement` | `set_value {value}`, `increment`, `decrement` |
| `input_select` | la scelta | `choices` (obbligatorio, fino a 100), `initial`, `restore` | `select_option {option}`, `select_next {cycle}`, `select_previous {cycle}` |
| `input_text` | il testo | `max_length` (predefinito e massimo 255), `pattern`, `initial`, `restore` | `set_value {value}` |
| `input_counter` | un numero intero | `initial` (predefinito 0), `step` (predefinito 1), `min`, `max`, `restore` | `increment`, `decrement`, `reset`, `set_value {value}` |
| `timer` | `idle` / `active` / `paused` | `duration_sec` (obbligatorio, da 1 secondo a 7 giorni), `restore` | `start {duration}`, `pause`, `cancel`, `finish` |
| `schedule` | `on` / `off` | `schedule` (obbligatorio) | nessuno: segue l'orologio |

Il contatore è `input_counter`, non `counter`. `counter` è già il composito di PLC il cui azzeramento scrive un tag, e resta esattamente ciò che è.

HotLoop controlla ogni opzione quando l'helper viene salvato, e controlla `initial` contro tutte le altre. Un `input_number` da 0 a 100 che parte da 150 viene rifiutato, non fatto partire a 100. Un'opzione che un dominio non accetta è un errore, non un'impostazione ignorata in silenzio. Le opzioni degli helper (`initial`, `restore`, `choices`, `duration_sec`, `mode`, `schedule`) sono rifiutate su ogni altro dominio per lo stesso motivo.

## Un admin crea un helper in un solo passaggio

Un admin crea gli helper (`entities.write`). Usa **Nuovo helper** nella schermata Entità, oppure l'API:

```
POST /api/helpers
{"name": "Batch target", "domain": "input_number", "unit_of_measurement": "kg",
 "options": {"min": 0, "max": 5000, "step": 50, "initial": 1000}}
```

L'`entity_id` viene ricavato dal nome (`input_number.batch_target`) a meno che tu ne dia uno. Seguono altre due route:

* `PUT /api/helpers/{entity_id}` ne cambia nome, icona, unità od opzioni.
* `DELETE /api/helpers/{entity_id}` lo cancella insieme al suo valore.

L'intera API è in [L'API HTTP](/it/iot/api/#helper).

Un cambio di opzioni che lascerebbe il valore attuale dell'helper fuori da esse viene rifiutato: restringere un intervallo oltre il valore, o togliere la scelta selezionata. Imposta prima il valore, o scegli opzioni che lo includano. Un valore non viene mai spostato per adattarlo.

## Gli operatori impostano gli helper, e un helper non scrive nessun tag

Chiunque abbia `helpers.write` imposta gli helper. Gli operator lo possiedono, perché gestire il selettore del turno e contare gli scarti è operatività e non configurazione. I viewer non lo possiedono. Non è `values.write`, perché un helper non scrive nessun tag.

Impostare un helper è una chiamata di servizio di un'entità, la stessa chiamata che accetta ogni altra entità:

```
POST /api/services/input_counter/increment   {"entity_id": "input_counter.scrap", "reason": "short shot"}
POST /api/services/timer/start               {"entity_id": "timer.purge", "duration": "0:15:00"}
```

La risposta dice cos'è ora l'helper: `{"call_id": "...", "state": "13", "writes": []}`. Funziona anche `?dry_run=true`: risponde con le stesse parole della chiamata vera, senza cambiare nulla.

Un helper ha una propria tessera nella schermata Entità. Ogni cambiamento viene prima confermato, con un motivo, come ogni altro comando. La tessera porta i controlli per chi possiede `helpers.write`.

Da MCP non c'è nessuno strumento nuovo:

* `list_entities` trova gli helper.
* `get_states` li legge.
* `call_service` li imposta.

Un agente cambia un helper solo con `HOTLOOP_ALLOW_WRITES` attivo, lo stesso interruttore che serve per scrivere un tag. Un helper non muove nessuna apparecchiatura, ma le regole agiscono su di esso: un agente che commuta l'interruttore del cambio formato avvia tutto ciò che fa la regola del cambio formato.

## Un valore che un helper non accetta viene rifiutato, mai limitato

Un valore rifiutato non cambia nulla. Vengono rifiutati:

* Un numero fuori da `min`..`max`, o fuori dal suo `step` (contato da `min`).
* Un `increment` che supererebbe `max`, o un `decrement` che scenderebbe sotto `min`. Vengono rifiutati e non fermati al limite, perché «fermato al limite» è un valore che nessuno ha chiesto.
* Un'opzione che non è una delle scelte, e `select_next` oltre l'ultima scelta con `cycle: false`.
* Un testo più lungo di `max_length`, o che non corrisponde a `pattern`. Deve corrispondere l'intero testo.
* Un conteggio che non è un numero intero, o che supera il `min` o il `max` del contatore.
* Un timer messo in pausa quando non è in corso, o annullato o terminato quando è inattivo.
* Un timer avviato per meno di un secondo o per più di sette giorni.
* Un helper disattivato, un chiamante senza `helpers.write`, e un agente con le scritture MCP disattivate.

Ogni rifiuto è un avviso nel registro di sistema (`GET /api/events`) a carico dell'helper. Dice chi l'ha chiesto e perché è stato rifiutato, esattamente come un riconoscimento d'allarme rifiutato. Un errore nella richiesta stessa è un errore di chi chiama: risponde 400 e non registra nulla. Esempi sono un campo che il servizio non accetta e `"50"` dove serve un numero.

## Ogni cambiamento è registrato, con chi, cosa e perché

Ogni cambiamento è una riga nel registro di sistema a carico dell'helper. La riga dice chi ha fatto il cambiamento, da cosa a cosa, e l'id di chiamata. Dice anche da dove veniva il cambiamento e il motivo, se ne è stato dato uno.

```
otto   input_counter.increment: 12 -> 13; reason: short shot
system timer finished: active -> idle, due at 2026-09-27T21:10:00Z
```

La riga viene scritta nella stessa transazione del valore: non c'è mai un cambiamento senza la sua riga né una riga senza il suo cambiamento.

Un cambio di stato è anche una riga nel [registro](/it/iot/logbook/). Viene scritta nella stessa transazione, con lo stesso chi, la stessa sorgente e lo stesso id di chiamata. La scrive il processo che ha fatto il cambiamento, qualunque sia: anche la modifica di un agente tramite `--mcp-stdio` viene quindi registrata, e una volta sola. Le righe degli helper non hanno mai un limite di frequenza, perché ognuna è qualcuno che decide qualcosa. Una chiamata che non cambia nulla è nel registro di sistema ma non nel registro: un numero impostato al valore che ha già ne è un esempio.

## Un helper conserva il suo valore dopo un riavvio

Il Gateway torna con il turno ancora B e il contatore ancora a 13. Imposta `restore: false` su un helper che deve ripartire da zero ogni volta, come un contatore «dall'ultimo riavvio». Il Gateway lo riporta al valore iniziale all'avvio e lo dice nel log.

Lo fa solo il Gateway stesso. Un processo `--mcp-stdio` che un agente avvia accanto a un Gateway in funzione tiene gli stessi helper e sente ogni cambiamento. Non azzera mai nulla, perché azzerare i valori dello stabilimento ogni volta che si collega un agente sarebbe assurdo.

## Un timer segue l'orologio a muro, quindi un riavvio non lo allunga

Un timer avviato per dieci minuti finisce dieci minuti dopo, qualunque cosa accada nel frattempo. Un riavvio di due minuti gliene lascia otto da correre. Un timer in pausa resta in pausa, con il tempo che gli restava, attraverso qualsiasi numero di riavvii, e `start` lo riprende.

Un timer scaduto **mentre nessun HotLoop era in funzione** viene rimesso a `idle` al successivo avvio di HotLoop. `finished_late_at` viene impostato all'ora in cui era dovuto, e nel log va un avviso. **Non scatta nulla per esso.** Una regola che aspettava che quel timer andasse a idle non gira. La prima occhiata del motore dopo un avvio è una linea di base, non un cambiamento. Qualunque cosa stesse misurando, una pulizia o una polimerizzazione, è successa molto tempo fa o non è successa affatto: farla adesso, in ritardo e senza che sia stata chiesta, è peggio che dire che è stata mancata. Cerca `finished_late_at` e decidi.

Un timer non è un interblocco. Gira sull'orologio di un processo, attraverso un database e una rete, al secondo e di solito al millisecondo. Tutto ciò che deve fermarsi in tempo appartiene al PLC.

## Un orario è attivo dentro i suoi blocchi e spento fuori

```json
{"schedule": {
  "mon": [{"from": "06:00", "to": "14:00", "data": {"crew": "A"}},
          {"from": "14:00", "to": "22:00", "data": {"crew": "B"}}],
  "fri": [{"from": "22:00", "to": "06:00", "data": {"crew": "C"}}]
}}
```

* I giorni vanno da `mon` a `sun`. Un'ora è `HH:MM` o `HH:MM:SS`, e `24:00` è la fine di un giorno.
* Un blocco il cui `to` è precedente al suo `from` passa la mezzanotte: il 22:00-06:00 del venerdì è attivo fino a sabato 06:00.
* I blocchi che si toccano sono un unico tratto di attivo. I blocchi che si sovrappongono vengono rifiutati, perché stabilire quali dati si applicano sarebbe un'ipotesi.
* Mentre un blocco è attivo, il suo `data` è negli attributi dell'entità (`crew: "B"`). `next_event` dice sempre quando l'orario cambia ancora.
* Un orario si legge sull'orologio a muro nel fuso orario del sito (`HOTLOOP_SITE_TIMEZONE`). Un turno che inizia alle 06:00 inizia alle 06:00 anche il giorno del cambio d'ora. Nella notte in cui le lancette vanno avanti, l'ora che non esiste non è attiva; nella notte in cui tornano indietro, l'ora che capita due volte è attiva entrambe le volte.

## Ogni processo che tiene helper è d'accordo

HotLoop annuncia ogni cambiamento con il `NOTIFY` di Postgres, e ogni processo che tiene gli helper ascolta. Un helper impostato in un processo mostra il nuovo valore in tutti gli altri in un solo giro. Un helper creato o cancellato in un processo compare o sparisce negli altri. Una modifica fatta con `PUT /api/helpers/{entity_id}` viene raccolta allo stesso modo. Una fatta con `PUT /api/entities/{entity_id}` raggiunge gli altri alla loro successiva sincronizzazione del registro, come per ogni entità.

Ogni scrittura è condizionata alla revisione della riga. Due processi che contano lo stesso contatore contemporaneamente non perdono mai un conteggio. Uno solo dei due termina un timer che entrambi tengono.

## Gli helper tornano con ogni backup

Gli helper sono in ogni backup. La loro configurazione è con le entità, e i loro valori sono in `helper_state`, revisioni comprese. Uno stabilimento ripristinato torna con il turno, gli obiettivi e i conteggi che aveva. Un timer che era in corso è ancora in corso sull'orologio a muro. Se è scaduto nel frattempo, torna inattivo e contrassegnato in ritardo, come sopra.

## Le regole agiscono sugli helper e li impostano

```json
{"triggers": [{"type": "state", "entityId": "input_boolean.changeover", "to": "on"}],
 "actions": [{"type": "call_service", "params": {"entityId": "number.line_2_speed_sp",
   "service": "number.set_value", "data": {"value": 0}}}]}
```

La scrittura della regola sul tag passa da Safe writes come ogni altra, con la regola come attore. `states['input_select.shift'] == 'B'` funziona in una condizione. Una regola può anche impostare un helper con `call_service`, allo stesso modo in cui imposta un interruttore.
