---
title: "Server OPC UA"
description: "Pubblica i dispositivi e i tag configurati come spazio degli indirizzi OPC UA: il tuo SCADA vede ogni tag e scrive un tag armato tramite Safe writes."
---

Il server OPC UA di HotLoop, dalla versione 4.13.0, pubblica i dispositivi e i tag configurati nel Gateway come spazio degli indirizzi OPC UA, così un client OPC UA di terze parti, un pacchetto SCADA, un HMI, uno storico o uno strumento di prova come UaExpert può leggere i tag in tempo reale del Gateway senza che nessuno scriva un driver HotLoop per l'altro lato.

Attivo per impostazione predefinita (`HOTLOOP_OPCUA_SERVER_ENABLED`), nel binario e nel chart Helm. Parte con l'autenticazione di HotLoop attiva e un accesso tutto suo, `opcua-reader`, che HotLoop crea con una password generata che le Impostazioni mostrano a un amministratore (`GET /api/opcua/server`); può leggere tag e valori e nient'altro. Con l'autenticazione di HotLoop spenta non ci sono utenti con cui accedere, quindi il server resta in attesa e lo dice (non rifiuta di avviarsi). Se la 4840 è occupata da un altro server OPC UA sulla macchina, resta in attesa e lo dice; una porta scelta da te che non si può aprire è invece un errore: aprire un listener su una rete di stabilimento è cosa che fa un deployment. Porta predefinita 4840. Nei chart Helm i Service pubblicano sempre la 4840 (`opcuaServer.service.port`) e puntano alla porta con nome del container, così un pod sulla rete del nodo che deve ascoltare altrove (`opcuaServer.port`, perché un runtime CODESYS tiene la 4840 del nodo) viene comunque raggiunto sulla 4840 tramite il suo Service.

**Legge e scrive.** Un client il cui utente ha `values.write` scrive un tag segnato come scrivibile, tramite Safe writes: vedi [Scrivere un tag](#scrivere-un-tag). Serve anche lo storico di ogni tag: vedi [Storico](#storico).

## Che cosa viene esposto

Un nodo **Object** per ogni dispositivo abilitato, direttamente sotto la cartella standard *Objects*, e un nodo **Variable** per ogni tag abilitato sotto il suo dispositivo. I dispositivi e i tag disattivati non vengono pubblicati: non hanno worker né letture, e pubblicarli metterebbe soltanto davanti al client un nodo Bad permanente. Lo spazio degli indirizzi è esattamente ciò che il runtime sta interrogando.

Tutto vive in un unico namespace, `urn:hotloop:ua:gateway`. L'URI del namespace è una costante, non deriva dal nome dell'host né dall'URI dell'applicazione: un client memorizza un nodo come URI più identificatore e ritrova l'indice del namespace a ogni connessione, e un URI che cambiasse con il nome di un pod lascerebbe orfana ogni sottoscrizione configurata in un progetto SCADA. Ricava l'indice dall'array dei namespace del server tramite l'URI, come fa un client vero; non dare per scontato `ns=2`.

### NodeIds

Gli identificatori sono stringhe e sono stabili:

| Nodo | Identificatore NodeId |
|---|---|
| Dispositivo | `<deviceId>` |
| Tag | `<deviceId>/<tagName>` |
| Proprietà `EngineeringUnits` / `EURange` di un tag | `~EngineeringUnits/<deviceId>/<tagName>` e `~EURange/…` |

La forma del tag è `model.TagKey.String()`, la scrittura `device/tag` che il resto del codice usa già, così un NodeId e una chiave di tag si convertono l'uno nell'altra con `model.ParseTagKey`. Un separatore `.` non avrebbe funzionato: gli id dei dispositivi possono contenere punti, quindi `a.b.c` potrebbe essere il dispositivo `a` con il tag `b.c` oppure il dispositivo `a.b` con il tag `c`. Un id di dispositivo non può contenere una barra, quindi la prima barra è sempre il confine, e un nome di tag che contiene barre (lo fanno i percorsi di navigazione OPC UA e i topic MQTT) viene comunque ricondotto al dispositivo giusto. Gli id delle proprietà iniziano con `~`, cosa che un id di dispositivo non può fare, quindi una proprietà non può mai entrare in collisione con un tag, comunque si chiami.

### Attributi

| Attributo | Valore |
|---|---|
| `BrowseName` | l'id del dispositivo / il nome del tag, nel namespace di HotLoop |
| `DisplayName` | il nome del dispositivo / il nome del tag |
| `Description` | la descrizione del dispositivo o del tag |
| `DataType` | vedi sotto |
| `ValueRank` | scalare (-1) |
| `AccessLevel`, `UserAccessLevel` | solo `CurrentRead` (0x01) |
| `MinimumSamplingInterval` | l'intervallo di polling effettivo del dispositivo in ms; i valori non possono cambiare più in fretta di come il runtime li interroga, quindi un client che chiede una frequenza di campionamento più alta se la vede portare a quell'intervallo |
| `Historizing` | false |

Un tag con un'unità riceve una proprietà `EngineeringUnits` (`EUInformation`, id unità -1 = "non è un codice UNECE", il testo dell'unità in `DisplayName`), e un tag con un intervallo riceve una proprietà `EURange`. Un tag senza né l'una né l'altra non ne ha nessuna.

### Tipi di dato

Il runtime riduce ogni lettura numerica a un float64 in unità ingegneristiche, quindi il tipo dichiarato è una scelta di presentazione fatta in `kindForTag`, e deve essere un tipo in cui il valore si possa sempre esprimere:

| `dataType` del tag | Tipo OPC UA |
|---|---|
| `bool`, `boolean`, `bit`, `coil`, `discrete` | Boolean |
| `string`, `text`, `char` | String |
| `int16` | Int16 |
| `uint16`, `word` | UInt16 |
| `int32`, `dint` | Int32 |
| `uint32`, `dword` | UInt32 |
| `uint64` | UInt64 |
| `int`, `int64` | Int64 (il tipo con segno più ampio, così nulla va in overflow) |
| qualsiasi altro, incluso `float` | Double |
| **qualsiasi tipo intero con una scala o un offset** | **Double** |

L'ultima riga conta: un registro `int16` scalato di 0,1 legge 23,4, e troncarlo a Int16 darebbe al client un 23 con stato Good. Un valore che non rientra nel tipo dichiarato, un tag `int16` che consegna 70000, viene segnalato `BadOutOfRange` senza valore, mai avvolto o tagliato in qualcosa che sembri plausibile. Un tag numerico la cui lettura contiene testo è `BadTypeMismatch`.

### Valore, qualità e timestamp

Ogni lettura (e ogni campione di sottoscrizione) riceve risposta dalla cache in tempo reale del runtime, la stessa fonte che serve `/api/values`, mai dal database. Il codice di stato deriva da quella lettura **e dallo stato del collegamento del dispositivo che c'è dietro**, perché la cache da sola non basta: conserva l'ultima lettura restituita da un dispositivo, e un dispositivo che nel frattempo è uscito dalla rete ha ancora un'ultima lettura dall'aspetto perfettamente buono.

| Collegamento del dispositivo | Lettura | Stato | Valore |
|---|---|---|---|
| Connesso, almeno un polling consegnato in questa sessione | buona | **Good** | inviato |
| | incerta | Uncertain | inviato |
| | cattiva, o qualità non riconosciuta | Bad | nessuno |
| Connesso, nessun polling ancora consegnato in questa sessione | qualsiasi | BadWaitingForInitialData | nessuno |
| Connesso, nulla in cache | n/a | BadWaitingForInitialData | nessuno |
| Degradato (sessione attiva, polling che falliscono o parziali) | buona | **UncertainLastUsableValue** | inviato |
| | incerta | Uncertain | inviato |
| | cattiva | Bad | nessuno |
| Disconnesso, in connessione, disabilitato | qualsiasi | **BadNoCommunication** | nessuno |
| Nessun worker per il dispositivo | qualsiasi | BadOutOfService | nessuno |
| Tag o dispositivo rimosso | n/a | BadNodeIdUnknown | nessuno |

Good viene segnalato solo per un dispositivo connesso, su un polling della sessione corrente, la cui lettura è buona. Un tag di un dispositivo disconnesso legge Bad, non il suo ultimo valore con stato Good.

L'età non fa volutamente parte del calcolo. Le fonti guidate da eventi (un tag MQTT/Sparkplug, una sottoscrizione OPC UA) possono legittimamente tenere un valore per ore perché nulla è cambiato, e chiamarlo obsoleto in base all'orologio sarebbe sbagliato; stabilire se un dispositivo sta ancora consegnando dati è compito del collegamento.

Il **timestamp di origine** è il timestamp della lettura stessa, il momento in cui il dispositivo si è fatto sentire l'ultima volta, e viene segnalato anche con stato Bad. Il **timestamp del server** è il momento in cui la lettura ha ricevuto risposta. Entrambi sono in UTC.

## Sottoscrizioni

I client possono creare sottoscrizioni ed elementi monitorati sulle variabili dei tag e ricevere notifiche di cambio dati, che è il modo in cui i client SCADA consumano davvero i tag. In questa libreria il monitoraggio avviene per campionamento: il server legge ogni elemento monitorato al suo intervallo di campionamento (almeno 100 ms, e almeno l'intervallo di polling del dispositivo) attraverso lo stesso gestore che usa una lettura, e notifica quando il valore o lo stato cambia. Quindi un cambio di *qualità*, un dispositivo che cade, viene annunciato come un cambio di valore.

Un elemento monitorato su un tag rimosso non resta in sospeso: riceve `BadNodeIdUnknown`.

## Che cosa vede un client mentre la configurazione cambia

Quando un tag viene rimosso, le letture e gli elementi monitorati su di esso ricevono subito `BadNodeIdUnknown`, e sparisce subito dalla navigazione del suo dispositivo. Il nodo stesso resta nella tabella dei nodi del server per circa 5 secondi, irraggiungibile, poi viene eliminato. Un dispositivo rimosso funziona allo stesso modo sotto la cartella Objects.

Una modifica non lascia mai un vuoto. Un tag o un dispositivo modificato viene sostituito dalla sua nuova versione sotto lo stesso NodeId in un solo passaggio, quindi una lettura o una navigazione in quel momento vede la versione vecchia o quella nuova, mai "sconosciuto". Le sottoscrizioni su di esso continuano.

Il ritardo prima dell'eliminazione non è decorativo. Il Browse della libreria legge l'elenco dei riferimenti di un nodo e poi cerca ogni destinazione senza tenere un blocco tra le due operazioni, e se una destinazione è sparita nel frattempo fa fallire la navigazione del *genitore* con `BadNodeIdUnknown`, come se il dispositivo o la cartella Objects non esistessero. Una volta eliminavamo i nodi subito, e un client che navigava un dispositivo mentre un tag veniva rimosso, o che leggeva un tag mentre il suo dispositivo veniva modificato, poteva sentirsi dire che un nodo perfettamente reale non esisteva.

## Scrivere un tag

Un client scrive il valore di un tag come scrive qualsiasi variabile OPC UA. La scrittura passa dallo stesso varco Safe writes che usa ogni altra porta (l'interfaccia web, l'API, un'automazione, MCP), quindi c'è un solo insieme di regole e una sola traccia di audit. (L'unico altro metodo a cui il server risponde è GetSecurityKeys, per l'account che ha `pubsub.keys`: vedi [Security Key Service](#security-key-service). Restituisce chiavi e non scrive nulla.)

- l'utente della sessione deve avere `values.write`, come richiede `POST /api/write`. A un utente così viene dato anche il ruolo Operator oltre a Observer, e `UserAccessLevel` del nodo per quella sessione comprende allora `CurrentWrite`. La scrittura di un visualizzatore viene rifiutata con `BadUserAccessDenied`, e così quella di una sessione anonima;
- il tag deve essere segnato `writable`. Il nodo di un tag scrivibile lo dichiara nel suo `AccessLevel` (`CurrentWrite`) prima che un client provi, e ogni altro tag risponde `BadNotWritable`;
- `safety.allowWrites` decide se si può scrivere qualcosa (rifiutato con `BadUserAccessDenied` quando è spento), e si applica l'intervallo del tag (`BadOutOfRange`, mai troncato);
- un dispositivo non connesso risponde `BadNoCommunication`, e uno che accetta la scrittura e la fallisce risponde `BadCommunicationError`;
- ogni tentativo, rifiutato o no, è una riga nell'audit delle scritture con l'utente come autore e `opcua` come origine, e una sessione con certificato scrive come l'utente a cui il certificato è associato.

I valori sono in unità ingegneristiche, come quando si leggono: un tag scalato di 0,1 riceve `80.5` e il dispositivo riceve il registro 805. I nodi di proprietà (unità ingegneristiche e intervallo) e lo storico non si possono scrivere.

## Security Key Service

Il server è anche un Security Key Service per OPC UA PubSub (OPC 10000-14, sezione 8). Un publisher o un subscriber, di HotLoop o di chiunque, chiama `GetSecurityKeys` sull'oggetto PublishSubscribe (`ns=0;i=14443`, metodo `ns=0;i=15215`) con un SecurityGroupId, uno StartingTokenId (0 per la chiave corrente) e quante chiavi future vuole, e riceve la policy, il primo SecurityTokenId, le chiavi e il tempo alla successiva. Le chiavi ruotano secondo la loro durata; vedi [Driver nativi](/it/iot/protocols/#opc-ua-pubsub-uadp) per i gruppi (`HOTLOOP_UADP_SKS_ENABLED`, attivo, e `HOTLOOP_UADP_SKS_GROUPS`) e per come un publisher e un subscriber di HotLoop le ottengono.

Chi può chiamarlo:

- una sessione su un canale **Sign and Encrypt**, come chiede la specifica; ogni altro canale riceve `BadSecurityModeInsufficient`;
- un utente HotLoop che può accedere via OPC UA (tags.read e values.read) **e** ha `pubsub.keys`. Il ruolo admin ha ogni permesso; ogni altro utente riceve `pubsub.keys` in un elenco di permessi esplicito (`users.manage`). La sessione dell'utente ha il ruolo SecurityKeyServerAccess, che ha Call e nient'altro; l'account è anche Observer, quindi esplora e legge ciò che legge un Observer;
- per i gruppi che l'elenco `users` del gruppo nomina, o per qualsiasi gruppo quando non ne nomina nessuno. Un gruppo che non esiste riceve `BadUserAccessDenied`, come uno che l'utente non può usare.

È l'unico metodo a cui il server risponde. Ogni chiamata che restituisce chiavi finisce nel log di sistema con l'utente e il gruppo.

## Storico

Ogni nodo tag è storicizzato e porta il livello di accesso HistoryRead. Il server risponde al servizio HistoryRead di OPC UA con lo storico di HotLoop stesso, le stesse letture che serve `/api/history`, così un client all'altro capo di una connessione OPC UA legge ciò che il Gateway ha conservato senza un secondo database. Un utente ha bisogno di ciò che serve per leggere un valore (`tags.read` e `values.read`), controllato come per una lettura di valore, per l'utente della sessione, e non una volta sola all'accesso.

- **Raw** (`ReadRawModifiedDetails`): le letture in una finestra, ciascuna con la propria qualità come stato e il proprio timestamp. Un inizio precedente alla fine legge in avanti e un inizio successivo alla fine legge all'indietro, dalla più recente. L'inizio è incluso e la fine esclusa (OPC UA 10000-11, sezione 4.6), a meno che il client chieda i limiti, nel qual caso si aggiungono la lettura all'inizio o subito prima e la prima lettura fuori finestra alla fine. `NumValuesPerNode` è quanti ne restituisce una chiamata per un nodo; oltre quel numero, o oltre 10.000, arrivano a pagine, ciascuna con un punto di continuazione valido cinque minuti e per un solo uso (al massimo 1.000 tenuti insieme). Una finestra senza nulla è `Good_NoData`. Lo storico modificato viene rifiutato (`BadHistoryOperationUnsupported`): qui nulla viene mai modificato né eliminato.
- **Elaborati** (`ReadProcessedDetails`): Average, Minimum, Maximum, Count, Start, End e Total, su intervalli di `ProcessingInterval` dall'ora di inizio, secondo la Qualità di lettura (README, "Reading quality"): contano solo le letture buone con un numero finito. Un intervallo senza letture è `Good_NoData` (Count dice 0), e uno con letture escluse legge `Uncertain_DataSubNormal`, così il numero non è mai migliore di ciò che conteneva. Un altro aggregato viene rifiutato per quel nodo (`BadAggregateNotSupported`), un tag stringa non ne ha, e una finestra di più di 10.000 intervalli o 500.000 letture viene rifiutata (`BadTooManyOperations`) invece di essere troncata. Si risponde solo a una finestra in avanti con entrambi gli estremi.
- **At time** (`ReadAtTimeDetails`): ciò che il tag valeva a ogni istante, cioè la sua ultima lettura a quell'istante o prima, con il timestamp richiesto. Non interpola mai, perché una lettura è un valore che qualcuno ha preso; un istante precedente alla prima lettura del tag è `Bad_NoData`.
- Gli **eventi** non vengono serviti: `BadHistoryOperationUnsupported`. Neanche un dispositivo o un altro oggetto ha storico, e un nodo proprietà (`EngineeringUnits`, `EURange`) non porta HistoryRead.

Lo storico conserva una lettura quando supera la banda morta, non a ogni polling, quindi un tag tranquillo ha poche righe: leggi At time, o una finestra Processed attorno all'ultima lettura di un tag, quando ti serve ciò che valeva e non solo quando è cambiato. `HistoryServerCapabilities` dice che lo storico può essere letto e che una chiamata restituisce al massimo 10.000 valori.

## Stato di salute della macchina, per la dashboard EmberNet

Il Task Manager della dashboard legge CPU, memoria, disco e jitter in tempo reale di una macchina dalla macchina stessa: HotLoop li pubblica come dispositivo e il server ne serve lo storico ([Storico](#storico)), così la dashboard non legge mai il proprio database per questi dati. Che cosa è costruito, e come si attiva:

* **Il dispositivo.** Con `HOTLOOP_BOX_HEALTH_NODE` impostato (il chart lo imposta al nome del nodo Kubernetes) HotLoop crea un dispositivo il cui id è esattamente quel nome, con il protocollo `boxhealth` ([Driver nativi](/it/iot/protocols/#stato-di-salute-della-macchina)). I suoi tag sono `cpu_util_pct`, `mem_util_pct`, `disk_util_pct` (il disco della macchina), `data_util_pct` (il volume su cui HotLoop tiene i suoi dati) e, solo quando `HOTLOOP_BOX_HEALTH_JITTER_FILE` indica il file JSON che scrive un agente real-time, `rtos_jitter_core1_us`, `rtos_jitter_core2_us` e `rtos_jitter_core3_us`. I loro id di nodo OPC UA sono nel namespace `urn:hotloop:ua:gateway` con l'identificatore stringa `<device id>/<tag>`.
* **I numeri della macchina.** Il chart monta la radice dell'host in `/host` e il suo `/proc` in `/host/proc`, entrambi in sola lettura, e imposta il nome del nodo, **per impostazione predefinita** (`opcuaServer.dashboard.boxHealth.enabled: true`), così il Task Manager della dashboard funziona appena HotLoop è installato. Vengono letti solo uno statfs di `/host` e i contatori di CPU e memoria, e non viene aggiunto alcun privilegio. Un cluster che impone il profilo restricted di Pod Security rifiuta un hostPath: lì, imposta `enabled: false` (nessun dispositivo e nessun mount) oppure `hostMount: false` (il dispositivo, ma disco e CPU della macchina leggono Bad e dicono che cosa montare). Il dispositivo non ha bisogno del server OPC UA.
* **Un accesso che può leggere e nient'altro.** Il chart crea l'utente `embernet-dashboard-read` con esattamente `tags.read` e `values.read` (un elenco esplicito di permessi, mai un ruolo) alla prima installazione, e tiene la sua password generata nel Secret `<release>-opcua-dashboard` (chiavi `username`, `password` e `password-hash`). Un aggiornamento non la ruota mai. Un account che esiste non viene mai modificato da un riavvio.
* **Il certificato della dashboard.** La dashboard crea il Secret `<release>-opcua-trust`, una chiave per certificato con nome `<sha1 thumbprint>.crt`. Il chart lo monta, facoltativo, in `/etc/hotloop/opcua-trust`, e il server tiene quei file in `trusted/` (`HOTLOOP_OPCUA_SERVER_TRUST_DIR`): all'avvio e ogni 30 secondi, un file nuovo viene aggiunto, uno modificato viene riscritto e uno che esce dal Secret viene tolto di nuovo. Un file che un operatore ha messo in `trusted/` non viene mai toccato, e prevale su una chiave del Secret con lo stesso nome.
* **La porta.** Il Service della release stessa (quello che la dashboard scopre) elenca la porta OPC UA 4840 quando il server è attivo, accanto al Service del server OPC UA.

Il server resta com'era: Basic256Sha256 SignAndEncrypt, nessuna sessione anonima, nessuna fiducia indiscriminata.

## Modello di sicurezza

### Trasporto

I canali sicuri usano le policy della libreria in Sign e SignAndEncrypt. **`Basic256Sha256` è offerta in entrambe le modalità**, ed è quella che un client dovrebbe scegliere.

**La policy di sicurezza None è una scelta esplicita** (`HOTLOOP_OPCUA_SERVER_ALLOW_INSECURE`, false per impostazione predefinita), con un avviso all'avvio quando è attiva. Con la scelta disattivata non viene annunciato alcun endpoint None, e un client che apre comunque un canale None può fare solo discovery: ogni altro servizio viene rifiutato. Anche con la scelta attiva, nome utente e password viaggiano comunque dentro un token cifrato (la policy del token è `Basic256Sha256`, mai None), anche se ogni valore che il client legge poi è senza protezione.

**Le policy obsolete sono disattivate per impostazione predefinita.** La OPC Foundation ha dichiarato obsolete `Basic128Rsa15` (RSA con padding PKCS#1 v1.5) e `Basic256` (SHA-1). Nelle versioni precedenti erano offerte entrambe in ogni elenco di endpoint senza modo di toglierle. `HOTLOOP_OPCUA_SERVER_ALLOW_DEPRECATED_POLICIES` (chart: `opcuaServer.allowDeprecatedPolicies`, `false` per impostazione predefinita) lo decide:

- **Disattivato (il valore predefinito, nelle nuove installazioni e negli aggiornamenti).** Nessuna delle due policy compare in alcun endpoint comunicato a un client, e un client che apre un canale sicuro con una di esse viene rifiutato all'apertura del canale, prima di qualsiasi sessione o accesso. I client su `Basic256Sha256`, `Aes128_Sha256_RsaOaep` o `Aes256_Sha256_RsaPss` non sono interessati.
- **Attivato.** Entrambe vengono offerte di nuovo in Sign e SignAndEncrypt, per un client datato che non parla nulla di più recente, con un avviso all'avvio. Attivalo solo finché quel client non è aggiornato.

Un client che ha smesso di connettersi dopo l'aggiornamento e usa una di queste due policy mostra il canale rifiutato; imposta l'opzione, oppure sposta il client su `Basic256Sha256`.

### Certificato del server

Se `HOTLOOP_OPCUA_SERVER_CERT_FILE` e `_KEY_FILE` sono impostati, quella coppia RSA viene usata così com'è. Altrimenti un **certificato autofirmato di istanza di applicazione viene generato al primo avvio e conservato** sotto `HOTLOOP_OPCUA_SERVER_PKI_DIR` (`own/cert.pem`, `own/key.pem`, chiave in modo 0600), così l'avvio successivo presenta lo stesso certificato e a un client a cui è stato detto una volta di fidarsi non viene chiesto di nuovo. A ogni avvio, finché il certificato è autofirmato, viene registrato un avviso con la sua impronta SHA-1, la forma che mostrano gli strumenti OPC UA, così un operatore può confrontarla con ciò che mostra un client.

Il certificato dice ciò che controllano i client OPC UA, cosa che un normale certificato TLS non fa: l'**URI dell'applicazione** (`HOTLOOP_OPCUA_SERVER_APPLICATION_URI`, per impostazione predefinita `urn:hotloop:gateway`, più `:<siteId>` quando ne è configurato uno) nei nomi alternativi del soggetto di tipo URI, i nomi host e gli indirizzi che i client usano (l'host dell'endpoint, `HOTLOOP_OPCUA_SERVER_CERT_HOSTS`, `localhost`, loopback, il nome host di questa macchina) come SAN DNS e IP, e gli usi della chiave che la Parte 6 elenca per un'istanza di applicazione. RSA-2048, cinque anni.

Un certificato conservato viene sostituito, con un avviso che i client devono fidarsi del nuovo, solo se non può più svolgere il suo compito: meno di 30 giorni residui, un URI di applicazione che non corrisponde più alla configurazione, un host configurato che non copre, o una chiave che non si può leggere.

**Il nome host della macchina non è un host configurato.** Entra in un nuovo certificato, ma un certificato conservato viene mantenuto quando il nome host cambia. In un container il nome host è l'id del container, e in Kubernetes è il nome del pod, quindi cambia a ogni redeploy. Finché questo non è stato corretto contava, e ogni aggiornamento di un Gateway in container generava un nuovo certificato: Ignition, a cui era stato detto di fidarsi del vecchio, rifiutava il server con `Bad_SecurityChecksFailed` finché qualcuno non si fidava di nuovo, su ogni client, dopo ogni deploy. I client raggiungono il server tramite `HOTLOOP_OPCUA_SERVER_ENDPOINT_HOST` e `_CERT_HOSTS`; impostali, e il certificato dura fino a che si avvicina la scadenza. (Un Gateway senza host dell'endpoint impostato usa il nome host della macchina come host dell'endpoint, e quello conta, perché è ciò che viene detto ai client. Un altro motivo per impostarlo.)

**Una chiave può essere inutilizzabile, e il server la rifiuta.** Circa una chiave RSA su venti non può portare un accesso OPC UA cifrato, e ogni accesso cifrato con quella chiave fallisce allora, ogni volta, con il client che vede solo "il canale sicuro è stato chiuso". Le sessioni anonime e non cifrate non sono toccate, ed è questo che rende facile diagnosticarlo male. Una chiave generata viene estratta di nuovo finché non è una di queste; una chiave fornita da un operatore che lo è viene rifiutata all'avvio con un errore che ne spiega il motivo.

### Certificati di applicazione dei client

OPC UA autentica l'applicazione oltre all'utente. Il server tiene un elenco di fiducia in `<PKI_DIR>/trusted/`: un client il cui certificato non è lì viene rifiutato sul canale sicuro, e il suo certificato viene scritto in `<PKI_DIR>/rejected/`. **Per approvare un client, sposta il suo certificato da `rejected/` a `trusted/`**, senza riavvio; la cartella viene letta a ogni connessione. `<PKI_DIR>/issuers/` e `<PKI_DIR>/crl` vengono passati così come sono per i certificati client emessi da una CA.

`HOTLOOP_OPCUA_SERVER_TRUST_ALL_CLIENT_CERTS` (false per impostazione predefinita, con un avviso all'avvio) salta questo passaggio. Toglie solo l'autenticazione dell'applicazione: un utente deve comunque autenticarsi con nome utente e password di HotLoop.

### Chi può accedere

**Nome utente e password, rispetto agli utenti propri di HotLoop.** C'è un solo database di utenti, non un secondo archivio di credenziali: l'autenticatore cerca l'utente con lo stesso `store.User` che usa l'accesso HTTP, confronta con gli stessi hash bcrypt (`auth.CheckPassword`), normalizza il nome utente allo stesso modo (minuscolo, senza spazi ai bordi), esegue un confronto bcrypt che l'utente esista o no, perché il tempo di risposta non riveli quali nomi sono reali, e rifiuta un account disabilitato. Utente sconosciuto, password errata, utente disabilitato e utente senza il permesso ricevono tutti la stessa risposta, `BadUserAccessDenied`.

**Un utente può leggere i tag solo se il suo ruolo concede `tags.read` e `values.read`**, la stessa coppia con cui l'API HTTP protegge `/api/tags` e `/api/values`, risolta con gli stessi `auth.Permissions` e `auth.Allows`, così un ruolo integrato e un elenco esplicito di permessi si comportano esattamente come lì. Servono entrambi perché un client OPC UA naviga l'elenco dei tag e legge i valori attraverso una sola connessione, e a un utente con uno solo dei due verrebbe dato l'altro gratis. Ogni ruolo integrato che ha `values.read` ha anche `tags.read`; la cosa vale solo per un utente con un elenco esplicito di permessi.

**I permessi si controllano all'uso, non solo all'accesso.** La libreria chiede i ruoli di una sessione a ogni navigazione, lettura e campione di sottoscrizione; la risposta viene da una cache di breve durata (10 s) del database utenti. Un utente disabilitato, eliminato o privato di permessi perde l'accesso su una sessione attiva entro quell'intervallo, con i suoi elementi monitorati che passano a Bad, e non quando il suo client si riconnette. Una ricerca che fallisce conta come "no".

**Le sessioni anonime sono spente** (`HOTLOOP_OPCUA_SERVER_ALLOW_ANONYMOUS`) e nessun token anonimo viene offerto se non lo si abilita, con un avviso all'avvio. I token di identità utente X.509 sono attivi e vengono offerti a meno che `HOTLOOP_OPCUA_SERVER_ALLOW_X509` sia impostato su `false` (vedi [Certificati utente X.509](#certificati-utente-x509)). Se l'autenticazione di HotLoop è spenta (`HOTLOOP_AUTH_INSECURE`) non ci sono utenti con cui accedere, e il server rifiuta di avviarsi a meno che l'accesso anonimo sia stato abilitato.

Un accesso riuscito viene registrato nel log di sistema come un accesso HTTP. Gli accessi falliti vengono registrati solo nel log del processo, con il motivo, perché un chiamante non autenticato non possa riempire la traccia di audit. Al massimo quattro controlli di password girano insieme, dato che ciascuno è un confronto bcrypt volutamente lento e OPC UA non ha un equivalente del limitatore di frequenza che sta davanti a HTTP; oltre questo non ci sono blocchi né limiti di frequenza, come per l'accesso HTTP.

La libreria tiene l'identità utente decifrata, password compresa, nell'oggetto sessione finché la sessione vive. Sta solo in memoria e non viene mai registrata, ma un dump della memoria di un Gateway in funzione conterrebbe le password degli utenti connessi in quel momento.

**Accedono le password di qualsiasi lunghezza che HotLoop accetta, fino a 72 byte (il limite di bcrypt).** Nelle versioni precedenti una password da 65 a 72 byte poteva accedere all'interfaccia web e non qui (`BadIdentityTokenRejected`). La lunghezza contava la password più il nonce del server di 32 byte, quindi la password arrivava al massimo a 64 byte. Nulla in RSA né nella specifica lo richiede: il token viene cifrato in tutti i blocchi che servono e il decodificatore li legge già tutti. Il controllo ora è che la lunghezza sia almeno 32 e non superi i byte realmente decifrati, che è ciò che il controllo doveva garantire, dato che dimensiona il buffer creato subito dopo. Una lunghezza che dichiara più di quanto è arrivato viene ancora rifiutata, quindi un client non può far allocare al server ciò che non ha inviato. Il ramo `main` originale (verificato il 2026-11-16) ha ancora il limite; la modifica è proposta all'origine come pull request da HotLoop-io/opcua.

**RsaEncryptedSecret, il formato che OPC UA chiede oltre i 64 byte.** OPC 10000-4 7.40.4 dice che un client cifra una password più lunga di 64 byte su una policy di sicurezza RSA come RsaEncryptedSecret (7.40.2.4), non nel formato legacy. Il client della OPC Foundation fa esattamente così, e ora lo fa anche il client OPC UA di HotLoop. Il server legge entrambi. Guarda prima l'inizio del token: un RsaEncryptedSecret viene controllato per la sua policy di sicurezza, il suo certificato, l'ora di firma, la firma, il padding e il nonce della sessione, e cede la password solo quando tutti sono validi; qualsiasi altra cosa va al decoder legacy, così un client che invia il formato legacy oltre i 64 byte accede comunque. Ogni policy RSA è coperta, `Basic256Sha256`, `Aes128_Sha256_RsaOaep` e `Aes256_Sha256_RsaPss`, e `Basic128Rsa15` e `Basic256` quando sono attivate. È provato contro il Reference Server e il ConsoleReferenceClient della OPC Foundation (UA-.NETStandard 2.0.2) in entrambe le direzioni, con un utente la cui password è di 10, 64, 65, 72, 100 e 200 byte.

### Certificati utente X.509

Un client può accedere con un certificato invece che con una password. Attivo per impostazione predefinita (`HOTLOOP_OPCUA_SERVER_ALLOW_X509`, chart `opcuaServer.allowX509`): il server offre il token utente Certificate sui suoi endpoint sicuri e lo dice all'avvio. Impostalo su `false` e nessun endpoint lo offre e un accesso con certificato viene rifiutato.

**Come un certificato viene associato a un utente.** Un admin collega il certificato a un utente HotLoop: Impostazioni, Certificati OPC UA, Collega un certificato (oppure l'API, `POST /api/users/{username}/certificates`, oppure lo strumento MCP `add_user_certificate`). Il registro conserva il certificato pubblico, la sua impronta SHA-256, chi lo ha collegato e quando, se è revocato e quando ha effettuato l'ultimo accesso. Un client che lo presenta e dimostra di possedere la chiave privata accede **come quell'utente**. Non si configura nient'altro e nulla del certificato stesso viene considerato affidabile: il common name non viene guardato, non c'è una CA da gestire, e un certificato che nessuno ha collegato non fa nulla.

**Che cosa porta il token.** Un client può inviare il suo certificato seguito da quelli che lo hanno emesso; il primo è il certificato che è stato collegato, e gli altri vengono ignorati.

**Prova della chiave.** La libreria controlla la firma del token sul certificato del server e sul nonce di sessione, che solo il possessore della chiave privata può produrre; un certificato presentato con la firma di un'altra chiave viene rifiutato.

**Che cosa può fare.** Esattamente ciò che può fare l'utente. L'accesso richiede che l'utente sia abilitato e abbia `tags.read` e `values.read`, la stessa coppia di un accesso con password, e la sessione viene controllata ogni 10 secondi come quella: un utente disabilitato o che perde il permesso perde una sessione con certificato attiva entro quell'intervallo. Scrive come una sessione con password: come l'utente, e solo dove quell'utente ha `values.write` (vedi [Scrivere un tag](#scrivere-un-tag)).

**Rifiutato, con il motivo nel log.** Un certificato che non è registrato, è revocato, è scaduto, non è ancora valido, o il cui utente non esiste più, è disabilitato o senza il permesso, riceve `BadUserAccessDenied`, la stessa risposta per tutti, così un client non impara nulla su quale sia il caso. Il motivo va nel log del processo e nella traccia di audit.

**Revocare.** Revocalo nella stessa schermata (oppure con `POST .../{thumbprint}/revoke`). Smette di accedere subito e una sessione aperta con esso termina entro 10 secondi. Un certificato revocato resta in elenco, con chi lo ha revocato e quando, così un accesso rifiutato dice "revocato" e non "sconosciuto"; eliminalo per dimenticarlo. I backup portano il registro, revoche comprese.

**Audit.** Ogni accesso con certificato è una voce del registro (categoria auth) che nomina l'utente, l'impronta e il soggetto del certificato e l'applicazione client. Anche ogni rifiuto lo è, con il motivo. Un client che ritenta lo stesso rifiuto scrive una voce al minuto per quel certificato e quel motivo, non una per tentativo; ogni rifiuto resta comunque nel log del processo. Collegare, revocare ed eliminare un certificato sono voci con chi lo ha fatto. La chiave privata non è mai in nessuna di esse, e HotLoop non ne ha mai una: vengono inviati o conservati solo certificati pubblici.

**Non è l'elenco di fiducia delle applicazioni.** Il certificato di applicazione di un client in `<PKI_DIR>/trusted/` consente al client di aprire un canale sicuro; non è un accesso. Un certificato utente è un oggetto diverso: di una persona, collegato a un utente. Lo stesso certificato può servire per entrambi sul lato client, ma il server li tratta come due atti.

**Anche il client di HotLoop** accede in questo modo: vedi `userCertificate` e `userPrivateKey` in [Driver nativi](/it/iot/protocols/#opc-ua).

### La diagnostica del server è rimossa

I nodi di diagnostica per sessione della libreria permetterebbero a qualsiasi utente connesso di navigare il nome utente e l'indirizzo client di tutte le altre sessioni, quindi sono disattivati, e l'oggetto `Server/ServerDiagnostics` è rimosso dallo spazio degli indirizzi (la libreria scrive inoltre i suoi contatori senza blocco).

## Modifiche allo spazio degli indirizzi a runtime

Dispositivi e tag vengono aggiunti, modificati e rimossi mentre il Gateway è in funzione, e lo spazio degli indirizzi li segue senza riavvio. **Meccanismo: una callback del runtime, più un timer come rete di sicurezza.**

- `runtime.Manager.OnReload` richiama dopo ogni `Reload` riuscito. Ogni modifica a un dispositivo o a un tag fatta dall'API termina in un `Reload`, quindi una modifica fatta dall'interfaccia o dall'API viene pubblicata in pochi istanti. La callback segnala soltanto una goroutine di riconciliazione; non fa mai il lavoro da sola, quindi una riconciliazione lenta non può bloccare la richiesta API che l'ha scatenata.
- Una riconciliazione periodica (`HOTLOOP_OPCUA_SERVER_RECONCILE_INTERVAL`, 30 s per impostazione predefinita) raccoglie tutto ciò che cambia la configurazione senza un `Reload`.

Entrambe eseguono lo stesso confronto idempotente con i dispositivi e i tag abilitati nel database. Tocca solo ciò che differisce: un tag modificato viene sostituito, uno rimosso viene eliminato, e tutto il resto, compresi gli elementi monitorati che i client tengono su di esso, resta esattamente com'era. I nodi di un nuovo dispositivo entrano nello spazio in una sola chiamata, quindi un client che naviga durante una riconciliazione vede un dispositivo con tutti i suoi tag oppure nessuno.

Si è preferita la callback al solo polling perché il runtime ha già il segnale pulito (`Reload`) e questo rende visibile una modifica in millisecondi invece che fino a un intervallo intero; il timer resta perché lo spazio degli indirizzi non deve dipendere dal fatto che ogni futuro scrittore di configurazione si ricordi di ricaricare.

## Collegare un client

L'endpoint è `opc.tcp://<HOTLOOP_OPCUA_SERVER_ENDPOINT_HOST>:<port>`. In un cluster il chart imposta per default come host il nome DNS del Service della release; fuori da un cluster, impostalo con il nome o l'indirizzo che i client useranno davvero (un indirizzo LoadBalancer, un record DNS): viene annunciato in ogni URL di endpoint e scritto nel certificato generato. **Non** è l'indirizzo su cui il server si lega: la libreria ascolta su tutte le interfacce e prende solo una porta.

Con UaExpert o qualsiasi altro client:

1. Aggiungi il server con quell'URL e scegli `Basic256Sha256` / `Sign & Encrypt`.
2. Scegli *Username* e accedi con un utente HotLoop che abbia `tags.read` e `values.read`; oppure, con `HOTLOOP_OPCUA_SERVER_ALLOW_X509` attivo, scegli *Certificate* e fornisci il certificato utente e la chiave che un admin ha collegato a un utente.
3. La prima connessione viene rifiutata perché il server non si fida ancora del certificato del client. Trovalo in `<PKI_DIR>/rejected/` (sul volume PKI in un cluster), spostalo in `trusted/` e connettiti di nuovo.
4. La prima volta il client chiede se fidarsi del certificato del server; confronta l'impronta con quella del log di avvio.
5. Naviga *Objects* → il dispositivo → i suoi tag, e trascina i tag nella vista di accesso ai dati; si sottoscrivono.

## Ignition 8.3 come client

**Verificato il 2026-09-27 con Ignition 8.3.9**, l'attuale versione stabile, nell'immagine container ufficiale di Inductive Automation (`inductiveautomation/ignition:8.3.9`, edizione standard in prova), contro un Gateway HotLoop il cui dispositivo demo `extruder-1` è alimentato da un simulatore. Che cosa è stato mostrato, da un capo all'altro:

- una connessione OPC UA di Ignition a `opc.tcp://<gateway>:4840` con `Basic256Sha256` e `SignAndEncrypt`, con accesso come **viewer** HotLoop;
- la fiducia tra certificati in entrambe le direzioni, come sotto;
- tag OPC nel provider `[default]` di Ignition che puntano a nodi HotLoop, letti con qualità Good e che cambiano mentre il simulatore si muove. Ogni valore mostrato da Ignition era uno che il `/api/values` di HotLoop aveva tenuto: lo stesso double attraversa il cavo senza modifiche, quindi si confrontano per uguaglianza, non per vicinanza. Un tag di testo dichiarato `string` in HotLoop ha letto "RUNNING" in un tag String di Ignition;
- una scrittura da Ignition rifiutata: Ignition ha inviato la scrittura, HotLoop ha risposto `Bad_NotWritable` (letto sul cavo su un canale solo Sign, dove la risposta è firmata ma non cifrata), e il valore di HotLoop non si è mosso;
- ogni policy e modalità di sicurezza che Ignition offre, sotto.

### Come configurarlo

Dal lato HotLoop, prima di Ignition:

1. Attiva il server e imposta `HOTLOOP_OPCUA_SERVER_ENDPOINT_HOST` con il nome con cui Ignition raggiunge il Gateway. Quel nome è in ogni URL di endpoint che il server annuncia e nel suo certificato.
2. Crea un utente HotLoop per Ignition con il ruolo **viewer** (lo fa un amministratore con `POST /api/users`; vedi [Autenticazione e utenti](/it/iot/authentication/)). Qualsiasi ruolo con `tags.read` e `values.read` accede. Dagli anche `values.write` (il ruolo operator ce l'ha) e Ignition può scrivere i tag segnati come scrivibili.

Nel Gateway di Ignition (l'interfaccia web sulla porta 8088):

3. Nella pagina **OPC Connections** sotto Connections (`/app/connections/opc-client-connections`), crea una connessione **OPC UA**. URL dell'endpoint `opc.tcp://<gateway>:4840`; scegli l'endpoint `Basic256Sha256` / `SignAndEncrypt`; autenticazione **Username**, con utente e password HotLoop. La connessione va subito in Faulted, come previsto: passo 4.
4. **Approva Ignition in HotLoop.** Il certificato client di Ignition ora è in `<PKI_DIR>/rejected/` del Gateway (`/data/opcua-pki/rejected` nel container e nel chart), con il nome della sua impronta SHA-1, `<thumbprint>.crt`. Confronta l'impronta con il certificato client OPC UA di Ignition, mostrato nella pagina dei certificati OPC (`/app/connections/opc/security/certificates`). Poi sposta il file in `trusted/`. Nessun riavvio da nessuna delle due parti. HotLoop non registra il rifiuto; il file è l'unico segno.
5. **Approva HotLoop in Ignition.** La connessione ora fallisce nell'altro verso: lo stato dice `Bad_SecurityChecksFailed ... unable to find valid certification path`. Il certificato di HotLoop è nei certificati **client** rifiutati di Ignition, nella stessa pagina. Controlla la sua impronta con quella che HotLoop registra all'avvio (`generated a self-signed OPC UA application certificate ... thumbprint=`) e fidati. Nessun riavvio; la connessione sale entro pochi secondi.
6. **Tag.** Crea tag OPC con la connessione come server OPC e percorsi di elemento nella forma URI del namespace, che Ignition accetta così com'è:

   ```
   nsu=urn:hotloop:ua:gateway;s=extruder-1/Emberburn_Temperature
   ```

   Dichiara ciascuno come ciò che HotLoop pubblica (vedi [Tipi di dato](#tipi-di-dato)): Float8 per un float, Boolean, String, Int2 per un `int16`, Int4 per un `uint16` o `int32`, Int8 per gli interi più ampi. Si sottoscrivono alla frequenza del gruppo di tag, e HotLoop porta una frequenza di campionamento più alta fino all'intervallo di polling del dispositivo.

Lo stesso, come file o con l'API REST:

- La connessione è la risorsa `data/config/resources/core/ignition/opc-connection/<name>/config.json`, con tipo di profilo `com.inductiveautomation.OpcUaServerType`, oppure `POST /data/api/v1/resources/ignition/opc-connection`. Due cose non sono ovvie. La password è un secret incorporato, un JWE che `POST /data/api/v1/encryption/encrypt` ricava dal testo in chiaro; una stringa semplice non viene accettata. E il blocco `security` richiede l'alias del key store client del gateway e la sua password: se manca, la connessione fallisce con una NullPointerException, con un alias vuoto fallisce con `Unable to retrieve KeyPair for alias 'client'`. Copia il blocco dalla connessione loopback `Ignition OPC UA Server` di serie, che porta entrambi.
- I certificati sono in `data/config/local/com.inductiveautomation.opcua/client/security/pki/` (`rejected/certs`, `trusted/certs`), oppure con `GET /data/opc-ua/api/v1/client/pki/certificates/rejected` e `POST .../trusted/<sha1>` tramite l'API. **Ignition non dà ai file il nome dell'impronta**; il campo `signature` dell'API è l'impronta SHA-1, e corrisponde a ciò che HotLoop registra.
- I tag si importano con `POST /data/api/v1/tags/import?provider=default&type=json`.
- Ogni chiamata API richiede una chiave API (la pagina API Keys, `/app/platform/security/api-keys`), e una chiave passa solo se uno dei suoi livelli di sicurezza è nei permessi di lettura o scrittura del gateway (la risorsa `security-properties`).

### Che cosa aspettarsi

- **`Bad_SecurityChecksFailed` significa due cose diverse.** Ignition mostra lo stesso stato quando HotLoop rifiuta il certificato di Ignition (passo 4; il messaggio non ha motivo) e quando Ignition rifiuta quello di HotLoop (passo 5; il messaggio dice *unable to find valid certification path*). Guarda prima il `rejected/` di HotLoop.
- **Un redeploy di HotLoop mantiene il suo certificato.** Fino alla 4.15.3 non era così: il certificato doveva coprire il nome host del container, che cambia ogni volta che il container viene ricreato, quindi ogni aggiornamento generava un nuovo certificato e Ignition rifiutava il server finché qualcuno non si fidava di nuovo. Vedi [Certificato del server](#certificato-del-server). Il certificato cambia comunque se il volume PKI va perso.
- **Un tag di testo dichiarato numerico legge `Bad_TypeMismatch`.** HotLoop pubblica un tag come il tipo con cui è dichiarato, e un tag `float` che contiene "RUNNING" non può essere un Double. I tag creati da Discover tags fino alla 4.15.3 erano tutti dichiarati `float`; vedi [Driver nativi](/it/iot/protocols/#opc-ua). Dichiarali `string`.
- **Le scritture vengono rifiutate, e Ignition ne sfuma il motivo.** HotLoop risponde `Bad_NotWritable`. Il server OPC UA di Ignition stesso, a cui si chiede di scrivere lo stesso tag, passa solo un `Bad` generico (0x80000000). Il valore del tag Ignition non cambia.
- **Le policy obsolete funzionano solo se attivate.** Ignition offre `Basic128Rsa15` e `Basic256`. Scegli `Basic256Sha256` o una delle policy `Aes` nella connessione.
- **La prova.** Un gateway 8.3 senza licenza funziona per due ore e poi smette di eseguire finché la prova non viene reimpostata nell'interfaccia web del Gateway. I tag diventano obsoleti quando scade; è Ignition, non la connessione.

### Matrice delle policy

Ogni riga è una sessione nuova con quella policy e quella modalità, che legge valori in tempo reale. Le due righe obsolete sono state misurate con `HOTLOOP_OPCUA_SERVER_ALLOW_DEPRECATED_POLICIES` attivo; con l'opzione disattivata, come è per impostazione predefinita, quelle due policy non sono offerte e un canale che ne chiede una viene rifiutato:

| Policy | SignAndEncrypt | Sign |
|---|---|---|
| `Basic256Sha256` | funziona | funziona |
| `Aes128_Sha256_RsaOaep` | funziona | funziona |
| `Aes256_Sha256_RsaPss` | funziona | funziona |
| `Basic256` (obsoleta) | funziona | funziona |
| `Basic128Rsa15` (obsoleta) | funziona | funziona |

`None` non è offerta a meno che sia impostato `HOTLOOP_OPCUA_SERVER_ALLOW_INSECURE`, e non è stata provata.

## Spegnerlo e riaccenderlo

Un amministratore lo spegne o lo riaccende da Impostazioni, Servizi integrati, o con `save_settings` di MCP (`ui.opcuaServerEnabled`, true o false). Spento chiude subito la porta e disconnette ogni client, e un client che prova viene rifiutato; acceso la riapre e serve i tag in tempo reale, senza riavvio. La scelta è conservata nel database, prevale su `HOTLOOP_OPCUA_SERVER_ENABLED` e resta dopo un riavvio e un aggiornamento; la variabile è solo il valore predefinito per un'installazione che non ha mai scelto. La voce mostra se è in esecuzione e, quando è acceso e non in esecuzione, perché (la sua porta è occupata, oppure l'accesso a HotLoop è spento e non ci sono utenti con cui accedere). Ogni modifica è registrata nel log di sistema con chi l'ha fatta.

## Configurazione

| Variabile | Predefinito | <span class="sr-only">Dettagli</span> |
|---|---|---|
| `HOTLOOP_OPCUA_SERVER_ENABLED` | `true` | Attivo nel binario e nel chart; `false` spegne il server |
| `HOTLOOP_OPCUA_SERVER_PORT` | `4840` | Porta TCP, su tutte le interfacce |
| `HOTLOOP_OPCUA_SERVER_ENDPOINT_HOST` | il nome host di questa macchina | A che cosa si dice ai client di connettersi; viene anche scritto in un certificato generato. **Impostalo.** |
| `HOTLOOP_OPCUA_SERVER_APPLICATION_URI` | `urn:hotloop:gateway[:<siteId>]` | Deve restare stabile tra i riavvii; deve essere un URI |
| `HOTLOOP_OPCUA_SERVER_PKI_DIR` | `/data/opcua-pki` | Certificato, chiave, `trusted/`, `rejected/`. Appoggialo a un volume |
| `HOTLOOP_OPCUA_SERVER_CERT_FILE` / `_KEY_FILE` | n/a | Usa questa coppia RSA invece di generarne una; imposta entrambi o nessuno |
| `HOTLOOP_OPCUA_SERVER_CERT_HOSTS` | n/a | Nomi DNS / IP aggiuntivi per un certificato generato |
| `HOTLOOP_OPCUA_SERVER_ALLOW_INSECURE` | `false` | Offre la policy di sicurezza None. Segnalato all'avvio |
| `HOTLOOP_OPCUA_SERVER_ALLOW_ANONYMOUS` | `false` | Accetta sessioni senza identità. Segnalato all'avvio |
| `HOTLOOP_OPCUA_SERVER_TRUST_ALL_CLIENT_CERTS` | `false` | Salta l'approvazione dei certificati client. Segnalato all'avvio |
| `HOTLOOP_OPCUA_SERVER_ALLOW_X509` | `true` | Offre il token utente Certificate: un client accede con un certificato associato a un utente ([Certificati utente X.509](#certificati-utente-x509)). Annotato all'avvio |
| `HOTLOOP_OPCUA_SERVER_ALLOW_DEPRECATED_POLICIES` | `false` | Offre le policy obsolete `Basic128Rsa15` e `Basic256` per un client datato ([Trasporto](#trasporto)). Segnalato all'avvio |
| `HOTLOOP_OPCUA_SERVER_MAX_SESSIONS` | `20` | 0 = illimitato |
| `HOTLOOP_OPCUA_SERVER_MAX_SUBSCRIPTIONS` | `200` | 0 = illimitato |
| `HOTLOOP_OPCUA_SERVER_RECONCILE_INTERVAL` | `30s` | Il periodo della riconciliazione di sicurezza |

Il server non viene avviato in modalità `--mcp-stdio`: lì un agente lancia questo binario come aiutante, e che un secondo processo si contenda la porta 4840 con il vero Gateway non deve poter accadere.

### Helm

`opcuaServer.*` in `charts/hotloop/values.yaml`. Attivarlo aggiunge un Service (`<release>-opcua`, ClusterIP per impostazione predefinita; LoadBalancer o NodePort è una scelta deliberata per un client fuori dal cluster), un PVC per la cartella PKI (`opcuaServer.persistence`; perderlo significa che ogni client deve fidarsi di un nuovo certificato), la porta del container e, perché `networkPolicy.enabled` e `opcuaServer.enabled` insieme non lascino in silenzio un server in ascolto che nulla può raggiungere, la porta nella regola di ingress della NetworkPolicy predefinita. Un `networkPolicy.ingress` personalizzato sostituisce quella regola, come per il broker, e deve poi elencare lui stesso la porta. `opcuaServer.tls.existingSecret` fornisce un Secret `kubernetes.io/tls` al posto di un certificato generato.

## Contro che cosa è stato eseguito

HotLoop è stato eseguito su apparecchiature reali e server reali, e su hardware reale il 2026-11-17.
