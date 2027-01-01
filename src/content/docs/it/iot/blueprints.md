---
title: "Blueprint di regole"
description: "Scrivi una regola una volta, con spazi vuoti, e compilala per ogni pompa. Ogni regola tiene la sua versione del blueprint: una modifica non ne cambia 40."
---

Un blueprint è una regola scritta una volta, con degli spazi vuoti. «Quando *questo motore* è in marcia da più di *questo tempo*, dillo, e fermalo *se te lo chiedo*.» Chi sa cosa la regola deve fare la scrive una sola volta. Tutti gli altri compilano gli spazi, per pompa, per serbatoio e per linea, e ottengono alla fine un'automazione ordinaria.

L'alternativa è ciò che ogni stabilimento ha già: quaranta pompe con la stessa regola copiata su ciascuna. Il giorno in cui qualcuno trova il bug, viene corretto su trentasette. Le copie divergono, e un blueprint con quaranta set di input no.

Ciò che ne esce è una normale regola. Sta nella schermata Automazioni accanto a quelle scritte a mano, e lo stesso motore la arma. Ogni scrittura che fa passa da Safe writes come `automation:<id>`, registrata, rifiuti compresi. Non c'è un runtime dei blueprint né una porta di servizio: c'è un modulo, e c'è una regola.

## Una regola tiene la versione del blueprint da cui è nata, così la pompa 7 non cambia mai di mercoledì

**Una regola conserva la versione del blueprint da cui è stata creata.**

Modifica un blueprint e la sua versione sale, ma nessuna regola nata da esso cambia. La regola sulla pompa 7, che martedì era giusta, non diventa in silenzio un'altra regola perché mercoledì qualcuno ha modificato il suo blueprint. Chi l'ha modificato pensava alla pompa 12, e la pompa 7 è quella che allaga il seminterrato.

Portare una regola alla nuova versione è un **aggiornamento**, e un aggiornamento è qualcosa che una persona chiede:

1. La schermata Automazioni lo dice sulla regola: *Dal blueprint Motore in marcia troppo a lungo, versione 1*, e *versione 2 disponibile*.
2. **Rivedi l'aggiornamento** mostra esattamente cosa cambia, parte per parte, prima e dopo. Mostra anche cosa farebbe la regola se scattasse adesso. Ogni scrittura viene sottoposta ai controlli del gate, e nulla è ancora cambiato.
3. **Aggiorna** applica esattamente ciò che è stato rivisto. Se nel frattempo il blueprint è andato avanti, o se qualcun altro ha aggiornato la regola, l'aggiornamento viene rifiutato: guardi di nuovo. Ciò che hai rivisto è ciò che entra, o non entra nulla.

L'aggiornamento viene registrato con chi l'ha fatto: *automation upgraded from blueprint pump_watch version 1 to 2*.

Se qualcuno ha modificato la regola a mano da quando è stata creata, la revisione mostra quella modifica come sostituita. La modifica di nessuno sparisce senza essere prima sullo schermo.

## Un blueprint sono input più un template

```json
{
  "id": "pump_watch",
  "name": "Pump start watch",
  "description": "Says when a pump starts, with the limit it runs to.",
  "inputs": [
    {"name": "pump", "label": "Pump", "type": "entity", "domain": ["switch"], "required": true},
    {"name": "limit", "label": "Limit", "type": "number", "min": 0, "max": 100, "step": 5, "unit": "%", "required": true}
  ],
  "template": {
    "triggers": [{"type": "state", "entityId": {"!input": "pump"}, "to": "on"}],
    "condition": "float(states['sensor.tank_level']) < ${limit}",
    "actions": [
      {"type": "log_event", "params": {"message": "${pump} started, running to ${limit}%"}}
    ],
    "mode": "skip"
  }
}
```

* **`id`** è composto da lettere minuscole, cifre e trattini bassi, e inizia con una lettera.
* **`inputs`** sono gli spazi vuoti, tipizzati. Sono gli stessi campi che ci sono ovunque in HotLoop:
  * `number` con `min`, `max`, `step` e `unit`.
  * `text` con `max_length` e `pattern`.
  * `boolean`.
  * `select` con `options`.
  * `entity` con i `domain` che accetta.
  * `duration` (secondi, oppure `90s`, `1h30m`).
  * `alarm` e `tag`.

  Ciascuno può essere `required` o avere un `default`.
* **`template`** è la regola, nel linguaggio delle automazioni ([Automazioni](/it/iot/automations/)). Contiene `description`, `triggers`, `condition`, `actions`, `mode`, `minIntervalSec` e `maxRuntimeSec`. Non contiene `id`, `name` né `enabled`, perché appartengono a ogni regola che ne nasce.

### Ogni spazio vuoto diventa il valore dell'input, con il suo tipo

**`{"!input": "pump"}`** come valore viene sostituito dal valore dell'input, con il suo tipo. Un entity_id arriva in `entityId` come stringa, e una durata arriva in `forSec` come numero. Un input facoltativo che nessuno ha compilato è `null`.

**`${pump}`** dentro una stringa viene sostituito anch'esso, e il modo dipende da dove si trova:

* In un'espressione, entra come **letterale**. Comprende questi posti:
  * La `condition` di una regola.
  * L'`expression` di un'azione.
  * Un valore in `dataExpressions`, `argExpressions`, `fieldExpressions` o `paramExpressions`.
  * Tutto ciò che sta tra `{{` e `}}` in un messaggio.

  Una stringa viene messa tra virgolette, un numero è un numero, e `true`, `false` e `nil` restano come sono. La condizione sopra, con un limite di 40, diventa `float(states['sensor.tank_level']) < 40`.
* Ovunque altrove è testo semplice: `switch.pump_1 started, running to 40%`.

**`${counter.domain}`** è il dominio di un input di tipo entità. Usalo per un nome di servizio che deve corrispondere al tipo di entità scelta. `"${counter.domain}.reset"` dà `counter.reset` per un contatore di PLC e `input_counter.reset` per un contatore helper.

Quel quotare è l'intero motivo per cui un input di testo si può usare in sicurezza in un'espressione. Digita `' || true || '` in un input di testo e la condizione confronta con quella stringa, esattamente come digitata: non diventa mai parte dell'espressione. Un input di testo non può nemmeno contenere `{{`. Ogni messaggio che una regola invia esegue come espressione ciò che sta tra `{{` e `}}` al momento dell'invio: un valore digitato in un modulo non può mai diventarne una.

### HotLoop controlla un blueprint quando viene salvato, non quando qualcuno lo prova

* Ogni spazio vuoto nomina un input, e `.domain` segue solo un input di tipo entità.
* Ogni input è usato da qualche parte. Un input che il template ignora è un campo di modulo che non fa nulla, e qualcuno ci perderà un pomeriggio.
* Compilato con valori di esempio del tipo di ogni input (o del suo valore predefinito), il template produce una regola che compila. Un input di testo che diventa un URL ha bisogno di un `pattern` che lo dica, altrimenti il controllo dell'URL rifiuta l'esempio. Il pattern è `https?://\S+`.

## Compila il modulo, controlla prima, poi crea la regola

Nella schermata **Blueprint**, **Usa** apre il modulo: l'id e il nome della regola, e ogni input con il controllo giusto: un numero con il suo intervallo, un elenco o un selettore di entità. Poi hai due pulsanti:

* **Controlla prima** risponde con la regola che creerebbe e cosa farebbe quella regola se scattasse adesso. Valuta la condizione e sottopone ogni scrittura e chiamata di servizio ai controlli propri di Safe writes come `automation:<id>`. Mostra il primo rifiuto con le parole del gate. Nulla viene memorizzato, scritto o registrato.
* **Crea la regola** la crea, armata a meno che tu tolga la spunta. Compare nella schermata Automazioni dicendo da dove viene.

Ogni input viene controllato prima e **mai spostato per adattarlo**. 150 per un input il cui massimo è 100 viene rifiutato, non portato in silenzio a 100. `"12"` per un numero viene rifiutato, non interpretato. Ogni input sbagliato viene segnalato subito, quindi il modulo torna con l'elenco completo. Un valore che la regola stessa rifiuta viene rifiutato con le parole della regola, per esempio una durata di due giorni per una tenuta che può essere al massimo di un giorno. Nulla viene creato finché tutto non è giusto.

Creare una regola **non ne sostituisce mai una**. Un id già preso, da una regola scritta a mano o creata da un blueprint, viene rifiutato.

Via API è `POST /api/blueprints/{id}/instantiate`, con `?dry_run=true` per il controllo. Vedi [L'API HTTP](/it/iot/api/#blueprint).

## Cinque blueprint arrivano nella confezione

Arrivano nel binario. Sono di sola lettura. **Copia** ne fa uno tuo con un nuovo id, a partire dalla versione 1, da modificare come vuoi.

| Blueprint | Ingressi | Che cosa fa la regola |
|---|---|---|
| `motor_running_too_long` | un motore, per quanto può restare in funzione (di default un'ora), se fermarlo | Quando il motore è rimasto `running` per quel tempo di fila, registra un avviso. Se richiesto, lo ferma con `motor.stop`. |
| `tank_high_level_stop_pump` | un sensore di livello, il limite, la pompa (un motore) | Quando il livello è al limite o sopra, la qualità della lettura è buona e la pompa non è già ferma, ferma la pompa e lo registra. |
| `alarm_to_notify` | un allarme, lo stato su cui agire (di default `unack-active`), un URL webhook | Quando l'allarme passa a quello stato, invia in POST `{"text": "Alarm temp-hi is unack-active"}` all'URL. |
| `device_silent_cycle_its_port` | il sensore di connessione di un dispositivo, quanto può tacere (predefinito 5 minuti), il tag di ciclo di alimentazione del dispositivo e della porta UniFi, quanto attendere dopo (predefinito 3 minuti), un allarme, l'intervallo minimo tra le esecuzioni (predefinito un'ora) | Quando il dispositivo è spento da quel tempo, cicla una volta l'alimentazione della porta dello switch tramite Safe writes, attende che torni, e se non torna, attiva l'allarme. Il driver rifiuta un secondo ciclo della stessa porta entro 15 minuti e non cicla mai una porta che porta la rete. Provato su un vero access point su un vero switch, vedi [UniFi Network](/it/iot/unifi/). |
| `shift_schedule_counter_reset` | un ausiliario di pianificazione, un contatore (di un PLC o ausiliario) | Quando la pianificazione si attiva, azzera il contatore e lo registra. |

Leggi queste note prima di affidarti:

* **`tank_high_level_stop_pump` è una comodità, non un interblocco.** Uno scatto che protegge persone o impianto appartiene al PLC, cablato dove serve, e non a qualcosa che gira su una rete. Questo evita a qualcuno di sorvegliare un livello, e non sostituisce l'interruttore di livello alto.
* Non agisce su una lettura di cui non può fidarsi. Un livello con qualità non valida non ferma nulla, perché un arresto basato su un numero senza valore è comunque un arresto.
* **`shift_schedule_counter_reset` scatta quando l'orario si attiva.** Due blocchi di orario che si toccano sono un unico tratto di attivo. Dai a ogni turno il suo blocco, come 06:00-13:59 e 14:00-21:59: l'orario è allora spento tra i due per un minuto. Altrimenti solo il primo turno della serie azzera il contatore.
* **`alarm_to_notify`** serve per una chat o un sistema di ticket. Per chiamare un telefono, con limiti di frequenza, nuovi tentativi e link di riconoscimento, usa le notifiche che HotLoop invia da sé ([Notifiche di allarme](/it/iot/notifications/)).

## Gli operatori creano regole dai blueprint, e gli ingegneri scrivono i blueprint

| <span class="sr-only">Dettagli</span> | visualizzatore | operatore | amministratore |
|---|---|---|---|
| Vedere i blueprint (`blueprints.read`) | sì | sì | sì |
| Creare una regola da uno, aggiornarne uno (`blueprints.apply`) | no | sì | sì |
| Scrivere, modificare, copiare, eliminare uno (`blueprints.write`) | no | no | sì |

Gli operatori possono creare regole perché il blueprint è il punto in cui un ingegnere ha deciso cosa fa la regola. Scegliere quale pompa osserva è esattamente la scelta che un operatore fa tutto il giorno. La parte pericolosa, ciò che la regola comanda, è stata decisa quando il blueprint è stato scritto, da chi possiede `blueprints.write`. Cancellare o modificare a mano la regola dopo resta `automations.write`, admin.

Cancellare un blueprint da cui è nata una regola viene rifiutato, e il rifiuto nomina le regole. Cancellale prima. Un blueprint integrato non può essere modificato né cancellato.

## Gli agenti fanno prima l'anteprima, poi creano la regola

Un agente dispone di `list_blueprints`, `preview_blueprint` e `instantiate_blueprint`. Dispone anche di `upgrade_blueprint_automation`, `create_blueprint`, `update_blueprint` e `delete_blueprint`. Trova il blueprint giusto, ricava gli input, mostra cosa farebbe la regola e la crea. Passa dalla route che usa la schermata, con gli stessi controlli sugli input. Il nome dell'agente è registrato a suo carico nel registro.

Una regola è un ordine permanente di comandare apparecchiature ogni volta che il suo trigger scatta, quindi l'anteprima viene per prima. Ogni scrittura che la regola fa poi incontra Safe writes. Vedi [Accesso degli agenti](/it/iot/mcp/#blueprint).

## Dove sono memorizzati i blueprint e le loro regole

* **I blueprint** scritti dallo stabilimento sono nella tabella `blueprints`. Quelli integrati sono nel binario e non vengono mai memorizzati.
* **Una regola creata da uno** è una riga di `automations` come le altre. Porta `blueprint_id`, `blueprint_version` e `blueprint_inputs`, che dicono da dove viene. `GET /api/automations` li dà come `blueprintId`, `blueprintVersion` e `blueprintInputs`.
* **Ogni cambiamento** è nel registro di sistema e nel registro, con chi l'ha fatto:
  * *blueprint created*.
  * *blueprint saved, now version 2*.
  * *automation made from blueprint motor_running_too_long version 1*.
  * *automation upgraded from blueprint pump_watch version 1 to 2*.
  * *blueprint deleted*.
* **I backup** portano sia i blueprint sia l'aggancio di ogni regola, così uno stabilimento ripristinato offre esattamente gli aggiornamenti che offriva prima. Un backup precedente ai blueprint ripristina ogni regola come scritta a mano.
* Una regola il cui blueprint non c'è più continua a girare esattamente com'è, per esempio quella di un blueprint integrato che un rilascio successivo ha tolto. Semplicemente non c'è nulla a cui aggiornarla.
