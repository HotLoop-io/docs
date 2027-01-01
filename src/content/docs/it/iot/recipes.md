---
title: "Ricette di setpoint"
description: "I setpoint di un grado di prodotto applicati in un colpo solo: controllati per intero, rifiutati per intero, scritti in ordine e riletti dal dispositivo."
---

Ogni stabilimento ha da qualche parte un foglio plastificato con i numeri del grado A: temperature di zona, velocità di linea e gioco della filiera. Un operatore li digita uno alla volta. Ogni stabilimento ha la storia della notte in cui uno di essi è stato inserito sbagliato. Lo stesso vale per il cambio alla bottiglia da 500 ml e per l'abbassamento notturno.

Una ricetta tiene quei numeri in HotLoop e li invia insieme. Vengono prima controllati nel loro insieme e poi inviati in ordine. Ciascuno viene poi riletto dal dispositivo, e tutti sono nello storico. Ogni ricetta è anche un'entità, `scene.<id>`. È costruita per apparecchiature che possono far male a qualcuno: per questo la maggior parte di questa pagina riguarda cosa succede quando qualcosa va storto.

## Una ricetta è un insieme di valori, in ordine, con un controllo su ciascuno

```json
{
  "id": "grade_a",
  "name": "Grade A",
  "description": "The 2pm run. Die at 210, line at whatever the order says.",
  "equipment_id": 7,
  "apply_permission": "recipes.apply",
  "params": [
    {"name": "speed", "label": "Line speed", "type": "number", "min": 0, "max": 400, "step": 10, "unit": "rpm", "required": true}
  ],
  "precondition": "states['input_boolean.line_ready'] == 'on'",
  "targets": [
    {"entity_id": "loop.line_02_die_tic", "service": "set_mode", "data": {"mode": "auto"}},
    {"entity_id": "loop.line_02_die_tic", "service": "set_setpoint", "data": {"value": 210}},
    {"entity_id": "number.line_02_speed", "service": "set_value", "data_expressions": {"value": "vars.speed"}},
    {"entity_id": "switch.line_02_heater", "service": "turn_on"},
    {"entity_id": "input_select.product", "service": "select_option", "data": {"option": "Grade A"}}
  ],
  "verify_sec": 10
}
```

* **`id`** è composto da lettere minuscole, cifre e trattini bassi, e inizia con una lettera. È l'id oggetto della sua entità, `scene.grade_a`, e non cambia mai.
* **`equipment_id`** è il nodo dell'albero dell'impianto a cui appartiene la ricetta, per trovarla. La schermata Ricette raggruppa per esso. Omettilo per una ricetta dell'intero impianto.
* **`params`** sono ciò che accetta un'applicazione. Sono gli stessi campi tipizzati di uno script. I tipi sono `number` con `min`, `max`, `step` e `unit`, poi `text`, `boolean`, `select`, `entity`, `duration`, `alarm` e `tag`. Una destinazione ne legge uno come `vars.<name>` in una voce `data_expressions`.
* **`precondition`** è un'espressione del linguaggio delle automazioni che deve essere vera perché la ricetta parta. Omettila e non ce n'è.
* **`targets`** sono i valori, **nell'ordine in cui partono**. Ognuno è un'entità, il servizio che la imposta e i dati di quel servizio. I dati sono un valore (`data`) oppure calcolati dai parametri (`data_expressions`). Puoi averne fino a 200.
* **`verify_sec`** è il tempo concesso a ogni valore scritto per comparire in una lettura dal dispositivo. Va da 1 a 600, e il valore predefinito è 10.

### Una destinazione imposta un valore, mai un'azione

Una ricetta **imposta valori**. Accetta i servizi che lasciano un'apparecchiatura su un valore:

| Dominio | Servizi |
|---|---|
| `switch`, `input_boolean` | `turn_on`, `turn_off` |
| `number`, `input_number`, `input_counter` | `set_value` |
| `text`, `input_text` | `set_value` |
| `select`, `input_select` | `select_option` |
| `valve` | `set_position` |
| `motor` | `set_speed` |
| `loop` | `set_setpoint`, `set_mode` |

La pressione di un pulsante, l'avvio di un motore, l'azzeramento di un contatore e l'arresto di una valvola vengono rifiutati al salvataggio. Sono azioni, non valori, e appartengono a uno [script](/it/iot/scripts/). «Applica il grado A» premerebbe un pulsante di azzeramento a ogni applicazione. Nessuno vuole questo da una ricetta, e il giorno in cui accade durante una produzione è il giorno in cui lo si scopre. Anche il toggle viene rifiutato, perché una ricetta che inverte un interruttore fa il contrario una volta su due.

HotLoop controlla altre tre cose al salvataggio:

* L'entità di una destinazione deve esistere.
* Le sue espressioni devono compilare.
* La stessa entità non può essere impostata due volte dallo stesso servizio. Due valori per un'unica impostazione lascerebbero il vincitore a un ordine che nessuno legge.

La modalità di un anello e il suo setpoint sono due impostazioni, ed entrambe si possono impostare. Imposta prima la modalità, perché un setpoint per auto non significa nulla per un anello lasciato in manuale.

## Applica una ricetta dalla schermata, da una tessera, da una regola, da uno script o da un agente

Ne applichi una da uno qualsiasi di questi, e ognuno fa esattamente ciò che segue:

* La schermata Ricette.
* La tessera della ricetta nella schermata Entità.
* Un passo `apply_recipe` di una regola o di uno script.
* L'`apply_recipe` di MCP.
* `POST /api/services/scene/turn_on`.

### 1. Controllata per intero, rifiutata per intero

Prima che un solo valore vada da qualche parte, HotLoop controlla tutto questo:

* I parametri vengono controllati contro i loro campi. **Un valore non viene mai spostato per adattarlo.** Il numero che va all'impianto è esattamente quello che qualcuno ha inserito, oppure non va nulla:
  * 450 su un campo il cui massimo è 400 viene rifiutato, non ridotto a 400.
  * `"250"` per un numero viene rifiutato, non interpretato.
  * 255 su un passo di 10 viene rifiutato, non arrotondato.
* Il permesso proprio della ricetta, quando ne nomina uno (più sotto), e gli interruttori di scrittura MCP, per un agente.
* La precondizione, valutata contro l'impianto com'è adesso.
* Ogni espressione di dati. Una che fallisce fa rifiutare la ricetta, perché una destinazione non viene mai inviata senza il valore che doveva avere.
* Nient'altro in questo processo sta scrivendo su una delle sue entità (vedi Sovrapposizione più sotto).
* **Ogni destinazione, contro gli stessi controlli di Safe writes che la sua scrittura incontrerà, senza scrivere né registrare nulla.** I controlli sono:
  * Le scritture sono attive.
  * Il tag è scrivibile.
  * Il valore è nell'intervallo del tag.
      * L'entità è abilitata e accetta il valore. Comprende il suo passo, le sue opzioni e un anello in manuale per la sua uscita.
  * Il dispositivo è connesso.

**Se qualcosa fallisce, l'intera ricetta viene rifiutata e nulla viene scritto.** Non ottieni mai le prime dieci destinazioni e poi un rifiuto. Ottieni ogni motivo, non solo il primo, così un operatore corregge una ricetta da quaranta destinazioni in un colpo. Ogni destinazione dice cos'era: `would_write`, `refused` con le parole del gate, o `not_sent`.

### 2. Scritta in ordine, con un solo id di chiamata, e mai annullata

Poi le destinazioni partono in ordine, ciascuna da Safe writes, senza una porta di servizio. Ogni scrittura porta l'**id di chiamata** dell'applicazione. Trovi l'intera applicazione con `GET /api/writes?call=<id>`, nella traccia di audit accanto a ogni altra scrittura.

Un controllo può passare e la scrittura fallire un attimo dopo: un PLC può rispondere a una scrittura con un'eccezione, un cavo può essere staccato, o qualcuno può disarmare un tag tra il controllo e la scrittura. **La prima destinazione che non passa ferma l'applicazione.** Quelle dopo non vengono inviate e dicono `skipped`.

**Nulla di ciò che è già scritto viene annullato.** È voluto e segue la regola che segue ogni scrittura HotLoop, perché annullare è a sua volta una scrittura:

* Viene fatta senza che nessuno l'abbia chiesta.
* Arriva su un'apparecchiatura che si è già mossa.
* Arriva nel momento in cui qualcosa ha appena dimostrato che l'impianto non si comporta come previsto.

È così che una ricetta applicata a metà diventa una linea del tutto confusa. Decidere cosa farne è compito dell'operatore, e l'operatore riceve esattamente le informazioni per farlo:

```text
PARTIAL v3: 2 of 5 written before one failed, nothing undone
  1. set_mode loop.line_02_die_tic: written, verified
  2. set_setpoint loop.line_02_die_tic: written, verified
  3. set_value number.line_02_speed: failed: the device answered the write with an exception
  4. turn_on switch.line_02_heater: skipped
  5. select_option input_select.product: skipped
```

Ogni destinazione finisce in uno di quattro stati:

* `written`.
* `failed`: è partita e il dispositivo ha detto no, o non ha detto nulla, quindi non si sa se abbia preso.
* `not_sent`: il gate l'ha respinta all'ultimo momento.
* `skipped`.

L'applicazione è `applied` quando ogni destinazione è stata scritta, `partial` quando alcune lo sono state, e `failed` quando la prima non lo è stata.

La schermata Ricette offre allora **Applica le destinazioni rimanenti**. È una nuova applicazione delle destinazioni che non sono state scritte, con la stessa versione e gli stessi parametri. Viene prima controllata di nuovo nel suo insieme e registrata con un proprio id di chiamata. Il suo genitore è `application:<id>`, così le due si trovano insieme. Non è mai automatica: qualcuno guarda cos'è successo, corregge ciò che l'ha fermata e preme il pulsante.

### 3. Riletta, perché scritto non significa accettato

Un PLC può accettare una scrittura e la sua stessa logica sovrascriverla alla scansione successiva. Un registro scalato può prendere 12,34 e tenere 12,3. Dopo l'ultima scrittura, HotLoop rilegge quindi ogni valore scritto:

* Per una destinazione su un dispositivo, accetta solo una lettura **presa dopo la scrittura**. La cache che ricorda ciò che il dispositivo diceva prima non può confermare nulla.
* Legge dallo stato dell'entità. Per una valvola, un motore e un anello legge l'attributo che il servizio imposta, cioè uno di questi:
  * `current_position`, `speed`, `setpoint` o `mode`.
* Un numero corrisponde entro un milionesimo di sé stesso. Un registro float restituisce 0,1 come 0,10000000149, che è lo stesso setpoint. Tutto il resto deve corrispondere esattamente.

Ogni destinazione scritta è **`verified`** una volta riletta. È **`unconfirmed`** se non lo è stata entro `verify_sec`, e la riga dice cosa è stato letto al suo posto:

```text
  3. set_value number.line_02_speed: written, unconfirmed (not confirmed within 10s: read back 240, not 250)
```

Unconfirmed appare in **ambra**, mai in verde, nella schermata Ricette. È un avviso nel registro e nel registro di sistema. Non è un fallimento, perché il valore è partito, il dispositivo l'ha accettato, e l'applicazione resta `applied`. È una bandiera che dice di andare a controllare, perché il dispositivo non ha ancora mostrato il valore. Un helper tiene il proprio valore, quindi una destinazione helper viene verificata direttamente da esso.

La risposta torna a rilettura finita, quindi applicare una ricetta richiede fino a `verify_sec`.

## Due ricette non scrivono mai sullo stesso setpoint contemporaneamente

Due ricette che intrecciano le loro scritture sullo stesso setpoint lo lasciano a ciò che è arrivato per ultimo, che non è la ricetta di nessuno. Mentre un'applicazione scrive e rilegge, tiene quindi ogni entità che ha come destinazione. Un'altra applicazione che ne prende una di mira viene rifiutata con `409`. Il rifiuto dice quale ricetta è di mezzo: aspettala, poi applica.

Il blocco vive nel processo. Un'applicazione del Gateway e una di un processo `--mcp-stdio` accanto non si tengono a distanza a vicenda. Usa un solo scrittore, oppure tieni le ricette dell'agente e quelle degli operatori su apparecchiature diverse.

## Ogni cambiamento di ciò che una ricetta scrive è una nuova versione, e una versione non cambia mai

Il nome, la descrizione, il nodo dell'apparecchiatura e il permesso di una ricetta sono della ricetta, e cambiano sul posto. **Ciò che scrive è una versione, e una versione non viene mai modificata.** Salvare altre destinazioni, altri parametri, un'altra precondizione o un altro `verify_sec` memorizza la versione successiva e la rende corrente. La versione 3 è esattamente ciò che era il giorno in cui è stata salvata, per sempre. Ogni applicazione registra la versione e i parametri con cui è girata: ciò che è andato all'impianto martedì scorso ha sempre una risposta.

* Cambiare solo il nome, o solo la nota, non crea una versione.
* Un salvataggio fatto su una versione che qualcun altro ha nel frattempo sostituito viene rifiutato con `409`. La loro modifica non viene mai buttata via in silenzio. L'editor invia la versione che stava modificando.
* Puoi applicare una versione più vecchia scegliendola nel cassetto di applicazione o inviando `"version": 2`. L'applicazione dice che era la versione 2.
* Il cassetto Versioni mostra ogni versione con chi l'ha salvata e la sua nota. Mostra anche cosa è cambiato rispetto alla precedente, destinazione per destinazione.

Cancellare una ricetta cancella le sue versioni. Le sue applicazioni vengono conservate, perché sono ciò che è stato inviato all'impianto e quello storico sopravvive alla ricetta.

## Cattura una linea in marcia invece di digitare quaranta destinazioni

Nessuno scrive a mano una ricetta da quaranta destinazioni quando la linea sta già girando in grado A. **Cattura** prende le entità che scegli e redige una ricetta: la bozza riporta ognuna a ciò che tiene adesso, nell'ordine in cui le hai scelte:

* Il valore di un numero.
* L'acceso o spento di un interruttore.
* L'opzione di una selezione.
* La posizione di una valvola.
* La velocità di un motore.
* La modalità di un anello, e poi il suo setpoint.

Dai un nome alla bozza, la sfoltisci, trasformi in parametri i numeri che cambiano a ogni ordine e salvi.

Un'entità il cui valore non è noto, o non è affidabile, viene **rifiutata, non catturata**. Comprende una lettura di qualità diversa da buona, `unknown`, `unavailable` e un'entità disabilitata. Una ricetta costruita da una lettura non valida riscrive la lettura non valida nell'impianto ogni volta che qualcuno la applica.

## Gli operatori applicano le ricette, gli ingegneri le scrivono

Gli operatori applicano le ricette (`recipes.apply`), gli admin le scrivono (`recipes.write`) e tutti le leggono (`recipes.read`). Caricare il grado A è ciò per cui l'operatore è lì. Decidere cos'è il grado A è una scelta da ingegnere.

Una ricetta può nominare un permesso più ristretto tutto suo, come `"apply_permission": "recipes.apply.night_setback"`. Applicarla richiede allora anche quel permesso, che il ruolo operator non possiede. Aggiungilo alla lista dei permessi di ogni persona autorizzata ad applicare quella ricetta:

```json
["recipes.read", "recipes.apply", "recipes.apply.night_setback"]
```

`recipes.apply.*` concede quello di ogni ricetta, e un admin possiede tutto.

Un utente senza il permesso viene rifiutato, e **il rifiuto è registrato**: sta nella cronologia della ricetta con il suo nome, come ogni altra applicazione. L'entità scene funziona allo stesso modo.

Un agente non possiede i permessi di alcun utente, quindi **un agente non applica mai una ricetta che nomina un proprio permesso**. Può leggere la ricetta e chiedere se si applicherebbe, e la risposta dice perché no.

## Una precondizione ferma i numeri giusti nel momento sbagliato

```json
"precondition": "states['input_boolean.line_ready'] == 'on' and float(states['sensor.line_02_die_temp']) < 250"
```

La precondizione è nel linguaggio delle automazioni. Quando qualcuno preme Applica, HotLoop la valuta:

* Contro l'impianto com'è in quel momento.
* Con i parametri come `vars`.

Falso fa rifiutare la ricetta e lo dice. La precondizione protegge dall'applicare i numeri giusti nel momento sbagliato, e non è un interblocco: un interblocco vive nel PLC, dove funziona ancora quando la rete non funziona.

## Applica una ricetta da una regola, da uno script o da un agente

Una regola o uno script ne applica una con un passo `apply_recipe` (vedi [Automazioni](/it/iot/automations/)):

```json
{"type": "apply_recipe", "params": {"recipeId": "grade_a", "params": {"speed": 250}}}
```

Applica la ricetta come la regola, `automation:<id>`, o lo script, `script:<id>`, con la sorgente di quell'esecuzione su ogni scrittura. Il genitore dell'applicazione è l'esecuzione. Il passo fallisce a meno che ogni destinazione sia stata scritta. Un valore non confermato non lo fa fallire, e la traccia dice `NOT confirmed by read-back`. Anche la prova a secco di uno script controlla la ricetta.

Via MCP, la coprono tre strumenti:

* `list_recipes` mostra ogni ricetta con le sue destinazioni e i suoi parametri.
* `validate_recipe` chiede se una si applicherebbe adesso.
* `apply_recipe` la applica, con un motivo **obbligatorio**.

Le scritture di un agente portano la sorgente `mcp`, quindi il gate si applica a ognuna. Con le scritture disattivate (`HOTLOOP_ALLOW_WRITES`), `apply_recipe` viene rifiutato prima che venga controllato qualsiasi cosa. Vedi [Accesso degli agenti](/it/iot/mcp/#ricette).

## Ogni ricetta è un'entità che puoi vedere, applicare e usare come trigger

Ogni ricetta è un'entità `scene`. Il suo stato è l'ora della sua ultima applicazione che ha scritto qualcosa, oppure `unknown` prima della prima. I suoi attributi dicono com'è andata la più recente:

* `last_result`, `last_version`, `last_applied_by` e `last_application`.
* `unconfirmed`, quando altrettanti valori di un'applicazione riuscita non sono stati riletti.

La sua tessera ha un pulsante Applica, e `scene.turn_on` la applica, con `params` e `version` nei dati. Una regola può scattare sul suo stato, che si muove una volta per ogni applicazione che ha scritto qualcosa. Cancellare una ricetta rende orfana la sua entità, come cancellare uno script.

## Lo storico conserva ogni applicazione, rifiuti compresi

Ogni applicazione, comprese quelle rifiutate, è una riga di `recipe_applications`. La riga contiene la ricetta, la versione e i parametri, chi l'ha applicata, da dove e perché, e anche l'id di chiamata, cosa è diventata ogni destinazione e se è stata riletta.

La riga viene aperta prima della prima scrittura e chiusa dopo la rilettura. Un'applicazione in cui il processo muore a metà dice quindi comunque di essere partita. Il successivo avvio del Gateway la segna `failed`, `interrupted by restart`, con il suo id di chiamata nell'audit delle scritture. Nulla la riprende.

Ogni applicazione è una riga nel registro di sistema sotto la scena. È anche una voce del [registro](/it/iot/logbook/), di tipo `recipe`, accanto alle scritture che ha fatto. Lo storico di una ricetta conserva le sue 5000 applicazioni più recenti.

## Ogni processo vede ogni cambiamento

Ogni cambiamento di una ricetta e ogni applicazione viene annunciato a ogni processo sul database. Una ricetta salvata su un pod è quella che applica l'altro. Un'applicazione fatta da un processo `--mcp-stdio` muove l'entità scene del Gateway.

## Ricette, versioni e applicazioni tornano con ogni backup

Le ricette, ogni versione e ogni applicazione sono nei backup e tornano esattamente com'erano. Un'applicazione che il backup ha colto a metà torna `applying`. Viene segnata `failed` al primo avvio, come dopo un crash. Vedi [Backup e ripristino](/it/iot/backup/).

## Ogni route delle ricette in un'unica tabella

[L'API HTTP](/it/iot/api/#ricette) ha ogni route. In breve:

| <span class="sr-only">Dettagli</span> | <span class="sr-only">Dettagli</span> |
|---|---|
| `GET /api/recipes` | ogni ricetta, il suo contenuto attuale e l'ultima applicazione |
| `POST /api/recipes` | crearne una, come versione 1 |
| `POST /api/recipes/capture` | una bozza da ciò che le entità contengono adesso |
| `PUT /api/recipes/{id}` | salvare; un nuovo contenuto è una nuova versione |
| `GET /api/recipes/{id}/versions` | ogni versione, com'è stata salvata |
| `POST /api/recipes/{id}/validate` | verrebbe applicata adesso? non viene scritto nulla |
| `POST /api/recipes/{id}/apply` | applicarla: `200` applicata, `409` rifiutata, `502` parziale o non riuscita |
| `GET /api/recipes/{id}/applications` | ogni applicazione, rifiuti compresi |
