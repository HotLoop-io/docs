---
title: "Test accanto ai flussi"
description: "Scrivete un file di test accanto a un flusso, eseguitelo su un orologio simulato, subordinate il deploy al suo esito: nulla esce dal test."
---

"La mia modifica ha rotto la linea?" trova risposta prima della distribuzione, da chi fa la modifica, e non alle 3 di notte da chi è di reperibilità. Per questo un flusso può avere dei test. Sono YAML che vive accanto al file del flusso e passa per la stessa revisione:

```yaml
# line3.test.yaml
flows: line3.json            # relative to this file; flows.json if you leave it out
tests:
  - name: a high reading raises the alarm and nothing else
    inject:
      - node: reading                  # by name or by id
        msg: {topic: line3/temp, payload: 92.5}
    expect:
      - node: over limit?              # the Switch
        port: 1
        msg: {payload: 92.5}
        within: 500ms
      - node: over limit?
        port: 2
        nothing: true
      - node: alarm out                # a Debug: checked on what it received
        msg: {payload: HIGH}

  - name: a negative reading is caught, not alarmed on
    inject:
      - node: reading
        msg: {payload: -4}
    expect:
      - node: errors                   # a Catch node
        error: "out of range"
```

```bash
hotloop-flow test -junit report.xml line3.test.yaml
```

```
--- PASS: a high reading raises the alarm and nothing else (0.00s)
--- PASS: a negative reading is caught, not alarmed on (0.00s)
ok	line3.test.yaml	2 passed, 0 failed, 0 errors (0.00s)
```

Sono il vero runtime e i veri nodi, dentro il processo, senza server e senza editor. Ogni test ha un runtime tutto suo, quindi nulla di ciò che un test lascia in un Delay o in un contesto passa al successivo.

- **`inject`** inserisce messaggi, in ordine, ciascuno gestito prima che entri il successivo. Un nodo con un ingresso lo riceve lì. Una sorgente come Inject o MQTT In lo invia dalla sua prima uscita come se l'avesse prodotto. A un nodo Inject senza messaggio viene premuto il pulsante.
- **`expect`** osserva l'uscita di un nodo, contando le porte da 1 come fa l'editor. Un nodo senza uscite, come un Debug, viene verificato su ciò che ha ricevuto. Un'istanza di sottoflusso è osservata sulle sue uscite, da qualunque punto al suo interno provengano.
- **`msg`** è ciò che il messaggio deve contenere. Ogni proprietà che indicate deve esserci con quel valore, fino in fondo. Tutto il resto del messaggio viene ignorato, così un test sul payload continua a passare quando qualcuno inizia a impostare `msg.topic`. **`assert`** è un'espressione JSONata che deve risultare vera, per i controlli che un letterale non può fare. **`error`** è il testo che deve contenere l'errore catturato da un nodo Catch.
- **`within`** è una scadenza. Un messaggio che arriva in ritardo fallisce, e l'errore dice di quanto. **`nothing: true`** e **`count: N`** vengono controllati quando il flusso è diventato silenzioso, perché solo allora "non è uscito nulla" significa qualcosa. Due aspettative su una porta sono due messaggi, in quell'ordine.

Un test finisce non appena è successo tutto ciò che attende e il flusso non ha più nulla da fare. Il `timeout` è di 5 secondi salvo diversa indicazione, sull'orologio del test, che è la sezione successiva.

Un fallimento dice che cosa è uscito al suo posto e dove differisce:

```
--- FAIL: the alarm says LOW (0.00s)
    expect 1: debug "alarm out" (alarm-out): 1 message(s) received and none matched; the first one differs at msg.payload: wanted "LOW", got "HIGH"
      at 0s: {"payload":"HIGH","topic":"line3/temp"}
```

Un test che non può girare è un errore, non un successo. Le cause sono un nodo nominato che non è nel flusso, un nome condiviso da due nodi, una porta che il nodo non ha o un nodo del flusso che non parte. Lo è anche una chiave scritta male. `expcet:` viene rifiutato quando il file è letto. Un refuso ignorato in silenzio lascerebbe un test senza nulla da controllare, e un test senza nulla da controllare passa. Stato di uscita 1 per tutto ciò che non sia una riuscita completa, e `-junit` scrive il report che legge ogni sistema di CI.

## Sull'orologio del test

Nessuno esegue una suite di test che aspetta un Delay di cinque minuti, quindi un test non aspetta. Tiene un proprio orologio e lo porta direttamente alla prossima cosa che qualcosa nel flusso sta aspettando. Può essere un Delay che rilascia, il secondo messaggio di un Trigger, un Inject a intervallo o a crontab, un Join o un Batch che va in timeout, o un Link Call che rinuncia. Il timer scatta e il flusso gestisce ciò che ha inviato. Solo allora l'orologio cerca ciò che scade dopo, nello stesso ordine che avrebbero preso i minuti veri. Cinque minuti di Delay sono un passo e circa un millisecondo.

```yaml
  - name: a reading at 4m pushes the watchdog's off out to 9m
    clock: 2026-10-05T06:00:00Z     # when the test starts; the real time if you leave it out
    timeout: 20m
    inject:
      - {node: watchdog, msg: {payload: reading}}
      - {node: watchdog, msg: {payload: reading}, at: 4m}   # at: on the test's clock
    expect:
      - {node: watchdog, msg: {payload: "on"}}
      - {node: watchdog, msg: {payload: "off"}, within: 9m}

  - name: and not a moment before
    timeout: 8m59s
    inject:
      - {node: watchdog, msg: {payload: reading}}
      - {node: watchdog, msg: {payload: reading}, at: 4m}
    expect:
      - {node: watchdog, count: 1}  # the "on", and nothing else yet
```

**`at`** mette un'iniezione a un istante dell'orologio del test, e tutto ciò che scade prima avviene per primo. Anche **`within`** e **`timeout`** girano su quell'orologio. `timeout: 1h` su un flusso con un Inject ogni dieci minuti sono sei tick e qualche millisecondo. **`clock`** imposta quando parte il test, per un flusso a cui importa che ora sia. Un crontab che scatta alle sei e mezza scatta quando l'orologio del test dice le sei e mezza. Il `Date` di un nodo Function, il timestamp di un Inject, un nodo Change che imposta una data e l'`Expires` di un cookie leggono tutti lo stesso orologio. Un flusso che marca e confronta orari è quindi d'accordo con se stesso sotto un test.

La suite prova con esso ogni nodo di temporizzazione della palette, al millisecondo. Comprende Delay nelle modalità fissa, casuale, a frequenza e temporizzata, Trigger con estensione, Inject a intervallo, una volta all'avvio e a crontab, i timeout di Join e Batch e un Link Call che non riceve mai la sua risposta. Tutto questo, un'ora di tempo di reparto compresa, gira in ben meno di un secondo. L'orologio lascia in pace la CPU, così un flusso ancora occupato dopo un minuto di tempo reale fa fallire il test invece di bloccare la suite. `$now()` e `$millis()` di JSONata leggono ancora l'orologio da parete.

## Test dall'editor

Nessuno scrive un test per un flusso che funziona. Lo scrive il giorno in cui smette di funzionare, cioè un giorno tardi. Per questo l'editor ne ricava uno da ciò che il flusso ha appena fatto, in due clic.

Ogni messaggio nella barra laterale di debug ha un pulsante **Test**. Cliccatelo e l'editor redige un test da quel messaggio stesso. Reimmette ciò che è entrato alla sorgente e si aspetta ciò che questo nodo Debug ha mostrato. Cambiate ciò che volete. Una lettura con timestamp si controlla meglio con un `assert` che fissata al millisecondo. Cliccate **Add to tests** e finisce nella suite accanto al file del flusso, in fondo. Tutto ciò che vi era già scritto resta esattamente com'era, commenti compresi. Un nome che la suite ha già riceve un numero in coda invece di sostituire qualcosa.

L'editor sa che cosa è entrato perché il runtime conserva gli ultimi 64 messaggi entrati nel flusso da una sorgente e gli ultimi 64 arrivati a un nodo Debug. Li archivia sotto l'id che un messaggio porta da un nodo all'altro. È un anello con un tetto di dimensione, e un messaggio oltre 64 KB non viene conservato, quindi non fa mai crescere un pod. Un messaggio che è stato spinto fuori, o che un nodo ha sostituito con uno nuovo lungo la strada, non si può redigere. L'editor lo dice invece di indovinare che cosa sia entrato.

Il pannello **Tests** esegue la suite sulla copia di lavoro, distribuita o no, così lo scoprite prima della distribuzione. Ogni nodo attraversato da un test riuscito riceve un segno di spunta. Ogni nodo di cui parla un fallimento riceve una croce con il motivo al passaggio del mouse, e cliccare un fallimento vi porta al suo nodo. Modificate qualsiasi cosa e i segni spariscono, perché descrivono un flusso che non esiste più. **Edit** apre l'intera suite come YAML. Una distribuzione che la [barriera](#il-gate-di-deploy) rifiuta finisce nello stesso pannello, con i fallimenti sui nodi.

Tutto questo gira in un vero browser contro il vero binario a ogni pull request.

## Il gate di deploy

I test sul portatile di qualcuno provano il flusso che aveva sul suo portatile. La barriera prova quello che viene distribuito. Tenete la suite sull'istanza, accanto al file del flusso che testa. Cioè `data/flows.test.yaml` accanto a `data/flows.json`, tramite `PUT /tests` o l'editor. Attivate `tests.gate`, e ogni distribuzione esegue la suite sui flussi che sta per mettere in opera. Una che non passa viene rifiutata, con un 422 e il report completo:

```
$ hotloop-flow deploy -file flows.json -note "raise the alarm at 95"
1 changed

Tab "Line 3" (t1)
  ~ switch "over limit?" (chk)
      rules[0].v: "80" -> "95"
hotloop-flow: the deploy was refused: 1 of 2 flow tests didn't pass, and the flows already running are untouched; "a high reading raises the alarm and nothing else": expect 1: switch "over limit?" (chk): nothing sent from port 1

--- FAIL: a high reading raises the alarm and nothing else (0.00s)
    expect 1: switch "over limit?" (chk): nothing sent from port 1
    expect 2: switch "over limit?" (chk): expected nothing, and 1 message(s) sent from port 2
      at 0s: {"payload":92.5,"topic":"line3/temp"}
    expect 3: debug "alarm out" (alarm-out): nothing received
--- PASS: a negative reading is caught, not alarmed on (0.00s)
FAIL	flows.test.yaml	1 passed, 1 failed, 0 errors (0.00s)
```

Questa è un'esecuzione reale, con il binario, la barriera attiva, la suite dell'inizio di questa sezione tenuta accanto al suo file di flusso e un token di distribuzione.

**I flussi già in esecuzione non se ne accorgono.** La barriera gira prima che venga scritto un solo byte, quindi non c'è alcuna modifica al file dei flussi, alle credenziali, nessun record di distribuzione e nessun riavvio. Il rifiuto finisce nel registro di audit come un `deploy.refused` che dice che i test sono falliti. E i test non girano affatto nel processo del server. Girano in un figlio, questo stesso binario come `hotloop-flow test -stdin`, a cui vengono passati via stdin i flussi candidati e la suite. Un test avvia ogni nodo del flusso, e alcuni si registrano dove l'intero processo li condivide, come un Link In per il suo id o una rotta HTTP per il suo percorso. Eseguito qui dentro, il Link In del candidato risponderebbe per quello in esecuzione non appena partito. In un figlio il test non tocca mai nulla di ciò che usa la linea. Un nodo che va in panic su una goroutine propria abbatte il test e non il reparto, e la memoria torna indietro quando il figlio termina. Il test lo prova nel modo più duro. Il candidato rifiutato ha lo stesso Link In, e dopo il rifiuto un messaggio attraverso il link del flusso in esecuzione arriva ancora.

Tre decisioni da conoscere. **È attivo per impostazione predefinita.** Senza una suite accanto al file del flusso non c'è nulla che possa fallire, quindi la distribuzione passa e dice che non è stata controllata. Il giorno in cui qualcuno scrive una suite, ogni distribuzione la esegue, e `tests.gate: false` distribuisce senza controllare. **I test che non possono girare non passano.** Un figlio che non parte, o un'esecuzione più lunga di `tests.timeout`, rifiuta la distribuzione e dice quale dei due. **I rollback saltano la barriera.** Un rollback è il modo in cui si esce da un cattivo stato e si torna a uno che ha già girato, e trattenerlo con i test di oggi allungherebbe un'interruzione. Con la barriera attiva e nessuna suite non c'è nulla che possa fallire. La distribuzione passa e il log dice perché non è stata controllata.

## Contesto e credenziali

Ogni test parte con un contesto vuoto, qualunque cosa abbia lasciato il test precedente. Un contatore che un test ha portato a 42 non è il punto di partenza del successivo. Una suite in cui il secondo test passa solo se il primo è girato prima sarebbe fuorviante il giorno in cui qualcuno esegue un test da solo. Quindi un test che ha bisogno di un contatore a 41 lo dice, e dice che cosa il contesto deve contenere a lavoro finito:

```yaml
  - name: picks up where the line left off
    context:                        # what the test starts with
      global: {limit: 90}
      flow: {Line 3: {count: 41}}   # flow context, by tab label or id
    credentials:                    # by node name or id; never the real ones
      historian: {token: test-token}
      plc api: {password: s3cret}
    inject: [{node: count, msg: {payload: 95}}]
    expect:
      - {node: out, msg: {count: 42}}
      - context:                    # what it holds at the end
          global: {alarm: true}
          flow: {Line 3: {count: 42}}
          node: {count: {last: 95}} # node context, by node name or id
```

`context` in un'aspettativa viene confrontato come `msg`, e `null` significa che la chiave non deve essere impostata. Un fallimento dice che cosa l'ambito contiene davvero, perché la causa abituale è un refuso: `flow context of "Line 3" (t1): cuont: not set; it holds count`.

Un test non vede mai le credenziali reali. Gira con quelle che nomina, ed è questo che rende sicuro committare un test. Raggiungono un nodo esattamente come farebbero quelle reali. La password di una richiesta HTTP compare nell'intestazione `Authorization` che avrebbe inviato, e una configurazione InfluxDB che non parte senza token parte con quello del test. Un nodo che legge una password da un file montato tramite `ew_credentialFiles` riceve invece la credenziale del test per quel campo, perché un test non legge nulla dal disco. Ne riceve una vuota quando il test non ne nomina nessuna.

Il contesto vive in memoria per un test, mai nel database di stato. Un test quindi non legge nulla di ciò che i flussi in esecuzione hanno lasciato e non lascia nulla per loro. Un fixture è YAML nel test, non un file che finge di essere un database.

## Nulla esce dal test

Un test che eseguisse davvero il vostro MQTT Out pubblicherebbe sul broker del reparto, e a quel punto è una distribuzione e non un test. Quindi, sotto un test, ogni nodo che parla con il mondo esterno al processo riceve un sostituto. Comprende MQTT in ingresso e in uscita, HTTP in ingresso, risposta e richiesta, PostgreSQL, InfluxDB, TCP e UDP in ingresso, in uscita e richiesta, WebSocket in ingresso e in uscita con il listener e il client dietro, i nodi file, `exec`, `scan` e `netinfo`.

Il nodo fa comunque tutto il suo lavoro fino al filo. L'MQTT Out calcola comunque il topic, la QoS e i byte. L'HTTP Request genera comunque l'URL, costruisce il corpo e segue i reindirizzamenti, e il nodo PostgreSQL costruisce comunque l'SQL e i suoi parametri. Poi consegna tutto al sostituto, che lo registra e risponde con ciò che il test ha scritto. Senza copione, la risposta è niente e successo: nessuna riga, un 200 vuoto, un comando uscito con 0. Le sorgenti (MQTT In, HTTP In, TCP e UDP In, WebSocket In, Watch) non si sottoscrivono, non ascoltano e non fanno polling, quindi ciò che arriva è ciò che il test inietta.

```yaml
  - name: the limit comes from the database and the alarm goes to the broker
    inject:
      - node: reading
        msg: {topic: "3", payload: 92.5}
    replies:
      - node: lookup limit                   # a PostgreSQL query
        reply: {rows: [{limit_c: 90}]}
      - node: maintenance api                # an HTTP Request
        reply: {statusCode: 503, payload: {error: down for maintenance}}
      - node: historian                      # InfluxDB, and it's down
        error: connection refused
    expect:
      - node: lookup limit
        sent: {query: "select limit_c from limits where line = $1", params: ["3"]}
      - node: to the plant                   # an MQTT Out
        sent: {topic: line3/alarm, payload: HIGH, qos: 1, retain: true}
      - node: errors
        error: connection refused
```

**`sent`** è ciò che il nodo avrebbe inviato, confrontato come `msg`. **`replies`** scrive ciò che torna indietro. La prima risposta elencata per un nodo risponde alla sua prima chiamata e la successiva alla seconda, mentre l'ultima continua a rispondere, così "ha risposto, poi si è fermato" sono due righe. **`error`** fa fallire la chiamata come farebbe quella vera, così il percorso che il vostro flusso prende quando lo storico è fermo viene provato prima che lo storico si fermi davvero.

| Nodo | `sent` | `reply` |
|---|---|---|
| MQTT Out | `topic`, `payload`, `qos`, `retain` | |
| HTTP Request | `method`, `url`, `headers`, `payload` | `statusCode` (200), `headers`, `payload` |
| HTTP Response | `statusCode`, `headers`, `payload` | |
| PostgreSQL | `query`, `params` | `rows` per una query, `rowCount` per un insert |
| InfluxDB | `line`, il line protocol | |
| TCP Out, UDP Out | `host`, `port`, `payload` (`session` quando risponde) | |
| TCP Request | `host`, `port`, `payload` | `payload`, letto come il nodo legge una risposta vera |
| WebSocket Out | `payload` (`session` quando risponde) | |
| File | `filename`, `action`, `payload` | |
| File In | `filename` | `payload`, il contenuto |
| exec | `command`, `args` | `stdout`, `stderr`, `code` (0) |
| scan | `range`, `ports` | `devices` |
| netinfo | | `interfaces` |

Alcune cose appartengono alla scatola e non al flusso, quindi un test le lascia alla distribuzione. Sono la lista di consentiti di `exec`, gli ambiti di percorsi e discovery e i certificati in un `tls-config`. Sotto un test nulla gira, apre, sonda o chiama, quindi non c'è nulla da recintare o cifrare. La distribuzione risponde comunque di tutto questo sulla scatola su cui arriva.

La prova è un test che punta ciascuno di quei nodi a una porta TCP, una porta UDP e una directory che il test tiene. Fa passare una lettura attraverso tutti e controlla ciò che ognuno avrebbe inviato, byte per byte. Poi conta: zero connessioni, zero datagrammi, nessun file scritto, nulla eseguito. Un nodo che esce verso l'esterno e non ha un sostituto viene rifiutato per nome prima che giri qualcosa. Il test della palette fallisce se qualcuno ne aggiunge uno.
