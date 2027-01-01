---
title: "FlowLab: banchi di prova"
description: "Esegui una scheda come diagramma per banchi di prova e data logger: nodi con cicli, filo di errore, porta seriale, pannello e debugger."
---

Costruisci un banco di prova o un registratore di dati disegnandolo, e guarda ogni valore muoversi sul collegamento. FlowLab è la parte di Flow per questo lavoro. La sua unità è il diagramma, l'altro modo in cui Flow esegue una scheda. In un flusso, un messaggio attraversa un nodo e qualsiasi ingresso lo sveglia. In un diagramma, ogni nodo viene eseguito una volta per esecuzione, quando ogni ingresso che ha un collegamento contiene un valore. Due nodi senza collegamento tra loro vengono eseguiti nello stesso momento. È così che si costruisce un banco di prova o un registratore di dati: leggi un dispositivo, lo analizzi, decidi se è stabile, lo mostri e lo annoti.

I flussi non sono toccati da niente di tutto questo. Una scheda che porta `ew_diagram` resta fuori dal runtime dei messaggi, e tutte le altre schede vengono eseguite esattamente come prima.

Che cosa significa per te: disegni la logica una volta, premi Esegui e guardi i valori muoversi sui fili. Chiunque abbia l'indirizzo del pannello può seguire la stessa esecuzione su un telefono.

## Il file

Un diagramma è una scheda con un oggetto `ew_diagram`. I suoi nodi sono voci normali del file del flusso. `wires` indica il nodo a cui va un collegamento, come sempre. `ew_in` sul nodo di origine dice su quale ingresso di quella destinazione arriva ogni collegamento, nella stessa forma:

```json
{ "id": "a", "type": "dia-const", "z": "d", "value": "1", "x": 100, "y": 80,
  "ew_in": [["a"], []], "wires": [["sum"], []] }
```

Il file si carica e si salva byte per byte con queste chiavi. Impostazioni della scheda:

| Chiave | Che cosa fa |
|---|---|
| `autostart` | `true` avvia l'esecuzione quando parte Flow e dopo ogni distribuzione, senza nessun browser aperto. |
| `role` | `"body"` per un diagramma che esegue un ciclo. Un corpo non viene eseguito da solo. |

Ogni nodo ha anche un ingresso facoltativo `after` e un'uscita `done`. Collega il `done` di un nodo all'`after` di un altro e il secondo aspetta il primo, senza nient'altro in mezzo. L'ordine è un filo che si vede e si può confrontare con diff.

## Esecuzione

Un diagramma viene eseguito da ciò che è stato distribuito, quindi apri una scheda di diagramma nell'editor e premi Run. La barra sopra la tela ha:

- **Highlight execution**: ogni nodo attende un momento prima di essere eseguito, così puoi seguirlo. Il collegamento attraversato da un valore si illumina e si spegne da solo dopo dieci minuti.
- **Pause, Resume, Step into, Step over, Step out**: il passo procede nodo per nodo, mentre Over esegue l'intero corpo di un ciclo e Into si ferma al primo nodo al suo interno.
- **Break on selected**: un breakpoint sul nodo selezionato. Premi due volte su un collegamento per sondarlo (conserva i suoi ultimi 100 valori) o per fermarti quando arriva un valore. Una sonda non cambia mai un'esecuzione.
- **Apri pannello**: la pagina dell'operatore.

Passa il puntatore su un filo dopo un'esecuzione per vedere l'ultimo valore che ha portato. Il pulsante dei problemi elenca tutti i motivi per cui un diagramma non può essere eseguito, ognuno con il nodo e l'ingresso.

| Chiamata | Che cosa fa |
|---|---|
| `GET /diagrams`, `GET /diagrams/{id}` | Ciò che è distribuito, il pannello e l'ultimo valore su ogni filo. |
| `GET /diagrams/{id}/trace` | Ciò che ha fatto l'ultima esecuzione, in ordine: ogni nodo che è partito o finito e ogni valore che ha attraversato un filo, con i millisecondi dall'inizio dell'esecuzione. Un diagramma che non è stato eseguito da quando è stato distribuito risponde 404. |
| `POST /diagrams/{id}/run`, `/stop`, `/debug` | Richiede `diagram.run`. Ognuna è nel registro di controllo con chi l'ha fatta. |
| `POST /diagrams/{id}/sub` | Invia `{flows, nodes, name}` e ricevi il file di flusso con quei nodi trasformati in un sotto-diagramma. Legge e calcola soltanto: non viene salvato né distribuito nulla. |
| `PUT /diagrams/{id}/controls/{node}` | Imposta un controllo. Verificato rispetto al suo tipo, intervallo e scelte. |
| `PUT /diagrams/{id}/breakpoints`, `/probes` | Le chiavi sono un id di nodo, `wire:<wire key>` o `diagram:<tab>`. |

Gli eventi di un'esecuzione usano il socket dell'editor, come `diagram/<id>/node`, `token`, `run`, `paused` e `values`.

## Nodi

| Nodo | Che cosa fa |
|---|---|
| `dia-const`, `dia-math`, `dia-compare`, `dia-logic` | Valori e aritmetica. Le operazioni matematiche lavorano elemento per elemento sugli array. |
| `dia-wait` | Aspetta, poi passa avanti il suo ingresso. |
| `dia-bundle`, `dia-field`, `dia-array` | Record e array. |
| `dia-while`, `dia-for` | Cicli. Il corpo è un diagramma a sé, indicato dalla sua scheda. I valori riportati partono da un filo o da Start values e escono come erano all'ultimo passaggio. Un ciclo for accetta un numero o un array. Un ciclo while viene eseguito almeno una volta. |
| `dia-case` | Struttura a casi. Il valore su `selector` sceglie un corpo da eseguire, e viene eseguito solo quel corpo. Un booleano sceglie `true` o `false`, un numero sceglie il caso di quel valore comunque sia scritto, e una stringa o un enum sceglie il caso con quel nome. I casi sono un oggetto JSON da nome del caso a diagramma, e un valore che nessun caso nomina esegue il predefinito. Senza predefinito il nodo mette un errore sul suo filo di errore, e la distribuzione avvisa che manca il predefinito (un booleano con entrambi i casi è escluso). Ogni corpo deve restituire ogni risultato con lo stesso nome, e un corpo che non lo fa è un problema alla distribuzione. L'uscita `case` dice quale caso è stato eseguito. |
| `dia-body-in`, `dia-body-out` | Le due estremità di un corpo. `iter` è il numero del passaggio. `stop` termina un ciclo while. Il nome di un valore riportato lo rimanda al passaggio successivo. |
| `dia-serial-open`, `dia-serial-read`, `dia-serial-write` | Una porta seriale. Le letture terminano a un terminatore o a un numero di byte. |
| `dia-instr-open`, `dia-instr-query`, `dia-scpi-parse` | Uno strumento di prova, per indirizzo. Vedi Strumenti più avanti. |
| `dia-parse-reading`, `dia-stable` | Estraggono un numero e un'unità da una riga, e dicono se le ultime letture concordano. |
| `dia-log-text` | Aggiunge un record come riga di un file di testo, con una colonna dell'ora. |
| `dia-daq-read` | Legge campioni da un'attività di acquisizione dati su hardware NI, tramite il gRPC Device Server di NI. Vedi Acquisizione dati più avanti. |
| `dia-mqtt-out` | Pubblica il suo valore tramite un server MQTT configurato dal file di flusso, la stessa connessione usata dai nodi MQTT. Segnalo come durable e un messaggio che il broker perde viene scritto su disco e inviato, in ordine, quando il broker torna, anche dopo un riavvio. |
| `dia-postgres-out` | Scrive un record come riga di una tabella di PostgreSQL o TimescaleDB, tramite il server configurato dal file di flusso, la stessa connessione usata dal nodo postgres. Segnalo come durable e una riga che il database perde viene tenuta su disco e scritta, in ordine, quando torna. Vedi Un database che si ferma più avanti. |
| `dia-log-tdms` | Aggiunge un record a un file TDMS, un canale per campo. Vedi più avanti. |
| `dia-control`, `dia-indicator`, `dia-chart` | Il pannello. |
| `dia-stats` | La media, il valore RMS, il minimo, il massimo e la deviazione standard di un array. La deviazione standard divide per n meno uno, quindi servono due letture. |
| `dia-integral` | L'area sotto un array con la regola del trapezio, come un solo numero o come area cumulata a ogni campione. |
| `dia-derivative` | La pendenza a ogni campione di un array. |
| `dia-filter` | Un filtro Butterworth passa-basso, passa-alto, passa-banda o elimina-banda di ordine da 1 a 10 con una frequenza di taglio in hertz. |

### Filtri

Il nodo filter è un filtro di Butterworth: piatto dove passa, senza ondulazione, e 3 dB sotto alla frequenza di taglio. Il suo progetto parte dal filtro analogico e dalla trasformata bilineare. La frequenza di taglio è pre-deformata, così il punto a 3 dB cade sulla frequenza che hai digitato. Funziona come una catena di sezioni del secondo ordine, quindi un ordine alto resta preciso. Un passa-banda o un elimina-banda di ordine n ha 2n poli. La frequenza di taglio sta sopra lo zero e sotto metà della frequenza di campionamento. Un progetto che non può essere costruito compare nell'elenco dei problemi prima dell'esecuzione. La frequenza di campionamento è una proprietà, o un ingresso che prevale su di essa. Il filtro mantiene la sua memoria da una chiamata all'altra dentro un'esecuzione. Un array che un ciclo taglia a pezzi esce quindi come se fosse stato filtrato intero. Ogni nuova esecuzione parte da fermo.

Non è un filtro a fase lineare, quindi ritarda ogni frequenza in modo diverso. Non ha una modalità a fase zero che filtri avanti e indietro. Scegli un altro filtro quando la temporizzazione tra due segnali deve coincidere. Integrale e derivata prendono il tempo tra i campioni da un ingresso `dt` in secondi o da un ingresso `rate` in hertz. La proprietà Samples per second è la terza fonte.

### Log TDMS

`dia-log-tdms` scrive le misure prese da un banco di prova in un file TDMS, un formato che aprono gli strumenti di acquisizione e analisi dei dati. Collega un record a `row`. Ogni campo del record è un canale di un gruppo. Un record con `pressure`, `ok` e `operator` crea tre canali. Un numero viene salvato come float a 64 bit, vero o falso come booleano, e tutto il resto come testo. Un campo che contiene una lista di numeri aggiunge tutta la lista, così entra un blocco di campioni. Impostazioni:

| Impostazione | Significato |
|---|---|
| `path` | Il file. Un file già presente viene esteso, così un'esecuzione dopo l'altra costruisce un solo file. |
| `group` | Il gruppo in cui vanno i canali. |
| `columns` | I campi da registrare, in ordine. Vuoto registra ogni campo, per nome. |
| `properties` | Un oggetto JSON di proprietà del file, come `{"title": "bench 4", "station": 4}`, scritto all'inizio dell'esecuzione. |
| `sync` | Attivo per impostazione predefinita: ogni riga arriva sul disco prima che il nodo finisca. |

Ogni riga è un segmento, scritto in un solo pezzo. Se manca la corrente a metà di una, il file mostra dove è stata tagliata. Un lettore restituisce tutte le righe precedenti, e l'esecuzione successiva ripara la fine del file e prosegue. Il tipo di un campo è fissato dalla prima riga di un'esecuzione. Una riga successiva che non si adatta, come testo in una colonna di numeri, va sul collegamento di errore come ingresso errato. Il file resta com'era. Un numero mancante viene scritto come not-a-number.

Per aprire il file usa un qualsiasi lettore TDMS. La libreria supporta proprietà di canale come `unit_string` e le proprietà di forma d'onda `wf_start_time`, `wf_increment` e `wf_samples`. Il nodo le lascia non impostate.

Il lettore accetta:

- segmenti little endian e big endian
- dati interlacciati e contigui
- metadati omessi da un segmento quando non sono cambiati, e un nuovo elenco di oggetti
- interi a 8, 16, 32 e 64 bit, float a 32 e 64 bit, booleani, testo e timestamp

Rifiuta questi per nome, senza leggere il file a metà:

- dati grezzi scritti da un driver di acquisizione dati
- dati scalati o compressi
- float a precisione estesa
- numeri a virgola fissa e complessi

Lo scrittore scrive dati little endian contigui, e quegli stessi tipi.

### Il filo di errore

I nodi che parlano con il mondo hanno `err` in ingresso e `err` in uscita. Un errore è un record: un flag, un codice numerico, il testo sorgente e il nodo da cui viene. Un nodo che riceve un errore non fa nulla e lo passa oltre. Un solo guasto all'inizio di una catena salta quindi tutto ciò che segue e compare una volta alla fine. Collega un errore all'uscita `err` del corpo di un ciclo e il ciclo si ferma su di esso. L'errore compare sull'uscita di errore del ciclo. Un indicatore di errore sul pannello diventa rosso su un guasto e si cancella quando arriva il valore successivo senza errore.

### Una destinazione che si ferma

Un `dia-mqtt-out` durevole invia direttamente al broker finché risponde. Quando il broker tace, Flow registra il messaggio nel suo archivio durevole prima che il nodo finisca. Una pompa consegna poi la coda, dal più vecchio, quando il collegamento torna. Tutto ciò che entra mentre altri attendono va dietro di loro, quindi nulla supera nulla. La consegna dalla coda è at-least-once. Un messaggio il cui invio è scaduto prima che il client notasse il collegamento perso può comunque arrivare quando il client si riconnette. Può quindi arrivare due volte. La coda vive nello stesso archivio e sotto la stessa quota disco di un collegamento durevole. Si svuota dopo un riavvio senza alcuna esecuzione né browser. Senza durable, un messaggio che il broker perde è un errore sul collegamento di errore.

### Un database che si ferma

`dia-postgres-out` scrive ogni record che riceve come una riga, nella tabella che indichi tramite un server `hotloop-flow-postgres`. I campi del record vanno nelle colonne con lo stesso nome. Un record con `n` e `sensor` riempie le colonne `n` e `sensor`. Elenca le colonne, separate da virgole, per scriverne solo alcune o per fissarne l'ordine. Lascia vuoto l'elenco e il nodo usa i campi del record. Il nodo viene eseguito una volta per ogni passata di un ciclo, quindi un ciclo scrive una riga per passata. Una tabella o una colonna che non sia un nome semplice è un problema al deploy. Nessuna istruzione estranea arriva a un'esecuzione. Un numero intero entra allo stesso modo in una colonna intera, float o numeric. Un record o un array entra così com'è, che è ciò che accetta una colonna json o jsonb.

Indica una **colonna del tempo** e ogni riga riceve l'ora in cui è arrivata al nodo. È l'ora in cui è stata fatta la lettura, non quella in cui è stata scritta. Una riga rimasta cinque minuti su disco porta ancora il minuto in cui è stata fatta.

Senza **Keep what the database misses**, una riga che il database non accetta è un errore sul collegamento di errore del nodo. Con l'opzione, la riga entra direttamente finché il database risponde. Quando il database tace, Flow registra la riga nel suo archivio durevole prima che il nodo finisca. L'uscita `sent` del nodo dice `false`. Le righe aspettano su disco e sopravvivono a un riavvio. Vengono scritte in ordine quando il database torna, e nulla di ciò che entra dopo le supera. Un arretrato viene scritto con molte righe per istruzione, fino a 256. Un arretrato accumulato mentre il database era assente si smaltisce in secondi, non con un viaggio di andata e ritorno per riga. Il test lascia 30,000 righe in attesa su disco, la dimensione di cinque minuti a 100 al secondo. Tutte vengono scritte in ordine entro pochi secondi dal ritorno del database.

La consegna dal disco è at-least-once. Una riga il cui inserimento era stato inviato quando il collegamento è caduto può essere stata confermata con la risposta persa. Viene inviata di nuovo, quindi può essere scritta due volte, al massimo un lotto. Per tenere una sola copia, dai alla tabella una chiave univoca e scegli **Skip** per On conflict. Il database scarta allora la seconda.

Il database rifiuta alcune righe per ciò che contengono. Esempi sono un valore troppo grande per la sua colonna, o una chiave già presente con On conflict su Error. Quelle righe verrebbero rifiutate ogni volta. Flow la lascia andare con un evento di audit, `diagram.row_rejected`, che porta la riga, e scrive le righe che la seguono. Una riga sbagliata non ferma quindi mai il log. Un database fermo, una tabella che non c'è ancora e una password sbagliata sono diversi, perché quelle righe attendono.

### Strumenti

`dia-instr-open` prende un indirizzo. Usa `10.0.0.5:5025` per uno strumento LAN su un socket grezzo, `serial:///dev/ttyUSB0?baud=19200&data=8&parity=E&stop=1` per uno seriale, oppure un semplice `/dev/ttyUSB0` o `COM3` per 9600 8N1. L'esecuzione chiude la sessione quando finisce. Se il collegamento cade, la query successiva lo riapre e la caduta viene conteggiata sulla sessione.

`dia-instr-query` scrive un comando e il terminatore, poi legge la risposta. Scegli testo (una riga, da `reply`), nessuno (una semplice scrittura) o blocco. Blocco legge un blocco binario `#41024...` e mette i campioni fuori da `samples` come array, come int8, uint8, int16, uint16, int32, float32 o float64, big o little endian. Un blocco indefinito `#0` termina alla prima fine riga. Una risposta che non arriva in tempo è un timeout sul collegamento di errore che indica l'indirizzo.

`dia-scpi-parse` legge una risposta di testo come elenco di numeri, un numero, un'identità o un byte di stato. Un'identità (`*IDN?`) diventa produttore, modello, seriale e firmware, mentre un byte di stato (`*STB?` o `*ESR?`) diventa i nomi dei suoi bit impostati.

### Seriale

Una porta che scompare è un guasto sul collegamento di errore della lettura, come con un cavo staccato o un adattatore scollegato. La lettura successiva prova a riaprirla, una volta al secondo, e conta la perdita e il ritorno. Su Linux, il controllo di flusso di una porta è nessuno, hardware (RTS e CTS) o software (XON e XOFF). Si imposta sul terminale stesso. Uno pseudo-terminale mostra arrivare l'impostazione.

### Acquisizione dati

`dia-daq-read` legge un task da hardware NI, come uno chassis CompactDAQ, tramite il gRPC Device Server aperto di NI. Flow parla con quel server in rete, quindi l'hardware può stare su un'altra macchina. Flow non ha bisogno di alcun driver NI né di librerie proprie del fornitore, e resta un solo binario statico.

**Sulla macchina a cui è collegato l'hardware**, installa il driver DAQmx di NI e il gRPC Device Server di NI (https://github.com/ni/grpc-device, con licenza MIT). Il server ascolta solo su quella macchina (`localhost`, porta 31763) finché il suo file di configurazione non dice altro. Per raggiungerlo da Flow su un'altra macchina, imposta `address` nel suo `server_config.json` su `[::]` o sull'interfaccia desiderata. Attiva TLS impostando `server_cert` e `server_key`, più `root_cert` per il TLS reciproco. Metti i file nella cartella `certs` accanto alla configurazione. Il README di NI ha i dettagli per la versione che usi. Chiudi la porta predefinita non protetta del server su una rete d'impianto, perché chiunque riesca a raggiungerla può far funzionare l'hardware.

**Nel nodo**, imposta:

* `address` su `host:port` del server.
* `tls` su uno di tre valori:
  * `off`, solo per un server sulla stessa macchina.
  * `on`, dove Flow controlla il certificato del server rispetto a `caFile`, o alle autorità di sistema se è vuoto.
  * `mutual`, dove Flow presenta anche `certFile` e `keyFile`, che il server controlla rispetto al suo `root_cert`.
* `serverName` è il nome da cercare nel certificato del server quando non è l'host in `address`.
* `device` e `channels` per indicare l'hardware, come `cDAQ1Mod1` e `ai0:3`, o una lista come `ai0, ai2`. `kind` è `voltage`, `current` o `thermocouple`, con `min` e `max` per l'intervallo previsto e `terminal` per il cablaggio. Le termocoppie accettano un `tcType` e una `unit` e usano la compensazione del giunto freddo del modulo stesso.
* `mode`, `rate` e `samples`. La modalità finita prende un'acquisizione di `samples` per canale a `rate` a ogni chiamata, riavviandola ogni volta. La modalità continua avvia il task alla prima chiamata. Ogni chiamata legge poi i `samples` successivi, quindi un nodo nel corpo di un ciclo legge un flusso blocco per blocco. `trigger` avvia il task su un fronte digitale a un terminale come `/cDAQ1/PFI0`.

`y` è un array di campioni per un canale, o un array di array, uno per canale nell'ordine indicato. `dt` sono i secondi tra i campioni, uno sulla frequenza. La durata di un blocco in secondi è il numero di campioni per `dt`. Quindi 1,000 campioni a 1,000 campioni al secondo coprono 1.000 s. Il clock del dispositivo stesso data i campioni, come sempre. Flow sposta soltanto i dati. Un rifiuto del server o del driver esce su `err` con il codice e il testo del driver. Un server che non risponde entro `callTimeoutSec` è un timeout. Il task vive per l'esecuzione. Il server lo cancella quando l'esecuzione finisce, così l'hardware torna libero.

Funzionano ingresso di tensione analogica, ingresso di corrente analogica e ingresso di temperatura da termocoppia, finiti o continui, con un clock di campionamento e un trigger di avvio digitale opzionale.

Il nodo è stato eseguito contro un server sostitutivo che parla le stesse chiamate e risponde con una sinusoide, e su hardware reale (2026-11-17).

## Il pannello

`/panel/<diagram id>` su un runtime apre una pagina con i controlli, gli indicatori e i grafici del diagramma. Effettua l'accesso come l'editor. È fatta per essere usata con il pollice: nulla è più piccolo di un dito. Un grafico conserva gli ultimi 1,024 punti, salvo che tu lo cambi, e dice quanti ne ha lasciati cadere. Un grafico sostituisce i suoi dati a ogni array. Un grafico XY traccia x contro y e conserva anche lo storico. Un grafico di intensità prende una griglia, un array di righe di numeri di pari lunghezza, fino a 512 per 512. Disegna ogni valore come un colore dal più piccolo al più grande. Ogni nuova griglia sostituisce l'immagine. Un array piatto o una griglia irregolare è un errore sul collegamento di errore del nodo.

Più persone possono seguire una stessa esecuzione. Impostare un controllo dal browser richiede `diagram.run`, viene verificato sul server e scritto nel registro di controllo.

## Controlli

Un `dia-control` ha un **kind** (ciò che contiene) e un **look** (come lo disegna il pannello). Il server controlla ogni valore rispetto al kind, qualunque sia il look. Uno script che chiama `PUT /diagrams/{id}/controls/{node}` è quindi soggetto alle stesse regole di un dito. Ciò che un operatore imposta è sul pannello appena il diagramma viene distribuito, prima della prima esecuzione. Il nodo di controllo consegna quel valore al diagramma a ogni esecuzione.

| Tipo | Aspetti | Che cosa legge il diagramma |
|---|---|---|
| `number` | `entry` (digitato), `spin` (digitato, con un pulsante meno e un pulsante più che avanzano di `step` e si fermano all'intervallo), `slider`, `knob` | un numero, limitato a `min` e `max` quando sono impostati |
| `bool` | `switch`, `button` (una pressione lo imposta a true, e `latch` lo riporta quando il diagramma lo legge), `led` (un LED che si preme) | vero o falso |
| `string` | una casella di testo | testo |
| `enum` | un menu a discesa di `options` | una delle opzioni |
| `array` | una lista a cui l'operatore aggiunge e toglie voci | una lista di numeri, interruttori o testo, secondo `elem`; `min` e `max` limitano ogni numero, e `maxlen` limita la lunghezza |
| `record` | un ingresso per campo | un oggetto con esattamente i `fields` (`rate:number, on:bool, note:string`), ogni campo sempre presente |

Uno slider e una manopola hanno bisogno di un valore minimo e di uno massimo. Una manopola senza entrambi è un avviso al deploy e viene disegnata come un campo di immissione finché non li ha (uno slider faceva già lo stesso). La manopola è un quadrante che spazza 270 gradi: trascinala intorno con un mouse o un dito, premi su di essa per metterla lì, oppure usa i tasti freccia (un `step`), Pag su e Pag giù (dieci passi), Home e Fine. Scrive quando la lasci. Il valore iniziale di un array è JSON (`[1, 2, 3]`) o una semplice lista separata da virgole (`1, 2, 3`), e il valore iniziale di un record è un oggetto JSON (`{"rate": 3}`); un campo omesso parte vuoto. Un record senza campi, un nome di campo sconosciuto o un valore iniziale che non si adatta è un problema al deploy.

Ogni pulsante, campo, interruttore e quadrante del pannello misura almeno 44 pixel in entrambe le direzioni. La pagina non scorre lateralmente su un telefono da 390 pixel.

Un controllo viene scritto quando cambia. Il diagramma lo legge quando il nodo di controllo viene eseguito; nessun controllo avvia un'esecuzione o attiva un nodo da solo quando cambia.

## Che cosa non è

Un diagramma viene eseguito in un processo Go su un sistema operativo generico. La garbage collection e lo scheduler possono ritardare un nodo di millisecondi, quindi un nodo non può promettere una scadenza. Il lavoro che deve rispettarne una appartiene a un PLC o a un runtime costruito per questo. Il clock del dispositivo stesso data i campioni di un dispositivo di acquisizione dati, e Flow sposta soltanto i dati.

## Test di un diagramma

Un file di test di flusso può contenere un test di un diagramma accanto ai test dei messaggi. Imposta i controlli del diagramma, lo esegue una volta con il vero motore dei diagrammi e dice che cosa contengono i suoi indicatori:

```yaml
tests:
  - name: weighs and flags a heavy load
    diagram:
      name: Scale logger          # the diagram's name or id
      controls: {Limit: 10}       # by label or id, checked like an operator's entry
      expect:
        Weight: 12.5              # a number matches to within a millionth
        Heavy: true
        Reading: {min: 12, max: 13}
```

Un controllo che il diagramma non ha, un valore che rifiuta, un indicatore che non lo è, un nome condiviso da due cose e un diagramma che non può essere eseguito sono errori con il motivo. Un test di diagramma rifiuta un nodo che uscirebbe dal test, perché non ha un sostituto per esso. Ciò riguarda una porta seriale, uno strumento, un dispositivo di acquisizione dati, MQTT in uscita, una scrittura HotLoop e un file di log.

## L'elenco errori in CI/CD

`hotloop-flow test` e il gate di deploy eseguono il controllo dell'editor su ogni diagramma del file del flusso. Un diagramma che non può essere eseguito viene elencato come `--- DIAGRAM: <diagram>: <node> input <port>: <reason>` e fa fallire il file anche quando tutti i test passano. Il report JUnit riporta ciascuno come errore di tipo `diagram`. Un avviso, come una struttura case senza default, viene elencato e il file passa comunque.

## Forme d'onda

Una forma d'onda è un blocco di campioni equispaziati che sa quando è iniziato e quanto distano tra loro, come record sul collegamento: `{"type": "waveform", "t0": "2026-11-14T12:00:00Z", "dt": 0.001, "y": [...], "attrs": {"unit_string": "V"}}`. `dia-wave` ne costruisce una da un array, prendendo il passo da `dt`, altrimenti `rate`, altrimenti dalla sua impostazione, e l'inizio da `t0`, altrimenti dal momento in cui viene eseguito. `dia-wave-parts` ne smonta una, compreso quanto copre. Una forma d'onda contiene al massimo `maxSamples` campioni (1,048,576 per impostazione predefinita), e il resto viene tagliato e contato su `dropped`. I nodi di analisi accettano una forma d'onda dove prendono un array, e usano il suo passo. `dia-log-tdms` scrive una colonna di forma d'onda come un canale con `wf_start_time`, `wf_increment`, `wf_samples` e gli attributi come proprietà del canale.

## Sotto-diagrammi

`dia-sub` è un diagramma usato come nodo. I suoi ingressi e le sue uscite sono il connettore. Ogni ingresso è un `dia-body-in` con quel nome nel suo corpo, e ogni uscita è un `dia-body-out`. Un ingresso è obbligatorio a meno che il suo nome termini con `?` (facoltativo) o `~` (consigliato: funziona senza e il deploy avvisa quando non è collegato). Seleziona dei nodi e crea con essi un sotto-diagramma (`POST /diagrams/{id}/sub`). I nodi passano in una nuova scheda del corpo e un `dia-sub` prende il loro posto. Il connettore viene ricavato dai collegamenti che attraversano il bordo della selezione: un ingresso per ogni uscita sorgente che alimenta la selezione, e un'uscita per ogni uscita selezionata che alimenta i nodi esterni. I collegamenti esterni vengono ricollegati, quindi un'esecuzione dà le risposte di prima.

## Tipi di record condivisi

Un tipo di record si nomina una volta, nelle impostazioni di una scheda di diagramma sotto `types`. Ogni `dia-bundle` o `dia-field` che imposta `shape` sul suo nome viene controllato rispetto a quell'unica definizione:

```json
{"types": {"Reading": {"fields": {"pressure": "number", "ok": "boolean", "state": {"enum": ["idle", "run"]}}}}}
```

Un campo è `number`, `integer`, `boolean`, `string`, `timestamp`, `array`, `waveform`, `record:Name` (un altro tipo condiviso) o un'enumerazione. Rinomina un campo nella definizione, e ogni bundle che usa ancora il vecchio nome è un problema al deploy successivo. Compare nella stessa lista di errori di un ingresso non collegato, con il nodo e il campo. Un bundle sottopone ogni valore al tipo del suo campo quando viene eseguito. Il collegamento di errore porta un valore che non si adatta. `Set.Schema` dà lo stesso tipo come JSON Schema, che è ciò che controllano i collegamenti tipizzati.

## Rotazione e conservazione

`dia-log-text` e `dia-log-tdms` iniziano un nuovo file quando quello attivo raggiunge `rotateMB` megabyte o `rotateHours` ore. Conservano i `keep` file conclusi più recenti. Il file concluso prende il nome del log con l'ora di chiusura prima dell'estensione (`bench.csv` diventa `bench-20261114T120000Z.csv`). Il log prosegue in `bench.csv`, con una nuova intestazione, o con le proprietà del file riscritte per TDMS. La conservazione elimina solo i file che corrispondono a quello schema. Il log attivo e qualsiasi file che si trovi soltanto accanto restano. L'età conta da quando un'esecuzione scrive per la prima volta nel file. Il log di testo si apre in un foglio di calcolo e il log TDMS è il formato binario per i grandi dati.

## Modificare una struttura a casi e scegliere un diagramma

I casi di una struttura case sono righe con un nome di caso e un selettore di diagramma. Un secondo selettore imposta il caso predefinito. Anche la proprietà che indica il diagramma eseguito da un ciclo o da un sotto-diagramma è un selettore. I selettori elencano i diagrammi FlowLab del file del flusso e memorizzano l'id della scheda. Un nome scritto a mano in un vecchio file del flusso viene mostrato come quella scheda e salvato come il suo id. Il runtime legge entrambi allo stesso modo. I valori memorizzati sono lo stesso JSON di prima (`cases` è un oggetto da nome del caso a diagramma). Un file del flusso modificato nella finestra e uno modificato a mano sono quindi lo stesso file.

## Aprire un sotto-diagramma sul posto

Un nodo sotto-diagramma ha una piccola casella nell'angolo in alto a destra. Premila, oppure seleziona il nodo e premi **Open in place** nella barra del diagramma, e il nodo viene disegnato aperto dov'era: una cornice con il nome del sotto-diagramma, il suo connettore nominato sui due bordi (gli ingressi a sinistra, le uscite a destra, con le porte `after` e `done` e il collegamento di errore come ogni nodo), e dentro i nodi e i collegamenti del suo corpo. Nulla si apre in una seconda finestra e la scheda in cui sei non cambia. I collegamenti che arrivavano al nodo arrivano al connettore della cornice. Una tenue linea tratteggiata va da ogni nome di connettore al nodo body in o body out con quel nome. La casella nella barra del titolo della cornice (o **Close in place**) la richiude.

Ciò che viene disegnato dentro la cornice sono i nodi propri del corpo, non una copia. Selezionane uno, trascinalo, fai doppio clic per le sue proprietà, cambia il suo valore o eliminalo. Questo modifica il corpo come un unico passo annullabile. Un deploy lo salva. Spostare la cornice dalla sua barra del titolo sposta il nodo sotto-diagramma, e il corpo con esso. Un collegamento unisce due nodi di uno stesso diagramma. Un collegamento da un nodo esterno a uno interno viene rifiutato a parole. Collega al connettore della cornice. Zoom, panoramica, adatta e selezione a riquadro funzionano come altrove.

Quali sotto-diagrammi sono aperti è il modo in cui stai guardando il diagramma. Non è nel file del flusso e non è un passo di annullamento. Un ricaricamento li chiude tutti, quindi aprirne uno non cambia mai ciò che invia un deploy. Un sotto-diagramma dentro uno aperto ha la sua casella e si può aprire a sua volta, fino a tre livelli. Un corpo già aperto altrove non si apre una seconda volta, e un sotto-diagramma il cui corpo riporta a un diagramma già aperto viene disegnato chiuso, così un diagramma che contiene sé stesso non può mandare in ciclo l'editor. Un corpo indicato da nulla, o da un nome condiviso da due diagrammi, non ha casella, perché il runtime non lo trova. Anche i cicli e le strutture case possiedono corpi e non si aprono ancora sul posto.

## Creare un sotto-diagramma nell'editor

Con dei nodi selezionati su un diagramma, **Selezione in sotto-diagramma** nella barra chiede un nome, chiama `POST /diagrams/{id}/sub` con il file di flusso che ha l'editor e carica la risposta come una modifica annullabile: i nodi passano in una scheda a parte e un nodo di sotto-diagramma prende il loro posto, con ingressi e uscite ricavati dai fili che attraversano la selezione. Non viene salvato nulla finché non si distribuisce.

## Riprodurre un'esecuzione

Highlight execution rallenta un'esecuzione mentre procede. **Replay last run**, in fondo alla tela, riproduce un'esecuzione conclusa da ciò che ha registrato, così puoi seguirla a posteriori. Illumina i collegamenti e segna i nodi come faceva l'esecuzione dal vivo, un evento alla volta, alla velocità che scegli (Slow, Normal, Fast o Very fast), e alla fine la tela mostra ciò che l'esecuzione ha lasciato. **Stop replay** la termina prima. Non cambia nulla nel runtime e non avvia nulla. Il pulsante è disattivato mentre un'esecuzione è in corso, e una riproduzione termina quando passi a un'altra scheda.

Ogni esecuzione registra gli avvii e le fini dei suoi nodi e ogni valore che ha attraversato un collegamento, fino a 20,000 eventi. Un'esecuzione più lunga conserva i suoi primi 20,000, lo dice quando la riproduci, e la riproduzione mostra quell'inizio, perché una riproduzione che partisse da metà non avrebbe nulla da cui iniziare. I valori vengono conservati come le brevi anteprime che mostrano i collegamenti. Un array di migliaia di campioni è la sua lunghezza e i suoi primi valori. La registrazione è quella dell'ultima esecuzione, e una nuova esecuzione la sostituisce; non viene salvata dopo un riavvio. `GET /diagrams/{id}/trace` è la stessa registrazione per uno script.

## Layout ordinato

**Tidy layout**, nella barra delle schede, dispone i nodi in vista in modo che i dati si leggano da sinistra a destra. Nessun collegamento attraversa un nodo. La colonna di un nodo è la catena più lunga di collegamenti che vi arriva. Un collegamento che salta colonne riceve una corsia attraverso di esse, i nodi di una colonna vengono ordinati per sbrogliare gli incroci, poi ogni collegamento lungo viene controllato lungo la curva con cui viene disegnato rispetto ai nodi delle colonne che attraversa, e un nodo di intralcio viene spostato. Il blocco conserva l'angolo in alto a sinistra, e il tutto è un'unica modifica annullabile. Un ciclo nel cablaggio lascia il suo collegamento di chiusura fuori dalla classifica. Corre all'indietro invece di far entrare in ciclo la disposizione.

## Nomi dei fili

Un collegamento di un diagramma prende il nome al centro, dall'uscita da cui viene (`sum`, `result`, `iterations`). Il suo tipo compare accanto al nome quando una delle due estremità ne dichiara uno. Passare sopra il collegamento mostra ancora l'ultimo valore che ha portato.

## Zoom

La tela si ingrandisce dal 5 per cento al 400 per cento attorno al puntatore. Espone il suo zoom come `data-zoom` sulla tela.

## Impostare un oggetto del pannello per nome

`dia-panel-set` cambia una proprietà di un controllo o di un indicatore mentre il diagramma è in esecuzione, tramite l'etichetta dell'oggetto (o il suo id). `visible` e `enabled` prendono true o false, `color` prende red, amber, green, blue, gray o default, `label` prende testo, e `min` e `max` prendono un numero per un controllo numerico. Un controllo disattivato rifiuta ciò che imposta un operatore, e un oggetto nascosto non viene disegnato. Il pannello che un operatore ha aperto segue. Un nome che non corrisponde a nessun oggetto, o a più di uno, è un problema al deploy quando è digitato sul nodo. È un errore sul collegamento quando arriva da collegamento. Un'esecuzione parte dal pannello così com'è stato progettato.

## Simboli

Ogni tipo di nodo FlowLab è disegnato con un simbolo nostro al centro del suo corpo, accanto all'etichetta di testo. Un più rappresenta la matematica, un sigma la statistica, una sinusoide una forma d'onda e una spina una porta seriale. Sono semplici tratti disegnati in `web/src/lib/symbols.ts`. Un test fallisce quando un tipo di nodo di un diagramma indica un'icona che non è disegnata.

## Scrivere sulle apparecchiature: Safe writes

Un diagramma comanda le apparecchiature in un solo modo: `dia-hotloop-write`. Invia il suo valore a un tag di HotLoop (`device/tag`, impostato sul nodo o collegato) tramite i Safe writes di HotLoop. Safe writes controlla, nel suo ordine, che le scritture siano attive, che il tag sia armato e che il valore sia nell'intervallo. Flow non scrive mai su una macchina da solo. HotLoop registra ogni tentativo, rifiutato o no, con il motivo `flow:<diagram>/<node id>`, così la sua traccia di audit nomina il diagramma e il nodo. Un rifiuto è un errore sul collegamento di errore del nodo con il motivo della porta stessa (codice 5006). Lo stesso vale per un HotLoop non raggiungibile. In entrambi i casi la scrittura non avviene, e il nodo rifiuta di essere distribuito senza un HotLoop selezionato. I nodi seriali grezzi e degli strumenti parlano con strumenti da banco (multimetri, alimentatori, carichi). Quelli non hanno un tag in HotLoop, quindi hanno un interruttore proprio (sotto).

## L'interruttore di scrittura degli strumenti

Leggere uno strumento non cambia nulla ed è sempre aperto. Scrivere su uno può cambiare qualcosa: l'uscita di un alimentatore, l'alta tensione di un hipot, la corrente di un carico. Quindi ogni strumento parte con le sue scritture **disattivate**. Una scrittura da un diagramma viene rifiutata finché qualcuno con il permesso `instrument.write` non attiva le scritture di quello strumento. Lo fa uno strumento alla volta.

- **Che cosa conta come scrittura.** `dia-serial-write` è sempre una scrittura. `dia-instr-query` è una lettura quando il suo comando è una query, cioè ogni istruzione SCPI termina con `?`, come `*IDN?` o `MEAS:VOLT?;MEAS:CURR?`. Altrimenti è una scrittura, come `OUTP ON`, `VOLT 5`, `*RST` o `VOLT 5;MEAS:VOLT?`. Un comando collegato conta come scrittura.
- **Quale strumento.** Lo strumento è il suo indirizzo, `tcp://host:port` o `serial:///dev/ttyUSB0`, senza le impostazioni seriali. Uno strumento aperto in due modi è quindi un solo interruttore.
- **Un rifiuto** è un errore sul collegamento di errore del nodo (codice 5007) che dice che le scritture verso quello strumento sono disattivate. Lo strumento non sente mai il comando.
- **Attivarlo.** `PUT /instruments/writes` con `{"instrument": "tcp://10.0.0.5:5025", "allowed": true, "note": "bench 2"}`, che richiede `instrument.write` (un amministratore lo ha). Viene conservato in `instrument-writes.json` nella directory dei dati, quindi un riavvio non cambia nulla. `GET /instruments` elenca ogni strumento con un interruttore o un diagramma distribuito che scriverebbe su di esso. Mostra chi ha impostato l'interruttore e quali diagrammi e nodi sono coinvolti.
- **Audit.** Ogni cambio di interruttore è `instrument.switch`. Ogni scrittura fatta da un diagramma è `instrument.write`, oppure `instrument.refused` quando viene rifiutata. Ognuna riporta il diagramma, il nodo, lo strumento e il comando.
- **Il deploy avvisa.** Un nodo che scriverebbe su uno strumento è una nota sul diagramma. Compare nelle **notes** della barra e nell'elenco che stampa `hotloop-flow test`. La nota nomina lo strumento e dice che le sue scritture sono disattivate finché qualcuno non le attiva. I file del flusso che leggono soltanto restano invariati.

## Portare un VI LabVIEW

Importa un `.vi` nella finestra Import dell'editor (o `import_vi` via MCP, o `POST /flows/import-vi`). FlowLab legge ciò che può ed elenca, prima di aggiungere qualsiasi cosa, ciò che non porta con sé. Leggi docs/labview-import.md: dice esattamente che cosa viene portato e che cosa no. In breve: il nome del VI, la descrizione, la versione, i nomi del pannello frontale e i VI richiamati arrivano come nota su un flusso a parte. I collegamenti e le primitive del diagramma a blocchi no, quindi il diagramma sta a te disegnarlo con quei nomi accanto.
