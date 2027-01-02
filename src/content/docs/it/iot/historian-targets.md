---
title: "Destinazioni dello storico"
description: "Scriva ogni lettura che HotLoop conserva anche nel PostgreSQL, TimescaleDB, SQL Server, InfluxDB, MySQL o MariaDB dell'impianto."
---

Il tuo stabilimento ha già un database. L'IT lo salva, lo aggiorna, ci collega Power BI e ne risponde in un audit. Anche HotLoop tiene il proprio storico, e questo resta. Nessuno dovrebbe adottare un secondo database per ottenere un trend: HotLoop scrive quindi lo storico anche nel tuo.

Ogni lettura che lo storico integrato conserva va a ogni destinazione. Sono le stesse letture, dopo la stessa banda morta, con la stessa qualità. Un trend ricavato dalla destinazione e uno tracciato in HotLoop concordano, perché sono le stesse righe.

Le destinazioni esistono in HotLoop IoT, Edge e Gateway. Il Relay non ha uno storico proprio da cui riallineare una destinazione: tutto il suo compito è portare le letture a un Gateway, che può scriverle ovunque.

HotLoop scrive in questi database:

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

Vai in **Impostazioni, Destinazioni dello storico, Aggiungi una destinazione**, oppure chiama `POST /api/historian/targets` (vedi [l'API HTTP](/it/iot/api/#destinazioni-dello-storico)). Solo un admin può aggiungerne una. Una destinazione è un posto dove vanno i dati dell'impianto, e decidere dove spetta a un admin. Chiunque possa leggere le impostazioni vede le destinazioni e come sta andando ciascuna.

Una destinazione è un tipo, un indirizzo (`host` o `host:port`), un database, una tabella e un login. HotLoop sigilla la password con la stessa chiave delle credenziali dei dispositivi (`HOTLOOP_SECRET_KEY_FILE`, vedi [Backup e ripristino](/it/iot/backup/)). L'API non la restituisce mai. Senza chiave, una destinazione con password viene rifiutata. Quella chiave esiste proprio perché un login di database non finisca in chiaro in un backup.

HotLoop crea la tabella se non c'è. Se la tabella c'è ma non l'ha creata HotLoop, e mancano le sei colonne qui sotto, la destinazione risulta giù e dice quali colonne mancano. È meglio che rifiutare ogni lettura una per una.

## Controlla cosa arriva nella tabella della destinazione

La tabella ha le stesse sei colonne dello storico di HotLoop, quindi una query scritta per l'una legge l'altra:

| Colonna | <span class="sr-only">Dettagli</span> |
|---|---|
| `ts` | Quando è stata rilevata la lettura, in UTC, al microsecondo |
| `device_id` | Il dispositivo |
| `tag_name` | Il tag |
| `value` | Il numero, oppure vuoto per una lettura di testo |
| `string_val` | Il testo, oppure vuoto per un numero |
| `quality` | `good`, `bad` o `uncertain` |

La chiave primaria è `(device_id, tag_name, ts)`. Dispositivo e tag vengono per primi, perché un trend chiede un tag nel tempo. La chiave è anche il motivo per cui inviare una lettura due volte è innocuo: è una sola riga. Il recupero qui sotto si appoggia su questo.

## Cosa succede alle letture quando una destinazione è ferma

Ecco esattamente cosa accade quando una destinazione è giù, perché questa è la parte che conta.

**Il polling non aspetta mai una destinazione.** Le letture vanno a una destinazione attraverso una coda in memoria, dimensionata come quella dello storico integrato (`HOTLOOP_HISTORIAN_QUEUE_SIZE`). Consegnare una lettura non blocca mai. Una coda piena scarta la lettura più vecchia per fare posto. Lo storico integrato segue la stessa regola per la stessa ragione. Una coda illimitata su un pod con limite di memoria finisce in un OOM kill: perdi l'arretrato, i dati in tempo reale e il processo. Una destinazione dietro un firewall che inghiotte ogni pacchetto è testata per non trattenere nulla. Il polling, lo storico integrato e uno spegnimento proseguono.

**Recupera quando torna.** Ciò che aspettava nella coda parte per primo. Poi arrivano le letture che la coda ha dovuto scartare, prese dallo storico di HotLoop, che le tiene tutte. Non dimensioni alcuna seconda copia su disco e non ne riempi nessuna. Il recupero funziona finché HotLoop conserva il suo storico (`HOTLOOP_HISTORIAN_RETENTION_DAYS`, 90 giorni per impostazione predefinita).

**Un riavvio a metà non dimentica.** Ciò che è dovuto a una destinazione è un intervallo di tempo scritto nella sua riga, e non un mucchio di letture in memoria. Uno stop pulito scrive esattamente ciò che è dovuto. Un crash non può, quindi HotLoop scrive dove sono iniziati i guai, senza fine. Lo fa nel momento in cui una destinazione va giù o inizia a scartare. Il prossimo avvio invia tutto da lì.

**Dice ad alta voce ciò che non può inviare.** Due cose non si possono recuperare, ed entrambe vanno nel registro di sistema, con quante e quando:

- Le letture più vecchie della retention di HotLoop quando la destinazione torna. Sono sparite anche da HotLoop, e il registro nomina l'intervallo esatto.
- Le letture che il database della destinazione rifiuta del tutto. Un esempio è un valore che la sua colonna non può contenere, o un vincolo di controllo che qualcuno ha messo sulla tabella. HotLoop divide il lotto finché non trova le letture che il database non prenderà. Una sola lettura sbagliata non trattiene mai le altre, e HotLoop le conta come rifiutate. Lo dice al massimo una volta al minuto, perché un tag che il database non può contenere viene rifiutato a ogni polling.

Un database che non lascia entrare HotLoop è **giù**, e mai « in rifiuto ». Vale per una password sbagliata, per l'assenza di permesso di inserimento e per una colonna mancante nella tabella. Le letture aspettano, e nel momento in cui qualcuno lo corregge, arrivano. HotLoop rinuncia a una lettura solo quando il rifiuto riguarda la lettura stessa.

Anche un database che accetta la connessione e non risponde mai è **giù**, e HotLoop tiene al massimo tre tentativi in attesa su di esso. Lo stato dice perché, e il tentativo successivo parte nel momento in cui uno dei tre finisce. Un box d'impianto con un database bloccato per un giorno intero tiene tre connessioni aperte, sempre tre, senza una pila che cresce.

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

La scheda Impostazioni mostra la stessa cosa in tempo reale. Mostra lo stato (`writing`, `catching up`, `down`, `off`) e perché è giù. Mostra quanto aspetta e cosa è ancora dovuto.

Il recupero attende un minuto dietro la lettura più recente che gli è dovuta. Aspetta anche che lo storico integrato tenga il passo. Una lettura ancora in quella coda non è ancora nel database. Superarla la farebbe saltare per sempre.

## Disattiva una destinazione, modificala o rimuovila

Disattivata, una destinazione non riceve nulla e non le è dovuto nulla per il tempo in cui è spenta. Ciò che le era già dovuto resta dovuto. Una modifica (una nuova password, un nuovo indirizzo) fa ripartire la destinazione con le nuove impostazioni. Ciò che le era dovuto resta dovuto. Rimuovere una destinazione dimentica ciò che le era dovuto, e ciò che già contiene resta nel suo database.

Solo l'HotLoop che serve l'interfaccia scrive sulle destinazioni. Un helper `--mcp-stdio` che gira accanto non lo fa, perché tutto partirebbe due volte.

## PostgreSQL e TimescaleDB

```json
{"id":"plant-pg","name":"Plant historian","kind":"postgres","address":"db.plant.local","database":"plant",
 "username":"hotloop","password":"...","useTls":true}
```

- La porta è 5432 per impostazione predefinita, e la tabella `hotloop_history`. La tabella può portare uno schema (`history.hotloop`), che deve esistere.
- Se il database ha l'estensione TimescaleDB, la tabella che HotLoop crea è una hypertable su `ts`. Se renderla tale fallisce, la tabella resta semplice e accetta comunque ogni lettura, e il registro di sistema dice perché.
- Il login deve poter connettersi, creare la tabella la prima volta e inserirvi. Puoi creare la tabella tu stesso, con le sei colonne sopra. Il login non ha bisogno di altro. Un login che può leggere la tabella ma non inserirvi è una destinazione giù, non una che rifiuta letture.
- `useTls` controlla il certificato del server (`sslmode=verify-full`), mentre `insecureSkipVerify` cifra senza controllarlo (`sslmode=require`). Senza `useTls` la connessione non è cifrata (`sslmode=disable`).
- NaN e gli infiniti entrano così come sono, perché `double precision` li contiene.
- Le istruzioni non sono preparate, quindi un PgBouncer in modalità transazione davanti al database va bene.

Ecco la tabella, se preferisci crearla tu stesso:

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

- La porta è 1433 per impostazione predefinita, e la tabella `hotloop_history` nello schema `dbo`. Uno schema davanti (`history.hotloop`) viene usato com'è e deve esistere.
- Il database deve esistere, perché HotLoop crea la tabella e non il database.
- La tabella che HotLoop crea ha `ts` come `datetime2(6)` e i nomi come `nvarchar`. Ha `value` come `float` e `string_val` come `nvarchar(max)`. La chiave primaria è `(device_id, tag_name, ts)`. Quella chiave è il motivo per cui un nome di tag può essere lungo al massimo 380 caratteri. HotLoop rifiuta uno più lungo come lettura e lo dice, perché una chiave clusterizzata può essere di 900 byte.
- Il login deve poter connettersi, creare la tabella la prima volta e inserirvi. Puoi creare la tabella tu stesso, con quelle sei colonne. Un login che può leggere la tabella ma non inserirvi è una destinazione giù, non una che rifiuta letture.
- **NaN e gli infiniti entrano con il loro orario e la loro qualità e senza numero.** Il `float` di SQL Server non può contenerli: la lettura c'è e `value` è NULL.
- SQL Server cifra da sé il login: la password non viaggia quindi mai in chiaro. `useTls` cifra anche le letture e controlla il certificato del server. `insecureSkipVerify` cifra senza controllarlo.
- Una lettura già presente viene saltata: inviarla due volte dà una sola riga.

Ecco la tabella, se preferisci crearla tu stesso:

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

Un solo tipo copre entrambi. Parlano lo stesso protocollo e qui accettano le stesse istruzioni, ed entrambi girano nella suite di test.

- La porta è 3306 per impostazione predefinita, e la tabella `hotloop_history`. Un nome con il database davanti (`other.hotloop`) viene usato com'è. Il database deve esistere, perché HotLoop crea la tabella e non il database.
- La tabella che HotLoop crea è InnoDB. Il suo `ts` è un `DATETIME(6)` in UTC, il suo `value` un `DOUBLE` e il suo `string_val` un `LONGTEXT`. La chiave primaria è `(device_id, tag_name, ts)`. I nomi sono `utf8mb4_bin`. I nomi dei tag di HotLoop distinguono le maiuscole e la collation predefinita dei server no: `Temp` e `TEMP` sarebbero una sola chiave. Quella chiave è il motivo per cui un nome di tag può essere lungo al massimo 512 caratteri. HotLoop rifiuta uno più lungo come lettura e lo dice.
- **INSERT è l'unico privilegio necessario** una volta che la tabella c'è. Aggiungi CREATE la prima volta se preferisci che la crei HotLoop. HotLoop non legge la tabella e non usa `ON DUPLICATE KEY UPDATE`, che richiederebbe anche UPDATE. Una lettura già presente è un duplicato sulla chiave primaria, e HotLoop la salta.
- **NaN e gli infiniti entrano con il loro orario e la loro qualità e senza numero.** `DOUBLE` non può contenerli, quindi `value` è NULL.
- Un duplicato su un altro indice unico che qualcuno ha aggiunto non è la stessa lettura. HotLoop lo rifiuta e lo dice, come un vincolo di controllo.
- `useTls` cifra e controlla il certificato del server, mentre `insecureSkipVerify` cifra senza controllarlo. Senza `useTls` la password comunque non viaggia in chiaro: il login predefinito di MySQL 8 la invia cifrata con la chiave del server. Chiunque sia in mezzo può però scambiare quella chiave: indica `useTls` per tutto ciò che non è sul cablaggio proprio dell'impianto.

Ecco la tabella, se preferisci crearla tu stesso:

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

Una destinazione parla con InfluxDB 2 e InfluxDB 3, in HTTP semplice (`/api/v2/write`, line protocol, timestamp in microsecondi). Entrambi rispondono: non c'è quindi alcun driver da fissare e nulla da scegliere.

- La porta è 8086 per impostazione predefinita, quella di InfluxDB 2. InfluxDB 3 ascolta sulla 8181 salvo modifica: indica quindi la porta.
- `database` è il bucket. `org` è l'organizzazione di InfluxDB 2, e InfluxDB 2 ne vuole una. Senza, ogni scrittura è un 400 che lo dice, e la destinazione è giù con quel messaggio. InfluxDB 3 non ha organizzazioni: omettila.
- `password` è il token API, e gli serve la scrittura sul bucket (InfluxDB 2) o sul database (InfluxDB 3). HotLoop non crea il bucket. Un bucket che non c'è è un 404, cioè destinazione giù e non letture rifiutate. InfluxDB 3 crea un database quando vi si scrive.
- `table` è la misura, `hotloop_history` salvo indicazione contraria.
- Una lettura è un punto. Il dispositivo e il tag sono tag: ogni tag di HotLoop è quindi una serie. Il numero (`value`) o il testo (`string_val`) e la qualità (`quality`) sono campi. Inviare una lettura due volte la sovrascrive.
- **NaN e gli infiniti entrano con il loro orario e la loro qualità e senza campo `value`.** Il line protocol non può scriverli.
- InfluxDB fissa per sempre il tipo di un campo (per shard nella 2, per colonna nella 3). Supponi che qualcos'altro abbia già scritto un numero in `string_val` o del testo in `value`: le letture di HotLoop dell'altro tipo vengono allora rifiutate, contate e nominate nel registro di sistema. Il resto entra.
- Un 401 o 403 è una destinazione giù e non un rifiuto: indica un token che HotLoop non conosce, o che non può scrivere. HotLoop non butta via nulla, e le letture entrano nel momento in cui il token è giusto.
- `useTls` passa a `https` e controlla il certificato, e `insecureSkipVerify` non lo controlla.

### Dal chart

Un'installazione può nominare il suo InfluxDB, così nessuno deve aggiungerlo in Impostazioni. Nel chart è `historian.influx`: `address` (host:porta), `database` (il bucket), `org`, ed `existingSecret` che contiene il token API. È attivo per impostazione predefinita e aspetta un indirizzo, come il publisher di Edge aspetta un broker. All'avvio HotLoop crea una destinazione chiamata `historian.influx.id`, cioè `influxdb` salvo modifica. Se la destinazione c'è già, HotLoop la aggiorna.

Il chart possiede ciò che nomina: l'indirizzo, il bucket, l'organizzazione e il token. Una destinazione che qualcuno ha spento in Impostazioni resta spenta. Lo starter Unified namespace dell'App Store EmberNET li compila. Usa l'InfluxDB che installa accanto a HotLoop e Grafana, così lo storico finisce dove legge Grafana.

## API Kafka (flusso di eventi)

Una destinazione Kafka è un flusso e non un database. Ogni lettura che lo storico conserva va a un topic Kafka. Dagli un secondo topic, e anche ogni riga che HotLoop scrive nel suo registro di sistema va lì: allarmi, dispositivi che salgono e scendono, cambi di configurazione. Parla l'API Kafka: Apache Kafka, Redpanda e qualsiasi cosa risponda a quel protocollo la accettano. Usa la stessa coda e lo stesso riallineamento dallo storico proprio di HotLoop di ogni altra destinazione. Fa anche la stessa promessa: un broker giù non rallenta nulla.

```json
{"id":"plant-stream","name":"Plant event stream","kind":"kafka","address":"kafka1.plant.local:9093,kafka2.plant.local:9093",
 "table":"hotloop.tags","username":"hotloop","password":"...","useTls":true,
 "options":{"sasl":"scram-sha-512","caCert":"-----BEGIN CERTIFICATE-----...","eventsTopic":"hotloop.events"}}
```

- `address` è un elenco di broker, separati da virgole, porta 9092 salvo indicazione. Uno basta per partire, perché il broker dice dove sono gli altri.
- `table` è il topic delle letture (`hotloop.tags` salvo indicazione contraria). `options.eventsTopic` è il topic degli eventi: è `hotloop.events` quando aggiungi la destinazione dal modulo o lo ometti nella chiamata API, ed è vuoto per nessun evento. I due non possono essere lo stesso topic.
- HotLoop crea i topic se non ci sono, con le partizioni e la replica predefinite del broker. Un login che non può crearli è una destinazione giù con il motivo del broker. Crea prima i topic se il tuo non può.
- `options.sasl` è `scram-sha-512`, `scram-sha-256` o `plain`, con `username` e `password`. PLAIN invia la password così com'è: HotLoop lo rifiuta quindi senza `useTls`. Un login che il broker rifiuta è **giù**, con «the broker refused the login» nello stato. Non è mai «rifiuta letture».
- `useTls` controlla il certificato del broker, e un certificato della tua CA va in `options.caCert` come PEM. `insecureSkipVerify` cifra senza controllare.
- TLS mutuo, Kerberos, OAuth e un registro degli schemi si impostano allo stesso modo, nelle sezioni sotto.

### Accedere

Tutto qui sta nello stesso modulo del resto (Impostazioni, Destinazioni dello storico), e nello stesso corpo API. HotLoop scrive i segreti e non li rilegge mai, e l'API dice quali sono memorizzati (`secretsSet`). Un segreto omesso da un aggiornamento resta com'è, e `""` lo cancella. HotLoop li sigilla con la chiave in `HOTLOOP_SECRET_KEY_FILE`, come la password.

**TLS mutuo.** Usalo per un broker che chiede un certificato a ogni client (`ssl.client.auth=required`). Metti il certificato client, ed eventuale catena dietro di esso, in `options.clientCert` come PEM. Metti la sua chiave in `secrets.clientKey`. Funziona con o senza un login SASL sopra, e richiede `useTls`. Un broker che vuole un certificato e non ne riceve è **giù**, con parole sue (`tls: certificate required`).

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

**OAuth (SASL/OAUTHBEARER).** Imposta `options.sasl` a `oauthbearer`. HotLoop è un client del tuo provider di identità, e funziona qualsiasi cosa con il grant delle credenziali del client (Keycloak, Entra ID, Okta). `username` è l'id del client e `options.oauthTokenUrl` è l'endpoint dei token. `secrets.oauthSecret` è il segreto del client, e `options.oauthScope` è uno scope facoltativo. HotLoop prende un token quando una connessione accede e lo tiene finché sta per scadere. Richiede `useTls`, perché un bearer token vale una password per chi lo legge. Un segreto che il provider di identità rifiuta è **giù** con la sua risposta. Un token che il broker non accetta è affare del broker.

```json
{"kind":"kafka","address":"kafka.plant.local:9096","username":"hotloop-kafka","useTls":true,
 "options":{"sasl":"oauthbearer","oauthTokenUrl":"https://idp.plant.local/realms/plant/protocol/openid-connect/token"},
 "secrets":{"oauthSecret":"..."}}
```

### Scrivere tramite uno schema registry

Indica `options.registryUrl` e i record portano il loro schema per numero, come li scrivono i serializzatori di Confluent, quindi i consumer di Confluent, ksqlDB, Flink, Spark e kcat li leggono senza codice nostro. Funziona con qualsiasi registry che parli l'API REST di Confluent: Confluent Schema Registry, Apicurio Registry (il suo indirizzo `/apis/ccompat/v7`), Karapace, quello di Redpanda.

- `options.registryFormat` è `avro` (il predefinito una volta che c'è un URL di registro), `json` (JSON Schema) o `protobuf`.
- `options.registryUser` e `secrets.registryPassword` sono il login di base del registro, quando ne ha uno.
- HotLoop registra i suoi schemi sotto `<topic>-value` (la denominazione predefinita dei soggetti del registro) a ogni connessione della destinazione. Registrare ciò che il registro già tiene non fa nulla. Se il soggetto tiene uno schema con cui questo è in conflitto, la destinazione è **giù** con le parole del registro. Non scrive record che nessuno può leggere.
- Con `https`, il `caCert` e `insecureSkipVerify` della destinazione valgono anche per il registro.

Il valore di ogni record è il formato di trasmissione: il byte `0`, l'id dello schema di 4 byte dal registry (big endian), per Protobuf l'indice del messaggio `0`, poi il payload: Avro binario, Protobuf o, per JSON Schema, lo stesso JSON di prima. La chiave resta `deviceId/tag`. `content-type` dice `application/avro`, `application/x-protobuf` o `application/json`.

Gli schemi dicono la stessa cosa del JSON, campo per campo. Una lettura è `ts` (`timestamp-micros` in Avro, `ts_micros` in Protobuf, una stringa data-ora in JSON Schema), `deviceId`, `tag`, `value` (nullable), `text` (nullable), `nonFinite`, `quality` e `unit`; un evento è `at`, `severity`, `category`, `subject`, `actor`, `message` e `detail`, che è il JSON che la riga portava come testo in Avro e Protobuf. Un campo viene solo aggiunto, con un valore predefinito, quindi un registry impostato sulla compatibilità all'indietro continua ad accettarli.

Avro è l'encoder proprio di HotLoop sopra [hamba/avro](https://github.com/hamba/avro) (MIT); Protobuf è scritto con la codifica wire della libreria protobuf di Go.

**Cosa arriva sul topic delle letture.** HotLoop scrive un oggetto JSON per lettura. La chiave è `deviceId/tag`, così le letture di un tag restano in ordine su una partizione:

```json
{"ts":"2026-10-31T12:00:00.123456Z","deviceId":"press-01","tag":"Zone1_Temp","value":21.5,"quality":"good","unit":"°C"}
{"ts":"2026-10-31T12:00:00Z","deviceId":"press-01","tag":"Program","value":null,"text":"Grade A","quality":"good"}
{"ts":"2026-10-31T12:00:00Z","deviceId":"press-01","tag":"Speed","value":null,"nonFinite":"NaN","quality":"bad"}
```

Un numero è `value`, e un testo è `text` con `value` nullo. JSON non può portare NaN né un infinito: quelli dicono `nonFinite` (`NaN`, `+Inf`, `-Inf`) e `value` è nullo. HotLoop non fa che aggiungere un campo a questo e non ne cambia mai uno. Gli header sono `hotloop-type: reading` e `content-type: application/json`. Il timestamp proprio del record è il momento in cui è stato prodotto, e l'ora della lettura è `ts`.

**Cosa arriva sul topic degli eventi.** HotLoop scrive un oggetto JSON per riga del registro di sistema. La chiave è il suo soggetto, o la sua categoria quando non ne ha, e l'header è `hotloop-type: event`:

```json
{"at":"2026-10-31T12:00:00.456Z","severity":"warning","category":"alarm","subject":"press-01/Zone1_Temp",
 "actor":"system","message":"Zone 1 is over 250","detail":{"limit":250,"value":251.5}}
```

`detail` è il JSON che la riga portava, come JSON, oppure testo quando non era JSON. HotLoop lascia fuori le righe sulle destinazioni dello storico stesse, perché un broker giù si segnalerebbe giù a sé stesso.

**Le letture sono almeno una volta, e gli eventi al meglio.**

- Letture: tutte le repliche sincronizzate del broker confermano la consegna. Il riallineamento dopo un'interruzione si sovrappone a ciò che è partito prima: una lettura può quindi arrivare due volte. `deviceId`, `tag` e `ts` nominano un duplicato, e un consumatore a cui importa scarta la ripetizione. Una lettura che non raggiunge mai il broker è dovuta e rinviata dallo storico proprio di HotLoop, come per un database.
- Eventi: sono il flusso dal vivo, senza storico da cui riallineare. Uno prodotto mentre il broker è assente, o oltre un buffer pieno, è perso. Lo stato della destinazione lo conta (`eventsLost`), e la scheda delle Impostazioni lo dice.
- Un broker che sparisce a metà scrittura mette la destinazione **giù** entro 25 secondi. Le letture di quella scrittura sono dovute. franz-go altrimenti aspetterebbe all'infinito una scrittura di cui non può provare che non sia arrivata. HotLoop lo lascia rinunciare, ed è per questo che un duplicato è possibile.
- Una lettura più grande di quanto un messaggio possa essere è una lettura che il broker non prenderà mai. HotLoop la rifiuta da sé, la conta e la nomina nel registro di sistema. Il resto del suo lotto parte comunque.

## Azure Event Hubs e Microsoft Fabric

Invia letture ad Azure Event Hubs, o a un Eventstream Microsoft Fabric tramite il suo endpoint personalizzato. Entrambi rispondono all'API Kafka sulla porta 9093. Sono due tipi, `eventhubs` e `fabric`. Vale tutto quanto sopra: il JSON sul topic, la coda, il riallineamento e la promessa almeno una volta sono gli stessi. Ciò che fissano per te è il login.

```json
{"id":"cloud","name":"Plant to Azure","kind":"eventhubs",
 "password":"Endpoint=sb://plant.servicebus.windows.net/;SharedAccessKeyName=send;SharedAccessKey=...;EntityPath=press-line"}
```

- La password è la **stringa di connessione** che Azure dà per l'event hub. Si trova in Impostazioni, Criteri di accesso condiviso. Per Fabric, è l'endpoint personalizzato dell'Eventstream, scheda Kafka. HotLoop legge lo spazio dei nomi da `Endpoint=` e l'hub da `EntityPath=`: la sola stringa basta quindi a fare un'intera destinazione. Indica anche `address` (`name.servicebus.windows.net`) e `table` (l'hub) quando la stringa è quella dello spazio dei nomi e non ha `EntityPath`.
- TLS è attivo, il login è SASL PLAIN con l'utente `$ConnectionString`, e la porta è 9093. Nulla di questo si può cambiare su questi tipi, e `insecureSkipVerify` è ignorato.
- **L'event hub deve esistere.** Azure non ne crea uno quando un client Kafka lo chiede: HotLoop non ci prova. Un hub che non c'è è la destinazione giù, con «there is no event hub named ...». Si connette da sola una volta creato l'hub.
- Il flusso del registro di sistema (`eventsTopic`) è spento salvo che lo imposti via API su un secondo hub che hai creato.
- Il producer chiede a ogni replica di confermare. Non chiede una scrittura idempotente. Un nuovo tentativo può arrivare due volte, cosa che il flusso già dice: `deviceId`, `tag` e `ts` la nominano.
- Un criterio di accesso condiviso con **Send** basta. Uno spazio dei nomi di livello Basic non ha alcun endpoint Kafka (limite di Azure): usa Standard o superiore.

**Verificato:** il login, la stringa di connessione, l'hub mancante e il contratto della destinazione, contro Apache Kafka 4.4.0. Il contratto copre interruzione, riavvio, broker bloccato e conservazione. Il broker girava con TLS, il login `$ConnectionString` e la creazione automatica dei topic disattivata. **Prossimo:** lo stesso contratto contro uno spazio dei nomi Azure Event Hubs e un Eventstream Fabric.

## Amazon S3 e store compatibili con S3

Puoi scrivere letture come oggetti su Amazon S3 o su qualsiasi cosa parli la sua API: Garage (lo storage che EmberNET gestisce da sé), MinIO, Ceph, Wasabi e Cloudflare R2. Ogni lotto è un oggetto JSON delimitato da a capo, con una lettura per riga. È lo stesso JSON che il tipo Kafka mette su un topic (vedi sopra): ciò che legge uno legge l'altro, e Athena, Fabric, Spark e DuckDB lo leggono così com'è.

```json
{"id":"archive","name":"Plant archive","kind":"s3","address":"","database":"plant-archive","table":"hotloop",
 "username":"AKIA...","password":"<secret access key>","options":{"region":"us-east-2"}}
```

- `address` è l'endpoint. Vuoto significa Amazon S3 in `options.region` (`s3.us-east-2.amazonaws.com`, su TLS). Uno storage tuo è `host:port`, con `useTls` attivo o no secondo come è impostato. Gli endpoint propri di Amazon mettono il bucket nel nome host. Ogni altro endpoint lo mette nel percorso, che è ciò che vogliono Garage e MinIO.
- `database` è il bucket e `table` è la cartella al suo interno (`hotloop` salvo indicazione contraria). Il bucket deve esistere, perché HotLoop non ne crea.
- `username` è l'id della chiave di accesso e `password` la chiave di accesso segreta. La chiave richiede `s3:PutObject` e `s3:ListBucket`, perché HotLoop guarda il bucket quando si connette, e scrive.
- `options.region` è la regione per cui la richiesta viene firmata, `us-east-1` salvo indicazione contraria. Garage risponde solo a quella con cui è stato impostato, e lo dice.
- La CA di uno storage con certificato proprio va in `options.caCert`, come per Kafka.

**Come appaiono le chiavi:** `hotloop/dt=2026-12-06/hh=14/20261206T143000.123456Z-1a2b3c4d.jsonl`. La cartella e l'ora sono quelle della prima lettura del lotto (UTC). La coda è otto cifre esadecimali dell'hash del lotto stesso. Lo stesso lotto inviato due volte dà la stessa chiave e si sostituisce. Il riallineamento dopo un'interruzione si sovrappone a ciò che è partito dal vivo. Un lotto che si limita a sovrapporsi è un altro oggetto: il flusso è quindi almeno una volta, come quello del tipo Kafka. `deviceId`, `tag` e `ts` nominano un duplicato. Le cartelle `dt=` e `hh=` sono ciò che Athena e Spark leggono come partizioni.

Una chiave sbagliata è la destinazione giù. Lo è anche un segreto sbagliato, una regione sbagliata e un bucket che non c'è. Lo stato dice ciò che ha detto S3. In HotLoop non c'è alcun SDK Amazon: HotLoop firma da sé le richieste con la Signature Version 4, e il suo test tiene il firmatario agli esempi svolti di Amazon.

**Verificato:** l'intero contratto della destinazione, i rifiuti di login e regione, e ogni oggetto riletto, contro Garage 2.4.1. Il contratto copre interruzione, riavvio, storage bloccato e conservazione. Il firmatario è stato controllato contro due esempi dalla documentazione di Amazon. **Prossimo:** lo stesso contratto contro Amazon S3 stesso.

HotLoop parla l'API Kafka tramite [franz-go](https://github.com/twmb/franz-go) (BSD-3-Clause), con il suo pacchetto Kerberos basato su [gokrb5](https://github.com/jcmturner/gokrb5) (con licenza permissiva) e golang.org/x/oauth2 (BSD-3-Clause) per il token OAuth, il tutto citato in `NOTICE`. Ha aggiunto circa 5 MiB al binario.

## Con cosa è stato provato

Ogni tipo di destinazione è stato eseguito contro il vero database o broker, attraverso un'interruzione tagliata e ripristinata davvero: la destinazione finisce per contenere esattamente ciò che contiene HotLoop, un riavvio mentre è non attiva si allinea al successivo avvio, e una destinazione che si blocca non trattiene né il polling né lo storico integrato.
