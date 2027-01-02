---
title: "Notifiche degli allarmi"
description: "Invia gli allarmi a ntfy, Gotify, Discord, webhook ed email e riconoscili dal telefono con un link firmato e monouso."
---

Nessuno guarda uno schermo alle 03:00, quindi HotLoop chiama la persona che può agire. Quando un allarme viene **attivato**, invia una notifica su ogni canale abilitato la cui soglia di priorità l'allarme raggiunge. La notifica degli allarmi esiste dalla 4.10.0 ed è attiva nel chart Helm dalla 4.23.6 (`HOTLOOP_NOTIFY_ENABLED`). Non parte nulla finché non dai a un canale la sua destinazione. Un'installazione senza nessuno da chiamare non ha nulla da configurare.

## Perché solo l'« attivazione » chiama un telefono

Il motore degli allarmi scatta a ogni transizione ISA-18.2: attivato, rientrato, riconosciuto, messo in pausa e ripreso. Questo pacchetto le ascolta tutte e agisce su una sola. Una chiamata a ogni transizione farebbe vibrare il telefono di un operatore nel momento in cui riconosce il proprio allarme, poi quando rientra e poi quando qualcuno lo mette in pausa. Così le persone imparano a scartare le chiamate senza leggerle, come un allarme che oscilla le abitua a ignorare gli allarmi. L'attivazione è l'unico evento che richiede una persona lontana da uno schermo, quindi è l'unico che chiama.

L'altra chiamata è un'escalation. Nessuno ha riconosciuto l'allarme e la policy dice di avvisare la persona successiva, così lo stesso allarme raggiunge qualcun altro. Vedi « Escalation ».

Un caso che sembra una ripresa è in realtà un'attivazione. Se la condizione compare mentre un allarme è in pausa, nessuno è stato avvisato. Quando la pausa finisce, per timeout o a mano, il motore registra la ripresa e poi un'attivazione, e l'attivazione chiama. Un allarme che era attivo quando è stato messo in pausa, e lo è ancora, torna non riconosciuto senza una seconda chiamata. Ha già chiamato la prima volta.

## Sei canali che chiamano un telefono, senza SDK di fornitori e senza account a pagamento

I canali forniti sono sei, e questa è tutta la lista. Vedi « Notifiche » nella [roadmap di HotLoop](/it/roadmap/) per ciò che non facciamo e perché. Nessuno richiede un SDK di fornitore o un account a pagamento. Le integrazioni cloud sono connessioni in uscita facoltative che un operatore configura, e l'applicazione non ne ha mai bisogno per funzionare.

- **ntfy**: una notifica push su un telefono con un pulsante **Riconosci** che riconosce l'allarme direttamente in HotLoop. È gratuito, e il server può girare sulla rete dell'impianto senza alcun internet. Vedi « Configura le notifiche ntfy con un pulsante Riconosci ».
- **Gotify**: un push gratuito e self-hosted che funziona senza internet. Non ha pulsanti né app per iPhone, quindi chiama e non prende risposta. Vedi « Configura le notifiche Gotify in un impianto senza internet ».
- **SMS**: un SMS tramite il tuo sistema telefonico EmberNET (Rung). Ogni numero in elenco riceve un breve testo con priorità, nome, messaggio e sorgente dell'allarme. Non ha pulsanti, quindi chiama soltanto. Vedi « Invia SMS di allarme tramite il sistema telefonico che usi già ».
- **Webhook Discord**: un embed in un canale Discord, colorato per priorità, con tag, valore, limite, area e linea. Incolli un URL e funziona, e gli allarmi Critical possono menzionare un ruolo. Non ha pulsanti. Vedi « Discord chiama un canale e prende le pressioni di Riconosci e Metti in pausa ».
- **Bot Discord**: lo stesso messaggio con i pulsanti **Riconosci** e **Metti in pausa** che agiscono sull'allarme e registrano chi li ha premuti. Le pressioni tornano su una connessione che HotLoop apre verso Discord, quindi l'impianto non ha bisogno di alcun indirizzo pubblico. Vedi « Discord chiama un canale e prende le pressioni di Riconosci e Metti in pausa ».
- **Webhook**: un POST del corpo JSON proprio di HotLoop verso un URL configurato. I campi sono `alarmId`, `name`, `priority`, `priorityLabel`, `message`, `deviceId`, `tagName`, `raisedAt` e `event`. Il campo `event` vale `raised`, oppure `escalated` per un'escalation. Funziona con qualunque cosa accetti il JSON che gli mandi, come un tuo script dietro un piccolo listener HTTP, Node-RED o un trigger « qualsiasi webhook » in uno strumento di workflow. Puntato a un topic ntfy chiama con il JSON grezzo come testo, quindi usa invece il canale ntfy. Un riepilogo (vedi « Limiti di frequenza e riepiloghi ») ha `event` impostato a `summary` e un elenco `alarms` che nomina ogni allarme che contiene.

Il webhook non si adatta ai servizi che vogliono il corpo nella loro forma. Discord risponde 400 perché mancano `content` ed `embeds`. Slack, Teams e Google Chat vogliono il loro campo di testo. Pushover vuole i campi `token`, `user` e `message`, e l'Events API di PagerDuty vuole un `routing_key`, un `event_action` e un `payload`. Per Discord usa i canali Discord, che costruiscono il corpo che Discord si aspetta.

- **Email via SMTP**: inviata attraverso il relay che già usi, che sia un server di posta aziendale, l'endpoint SMTP di un provider o un relay self-hosted. Non richiede chiave API né libreria di fornitori, solo un messaggio in testo semplice che HotLoop costruisce da sé. Molti telefoni mostrano l'email come push per conto proprio. Molti strumenti di reperibilità accettano anche un indirizzo di gateway email-SMS come contatto, quindi questo solo canale copre la maggior parte del « chiamare un telefono » senza comprare nulla.

## Dove vanno gli allarmi: Impostazioni

Ogni canale è attivo per impostazione predefinita e resta inerte finché non ha un posto dove inviare. Un canale abilitato senza destinazione non impedisce mai l'avvio di HotLoop: aspetta e lo dice. Un admin dà a ogni canale la sua destinazione in Impostazioni, « Dove vanno allarmi e letture »:

- l'URL del webhook
- il relay email e i destinatari
- il server e il topic ntfy
- il server e il token Gotify
- l'URL del webhook Discord
- il token e il canale del bot Discord
- il broker e il gruppo Sparkplug del publisher edge

Ogni canale mostra cosa sta facendo (invio, attesa di una destinazione, disattivato) e cosa gli manca.

- I canali di allarme si applicano nel momento in cui l'impostazione viene salvata: il dispatcher viene ricostruito sul posto, ciò che i vecchi canali trattenevano parte per primo, e la connessione del bot Discord viene chiusa prima che se ne apra una nuova. **Invia un test** (`POST /api/notify/test`) raggiunge poi il canale appena salvato.
- Il publisher edge possiede un file di coda e un nodo Sparkplug, quindi la sua destinazione viene letta all'avvio di HotLoop. La schermata dice "Saved, applies when HotLoop restarts".
- Ciò che è salvato lì prevale sul chart o sull'ambiente, che servono solo a inizializzarlo. Un valore lasciato vuoto mantiene ciò che è memorizzato; Cancella lo rimuove. Un segreto (un URL di webhook, un topic ntfy, un token, una password) non viene più mostrato, solo se è impostato, ed è sigillato nel database quando HotLoop ha una chiave segreta.
- Una destinazione viene controllata come l'ambiente all'avvio, prima che venga memorizzato qualcosa, e una sbagliata viene rifiutata dicendo cosa non va (mai il valore).
- Un interruttore per canale lo spegne del tutto: spento significa nessun canale, nessun invio.
- `GET /api/destinations` e `PUT /api/destinations/{kind}` sono le route; il PUT richiede `settings.write`. Vedi [l'API HTTP](/it/iot/api/).

## Tieni l'URL del webhook fuori da ogni log

Per molti ricevitori l'URL è la password. Discord mette il token nel percorso (`/api/webhooks/{id}/{token}`), ntfy lo prende come `?auth=`, e Google Chat come `?key=` e `?token=`. Chiunque abbia l'URL può scrivere nel tuo canale. Quando un invio fallisce, quindi, l'errore nomina lo schema e l'host e nient'altro:

```
webhook request to https://discord.com failed: context deadline exceeded
webhook https://ntfy.example.com returned 401 Unauthorized
```

Lo stesso testo compare nel log, nell'evento di audit e nella risposta di `POST /api/notify/test`. L'host basta a dire quale ricevitore si è rotto, e percorso e query non lasciano mai il processo. Anche un URL che fallisce la validazione all'avvio non viene ripetuto in quell'errore. Per vedere l'URL, leggi `HOTLOOP_NOTIFY_WEBHOOK_URL` dove l'hai impostato.

## Configura le notifiche ntfy con un pulsante Riconosci

[ntfy](https://ntfy.sh) è un server push publish/subscribe. HotLoop pubblica ogni allarme su un topic, e l'app ntfy sul telefono vi si iscrive.

1. Avvia un server, oppure usa ntfy.sh. Su una rete d'impianto, avvia il tuo (`binwiederhier/ntfy`, un solo container) e bloccalo. Imposta `auth-default-access: deny-all`, crea per HotLoop un utente che possa scrivere sul topic, e un utente per persona che possa leggerlo. Su ntfy.sh, o su qualsiasi server raggiungibile da chiunque, **il nome del topic è la password**, perché chiunque lo indovini legge i tuoi allarmi. Fallo lungo e casuale.
2. Dai a HotLoop un token di accesso (`ntfy token add hotloop`) oppure un nome utente e una password per quell'utente.
3. Imposta `HOTLOOP_PUBLIC_URL` all'indirizzo con cui un telefono raggiunge HotLoop, per esempio `https://hotloop.plant.example`. Senza di esso la notifica arriva comunque, ma senza pulsante Riconosci e senza apertura al tocco, perché il telefono non ha dove inviare né l'uno né l'altro.
4. Configuralo e riavvia:

```
HOTLOOP_NOTIFY_ENABLED=true
HOTLOOP_NOTIFY_NTFY_ENABLED=true
HOTLOOP_NOTIFY_NTFY_URL=https://ntfy.plant.example
HOTLOOP_NOTIFY_NTFY_TOPIC=boiler-house-alarms
HOTLOOP_NOTIFY_NTFY_TOKEN=tk_...
HOTLOOP_PUBLIC_URL=https://hotloop.plant.example
```

5. `POST /api/notify/test` invia una notifica di prova. Non ha il pulsante Riconosci, perché dietro non c'è alcun allarme da riconoscere.

L'URL è quello del solo server. Il topic va nella sua impostazione e mai nell'URL. Così HotLoop sa quale parte è il segreto, che resta fuori da ogni errore, riga di log ed evento di audit.

Che cosa arriva:

| <span class="sr-only">Dettagli</span> | <span class="sr-only">Dettagli</span> |
|---|---|
| Titolo | Il nome dell'allarme |
| Corpo | Il messaggio dell'allarme, la sua priorità, l'origine (`device/tag`) e quando è stato attivato |
| Priorità | Critica 5 (max: su Android può superare Non disturbare, se lo consenti), Alta 4, Media 3, Bassa 2 |
| Etichette | Un'emoji per gravità e la priorità a parole, così l'elenco sul telefono si scorre a colpo d'occhio |
| Tocco | Apre l'elenco allarmi di HotLoop, quando `HOTLOOP_PUBLIC_URL` è impostato |
| Pulsante | **Riconosci**, quando `HOTLOOP_PUBLIC_URL` è impostato. Vedi "Link di riconoscimento" |

### iPhone e ntfy in un impianto senza internet

Android funziona senza alcun internet. L'app ntfy mantiene una propria connessione al tuo server e riceve ogni messaggio all'istante sul Wi-Fi dell'impianto.

Gli iPhone richiedono un passaggio in più. Apple lascia passare un push solo dai propri server (APNs), e solo ntfy.sh sa parlare con APNs. Configura un server self-hosted con `upstream-base-url: https://ntfy.sh`. Esso inoltra a ntfy.sh una richiesta di poll senza contenuto del messaggio, solo « è arrivato qualcosa su questo topic ». ntfy.sh sveglia il telefono. Il telefono preleva il messaggio dal tuo server. In un impianto senza internet, gli iPhone vedono i messaggi ntfy self-hosted quando l'app viene aperta. Le tue persone portano iPhone in un impianto isolato dalla rete? Chiama via email attraverso un relay, oppure tramite Discord se l'impianto lo raggiunge. Gotify non ha alcuna app per iPhone.

Il pulsante Riconosci è una richiesta dal telefono a `HOTLOOP_PUBLIC_URL`. Il telefono ha bisogno di una strada verso quell'indirizzo, sul Wi-Fi dell'impianto o tramite la tua VPN. Funziona allo stesso modo su entrambe le piattaforme.

## Configura le notifiche Gotify in un impianto senza internet

[Gotify](https://gotify.net) è un piccolo server push self-hosted con un'app Android. Non richiede internet né alcun account da nessuna parte.

1. Avvia `gotify/server` e accedi alla sua interfaccia web.
2. In **Apps**, crea un'applicazione chiamata HotLoop. Copia il suo token.
3. Configuralo e riavvia:

```
HOTLOOP_NOTIFY_ENABLED=true
HOTLOOP_NOTIFY_GOTIFY_ENABLED=true
HOTLOOP_NOTIFY_GOTIFY_URL=https://gotify.plant.example
HOTLOOP_NOTIFY_GOTIFY_TOKEN=A...
HOTLOOP_PUBLIC_URL=https://hotloop.plant.example
```

Il token va nell'header `X-Gotify-Key`. Non va mai nell'URL come `?token=`, dove finirebbe nel log di accesso di ogni proxy.

Le priorità corrispondono a ciò che l'app Android ne fa. Critical 10 e High 8 hanno importanza alta, con suono e finestra di avviso. Medium 5 è una notifica normale con suono, e Low 2 è silenziosa. Il messaggio è in Markdown, con il nome dell'allarme in grassetto e i dettagli in elenco. Il testo dell'allarme è sottoposto a escape, quindi un nome con un asterisco si legge com'è. Toccarlo apre l'elenco allarmi di HotLoop quando `HOTLOOP_PUBLIC_URL` è impostata.

**Riconosci in HotLoop.** Le notifiche Gotify non hanno pulsanti di azione, e non ne simuliamo uno con un link che riconosce su un semplice GET. Le anteprime dei link e gli scanner di sicurezza aprono i link da soli. Un robot non deve mai riconoscere un allarme. Gotify non ha inoltre **alcuna app per iPhone**.

## Invia SMS di allarme tramite il sistema telefonico che usi già

HotLoop invia un SMS tramite Rung, il sistema telefonico che usi già, e non parla mai con un operatore da solo. In **Impostazioni > Dove vanno allarmi e letture**, apri **SMS** e inserisci tre cose:

- **Endpoint del sistema telefonico**: l'endpoint SMS del tuo Rung. Su EmberNET un pod non ha DNS per i nomi Flux, quindi HotLoop avvia il tunnel Flux di EmberNET accanto all'app (il sidecar Flux del chart, attivo per impostazione predefinita, avviato quando lo Store ha creato l'identità Flux della release). Un'installazione senza l'identità parte e gira come sempre, senza tunnel e senza SMS.
- **Token**: il token che Rung ha emesso per questa installazione. È un segreto e non viene più mostrato.
- **Numeri di telefono**: separati da virgole, Stati Uniti o Canada, scritti in qualsiasi modo (`216-555-0100`, `+1 216 555 0100`).

Ogni allarme alla priorità del canale o sopra (High per impostazione predefinita) diventa un SMS a ogni numero. Un esempio è `Critical: Battery voltage very low, Battery at 41.20 V, below 42 V (shunt/battery_voltage)`. Un SMS viene tagliato a 450 caratteri, e un riepilogo nomina i primi tre allarmi e conta gli altri. Un numero che Rung rifiuta non blocca gli altri. L'errore dice quanti sono falliti e mai quale numero. Il chart accetta le stesse impostazioni sotto `notify.sms` (`url`, `token` o `existingSecret`, `to`, `minPriority`). L'ambiente le accetta come `HOTLOOP_NOTIFY_SMS_URL`, `_TOKEN`, `_TO`, `_MIN_PRIORITY` e `_ENABLED`.

## Discord chiama un canale e prende le pressioni di Riconosci e Metti in pausa

Discord si presenta in due modi. Il webhook è un cercapersone: incolli un URL e gli allarmi arrivano in un canale. Il bot è a doppio senso e invia gli stessi messaggi più i pulsanti **Riconosci** e **Metti in pausa**, e la traccia di controllo dice quale persona li ha premuti. Entrambi richiedono che l'impianto raggiunga Discord via internet, cioè HTTPS in uscita verso `discord.com` e, per il bot, un WebSocket verso `*.discord.gg`. Nessuno dei due richiede che Discord raggiunga l'impianto.

### Cosa arriva nel canale Discord

| <span class="sr-only">Dettagli</span> | <span class="sr-only">Dettagli</span> |
|---|---|
| Testo | `[Critical] Boiler Trip`, ciò che mostra la notifica push di un telefono. Su un allarme critico, la menzione del ruolo configurato davanti |
| Titolo dell'embed | Lo stesso, con un link all'elenco allarmi di HotLoop quando `HOTLOOP_PUBLIC_URL` è impostato |
| Colore | Critica rosso, alta arancione, media giallo, bassa blu |
| Descrizione | Il messaggio dell'allarme |
| Campi | Tag (`device/tag`), Valore (la lettura che l'ha attivato), Limite (`hi 90`, dalla definizione), Area / Linea (dal dispositivo), Attivato (nel fuso orario di ciascun lettore) |
| Piè di pagina | `HotLoop | <HOTLOOP_PLANT_NAME>`, così un server con più impianti può distinguerli (solo `HotLoop` quando il nome dell'impianto non è impostato) |
| Pulsanti (solo bot) | Riconosci, Sospendi 1 h, Apri in HotLoop |

Un'ondata diventa un riepilogo, come su ogni altro canale. I primi cinque partono. Un messaggio elenca poi il resto, con il conteggio degli altri così il numero non viene mai tagliato.

Discord rifiuta un messaggio troppo lungo: 2000 caratteri di testo, 256 di titolo, 4096 di descrizione, 25 campi e 6000 in tutto. Un messaggio rifiutato è una chiamata mai partita. HotLoop quindi taglia per farlo stare, su un confine di carattere, e segna il taglio con `...`.

### Nessuno viene menzionato per sbaglio

Ogni messaggio parte con `allowed_mentions: {"parse": []}`. Senza, Discord avvisa chiunque il testo menzioni, e un allarme che qualcuno avesse chiamato « @everyone tank overflow » sveglierebbe l'intero server. Con, nulla nel testo avvisa nessuno. L'unica eccezione è il ruolo che configuri per Critical (`..._CRITICAL_ROLE`). È l'unica menzione permessa, e solo su un allarme Critical o un riepilogo che ne contiene uno. Una notifica di prova non avvisa mai. Anche il testo dell'allarme è sottoposto a escape Markdown. Un nome con `*` si legge com'è, e un `<@&role>` in un nome viene mostrato e mai usato.

Perché la menzione funzioni, il ruolo deve essere menzionabile. Nelle impostazioni dei ruoli del server, attiva **Allow anyone to @mention this role**. Oppure dai al bot il permesso **Mention @everyone, @here, and All Roles**.

### Limiti di frequenza e ban di Discord

Discord risponde « troppo veloce » con un 429 e dice quanto aspettare. Dà il tempo nel corpo (`retry_after`, al millisecondo) e in `X-RateLimit-Reset-After`. HotLoop attende quel tempo prima di riprovare, dentro i soliti tre tentativi e 30 secondi (vedi « Nuovi tentativi »). Quando Discord dice che il budget è esaurito prima di rifiutare (`X-RateLimit-Remaining: 0`), l'invio successivo attende il reset e non attira mai un 429.

Discord banna l'indirizzo di tutto ciò che accumula 10.000 richieste rifiutate (401, 403, 429) in dieci minuti. Il ban si porta via ogni integrazione Discord su quell'indirizzo. Quando Discord risponde **401, 403 o 404**, HotLoop quindi **disattiva quel canale** dopo quella sola richiesta. Quelle risposte significano un webhook sbagliato o cancellato, un token del bot errato o un canale che il bot non vede. HotLoop lo registra una volta. Ogni allarme successivo viene rifiutato senza richiesta e registrato nell'audit come non inviato, così « qualcuno è stato avvisato » ha ancora una risposta. Il canale compare in `GET /api/diagnostics` sotto `notify.channels`, con il motivo e l'ora:

```json
{"channel": "discord-webhook", "broken": true,
 "reason": "discord webhook https://discord.com returned 404 Not Found: Unknown Webhook (Discord error 10015)",
 "since": "2026-09-27T03:00:01Z"}
```

Correggi l'impostazione e riavvia HotLoop. Un 500 o nessuna risposta non disattiva nulla, e HotLoop li ritenta come per ogni altro canale.

### Configura il webhook Discord

1. In Discord, apri le impostazioni del canale (l'ingranaggio), poi **Integrazioni**, **Webhook**, **Nuovo webhook**. Chiamalo HotLoop e scegli **Copia URL webhook**.
2. Facoltativo: scegli un ruolo da menzionare su Critical. Attiva la **Modalità sviluppatore** (Impostazioni utente, Avanzate), poi clic destro sul ruolo in Impostazioni server, Ruoli, e scegli **Copia ID ruolo**. È un numero, non un nome.
3. Configuralo e riavvia:

```
HOTLOOP_NOTIFY_ENABLED=true
HOTLOOP_NOTIFY_DISCORD_WEBHOOK_ENABLED=true
HOTLOOP_NOTIFY_DISCORD_WEBHOOK_URL=https://discord.com/api/webhooks/1234.../AbCd...
HOTLOOP_NOTIFY_DISCORD_WEBHOOK_CRITICAL_ROLE=123456789012345678
HOTLOOP_PUBLIC_URL=https://hotloop.plant.example
```

4. `POST /api/notify/test` invia un messaggio di prova.

**L'intero URL è la password.** Chiunque lo possieda può scrivere nel tuo canale come il webhook. HotLoop non lo stampa mai, quindi resta fuori dal log, da ogni errore, da ogni evento di audit e da ogni risposta API. Un URL che fallisce la validazione all'avvio non viene ripetuto nemmeno in quell'errore. Nel chart Helm va in un Secret. Se trapela, elimina il webhook in Discord e creane uno nuovo.

Un webhook non può portare un pulsante che faccia qualcosa, quindi non ha Riconosci. Il titolo rimanda all'elenco allarmi in HotLoop. Per i pulsanti usa il bot.

### Configura il bot Discord per i pulsanti Riconosci e Metti in pausa

1. Vai al [portale sviluppatori Discord](https://discord.com/developers/applications), scegli **New Application** e chiamala HotLoop. L'**Application ID** nella pagina General Information è ciò che serve al link di invito.
2. Nella scheda **Bot**, scegli **Reset Token** e copialo, perché Discord lo mostra una volta sola. È `HOTLOOP_NOTIFY_DISCORD_BOT_TOKEN`. Sulla stessa pagina disattiva **Public Bot**, così solo tu puoi aggiungerlo a un server, e lascia disattivati tutti e tre i **Privileged Gateway Intents**. HotLoop non chiede a Discord alcun evento (intents 0), e le pressioni dei pulsanti arrivano comunque.
3. Invitalo nel tuo server con il minimo che gli serve: View Channels, Send Messages ed Embed Links (permessi `19456`), e nessuno scope oltre a `bot`:

```
https://discord.com/oauth2/authorize?client_id=<APPLICATION ID>&scope=bot&permissions=19456
```

   Aggiungi **Mention @everyone, @here, and All Roles** (`permissions=150528`) quando il ruolo Critical non è menzionabile e preferisci lasciarlo così. Modificare il proprio messaggio dopo una pressione non richiede alcun permesso, perché passa attraverso la pressione stessa.
4. Copia l'id del canale. Con la Modalità sviluppatore attiva, clic destro sul canale e scegli **Copy Channel ID**. Se il canale è privato, aggiungi il ruolo del bot.
5. Nomina i ruoli che possono premere i pulsanti. Crea un ruolo, diciamo « Alarm ack », dallo alle persone che possono riconoscere da Discord e copia il suo id. La messa in pausa toglie un allarme dall'elenco per un'ora, quindi ha una sua impostazione. Può essere lo stesso ruolo o uno più stretto.
6. Configuralo e riavvia:

```
HOTLOOP_NOTIFY_ENABLED=true
HOTLOOP_NOTIFY_DISCORD_BOT_ENABLED=true
HOTLOOP_NOTIFY_DISCORD_BOT_TOKEN=MTIz...
HOTLOOP_NOTIFY_DISCORD_BOT_CHANNEL=223456789012345678
HOTLOOP_NOTIFY_DISCORD_BOT_ACK_ROLES=323456789012345678
HOTLOOP_NOTIFY_DISCORD_BOT_SHELVE_ROLES=423456789012345678
HOTLOOP_NOTIFY_DISCORD_BOT_CRITICAL_ROLE=323456789012345678
HOTLOOP_PUBLIC_URL=https://hotloop.plant.example
```

7. Il log dice `connected to the Discord Gateway; Discord buttons work`, e `GET /api/diagnostics` mostra `"gateway": {"connected": true}` sotto il canale `discord`. `POST /api/notify/test` pubblica un messaggio di prova senza pulsanti, perché dietro non c'è alcun allarme.

**Finché non imposti i ruoli, nessuno può premere nulla.** Con `HOTLOOP_NOTIFY_DISCORD_BOT_ACK_ROLES` o `_SHELVE_ROLES` vuoti, ogni pressione di quel pulsante viene rifiutata. La persona che preme scopre quale impostazione è vuota, e HotLoop lo dice all'avvio:

```
WARN NOBODY can acknowledge alarms from Discord, because HOTLOOP_NOTIFY_DISCORD_BOT_ACK_ROLES is empty...
```

Un pulsante che chiunque nel server può premere non è un'impostazione predefinita da fornire, perché i server raccolgono persone.

**Chi ha premuto.** Un riconoscimento da Discord viene registrato sotto `discord:<username>#<user id>`, con la nota « acknowledged from Discord by alice (1010...) ». Usa l'id perché un nome utente Discord può cambiare e l'id no. Per registrarlo invece sotto l'utente HotLoop, associali: `HOTLOOP_NOTIFY_DISCORD_BOT_USERS=101010101010101010=alice,202020202020202020=bob`. L'associazione nomina solo l'attore. Non controlla i permessi dell'utente HotLoop, perché è il ruolo Discord a decidere chi può premere.

**Metti in pausa** mette in pausa per `HOTLOOP_NOTIFY_DISCORD_BOT_SHELVE`, un'ora per impostazione predefinita e 24 ore al massimo, come ogni messa in pausa. È un tempo fisso e non un menu. Alle 03:00 un pulsante che fa una cosa nota vale più di un menu a tendina. Rifiuta un allarme tornato alla normalità, perché metterlo in pausa nasconderebbe il prossimo scatto. Rifiuta anche uno già in pausa.

Dopo una pressione, il messaggio dice chi ha fatto cosa e quando, ed entrambi i pulsanti diventano grigi. La persona successiva che apre il canale vede che è gestito. Una pressione rifiutata riceve risposta solo dalla persona che ha premuto, con il motivo. HotLoop la registra anche nel registro di sistema.

### Come viene autorizzata la pressione di un pulsante

Una pressione usa lo stesso meccanismo del link Riconosci di ntfy (vedi « Link di riconoscimento »), più la parola di Discord su chi ha premuto:

- **Il pulsante è firmato.** Ogni pulsante porta un token firmato con lo stesso segreto dei link di riconoscimento, per quell'azione, su quell'allarme, attivato in quel momento. L'azione (riconoscere o mettere in pausa) è firmata dentro, quindi una non può essere riprodotta come l'altra. Discord permette 100 caratteri di dati per pulsante e un id di allarme può arrivare a 64, quindi questa è una forma compatta della stessa dichiarazione: 8 byte di ora di attivazione, 4 di scadenza e un HMAC a 96 bit. Falsificarne uno significa indovinare 96 bit, una pressione Discord per tentativo, da dentro il server con il ruolo giusto.
- **La persona ha un ruolo che hai nominato.** Discord dice al bot i ruoli di chi preme insieme alla pressione, sulla connessione autenticata del bot. Chi può assegnare ruoli nel tuo server può assegnare questo, quindi trattali come il permesso che sono.
- **L'occorrenza è ancora attuale.** Il motore verifica, sotto il proprio lock, che l'attivazione corrente dell'allarme sia quella del pulsante, così il messaggio di ieri non può riconoscere lo scatto di oggi.
- **Una volta.** La prima azione su un'occorrenza da qualsiasi notifica, ntfy o Discord, viene registrata e ogni successiva viene rifiutata. Quando due persone premono insieme, una vince e l'altra viene avvisata.
- **A scadenza.** Dopo `HOTLOOP_NOTIFY_ACK_TTL` (12 ore) i pulsanti smettono di funzionare, quindi agisci in HotLoop.

Il token del bot è una credenziale per l'intero bot. HotLoop non lo registra mai nel log e non lo mette mai in un errore o in una risposta API. Nel chart Helm va in un Secret. Lo stesso vale per il token di interazione di ogni pressione, che Discord dà al bot per quindici minuti per rispondere. Se il token del bot trapela, reimpostalo nel portale sviluppatori.

### La connessione Discord Gateway che porta le pressioni

Le pressioni arrivano dal Discord Gateway, un WebSocket che HotLoop apre verso Discord e tiene aperto. Il client è quello di HotLoop, su [gorilla/websocket](https://github.com/gorilla/websocket) (v1.5.3, fissata). Era già nel grafo delle dipendenze di questo modulo, è piccola ed è la libreria WebSocket più usata in Go. Abbiamo evitato una libreria Discord come discordgo, perché un intero SDK Discord è molto più dell'unico evento che ci serve. Questo progetto non porta SDK di fornitori. Il client fa questo:

- Si identifica con intents 0, quindi Discord non gli manda altro che pressioni.
- Invia il battito all'intervallo che Discord indica e risponde subito a una richiesta di battito. Un battito non riconosciuto conta come connessione morta.
- Riprende la sessione dopo una caduta, un Reconnect (op 7) o una Invalid Session riprendibile (op 9). Una pressione fatta durante la riconnessione viene riprodotta e mai persa. Una sessione che non può essere ripresa attende da uno a cinque secondi e ne avvia una nuova.
- Non si identifica più di una volta ogni cinque secondi. Quando Discord dice che gli avvii di sessione del giorno sono esauriti, attende il reset.
- Si riconnette con un backoff che raddoppia da un secondo a un minuto.
- Si ferma definitivamente su un token rifiutato o su intents rifiutati, disattiva il canale e lo mostra in `/api/diagnostics`. Non si riconnette mai all'infinito.

Discord dà al bot tre secondi per rispondere a una pressione. HotLoop risponde prima « ricevuto » (un aggiornamento differito) e poi fa il lavoro. Quella risposta impedisce anche che due repliche HotLoop agiscano entrambe su una pressione. Entrambe la ricevono, Discord prende la prima risposta e rifiuta la seconda, e la replica rifiutata si ferma. Avviato come helper MCP (`--mcp-stdio`), HotLoop non apre alcuna connessione Gateway, e quella vera gestisce le pressioni.

## Limiti di frequenza e riepiloghi: un'ondata non seppellisce l'unico allarme che conta

Un calo di tensione o il riavvio di un PLC fa scattare quaranta allarmi in un secondo. Un invio per allarme fa bannare l'IP di un webhook Discord e fa scattare il limite per IP di ntfy. Seppellisce anche l'unico allarme che conta sotto trentanove che non contano. Perciò ogni canale ha un budget, un secchio di token. Un'ondata parte subito, poi uno in più a ogni ricarica.

| Canale | Raffica predefinita | Poi uno ogni |
|---|---|---|
| ntfy | 10 | 5 s (sotto il limite di ntfy.sh di 60, poi uno ogni 5 s, per IP) |
| Gotify | 10 | 5 s |
| Messaggio di testo | 5 | 30 s (un riepilogo sostituisce una raffica) |
| Webhook | 10 | 5 s |
| SMTP | 5 | 12 s |
| Webhook Discord | 5 | 2 s (Discord concede a un webhook circa 5 richieste ogni 2 s, e a un canale 30 messaggi al minuto) |
| Bot Discord | 5 | 2 s |

Cambiali per canale con `HOTLOOP_NOTIFY_<CHANNEL>_BURST` e `HOTLOOP_NOTIFY_<CHANNEL>_REFILL` (`WEBHOOK`, `SMTP`, `NTFY`, `GOTIFY`, `DISCORD_WEBHOOK`, `DISCORD_BOT`).

Ciò che il budget consente parte da solo, subito. HotLoop trattiene il resto, e quando l'invio successivo è dovuto tutto ciò che è trattenuto parte in **un solo** riepilogo:

```
7 more alarms raised in the last 12 s:
- [High] Line 3 Stopped
- [Critical] Boiler Trip
...
```

Nessun allarme viene scartato. Il riepilogo li nomina tutti, fino a 25, e conta il resto (« ...e altri 13 »). È grave quanto il peggiore allarme che contiene. L'evento di audit corrispondente elenca ogni id di allarme che rappresentava. Non ha pulsante Riconosci, perché non esiste un singolo allarme che possa riconoscere. Se è stato trattenuto un solo allarme, parte com'è, pulsante compreso. Una volta che gli allarmi vengono trattenuti, i nuovi si uniscono al lotto anche quando il budget è tornato. Un riepilogo non arriva mai dopo un allarme attivato più tardi di tutto ciò che contiene. Allo spegnimento, ciò che è ancora trattenuto parte subito, oltre il budget. Un invio di troppo vale più di allarmi di cui nessuno sa nulla.

Il budget è per canale, quindi un'ondata che mette in coda il relay SMTP non blocca ntfy. La soglia di ogni canale vale ancora. Un allarme Low non finisce mai nel riepilogo di un canale impostato su High e sopra.

## I nuovi tentativi finiscono entro 30 secondi e segnalano il fallimento

Un invio che riceve un 429, un 5xx o nessuna risposta (rifiutato, azzerato, scaduto) viene ritentato. Ha fino a tre tentativi, tutti entro 30 secondi dal primo. Il ricevitore può dire quanto attendere (`Retry-After`, in secondi o come data). HotLoop attende esattamente quel tempo. Altrimenti attende un secondo, poi due. HotLoop non attende un ricevitore che chiede più dei 30 secondi rimasti. Segnala subito il fallimento e dice perché. Dopo 30 secondi, una chiamata che non è partita viene segnalata come fallita nel log e nella traccia di controllo. È meglio che ritentare in silenzio per minuti mentre l'allarme resta lì.

Ogni altro 4xx (un token sbagliato, un topic su cui l'utente non può scrivere, una richiesta malformata) non viene mai ritentato. Dà la stessa risposta ogni volta finché qualcuno non corregge la configurazione. Discord banna anche un IP che continua a inviare richieste già rifiutate.

`POST /api/notify/test` fa esattamente un tentativo per canale. Un test chiede cosa fa il canale adesso, e un nuovo tentativo farebbe sembrare sano un ricevitore instabile.

## Link di riconoscimento

Il pulsante Riconosci su una notifica ntfy è una richiesta `POST /api/notify/ack/{token}` su `HOTLOOP_PUBLIC_URL`. La persona che lo preme alle 03:00 non è connessa a nulla, quindi **il token è l'intera autorizzazione**. Funziona perché il token è infalsificabile, stretto, monouso e di breve durata, e HotLoop impone ciascuno di questi punti:

- **Infalsificabile.** Il token è una dichiarazione (quale allarme, quando è stato attivato, quale canale, quando scade il link) più un HMAC-SHA256 di essa con un segreto del server. Cambia un byte, o firma con un'altra chiave, e viene rifiutato. Il segreto è `HOTLOOP_NOTIFY_ACK_SECRET` se lo imposti (almeno 32 caratteri; `openssl rand -hex 32`). Altrimenti HotLoop genera 32 byte casuali la prima volta che gli servono e li conserva nel suo database (la tabella `settings`, chiave `notify.ackSecret`). I link continuano a funzionare dopo un riavvio, e tutte le repliche concordano. Non viene mai mostrato nella schermata delle impostazioni né in alcuna risposta API. Sta nei backup del database, come tutto il resto. Per tenerlo fuori dal database, imposta la variabile da un Secret Kubernetes (`notify.ackSecret.existingSecret` nel chart). Cambiare il segreto invalida ogni link già inviato, ed è anche il modo per revocarli tutti in una volta.
- **Stretto.** La dichiarazione nomina un allarme **e il momento in cui è stato attivato**. Un pulsante dello scatto di ieri dello stesso allarme non può riconoscere quello di oggi, che nessuno ha ancora visto. Il motore verifica, sotto lo stesso lock del riconoscimento, che l'attivazione corrente dell'allarme sia quella della dichiarazione (`alarm.Engine.AckOccurrence`). Il link può riconoscere e nient'altro. Non può mettere in pausa, azzerare, scrivere un tag né leggere nulla, quindi un link trapelato può fare esattamente ciò che avrebbe fatto la pressione del pulsante.
- **Monouso.** Il primo uso di un link per un'occorrenza viene registrato nel database (`notify_ack_links`), e ogni uso successivo viene rifiutato. Vale anche quando l'allarme deve essere riconosciuto di nuovo senza una nuova attivazione. Succede quando un allarme viene messo in pausa mentre è ancora attivo, poi ripreso, e torna non riconosciuto. Lo stato dell'allarme da solo non basta per questo, quindi decide la registrazione.
- **Di breve durata.** Scade 12 ore dopo l'invio per impostazione predefinita (`HOTLOOP_NOTIFY_ACK_TTL`, al massimo 168 h). È abbastanza lungo per « guardo quando arrivo » e abbastanza corto perché uno screenshot non sia una credenziale permanente.

Una pressione riuscita è un normale riconoscimento ISA-18.2 attraverso il motore degli allarmi. Viene registrata nell'audit esattamente come uno dalla schermata allarmi, con un evento di allarme e una voce del registro di sistema. L'attore è `notify:ntfy` e la nota dice « acknowledged from the ntfy notification ». ntfy non dice quale telefono ha premuto il pulsante. Quando più persone condividono un topic, la traccia di controllo nomina il telefono e non la persona. Il bot Discord conosce l'utente e registra la persona (vedi « Discord chiama un canale e prende le pressioni di Riconosci e Metti in pausa »).

Ogni rifiuto riceve una risposta che dice cosa è andato storto. Viene anche registrato nel registro di sistema sotto `notify:<channel>`, oppure `notify:ack-link` per un token troppo rovinato per dire quale canale l'abbia inviato. Un pulsante che non fa nulla in silenzio sembra uguale a uno che nessuno ha premuto, quindi ogni rifiuto dice perché:

| Risposta | Perché |
|---|---|
| 403 | Falsificato, alterato o firmato con un altro segreto |
| 410 | Autentico ma scaduto |
| 409 | Già usato, oppure l'allarme è stato attivato di nuovo da allora, oppure non resta nulla da riconoscere |
| 404 | L'allarme non esiste più, oppure i link di riconoscimento sono disattivati |

Il token è una credenziale finché è valido. HotLoop non lo registra mai nel log, non lo mette mai in un evento di audit e non lo restituisce mai da alcuna API. Sta nel messaggio ntfy, per necessità, quindi chiunque possa leggere il tuo topic ntfy può premere il pulsante. Blocca il topic.

L'endpoint risponde con `Access-Control-Allow-Origin: *`. Così il pulsante funziona anche dall'app web di ntfy, che lo preme dalla propria origine. Non rivela nulla, perché niente su questa route legge un cookie o una sessione.

## Escalation

Quando nessuno riconosce l'allarme entro N minuti, lo riceve la persona successiva. La prima chiamata parte esattamente come sempre, verso ogni canale la cui soglia l'allarme raggiunge. L'escalation è ciò che accade dopo, mentre l'allarme resta lì non riconosciuto. Una chiamata finita su un telefono che nessuno teneva in mano è il fallimento per cui esiste. Alle 03:00 il reperibile dorme, e l'allarme non lo aspetta.

La imposti in **Impostazioni, Escalation degli allarmi**, o tramite l'API (`GET` e `PUT /api/notify/escalation`). È solo per l'admin, perché contiene i topic ntfy delle persone e decide chi viene svegliato. HotLoop legge i canali dall'ambiente all'avvio. La policy è un dato che modifichi e ha effetto quando la salvi. Usa i canali che l'installazione ha già configurato, cioè i quattro canali push più il webhook e l'email.

### La policy

| Campo | <span class="sr-only">Dettagli</span> |
|---|---|
| `enabled` | Disattivata finché non la attivi. Una policy disattivata non esegue alcuna escalation |
| `minPriority` | L'allarme meno grave che passa in escalation: `critical`, `high`, `medium` o `low`. Predefinita `high`. Un allarme Media fermo da un'ora è un ordine di lavoro, non una telefonata alle 03:00 |
| `contacts` | Le persone. Ognuna ha un `name`, e un `ntfyTopic`, `emails`, o entrambi. Fino a 50 |
| `steps` | Fino a 10. Ognuno ha `afterMinutes` (da 1 a 1440) e chi avvisare: `contacts` per nome, `channels` per nome, o entrambi |
| `repeatEveryMinutes`, `repeatTimes` | Dopo l'ultimo passo, reinvia con questa frequenza, altrettante volte in più (al massimo 20). Entrambi a zero per non ripetere |

Una **persona** riceve una notifica tutta sua. Il suo `ntfyTopic` è un topic sul server ntfy su cui questo HotLoop pubblica già, con lo stesso login. Il suo telefono si iscrive a un topic che è solo suo. Le sue `emails` passano dal relay SMTP che HotLoop ha già. Una persona con un topic richiede che ntfy sia configurato, e una con un indirizzo richiede che lo sia l'email. HotLoop rifiuta la policy e lo dice quando manca l'uno o l'altro. Su un server raggiungibile da chiunque un topic è una password, quindi fallo lungo e casuale. L'API mostra i topic agli admin e a nessun altro. Non compaiono mai nel registro, nel registro di sistema o in un errore.

Un **canale** in un passo è uno di quelli dell'installazione (`ntfy`, `gotify`, `smtp`, `webhook`, `discord-webhook`, `discord`). Raggiunge chiunque vi si trovi. Esempi sono il canale Discord condiviso, un'app Gotify che una squadra condivide, o un webhook verso qualcosa che chiama. HotLoop rifiuta la policy quando un passo nomina un canale che non ha configurato. La risposta elenca quelli che ha.

### Quando parte ogni passo di escalation

Un passo è dovuto `afterMinutes` dopo quello precedente. Il primo passo è dovuto `afterMinutes` dopo l'attivazione dell'allarme. È una somma dall'attivazione e non da quando è finito l'ultimo invio. Un relay lento o un riavvio non allunga mai il calendario che hai scritto. Con passi di 5 e 10 e una ripetizione di 15 minuti, due volte:

```
 0 min  alarm raised: the first page, as always
 5 min  step 1
15 min  step 2
30 min  step 2 again (repeat 1)
45 min  step 2 again (repeat 2), and that is the last
```

### Cosa ferma un'escalation

La catena copre un'occorrenza di un allarme. Si ferma, con una riga che dice perché, quando accade una di queste cose:

- **Qualcuno lo riconosce.** Da qualsiasi parte: la schermata allarmi, il pulsante Riconosci su ntfy o Discord, l'API o un'automazione. Tutto finisce nel motore degli allarmi, e prima di ogni passo l'escalatore chiede al motore se questa occorrenza è ancora non riconosciuta. Un hook che arriva in ritardo non può chiamare per un allarme a cui qualcuno ha già risposto.
- **Torna alla normalità.** L'allarme resta nell'elenco finché qualcuno non lo riconosce, e nessuno viene svegliato per qualcosa che si è risolto da solo. È una scelta nostra, e per averne un'altra cambi la soglia o i passi.
- **Viene messo in pausa.**
- **Scatta di nuovo.** È una nuova occorrenza con la propria catena, contata dalla propria attivazione, quindi la catena di ieri non chiama mai per l'allarme di oggi.

Un allarme a cui qualcuno risponde prima che il passo 1 sia dovuto non lascia traccia nella traccia di escalation. Significa che il sistema funziona.

### Come appare un'escalation sul telefono

Un'escalation è la notifica dell'allarme con il titolo cambiato e una riga aggiunta:

```
NOT ACKNOWLEDGED 15 min: Boiler Trip
Nobody has acknowledged this alarm in 15 minutes (step 2 of 4). boiler/Pressure hi 90 (now 95)
```

Mantiene la priorità dell'allarme, quindi uno Critical resta a priorità massima su Android. Su ntfy e Discord porta lo stesso pulsante Riconosci firmato della prima chiamata (vedi « Link di riconoscimento »). La persona che sveglia riconosce da dove è stata avvisata. Gotify e l'email non hanno pulsanti. Un webhook riceve il solito JSON di HotLoop con `event` impostato a `escalated`.

Un canale condiviso ha il suo ritmo come ogni altro (vedi « Limiti di frequenza e riepiloghi »). Un calo di tensione che lascia quaranta allarmi non riconosciuti escala come un solo riepilogo, « 40 allarmi che nessuno ha riconosciuto ». Non diventa mai quaranta chiamate e un ban. La notifica propria di una persona è un invio a sé.

### La traccia di controllo di ogni escalation

Ogni escalation è una riga nella traccia propria dell'allarme, quella che legge il [registro](/it/iot/logbook/). Vi compare senza alcuna configurazione in più, archiviata sotto l'allarme con l'attore `escalation`:

```
alarm Boiler Trip escalated: boiler/Pressure hi 90 (now 95) (note: step 1 of 2: nobody acknowledged it in 5 min; notified Ana (email), Ana (ntfy))
alarm Boiler Trip escalation-ended: boiler/Pressure hi 90 (now 95) (note: escalation stopped after 1 sent: acknowledged by notify:ntfy)
```

`GET /api/alarms/events` e il tipo `alarm` del registro portano le stesse righe come tipi `escalated` e `escalation-ended`. Un passo che non ha raggiunto nessuno lo dice in maiuscolo (`NOBODY WAS REACHED`) con ogni fallimento dopo. La catena prosegue comunque al passo successivo. Un solo relay morto non ferma mai la chiamata che parte per un'altra via. Il salvataggio della policy è nel registro di sistema senza i topic.

### L'escalation sopravvive a un riavvio

Le catene vivono in memoria, e un riavvio alle 03:00 nel mezzo di una non deve perderla. All'avvio HotLoop guarda ogni allarme ancora non riconosciuto. Legge quanti passi le righe di audit dicono partiti per quell'occorrenza. Riprende da lì, quindi non invia mai di nuovo il passo 1 e non salta mai il passo 2. Un passo diventato dovuto mentre HotLoop era spento parte nei primi secondi dopo il ritorno. Un passo in corso quando il processo è stato ucciso può partire due volte. È il verso giusto in cui sbagliare per un allarme.

Una policy salvata si applica agli allarmi attivati dopo il salvataggio. Un riavvio riprende ogni allarme ancora non riconosciuto, a prescindere da quando è stato attivato.

Il Gateway esegue l'escalation. Un helper `--mcp-stdio` no, quindi due processi non escalano mai lo stesso allarme.

## L'email via SMTP passa al TLS da sola

Il canale passa al TLS tramite STARTTLS automaticamente ogni volta che il relay annuncia l'estensione, qualunque cosa dicano le impostazioni qui sotto. La libreria di posta di Go rifiuta di inviare nome utente e password su una connessione che non sia già TLS. Rifiuta anche un server chiamato letteralmente `localhost`. Praticamente ogni vero provider che richiede autenticazione richiede STARTTLS sulla porta 587 o TLS implicito sulla 465 (vedi sotto). Ciò include Gmail, SendGrid, Mailgun e il relay di un ISP. Un relay senza autenticazione su una rete isolata può saltare STARTTLS, e questo canale non lo richiede lì.

`HOTLOOP_NOTIFY_SMTP_TLS` non attiva il passaggio a TLS. Trasforma l'*assenza* del passaggio in un errore netto. Con esso impostato e senza STARTTLS annunciato, `Send` rifiuta prima di tentare `AUTH`. HotLoop non si autentica mai in chiaro contro un relay che risponde per caso come `localhost`. `HOTLOOP_NOTIFY_SMTP_TLS_SKIP_VERIFY` salta la verifica del certificato nel passaggio, per un relay che presenta un certificato autofirmato. `HOTLOOP_EDGE_PUBLISH_TLS_SKIP_VERIFY` e `HOTLOOP_FLEET_TLS_SKIP_VERIFY` fanno lo stesso per le rispettive connessioni MQTT.

### TLS implicito, porta 465

Un relay sulla porta 465 si aspetta TLS dal primo byte (RFC 8314), senza saluto in chiaro e senza passaggio. HotLoop faceva un tempo solo il passaggio. Sulla 465 parlava in chiaro a un relay che aspettava un handshake TLS, e l'invio moriva. Ora **la porta 465 è TLS implicito** e ogni altra porta è STARTTLS come prima, senza nulla da toccare:

```
HOTLOOP_NOTIFY_SMTP_PORT=465
```

Un relay che fa TLS implicito su una porta sua, o parla STARTTLS sulla 465, prende `HOTLOOP_NOTIFY_SMTP_IMPLICIT_TLS`. Imposta `true` o `false` e prevale sulla porta. Nel chart Helm, impostalo sotto `extraEnv`. Tutto il resto è uguale in entrambi i casi. Nome utente e password viaggiano sulla connessione cifrata. `HOTLOOP_NOTIFY_SMTP_TLS` è soddisfatto da essa, quindi non c'è nulla da richiedere. `HOTLOOP_NOTIFY_SMTP_TLS_SKIP_VERIFY` salta il controllo del certificato nel suo handshake, e il certificato del relay viene controllato a meno che tu non lo disattivi. I report pianificati usano le stesse impostazioni del relay e la stessa regola.

Se l'handshake fallisce, l'errore lo dice e nomina `HOTLOOP_NOTIFY_SMTP_IMPLICIT_TLS=false`. Un relay che parte in chiaro richiede quell'impostazione.

Provato contro una vera libreria server SMTP con un listener solo TLS. Provato anche contro Mailpit avviato con `--smtp-require-tls`, la versione di laboratorio fissata v1.31.2. Non verificato contro l'endpoint 465 di un provider commerciale.

## L'email di allarme e i report pianificati condividono un solo percorso SMTP

Dalla 4.14.0 il canale di allarme invia attraverso un'unica funzione di posta condivisa. Invia un messaggio, con allegati facoltativi, a un elenco di destinatari. I report pianificati (vedi [Report pianificati](/it/gateway/reports/)) inviano i loro file CSV e HTML attraverso la stessa funzione. Usano le stesse impostazioni del relay (`HOTLOOP_NOTIFY_SMTP_HOST`, `_PORT`, `_USERNAME`, `_PASSWORD`, `_FROM`, `_TLS`, `_TLS_SKIP_VERIFY`). Un solo punto si connette, passa a STARTTLS, si autentica e decide cosa può contenere un header. Si condivide solo il relay. `HOTLOOP_NOTIFY_ENABLED`, `HOTLOOP_NOTIFY_SMTP_ENABLED` e `HOTLOOP_NOTIFY_SMTP_TO` riguardano gli allarmi, e un relay configurato per i report non attiva il canale di allarme.

Due comportamenti dell'email di allarme sono cambiati, entrambi verso la sicurezza. HotLoop valida il mittente e ogni destinatario come indirizzi semplici prima di connettersi a qualsiasi cosa. Uno malformato falliva un tempo sul relay. Un oggetto con caratteri non ASCII viene inviato come parola codificata RFC 2047 e non più come UTF-8 grezzo. Un nome di allarme con un carattere di controllo viene appiattito in spazi e mai rifiutato. Una chiamata deve partire comunque si chiami l'allarme.

## Le soglie di priorità lasciano ogni canale a sorvegliare un insieme diverso di allarmi

Ogni canale ha il proprio `MinPriority`. È la priorità meno grave per cui il canale scatta ancora. La priorità degli allarmi va da 1 (Critical, la più grave) a 4 (Low), quindi « High e sopra » è `MinPriority = 2`. Un allarme raggiunge la soglia di un canale quando il suo numero di priorità è minore o uguale alla soglia. Un webhook impostato solo su Critical e un relay SMTP impostato su Medium e sopra sorvegliano lo stesso motore degli allarmi. Scattano su insiemi diversi di allarmi, e nulla li obbliga ad accordarsi.

## Cosa la chiamata degli allarmi lascia a te

**I canali salvati in Impostazioni si applicano subito.** Un admin che salva una destinazione in Impostazioni ricostruisce i canali di allarme sul posto. L'allarme successivo usa la nuova destinazione senza riavvio. `HOTLOOP_NOTIFY_*` alimenta quei canali all'avvio, e ciò che è salvato in Impostazioni prevale. Cambiare una variabile d'ambiente richiede ancora un riavvio. Anche attivare le notifiche dopo un avvio con `HOTLOOP_NOTIFY_ENABLED` false richiede un riavvio. HotLoop costruisce il dispatcher solo quando le notifiche erano attive all'avvio. La destinazione del publisher edge si applica al riavvio, perché possiede un file di coda e un nodo Sparkplug. La policy di escalation è un dato che modifichi e ha effetto quando la salvi (vedi « Escalation »).

**Nessuna tabella propria.** HotLoop scrive ogni tentativo di notifica, riuscito o no, come evento di audit. È lo stesso meccanismo attraverso cui già passano ogni allarme e ogni azione della flotta. Una funzione di queste dimensioni non ha bisogno di una tabella `notifications` dedicata. Il registro di sistema risponde già a « è stata inviata una notifica, e ha funzionato ».

**Nessuna coda durevole.** I nuovi tentativi sono limitati (tre tentativi, 30 secondi, vedi « Nuovi tentativi ») e gli allarmi trattenuti vivono in memoria finché non parte il loro riepilogo. Una chiamata che fallisce ancora viene registrata e sottoposta ad audit, e il dispatcher va avanti. Un allarme che nessuno ha riconosciuto resta visibile nella schermata allarmi e nella cronologia degli eventi di allarme, sia che una chiamata sia arrivata o no. La notifica è una comodità sopra il sistema di allarmi e non ne è mai la sostituzione.

## Configurazione

| Variabile | Predefinito | <span class="sr-only">Dettagli</span> |
|---|---|---|
| `HOTLOOP_NOTIFY_ENABLED` | `false` | La funzione è disattivata finché non viene impostata questa |
| `HOTLOOP_NOTIFY_WEBHOOK_ENABLED` | `false` | |
| `HOTLOOP_NOTIFY_WEBHOOK_URL` | n/a | Obbligatorio quando il canale webhook è abilitato. Deve essere `http://` o `https://` |
| `HOTLOOP_NOTIFY_WEBHOOK_MIN_PRIORITY` | `high` | `critical`, `high`, `medium`, `low`, oppure `1`-`4` |
| `HOTLOOP_NOTIFY_SMTP_ENABLED` | `false` | |
| `HOTLOOP_NOTIFY_SMTP_HOST` | n/a | Obbligatorio quando il canale SMTP è abilitato |
| `HOTLOOP_NOTIFY_SMTP_PORT` | `25` | |
| `HOTLOOP_NOTIFY_SMTP_USERNAME` / `_PASSWORD` | n/a | Facoltativo. Ometti entrambi per un relay anonimo |
| `HOTLOOP_NOTIFY_SMTP_FROM` | n/a | Obbligatorio quando il canale SMTP è abilitato |
| `HOTLOOP_NOTIFY_SMTP_TO` | n/a | Obbligatorio quando il canale SMTP è abilitato. Indirizzi separati da virgole |
| `HOTLOOP_NOTIFY_SMTP_TLS` | `false` | Richiede che il relay offra STARTTLS; vedi "L'email via SMTP passa al TLS da sola" sopra, STARTTLS viene usato automaticamente ogni volta che è offerto, a prescindere da questa impostazione |
| `HOTLOOP_NOTIFY_SMTP_TLS_SKIP_VERIFY` | `false` | Salta la verifica del certificato nel passaggio a STARTTLS, o nell'handshake del TLS implicito. Scelta per singola installazione; non impostarla mai come predefinita |
| `HOTLOOP_NOTIFY_SMTP_IMPLICIT_TLS` | `true` sulla porta 465, altrimenti `false` | TLS dal primo byte invece di STARTTLS; vedi "TLS implicito, porta 465". Impostala per prevalere sulla porta |
| `HOTLOOP_NOTIFY_SMTP_MIN_PRIORITY` | `high` | Gli stessi valori di quelli del webhook |
| `HOTLOOP_NOTIFY_SMS_ENABLED` | `true` | Il canale resta inattivo finché non ha un URL, un token e un numero |
| `HOTLOOP_NOTIFY_SMS_URL` | nessuno | Obbligatorio. L'endpoint dei messaggi di testo del sistema telefonico, `http://` o `https://` |
| `HOTLOOP_NOTIFY_SMS_TOKEN` | nessuno | Obbligatorio. Il token bearer che il sistema telefonico ha generato per questa distribuzione |
| `HOTLOOP_NOTIFY_SMS_TO` | nessuno | Obbligatorio. Numeri di telefono separati da virgole |
| `HOTLOOP_NOTIFY_SMS_MIN_PRIORITY` | `high` | Gli stessi valori del webhook |
| `HOTLOOP_NOTIFY_NTFY_ENABLED` | `false` | |
| `HOTLOOP_NOTIFY_NTFY_URL` | none | Obbligatorio. Solo il server, `https://ntfy.example.com`, senza percorso |
| `HOTLOOP_NOTIFY_NTFY_TOPIC` | none | Obbligatorio. Da 1 a 64 lettere, cifre, `-` e `_`. Su un server pubblico è la password |
| `HOTLOOP_NOTIFY_NTFY_TOKEN` | none | Un token di accesso ntfy (`tk_...`), inviato come token bearer |
| `HOTLOOP_NOTIFY_NTFY_USERNAME` / `_PASSWORD` | none | Autenticazione basic al posto di un token. Non entrambi |
| `HOTLOOP_NOTIFY_NTFY_ACK` | `true` | Mette un pulsante Riconosci su ogni allarme (richiede `HOTLOOP_PUBLIC_URL`) |
| `HOTLOOP_NOTIFY_NTFY_MIN_PRIORITY` | `high` | Gli stessi valori di quelli del webhook |
| `HOTLOOP_NOTIFY_GOTIFY_ENABLED` | `false` | |
| `HOTLOOP_NOTIFY_GOTIFY_URL` | none | Obbligatorio. `https://gotify.example.com` |
| `HOTLOOP_NOTIFY_GOTIFY_TOKEN` | none | Obbligatorio. Il token dell'applicazione che Gotify ti ha dato per HotLoop |
| `HOTLOOP_NOTIFY_GOTIFY_MIN_PRIORITY` | `high` | Gli stessi valori di quelli del webhook |
| `HOTLOOP_NOTIFY_DISCORD_WEBHOOK_ENABLED` | `false` | |
| `HOTLOOP_NOTIFY_DISCORD_WEBHOOK_URL` | none | Obbligatorio. L'URL che dà Copia URL webhook di Discord. Tutto l'URL è la password |
| `HOTLOOP_NOTIFY_DISCORD_WEBHOOK_CRITICAL_ROLE` | none | Un id di ruolo da menzionare sugli allarmi critici |
| `HOTLOOP_NOTIFY_DISCORD_WEBHOOK_MIN_PRIORITY` | `high` | Gli stessi valori di quelli del webhook |
| `HOTLOOP_NOTIFY_DISCORD_BOT_ENABLED` | `false` | |
| `HOTLOOP_NOTIFY_DISCORD_BOT_TOKEN` | none | Obbligatorio. Il token del bot, da solo, senza `Bot ` davanti |
| `HOTLOOP_NOTIFY_DISCORD_BOT_CHANNEL` | none | Obbligatorio. L'id del canale in cui pubblicare |
| `HOTLOOP_NOTIFY_DISCORD_BOT_ACK_ROLES` | none | Id di ruolo separati da virgole i cui membri possono premere Riconosci. **Vuoto significa nessuno** |
| `HOTLOOP_NOTIFY_DISCORD_BOT_SHELVE_ROLES` | none | Lo stesso per Sospendi. **Vuoto significa nessuno** |
| `HOTLOOP_NOTIFY_DISCORD_BOT_USERS` | none | `discordUserId=hotloopUser`, separati da virgole: le persone le cui azioni vengono registrate con il loro nome HotLoop |
| `HOTLOOP_NOTIFY_DISCORD_BOT_SHELVE` | `1h` | Per quanto tempo Sospendi sospende. Al massimo `24h` |
| `HOTLOOP_NOTIFY_DISCORD_BOT_CRITICAL_ROLE` | none | Un id di ruolo da menzionare sugli allarmi critici |
| `HOTLOOP_NOTIFY_DISCORD_BOT_MIN_PRIORITY` | `high` | Gli stessi valori di quelli del webhook |
| `HOTLOOP_NOTIFY_DISCORD_API_URL` | `https://discord.com/api/v10` | Solo per far passare le richieste del bot da un proxy |
| `HOTLOOP_NOTIFY_<CHANNEL>_BURST` / `_REFILL` | per canale | Il limite di frequenza; vedi "Limiti di frequenza e riepiloghi". `<CHANNEL>` è `WEBHOOK`, `SMTP`, `NTFY`, `GOTIFY`, `DISCORD_WEBHOOK` o `DISCORD_BOT` |
| `HOTLOOP_PUBLIC_URL` | none | L'indirizzo con cui un telefono raggiunge HotLoop, percorso base incluso. Necessario per il tocco per aprire e per il pulsante Riconosci |
| `HOTLOOP_NOTIFY_ACK_SECRET` | generato | Firma i link di riconoscimento. Almeno 32 caratteri. Se non impostato: generato una volta e conservato nel database |
| `HOTLOOP_NOTIFY_ACK_TTL` | `12h` | Per quanto tempo funziona un link di riconoscimento. Al massimo `168h` |

Nel chart Helm stanno sotto `notify.ntfy`, `notify.gotify`, `notify.discordWebhook`, `notify.discordBot`, `notify.ackSecret`, `notify.ackTtl` e il `publicUrl` di primo livello. Token, password e URL del webhook Discord vanno in un Secret che il chart gestisce, oppure ne nomini uno tuo con `existingSecret`.

## API

| Route | Permesso | <span class="sr-only">Dettagli</span> |
|---|---|---|
| `POST /api/notify/test` | `notify.test` | Invia subito una notifica di prova sintetica su ogni canale configurato |
| `POST /api/notify/ack/{token}` | nessuno; il token è l'autorizzazione | Riconosce l'occorrenza di allarme per cui il token è stato emesso. Vedi "Link di riconoscimento" |
| `GET /api/notify/escalation` | `notify.escalation` | La policy di escalation, i canali che un passo può nominare e le catene aperte in questo momento. Vedi "Escalation" |
| `PUT /api/notify/escalation` | `notify.escalation` | Sostituisce l'intera policy. Rifiutata con il motivo se un passo non nomina nessuno o nomina un canale non configurato |
| `GET /api/diagnostics` | `status.read` | Sotto `notify.channels`, lo stato di ogni canale: se Discord lo ha rifiutato (e perché, e da quando), e la connessione Gateway del bot Discord |

`notify.escalation` è solo per l'admin allo stesso modo, e anche leggere la policy lo richiede, perché la policy contiene i topic ntfy delle persone.

`notify.test` è solo per l'admin. Il carattere jolly che il ruolo admin già porta lo concede, ed è volutamente assente dall'elenco dei permessi del ruolo operatore. Inviare un vero messaggio esterno consuma la quota che un provider di chiamate o un relay SMTP consente. Questo lo avvicina a `fleet.restart` e `fleet.config` più che a una lettura. Anche quei due sono solo per l'admin, ed entrambi fanno qualcosa al mondo esterno adesso.

La risposta riporta l'esito proprio di ogni canale e non un singolo successo o fallimento della richiesta:

```json
{
  "results": [
    {"channel": "webhook", "success": true},
    {"channel": "smtp", "success": false, "error": "dial smtp server mail.example.com:587: i/o timeout"}
  ]
}
```

## Contro che cosa è stato eseguito

HotLoop è stato eseguito contro apparecchiature e server reali, e su bare metal il 2026-11-17.
