---
title: "Script di procedura"
description: "Scrivi un ciclo una volta, dagli un nome e avvialo da regola, schermata o MCP. La prova a vuoto usa il vero cancello di scrittura prima di muovere nulla."
---

Ogni stabilimento ha una manciata di procedure che esegue sempre esattamente allo stesso modo. Il ciclo CIP, la pulizia di linea e il cambio verso il prodotto B ne sono tre. Il giorno in cui una quarta automazione riceve una copia e solo tre ricevono la correzione è il giorno in cui ti morde. Scrivi quindi la procedura una volta, le dai un nome, e tutto ciò che ne ha bisogno la chiama con quel nome:

* Un operatore, dalla schermata Script.
* Una regola, con un passo `call_script`.
* Un agente, con `run_script`.
* Qualsiasi altra cosa, tramite `POST /api/services/script/turn_on`.

Uno script parla il linguaggio delle automazioni e gira sullo stesso esecutore di sequenze delle azioni di una regola. Ogni scrittura che fa passa da Safe writes. Non ha una porta di servizio, e non l'ha mai avuta.

## Uno script è una sequenza con nome e input tipizzati

```json
{
  "id": "cip_cycle",
  "name": "CIP cycle",
  "description": "Caustic wash, rinse, done. Tank must be empty.",
  "fields": [
    {"name": "minutes", "label": "Wash time", "type": "number", "min": 5, "max": 60, "step": 5, "unit": "min", "required": true},
    {"name": "circuit", "type": "select", "options": ["tank_1", "tank_2"], "default": "tank_1"}
  ],
  "sequence": [
    {"type": "condition", "params": {"expression": "float(states['sensor.cip_tank_level']) < 5"}},
    {"type": "call_service", "params": {"entityId": "switch.cip_pump", "service": "switch.turn_on"}},
    {"type": "delay", "params": {"seconds": 5}},
    {"type": "wait", "params": {"expression": "float(states['sensor.cip_return_temp']) > 70", "timeoutSec": 900}},
    {"type": "log_event", "params": {"message": "CIP on {{ vars.circuit }} for {{ vars.minutes }} minutes"}},
    {"type": "call_service", "params": {"entityId": "switch.cip_pump", "service": "switch.turn_off"}}
  ],
  "mode": "skip",
  "maxRuntimeSec": 1800
}
```

* **`id`** è composto da lettere minuscole, cifre e trattini bassi, e inizia con una lettera. È anche l'id oggetto della sua entità: questo è quindi `script.cip_cycle`, e non cambia mai.
* **`fields`** sono ciò che un'esecuzione accetta. Sono gli stessi input tipizzati che ci sono ovunque in HotLoop:
  * `number` con `min`, `max`, `step` e `unit`.
  * `text` con `max_length` e `pattern`.
  * `boolean`.
  * `select` con `options`.
  * `entity` con i `domain` che accetta.
  * `duration` (secondi, oppure `90s`, `1h30m`).
  * `alarm` e `tag`.

  Ogni campo può essere `required` o avere un `default`. Un valore predefinito che il suo stesso campo rifiuterebbe viene rifiutato al salvataggio. Un passo legge un campo come `vars.<name>`.
* **`sequence`** è l'intero linguaggio delle automazioni, e [Automazioni](/it/iot/automations/) ha ogni passo. I tipi di passo sono:
  * `call_service`, `write_tag`, `condition`, `wait` e `stop`.
  * `call_script`, `set_variable`, `delay`, `log_event` e gli altri.
* **`mode`** e **`maxRuntimeSec`** sono più sotto.

Uno script viene compilato al salvataggio, come una regola. Tutto questo viene rifiutato al salvataggio:

* Un passo che non si decodifica.
* Un'espressione che non compila.
* Un'attesa più lunga di quanto un'esecuzione possa reggere.
* Un campo privo di senso.

Lo scopri nell'editor, non alle 3 di notte con la pompa a metà lavaggio.

## I campi vengono controllati e mai corretti, quindi il valore è quello che qualcuno ha inserito

Prima che giri il primo passo, HotLoop controlla ciò che l'esecuzione ha ricevuto rispetto ai campi. Ogni valore deve essere di quelli che il suo campo accetta, e ogni campo obbligatorio deve esserci. Un campo che lo script non ha è un errore, non qualcosa che si ignora in silenzio.

**Un valore non viene mai spostato per adattarlo.** Questi vengono rifiutati, non corretti:

* 70 minuti su un campo il cui massimo è 60 viene rifiutato, non ridotto a 60.
* `"12"` per un numero viene rifiutato, non interpretato.
* 12,5 su un passo di 5 viene rifiutato, non arrotondato.

Il valore che poi comanda l'apparecchiatura è esattamente quello che qualcuno ha inserito, oppure non gira nulla. Un'esecuzione rifiutata non lascia alcuna esecuzione, perché nulla è partito.

## Esegui uno script dalla schermata, da una tessera, dall'API, da una regola o da un agente

| Da | Come | Richiede |
|---|---|---|
| La schermata Script | **Esegui** sulla sua scheda, compila il modulo | `scripts.run` |
| La sua entità | **Esegui** sul suo riquadro, oppure `POST /api/services/script/turn_on` con i campi come dati | `scripts.run` |
| L'API | `POST /api/scripts/{id}/run` con `{"fields": {...}, "reason": "..."}` | `scripts.run` |
| Una regola | un passo `call_script` | il permesso della regola stessa |
| Un agente | `run_script` tramite MCP | scritture MCP attive |

Gli operatori eseguono gli script e gli admin li scrivono. Eseguire il ciclo CIP è per questo che c'è il pulsante. Decidere quali valvole apre il ciclo CIP è una scelta da ingegnere, e resta tale.

Un'esecuzione risponde appena è partita, con il suo id. Chiedile di `wait` e risponde quando finisce: la risposta porta il suo esito e la traccia di ogni passo. **Ferma** annulla ogni esecuzione dello script dov'è, in ogni processo, compresa un'attesa o un ritardo. Usa `POST /api/scripts/{id}/stop` o `script.turn_off`. Tutto ciò che un passo aveva già scritto resta scritto. Annullare è anch'essa una scrittura, fatta senza che nessuno l'abbia chiesta, su un'apparecchiatura che si è già mossa: è la decisione dell'operatore, non nostra.

## Ogni scrittura passa dal cancello

Uno script gira come **`script:<id>`**. Ogni scrittura che fa, ogni chiamata di servizio e ogni riga di log portano quel nome come attore. Ogni scrittura è registrata a suo nome in `GET /api/writes`, rifiutata o no. La **sorgente** è chi ha avviato l'esecuzione: `ui` dalla schermata, `automation` da una regola, `mcp` da un agente.

Conta perché il gate decide in base alla sorgente: uno script che un agente avvia scrive quindi come `mcp`. Con `HOTLOOP_ALLOW_WRITES` disattivato, ogni sua scrittura viene rifiutata, e lo sarebbe anche il `write_tag` dell'agente. `run_script` e il `script.turn_on` di un agente rifiutano subito in quel caso: non eseguono uno script di cui ogni scrittura rimbalzerà.

L'esecuzione registra chi l'ha chiesta (`actor`), come (`source`) e cosa l'ha chiamata (`parent`: `automation_run:812`, `script_run:77`). Puoi risalire da una scrittura alla regola, allo script e alla persona o all'agente che c'è dietro.

## Controlla uno script contro l'impianto reale prima di eseguirlo

Usa `POST /api/scripts/{id}/run?dry_run=true`, **Controlla prima** nel cassetto di esecuzione, oppure `run_script` con `dryRun`. I campi vengono controllati allo stesso modo. Poi ogni passo viene percorso contro l'impianto com'è adesso:

* Ogni `write_tag` e `call_service` viene sottoposto ai controlli propri di Safe writes, lo stesso codice che esegue la scrittura vera. Una prova a secco non può quindi dire sì a qualcosa che la scrittura vera rifiuterebbe. Nulla viene scritto e nulla viene registrato.
* Una `condition` viene valutata adesso, e una falsa termina il percorso dove terminerebbe l'esecuzione.
* Un `set_variable` viene legato, così i passi successivi vedono ciò che vedrebbero.
* Un `call_script` percorre lo script che chiama, con i suoi passi numerati sotto la chiamata (`3.1`, `3.2`).
* Un `wait`, un `delay` e tutto ciò che non scrive su nessuna apparecchiatura è `not_checked`: per esempio un messaggio, una chiamata HTTP e un allarme sollevato. Una prova a secco non aspetta quindici minuti per dirti cosa leggerà il serbatoio allora.

La prima scrittura che verrebbe rifiutata termina il percorso, perché terminerebbe l'esecuzione. La risposta lo dice con le parole del gate: `step 2 (call_service): cip/pump: this tag is not marked writable`.

Una prova a secco pulita è un consiglio, non una promessa. Un dispositivo può cadere e qualcuno può disarmare un tag. Un'attesa dà all'impianto tutto il tempo di cambiare idea tra il tuo controllo e il passo.

## Le modalità di esecuzione decidono cosa fa una seconda esecuzione

La modalità dice cosa chiedeva un'esecuzione mentre un'altra esecuzione dello stesso script è in corso. Usa le stesse parole di una regola, con una differenza.

| Modalità | Una seconda esecuzione |
|---|---|
| `skip` | rifiutata, `409`, e una esecuzione `skipped` nella cronologia che dice perché. **Il valore predefinito**, e la risposta giusta per qualunque cosa comandi apparecchiature |
| `queue` | aspetta il suo turno e parte quando quella davanti è finita. Un solo posto: una terza viene rifiutata |
| `restart` | annulla quella in corso dov'è, poi parte quando si è fermata. Due esecuzioni non si sovrappongono mai |
| `parallel` | gira in parallelo |

La coda di una regola scarta in silenzio l'esecuzione in attesa più vecchia, e quella di uno script rifiuta ad alta voce la più recente. Una regola è fatta scattare da un trigger a cui non importa. Qualcuno, o qualcosa, chiede uno script e può aspettare la risposta: «la tua esecuzione non è mai avvenuta, in silenzio» non è una risposta.

Un passo `call_script` che aspetta uno script occupato fallisce (`script busy`). Un passo che non aspetta lo annota nella traccia e prosegue: tutto ciò che doveva fare era avviare lo script.

`maxRuntimeSec` limita una singola esecuzione, e vale cinque minuti quando è zero. Un'esecuzione che lo supera è `timed_out`, sia tra un passo e l'altro sia nel mezzo di un'attesa.

## Gli script che ne chiamano altri si fermano prima del ciclo

Un passo `call_script` esegue uno script da una regola o da un altro script. Con `wait`, il passo assume l'esito dello script come proprio. Lo script fa parte dell'esecuzione che l'ha chiamato: annulla il chiamante, o lascialo scadere, e anche lo script che sta aspettando si ferma. Senza `wait`, lo script viene avviato e lasciato finire da solo.

Due limiti impediscono a uno script di andare in ciclo:

* **Uno script che richiamerebbe se stesso viene rifiutato al salvataggio**, direttamente o attraverso qualsiasi catena di altri script. Il rifiuto dice `script b would call itself: b calls a calls b`. Lo stesso vale per una modifica che chiude un ciclo.
* **Cinque livelli di profondità, in esecuzione.** Un sesto script in una catena fa fallire il passo che l'avrebbe chiamato, e la catena con esso. Un ciclo può superare il salvataggio quando due processi salvano le sue due metà nello stesso istante: lo intercetta l'esecuzione. Uno script già in corso nella propria catena viene rifiutato, non eseguito una seconda volta.

## Ogni script è un'entità che puoi vedere, eseguire e usare come trigger

Ogni script è un'entità, `script.<id>`, piattaforma `script`. Il suo stato è `on` mentre una sua esecuzione è in corso, in qualsiasi processo, e `off` quando non ce n'è nessuna. I suoi attributi portano il suo `mode`, i suoi `fields` e quante esecuzioni sono in corso (`current`). Dicono anche quando è partito l'ultima volta e come è finita.

L'entità è nella schermata Entità con un pulsante **Esegui**, in `list_entities` via MCP e in `/api/states`. Una regola può avere un trigger di stato su di essa: «quando il ciclo CIP va a off, registra il lotto». Cancellare uno script rende orfana la sua entità, come cancellare una definizione di allarme. Un admin cancella l'orfana quando più nulla vi fa riferimento.

## La cronologia delle esecuzioni mostra chi ha eseguito cosa, e come è finita

Ogni esecuzione è una riga di `script_runs`. La riga contiene chi l'ha eseguita e come, e i campi ricevuti dopo il controllo. Contiene la traccia di ogni passo, con gli input risolti e non i template, e come è finita l'esecuzione e perché.

La leggi tramite `GET /api/scripts/{id}/runs` e il cassetto di esecuzione. Il [registro](/it/iot/logbook/) mostra le esecuzioni degli script come tipo `script`, e le trova tramite l'entità dello script o tramite qualsiasi cosa un'esecuzione abbia scritto. La cronologia conserva le 500 esecuzioni più recenti di ogni script, lo stesso limite delle esecuzioni delle automazioni.

La riga di un'esecuzione viene aperta prima del suo primo passo e chiusa dopo l'ultimo. Quando il processo si ferma, annulla ogni esecuzione in corso dov'è e registra `cancelled: interrupted by restart`. Un crash può troncare un'esecuzione senza nessuno che ne chiuda la riga: il Gateway la segna allo stesso modo al successivo avvio.

**Nulla riprende un'esecuzione.** Continuare dal passo quattro di un ciclo CIP un'ora dopo, senza che sia stato chiesto, è peggio che dire che si è fermato: l'impianto è andato avanti.

## Più di un processo esegue script, e tutti sono d'accordo

Il Gateway e un processo `--mcp-stdio` accanto (o due pod durante un rollout) eseguono entrambi script. Lo stato di un'esecuzione vive nel database, e ogni processo ascolta i cambiamenti su `hotloop_script`. Quindi:

* Uno script avviato in un processo risulta `on` nell'entità di ogni processo.
* Uno script salvato su un pod è lo script sull'altro. Le sue esecuzioni lì vengono annullate se i suoi passi sono cambiati.
* **Ferma** ferma ogni esecuzione, in ogni processo.

Una modalità di esecuzione è tenuta per processo. Due processi possono ciascuno avviare un'esecuzione di uno script `skip` nello stesso istante. Quando l'helper di un agente e la schermata dell'operatore eseguono la stessa procedura nello stesso secondo, è il tuo team a decidere cosa succede: nessun nostro lock lo risolve.

## Gli script e le loro esecuzioni tornano con ogni backup

`scripts` e `script_runs` sono in ogni backup e tornano con il ripristino, con la cronologia. Un'esecuzione che il backup ha colto a metà torna `running`. Viene segnata `interrupted by restart` al primo avvio, come ogni altra. Vedi [Backup e ripristino](/it/iot/backup/).

## Permessi di ogni route degli script, per ruolo

Ogni route, il suo permesso e le sue risposte sono in [l'API HTTP](/it/iot/api/#script).

| Permesso | visualizzatore | operatore | amministratore |
|---|---|---|---|
| `scripts.read`: elencarli, le loro esecuzioni | sì | sì | sì |
| `scripts.run`: eseguire, prova a vuoto, fermare, `script.turn_on`/`turn_off` | no | sì | sì |
| `scripts.write`: creare, modificare, eliminare | no | no | sì |
