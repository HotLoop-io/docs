---
title: "Backup e ripristino"
description: "Crea istantanee logiche del database, ripristinale con una guardia contro uno schema più recente, e salva a parte la chiave delle password dei dispositivi."
---

:::note[Comprende anche ciò che sta arrivando]
Questa pagina comprende anche alcune novità successive a HotLoop core 4.33.1, l'ultimo rilascio. Alcune parti potrebbero non essere in ciò che hai installato. Le [note di rilascio](/it/releases/) dicono cosa è cambiato.
:::

HotLoop salva ogni giorno i dati del tuo stabilimento e li ripristina con un solo comando. Un disco morto ti costa allora un ripristino, non una ricostruzione. Dalla 4.12.0 crea istantanee logiche dello storico, limitate ai dati delle tabelle, e le ripristina. I backup sono attivi per impostazione predefinita, ogni giorno (`HOTLOOP_BACKUP_ENABLED`, `HOTLOOP_BACKUP_INTERVAL` 24h), nel binario e nel chart Helm. Vanno sotto `HOTLOOP_BACKUP_DIR`, che per impostazione predefinita è `backups` nella directory dati di HotLoop, cioè `HOTLOOP_DATA_DIR`, altrimenti `/data` se scrivibile, altrimenti `~/.local/share/hotloop`. Un'installazione senza volume di backup configurato non scrive quindi mai backup in silenzio nel filesystem effimero di un container.

## Cosa ti dà un backup

Un backup è un'istantanea di ogni riga di ogni tabella di dati utente. Ogni backup è una directory con un file per tabella e un piccolo `manifest.json`. Il manifesto contiene la versione di HotLoop, le migrazioni applicate dal database e il timestamp, oltre al numero di righe di ogni tabella e alle sue colonne con i loro tipi.

## Dove finiscono i backup e dove comincia il tuo piano

- **Non `pg_dump`/`pg_restore`.** L'immagine di esecuzione del Gateway (`gcr.io/distroless/static-debian12:nonroot`) è volutamente un binario statico e nient'altro: niente shell, niente gestore di pacchetti, niente binari esterni di alcun genere. Qui tutto passa dalla stessa connessione al database che l'applicazione già tiene.
- **Non è un backup dello schema.** Lo schema viene ricostruito automaticamente a ogni avvio (`HOTLOOP_DB_MIGRATE`, attivo per impostazione predefinita). Un backup cattura solo i *dati* delle tabelle, e un ripristino presuppone sempre che lo schema sia già stato ricostruito da quelle migrazioni.
- **Non un ripristino a un punto nel tempo.** Non c'è archiviazione WAL né replica continua: un backup è un'istantanea del momento in cui è girato. Tutto ciò che viene scritto dopo di esso e prima del successivo non è coperto.
- **Non uno storage fuori macchina.** La directory dei backup (`HOTLOOP_BACKUP_DIR`, sostenuta dal PVC `backup.persistence` del chart) è ancora un solo volume nello stesso cluster. Portare i backup su uno storage durevole, replicato o offline è compito dell'operatore: copia il volume su uno storage a oggetti, fai uno snapshot del PVC, o usa ciò che la tua infrastruttura offre. HotLoop considera lo storage durevole una responsabilità dell'infrastruttura e non reinventa un adattatore multi-cloud per esso.

## Proteggere i file di backup

I file di backup sono sensibili. Il file `users.copy` contiene gli hash bcrypt delle password e dei PIN kiosk. `sessions.copy` e `write_audit.copy` contengono i record delle sessioni e la traccia di controllo delle scritture. I file sono creati in modalità `0640` (la directory dei backup `0750`). Un file già presente è un errore, mai sovrascritto. È un minimo, non un sostituto della protezione del volume: tieni il volume dei backup su uno storage cifrato a riposo e limita chi e cosa può leggerlo. Riserva la stessa cura a ogni copia fuori macchina.

Il file `devices.copy` contiene l'indirizzo e la configurazione di protocollo di ogni dispositivo, come memorizzati, comprese le credenziali con cui i driver accedono. Quanto siano leggibili dipende dalla chiave, più sotto. Dalla 4.15.1 l'API nasconde ogni credenziale di dispositivo a ogni ruolo, admin compreso, ma un file di backup non è dietro l'API. Vedi [Autenticazione e utenti](/it/iot/authentication/#dove-le-credenziali-restano-in-chiaro).

## Credenziali dei dispositivi e chiave segreta

Un backup viene copiato su un portatile, una condivisione e un ticket, quindi le credenziali al suo interno sono cifrate. La chiave non è mai nel database né in un backup.

- **Con `HOTLOOP_SECRET_KEY_FILE` impostato** (lo imposta il chart, con una chiave che genera all'installazione e conserva tra aggiornamenti e disinstallazioni), ogni credenziale con chiave è cifrata nel database. Comprende la `password` dei dispositivi OPC UA, CODESYS, MQTT, HTTP, MTConnect e UniFi, la `community` e le passphrase dei dispositivi SNMP, i valori degli header HTTP e MTConnect come le chiavi API, la password di ogni altro broker MQTT che la scoperta ascolta, e la password di ogni destinazione dello storico. `devices.copy`, `mqtt_sources.copy` e `historian_targets.copy` contengono il testo cifrato. Il manifesto elenca la chiave usata come `secretKeyIds`: un id, mai la chiave.
- **Senza**, quelle credenziali restano nel database e in `devices.copy` in chiaro, e HotLoop lo dice nel log di avvio. Senza chiave non puoi salvare console UniFi, broker MQTT con password o destinazioni dello storico con password. Impostane una e riavvia: tutto ciò che è già memorizzato viene cifrato a quell'avvio.
- **Anche una credenziale scritta in un URL o in un testo viene sigillata**: `mqtt://user:pass@host`, un valore di query `?token=` o `?api_key=`, o un `body` HTTP che menziona una password. L'indirizzo o l'opzione di un dispositivo che ne contiene una viene sigillato per intero, e i driver lo ricevono esattamente come digitato. Un URL senza nulla di segreto resta leggibile. Senza chiave questi valori sono in chiaro come il resto, e il log di avvio lo dice. Con una chiave, tutto ciò che è già memorizzato viene sigillato a quell'avvio. L'opzione password resta il posto migliore dove metterne una.

**Il ripristino richiede la stessa chiave.** `--restore-from` controlla il manifesto prima di caricare una riga, e rifiuta un backup cifrato con una chiave che l'HotLoop che ripristina non ha. L'errore nomina la chiave che serve. Ripristina con quel file di chiave montato. Se la chiave è persa per sempre, aggiungi `--restore-keep-unreadable-credentials`: tutto il resto torna. Ogni dispositivo la cui credenziale non si può aprire resta giù, dicendo di quale chiave ha bisogno, finché qualcuno non inserisce di nuovo la credenziale. Un backup fatto prima dell'esistenza di una chiave si ripristina ovunque, e le sue credenziali sono cifrate appena il ripristino finisce.

**Tieni la chiave dove non c'è il backup.** Una chiave conservata accanto ai suoi backup non protegge nulla. Con il chart è il Secret `<release>-secret-key`, di cui fai il backup separatamente, come il resto dei secret del cluster.

## Che cosa viene salvato, e in che ordine

Ogni tabella di dati utente, nell'ordine di dipendenza delle chiavi esterne (una tabella viene sempre dopo tutte le tabelle a cui puntano le sue chiavi esterne):

```
devices → tags → tag_latest → alarm_definitions → alarm_state →
alarm_events → automations → automation_runs → blueprints → scripts → script_runs →
recipes → recipe_versions → recipe_applications → events → write_audit →
settings → users → sessions → user_certificates → energy_meters → energy_meter_state →
energy_buckets → fleet_members → report_definitions →
report_runs → entity_state_log → tag_history
```

Questo elenco è abbreviato, e `backup.Tables` è l'elenco completo, con le tabelle di entità e apparecchiature ed `entity_last_state`. L'`entity_state_log` del registro è partizionato per mese in entrambe le modalità di storico. Viene subito prima di `tag_history`, l'unica tabella più grande. Un ripristino carica le sue righe prima che esistano le sue partizioni mensili, quindi finiscono nella partizione predefinita. All'avvio di un Gateway che registra, la manutenzione del registro crea le partizioni del mese scorso e di questo mese attorno alle righe che vi appartengono, ed elimina le righe più vecchie dalla partizione predefinita man mano che superano la conservazione, così la conservazione raggiunge ogni riga ripristinata. Vedi [Registro](/it/iot/logbook/).

Gli script tornano con la loro storia. Un'esecuzione che il backup ha colto a metà torna `running`. Il primo avvio del Gateway la segna come annullata, `interrupted by restart`, come un'esecuzione interrotta da un crash, perché nulla riprende un'esecuzione. Vedi [Script](/it/iot/scripts/).

Le ricette tornano con ogni versione e ogni applicazione. Un'applicazione che il backup ha colto a metà torna `applying`. Il primo avvio del Gateway la segna `failed`, con il suo id di chiamata nell'audit delle scritture, perché nulla ne riprende una e nulla ne annulla una. Vedi [Ricette di setpoint](/it/iot/recipes/).

`schema_migrations` è esclusa di proposito: `store.Migrate` la ricostruisce, insieme al DDL di ogni tabella, dalle migrazioni incorporate. È l'unica voce di `backup.ExcludedTables`, che registra perché ogni tabella esclusa è esclusa.

L'elenco è tenuto a mano, ed è così che una tabella può essere aggiunta da una migrazione e finire silenziosamente fuori da ogni backup. Due test lo impediscono, ed entrambi girano contro un database reale in entrambe le modalità di archiviazione. Le tabelle dei report pianificati (`report_definitions`, `report_runs`) sono le prime tabelle aggiunte sotto queste protezioni. I file di output dei report sono sul volume dei report e non fanno parte di un backup del database. `tag_history` viene caricata per ultima nel ripristino: non ha chiavi esterne proprie ed è di gran lunga la tabella più grande, così ogni piccola tabella di configurazione fallisce subito, se deve fallire, prima ancora che quel lungo passaggio inizi.

**`settings` ha un'eccezione voluta.** La riga `history_mode` è scritta da `store.ensureHistorySchema` stesso, una sola volta, nel momento in cui `Migrate` costruisce uno schema dal nulla: registra se *questo server* ha costruito `tag_history` come hypertable TimescaleDB o come tabella partizionata nativa, un fatto sul database contro cui `Migrate` è appena girato, non sullo stabilimento. È esclusa sia dal backup sia dal ripristino di `settings`: ripristinare su una destinazione con capacità diverse (o anche solo su un `Migrate` nuovo contro lo stesso tipo di server) la decisione storica di un'installazione di origine riscriverebbe questa riga per descrivere una forma che la destinazione non ha davvero. Il `Migrate` della destinazione ha già fatto la scelta giusta prima che `Restore` guardi `settings`, e quella scelta viene lasciata com'è.

## Fare un backup su richiesta

- `POST /api/backup` (`backup.run`, solo amministratori) fa un backup subito e restituisce il manifest.
- `GET /api/backup` (`backup.read`, solo amministratori) elenca ciò che c'è sul volume dei backup: nome, dimensione su disco e il manifest (elenco delle tabelle, numero di righe, versione di HotLoop, data e ora) di ciascuno.

Entrambi sono riservati all'admin per omissione dal ruolo operator, la stessa restrizione che `fleet.restart`/`fleet.config`/`notify.test` applicano già ad altre azioni operative, «fallo adesso» o di amministrazione. I conteggi di righe di un elenco di backup, `users` e `sessions` compresi, somigliano più a una diagnostica amministrativa che alle letture di reparto (dispositivi, tag, allarmi) che il ruolo operator deve vedere: `backup.read` non è stato quindi abbassato a un permesso inferiore come lo sono alcune letture. È un giudizio, non un vincolo tecnico, e sarà rivedibile quando un vero flusso di lavoro dell'operatore lo richiederà.

## Pianificare i backup e stabilire per quanto tenerli

`HOTLOOP_BACKUP_INTERVAL` (per esempio `24h`) esegue un backup a intervallo fisso. È volutamente un semplice intervallo, non un parser di espressioni cron, perché il bisogno realistico è «fai il backup ogni tanto» e questo progetto non costruisce nulla per un bisogno che nessuno ha ancora. Lasciarlo vuoto (o `0`) disattiva lo scheduler; l'endpoint su richiesta funziona comunque, per un operatore o un cron esterno che preferisca avviarlo da sé.

`HOTLOOP_BACKUP_RETAIN` (predefinito `7`) mantiene le N directory di backup più recenti, eliminando quelle più vecchie dopo ogni backup riuscito. `0` o meno mantiene tutto, una scelta che chi gestisce l'impianto deve fare deliberatamente su un volume piccolo.

## Ripristinare un backup

**Su un Gateway in funzione, un amministratore ripristina tramite l'API o MCP.** `POST /api/backup/{name}/restore` (`backup.restore`, solo amministratori) e lo strumento MCP `restore_backup` prendono un nome dall'elenco dei backup. Ogni tabella che il backup contiene viene svuotata e caricata da esso in un'unica transazione, quindi un backup che lo schema non può contenere, o un guasto a metà, lascia il database esattamente com'era. Al commit, le credenziali dei dispositivi memorizzate vengono sigillate con la chiave di questo HotLoop e il runtime si ricarica sull'impianto ripristinato. Un corpo facoltativo, `{"keepUnreadableCredentials": true}`, ripristina un backup le cui credenziali sono sigillate con una chiave che questo HotLoop non ha; ciascuno di quei dispositivi chiede allora di nuovo le sue credenziali. La tabella delle sessioni fa parte del backup, quindi le persone collegate tornano com'erano al momento in cui è stato fatto.

Su una macchina nuova, o con nulla in esecuzione, lo stesso ripristino è un flag del binario, eseguito una volta su un database vuoto appena migrato:

```sh
hotloop --restore-from=/data/backups/20260918T220000Z
```

Uno standby fa lo stesso a ogni avvio con `--restore-latest-if-empty=/data/backups`: carica il backup più recente della directory solo quando il database non contiene nulla di quei dati, ed esce con 0 senza toccare nulla quando li contiene, quando la directory non ha ancora un backup o quando il più recente sta ancora arrivando (un backup conta quando il suo manifesto è presente, e il manifesto viene scritto per ultimo). Un backup che non può caricare, di uno schema più recente o sigillato con una chiave che questo HotLoop non ha, è un errore e il pod non parte vuoto. Il chart lo esegue come init container quando `backup.restoreLatestIfEmpty` è true, valore che EmberCORE imposta sulla seconda installazione di una coppia di ridondanza.

Che cosa fa, in ordine:

1. Carica la configurazione e si connette al database esattamente come un avvio normale: `store.Open` esegue le stesse migrazioni, costruendo lo schema in cui il ripristino sta per caricare i dati.
2. **Rifiuta un backup che non può caricare senza perdere qualcosa**: uno fatto con uno schema più recente di quello di questo database, o uno con una tabella o una colonna che questa versione non ha più. Entrambe le cose vengono controllate prima di caricare una sola riga. Vedere "Ripristinare su una versione diversa" più sotto.
3. **Il flag rifiuta se una tabella di destinazione contiene già dati** oltre a quanto `Migrate` ha appena inserito (l'unica riga `history_mode` in `settings`), quindi una tabella anche con una sola riga esistente ferma l'intero ripristino prima che giri qualsiasi `COPY FROM STDIN`. La via dell'API è il modo per ripristinare su un database che contiene dati.
4. Carica ogni tabella, nell'ordine di dipendenza, in una singola transazione, nelle colonne indicate dal manifest.
5. Reimposta la sequenza sottostante di ogni tabella con chiave primaria `bigserial` (`tags`, `alarm_events`, `automation_runs`, `events`, `write_audit`, `sessions`) a uno oltre l'id ripristinato più alto: `COPY FROM STDIN` carica valori di id espliciti senza toccare la sequenza, quindi saltare questo passaggio farebbe collidere il prossimo inserimento normale con una riga ripristinata.
6. Riconta ogni tabella e confronta con i conteggi di righe del manifest, nella stessa transazione ancora aperta.
7. Conferma solo quando ogni conteggio corrisponde. Una differenza, o qualsiasi errore in un passaggio precedente, annulla l'intera transazione: il database di destinazione resta vuoto esattamente com'era, mai caricato a metà.
8. Termina. Nient'altro nel processo parte: né pianificatore di polling, né motore degli allarmi, né server API. Un ripristino non ne ha bisogno, e avviare il runtime contro un database a metà ripristino sarebbe di per sé un pericolo.

### Passare a PostgreSQL 17

Questo backup viene fatto dall'applicazione in esecuzione, tramite la sua connessione al database in esecuzione, quindi non può essere il backup per il passaggio da PostgreSQL 16 a 17: quel passaggio avviene prima che il database parta. La sicurezza dell'aggiornamento stesso è che non scrive mai nella directory di PostgreSQL 16, che conserva intera come `pgdata.pg16` (la pagina su k3s e Helm, "PostgreSQL 17"). Faccia comunque questo backup sulla vecchia versione prima di aggiornare, perché è la copia che vive fuori macchina. Ripristinarlo sul nuovo database è il normale ripristino qui sotto: porta righe, non il motore, quindi non importa quale versione maggiore le abbia scritte.

### Ripristinare su una versione diversa

La versione con cui ripristina raramente è quella che ha fatto il backup. Il backup è stato fatto mesi fa con ciò che girava allora, e la macchina che sta ricostruendo esegue quella di oggi. Ecco quindi che cosa si ripristina su che cosa.

**Un backup più vecchio su un HotLoop più recente: sì.** È il caso che conta, ed è testato da ogni livello di schema che c'è stato, da `0001_core` a oggi, su TimescaleDB e su PostgreSQL semplice, con l'applicazione avviata dopo.

- Ogni manifest registra le colonne di ogni tabella, nomi e tipi. Il ripristino carica ogni file esattamente in quelle colonne, per nome. Una colonna aggiunta dopo il backup prende il suo valore predefinito. `entity_id`, `service` e `call_id` di `write_audit` tornano vuoti su ogni riga di audit precedente ai servizi di entità, che è ciò che quelle righe erano: semplici scritture di tag.
- Una tabella aggiunta dopo il backup resta vuota, e l'applicazione riempie ciò che può all'avvio. La prima sincronizzazione del registro delle entità dà a ogni tag ripristinato la sua entità di lettura, a ogni tag armato la sua entità di controllo e a ogni definizione di allarme la sua entità di allarme, con i nomi che il registro avrebbe dato loro. I dispositivi di un backup precedente all'albero delle attrezzature vengono collocati al suo interno in base al testo di sito, area e linea durante il ripristino stesso, nello stesso modo in cui li ha collocati l'aggiornamento. Ciò che non è mai stato nel backup non può tornare: etichette, entità composite e nomi di entità che un operatore ha personalizzato dopo il backup.

**Un backup più recente su un HotLoop più vecchio: no, rifiutato.** Il manifest registra ogni migrazione applicata dal database del backup. Se ne ha una che questo database non ha mai eseguito, il ripristino si ferma prima di caricare una riga e lo dice:

```
refusing to restore: this backup was taken by HotLoop <its version> with the
database schema at <its newest migration>, which is newer than this database's
schema at <this database's newest migration> (HotLoop <this version>). ...
Restore it with HotLoop <its version> or a later release
```

"Più recente" significa migrazioni, non stringhe di versione. Una stringa di versione dice quale binario ha fatto il backup, e le build di sviluppo, le release candidate e i rami di hotfix rendono un'ipotesi il confronto. Le migrazioni dicono com'era davvero lo schema, e vengono confrontate come insieme, quindi una migrazione mancante viene colta ovunque cada nell'ordine. Le versioni sono nel messaggio perché la versione è ciò su cui può agire: con quale release ripristinare.

**Un backup con una colonna che questa versione non ha più: rifiutato, per nome.** Il giorno in cui una migrazione elimina, rinomina o cambia il tipo di una colonna, un backup precedente ha dati per cui la nuova tabella non ha posto. Il ripristino non tira a indovinare. Nomina ogni colonna di questo tipo, in ogni tabella, prima di caricare qualsiasi cosa:

- una colonna che la tabella in uso non ha viene rifiutata, a meno che `backup.columnRenames` non la associ al suo nuovo nome. Una migrazione che rinomina una colonna aggiunge quella voce, e un test che ripristina un backup precedente, nella stessa modifica. Oggi non ci sono ridenominazioni, quindi la mappa è vuota;
- una colonna il cui tipo è cambiato viene rifiutata. Il COPY binario non porta tipi, quindi i byte verrebbero letti come il nuovo tipo o respinti a metà;
- una colonna che la tabella in uso ha aggiunto come `NOT NULL` senza valore predefinito viene rifiutata, perché nulla può riempirla.

La via d'uscita è la stessa per tutti e tre: ripristinare con la release che ha fatto il backup, poi aggiornare quel database sul posto, che è il modo in cui la migrazione era pensata per incontrare quei dati.

Caricare per nome copre anche il cambiamento che nessuno nota: una colonna eliminata e riaggiunta, o una tabella ricostruita, così le colonne finiscono in un ordine diverso. Caricare per posizione metterebbe i valori di una colonna in un'altra senza errore ogni volta che i tipi coincidono. Per nome, ognuno finisce dove deve.

**I backup fatti prima che i manifest registrassero tutto questo** (ogni backup fatto prima di questa release) non hanno elenchi di colonne né schema. Si ripristinano comunque:

- Senza elenchi di colonne, il ripristino ricade sulla posizione. Un file con meno colonne della tabella va nelle prime colonne della tabella, e il resto prende i valori predefiniti. È corretto per ogni schema finora, perché ogni migrazione fino a oggi ha solo aggiunto colonne, e `ALTER TABLE ADD COLUMN` aggiunge sempre in fondo. Un file con più colonne della tabella viene rifiutato da PostgreSQL stesso.
- Senza schema, il ripristino presume che il backup sia il più recente possibile: `0007_service_audit.sql`, la migrazione più nuova all'epoca in cui i manifesti hanno iniziato a registrarla. Questa ipotesi può solo rifiutare un ripristino che avrebbe funzionato, mai lasciarne passare uno che non avrebbe funzionato. In pratica non rifiuta nulla, perché ogni HotLoop con questo controllo ha già eseguito tutte le migrazioni fino a quella.

Il primo backup che questa release fa registra tutto, quindi il ripiego conta solo per i backup già presenti su un volume di backup.

### Procedura di ripristino, passo per passo

1. Porti la directory del backup sulla macchina o sul volume che il binario `hotloop` dell'installazione di destinazione può leggere: è il punto in cui rientra in gioco la copia fuori macchina del volume dei backup fatta da chi gestisce l'impianto.
2. Punti `HOTLOOP_DB_*` al database di **destinazione**. Deve essere raggiungibile e non avere ancora dati in nessuna delle tabelle salvate (un database nuovo e vuoto è il caso normale; lo schema verrà costruito al passo 3).
3. Esegua `hotloop --restore-from=<path to the backup directory>`.
4. Legga l'ultima riga del log: `restore complete` con il numero di tabelle e righe, oppure un errore che spiega esattamente che cosa è stato rifiutato e perché.
5. Avvii `hotloop` normalmente contro quello stesso database.

## Passare da un database a un altro

Un backup è la stessa cosa qualunque database lo abbia fatto: file COPY binari di PostgreSQL e un manifest che nomina il tipo Postgres di ogni colonna. Spostare un impianto da un database a un altro è quindi un backup sul vecchio e un ripristino nel nuovo. Nient'altro.

- **Da SQLite a Postgres o TimescaleDB.** Per una macchina che ha superato il suo file: fai un backup, punta `HOTLOOP_DB_*` al nuovo server (`HOTLOOP_DB_TYPE=postgres`), ripristina. Su un server TimescaleDB lo storico finisce in una hypertable.
- **Da Postgres o TimescaleDB a SQLite.** Per uno stabilimento che scende su una macchina piccola, fai la stessa cosa al contrario, con `HOTLOOP_DB_TYPE=sqlite`.
- **Da Postgres semplice a TimescaleDB, e viceversa.** La modalità di storico è persistente, quindi puntare un Gateway al Postgres semplice di una macchina IoT mantiene le sue partizioni. Per ottenere una hypertable, ripristini in un TimescaleDB nuovo. Nell'altro senso si ottengono partizioni.

Ciò che viene controllato in ingresso è ciò che viene controllato per qualsiasi ripristino: ogni colonna per nome e tipo rispetto alla destinazione, con le colonne di SQLite lette come i loro tipi Postgres, così un backup dell'uno si ripristina nell'altro o viene rifiutato per lo stesso motivo che avrebbe ovunque. `history_mode` non viene mai copiato: la destinazione mantiene ciò che hanno deciso le sue migrazioni. Le sequenze risultano corrette in entrambi: su Postgres le sposta `fixSequences`, e l'AUTOINCREMENT di SQLite avanza da solo oltre qualsiasi id ripristinato al suo interno.

## Fai uno snapshot prima di un aggiornamento

Attivo per impostazione predefinita (`snapshot.enabled` nel chart, richiede `backup.enabled`). Quando un aggiornamento Helm porta la release a un'altra versione del chart, un Job di pre-aggiornamento esegue `hotloop --snapshot-to=/data/backups/snapshots/<the version it left>` prima di cambiare qualsiasi cosa, e lascia un ConfigMap marcatore chiamato `<release>-snap-<version>` (punti come trattini) quando lo snapshot è completo. Lo snapshot è un backup come gli altri, preso in un'unica lettura coerente, conservato in una directory propria in modo che la retention dei backup giornalieri non lo conti né lo cancelli mai.

- **Nessuna migrazione viene eseguita prima.** Il Job è la nuova immagine puntata al vecchio database, quindi apre il database senza migrare, ed esegue il backup delle tabelle che quel database ha: una tabella che aggiunge la nuova release non c'è e non ha nulla da perdere. Questo significa anche che il primo aggiornamento a una release che ha questa funzione è coperto anche se la release che si lascia non ha il comando di snapshot.
- **Uno snapshot che non può essere preso ferma l'aggiornamento.** Nulla viene cambiato senza uno.
- **Il rollback rimette i dati a posto.** Il rollback con un tocco della dashboard a una versione il cui marcatore esiste imposta `snapshot.restore`, e il chart esegue `hotloop --snapshot-restore` in un init container, dopo che il database risponde e prima che parta l'app, con il pod più nuovo ormai rimosso. Sostituisce tutte le tabelle che lo snapshot contiene in un'unica transazione, esattamente come fa il ripristino dell'API, e lascia `.restored` nella directory dello snapshot con il nome dello snapshot rimesso, così un riavvio del pod non rimette mai lo stesso snapshot sopra ciò che lo stabilimento ha scritto da allora. Ciò che lo stabilimento ha scritto dopo l'aggiornamento e prima del rollback viene sostituito dallo snapshot: lo snapshot è il punto a cui torna il rollback.
- **Cosa può raggiungere.** Il ripristino fa parte del chart a cui si torna, quindi il primo rollback che riporta i dati è verso una versione che ha questa funzione.

## Disattivare e riattivare i backup

Un admin li disattiva o li riattiva da Impostazioni, Servizi integrati, o con il `save_settings` di MCP (`ui.backupEnabled`, true o false). Disattivato ferma la pianificazione e il pulsante Esegui backup (le route dei backup rispondono che i backup sono disattivati); attivato avvia una nuova pianificazione da quel momento. I backup già fatti restano sul volume in entrambi i casi. La scelta è conservata nel database, vince su `HOTLOOP_BACKUP_ENABLED` e resta dopo un riavvio e un aggiornamento; la variabile è solo il valore predefinito per un'installazione che non ha mai scelto. La voce mostra se il servizio è in esecuzione, e quando è attivo ma non in esecuzione, perché (un backup non è riuscito ad avviarsi). Ogni modifica è nel registro di sistema con chi l'ha fatta.

## Configurazione

| Variabile | Valore predefinito | <span class="sr-only">Dettagli</span> |
|---|---|---|
| `HOTLOOP_BACKUP_ENABLED` | `true` | Attivo nel binario e nel chart; `false` disattiva la pianificazione e le route dell'API. Una scelta fatta in Impostazioni prevale |
| `HOTLOOP_BACKUP_DIR` | `/data/backups` | Dove vengono scritti i backup; pensata per essere un PVC (`backup.persistence` nel chart) |
| `HOTLOOP_BACKUP_RETAIN` | `7` | Vengono mantenuti gli N backup più recenti; `0` o meno mantiene tutto |
| `HOTLOOP_BACKUP_INTERVAL` | non impostato | ad es. `24h`; non impostato significa solo su richiesta |

`--restore-from=<dir>` è un'opzione da riga di comando del binario `hotloop`, non una variabile d'ambiente; vedere "Ripristinare un backup" più sopra.

## Contro che cosa è stato eseguito

HotLoop è stato eseguito su apparecchiature reali e server reali, e su bare metal il 2026-11-17.
