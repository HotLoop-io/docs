---
title: "Rete UniFi"
description: "Switch, porte, PoE, failover WAN e client di una console UniFi letti come normali tag, con schermate, eventi e comandi spenti finché non vengono armati."
---

:::note[Comprende anche ciò che sta arrivando]
Questa pagina comprende anche alcune novità successive a HotLoop core 4.33.1, l'ultimo rilascio. Alcune parti potrebbero non essere in ciò che hai installato. Le [note di rilascio](/it/releases/) dicono cosa è cambiato.
:::

La rete di uno stabilimento è parte dell'impianto. Quando un PLC si zittisce, la prima domanda è se il guasto sia il PLC o la porta dello switch. Finora la risposta stava nell'app UniFi sul telefono di qualcuno. Per questo HotLoop legge direttamente la console UniFi: ogni switch, ogni porta, l'assorbimento PoE, i collegamenti WAN e lo stato del sito arrivano come normali tag. Così allarmi, trend, entità, automazioni, OPC UA e MCP funzionano su di essi senza sapere che UniFi esiste.

Questa pagina copre il driver e il controllo OT costruito sopra di esso, oltre alle schermate, al flusso degli eventi e ai primi comandi (da U1 a U5 nella [roadmap](/it/roadmap/)). **Legge la rete, e la modifica solo quando una persona ha armato un tag per farlo.** Ogni tag è di sola lettura. I pochi punti che sono comandi (più sotto, «Comandi») passano da Safe writes come qualsiasi tag: nessuno ne invia uno finché qualcuno non rende scrivibile quel tag. La console stessa rifiuta un account View Only per i comandi. Per tutto il resto l'account usato può restare View Only.

## Aggiungi la tua console UniFi

Un dispositivo HotLoop è **un sito su una console**. Il Cloud Gateway e l'Express dietro di esso sono due console, quindi due dispositivi con due login, perché ogni console ha i propri account locali.

1. **Crea un account locale sulla console.** Settings, Admins & Users, Add Admin, spunta **Restrict to Local Access Only**, ruolo **View Only**. Un account cloud Ubiquiti può accedere solo dall'app: richiede l'MFA, e la console risponde 403 a uno script. Il nostro si chiama `hotloop-ro`.
2. **Aggiungi il dispositivo.** Usa il protocollo `unifi` e l'URL della console come indirizzo. Per una console con UniFi OS (Cloud Gateway, Dream Machine, UniFi OS Server) è `https://host`. Per la Network Application in self-hosting è `https://host:8443`. Un intervallo di polling di 15 s va bene. Il driver non legge mai una console più di una volta ogni 10 s, qualunque sia l'intervallo impostato.
3. **Salva senza impronta.** La prima connessione fallisce e mostra l'impronta del certificato presentato dalla console. Verifica che sia la tua console: la console mostra il suo certificato e puoi anche calcolare l'impronta a mano. Passa `openssl s_client -connect host:443` a `openssl x509 -pubkey -noout`, poi `openssl pkey -pubin -outform der`, poi `sha256sum`. Incolla il risultato in `certFingerprint` e salva.
4. I tag si creano da soli al polling successivo. Vedere sotto.

HotLoop salva un dispositivo UniFi solo se ha una chiave con cui cifrare la password. È `HOTLOOP_SECRET_KEY_FILE`, che il chart configura da solo. Vedi [Backup e ripristino](/it/iot/backup/#credenziali-dei-dispositivi-e-chiave-segreta).

| Opzione | Predefinito | Cosa fa |
|---|---|---|
| `site` | `default` | Il nome breve del sito, quello degli URL della console. `default` è il primo sito di ogni console |
| `username`, `password` | obbligatori | L'account locale. La password è solo in scrittura tramite l'API e cifrata nel database |
| `certFingerprint` | nessuna | Lo SHA-256 della chiave pubblica del certificato della console, in esadecimale. Due punti, spazi e maiuscole vanno bene |
| `caFile` | nessuno | Si fida di una CA invece che di un pin, per console con certificati veri |
| `insecureSkipVerify` | `false` | Si fida di qualsiasi certificato. Per un banco di prova, mai per uno stabilimento |
| `clientTimeoutSec` | `90` | Quanto tempo dopo l'ultima volta in cui la console ha visto un client questo conta ancora come presente in rete. Minimo 30. Vedere [client](#client-reti-ot-e-dove-è-collegato-un-plc) |

### Perché il certificato è fissato

Le console arrivano con certificati autofirmati, e la risposta pigra è saltare la verifica. Va bene per leggere un contatore, non per un login che vede l'intera rete dello stabilimento e che, dalle PR di scrittura in poi, può anche riavviare le porte. Una console con pin che presenta un certificato diverso viene rifiutata già nell'handshake TLS, **prima che vengano inviati utente o password**. L'errore nomina entrambe le impronte. Il pin è sulla chiave pubblica, quindi una console che riemette il certificato con la stessa chiave continua a funzionare.

Non esiste un «trust on first use» silenzioso. Fidarsi di un certificato ha senso solo quando una persona lo sta guardando, ed è allora che succede.

## Accessi: una volta, e non di più se non serve

Accedere a ogni controllo ha fatto rispondere 429 al nostro stesso Cloud Gateway, che ha bloccato l'account. Due volte. Quindi:

- **Una sessione per console e per processo.** Ogni polling, e ogni sito della console, viaggia sullo stesso accesso. Due dispositivi per due siti sulla stessa console con lo stesso account sono una sola sessione.
- **Rifà il login solo quando la console dice che la sessione non c'è più** (401). Lo fa un solo chiamante alla volta, e **mai più di una volta al minuto**. Una sessione che muore due volte nello stesso minuto fa leggere il dispositivo come non valido fino allo scadere del minuto. È il compromesso che vogliamo.
- **Un login rifiutato non viene ritentato.** Una password sbagliata, un account cloud o un blocco 429 aspetta almeno cinque minuti, di più se lo dice il `Retry-After` della console. L'errore del dispositivo dice quale dei casi è stato. Spegnere e riaccendere il dispositivo non regala un altro tentativo: il processo se lo ricorda.
- Fa il logout quando si ferma l'ultimo dispositivo che usa una console, così i riavvii non accumulano mai sessioni.
- **Un helper `--mcp-stdio` non fa mai il login.** Gira accanto al Gateway, che la sessione ce l'ha già. Un secondo login dalla stessa macchina è esattamente ciò che provoca il 429. I suoi dispositivi UniFi restano fermi lì mentre girano nel Gateway.

## Ogni switch, porta e collegamento WAN arriva come tag

Il driver crea ogni tag, e resta di sola lettura finché una persona non lo arma. I tag prendono il nome dagli indirizzi MAC e dai numeri di porta, mai dai nomi visualizzati, quindi rinominare nell'app UniFi non rompe nulla. Qui `<mac>` è il MAC del dispositivo in minuscolo senza separatori, e `<nn>` è il numero di porta a due cifre.

| Tag | Tipo | Cos'è |
|---|---|---|
| `d.<mac>.state` | testo | `connected`, `disconnected`, `pending`, `upgrading`, `provisioning`, `heartbeat_missed`, `adopting`, ... |
| `d.<mac>.online` | bool, connectivity | Collegato alla console |
| `d.<mac>.uptime_s` | int, s | Uptime |
| `d.<mac>.cpu_pct`, `.mem_pct` | float, % | CPU e memoria |
| `d.<mac>.temp_c` | float, °C | Temperatura, sui dispositivi che hanno un sensore |
| `d.<mac>.clients` | int | Client collegati tramite di esso |
| `d.<mac>.fw` | testo | Versione del firmware |
| `d.<mac>.wan<N>.up` | bool, connectivity | La WAN N è **viva** secondo i controlli di salute del gateway stesso (`last_wan_interfaces`, poi `last_wan_status`). Non l'`up` del blocco WAN, che significa configurata. Una console che non dà né l'uno né l'altro legge errato, mai attiva |
| `d.<mac>.wan<N>.latency_ms` | float, ms | La sua latenza, valida solo finché la WAN è viva |
| `d.<mac>.wan<N>.rx_bps`, `.tx_bps` | float, bit/s | Ciò che la WAN trasporta ora, download e upload, da `rx_bytes-r` e `tx_bytes-r` del gateway stesso sul blocco WAN. Valido solo finché la WAN è attiva. La panoramica disegna una traccia per ciascuna |
| `d.<mac>.wan<N>.availability_pct` | float, % | Disponibilità secondo i monitor del gateway stesso sulla sua finestra (un giorno), quando ne fornisce una |
| `d.<mac>.wan.active` | testo | Quale WAN porta il traffico: quella dell'uplink se è viva, altrimenti la prima viva, `none` se nessuna lo è |
| `d.<mac>.wan.failover` | bool, problem | Il traffico passa da una WAN diversa dalla prima: lo stabilimento è sul backup |
| `p.<mac>.<nn>.up` | bool, connectivity | Collegamento della porta |
| `p.<mac>.<nn>.enabled` | bool | La porta è accesa. Scrivibile: `false` spegne la porta (vedi Comandi) |
| `p.<mac>.<nn>.speed_mbps` | int, Mbit/s | Velocità del collegamento; 0, valido, su una porta senza collegamento |
| `p.<mac>.<nn>.rx_bps`, `.tx_bps` | float, bit/s | Traffico |
| `p.<mac>.<nn>.errors` | int | Errori in ricezione più in trasmissione |
| `p.<mac>.<nn>.poe_w` | float, W, power | Assorbimento PoE, sulle porte che possono erogare PoE |
| `p.<mac>.<nn>.poe_mode` | testo | `auto`, `off`, `pasv24`, `passthrough` |
| `site.<subsystem>.status` | testo | Lo stato del sito: `wan`, `www`, `lan`, `wlan`, `vpn` |
| `site.www.latency_ms` | float, ms | Latenza di internet, quando riportata |
| `site.network_version` | testo | La versione di Network che esegue la console |
| `site.events_live` | bool, connectivity | Il websocket degli eventi della console è connesso. 0 significa che HotLoop fa solo polling, il che costa velocità e nient'altro |
| `site.last_event` | testo | L'evento più recente che la console ha riportato sul sito, con le sue parole |
| `d.<mac>.last_event` | testo | L'evento più recente su quel dispositivo. Vuoto finché non ne ha avuto uno |

Le classi dei dispositivi passano alle entità: i collegamenti diventano sensori di connettività e l'assorbimento PoE diventa sensori di potenza. Nessuno deve impostare nulla.

**I tag si aggiungono da soli e non spariscono mai da soli.** Uno switch adottato la settimana prossima compare come tag alla lettura successiva, sulla stessa sessione, senza riavvio. Uno switch scollegato legge `online` 0 e le sue porte passano a qualità non valida. Un allarme su di esso lo segnala, invece di sparire insieme a lui. Cancellarne i tag è una decisione di una persona. Un tag che qualcuno ha spento resta spento: il driver non ha voce in capitolo.

Solo i dispositivi adottati ricevono tag. Uno switch che qualcuno ha collegato e nessuno ha adottato non fa ancora parte della rete dello stabilimento. Un punto che la console non riporta legge non valido, mai uno zero inventato. Uno switch che non riporta l'assorbimento PoE ha i suoi tag `poe_w` non validi.

Anche il Relay può fare polling di una console. Legge i tag che il suo file di dispositivo dichiara e non ne aggiunge, perché non ha dove tenerli.

## Arma un comando prima che HotLoop lo invii

Otto tipi di punto sono comandi. Ognuno nasce di sola lettura come ogni altro tag e non fa nulla finché qualcuno non lo rende scrivibile. L'account con cui HotLoop accede deve essere un amministratore locale per questi comandi. Con View Only la console risponde HTTP 403 e HotLoop lo dice. Non cambia nulla.

| Tag | Scrittura | Cosa fa la console |
|---|---|---|
| `d.<mac>.locate` | `true` o `false` | Fa lampeggiare il LED del dispositivo finché non viene spento. Rilegge ciò che dice la console. |
| `d.<mac>.restart` | `true` | Riavvia il dispositivo alla sua prossima comunicazione. `false` non fa nulla. Legge 0. |
| `p.<mac>.<nn>.power_cycle` | `true` | Spegne e riaccende il PoE della porta. `false` non fa nulla. Legge 0. |
| `p.<mac>.<nn>.poe_mode` | `auto`, `off`, `pasv24` o `passthrough` | Imposta la modalità PoE della porta. Le altre impostazioni della porta dello switch vengono lette prima e rimandate con la modifica, così nessuna si perde. `off` viene rifiutato su una porta che porta la rete, come lo è un ciclo di alimentazione. |
| `p.<mac>.<nn>.enabled` | `false` o `true` | Spegne la porta, o la riaccende. Una porta che porta la rete (un uplink, o una a cui è appeso un altro apparato) non viene mai spenta, come per un ciclo di alimentazione. Riaccenderla toglie ciò che la console aveva aggiunto, quindi una porta senza impostazioni torna a non averne, e un nome o ogni altra impostazione data alla porta resta. |
| `n.<network>.unknown_port_enabled` | `false` o `true` | `false` spegne la porta dello switch dell'ultimo dispositivo cablato sconosciuto di una rete OT, così un estraneo collegato allo switch SCADA ne resta fuori, non solo nominato. Viene rifiutato quando l'estraneo non è solo sulla porta, quando è su una porta che porta la rete, e quando il dispositivo non è cablato. `true` riaccende ogni porta spenta così. Legge 1 finché nessuna è spenta. |
| `w.<id>.enabled` | `true` o `false` | Attiva o disattiva una rete wireless. Viene inviato solo quel campo, quindi la passphrase e ogni altra impostazione restano. `<id>` è l'id che la console dà alla rete, che una rinomina non cambia. |
| `c.<mac>.blocked` | `true` o `false` | Blocca un client sorvegliato dalla rete, o lo lascia rientrare. Il punto esiste per un client che la console ha visto. |

Non ha localizzazione, modalità PoE né disattivazione delle porte, e le sue azioni sui client si limitano all'autorizzazione degli ospiti. Un aggiornamento di Wifi Broadcast sostituisce l'intera rete, e l'API richiede una chiave, una seconda credenziale. Per questo HotLoop invia tutto questo tramite i comandi propri della console, con una sola sessione e un solo login per tutto, come fa l'interfaccia web.

**Come si spegne una porta.** Lo stato «Disabled» della console è un override di porta con `port_security_enabled` attivo. Il suo elenco di indirizzi MAC consentiti è vuoto (`port_security_mac_address`): nessun dispositivo passa. La console scrive poi da sola `forward: "disabled"` e `tagged_vlan_mgmt: "block_all"`, e la tabella delle porte legge `enabled` falso. Un override di porta con il solo `forward: "disabled"` viene salvato di nuovo come `all`. La console non ha un profilo di porta Disabled predefinito a cui puntare, perché `rest/portconf` è vuoto. Ecco perché la 10.6 sembrava incapace di farlo. È la stessa forma a cui è approdato il provider Terraform mantenuto per UniFi (<https://github.com/ubiquiti-community/terraform-provider-unifi/pull/470>). Togliere l'override riaccende la porta.

Un ciclo di alimentazione può far male a uno stabilimento, perché un'automazione che riavvia un PLC ogni due minuti ne cuoce l'alimentatore. Valgono quindi due regole, chiunque lo chieda. Una porta viene riavviata al massimo una volta ogni 15 minuti. L'ora dell'ultimo ciclo è conservata nel database, così un riavvio non la dimentica. HotLoop rifiuta un ciclo di cui non può verificare l'ora. Una porta che porta la rete non viene mai riavviata: è un uplink, e lo è ogni porta a cui un altro apparato è collegato secondo la topologia della console. La porta che alimenta un backup 5G è una di queste. Un rifiuto dice quale regola è scattata. Un comando che la console stessa rifiuta non consuma il tempo di attesa.

## Client, reti OT e dove è collegato un PLC

Due compiti, entrambi in sola lettura.

**Dov'è collegato.** Un PLC si zittisce e la prima domanda è se sia il PLC o la porta dello switch. Collega una volta il dispositivo HotLoop al suo client sulla rete. Il suo cassetto dirà allora «su USW Lite 8 PoE porta 5, link down» prima che qualcuno apra l'app UniFi. Il collegamento dà inoltre al client dei tag sul dispositivo della console. Così lo stato della porta si vede in trend e in allarme accanto ai valori Modbus che si sono fermati.

**Cosa c'è sulla rete SCADA.** Segna una rete come OT e accetta ciò che le appartiene. Qualsiasi altra cosa vi compaia fa scattare un allarme che la nomina. Qualcuno collega un portatile allo switch SCADA alle 2 di notte, e tu lo sai alle 2 di notte.

### Nulla si identifica per IP

Quindi:

- **Un client è il suo MAC.** Il collegamento propone un client in base all'IP, perché è ciò che conosci del tuo PLC. Una persona lo conferma una volta e da lì in poi la chiave è il MAC. Il tag IP dice che è l'opinione della console.
- **Online non significa «nell'elenco».** Un client è online quando la console lo ha visto entro `clientTimeoutSec` (90 s). Un client cablato ha bisogno **anche** di un link sulla porta dello switch. La porta è la metà veloce: stacca il cavo e la porta legge «giù» alla lettura successiva, mentre l'elenco sta ancora recuperando.

### Collegare un dispositivo

Apri il cassetto di un dispositivo. Se una console UniFi letta da HotLoop elenca un client con l'IP del dispositivo, la sezione Rete lo propone. Un amministratore clicca **Collega**. Un dispositivo indirizzato per nome non ha un IP da cui partire: collegalo tramite il MAC. Puoi collegarlo anche dall'API, `PUT /api/devices/{id}/network`, vedi [L'API HTTP](/it/iot/api/#put-apidevicesidnetwork).

Il client di un dispositivo collegato riceve dei tag e un allarme, **«PLC-07 fuori dalla rete»**, con priorità 1. L'allarme ha un ritardo di 120 s, così un PLC che si riavvia non chiama nessuno.

### Reti OT e l'elenco dei noti

Segna una rete come OT (`PUT /api/unifi/{id}/networks/{network}` con `{"ot": true}`). Poi accetta ciò che c'è, tutto insieme (`POST .../accept-all`) o un dispositivo alla volta. Il segno crea l'allarme **«Dispositivo sconosciuto su SCADA»**, priorità 1, su `n.<network>.unknown`. `n.<network>.unknown_last` nomina l'ultimo sconosciuto: dà il MAC, il suo nome, il suo IP e la porta dello switch o l'SSID da cui è entrato.

Puoi **sorvegliare** un dispositivo noto (`"watch": true`). Riceve gli stessi tag e lo stesso allarme di uscita dalla rete di uno collegato. Un dispositivo sorvegliato via cavo appartiene alla porta dello switch in cui era collegato quando è stato accettato. Un secondo allarme, **«PLC-07 su una porta diversa»**, scatta quando compare altrove: un'altra porta, un altro switch, o via etere. Qualcuno ha spostato il cavo, o qualcuno è nel quadro. Spostato di proposito? Accettalo di nuovo così com'è, con `{"watch": true, "rehome": true}`, e quella porta diventa la sua casa. La console non ha ancora collocato un dispositivo accettato nei suoi primi secondi in rete: la sua casa è la prima porta in cui la console lo mette. Un PLC si sorveglia. Un portatile di manutenzione autorizzato, ma che va e viene, si tiene noto e non sorvegliato. Altrimenti chiama qualcuno ogni volta che se ne va.

Gli allarmi sono normali definizioni di allarme. Puoi metterli in pausa, riconoscerli, inviarli a Discord, modificarne il ritardo. Togli la sorveglianza, il collegamento o il segno OT, e HotLoop toglie l'allarme che aveva creato per essi. Un tag che nessuno legge più non tiene mai aperto un allarme. Uno scritto a mano da un amministratore non viene mai toccato.

Il registro è di HotLoop, nel suo database (`unifi_networks`, `unifi_known`, `unifi_links`, tutti nei backup), mai della console. Una modifica raggiunge il driver in esecuzione alla lettura successiva, sulla sessione che ha già. Non riavvia il dispositivo: un riavvio fa il logout, e il limite di un login al minuto lo terrebbe fuori per un minuto.

### I tag

| Tag | Tipo | Cos'è |
|---|---|---|
| `n.<network>.clients` | int | Client sulla rete ora, online secondo il test sopra. Ogni rete LAN ne ha uno |
| `n.<network>.unknown` | int | Su una rete OT: client online che non sono nel suo elenco dei noti |
| `n.<network>.unknown_last` | testo | Il più recente di essi, a parole. Vuoto quando non ce ne sono |
| `n.<network>.unknown_port_enabled` | bool | Su una rete OT: 1 finché nessuna porta è stata spenta per un dispositivo sconosciuto attraverso di essa. Scrivibile (vedi Comandi) |
| `c.<mac>.online` | bool, connectivity | Client sorvegliato o collegato in rete |
| `c.<mac>.ip` | testo | Il suo IP, come l'ha visto per ultima la console |
| `c.<mac>.sw_mac`, `.sw_port` | testo, int | Lo switch e la porta di un client cablato. Conservati dopo che il cavo è stato tolto: dove *era* è il punto |
| `c.<mac>.port_up` | bool, connectivity | Il collegamento di quella porta. Errato quando lo switch stesso è uscito dalla console, perché allora nessuno lo sa |
| `c.<mac>.last_seen_s` | int, s | Secondi da quando la console lo ha visto l'ultima volta |
| `c.<mac>.home` | text | Lo switch e la porta a cui appartiene: dov'era quando è stato accettato come sorvegliato (o accettato di nuovo con `"rehome": true`) |
| `c.<mac>.moved` | bool, problem | È sulla rete da una porta diversa dalla sua casa, o via radio quando appartiene a un cavo. Fuori dalla rete non è spostato: è dell'allarme di disconnessione |

`<network>` è l'ID della rete sulla console, quindi rinominare SCADA nell'app non rompe nulla. Una rete segnata OT che la console ha poi cancellato legge errata con quel motivo, mai uno zero silenzioso. Un client che la console non ha mai visto legge `online` 0 e il resto errato, dicendolo.

Solo i client sorvegliati e collegati ricevono tag `c.*`, così una rete ospiti che muove 300 telefoni non crea 300 serie di tag.

### Leggere senza chiedere alla console

`GET /api/unifi/{id}/networks`, `/clients` e `/known`, il cassetto e lo strumento MCP `find_network_client` leggono tutti l'ultima lettura del driver. Nessuno fa una richiesta per conto proprio, quindi non toccano mai la console. Una schermata lasciata aperta, o un agente che chiede in ciclo, non costa nulla alla console e non può provocare il 429. Il rovescio: un helper `--mcp-stdio`, che non fa mai il login, dice che nel suo processo non c'è alcuna lettura della console.

## Le schermate della rete

La scheda UniFi ha sei viste e un selettore di console. Tutto ciò che mostra è l'ultima lettura della console da parte del driver. Lasciarla aperta non costa nulla alla console e non può provocare un 429. Richiede i dati a HotLoop ogni pochi secondi e ridisegna solo quando qualcosa è cambiato. Una mappa che qualcuno ha spostato in un angolo resta dove l'ha messa.

- **Panoramica.** C'è una scheda per console, e quella di un gateway si apre con la barra WAN, un segmento per ogni WAN. Un segmento è verde quando il controllo di stato del gateway dice che la WAN è viva, rosso quando non lo è. Quello che porta il traffico è cerchiato. Quando il sito lavora su un backup l'intera barra diventa ambra e dice quale e da quando. Quel «da quando» è il momento in cui HotLoop l'ha letto così per la prima volta, non quello in cui il gateway ha commutato. Un HotLoop avviato quando il sito era già sul 5G lo dice dal proprio avvio: non stampiamo un'ora che non abbiamo. Sotto vedi i dispositivi online, i client cablati e wireless e i client per rete, oltre ai dispositivi che la console ha perso e agli ultimi eventi. Una WAN di cui la console non dice nulla è grigia e riporta «nessuna vitalità segnalata», mai verde. Ogni WAN che riporta una latenza ha una traccia accanto al numero: è la stessa linea che disegnano i riquadri delle entità, dal buffer di HotLoop per quel tag. Ogni WAN viva ha anche un download e un upload, ciascuno con la sua traccia, presi dai contatori del gateway stesso, in Mbit/s o Gbit/s. Un amministratore trova **Crea gli allarmi di base** in fondo alla scheda, vedi [gli allarmi di base](#gli-allarmi-iniziali).
- **Mappa.** Va da sinistra a destra a partire dal gateway e si dispone sempre nello stesso modo. È un albero ordinato, senza fisica: una lettura disegna un'immagine e un monitor a parete resta fermo. I cavi sono il `downlink_table` della console stessa: uno switch è collegato a un altro solo perché lo dice la console. Un dispositivo che nessuno elenca come collegato a qualcosa sta per conto suo e dice «nessun uplink elencato». HotLoop non lo appende al gateway a intuito, perché un'ipotesi sbaglierebbe dove va la rete del PLC. I client cablati stanno sullo switch e sulla porta in cui la console li ha appresi. Quelli wireless stanno sul loro AP e SSID, contati in un chip sulla scheda. Clicca un dispositivo e tutto ciò che non è a valle si attenua. Il pannello laterale elenca ciò che è a valle, i suoi client e le linee dell'albero Plant che alimenta, cioè i dispositivi HotLoop collegati a un client sottostante, ciascuno con il percorso di impianto in cui si trova. La mappa si ingrandisce e si sposta: pizzica con due dita, trascina con una, oppure ctrl e rotella. Il pizzico di un trackpad zooma attorno al puntatore, e funzionano anche i pulsanti più, meno e Fit. Si va dall'intera mappa fino a otto volte. È SVG puro, quindi resta nitida a qualsiasi scala. Dove la metti resta mentre la schermata si aggiorna. Un trascinamento che finisce su un dispositivo non lo seleziona. **Plant overlay** mette i dispositivi HotLoop collegati a un client in un riquadro tratteggiato per ogni linea dell'albero Plant. Il riquadro sta a destra della rete e porta il percorso della linea. Ogni dispositivo ha un cavo verso la porta dello switch in cui è collegato. Mostra anche ciò che la rete dice di lui (su, giù o non visto) e ciò che ne dice HotLoop. Un dispositivo collegato ma su nessuna linea sta in un riquadro chiamato «Fuori dall'albero Plant». Resta acceso una volta che l'hai acceso. Due console sono un'unica immagine: un box di un'altra console che HotLoop legge è disegnato qui con il suo sottoalbero, tratteggiato e marcato «console separata». Questa console lo elenca come client cablato. La mappa si esporta come SVG per il raccoglitore del sito.
- **Dispositivi.** È una tabella, e cliccando un dispositivo si apre il suo frontale. Il frontale disegna le porte come il pannello anteriore: uno switch piccolo ha una riga, 24 e 48 porte ne hanno due, con le dispari sopra le pari. Il verde indica un link e il grigio nessuno. Il rosso indica una porta che era su ed è caduta, e HotLoop ricorda che era su da quando ha iniziato a osservare. Il tratteggio indica una porta disabilitata. Un fulmine PoE segna il PoE, con i watt nel tooltip e nel dettaglio della porta, e una freccia segna l'uplink. Clicca una porta per vedere chi c'è sopra e cosa vi è collegato, insieme a modalità PoE, watt e traffico, con una traccia di ciò che riceve e invia. Un dispositivo che la console ha perso non mostra numeri né collegamenti di porta, perché ciò che ha detto per ultimo non è più attuale.
- **Client.** Cerca per nome, MAC o IP, e ogni client mostra dove si trova e quando la console lo ha visto l'ultima volta. Su una rete OT mostra noto o sconosciuto, e il dispositivo HotLoop collegato. Gli amministratori accettano uno sconosciuto dalla riga.
- **Reti.** Ha l'interruttore OT per rete e «accetta tutto così com'è», che modificano il registro di HotLoop, non la console.
- **WiFi.** Gli SSID, se ciascuno trasmette, su quale rete si trova e quanti client ha. Se la console non mostra all'account le sue reti wireless, la schermata lo dice invece di affermare che non ce ne sono.

Le route dietro tutto questo sono `GET /api/unifi/consoles`, `.../overview`, `.../topology`, `.../devices`, `.../wifi` e `.../events`, documentate in [L'API HTTP](/it/iot/api/).

### Gli allarmi iniziali

Sono gli allarmi che uno stabilimento vuole sulla sua rete prima ancora di averci pensato. HotLoop li crea da ciò che la console ha adesso. **Crea gli allarmi di base** nella Panoramica (oppure `POST /api/unifi/{id}/starter-alarms`, vedi [L'API HTTP](/it/iot/api/)) crea:

| Allarme | Su | Priorità | Ritardo di attivazione |
|---|---|---|---|
| un dispositivo offline | `d.<mac>.online`, per ogni switch, AP e gateway adottato | 2 | 60 s, così il riavvio per un firmware non avvisa nessuno |
| un uplink giù | `p.<mac>.<nn>.up` sulla porta con cui ogni dispositivo è collegato al suo livello superiore | 1 | 10 s |
| un gateway su una WAN di backup | `d.<mac>.wan.failover`, per un gateway con due o più WAN | 2 | 30 s |
| una porta PoE oltre un limite | `p.<mac>.<nn>.poe_w`, solo quando indicate un limite in watt | 3 | 30 s |

Sono normali definizioni di allarme: puoi metterle in pausa, riconoscerle, modificarle o cancellarle, e inviarle a Discord. Premere di nuovo dopo aver adottato altri apparati aggiunge solo quelli nuovi. Un tag che ha già un allarme, fatto a mano o da una pressione precedente, viene lasciato stare. L'allarme PoE prende un limite che dai tu, non uno scelto da HotLoop: nessuna console che leggiamo dice qual è il budget di una porta, e un numero indovinato diventerebbe un numero di cui qualcuno si fida. Il pulsante non crea «Dispositivo sconosciuto su una rete OT» né «un client sorvegliato fuori dalla rete»: HotLoop crea quei tag quando una rete è OT o un dispositivo è sorvegliato o collegato.

## Eventi

Il websocket degli eventi della console condivide la sessione di ogni altra chiamata. Il suo percorso è `/proxy/network/wss/s/<site>/events` su UniFi OS e `/wss/s/<site>/events` sull'applicazione self-hosted. Non fa mai il login da solo. Un handshake rifiutato con 401 passa dallo stesso limite di login di una lettura, e HotLoop aspetta la fine di un login rifiutato invece di riprovare.

**Il polling resta la verità.** Un evento non scrive mai un tag, e fa questo:

1. Arriva nel **registro** nell'istante in cui compare, con la frase del controller («Switch[...] was disconnected») e la sua chiave. Uno switch che cade si vede sulla linea del tempo quando succede, non quando se ne accorge il polling successivo. Viene archiviato sotto lo switch, l'access point o il gateway a cui si riferisce, non sotto il dispositivo della console: la console è il box su cui gira il controller, non ciò che è caduto. Un evento che nomina solo un client viene archiviato sotto lo switch o l'AP in cui l'ha collocato l'ultima lettura: la console dice chi è entrato, non dove. Se il client è nuovo, aspetta fino a trenta secondi la lettura che l'evento ha appena richiesto. Se quella lettura non contiene mai il client, l'evento va sotto la console. Il filtro Dove del registro trova un evento a partire dall'impianto: parti da un dispositivo HotLoop collegato al suo client, o dallo switch in cui la console mette quel client. Puoi partire anche da ogni switch tra quello e il gateway, secondo la tabella dei downlink della console stessa. Uno switch caduto compare sulla linea del tempo di ogni linea che alimenta e di nessuna che non alimenta. Chiedere della console stessa funziona come sempre: il registro di sistema per `subject` uguale all'id della console restituisce tutti i suoi eventi, compresi quelli per switch, e lo stesso fa il registro con la console tra i dispositivi nell'ambito.
2. Va nel log che mostra la Panoramica e in `site.last_event` e `d.<mac>.last_event`. Un'automazione può partire dall'uno o dall'altro.
3. Chiede subito la lettura successiva. Il limite minimo di lettura è dieci secondi, e un evento lo porta a cinque: così tag ed entità si allineano alla lettura seguente, non fino a dieci secondi dopo. Una rete WiFi affollata invia un evento per ogni telefono che passa, e la console non viene letta per ciascuno.

Il controller segnala gli eventi che indicano un problema (`is_negative`), e nel registro sono avvisi. Uno switch che perde il contatto lo è, un client che si disconnette no. Tutto il resto è informazione, comprese le chiavi che HotLoop non ha mai visto.

**Un websocket morto costa velocità, mai correttezza.** Si riconnette con un'attesa crescente da due secondi a un minuto, e invia ping. Un flusso che non risponde per 90 secondi è morto, qualunque cosa dica la rete, quindi HotLoop lo chiude e lo riapre. Finché è giù, `site.events_live` legge 0 e la Panoramica dice «solo polling» con il motivo. Il polling va avanti esattamente come prima.
## Prese della PDU SmartPower

Un PDU SmartPower viene adottato nella Network Application come qualsiasi dispositivo. Il suo `outlet_table` crea i tag delle sue prese, nello stesso dispositivo. Una presa è `o.<mac>.<nn>.…`:

| Tag | Scrittura | Che cos'è |
|---|---|---|
| `o.<mac>.<nn>.on` | `true` o `false` | Il relè della presa. Scriverlo commuta la presa: l'intero array `outlet_overrides` della PDU viene letto prima e rimandato con l'unica modifica (il PUT della console sostituisce l'array, quindi altrimenti il nome di una presa andrebbe perso). |
| `o.<mac>.<nn>.cycle` | `true` | Spegne la presa, aspetta cinque secondi e la riaccende. La presa viene sempre riaccesa, anche se la richiesta viene annullata a metà. Al massimo una volta ogni 15 minuti, lo stesso tempo di riposo del ciclo di alimentazione di una porta, mantenuto allo stesso modo. Legge 0. |
| `o.<mac>.<nn>.power_w`, `.current_a`, `.voltage_v`, `.pf` | | Ciò che misura la presa. |
| `d.<mac>.pdu_power_w` | | L'assorbimento totale della PDU, che alimenta il lavoro sull'energia. |

Una presa può alimentare una macchina. Perciò qui nulla ne commuta una finché una persona non ha armato quel tag, e ogni scrittura passa dal gate. Il ciclo proprio della presa (il ripristino automatico del PDU, `cycle_enabled`) non viene toccato. I test del PDU girano contro una console che mantiene lo stato e accetta il PUT. Una console apprende la tabella delle prese di un PDU solo dall'inform del dispositivo stesso, e i test gliela forniscono in quel modo.

## UniFi Protect

Un dispositivo separato con protocollo `unifi-protect`, perché Protect ha la sua API e la sua chiave. Vedi [Driver nativi](/it/iot/protocols/#unifi-protect) per tag, eventi e scritture. L'Integration API è quella documentata dalla console (`/proxy/protect/integration/v1`, la chiave nell'header `X-API-KEY`). La chiave si crea nella pagina Integrations della console. Puoi revocarla da sola, senza toccare il login Network. Il certificato è fissato come per il dispositivo Network. Il movimento delle telecamere richiede il websocket degli eventi: finché è giù, il movimento della telecamera legge non valido e `site.events_live` legge 0. Lo stato proprio dei sensori è nel record REST e resta valido.

## UniFi Access

È un dispositivo separato, protocollo `unifi-access`, con il suo token API e la porta 12445 (vedi [Driver nativi](/it/iot/protocols/#unifi-access)). Sbloccare è una scrittura come un'altra: una persona arma `door.<id>.unlock`, e Safe writes e l'audit si applicano, che si tratti dello schermo, di un'automazione o di MCP.

## Contro cosa è stato eseguito

Il driver UniFi e le schermate sono stati eseguiti su vere Network Application UniFi e console UniFi OS, in sola lettura con un account View Only, e su hardware reale il 2026-11-17: l'accesso e la sua sessione unica, i tag di dispositivo, porta, PoE, WAN e client, il flusso di eventi dal vivo e le schermate costruite su di essi.
