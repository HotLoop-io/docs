---
title: "Governare un'istanza di Cascade"
description: "Variabili, cartelle, esecuzioni annotate, oscuramento, insights, segreti esterni e invio dei log, per uno stabilimento con sempre più flussi di lavoro."
---

Tieni sotto controllo una pila crescente di workflow. Questa pagina copre le impostazioni condivise, le cartelle, le esecuzioni annotate, l'oscuramento, i numeri nel tempo, i segreti esterni, lo streaming dei log e un posto per i dati grandi. Tutto qui è gratuito ed è in ogni build.

Ogni endpoint nominato sotto è nel documento OpenAPI a `/api/v1/openapi.json`. Ognuno ha un test che lo chiama, su SQLite e su Postgres.

## Variabili

Nell'editor, trova Variables nella barra superiore. Quelle di tutta l'istanza stanno in alto e quelle di ogni progetto sotto il suo nome, e l'editor offre solo ciò che il tuo ruolo consente.

Una variabile è un valore con nome che un workflow legge come `vars.NAME`. Esempi sono un tetto di setpoint, il nome di un impianto o un URL di base diverso tra la linea pilota e quella reale.

```yaml
- name: Check limit
  type: core.if
  version: 1
  params:
    condition: "{{ item.json.temp > toNumber(vars.TEMP_LIMIT) }}"
```

- Una variabile è **valida per tutta l'istanza** o appartiene a **un progetto**. Quando entrambe hanno un nome, vince quella del progetto, e solo per i flussi di lavoro di quel progetto.
- Un valore è testo, fino a 8 KiB. Si usa `toNumber(vars.X)` quando serve un numero.
- Un nome è fatto di lettere, cifre e trattini bassi, fino a 64 caratteri, e inizia con una lettera o un trattino basso, perché deve leggersi come `vars.NAME`.
- **Le variabili non sono segreti.** Chiunque possa leggere il progetto ne legge le variabili, e il valore resta nei dati dell'esecuzione. Una password, un token o una chiave vanno nel Credential vault, o in un archivio di segreti esterno (sotto).
- Un'esecuzione legge le sue variabili all'avvio, e di nuovo se riprende dopo un'attesa o un riavvio. Una modifica raggiunge l'esecuzione successiva, non una già nel mezzo di un passaggio. Un nome che non c'è si legge come niente, non come un errore.

| Chiamata | Che cosa fa |
|---|---|
| `GET /api/v1/variables` | Le variabili dell'istanza e quelle dei progetti che si possono leggere; `?project=` restringe a un progetto. |
| `POST /api/v1/variables` | Ne crea una. Con `projectId` è del progetto, senza è valida per tutta l'istanza. |
| `PUT /api/v1/variables/{variable}` | Ne cambia il nome e il valore. |
| `DELETE /api/v1/variables/{variable}` | La elimina. |

Chi può usarle: in un progetto, il permesso `variable.read` le elenca e `variable.create`, `variable.update` e `variable.delete` le modificano. Lettori e operatori leggono, editor e amministratori modificano. Chiunque abbia effettuato l'accesso può leggere le variabili di tutta l'istanza, perché il workflow di qualsiasi progetto può leggerle. Solo un proprietario o un amministratore dell'istanza le modifica. Un ruolo personalizzato può portare uno qualsiasi di quei quattro permessi. Le modifiche sono nel registro di audit come `variable.created`, `variable.updated` e `variable.deleted`, con il nome e mai il valore.

## Cartelle

Nell'editor: l'elenco dei workflow sono le cartelle. Creane una con New folder e annidala con Add subfolder, e sposta un workflow dall'elenco, sulla sua riga. Scegliere una cartella quando crei un workflow lo mette lì.

Le cartelle raggruppano i flussi di lavoro di un progetto e si annidano, come è organizzato uno stabilimento: area, linea, cella.

- Una cartella è in un solo progetto. I nomi sono unici tra le cartelle adiacenti, e un nome è lungo al massimo 100 caratteri.
- Le cartelle si annidano fino a 10 livelli.
- Un flusso di lavoro è in una cartella o in cima al suo progetto. Salvare una nuova versione non lo sposta.
- Una cartella con workflow o cartelle al suo interno non può essere eliminata (409), così nessun workflow sparisce con una cartella. Una cartella non può essere spostata dentro sé stessa o in una delle sue sottocartelle, e non può essere spostata in un altro progetto.

| Chiamata | Che cosa fa |
|---|---|
| `GET /api/v1/folders` | Le cartelle dei progetti che si possono leggere, in piano, ognuna con il suo `parentId`; `?project=` restringe. |
| `POST /api/v1/folders` | Ne crea una in `projectId`, dentro `parentId` o in cima. |
| `PATCH /api/v1/folders/{folder}` | La rinomina, o la sposta con `parentId` (stringa vuota per la cima). |
| `DELETE /api/v1/folders/{folder}` | Elimina una cartella vuota. |
| `PUT /api/v1/workflows/{workflow}/folder` | Mette un flusso di lavoro in una cartella, o in cima con un `folderId` vuoto. |
| `GET /api/v1/workflows?folder=` | I flussi di lavoro di una cartella, o `folder=none` per la cima di ogni progetto. |

Ogni flusso di lavoro restituito dall'API indica il suo `folderId`. Le autorizzazioni `folder.read`, `folder.create`, `folder.update` e `folder.delete` funzionano come quelle delle variabili, e spostare un flusso di lavoro richiede `workflow.update`. Le modifiche alle cartelle sono nel registro di controllo, e gli spostamenti come `workflow.moved`.

## Annotazioni delle esecuzioni

Nell'editor, la pagina di ogni esecuzione ha un riquadro Annotation con un pollice su o giù, una nota e dei tag. L'elenco delle esecuzioni filtra per tag e per voto.

Una persona può dire qualcosa su un'esecuzione dopo che è avvenuta, con un pollice su o giù, una nota e dei tag per ritrovarla. Qui vanno note come "Primo lotto buono dopo il cambio della matrice" e tag come `scrap`.

```sh
curl -X PUT $CASCADE/api/v1/executions/$RUN/annotation -H "Authorization: Bearer $KEY" \
  -d '{"vote":"up","note":"first good batch after the die change","tags":["die-change","first-shift"]}'
```

- Un voto è `up`, `down` o vuoto. Una nota è lunga al massimo 2000 caratteri. Un'esecuzione ha fino a 20 tag, ciascuno da 1 a 40 caratteri senza caratteri di controllo, elencati una volta sola.
- `PUT` sostituisce l'intera annotazione, quindi si invia tutto ciò che si vuole conservare. Un'annotazione che non dice nulla equivale a nessuna. `DELETE /api/v1/executions/{execution}/annotation` la cancella.
- Ogni esecuzione restituita dall'API porta la sua annotazione, e l'elenco la porta su ogni riga. `GET /api/v1/executions?tag=scrap` e `?vote=down` filtrano, e si combinano con gli altri filtri.
- L'annotazione registra chi l'ha lasciata e quando, dalla stessa identità che usa il registro di controllo.
- Annotare richiede l'autorizzazione `execution.annotate`, che hanno gli operator, gli editor e gli admin e non i viewer. I viewer leggono le annotazioni.
- Un'annotazione sparisce quando la sua esecuzione viene eliminata. Il registro di audit conserva `execution.annotated` e `execution.annotation_cleared` con il voto e i tag. Registra che è stata lasciata una nota, e tiene fuori le parole della nota.

## Conservare le esecuzioni concluse

Nell'editor: Impostazioni, Conserva le esecuzioni concluse per (giorni). Tramite l'API: `PATCH /api/v1/settings` con `{"retentionDays": 90}`, che richiede l'autorizzazione `instance.settings` come il resto delle impostazioni.

Per impostazione predefinita ogni esecuzione conclusa viene conservata per sempre, come è sempre stato. Inserisci un numero di giorni e un principale elimina le esecuzioni concluse (riuscite, fallite o annullate) terminate da più tempo di così. Elimina anche i loro dati dei passi, una volta all'ora. 0 lo disattiva di nuovo.

- Un'esecuzione in coda, in corso o in attesa non viene mai toccata. Né un'esecuzione il cui genitore è ancora in corso, perché il genitore chiederà che cosa ha fatto.
- Ogni lotto di al massimo 500 esecuzioni è una transazione a sé. Scrive una riga `execution.pruned` nel registro di audit, con quante ne sono andate e il limite di data. Cambiare l'impostazione scrive `instance.retention`.
- Ogni main esegue il passaggio, e due insieme trovano soltanto meno da fare.
- La pulizia dei blob segue nello stesso passaggio. Viene eseguita una volta all'ora, con la conservazione attiva o no, quindi viene pulita anche un'esecuzione eliminata a mano. Vedi "Blob cleanup" più sotto.

## Limitare una chiave API

Nell'editor: Impostazioni, Richieste API per chiave al minuto. Tramite l'API: `PATCH /api/v1/settings` con `{"apiRateLimit": 120}`, con l'autorizzazione `instance.settings`.

Per impostazione predefinita una chiave può chiamare quanto spesso vuole. Imposta un numero e ogni chiave API fa quel numero di richieste al minuto. Ogni agente collegato via MCP con una chiave ne fa lo stesso numero. Una chiamata oltre il limite riceve `429` con un'intestazione `Retry-After` che dice quanti secondi attendere. Ogni chiave ha il suo conteggio, quindi uno script impazzito non può esaurire quello di un'altra. Le persone collegate all'editor non vi sono soggette.

Il conteggio è quello di ogni processo, perché è ciò che protegge il processo. Con tre principali, una chiave fa fino al triplo di quel numero, distribuito tra loro. Una modifica dell'impostazione raggiunge ogni principale entro cinque secondi. Modificarla scrive `instance.api_rate_limit` nel registro di audit, con il vecchio e il nuovo numero.

Un webhook ha un proprio limite, impostato sul trigger, e un account si blocca dopo ripetute password errate; nessuno dei due cambia.

## Backup e ripristino

```
hotloop-cascade backup /backups/2026-11-20
hotloop-cascade restore /backups/2026-11-20
```

`backup` scrive una nuova directory. Contiene una copia coerente del database SQLite, presa mentre il server è in funzione, con `VACUUM INTO`. Contiene anche il file della chiave che sigilla ogni credenziale salvata, i file dei blob e `manifest.json` con lo SHA-256 di ciascuno. Prende le stesse impostazioni `--database`, `--key-file` e `--blob-dir` del server, dalle stesse variabili d'ambiente. La directory non deve ancora esistere, o deve essere vuota; un backup non si mescola mai con uno vecchio. Senza file della chiave non c'è backup, perché un database senza la sua chiave ha credenziali che nessuno può leggere.

`restore` li rimette a posto, e prima il server va fermato. Controlla ogni file rispetto al manifest prima di scrivere qualsiasi cosa, così un backup danneggiato o incompleto non cambia nulla. Lascia intatto un database, o un file della chiave diverso, già presente. `--replace` dice che intendi sovrascrivere. Avvia poi il server e porterà lo schema aggiornato. Rifiuta un backup fatto da una versione più recente della sua.

PostgreSQL: `backup` scrive la chiave, i blob e il manifest. Stampa il comando `pg_dump --format=custom` che fa la parte del database, perché quel programma è di PostgreSQL e l'immagine di Cascade non lo include. `restore` rimette la chiave e i blob e stampa il comando `pg_restore`. I blob conservati in S3 o Azure non vengono copiati; fai il backup del bucket lì.

Prima di aggiornare a una versione che esegue migrazioni, fanne uno. Le migrazioni vanno solo avanti, quindi tornare alla vecchia immagine richiede il backup.

## Criteri di oscuramento delle esecuzioni

Nell'editor: Impostazioni, Oscuramento crea i criteri. Un flusso di lavoro ne sceglie uno nel pannello laterale dell'editor senza nulla selezionato, sotto Impostazioni del flusso di lavoro.

Il Credential vault tiene già i segreti fuori da tutto ciò che un'esecuzione memorizza. Un criterio di oscuramento copre i dati che non sono una credenziale ma non appartengono alla cronologia delle esecuzioni. Esempi sono un numero di badge, il nome di un operatore o un numero di carta arrivato da un webhook.

Un criterio è un nome e delle regole:

- **fields**: nomi di chiave degli elementi. Una chiave che un criterio nomina ha l'intero valore sostituito con `[redacted]`, a qualsiasi profondità, qualunque sia il tipo del valore. Il confronto ignora maiuscole e minuscole, e `*` e `?` funzionano come caratteri jolly, quindi `*secret*` prende `plant_secret` e `SecretKey`.
- **patterns**: espressioni regolari, nella sintassi RE2 di Go. Ogni corrispondenza all'interno di qualsiasi testo viene sostituita con `[redacted]`. Un pattern che corrisponde al testo vuoto viene rifiutato.
- **steps**: facoltativo. Il criterio copre solo i passi elencati, e vuoto significa tutti i passi.
- **appliesToAll**: facoltativo. Il criterio copre ogni flusso di lavoro, lo nomini o no.

Un flusso di lavoro ne sceglie uno per nome nelle sue impostazioni:

```yaml
settings:
  redaction: Badges
```

Che cosa fa e quando:

- Viene eseguito **quando l'esecuzione finisce**, nella stessa transazione che la segna come conclusa: riuscita, fallita o interrotta. Fino ad allora l'esecuzione ha i suoi dati reali, perché il passaggio successivo ne ha bisogno e un riavvio riprende da essi. Un'esecuzione in attesa ha ancora i suoi dati reali.
- Ripulisce l'output memorizzato di ogni passaggio, il messaggio di errore memorizzato di ogni passaggio, l'errore proprio dell'esecuzione e una risposta di webhook memorizzata. Non tocca il contenuto dei file: un criterio legge dati di elementi, e un file è un riferimento a dei byte.
- Una riesecuzione o un nuovo tentativo a metà di quell'esecuzione parte da ciò che è stato memorizzato, quindi una riesecuzione vede i valori ripuliti. Gli elementi del trigger del workflow sono nell'output del primo passo, e vengono ripuliti anch'essi.
- Legge il workflow com'era in quell'esecuzione. Modificare un workflow, o il criterio, non cambia mai un'esecuzione già finita.
- Un workflow che nomina un criterio che non esiste **fallisce in chiusura**. Le sue esecuzioni non conservano alcun dato degli elementi, come l'impostazione di salvataggio `metadata`. I `problems` del workflow lo dicono. Un criterio mancante non deve mai significare dati conservati che qualcuno voleva ripulire.
- Un criterio che dei flussi di lavoro nominano non può essere eliminato (409), e il suo nome non può cambiare. Le regole sì.

| Chiamata | Che cosa fa |
|---|---|
| `GET /api/v1/redaction-policies` | Tutti i criteri. Chiunque abbia effettuato l'accesso può leggerli, perché chi scrive flussi di lavoro ha bisogno dei nomi. |
| `POST /api/v1/redaction-policies` | Ne crea uno. |
| `PUT /api/v1/redaction-policies/{policy}` | Sostituisce la sua descrizione e le sue regole. |
| `DELETE /api/v1/redaction-policies/{policy}` | Ne elimina uno che nessun flusso di lavoro nomina. |

Creare, modificare ed eliminare un criterio richiede l'autorizzazione di istanza `redaction.manage`, che hanno i proprietari e gli amministratori. Ognuno è nel registro di controllo come `redaction.created`, `redaction.updated` e `redaction.deleted`.

## Insights

Nell'editor: Insights, nella barra superiore. Scegli una finestra, un progetto e un workflow. La pagina mostra i totali, un grafico e una tabella per giorno, e una tabella per workflow.

`GET /api/v1/insights` somma le esecuzioni di una finestra, per giorno e per workflow. Riporta come sono finite e quanto sono durate.

```sh
curl "$CASCADE/api/v1/insights?from=2026-10-10&to=2026-10-14&project=$PROJECT" -H "Authorization: Bearer $KEY"
```

- `from` e `to` sono un orario RFC 3339 o una data (mezzanotte UTC). Senza nessuno dei due, sono gli ultimi sette giorni fino a ora. Il massimo a cui risponde è 366 giorni.
- `project` e `workflow` lo restringono. Senza, conta ogni progetto in cui chi chiama può leggere le esecuzioni, quindi i numeri di ciascuno sono i suoi.
- Un'esecuzione conta nel giorno UTC in cui è stata creata.
- `totals` e ogni riga di `days` e `workflows` portano `total`, `succeeded`, `failed`, `canceled` e `unfinished` (in coda, in corso o in attesa). Portano anche `failureRate`, e il tempo medio e il più lungo di esecuzione in millisecondi sulle esecuzioni che hanno un inizio e una fine.
- `failureRate` è le fallite diviso le riuscite più le fallite. Un'esecuzione annullata non è un fallimento e una non conclusa non ha ancora deciso, quindi nessuna delle due vi rientra. Vale 0 quando nulla è finito in un senso o nell'altro.
- `days` elenca ogni giorno UTC della finestra, con zeri per un giorno in cui non è girato nulla, così un grafico non ha buchi. `workflows` contiene i 50 più impegnati, il più impegnato per primo.

Legge le stesse righe di esecuzione dell'elenco delle esecuzioni. Richiede quindi il permesso `execution.read` e una chiave con quell'ambito.

## Segreti esterni

Nell'editor: Settings, External secrets. Aggiungi un provider e provalo con un percorso della stessa scheda. La scheda mostra anche che aspetto ha il riferimento.

Il campo segreto di una credenziale può puntare a un segreto conservato in HashiCorp Vault o OpenBao. La credenziale allora non contiene alcun segreto. Ruota la password nell'archivio e ogni workflow usa la nuova alla sua esecuzione successiva. Nessuno modifica una credenziale. Una copia del tuo database non contiene mai la password.

Un riferimento ha questo aspetto, in qualsiasi campo segreto di una credenziale:

```
secret://bao/plant/line-3/db#password
```

Quello è il provider di nome `bao`, il segreto a `plant/line-3/db` e la sua chiave `password`. La credenziale memorizza quel testo, sigillato come qualsiasi segreto. Nulla di ciò a cui punta è memorizzato qui. Il valore viene letto quando un'esecuzione apre la credenziale e tenuto in memoria per il tempo di cache del provider. Viene ripulito da tutto ciò che l'esecuzione salva, come una password del Credential vault. Solo i campi segreti accettano riferimenti. Un riferimento digitato in un campo che non è segreto è solo testo.

### Configurare un provider

Un provider è il server, il modo in cui Cascade vi accede e dove può leggere. Un proprietario o un amministratore dell'istanza ne crea, modifica e rimuove uno, con il permesso `secrets.manage`. Serve una persona collegata, non una chiave API.

```sh
curl -X POST $CASCADE/api/v1/secret-providers -H "X-CSRF-Token: ..." -d '{
  "name": "bao",
  "address": "https://bao.plant.example:8200",
  "authMethod": "approle", "roleId": "...", "secretId": "...",
  "allowedPaths": ["plant"]
}'
```

| Campo | Che cosa fa |
|---|---|
| `name` | Da 1 a 40 lettere minuscole, cifre e trattini. È in ogni riferimento, quindi non può cambiare in seguito. |
| `address` | L'URL del server. |
| `mount`, `kvVersion` | Dove è montato il motore KV (`secret` per impostazione predefinita) e se è la versione 1 o 2 (2 per impostazione predefinita). |
| `namespace` | Inviato come `X-Vault-Namespace`, per un namespace del server. |
| `authMethod` | `token` con `token`, oppure `approle` con `roleId` e `secretId`. `authMount` è dove è montato AppRole (`approle` per impostazione predefinita). AppRole accede da sé e di nuovo quando il suo token scade. |
| `caCert` | Una autorità di certificazione PEM di cui fidarsi per il server, quando il suo certificato non è di una di cui il sistema si fida. |
| `allowedPaths` | **Obbligatorio.** Gli unici posti da cui un riferimento può leggere. `plant` consente `plant` e tutto ciò che c'è sotto, e non `plantation`. |
| `projects` | Facoltativo. Gli unici progetti che possono usare il provider. Se vuoto, può ogni progetto. |
| `cacheSeconds` | Per quanto tempo un segreto letto resta in memoria, da 0 a 3600. 30 per impostazione predefinita. 0 legge ogni volta. |

Il modo in cui Cascade accede (il token, o l'id e il segreto AppRole) è sigillato sotto la chiave dell'istanza. Una rotazione della chiave lo riavvolge con tutto il resto, e nessuna chiamata lo mostra mai. Omettilo in una modifica e quello memorizzato resta.

`POST /api/v1/secret-providers/{provider}/test` accede e, con un `path`, lo legge, e dice se ha funzionato. Non restituisce mai un valore. `GET /api/v1/secret-providers` elenca i provider per chiunque abbia effettuato l'accesso, perché chi crea le credenziali ha bisogno dei nomi. Le chiamate sono nel registro di controllo come `secrets.provider_created`, `_updated` e `_deleted`.

### Che cosa non farà

- **Un provider ha bisogno di percorsi consentiti.** Un token per Vault di solito legge molto più di quanto dovrebbe nominare chi modifica le credenziali. L'elenco dei percorsi consentiti impedisce a una credenziale di puntare a qualsiasi segreto raggiunto dal token e a un workflow di mandarlo altrove. Dai al provider i percorsi di cui hanno bisogno le sue credenziali e alla sua policy gli stessi.
- **Un riferimento viene controllato quando la credenziale è salvata**, e di nuovo quando un'esecuzione la usa. Il provider deve esistere, essere aperto al progetto della credenziale e consentire il percorso. Un percorso con una parte vuota, un punto o un `..` viene rifiutato.
- **Un'esecuzione che non può leggere il segreto fallisce e dice perché.** Nomina il provider, il percorso e la chiave, e mai un valore. I motivi sono: nessun provider di quel tipo, un percorso che il provider non consente, nessun segreto lì, nessuna chiave di quel tipo, o il rifiuto del server stesso. Una policy che non consente la lettura dà "permission denied".
- **Eliminare un provider lascia le credenziali come sono.** Quelle che puntano a esso falliscono quando un'esecuzione le apre, dicendo che il provider non c'è più.
- Un valore segreto che inizia davvero con `secret://` non può essere memorizzato come segreto, perché si legge come un riferimento.
- I valori che sono numeri o vero o falso vengono letti come testo. Un valore che è un oggetto intero o una lista viene rifiutato.
## Invio dei log

Nell'editor: Settings, Log streaming (proprietari e amministratori). Ogni destinazione mostra quanto ha inviato, quando ha consegnato l'ultima volta e il suo ultimo errore. Un pulsante invia un evento di prova.

Invia il registro di audit, e una riga per ogni esecuzione che termina, dove il tuo impianto già conserva i suoi log. Cioè un server syslog, o qualsiasi cosa accetti log OTLP su HTTP, come un collector OpenTelemetry, Loki o una piattaforma di log. Gli eventi partono mentre accadono, così un SIEM vede un accesso fallito in pochi secondi. La traccia di audit esiste anche in un posto che un amministratore di questa istanza non può riscrivere.

Una destinazione è un posto. Se ne creano quante ne servono:

```sh
curl -X POST $CASCADE/api/v1/log-destinations -H "X-CSRF-Token: ..." -d '{
  "name": "plant syslog", "kind": "syslog",
  "address": "syslog.plant.example:6514", "network": "tls",
  "caCert": "-----BEGIN CERTIFICATE-----..."
}'
curl -X POST $CASCADE/api/v1/log-destinations -H "X-CSRF-Token: ..." -d '{
  "name": "collector", "kind": "otlp", "endpoint": "https://otel.plant.example/v1/logs",
  "headers": {"Authorization": "Bearer ..."}
}'
```

I proprietari e gli amministratori dell'istanza (`logstream.manage`) creano, modificano e rimuovono le destinazioni. Lo fa una persona collegata, non una chiave API, perché una destinazione è dove va il registro di audit. Le chiamate sono nel registro di audit come `logstream.destination_created`, `_updated` e `_deleted`.

### Che cosa viene inviato

- **Eventi di audit**: ogni riga del registro di audit, con il suo numero di sequenza e il suo hash. Il numero di sequenza e l'hash sono il modo in cui un ricevente individua una ripetizione. L'hash è quello della riga stessa, così la catena si può controllare da ciò che è arrivato. Un accesso fallito o rifiutato è un avviso, tutto il resto una notifica.
- **Eventi di esecuzione**: uno per ogni esecuzione che termina, comunque finisca. Un evento contiene l'id dell'esecuzione, l'id e il nome del workflow, il suo progetto, stato e modalità, e quando è stata creata, avviata e terminata. Contiene anche quanto è durata, e il suo errore e il passo in cui è fallita. Un'esecuzione fallita è un errore, una fermata una notifica, una riuscita informativa. Vengono inviati un paio di secondi dopo la fine dell'esecuzione.
- **Mai dati degli elementi.** Ciò che i passaggi di un'esecuzione hanno visto e prodotto resta nell'esecuzione, dove lo proteggono i criteri di oscuramento. Il registro di controllo non contiene mai un segreto.

`events` sceglie uno o entrambi (`["audit"]`, `["execution"]`, per impostazione predefinita entrambi). `start` dice dove inizia una nuova destinazione: `now`, il valore predefinito, invia ciò che accade dopo la sua creazione, e `beginning` invia prima l'intero registro di audit e ogni esecuzione conclusa.

### Syslog

Un messaggio segue la RFC 5424, come `<priority>1 time host hotloop-cascade pid msgid - {json}`, con l'evento come una riga di JSON. La priorità è la facility per otto più la gravità. Il msgid è l'azione di audit (`workflow.saved`) o lo stato dell'esecuzione.

| Campo | Che cosa fa |
|---|---|
| `address` | `host:port`. |
| `network` | `tcp` (il predefinito), `udp` o `tls`. |
| `framing` | Per `tcp` e `tls`: `octet` (il conteggio degli ottetti della RFC 6587, il predefinito) o `newline`. UDP è un datagramma ciascuno. |
| `facility` | `local0` per impostazione predefinita; qualsiasi nome di facility syslog. |
| `appName` | L'APP-NAME dell'intestazione, `hotloop-cascade` per impostazione predefinita. |
| `caCert`, `serverName` | Per `tls`: l'autorità di cui fidarsi, e il nome per cui il certificato deve essere emesso quando non è l'host. Non esiste alcuna impostazione che salti il controllo. |

### OTLP

I log vanno a `endpoint` come OTLP su HTTP con un corpo JSON. Ogni evento è un record di log il cui corpo è l'evento come JSON. Le sue parti sono attributi (`cascade.event`, `cascade.action`, `cascade.status`, `cascade.project`, `cascade.actor.name` e gli altri), così un ricevente può filtrare senza analizzare. La risorsa dice `service.name=hotloop-cascade`, la sua versione e l'host. Gli `headers` sono inviati con ogni richiesta, per un token o un tenant. Sono sigillati sotto la chiave dell'istanza e riavvolti da una rotazione della chiave, e l'elenco mostra solo i loro nomi. `caCert` e `serverName` funzionano come per syslog.

### Come si comporta la consegna

- **Almeno una volta, in ordine.** Una destinazione ricorda l'ultima riga di audit e l'ultima esecuzione conclusa che ha inviato. Una che è ferma riceve tutto ciò che ha perso quando torna, in ordine. Un riavvio prosegue da dove si era fermato. Se il mittente viene interrotto tra l'invio e l'annotazione, quegli eventi vengono inviati di nuovo, ed è a questo che servono i numeri di sequenza.
- **Una destinazione che fallisce rallenta**, partendo da un secondo e raddoppiando fino a cinque minuti. Il suo stato dice che cosa è andato storto e quando, in `lastError` e `lastErrorAt`. Un successo lo cancella. Nulla viene scartato mentre è ferma, quindi il limite è il registro di audit, non una coda.
- **Un mittente alla volta.** Con più principali, chi detiene il lease di una destinazione vi invia. Gli altri aspettano e subentrano se si ferma.
- **Modificare una destinazione ne mantiene la posizione.** Spostarla a un altro indirizzo non reinvia né salta mai nulla. Le intestazioni lasciate fuori da una modifica vengono conservate, e un oggetto vuoto le cancella. Il nome e il tipo non possono cambiare.
- `POST /api/v1/log-destinations/{destination}/test` invia un evento inventato per lo stesso percorso. Dice se l'evento è arrivato, con il motivo quando non è arrivato. Non sposta nulla.
- `GET /api/v1/log-destinations` mostra lo stato di ciascuna. Comprende quanti eventi ha inviato, l'ultimo numero di sequenza di audit consegnato, quando ha avuto successo l'ultima volta e il suo ultimo errore.

## Dove vivono i dati di grandi dimensioni

Un'esecuzione conserva i file e i grandi payload che porta come blob, a parte dal database. Un PDF scaricato, un fotogramma di una telecamera e un foglio di calcolo ne sono esempi. Per impostazione predefinita stanno sul disco dell'istanza. Imposta `HOTLOOP_CASCADE_BLOB_STORE` per metterli in un bucket S3 o in un contenitore di blob Azure. Il principale può allora essere ricostruito senza portarseli dietro, e più principali condividono un'unica copia.

| Impostazione | Significato |
| --- | --- |
| `HOTLOOP_CASCADE_BLOB_STORE` | `fs` (il predefinito), `s3` oppure `azure`. |
| `HOTLOOP_CASCADE_BLOB_SPOOL_DIR` | Dove un blob attende mentre ne viene calcolato l'hash prima del caricamento. Per impostazione predefinita `blob-spool` nella directory dei dati. |
| `HOTLOOP_CASCADE_BLOB_S3_BUCKET`, `_ACCESS_KEY`, `_SECRET_KEY` | Obbligatori per `s3`. Il segreto legge anche `_SECRET_KEY_FILE`. |
| `HOTLOOP_CASCADE_BLOB_S3_ENDPOINT`, `_REGION` | Si omette l'endpoint per AWS. Lo si imposta per Garage, MinIO o Ceph. |
| `HOTLOOP_CASCADE_BLOB_S3_PATH_STYLE` | `true` o `false`. Lo stile path è il predefinito ogni volta che è impostato un endpoint. |
| `HOTLOOP_CASCADE_BLOB_S3_CA_FILE` | Un bundle di CA per un endpoint con certificato privato. |
| `HOTLOOP_CASCADE_BLOB_S3_PREFIX` | Una cartella dentro il bucket, così un bucket può contenere più di un'istanza. |
| `HOTLOOP_CASCADE_BLOB_AZURE_CONTAINER` | Obbligatorio per `azure`. |
| `HOTLOOP_CASCADE_BLOB_AZURE_CONNECTION_STRING`, oppure `_ACCOUNT` con `_KEY`, oppure `_SAS` | Un modo per accedere. I segreti leggono anche una forma `_FILE`. |
| `HOTLOOP_CASCADE_BLOB_AZURE_ENDPOINT`, `_PREFIX` | Un endpoint per Azurite o un cloud privato, e una cartella dentro il contenitore. |

Sul chart, si impostano tramite `env` e `extraEnv`, con i segreti che arrivano da un Secret di Kubernetes.

- **Indirizzato per contenuto.** Un blob è memorizzato sotto il suo SHA-256 (`sha256/ab/cdef...`), quindi lo stesso file è memorizzato una volta, per quante esecuzioni lo portino. Rimetterlo non fa nulla, anche quando due esecuzioni lo fanno nello stesso momento.
- **Hash prima del caricamento.** I dati vengono letti una volta nel file di spool e ne viene calcolato l'hash. Poi vengono inviati, così la memoria resta piatta per qualsiasi dimensione. Un blob oltre il limite di dimensione viene rifiutato, e un caricamento annullato non lascia nulla nel bucket.
- **Controllato in uscita.** Una lettura viene verificata rispetto al suo hash mentre scorre. Un oggetto corrotto fallisce in modo evidente invece di consegnare dati errati a un'esecuzione.
- **Dimensione.** Un singolo caricamento parte come trasferimento multipart su S3 e a blocchi su Azure, quindi non si applica il consueto limite di 5 GiB per richiesta singola.
- **Pulizia dei blob.** Una volta all'ora un passaggio rimuove i blob a cui non punta nessuna riga. Sono l'output di un passo memorizzato come file perché troppo grande per il database, e gli allegati che portano gli elementi. Un blob viene conservato finché una qualsiasi esecuzione di passo, output parziale, risposta salvata o workflow lo nomina ancora. Può nominarlo direttamente, o tramite un output memorizzato che contiene l'allegato. Un file condiviso da due esecuzioni con output identico resta quindi finché non scompare l'ultima. Vengono esaminati solo i blob scritti l'ultima volta più di 24 ore fa. Mettere byte già memorizzati conta come riscriverli dopo la prima ora. Un file che un passo ha appena memorizzato e non ha ancora registrato non viene quindi mai rimosso. Un passaggio che non può leggere un output memorizzato non rimuove nulla. Scrive una riga `blobs.collected` nel registro di audit con quanti file e byte sono andati. Il passaggio presume che l'archivio dei blob appartenga a una sola istanza, cioè che i worker e il principale di un'installazione lo condividano. Due installazioni puntate allo stesso bucket o cartella si rimuoverebbero a vicenda i file. Dai a ciascuna il suo, e usa `HOTLOOP_CASCADE_BLOB_S3_PREFIX` a questo scopo.
- **Cambiare archivio più tardi.** I blob esistenti restano dove sono stati scritti. Spostali nel nuovo archivio prima di passare, perché un riferimento a un blob che il nuovo archivio non ha è un file mancante.

Questi due backend sono provati con Garage e Azurite nello stack di test, con la stessa suite di conformità dell'archivio su disco. Copre scrittura e lettura, blob vuoti, deduplicazione in concorrenza, corruzione, il limite, id errati, eliminazione, elenco e una scrittura annullata. Copre anche un caricamento in streaming da 192 MiB con un controllo dello heap.

Che cosa significa per voi: un main ricostruito o sostituito trova ogni file che le sue esecuzioni portavano, senza copie.
