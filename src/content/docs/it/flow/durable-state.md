---
title: "Stato durevole, misurato"
description: "Contesto che sopravvive a un riavvio e collegamenti durevoli che toccano il disco solo quando la destinazione non risponde, con i numeri di entrambi."
---

Se lo storico si ferma per un'ora, non devi perdere un'ora di letture, purché il guasto stia nella quota su disco (256 MiB per impostazione predefinita: circa un'ora a 100 letture al secondo con letture da 120 byte, misurato su 2.13.1). Un contatore in un flusso non deve ripartire da zero perché il pod si è spostato. Entrambe le cose stanno in un file SQLite sul volume. Questa pagina spiega cosa contiene, cosa garantisce, cosa non garantisce e quanto costa a una scheda flash.

Un solo file, `state.db`, nella directory dei dati. Il contesto persistente e le code dietro i collegamenti durevoli lo condividono, perché due archivi sarebbero due cose da dimensionare, salvare e tenere allineate.

## Contesto che sopravvive a un riavvio

Il contesto di flusso, globale e di nodo viene caricato dal file la prima volta che usi un ambito e poi vive in memoria. Le letture non toccano mai il disco, e `CompareAndSwap`, `Increment` e `Update` sono lo stesso codice di prima, atomico sotto lo stesso blocco. Dopo un riavvio ritrovi il tuo contatore e si riparte da lì. Un `CompareAndSwap` su un valore tornato dal disco funziona ancora, compreso l'intero salvato da un nodo function.

Cosa cedi: le scritture arrivano in ritardo. Un valore modificato aspetta `store.context.flushInterval` (30 secondi) e tutto ciò che è cambiato in quella finestra va nel file in un'unica transazione. Diecimila incrementi di un contatore in una finestra sono una sola riga scritta. Un valore impostato a ciò che era già non produce nessuna scrittura, e così la scheda SD è al riparo sotto un flusso che salva la stessa temperatura ogni secondo. Un arresto pulito scrive prima tutto. Un `kill -9` o un'interruzione di corrente perde al massimo l'intervallo. Impostalo a `0s` e ogni modifica viene scritta prima che la chiamata ritorni, a spese della scheda.

Solo ciò che sopravvive a JSON sopravvive a un riavvio: numeri, stringhe, booleani, date e ore, buffer di byte, liste e oggetti. Se metti una funzione o un socket nel contesto, il `set` fallisce indicando la chiave e non salva mai metà del valore. Il contesto di un nodo sparisce quando il nodo viene eliminato, quello di un flusso quando viene eliminata la scheda. Entrambi vanno via al deploy, nello stesso passaggio che fa Node-RED.

## Collegamenti durevoli

Segna un collegamento come durevole sul nodo da cui parte. La chiave è `ew_durable`, un elenco degli id dei nodi a cui porta quel collegamento. Il file del flusso continua a caricarsi e salvarsi byte per byte, perché gli altri strumenti ignorano la chiave:

```json
{
  "id": "count", "type": "function", "z": "line3", "x": 290, "y": 100,
  "ew_durable": ["influx"],
  "wires": [["influx", "reply"]]
}
```

Ogni collegamento da `count` a `influx` ora è durevole. Il collegamento verso `reply` resta un collegamento normale.

Che cosa fa un collegamento durevole:

- **Non scrive nulla finché la destinazione tiene il passo.** I messaggi passano dalla memoria direttamente nella casella della destinazione, come su un collegamento normale, e il database di stato non viene toccato. Un progetto che scriveva tutto per prima cosa è arrivato a centinaia di gigabyte al giorno su una scheda flash, per coprire un guasto che capita poche ore all'anno: per questo la regola è questa.
- **Passa al disco quando non tiene il passo.** Il collegamento inizia a riversare sul disco appena il gestore della destinazione restituisce un errore, la sua casella è piena o non è in esecuzione. Da lì in poi ogni messaggio viene confermato nel file prima che ritorni il `Send` del nodo mittente, quindi, una volta che il mittente è andato avanti, un `kill -9` non può portarsi via il messaggio. I messaggi già in viaggio verso la destinazione vengono deviati su disco, in ordine, dietro quello che è fallito. Nell'esempio qui sopra `reply` è il secondo nel cablaggio. Finché il collegamento riversa, un HTTP 200 significa che la lettura è su disco.
- **Si svuota in ordine, a blocchi dove la destinazione li accetta.** Una pompa passa alla destinazione i messaggi più vecchi su disco e aspetta che li prenda. Nessun messaggio ne supera un altro. Una destinazione che scrive in un database può prendere fino a 256 messaggi come una sola scrittura, e `influxdb out` lo fa. Con lo storico che risponde a una scrittura in 8 ms, un arretrato si svuotava a circa 110 letture al secondo, un messaggio alla volta, e un impianto che ne invia 100 al secondo ne recuperava appena. Con qualche centinaio di letture per scrittura, si svuota alla velocità che le scritture permettono. Ogni altra destinazione riceve ancora un messaggio alla volta. Se un blocco non viene preso, i messaggi prima del primo fallito sono segnati come completati. Quello viene riprovato da solo con il nuovo tentativo descritto più sotto, e il resto parte di nuovo come blocco. Quando la coda è vuota, il collegamento torna in memoria e smette di scrivere.
- **Riprova ciò che la destinazione non riesce a gestire.** Lo stesso messaggio riparte dopo 250 ms, poi 500 ms, raddoppiando fino a 5 secondi, per tutto il tempo necessario. I nodi Catch del flusso vengono a sapere del primo errore e non di ogni nuovo tentativo. Una destinazione ferma, sostituita da un deploy o che non è riuscita ad avviarsi viene aspettata, non saltata.
- **Sopravvive a un riavvio.** Quello che è ancora su disco quando il processo torna viene consegnato per primo.
- **Rispetta una quota su disco.** `store.durable.maxBytes` (256 MiB) copre tutti i collegamenti durevoli insieme, contando il corpo di ogni messaggio più 64 byte. Quando è piena, decide il nodo a cui porta il collegamento, in base alla politica di overflow che ha già. `block` aspetta fino a `blockTimeout` che si liberi spazio e poi dà errore, e `drop-newest` rifiuta il messaggio in arrivo. `drop-oldest` espelle il messaggio più vecchio che non è in consegna, e `error` solleva l'errore verso un nodo Catch. Ogni caso viene contato e annunciato come evento di scarto. Vale un'eccezione: un messaggio già accettato in memoria che il collegamento deve poi spostare su disco entra anche oltre la quota, perché rifiutarlo significherebbe scartarne uno più vecchio e tenerne di più recenti. L'eccesso è al massimo ciò che contiene la destinazione, cioè la sua casella più il messaggio che la sua goroutine ha preso e non ha ancora avviato. La quota può quindi segnare per un attimo qualche messaggio in più. Il file risulta un po' più grande della quota, per l'overhead delle pagine di SQLite e il write-ahead log. Un test lo riempie, lo svuota e lo riempie di nuovo sei volte per provare che non continua a crescere.
- **Mostra la sua profondità.** `hotloop_flow_durable_wire_depth{wire="..."}` sono i messaggi in attesa, con `_bytes`, `_delivered_total`, `_retries_total` e `_dropped_total` accanto, e `hotloop_flow_durable_bytes` rispetto a `hotloop_flow_durable_max_bytes` è la quota.
- **Non riavvia il nodo.** Segnare un collegamento come durevole su un flusso in esecuzione è una modifica di cablaggio, come spostare un collegamento.

Un collegamento che smette di essere durevole, o viene eliminato, vede la sua coda svuotata, contata come scartata e annunciata. Quei messaggi non hanno dove andare, e tenerli riempirebbe la quota con una coda che nessuno vede.

### Che cosa promette e che cosa no

**Finché il collegamento è sano esiste una finestra di perdita.** In memoria ci sono la casella della destinazione e la chiamata che sta eseguendo, e un `kill -9` o un'interruzione di corrente se le porta via. È il prezzo di non scrivere nulla. Con una casella da 1024 e una destinazione veloce sono i messaggi di circa un ciclo di lettura. Quando il collegamento riversa su disco, cioè quando la destinazione è ferma e i dati sono a rischio, non c'è nessuna finestra di perdita. Il test con kill -9 qui sotto si fa a metà del guasto proprio per questo, con la coda su disco. I test non uccidono il runtime a collegamento sano per contare, perché la risposta è "ne mancano pochi" e il progetto è questo.

**La consegna è almeno una volta.** La destinazione ha preso un messaggio quando il suo gestore ritorna senza errore. Dopo, il collegamento lo segna come completato su disco. Un `kill -9` tra i due passaggi significa che il messaggio riparte dopo il riavvio. Quanti dipende da `store.durable.ackFlush`. I segni vengono scritti insieme, quindi con il valore predefinito `100ms` sono i messaggi completati negli ultimi 100 ms. Con `0s` ogni segno viene scritto prima di inviare il messaggio successivo, quindi al massimo quello in volo, o il blocco in volo, fino a 256 messaggi, per una destinazione che prende blocchi.

Sembra un buco, quindi ecco cosa lo chiude per la destinazione per cui è stato costruito. Un messaggio che attraversa un collegamento durevole riceve il timbro `msg._queuedAt` con l'ora in cui è entrato. `influxdb out`, senza timestamp configurato, scrive il punto a quell'ora. Una ripetizione è la stessa serie alla stessa ora. InfluxDB la tratta come una sovrascrittura, quindi il numero di righe non cambia. Risolve anche l'altro problema dello store-and-forward. Senza, ogni lettura trattenuta durante un guasto viene timbrata quando InfluxDB torna, e un'ora di storico atterra in un minuto. Una destinazione che timbra all'arrivo, come un `now()` in un insert di Postgres, salverebbe una ripetizione due volte. E metterebbe anche l'ora riprodotta nel posto sbagliato. Usa `msg._queuedAt`.

**"Preso" vale quanto vale il nodo.** `influxdb out` fa la sua scrittura dentro il gestore, quindi preso significa scritto. Un nodo che passa il lavoro a un'altra goroutine e ritorna ha promesso meno. Il collegamento non può essere più durevole di ciò a cui è collegato.

**Alcune proprietà non fanno il viaggio.** Un handle attivo non può attraversare un riavvio e non si può rispondere a posteriori. Per questo `msg.req` e `msg.res` (quelli del nodo HTTP In) e tutto ciò che non si serializza vengono lasciati fuori dai messaggi su un collegamento durevole. La prima volta che succede su un collegamento, viene registrato nel log con il nome della proprietà. Il payload viene sempre mantenuto. Se non può essere salvato, il messaggio viene rifiutato con un errore che indica il percorso.

**Un solo messaggio difettoso può bloccare un collegamento.** Una destinazione che fallisce sempre lo stesso messaggio lo riceve sempre, con la pausa di 5 secondi tra i tentativi, e i messaggi dietro aspettano. Il contatore dei tentativi e la profondità sono il modo per accorgersene. È la scelta giusta per uno storico fermo, ma è il predefinito sbagliato per un messaggio malformato, quindi a un collegamento si può dare un limite. Imposta `"ew_durable_attempts": {"influx": 20}` sul nodo da cui parte, oppure usa la finestra del collegamento nell'editor. Dopo che la destinazione ha rifiutato un messaggio dalla coda quel numero di volte, il messaggio passa al flusso come errore del nodo che lo ha rifiutato, con il messaggio allegato. Un nodo Catch può metterlo da parte e il collegamento va avanti. Senza la chiave non cambia nulla. Non esiste ancora una dead-letter queue: un nodo Catch è il posto dove la costruisci, e `hotloop_flow_durable_wire_given_up_total` conta ciò che ci è finito.

## Impostazioni

```yaml
store:
  path: ""              # empty is state.db in data.dir
  synchronous: normal   # normal | full
  context:
    persist: true
    flushInterval: 30s  # 0s writes every change at once
  durable:
    maxBytes: 268435456
    ackFlush: 100ms     # 0s marks each message before the next is sent
```

Ambiente: `HOTLOOP_FLOW_STORE_PATH`, `HOTLOOP_FLOW_STORE_SYNCHRONOUS`, `HOTLOOP_FLOW_CONTEXT_PERSIST`, `HOTLOOP_FLOW_CONTEXT_FLUSH_INTERVAL`, `HOTLOOP_FLOW_DURABLE_MAX_BYTES`, `HOTLOOP_FLOW_DURABLE_ACK_FLUSH`. Il chart ha gli stessi nomi sotto `store:` in `values.yaml`.

`synchronous: normal` esegue il file in modalità di scrittura anticipata senza un fsync a ogni commit. Un commit sopravvive all'uccisione del processo, ed è il test `kill -9` qui sotto. Non sopravvive a un'interruzione di corrente su ogni file system. `full` sì, e `full` è quello che consuma la scheda.

## La prova

Misurato con un vero InfluxDB 2.9.1 in Podman. Nulla è simulato.

Un produttore invia venti volte al secondo una lettura numerata al flusso in flow.json. Il flusso la conta nel contesto di flusso e la manda, su un collegamento durevole, a `influxdb out`. La lettura non porta un timestamp, quindi un messaggio consegnato due volte sarebbero due righe. Un piccolo passaggio intermedio tra il flusso e InfluxDB registra ogni scrittura che InfluxDB ha accettato. InfluxDB tratta un punto scritto due volte alla stessa ora come un solo punto, quindi le righe da sole non possono mostrare una ripetizione.

| Ora | Che cosa è successo |
|---|---|
| 00:13:53 | Il flusso parte, 20 letture al secondo. |
| 00:14:53 | `podman kill` su InfluxDB. Resta fermo dieci minuti. Il collegamento versa su disco. |
| 00:19:54 | Cinque minuti dopo, profondità della coda 5,989 su disco. `kill -9` sul runtime. |
| 00:19:59 | Il runtime riparte, InfluxDB ancora fermo. Trova 5,992 messaggi su disco e continua a prenderne di nuovi. |
| 00:24:59 | InfluxDB parte. Profondità della coda 11,989. |
| 00:25:25 | Svuotamento in corso, profondità della coda 5,987. `kill -9` sul runtime di nuovo, a metà coda. |
| 00:25:30 | Il runtime riparte con 5,948 su disco. |
| 00:25:53 | Arretrato svuotato. Altri novanta secondi di ingresso costante, poi un conteggio. |

```
deliveries      15987 writes InfluxDB answered 204 to
delivered twice 5 [7829, 7830, 7831, 7832, 7833]
sent            16185
accepted (200)  15982
failed          203
rows stored     15982
distinct seqs   15982
missing         0 []
doubled         0 []
unacked stored  0 []
```

Ogni lettura a cui il flusso ha risposto 200 è in InfluxDB, una volta. **Nessuna mancante, nessuna doppia.** Le 203 fallite erano richieste arrivate mentre il runtime era fermo, cioè il produttore che si sente dire di no. Nessuna è stata salvata.

Cinque messaggi sono stati consegnati due volte a InfluxDB. Sono quelli che il secondo arresto ha colto tra il momento in cui InfluxDB li ha presi e quello in cui il segno di "completato" è arrivato su disco, dentro la finestra di `ackFlush`. Ognuno portava lo stesso `_queuedAt`, quindi la seconda scrittura ha sovrascritto la prima e il numero di righe non si è mosso. Ecco come appare [almeno una volta](#che-cosa-promette-e-che-cosa-no) quando funziona. È anche ciò che una destinazione che timbra all'arrivo avrebbe salvato due volte.

Ciò che questo non copre: un `kill -9` mentre il collegamento è sano. Le letture in memoria in quel momento vanno perse, per progetto, e non le abbiamo contate.

## Che cosa scrive su disco

`write_bytes` da `/proc/<pid>/io` è ciò che al kernel è stato chiesto di inviare allo storage per il processo, tolte le scritture annullate. È il numero che interessa a una scheda flash. Ogni riga è composta da 300 secondi di uno scenario, dopo 30 secondi di assestamento, con disk-writes.sh. Il flusso è quello di prova con InfluxDB dietro, quindi il carico è reale.

```bash
BIN=./hotloop-flow SECS=300 bash docs/durable/disk-writes.sh
```

| Scenario | Frequenza | Svuotamento del contesto | Scritto per ora | Al giorno |
|---|---|---|---|---|
| Inattivo, un collegamento durevole nel flusso | nessuna | 5 s | 0 byte | 0 |
| Collegamento durevole sano, carico costante | 20 msg/s | 30 s | 1.7 MiB | 0.04 GB |
| Collegamento durevole sano, carico costante | 50 msg/s | 30 s | 1.2 MiB | 0.03 GB |
| Idem, contesto svuotato ogni 5 s | 20 msg/s | 5 s | 5.1 MiB | 0.12 GB |
| Idem, contesto svuotato ogni 5 s | 50 msg/s | 5 s | 4.2 MiB | 0.10 GB |
| Solo contesto, collegamento normale | 20 msg/s | 30 s | 1.2 MiB | 0.03 GB |
| Collegamento che versa, InfluxDB fermo | 20 msg/s | 5 s | 728 MiB | 17 GB |
| Collegamento che versa, `synchronous: full` | 20 msg/s | 5 s | 1,011 MiB | 24 GB |

Si legge in tre parti.

**L'inattività non scrive nulla.** Zero byte in cinque minuti.

**Un collegamento sano non scrive nulla di suo.** Le righe sane sono contesto persistente, un contatore incrementato a ogni messaggio, e nient'altro. La riga con solo contesto e collegamento normale resta nel rumore rispetto a queste. L'intervallo di scrittura del contesto era di cinque secondi fino a questa tabella. A venti messaggi al secondo erano 5,1 MiB all'ora, 0,12 GB al giorno, e trenta secondi lo portano a 1,7 MiB, ed è per questo che il valore predefinito è trenta. Un kill -9 perde quindi fino a trenta secondi di contesto.

**Un collegamento che riversa su disco costa caro, ma solo finché riversa.** Ogni messaggio è un commit a sé, circa 10 KB di scritture ciascuno, perché il mittente aspetta il disco. Dieci minuti di guasto a venti al secondo sono circa 120 MiB, un guasto di un'intera giornata circa 17 GB. È il costo di "su disco prima che il mittente vada avanti", pagato solo mentre lo storico è fermo. Il group commit condivide una transazione tra mittenti concorrenti, ma un mittente fa un commit.

Un ultimo numero, perché mi ha colto di sorpresa. A 100 messaggi al secondo questo banco di prova non ha mantenuto sano il collegamento. La destinazione ha smesso di tenere il passo, e il collegamento ha riversato ed è rimasto in riversamento per tutta l'esecuzione, 3.548 MiB all'ora. Non abbiamo indagato se a rallentare fosse il passaggio intermedio o InfluxDB. È il progetto che funziona come scritto. "Arretrato" conta come non tenere il passo, quindi una destinazione più lenta del suo ingresso porta un collegamento durevole su disco. A 50 messaggi al secondo è rimasto sano.

Il progetto precedente scriveva ogni messaggio prima su disco. Sul primo schema (pagine da 4 KiB, una tabella e un indice) ha misurato 632 MiB all'ora a 20 messaggi al secondo, anche con InfluxDB sano. Ha misurato 1.163 MiB con ogni segno di "completato" scritto subito. Da lì viene "il disco solo durante un guasto".

### Su hardware reale

Questi numeri sono stati misurati su una macchina x86 sotto WSL2, e da allora l'archivio durevole è stato eseguito su hardware reale (2026-11-17). I byte scritti dipendono dal codice e dalla dimensione della pagina, quindi le cifre qui sopra restano valide. Come si comporta una scheda con questi numeri (amplificazione di scrittura, usura) è un'altra questione. Lo sono anche memoria, tempo di avvio e messaggi al secondo sostenuti, e quei numeri restano etichettati con il luogo in cui sono stati misurati.
