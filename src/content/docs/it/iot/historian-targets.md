---
title: "Destinazioni dello storico"
description: "Scriva ogni lettura che HotLoop conserva anche nel PostgreSQL, TimescaleDB, SQL Server, InfluxDB, MySQL o MariaDB dell'impianto."
---

HotLoop conserva il proprio storico, e questo non cambia. Ma un impianto ha già un database. L'IT lo salva, lo aggiorna, ci collega Power BI e ne risponde in un audit, e nessuno adotterà il nostro solo per vedere un andamento. Per questo HotLoop scrive lo storico anche nel loro.

Ogni lettura che lo storico integrato conserva va a ogni destinazione: le stesse letture, dopo la stessa banda morta, con la stessa qualità. Né di più né di meno. Un andamento tracciato dalla destinazione e uno tracciato in HotLoop coincidono, perché sono le stesse righe.

Le destinazioni sono in HotLoop IoT, Edge e Gateway. Non nel Relay: non ha uno storico proprio da cui allineare una destinazione, e il compito di un relay è portare le letture a un Gateway, che può scriverle ovunque.

Database in cui scrive HotLoop:

| Tipo | Versioni provate | <span class="sr-only">Dettagli</span> |
|---|---|---|
| PostgreSQL e TimescaleDB | PostgreSQL 16 con TimescaleDB 2.30 | [sotto](#postgresql-e-timescaledb) |
| Microsoft SQL Server | SQL Server 2025 CU9 | [sotto](#microsoft-sql-server) |
| InfluxDB 2 e 3 | InfluxDB 2.9.1 e InfluxDB 3 Core 3.12.0 | [sotto](#influxdb-2-e-3) |
| MySQL e MariaDB | MySQL 26.7.0 e MariaDB 13.0.2 | [sotto](#mysql-e-mariadb) |
| API Kafka (flusso di eventi) | Apache Kafka 4.4.0 e Redpanda 26.2.6; TLS reciproco, Kerberos, OAuth e registri Avro, JSON Schema e Protobuf su Apache Kafka 4.4.0 | [sotto](#api-kafka-flusso-di-eventi) |
| Amazon S3 e store compatibili con S3 | Garage 2.4.1 (firmato in una regione propria); Amazon S3 stesso è il passo successivo | [sotto](#amazon-s3-e-store-compatibili-con-s3) |
| Azure Event Hubs e Microsoft Fabric Eventstream | Apache Kafka 4.4.0 con il login dei servizi; i servizi Azure stessi sono il passo successivo | [sotto](#azure-event-hubs-e-microsoft-fabric) |

## Aggiungi una destinazione

**Impostazioni, Destinazioni dello storico, Aggiungi una destinazione**, oppure `POST /api/historian/targets` (vedere [l'API HTTP](/it/iot/api/#destinazioni-dello-storico)). È solo per gli amministratori, perché una destinazione è un posto dove vanno i dati dell'impianto, e deciderlo spetta a un amministratore. Chiunque possa leggere le impostazioni vede le destinazioni e come sta andando ciascuna.

Una destinazione è un tipo, un indirizzo (`host` o `host:port`), un database, una tabella e un login. La password è cifrata con la stessa chiave delle credenziali dei dispositivi (`HOTLOOP_SECRET_KEY_FILE`, vedere [Backup e ripristino](/it/iot/backup/)) e non esce mai dall'API. Senza chiave, una destinazione con password viene rifiutata: un login di database in chiaro in un backup è esattamente ciò che quella chiave serve a evitare.

HotLoop crea la tabella se non esiste. Se esiste ma non è stata creata da HotLoop (non ha le sei colonne qui sotto), la destinazione risulta non attiva e indica quali colonne mancano, invece di rifiutare ogni lettura una per una.

## Controlla cosa arriva nella tabella della destinazione

Le stesse sei colonne dello storico di HotLoop, così una query scritta per uno legge anche l'altro:

| Colonna | <span class="sr-only">Dettagli</span> |
|---|---|
| `ts` | Quando è stata rilevata la lettura, in UTC, al microsecondo |
| `device_id` | Il dispositivo |
| `tag_name` | Il tag |
| `value` | Il numero, oppure vuoto per una lettura di testo |
| `string_val` | Il testo, oppure vuoto per un numero |
| `quality` | `good`, `bad` o `uncertain` |

La chiave primaria è `(device_id, tag_name, ts)`, con dispositivo e tag per primi perché un andamento chiede un tag nel tempo. Quella chiave è anche il motivo per cui inviare una lettura due volte è innocuo: è una sola riga. L'allineamento qui sotto si appoggia su questo.

## Cosa succede alle letture quando una destinazione è ferma

Questa è la parte che conta, quindi ecco esattamente cosa succede.

**Il polling non la aspetta mai.** Le letture vanno a una destinazione attraverso una coda in memoria, grande quanto quella dello storico integrato (`HOTLOOP_HISTORIAN_QUEUE_SIZE`). Consegnare una lettura non blocca mai. Una coda piena scarta la lettura più vecchia per fare posto, la stessa regola dello storico integrato e per lo stesso motivo: una coda senza limite su un pod con un limite di memoria finisce in un OOM kill, e allora si perdono l'arretrato, i dati in tempo reale e il processo. Una destinazione dietro un firewall che inghiotte ogni pacchetto è provata per non trattenere nulla: né il polling, né lo storico integrato, né uno spegnimento.

**Si allinea quando torna.** Ciò che aspettava nella coda parte per primo. Ciò che la coda ha dovuto scartare parte dopo, dallo storico di HotLoop, che contiene già ognuna di quelle letture. Non c'è una seconda copia su disco da dimensionare o riempire, e l'allineamento funziona finché HotLoop conserva il proprio storico (`HOTLOOP_HISTORIAN_RETENTION_DAYS`, 90 giorni salvo modifica), non finché dura un buffer.

**Un riavvio a metà non dimentica.** Ciò che è dovuto a una destinazione è un intervallo di tempo scritto nella sua riga, non un mucchio di letture in memoria. Un arresto pulito annota esattamente ciò che è dovuto. Un crash non può, quindi nel momento in cui una destinazione va giù o inizia a scartare, HotLoop annota da dove è iniziato, con fine aperta. Il successivo avvio invia tutto da lì.

**Dice ad alta voce ciò che non può inviare.** Due cose non si possono allineare, ed entrambe vanno nel log di sistema, con quante sono e quando sono state rilevate:

- Letture più vecchie della conservazione propria di HotLoop nel momento in cui la destinazione torna. Sono perse anche per HotLoop, e il log nomina l'intervallo esatto. - Letture che il database della destinazione rifiuta del tutto: un valore che la sua colonna non può contenere, un vincolo di controllo che qualcuno ha messo sulla tabella. Il lotto viene diviso finché si trovano le letture che non accetta, così una lettura sbagliata non trattiene mai le altre, e quelle vengono contate come rifiutate. Lo si dice al massimo una volta al minuto, perché un tag che il database non può contenere viene rifiutato a ogni lettura.

Un database che non lascia entrare HotLoop (password sbagliata, nessun permesso di inserimento, una colonna mancante nella tabella) è **non attivo**, mai «in rifiuto». Le letture aspettano e, appena qualcuno lo sistema, arrivano. Si rinuncia solo a un rifiuto che riguarda le letture stesse.

Ogni passaggio finisce nel log di sistema, sotto il soggetto `historian/<id>`:

```
warning  Historian target plant-pg (Plant historian) is down: dial tcp 10.20.0.9:5432: connect: connection refused.
         Readings wait in memory, up to 50000 of them; past that they're sent from HotLoop's own history when it's back.
info     Historian target plant-pg is back after 41m12s down. What waited in memory goes first.
warning  Historian target plant-pg couldn't keep up, and its queue dropped readings taken between
         2026-10-03T10:12:40Z and 2026-10-03T10:43:19Z (182211 readings dropped since HotLoop started).
         They go out from HotLoop's own history next.
info     Historian target plant-pg caught up: 182211 readings taken between 2026-10-03T10:12:40Z and
         2026-10-03T10:43:19Z went out from HotLoop's own history.
```

La scheda Impostazioni mostra la stessa cosa in tempo reale: lo stato (`writing`, `catching up`, `down`, `off`), perché non è attiva, quanto è in attesa e cosa è ancora dovuto.

L'allineamento resta un minuto dietro la lettura più recente che è dovuta, e aspetta che lo storico integrato sia al passo, perché una lettura ancora in quella coda non è ancora nel database. Leggere oltre la farebbe saltare per sempre.

## Disattiva una destinazione, modificala o rimuovila

Spenta, una destinazione non riceve nulla e non le è dovuto nulla per il tempo in cui resta spenta. Ciò che le era già dovuto resta dovuto. Una modifica (una nuova password, un nuovo indirizzo) la riavvia con le nuove impostazioni, e ciò che le era dovuto resta dovuto. Rimuoverla fa dimenticare ciò che le era dovuto. Ciò che contiene già resta nel suo database.

Scrive nelle destinazioni solo l'HotLoop che serve l'interfaccia. Un helper `--mcp-stdio` che gira accanto non lo fa, altrimenti tutto uscirebbe due volte.

## PostgreSQL e TimescaleDB

```json
{"id":"plant-pg","name":"Plant historian","kind":"postgres","address":"db.plant.local","database":"plant",
 "username":"hotloop","password":"...","useTls":true}
```

- La porta è 5432 per impostazione predefinita, e la tabella `hotloop_history`. La tabella può portare uno schema (`history.hotloop`), che deve esistere. - Se il database ha l'estensione TimescaleDB, la tabella che HotLoop crea è una hypertable su `ts`. Se renderla tale fallisce, la tabella resta semplice, accetta comunque ogni lettura, e il registro di sistema dice perché. - Il login deve poter connettersi, creare la tabella la prima volta (oppure la crei tu, con le sei colonne sopra) e inserirvi. Nient'altro. Un login che può leggere la tabella ma non inserirvi è una destinazione giù, non una che rifiuta letture. - `useTls` controlla il certificato del server (`sslmode=verify-full`). `insecureSkipVerify` cifra senza controllarlo (`sslmode=require`). Senza `useTls` la connessione non è cifrata (`sslmode=disable`). - NaN e gli infiniti entrano così come sono: `double precision` li contiene. - Le istruzioni non sono preparate, quindi un PgBouncer in modalità transazione davanti al database va bene.

La tabella, se preferisce crearla da sé:

```sql
CREATE TABLE hotloop_history (
    ts         timestamptz      NOT NULL,
    device_id  text             NOT NULL,
    tag_name   text             NOT NULL,
    value      double precision,
    string_val text,
    quality    text             NOT NULL,
    PRIMARY KEY (device_id, tag_name, ts)
);
```

## Microsoft SQL Server

```json
{"id":"plant-sql","name":"Plant historian","kind":"sqlserver","address":"sql.plant.local","database":"plant",
 "username":"hotloop","password":"...","useTls":true}
```

- La porta è 1433 per impostazione predefinita, la tabella `hotloop_history` nello schema `dbo`. Uno schema davanti (`history.hotloop`) viene usato com'è e deve esistere. - Il database deve esistere. HotLoop crea la tabella, non il database. - La tabella che HotLoop crea ha `ts` come `datetime2(6)`, i nomi come `nvarchar`, `value` come `float`, `string_val` come `nvarchar(max)`, e la chiave primaria `(device_id, tag_name, ts)`. Quella chiave è il motivo per cui un nome di tag può essere lungo al massimo 380 caratteri, e uno più lungo viene rifiutato come lettura e lo si dice: una chiave clusterizzata può essere di 900 byte. - Il login deve poter connettersi, creare la tabella la prima volta (oppure la crei tu, con quelle sei colonne) e inserirvi. Un login che può leggere la tabella ma non inserirvi è una destinazione giù, non una che rifiuta letture. - **NaN e gli infiniti entrano con il loro orario e la loro qualità e senza numero.** Il `float` di SQL Server non può contenerli: la lettura c'è e `value` è NULL. - SQL Server cifra da sé il login: la password non viaggia quindi mai in chiaro. `useTls` cifra anche le letture e controlla il certificato del server; `insecureSkipVerify` cifra senza controllarlo. - Una lettura già presente viene saltata: inviarla due volte dà una sola riga.

La tabella, se preferisce crearla da sé:

```sql
CREATE TABLE dbo.hotloop_history (
    ts         datetime2(6)  NOT NULL,
    device_id  nvarchar(64)  NOT NULL,
    tag_name   nvarchar(380) NOT NULL,
    value      float         NULL,
    string_val nvarchar(max) NULL,
    quality    varchar(16)   NOT NULL,
    CONSTRAINT PK_hotloop_history PRIMARY KEY CLUSTERED (device_id, tag_name, ts)
);
```

## MySQL e MariaDB

```json
{"id":"plant-mysql","name":"Plant historian","kind":"mysql","address":"mysql.plant.local","database":"plant",
 "username":"hotloop","password":"...","useTls":true}
```

Un solo tipo per entrambi: parlano lo stesso protocollo e accettano qui le stesse istruzioni, ed entrambi vengono eseguiti nella suite di test.

- La porta è 3306 per impostazione predefinita, la tabella `hotloop_history`. Un nome con il database davanti (`other.hotloop`) viene usato com'è. Il database deve esistere; HotLoop crea la tabella, non il database. - La tabella che HotLoop crea è InnoDB, con `ts` come `DATETIME(6)` in UTC, `value` come `DOUBLE`, `string_val` come `LONGTEXT`, e la chiave primaria `(device_id, tag_name, ts)`. I nomi sono `utf8mb4_bin`, perché i nomi dei tag di HotLoop distinguono le maiuscole e la collation predefinita dei server no: `Temp` e `TEMP` sarebbero una sola chiave. Quella chiave è il motivo per cui un nome di tag può essere lungo al massimo 512 caratteri, e uno più lungo viene rifiutato come lettura e lo si dice. - **INSERT è l'unico privilegio necessario** una volta che la tabella c'è, e CREATE la prima volta se preferisci che la crei HotLoop. Non legge la tabella e non usa `ON DUPLICATE KEY UPDATE`, che richiederebbe anche UPDATE: una lettura già presente è un duplicato sulla chiave primaria, e viene saltata. - **NaN e gli infiniti entrano con il loro orario e la loro qualità e senza numero.** `DOUBLE` non può contenerli, quindi `value` è NULL. - Un duplicato su un altro indice unico che qualcuno ha aggiunto non è la stessa lettura: viene rifiutato e lo si dice, come un vincolo di controllo. - `useTls` cifra e controlla il certificato del server; `insecureSkipVerify` cifra senza controllarlo. Senza `useTls` la password comunque non viaggia in chiaro (il login predefinito di MySQL 8 la invia cifrata con la chiave del server), ma chiunque sia in mezzo potrebbe scambiare quella chiave: indica `useTls` per tutto ciò che non è sul cablaggio proprio dell'impianto.

La tabella, se preferisce crearla da sé:

```sql
CREATE TABLE hotloop_history (
    ts         DATETIME(6)  NOT NULL,
    device_id  VARCHAR(64)  CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL,
    tag_name   VARCHAR(512) CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL,
    value      DOUBLE       NULL,
    string_val LONGTEXT     CHARACTER SET utf8mb4 NULL,
    quality    VARCHAR(16)  NOT NULL,
    PRIMARY KEY (device_id, tag_name, ts)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
```

## InfluxDB 2 e 3

```json
{"id":"plant-influx","name":"Plant historian","kind":"influxdb","address":"influx.plant.local:8086",
 "org":"plant","database":"hotloop","password":"<an API token>","useTls":true}
```

La stessa destinazione parla con InfluxDB 2 e con InfluxDB 3, su semplice HTTP (`/api/v2/write`, line protocol, timestamp al microsecondo). Rispondono entrambi, quindi non c'è un driver da fissare né nulla da scegliere.

- La porta predefinita è 8086, quella di InfluxDB 2. InfluxDB 3 ascolta sulla 8181 salvo modifica, quindi indichi la porta.
- `database` è il bucket. `org` è l'organizzazione di InfluxDB 2, e InfluxDB 2 ne vuole una: senza, ogni scrittura è un 400 che lo dice, e la destinazione è non attiva con quel messaggio. InfluxDB 3 non ha organizzazioni, quindi la ometta.
- `password` è il token API. Serve il permesso di scrittura sul bucket (InfluxDB 2) o sul database (InfluxDB 3). HotLoop non crea il bucket. Un bucket che non c'è dà un 404, cioè la destinazione non attiva, non letture rifiutate. InfluxDB 3 crea un database quando ci si scrive.
- `table` è la misura (measurement), `hotloop_history` salvo diversa indicazione.
- Una lettura è un punto. Il dispositivo e il tag sono tag, quindi ogni tag di HotLoop è una serie. Il numero (`value`) o il testo (`string_val`) e la qualità (`quality`) sono campi. Inviare una lettura due volte la sovrascrive.
- **NaN e gli infiniti entrano con il loro orario e la loro qualità e senza campo `value`.** Il line protocol non ha modo di scriverli.
- InfluxDB fissa il tipo di un campo per sempre (per shard nella 2, per colonna nella 3). Se qualcos'altro ha già scritto un numero in `string_val` o testo in `value`, le letture di HotLoop dell'altro tipo vengono rifiutate, contate e nominate nel log di sistema, e le altre entrano.
- Un 401 o un 403 (un token che non conosce o che non può scrivere) è la destinazione non attiva, non un rifiuto: nulla viene buttato, e le letture entrano appena il token è giusto.
- `useTls` passa a `https` e verifica il certificato; `insecureSkipVerify` non lo verifica.

### Dal chart

Un deployment può nominare il proprio InfluxDB perché nessuno lo aggiunga in Impostazioni. Nel chart è `historian.influx`: `address` (host:porta), `database` (il bucket), `org` ed `existingSecret`, che contiene il token API. È attivo di default e attende un indirizzo, come l'editore edge attende un broker. All'avvio HotLoop crea un target con il nome di `historian.influx.id`. È `influxdb` a meno che tu non lo cambi. Se il target esiste già, HotLoop lo aggiorna. Ciò che il chart nomina, indirizzo, bucket, organizzazione e token, è del chart. Un target disattivato in Impostazioni resta disattivato. Lo starter Unified namespace dell'App Store EmberNET li compila. Usa l'InfluxDB che installa accanto a HotLoop e Grafana. Così la storia arriva dove la legge Grafana.

## API Kafka (flusso di eventi)

Non un database: un flusso. Ogni lettura che lo storico conserva va a un topic Kafka e, se gliene dà un secondo, anche ogni riga che HotLoop scrive nel proprio log di sistema (allarmi, dispositivi che si collegano e cadono, modifiche di configurazione). Parla l'API Kafka, quindi Apache Kafka, Redpanda e qualunque altro server che risponda a quel protocollo la accettano. Stessa coda, stesso allineamento dallo storico di HotLoop, stesso «un broker non attivo non rallenta nulla» di ogni altra destinazione.

```json
{"id":"plant-stream","name":"Plant event stream","kind":"kafka","address":"kafka1.plant.local:9093,kafka2.plant.local:9093",
 "table":"hotloop.tags","username":"hotloop","password":"...","useTls":true,
 "options":{"sasl":"scram-sha-512","caCert":"-----BEGIN CERTIFICATE-----...","eventsTopic":"hotloop.events"}}
```

- `address` è un elenco di broker separati da virgole, porta 9092 se non indicata. Uno basta per partire: il broker dice dove sono gli altri.
- `table` è il topic delle letture (`hotloop.tags` salvo diversa indicazione). `options.eventsTopic` è il topic degli eventi, `hotloop.events` quando aggiunge la destinazione dal modulo o lo omette nella chiamata API, e vuoto per nessun evento. I due non possono essere lo stesso topic.
- HotLoop crea i topic se non esistono, con le partizioni e la replica predefinite del broker. Un login che non può crearli è una destinazione non attiva con il motivo del broker, quindi li crei prima se il suo non può.
- `options.sasl` è `scram-sha-512`, `scram-sha-256` o `plain`, con `username` e `password`. PLAIN invia la password così com'è, quindi HotLoop lo rifiuta senza `useTls`. Un login che il broker respinge è **non attivo**, con «the broker refused the login» nello stato, mai «rifiuto di letture».
- `useTls` verifica il certificato del broker. Se è stato firmato dalla sua CA, metta la CA in `options.caCert` come PEM. `insecureSkipVerify` cifra senza verificare.
- TLS reciproco, Kerberos, OAuth e uno schema registry si configurano allo stesso modo, nelle sezioni subito sotto.

### Accedere

Tutto ciò che è in questo elenco si trova nello stesso modulo del resto (Impostazioni, Destinazioni dello storico) e nello stesso corpo dell'API. I segreti si scrivono e non si rileggono mai: l'API dice quali sono memorizzati (`secretsSet`), e un segreto omesso in un aggiornamento resta com'è, mentre `""` lo cancella. Sono sigillati con la chiave in `HOTLOOP_SECRET_KEY_FILE`, come la password.

**TLS reciproco.** Per un broker che chiede un certificato a ogni client (`ssl.client.auth=required`). Metti il certificato client, ed eventuale catena dietro di esso, in `options.clientCert` come PEM e la sua chiave in `secrets.clientKey`. Funziona con o senza un accesso SASL sopra, e richiede `useTls`. Un broker che vuole un certificato e non lo riceve è **down**, con le parole del broker stesso (`tls: certificate required`).

```json
{"kind":"kafka","address":"kafka.plant.local:9095","useTls":true,
 "options":{"caCert":"-----BEGIN CERTIFICATE-----...","clientCert":"-----BEGIN CERTIFICATE-----..."},
 "secrets":{"clientKey":"-----BEGIN PRIVATE KEY-----..."}}
```

**Kerberos (SASL/GSSAPI).** `options.sasl` è `gssapi`. `username` è il principal, `user` o `user@REALM`. Indica il realm in `options.kerberosRealm` (o scrivilo nel principal) e il KDC in `options.kerberosKdc`, `host` o `host:port` (88 se non indicato), e HotLoop scrive il `krb5.conf`; oppure incolla un intero `krb5.conf` tuo in `options.kerberosConfig`, che prevale. Il nome del servizio del broker è `kafka` a meno che `options.kerberosService` dica altro, e il ticket che HotLoop chiede è `service/broker-host`, con l'host esattamente come lo annuncia il broker. Accedi con la `password`, o con un keytab in `secrets.keytab` (il file keytab, in base64). Funziona su TLS (`SASL_SSL`) e senza (`SASL_PLAINTEXT`). Un KDC che rifiuta il principal rende la destinazione **down**, con il motivo del KDC.

```json
{"kind":"kafka","address":"kafka.plant.local:9093","username":"hotloop","useTls":true,
 "options":{"sasl":"gssapi","kerberosRealm":"PLANT.EXAMPLE","kerberosKdc":"kdc.plant.local"},
 "secrets":{"keytab":"BQIAAAA..."}}
```

**OAuth (SASL/OAUTHBEARER).** `options.sasl` è `oauthbearer`. HotLoop è un client del tuo provider di identità (Keycloak, Entra ID, Okta, qualsiasi cosa che abbia il client credentials grant): `username` è il client id, `options.oauthTokenUrl` l'endpoint del token, `secrets.oauthSecret` il client secret e `options.oauthScope` uno scope facoltativo. HotLoop prende un token quando una connessione effettua l'accesso e lo tiene finché sta per scadere. Richiede `useTls`, perché un bearer token vale come una password per chi lo legge. Un segreto che il provider di identità rifiuta rende la destinazione **down** con la sua risposta; un token che il broker non accetta è affare del broker.

```json
{"kind":"kafka","address":"kafka.plant.local:9096","username":"hotloop-kafka","useTls":true,
 "options":{"sasl":"oauthbearer","oauthTokenUrl":"https://idp.plant.local/realms/plant/protocol/openid-connect/token"},
 "secrets":{"oauthSecret":"..."}}
```

### Scrivere tramite uno schema registry

Indica `options.registryUrl` e i record portano il loro schema per numero, come li scrivono i serializzatori di Confluent, quindi i consumer di Confluent, ksqlDB, Flink, Spark e kcat li leggono senza codice nostro. Funziona con qualsiasi registry che parli l'API REST di Confluent: Confluent Schema Registry, Apicurio Registry (il suo indirizzo `/apis/ccompat/v7`), Karapace, quello di Redpanda.

- `options.registryFormat` è `avro` (il valore predefinito quando c'è un URL del registry), `json` (JSON Schema) o `protobuf`.
- `options.registryUser` e `secrets.registryPassword` sono l'accesso basic del registry, quando ne ha uno.
- HotLoop registra i suoi schemi sotto `<topic>-value` (il nome di subject predefinito del registry) ogni volta che la destinazione si connette. Registrare ciò che il registry ha già non fa nulla. Se il subject contiene uno schema con cui questo non è compatibile, la destinazione è **down** con le parole del registry, invece di scrivere record che nessuno può leggere.
- Con `https`, `caCert` e `insecureSkipVerify` della destinazione si applicano anche al registry.

Il valore di ogni record è il formato di trasmissione: il byte `0`, l'id dello schema di 4 byte dal registry (big endian), per Protobuf l'indice del messaggio `0`, poi il payload: Avro binario, Protobuf o, per JSON Schema, lo stesso JSON di prima. La chiave resta `deviceId/tag`. `content-type` dice `application/avro`, `application/x-protobuf` o `application/json`.

Gli schemi dicono la stessa cosa del JSON, campo per campo. Una lettura è `ts` (`timestamp-micros` in Avro, `ts_micros` in Protobuf, una stringa data-ora in JSON Schema), `deviceId`, `tag`, `value` (nullable), `text` (nullable), `nonFinite`, `quality` e `unit`; un evento è `at`, `severity`, `category`, `subject`, `actor`, `message` e `detail`, che è il JSON che la riga portava come testo in Avro e Protobuf. Un campo viene solo aggiunto, con un valore predefinito, quindi un registry impostato sulla compatibilità all'indietro continua ad accettarli.

Avro è l'encoder proprio di HotLoop sopra [hamba/avro](https://github.com/hamba/avro) (MIT); Protobuf è scritto con la codifica wire della libreria protobuf di Go.

**Cosa arriva sul topic delle letture.** Un oggetto JSON per lettura, con chiave `deviceId/tag` perché le letture di un tag restino in ordine su una partizione:

```json
{"ts":"2026-10-31T12:00:00.123456Z","deviceId":"press-01","tag":"Zone1_Temp","value":21.5,"quality":"good","unit":"°C"}
{"ts":"2026-10-31T12:00:00Z","deviceId":"press-01","tag":"Program","value":null,"text":"Grade A","quality":"good"}
{"ts":"2026-10-31T12:00:00Z","deviceId":"press-01","tag":"Speed","value":null,"nonFinite":"NaN","quality":"bad"}
```

Un numero è `value`; il testo è `text` con `value` nullo; JSON non può portare NaN né un infinito, quindi questi indicano `nonFinite` (`NaN`, `+Inf`, `-Inf`) e `value` è nullo. A questo formato si aggiungono solo campi, mai si cambia. Intestazioni: `hotloop-type: reading` e `content-type: application/json`. Il timestamp del record è quando è stato prodotto; l'orario della lettura è `ts`.

**Cosa arriva sul topic degli eventi.** Un oggetto JSON per riga del log di sistema, con chiave il suo soggetto (o la sua categoria quando non ne ha), `hotloop-type: event`:

```json
{"at":"2026-10-31T12:00:00.456Z","severity":"warning","category":"alarm","subject":"press-01/Zone1_Temp",
 "actor":"system","message":"Zone 1 is over 250","detail":{"limit":250,"value":251.5}}
```

`detail` è il JSON che la riga portava, come JSON, oppure testo quando non era JSON. Le righe sulle destinazioni dello storico stesse sono escluse, altrimenti un broker non attivo segnalerebbe a se stesso il proprio guasto.

**È almeno una volta, e gli eventi sono al meglio possibile.**
- Letture: la consegna è confermata da ogni replica sincronizzata, e l'allineamento dopo un'interruzione si sovrappone a ciò che era già partito, quindi una lettura può arrivare due volte. `deviceId`, `tag` e `ts` identificano un duplicato; un consumatore a cui importa scarta il ripetuto. Una lettura che non raggiunge mai il broker è dovuta e viene inviata dallo storico di HotLoop, come per un database.
- Gli eventi sono il flusso in tempo reale. Non esiste uno storico da cui allinearli, quindi un evento prodotto mentre il broker è assente, o oltre un buffer pieno, va perso, e lo stato della destinazione lo conta (`eventsLost`) e la scheda Impostazioni lo mostra.
- Un broker che sparisce a metà di una scrittura rende la destinazione **non attiva** entro 25 secondi, e le letture di quella scrittura sono dovute. (franz-go altrimenti aspetterebbe all'infinito una scrittura di cui non può provare che non sia arrivata; HotLoop lo lascia rinunciare, ed è per questo che un duplicato è possibile.)
- Una lettura che il broker non accetterà mai (più grande di quanto possa essere un messaggio) viene rifiutata da sola, contata e nominata nel log di sistema, e il resto del suo lotto parte comunque.

## Azure Event Hubs e Microsoft Fabric

Letture verso Azure Event Hubs, e verso un Microsoft Fabric Eventstream tramite il suo endpoint personalizzato. Entrambi rispondono sull'API Kafka alla porta 9093. Sono due tipi, `eventhubs` e `fabric`. Tutto ciò che precede vale per loro. È lo stesso JSON sul topic, la stessa coda, lo stesso recupero, lo stesso almeno-una-volta. Ciò che sistemano per te è il login.

```json
{"id":"cloud","name":"Plant to Azure","kind":"eventhubs",
 "password":"Endpoint=sb://plant.servicebus.windows.net/;SharedAccessKeyName=send;SharedAccessKey=...;EntityPath=press-line"}
```

- La password è la **stringa di connessione** che Azure fornisce per l'event hub. Si trova in Settings, Shared access policies. Per Fabric, è l'endpoint personalizzato dell'Eventstream, scheda Kafka. HotLoop legge il namespace da `Endpoint=` e l'hub da `EntityPath=`, quindi la sola stringa è un target completo. Indica anche `address` (`name.servicebus.windows.net`) e `table` (l'hub) quando la stringa è quella del namespace. Non ha `EntityPath`.
- TLS è attivo, il login è SASL PLAIN con l'utente `$ConnectionString` e la porta è la 9093. Nulla di tutto ciò si può cambiare su questi tipi, e `insecureSkipVerify` viene ignorato.
- **L'event hub deve esistere.** Azure non ne crea uno quando un client Kafka lo chiede, quindi HotLoop non ci prova. Un hub che non c'è è il target in errore, con "there is no event hub named ...". Si connette da solo non appena il hub viene creato.
- Il feed del log di sistema (`eventsTopic`) è disattivato a meno che tu non lo imposti tramite l'API su un secondo hub che hai creato.
- Il producer chiede a ogni replica di confermare e non chiede una scrittura idempotente. Un nuovo tentativo può arrivare due volte, cosa che il flusso già dice: `deviceId`, `tag` e `ts` la nominano.
- Basta una policy di accesso condiviso con **Send**. Un namespace di livello Basic non ha alcun endpoint Kafka (limite di Azure): usa Standard o superiore.

**Verificato:** il login, la stringa di connessione, il hub mancante e l'intero contratto del target (interruzione, riavvio, broker bloccato, retention). La prova è un vero Apache Kafka 4.4.0 con TLS, il login `$ConnectionString` e la creazione automatica dei topic disattivata. **Prossimamente:** lo stesso contratto eseguito su un namespace Azure Event Hubs e su un Fabric Eventstream.

## Amazon S3 e store compatibili con S3

Letture scritte come oggetti su Amazon S3, o su qualsiasi cosa parli la sua API. Sono Garage (lo store che EmberNET gestisce da sé), MinIO, Ceph, Wasabi e Cloudflare R2. Un oggetto per ogni batch, JSON delimitato da a capo, una lettura per riga. È lo stesso JSON che il tipo Kafka mette su un topic (vedi sopra). Così ciò che legge l'uno legge l'altro. Athena, Fabric, Spark e DuckDB lo leggono così com'è.

```json
{"id":"archive","name":"Plant archive","kind":"s3","address":"","database":"plant-archive","table":"hotloop",
 "username":"AKIA...","password":"<secret access key>","options":{"region":"us-east-2"}}
```

- `address` è l'endpoint. Vuoto significa Amazon S3 in `options.region` (`s3.us-east-2.amazonaws.com`, su TLS). Uno store tuo è `host:port`, con `useTls` attivo o no secondo la configurazione. Gli endpoint di Amazon sono indirizzati con il bucket nel nome host. Tutti gli altri lo hanno nel percorso, che è ciò che vogliono Garage e MinIO.
- `database` è il bucket e `table` è la cartella al suo interno (`hotloop` salvo diversa indicazione). Il bucket deve esistere: HotLoop non ne crea nessuno.
- `username` è l'id della chiave di accesso e `password` la chiave di accesso segreta. La chiave richiede `s3:PutObject` e `s3:ListBucket` (HotLoop guarda il bucket quando si connette, e scrive).
- `options.region` è la regione per cui la richiesta è firmata, `us-east-1` salvo diversa indicazione. Garage risponde solo a quella con cui è stato configurato, e lo dice.
- La CA di uno store con un certificato proprio va in `options.caCert`, come per Kafka.

**Che aspetto hanno le chiavi:** `hotloop/dt=2026-12-06/hh=14/20261206T143000.123456Z-1a2b3c4d.jsonl`. La cartella e l'ora sono quelle della prima lettura del batch (UTC). La coda è fatta da otto cifre esadecimali dell'hash del batch stesso. Lo stesso batch inviato due volte è la stessa chiave e sostituisce se stesso. Il recupero dopo un'interruzione si sovrappone a ciò che è uscito in diretta. Un batch che si sovrappone soltanto è un altro oggetto. Quindi il flusso è almeno-una-volta, come quello del tipo Kafka. `deviceId`, `tag` e `ts` nominano un duplicato. Le cartelle `dt=` e `hh=` sono ciò che Athena e Spark leggono come partizioni.

Una chiave sbagliata è il target in errore. Lo sono anche un segreto sbagliato, una regione sbagliata e un bucket che non c'è. Lo stato mostra ciò che ha detto S3. In HotLoop non c'è nessun SDK Amazon. HotLoop firma da sé le richieste con Signature Version 4. Il test mette alla prova il firmatario con gli esempi svolti di Amazon.

**Verificato:** l'intero contratto del target (interruzione, riavvio, store bloccato, retention), i rifiuti di login e di regione, e ogni oggetto riletto. La prova è Garage 2.4.1. Il firmatario è controllato su due esempi della documentazione di Amazon. **Prossimamente:** lo stesso contratto eseguito su Amazon S3 stesso.

HotLoop parla l'API Kafka tramite [franz-go](https://github.com/twmb/franz-go) (BSD-3-Clause), con il suo pacchetto Kerberos basato su [gokrb5](https://github.com/jcmturner/gokrb5) (con licenza permissiva) e golang.org/x/oauth2 (BSD-3-Clause) per il token OAuth, il tutto citato in `NOTICE`. Ha aggiunto circa 5 MiB al binario.

## Con cosa è stato provato

Ogni tipo di destinazione è stato eseguito contro il vero database o broker, attraverso un'interruzione tagliata e ripristinata davvero: la destinazione finisce per contenere esattamente ciò che contiene HotLoop, un riavvio mentre è non attiva si allinea al successivo avvio, e una destinazione che si blocca non trattiene né il polling né lo storico integrato.
