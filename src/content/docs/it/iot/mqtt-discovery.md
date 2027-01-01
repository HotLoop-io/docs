---
title: "Rilevamento MQTT"
description: "Puntate ESPHome, Zigbee2MQTT, Tasmota o uno Shelly al broker e compare da solo, in sola lettura finché un admin lo accetta e arma ogni punto."
---

:::note[Comprende anche ciò che sta arrivando]
Questa pagina comprende anche alcune novità successive a HotLoop core 4.33.1, l'ultimo rilascio. Alcune parti potrebbero non essere in ciò che hai installato. Le [note di rilascio](/it/releases/) dicono cosa è cambiato.
:::

Puntate un dispositivo al broker di HotLoop e compare. I suoi sensori leggono, i suoi interruttori mostrano il loro stato, le sue entità hanno i nomi, le unità e le classi che ha annunciato. Nessuno digita un elenco di tag.

La discovery non comanda mai nulla da sola. Ogni punto che crea è di sola lettura, e resta tale finché un amministratore non accetta il dispositivo. Poi l'amministratore arma ogni punto a mano, guardando il topic esatto a cui andrà il comando. Un dispositivo che si annuncia è un dispositivo che ti dice cos'è. È utile. Non gli dà il diritto di azionare un relè del tuo stabilimento.

Questa è la regola per uno stabilimento, ed è quella predefinita. Una casa è l'unico posto in cui viene invertita: vedi [Il profilo domestico](#il-profilo-domestico).

## Il profilo domestico

Un'installazione domestica (`profile: home` nel chart, `HOTLOOP_PROFILE=home`) non segue la regola precedente. Accetta ogni dispositivo che trova e arma ogni punto che accetta un comando, serrature e porte comprese, e attiva le scritture (`HOTLOOP_ALLOW_WRITES` è true per impostazione predefinita in questo caso; una distribuzione che dice false mantiene false).

Perché. La regola è giusta dove qualcuno in uno stabilimento sa quale punto di un dispositivo muove l'acciaio. In una casa, chi collega la luce è la persona che avrebbe cliccato su accetta e arma, per ogni punto di ogni dispositivo, e a un proprietario che deve cercare una schermata prima che "spegni la luce" funzioni non è stata data una casa. Quindi un'installazione domestica controlla ogni dispositivo che trova.

Cosa fa, esattamente:

- Ogni dispositivo scoperto che è diventato un dispositivo (una sorgente con `autoCreate`, come lo è il broker incorporato) viene accettato, come attore `home profile`, entro pochi secondi dal suo primo annuncio.
- Ogni punto di un componente che ha un topic di comando viene armato, con la stessa chiamata allo store che fa l'editor dei tag, e compare la sua entità di controllo. Un sensore senza topic di comando non ha nulla da armare e resta in sola lettura.
- Ogni tag viene armato una sola volta. Un punto che una persona disattiva resta disattivato, e un dispositivo che una persona ha accettato da sé le resta in carico.
- Ognuna di queste azioni è una riga di audit sul dispositivo, "home profile armed N point(s)", e le scritture stesse passano per la stessa porta di scrittura, con gli stessi controlli di intervallo e lo stesso audit di qualsiasi altra.

Ciò che non cambia: uno stabilimento, un dispositivo Edge e ogni installazione senza il profilo mantengono la regola sopra. Mantengono anche `safety.allowWrites: false`. Ciò che una persona può comandare resta affare dei ruoli di HotLoop. Un bambino continua a non poter aprire la porta, perché il ruolo contiene solo `light`, `fan` e `switch` ([Autenticazione e utenti](/it/iot/authentication/)). Il profilo arma i punti, e il ruolo della persona decide chi può usarli.

## Quali dispositivi si annunciano da soli

Il formato è quello dei topic come `homeassistant/sensor/kitchen/power/config`. Porta il nome del progetto che lo ha definito. HotLoop lo parla perché lo pubblicano i produttori, e questa è tutta la relazione.

| Publisher | Come arriva qui | Contro cosa lo testiamo |
|---|---|---|
| **ESPHome** (il suo componente `mqtt:`) | per componente, attivo per impostazione predefinita, retained | output registrato di nodi reali (vedi sotto) |
| **Zigbee2MQTT** | per componente, con template su quasi tutto | output registrato di installazioni reali |
| **Tasmota** | il suo formato, sotto | output registrato di nove dispositivi reali |
| **Shelly** (Gen2, Gen3, Gen4) | nessun annuncio; appreso dagli stati che pubblica, sotto | output registrato di quindici serie di messaggi reali e la documentazione del costruttore |
| Qualsiasi altro che pubblica il formato | lo stesso | le regole del formato stesso |

ESPHome è vincolato a registrazioni di nodi reali, come Zigbee2MQTT.

Le registrazioni sono messaggi pubblicati da un'installazione reale. Chi la gestiva li ha catturati, annotando produttore, versione e dispositivo e senza cambiare altro che gli spazi del JSON.

## Tasmota

Il Tasmota attuale non pubblica il formato `homeassistant/`, perché la sua documentazione dice che è stato rimosso da ogni build. Ciò che pubblica, retained, è il suo formato:

- `tasmota/discovery/<MAC>/config`: il dispositivo (il suo topic, il suo schema di full topic, i suoi relè e luci, le sue parole di acceso e spento, le sue parole di last will);
- `tasmota/discovery/<MAC>/sensors`: ciò che i suoi sensori leggono in quel momento.

Entrambi sono scritti da `TasDiscovery` in `xdrv_12_discovery.ino` di Tasmota (letto su arendst/Tasmota `development` 5c295fb, 2026-10-12). HotLoop trasforma i due negli stessi componenti che crea ogni altro publisher. Tutto il resto è un unico percorso di codice: la schermata Discovered, l'accettazione, l'armamento, Safe writes e la lettura. Il MAC è l'identità del dispositivo. Un dispositivo che si annuncia anche nel formato `homeassistant/` (un vecchio firmware con SetOption19) è lo stesso dispositivo.

| Tasmota dice | HotLoop crea |
|---|---|
| un relè (`rl` 1) | un interruttore: legge `stat/<topic>/POWER` (`POWER1`, `POWER2` e così via quando ce n'è più d'uno), con le parole di acceso e spento del dispositivo; comanda `cmnd/<topic>/POWER[n]` con ON oppure OFF |
| una luce (`rl` 2) | una luce: acceso e spento allo stesso modo. Con un solo dimmer, il suo livello è la chiave `Dimmer` di `tele/<topic>/STATE`, da 0 a 100, e si imposta con `cmnd/<topic>/Dimmer` |
| ogni numero nel messaggio dei sensori | un sensore ciascuno, letto da `tele/<topic>/SENSOR` dal suo percorso (`ENERGY` `Power`, `SCD40` `CarbonDioxide`), con l'unità e la classe che Tasmota dà a quel nome. L'array di un contatore trifase è un sensore per fase |
| il suo last will | disponibilità: `tele/<topic>/LWT`, con le parole Online e Offline del dispositivo |

I topic sono costruiti come li costruisce Tasmota: il suo full topic con `%prefix%` e `%topic%` riempiti. Un dispositivo il cui proprietario ha cambiato il full topic legge e comanda sui topic che usa davvero. Esempi sono `tasmota/35D7A0/%prefix%/` e `bi/test/%topic%/%prefix%`.

HotLoop dice ciò che non legge, nei problemi della sorgente, e non tace mai al riguardo. Vale per tapparelle, un ingresso interruttore, un pulsante, un iFan e una telecamera, e per i colori di una luce colorata e la luminosità di un dispositivo con più di una luce. Nelle registrazioni nulla mostra che uno di questi funzioni, quindi qui non si afferma di leggerli.

**La richiesta.** Tasmota segnala un relè quando cambia e tutto il resto ogni cinque minuti. Quando un dispositivo inizia a essere letto, HotLoop invia quindi un messaggio vuoto a `cmnd/<topic>/POWER`. Tasmota risponde con lo stato di ogni relè e non muove nulla. Senza di esso, un dispositivo che non è cambiato legge sconosciuto fino a cinque minuti dopo l'avvio di HotLoop. Il messaggio è vuoto e va a un topic che termina con `POWER`. Una sorgente in sola ascolto non invia nulla.

**La luminosità di una luce** arriva con la telemetria di Tasmota, ogni cinque minuti a meno che il `TelePeriod` del dispositivo sia più breve. Non arriva nel momento in cui cambia. Accensione e spegnimento arrivano subito.

**Su ogni broker** il formato è un interruttore (`tasmota` sul broker, in Impostazioni, MQTT). Un broker aggiunto adesso lo ha attivo, e il broker integrato lo ha sempre. Un broker già esistente continua ad ascoltare esattamente come prima, quindi resta spento finché qualcuno non lo accende. Spento significa che HotLoop non si iscrive nemmeno a `tasmota/discovery/#` lì.

Una configurazione non è affidabile, come tutte le altre. HotLoop rifiuta ciascuno di questi casi indicandone il motivo, e non crea nulla:

- un messaggio pubblicato sotto un MAC diverso da quello che nomina;
- un full topic senza `%topic%`, o con un carattere jolly;
- un topic con una barra al suo interno;
- una parola di accensione con un apice;
- una versione che non conosce.

 Un nome di sensore con un apice non arriva mai a un modello.

**Contro cosa è stato testato.** I messaggi reali di nove dispositivi, catturati dalla console stessa di Tasmota:

| Registrazione | Dispositivo | Fonte |
|---|---|---|
| esp32-8relay-13.4.0 | scheda ESP32, 8 relè, Tasmota 13.4.0 | github.com/arendst/Tasmota/issues/20953 |
| esp32-zigbee-gateway-reboots-15.3.0.1 | ESP32 senza relè, tre avvii | github.com/arendst/Tasmota/issues/24487 |
| esp8266-sps30-scd40-airsensor-14.1.0 | sensore di CO2 e particolato, 14.1.0 | github.com/arendst/Tasmota/issues/24780 |
| esp8266-sps30-scd40-airsensor-15.4.0-invalid-json | la stessa scatola con 15.4.0, il cui firmware pubblicava JSON con una virgola finale | la stessa segnalazione |
| nous-a1t-energy-plug-14.5.0 | presa NOUS A1T con misura dell'energia | github.com/arendst/Tasmota/issues/23094 |
| olimex-esp32-poe-counter-custom-fulltopic-14.5.0 | contatori e un contatore trifase, full topic modificato | github.com/arendst/Tasmota/issues/23775 |
| shelly-dimmer2-15.3.0.3 | Shelly Dimmer 2 con Tasmota | github.com/arendst/Tasmota/issues/24560 |
| tuyamcu-energy-meter-custom-fulltopic-14.5.0 | contatore di energia TuyaMCU, full topic modificato | github.com/arendst/Tasmota/issues/23165 |
| wemos-2relay-15.1.0.1 | due relè, dal log della console dell'autore stesso di Tasmota | github.com/arendst/Tasmota/issues/24006 |

Oggi questo è verificato su registrazioni dell'output di dispositivi reali. Le registrazioni lasciano fuori due cose. La prima è la luminosità, perché la riga `tele/STATE` del dimmer era illeggibile nel suo log d'origine: la sua chiave `Dimmer` si trova nello `STATUS11` della stessa registrazione, che Tasmota costruisce con la stessa funzione. La seconda è la risposta alla richiesta di stato. Le registrazioni mostrano la domanda e la risposta dalla console di Tasmota, ma non HotLoop che chiede: quel passaggio non è quindi dimostrato qui.

## Shelly

Uno Shelly Gen2, Gen3 o Gen4 non annuncia nulla. Non c'è un topic di configurazione da aspettare. Con MQTT attivo e le notifiche di stato attive, il dispositivo pubblica lo stato completo di ogni componente su `<prefix>/status/<component>` a ogni cambiamento. I componenti sono `switch:0`, `cover:0`, `light:0`, `input:0` e un `boolean:200` virtuale. La sua last will va su `<prefix>/online`. HotLoop conosce quindi il dispositivo da ciò che dice: i componenti che ha pubblicato, i campi che ciascuno ha portato e il MAC dal suo stato `sys`. Il prefisso è per impostazione predefinita l'id del dispositivo (`shellyplus2pm-485519968144`), cioè il suo modello e il suo MAC. Un dispositivo sul prefisso predefinito non aspetta `sys`. Un dispositivo su un prefisso digitato da qualcuno (`ShellyLichtGarten`) deve pubblicare prima `sys`. Fino ad allora HotLoop non può distinguerlo da un altro: i problemi della sorgente lo nominano e HotLoop non crea nulla.

Ciò che è stato appreso viene conservato, per prefisso, e può solo crescere. Un componente che tace non è stato rimosso. Uno stato con meno contenuto del precedente non toglie nulla. Un riavvio non fa quindi perdere pezzi a un dispositivo. Tutto il resto segue il percorso di ogni altro editore: la schermata Discovered, l'accettazione, l'armamento di ogni punto, Safe writes e la lettura.

| Shelly dice | HotLoop crea |
|---|---|
| `switch:n` con un `output` | un interruttore: legge `output` da `<prefix>/status/switch:n`; comanda `<prefix>/command/switch:n` con `on` oppure `off` |
| `light:n` | una luce allo stesso modo, con `set,true` e `set,false`; con `brightness` nel suo stato, un livello da 0 a 100, inviato come `set,true,<level>` |
| `cover:n` | una tapparella: legge `state` (open, closed, opening, closing, stopped) e invia `open`, `close` e `stop`. Una tapparella che dice `pos_control` è calibrata, quindi legge anche `current_pos` e riceve `pos,<n>`; una che non lo è apre e chiude soltanto |
| `apower`, `voltage`, `current`, `freq`, `pf`, `aenergy.total`, `temperature.tC` su un switch, light o cover | un sensore ciascuno, in W, V, A, Hz, Wh e gradi C, con la classe che la documentazione di Shelly dà loro |
| `input:n` | un sensore binario del suo `state` |
| `devicepower:n`, `voltmeter:n`, `illuminance:n`, `presencezone:n` | sensori e sensori binari di batteria, alimentazione esterna, tensione, livello di luce, presenza e numero di oggetti |
| `boolean:n`, `number:n`, `enum:n` (componenti virtuali) | sensori in sola lettura. Impostare un componente virtuale è una chiamata RPC, che questo non fa, e ciascuno è indicato nei problemi della sorgente |
| il suo last will `online` | disponibilità, con i `true` e `false` propri di Shelly |

La pagina MQTT del produttore elenca questi comandi sotto MQTT Control, e i test tengono HotLoop a quell'elenco. Un interruttore accetta `on`, `off` e `toggle`. Una luce accetta `set,<bool>,<brightness>`, e una tapparella accetta `open`, `close`, `stop` e `pos,<n>`. Ognuno è una scrittura che passa dal gate, armata da una persona.

**La richiesta.** Uno Shelly pubblica un componente quando cambia, quindi un dispositivo invariato leggerebbe sconosciuto fino ad allora. Quando un dispositivo inizia a essere letto, HotLoop invia `status_update` a `<prefix>/command`. La stessa pagina dice che questo fa pubblicare al dispositivo lo stato dei suoi componenti e non muove nulla. È quella sola parola, inviata a un topic che termina con `/command`, mentre una sorgente in sola ascolto non invia nulla. Succede ogni volta che la lettura del dispositivo parte, quindi armare più punti di fila fa la richiesta più volte.

**Cosa va attivato sul dispositivo.** Attiva MQTT, con l'indirizzo del broker, e le notifiche di stato (`status_ntf`), e per i comandi attiva il controllo (`enable_control`). Il broker di HotLoop ha un profilo di login `shelly`, che prende il nome dal prefisso del dispositivo. Permette al dispositivo di pubblicare i suoi stati e di ascoltare `<prefix>/command`, e nient'altro.

**Cosa non legge.** I problemi della sorgente lo dicono, e HotLoop non tace mai. Vale per un componente di un tipo che non gli è stato mostrato, come `lora:100` su un Gen4 con l'add-on LoRa, un `pm1` e un `em`. Vale per un interruttore o una tapparella a cui manca il campo da cui si legge, e per l'impostazione di un componente virtuale. Gli eventi di ingresso (doppia pressione, pressione lunga) arrivano sul topic di notifica RPC, `<prefix>/events/rpc`. HotLoop non li legge e legge solo lo `state` di un ingresso. Un prefisso con più di due livelli (`home/garage/boiler`) non viene ascoltato; uno o due sì. Non viene inviato nulla via RPC.

**Su ogni broker** è un interruttore (`shelly` sul broker, in Impostazioni, MQTT). Un broker aggiunto adesso lo ha attivo, e il broker integrato lo ha sempre. Un broker già esistente continua ad ascoltare esattamente come prima, quindi resta spento finché qualcuno non lo accende. È un interruttore perché i topic su cui ascolta, `+/status/+`, sono ampi. Un broker che trasporta altro sotto `*/status/*` lo vuole spento. Spento significa che HotLoop non si iscrive a quei topic lì.

Non è affidabile, come ogni altro topic. HotLoop ignora ciascuno di questi casi:

- un prefisso che non è fatto di lettere, cifre e `_.-`;
- un componente che non è `kind:number`;
- un payload che non è un oggetto, o supera 64 KiB;
- un dispositivo che dichiara più di 64 componenti;
- più di 512 dispositivi appresi contemporaneamente.

Rifiuta una struttura conservata sotto un prefisso che dichiara di essere un altro.

**Contro cosa è stato testato.** Quindici serie di messaggi reali e la documentazione stessa del costruttore.

| Registrazione | Dispositivo | Fonte |
|---|---|---|
| plus-1-fw1.4.2-switch-rpc | Plus 1, firmware 1.4.2 | github.com/iobroker-community-adapters/ioBroker.shelly/issues/1055 |
| plus-2pm-cover-mode | Plus 2PM come tapparella, calibrata | lo stesso repository, issues/1088 |
| 1pm-mini-gen3-fw2.0.0-switch | 1PM Mini Gen3, 2.0.0 | lo stesso, issues/1592 |
| 2pm-gen3-fw2.0.1-beta3-switch | 2PM Gen3, 2.0.1-beta3, due canali | lo stesso, issues/1627 |
| 2pm-gen4-lora-addon | 2PM Gen4 con il modulo LoRa | lo stesso, issues/1349 |
| plug-s-gen3-fw2.0.1-beta1-switch | Plug S Gen3 | lo stesso, issues/1594 |
| pro4pm-gen2-fw2.0.1-switch-set | Pro 4PM, 2.0.1, con il MAC dell'autore oscurato | lo stesso, issues/1640 |
| pro-dimmer-2pm-fw1.3.0-light | Pro Dimmer 2PM | lo stesso, issues/974 |
| dimmer-gen3-light-sys | Dimmer Gen3 | github.com/enesbcs/shellyteacher4domo/issues/65 |
| pill-gen3-fw1.8.99 | Pill, 1.8.99, con un voltmetro | il repository ioBroker, issues/1232 |
| presence-gen4-fw2.1.99-dev | Presence Gen4, tre zone | lo stesso, issues/1228 |
| frankever-sprinkler-virtual-components | un controller di irrigazione con un prefisso proprio, componenti virtuali | lo stesso, issues/1207 |
| official-docs-component-status | gli esempi di componenti del costruttore: Plus 1PM, Plus 2PM, H&T, Pro 1, WDUS | shelly-api-docs.shelly.cloud |
| official-docs-mqtt-control | i comandi MQTT Control del costruttore | lo stesso |
| official-docs-mqtt-page, official-docs-notifications | la pagina MQTT del costruttore e i suoi esempi di notifica | lo stesso |

Due di essi non possono diventare un dispositivo, e i test lo dicono. Il prefisso del Pro 4PM contiene l'oscuramento di chi ha postato il messaggio (`xxxx`) e non ha `sys`. Quello della luce del giardino è un prefisso a sé, anch'esso senza `sys`. Entrambi aspettano il loro MAC, come farebbe un dispositivo vero.

**Questo è verificato su registrazioni e documentazione, non su uno Shelly sul banco.** Qui non ce n'è ancora uno: gli stati sono quindi quelli che dispositivi reali hanno pubblicato. I topic che HotLoop legge sono topic che quei dispositivi hanno usato. I comandi sono nelle forme che il produttore documenta. Le registrazioni non mostrano un comando che muove un relè, né una tapparella che va a una posizione, né la risposta a `status_update`. Quando uno Shelly sarà sul banco, sono le tre cose da provare per prime.

## Cosa succede quando qualcosa si annuncia

1. **Compare.** Sul broker integrato, un dispositivo che si annuncia è subito un dispositivo HotLoop. Ha il protocollo `mqtt` e non è collocato nell'albero. Prende il nome con cui si è chiamato (`kitchen-plug`, poi `-2` in caso di collisione). Legge. I suoi tag prendono il nome che ha annunciato (`power`, `relay`). Le sue entità ricevono il nome, la classe del dispositivo, la classe di stato, l'unità, la categoria e l'icona che la configurazione ha dato loro. Un'entità che la configurazione disattiva per impostazione predefinita parte disattivata.
2. **Nulla è armato.** Ogni tag nasce di sola lettura. Un interruttore, un numero o un testo riceve subito la sua entità di controllo, non armata (`armed: false`). Una schermata o un'automazione può nominare `switch.kitchen_plug_relay` fin dal primo giorno. Comincia a funzionare nel momento in cui una persona arma il punto, e non prima.
3. **Decide un amministratore.** Dispositivi, Discovered. La pagina mostra chi l'ha annunciato (sul broker integrato, il login e il client id che hanno pubblicato la sua configurazione). Elenca ogni componente che il dispositivo creerebbe e ogni topic che legge. Dà ogni topic di comando per intero, e cosa guardare:

   - un topic di comando al di fuori dei topic che il componente legge (una "lampada" i cui comandi vanno a `cmnd/boiler/POWER`);
   - un topic di comando all'interno del prefisso di rilevamento, o uno che anche un altro dispositivo rivendica;
   - una configurazione che chiede comandi retained, perché un comando retained si ripete a ogni riconnessione del dispositivo;
   - template che HotLoop non sa valutare, e chiavi di configurazione che il formato non definisce.

   **Accetta** lo tiene in lettura e rende armabili i suoi punti, uno alla volta, nell'editor dei tag. Non arma nulla. Se il dispositivo ha suggerito un'area e un nodo dell'albero ha esattamente quel nome, la finestra di accettazione la precompila. Un publisher non può archiviarsi da solo sotto Sala caldaie: una persona clicca accetta. **Ignora** elimina il dispositivo, i tag e le entità (la storia resta, come per ogni dispositivo) e lo tiene eliminato quando si annuncia di nuovo. Cancellare un dispositivo scoperto equivale a ignorarlo, perché uno che continua ad annunciarsi tornerebbe subito.

## Cosa succede quando un dispositivo cambia il suo annuncio

**Un login diverso viene trattenuto per la revisione, qualunque cosa dica.** Sul broker integrato, un dispositivo ricorda il login con cui è stato accettato. Un altro login che annuncia lo stesso dispositivo viene trattenuto per la revisione, con i due login affiancati. Vale anche quando la configurazione è identica parola per parola, e il log riceve un avviso. O qualcuno ha spostato il dispositivo a un nuovo login, o un login sta annunciando un dispositivo che non è suo. Applica, e il nuovo login diventa quello da cui è accettato. Rifiuta, e quel login che annuncia la stessa cosa resta rifiutato.

**Una configurazione che cambia sotto un dispositivo accettato viene trattenuta per la revisione.** La configurazione accettata continua a girare. La schermata Discovered mostra il cambiamento campo per campo, in esecuzione contro annunciato, e un amministratore lo applica o lo rifiuta. Un'unità che passa da °C a °F è il modo in cui un numero sbagliato si fa passare per affidabile. Lo stesso vale per un topic di stato puntato altrove. Applicare un cambiamento non modifica mai se un punto è armato: era la decisione di una persona e resta tale.

Un aggiornamento del firmware, un nuovo nome del dispositivo, un nuovo modello o un'icona diversa si applicano da soli. Nessuno dovrebbe dover fare clic per un cambio di versione.

Prima che qualcuno accetti un dispositivo, l'annuncio più recente si applica sempre: nessuno ci ha ancora costruito sopra.

**Una configurazione vuota ritira un componente.** I suoi punti leggono non valido, con il messaggio «ritirato dal publisher alle 14:02», e nulla viene cancellato. Un allarme su quel punto mantiene il suo bersaglio e dice perché è non valido. Se lo stesso componente torna, viene ripristinato. Finché non invia un nuovo valore legge «annunciato di nuovo dopo un ritiro; in attesa del prossimo valore». Non spaccia mai per attuale il valore di prima della sua uscita. Un dispositivo che nessuno ha accettato e che ritira tutti i suoi componenti sparisce, perché nessuno ci ha costruito sopra.

**Quando Zigbee2MQTT rinomina un dispositivo**, cancella i suoi vecchi topic di configurazione e ne annuncia di nuovi con gli stessi ID univoci. HotLoop identifica i componenti dall'ID univoco: è quindi un ritiro e un ripristino a un secondo di distanza, e nulla va perso.

## Come legge un dispositivo scoperto

Uno stato passa dal template di valore del componente, se ne ha uno, e poi dalla corrispondenza propria del componente: un sensore binario usa `payload_on`/`payload_off` (`ON`/`OFF` per impostazione predefinita). Un interruttore usa `state_on`/`state_off`. Un numero si legge come numero, e una selezione come una delle sue opzioni. **Tutto ciò che non corrisponde è una lettura non valida con il suo motivo**, mostrato sul riquadro:

- `"CLOSE" is neither payload_on "CLOSED" nor payload_off "OPEN"`
- `value_json has no key 'temperature'`
- `"unavailable" is not a number`
- `the publisher sent no value` (ha inviato `None`, `null`, nulla, o `unknown`)
- `no update for 300 s (expire_after)`

Il primo caso è reale: Zigbee2MQTT 1.41.0 annuncia così il sensore finestra di un Avatto TRV07. La persona che l'ha catturato ha aperto una segnalazione perché la finestra non compariva mai. HotLoop la mostra non valida e dice perché, invece di indovinare.

**La disponibilità** è il collegamento del dispositivo, non una lettura. Finché il dispositivo si dice offline sul suo topic di disponibilità, appare disconnesso, e lo dice con parole sue: «the device says it is offline (plug/status = offline)». Le sue entità non sono disponibili. Finché non arriva il primo messaggio di disponibilità, un dispositivo con la disponibilità configurata non è disponibile. È la regola del formato, ed è quella giusta. La sessione del broker non viene abbattuta per questo: è condivisa con ogni altro dispositivo di quel broker.

`expire_after` rende non valido un valore dopo quel numero di secondi senza aggiornamenti. `off_delay` spegne un sensore binario dopo quel numero di secondi: la configurazione dice che il dispositivo non invia mai lo spegnimento. Gli attributi JSON arrivano sull'entità, fino a 64 chiavi e 8 KiB. Gli attributi propri di HotLoop (`friendly_name`, `source`, `armed` e gli altri) vincono sempre.

Un componente senza topic di stato legge male per sempre. HotLoop non assume mai uno stato da un comando.

## Arma un comando, punto per punto

Nulla viene comandato finché tre cose non sono vere, in quest'ordine:

1. **Una persona ha accettato il dispositivo.** Fino ad allora l'editor dei tag non arma alcun punto su di esso e dice «accetta prima il dispositivo». Anche Safe writes rifiuta i suoi comandi, quindi una riga modificata a mano o un vecchio backup armato non portano a nulla.
2. **Una persona ha armato il punto**, nell'editor dei tag, uno alla volta. Prima della casella, l'editor dice dove vanno i comandi e cosa inviano: "Commands go to `plug/relay/set`, sending ON or OFF."
3. **Safe writes lascia passare il comando**, come ogni altra scrittura. Servono le scritture attive e, per un agente, l'interruttore MCP, oltre all'intervallo del tag, ai controlli propri dell'entità e a una sessione attiva. La chiamata è registrata con il suo id di chiamata, rifiutata o no, e la prova a secco pone esattamente le stesse domande.

Ciò che parte è ciò che dice la configurazione. Un interruttore invia `payload_on` e `payload_off`, un pulsante invia `payload_press` e una selezione invia l'opzione. Un numero o un testo invia il valore. Un numero intero parte come intero (`5` e non `5.0`), e il template di comando della configurazione si applica quando ce n'è uno. Un pulsante preme una volta. Il suo «rilascio» sarebbe un secondo comando che il dispositivo non ha mai chiesto: un pulsante scoperto è quindi a colpo singolo.

Una luce riceve `payload_on`/`payload_off`, e una luce con schema JSON riceve `{"state":"ON"}`. La luminosità va sul suo topic di comando della luminosità, in percentuale, scalata al `brightness_scale` della luce e arrotondata. Una luce con schema JSON riceve `{"state":"ON", "brightness":128}`. Una tapparella riceve `payload_open`, `payload_close` o `payload_stop`, e anche una posizione, scalata dalla percentuale al suo `position_closed`..`position_open` tramite `set_position_template`. Una valvola riceve i suoi payload di apertura e chiusura. Una che riporta una posizione riceve anche `position_open` e `position_closed`, una posizione sul suo topic di comando, e `payload_stop` una volta. L'arresto di una valvola scoperta è a colpo singolo, come un pulsante. Un payload che la configurazione disattiva con `null` è un comando che il gate rifiuta, con il motivo. Una tapparella senza arresto ne è un caso.

Il cancello rifiuta un comando, con il motivo, quando:

- nessuno ha accettato il dispositivo;
- il broker su cui si trova è in sola ascolto;
- il publisher ha ritirato il componente;
- il suo template di comando è fuori dal sottoinsieme ("command template not supported: filter `regex_replace` is not supported at column 12"). Non è mai "invia il valore grezzo";
- la sua configurazione non ha un topic di comando;
- la sua configurazione non ha un payload per ciò che è stato chiesto: per esempio un arresto su una tapparella la cui configurazione dice `payload_stop: null`, un'opzione che una selezione non ha, o una luminosità oltre il 100%. Il payload viene prodotto nel controllo, quindi anche la prova a secco dice no.

**I comandi retained seguono la configurazione.** Se una configurazione chiede `retain: true`, HotLoop pubblica i comandi di quel componente come retained. Lo dice ovunque una persona decida al riguardo: la schermata Discovered lo segnala e l'editor dei tag lo dice a parole chiare. Capisci cosa significa prima di armarne uno. Il broker conserva l'ultimo comando e lo consegna al dispositivo a ogni riconnessione, anche alle tre di notte, senza la mano di nessuno su nulla. Il comando è comunque passato dal gate ed è ancora nella traccia di audit con un nome accanto. Semplicemente accade di nuovo.

Non esiste da nessuna parte un «pubblica questo su quel topic»: né nelle automazioni, né negli script, né in MCP. Sarebbe una porta di servizio attorno al gate con un nome più gentile. Nel codice, solo due cose nella scoperta pubblicano: la scrittura del driver, che solo il gate raggiunge, e la nascita. Un test di guardia controlla i tipi del pacchetto del driver e fa fallire la build se qualsiasi altra cosa chiama l'una o l'altra, e un aggiramento piantato dimostra che il test morde.

## Template

Niente Python, niente motore Jinja. Copre le ricerche, una condizione, un dizionario usato come tabella di corrispondenza e qualche filtro. Niente cicli: un template costa quanto costa la sua lunghezza.

`{% set name = value %}` è supportato, e solo in quella forma. Zigbee2MQTT scrive la modalità di ogni termostato come `{% set values = {'manual':'heat', ...} %}` e poi la consulta. Non ci si può fidare di un termostato la cui modalità non si legge. Non ci sono namespace, spacchettamento né forma a blocco. `.keys()` è supportato, ma solo a destra di `in`, perché è lì che quei template lo usano.

| <span class="sr-only">Dettagli</span> | <span class="sr-only">Dettagli</span> |
|---|---|
| Struttura | testo, `{{ expr }}`, `{% if %}` / `{% elif %}` / `{% else %}`, `{% set name = value %}`, `{# comments #}`, controllo degli spazi con `-` |
| Variabili | template di valore: `value`, `value_json` (solo quando il payload è JSON), `entity_id`, `name`; template di comando: `value`, `entity_id`, `name` |
| Espressioni | letterali, `.attr`, `['key']`, `[0]`, slice, `+ - * / // % **`, `~`, confronti, `and or not`, `in`, `x if c else y`, `.get(key, default)` su una mappa, `in mapping.keys()` |
| Test | `defined`, `undefined`, `none`, `number`, `integer`, `float`, `boolean`, `string`, `mapping`, `sequence`, `true`, `false`, `eq`, `ne`, `lt`, `le`, `gt`, `ge`, `in`, `odd`, `even`, `divisibleby` |
| Filtri | `float`, `int`, `round`, `bool`, `default`/`d`, `string`, `lower`, `upper`, `capitalize`, `title`, `trim`, `replace`, `truncate`, `abs`, `length`/`count`, `min`, `max`, `tojson`, `to_json`, `from_json`, `is_defined`, `iif` |
| Funzioni | `float()`, `int()`, `bool()`, `iif()`, `min()`, `max()` |

Dove il formato documenta un filtro diversamente dal Jinja standard, HotLoop segue il formato. Quello che conta: **`float` e `int` senza valore predefinito falliscono** su ciò che non è un numero. Il Jinja standard restituisce in silenzio `0`, lo zero che dice che il serbatoio è vuoto quando il sensore ha smesso di rispondere.

I valori vengono resi come li rende lo `str()` di Python, perché è contro quello che sono state scritte le configurazioni di ogni publisher: `True`, `None`, `21.0` resta `21.0`. Non è estetica. Il sensore di contatto di Zigbee2MQTT annuncia `payload_on: false` e corrisponde al `False` reso.

**Una chiave mancante è un errore, a meno che tu l'abbia gestita.** Senza `temperature` nel payload, `{{ value_json.temperature }}` è una lettura non valida che lo dice. Non è mai una stringa vuota. Usa `default`, `is defined` o un semplice `{% if value_json.x %}` per gestirla.

**Fuori dal sottoinsieme, rifiutato all'arrivo della configurazione**, con il punto: «value template not supported: filter `regex_findall_index` is not supported at column 12». Il componente viene comunque creato, così puoi vedere che esiste, e legge non valido con quel motivo. Non c'è un rendering parziale al meglio né un «usa invece il payload grezzo». Due template reali vengono rifiutati. `now()` è uno, perché il suo valore dipende da quando HotLoop l'ha valutato, non dal dispositivo. L'altro è un template di evento Zigbee2MQTT che costruisce pattern regex con namespace e `regex_findall`.

Limiti: 4 KiB di template, 32 livelli di annidamento, 64 KiB di output e interi a 64 bit. Un overflow è un errore, mai un avvolgimento.

I filtri propri del formato, che non sono Jinja standard, hanno casi scritti a mano che citano il comportamento documentato a cui ciascuno ci vincola. Ogni template nelle registrazioni deve essere analizzato.

## Cosa costruisce HotLoop da cosa

| Componente | Tag | Entità |
|---|---|---|
| `sensor` | `float` quando ha un'unità, una classe di stato o una classe di dispositivo numerica, altrimenti `string` | sensor |
| `binary_sensor` | `bool` | binary_sensor |
| `switch` | `bool` | binary_sensor, e un'entità di controllo switch, non armata |
| `number` | `float`, con `min`/`max` della configurazione come intervallo del tag | sensor, e un'entità di controllo number, non armata, con minimo, massimo e passo |
| `text` | `string` | sensor, e un'entità di controllo text, non armata |
| `select` | `string`, che legge solo una delle sue opzioni | sensor, e un select con le opzioni della configurazione, non armato |
| `button` | `string`, che accetta una pressione e non legge nulla | un pulsante a colpo singolo, non armato (l'entità di lettura del tag stesso viene creata nascosta) |
| `light` | `bool` acceso/spento; `float` luminosità da 0 a 100 % quando ne ha una | una luce, non armata |
| `cover` | `string` di stato, che accetta anche `open`, `close` e `stop`; `float` posizione da 0 a 100 % quando ne ha una | una tapparella, non armata |
| `valve` | `string` di stato; `float` posizione da 0 a 100 % se ne riporta una; `bool` di comando (apri o chiudi) e `bool` di stop, comandati e mai letti | una valvola, non armata, con lo stop a colpo singolo |
| `event` | `string`, il tipo di evento | un evento |
| `device_automation` (un trigger) | `string`, `<type>_<subtype>` quando arriva il suo payload | un evento, uno per trigger |
| `lock` | `string`, letto con le sue parole e che accetta `lock`, `unlock`, `open` | una serratura, non armata |
| `fan` | `bool` acceso/spento; `float` velocità da 0 a 100 %; `string` preset e direzione; `bool` oscillazione, ciascuno quando ne ha uno | una ventola, non armata |
| `siren` | `bool` | una sirena, non armata |
| `scene` | `bool`, una pressione | un pulsante a colpo singolo, non armato |
| `notify` | `string`, un messaggio, comandato e mai letto | un notificatore, non armato |
| `update` | `string` delle versioni installata e più recente | un aggiornamento: attivo quando differiscono. Il suo comando di installazione non viene mai inviato |
| `device_tracker` | `string`, `home`, `not_home` o una zona | un tracker |
| `tag` | `string`, l'id del tag quando ne viene scansionato uno | un evento |
| `climate` | `string` di modalità; `float` di setpoint, setpoint basso e alto e setpoint di umidità, ciascuno con `min_temp`/`max_temp` della configurazione (o `min_humidity`/`max_humidity`) come intervallo; `float` di temperatura e umidità ambiente; `string` di modalità ventola, oscillazione e preset e di azione; `bool` di alimentazione, comandato e mai letto; ciascuno quando ne ha uno | un termostato, non armato |
| `humidifier` | `bool` acceso/spento; `float` setpoint di umidità nel suo intervallo; `string` di modalità e azione; `float` di umidità ambiente | un umidificatore, non armato |
| `water_heater` | `string` di modalità; `float` setpoint nel suo intervallo e temperatura attuale; `bool` di alimentazione, comandato e mai letto | uno scaldacqua, non armato |
| `alarm_control_panel` | `string` di stato, letto con le parole del formato e che accetta le azioni elencate in `supported_features`, ciascuna col proprio payload | un pannello di allarme, non armato |
| `vacuum` | `string` di stato, che accetta le azioni elencate in `supported_features`; `float` di batteria; `string` di velocità della ventola, ciascuno dal suo stato JSON | un aspirapolvere, non armato |
| `lawn_mower` | `string` di attività; `bool` di avvio del taglio, pausa e ritorno alla base, ciascuno una pressione sul proprio topic, comandato e mai letto | un tagliaerba, non armato |
| `camera` | `string`, un hash breve dell'ultima immagine; l'immagine stessa è tenuta in memoria | una telecamera |
| `image` | lo stesso, per un'immagine su `image_topic`; oppure `string`, l'URL da `url_topic` | un'immagine |

Una luce, una tapparella, una valvola, un evento, un trigger e le righe che li seguono nascondono le entità proprie dei tag: la cosa è una sola entità sulle schermate. Ogni tag resta armato per conto suo. Una tapparella di cui ti fidi della posizione ma non di apertura e chiusura può quindi essere esattamente così. Una cosa che acquisisce un valore dopo essere stata accettata è un cambiamento da rivedere, per esempio un firmware che inizia a riportare una luminosità. Quando una persona applica il cambiamento, l'entità riceve il ruolo insieme al tag.

I messaggi di stato di una luce con schema JSON vengono fusi, perché lo schema invia ciò che è cambiato. Un messaggio con la sola luminosità, o il solo `last_seen` di Zigbee2MQTT, lascia la luce accesa. Il suo colore, la temperatura di colore e l'effetto sono mostrati come attributi e non sono comandati. Accensione, spegnimento e luminosità sono comandati. La schermata Discovered lo dice per una luce con colore. I topic di colore di una luce con schema predefinito seguono la stessa regola: non letti, non comandati, ma elencati. Lo schema template non è supportato e lo dice. L'inclinazione di una tapparella non è letta né comandata, e lo dice.

Un trigger di dispositivo scatta solo sul proprio `payload`: Zigbee2MQTT mette ogni azione di un pulsante su un solo topic, e ogni trigger ne è una. Un trigger senza `payload` scatta su qualsiasi cosa sul suo topic.

La velocità di una ventola si legge sul `speed_range_min`..`speed_range_max` della configurazione, come fa il formato. Il primo gradino sopra lo spento è il primo per cento. Un livello che la configurazione dice impossibile è una lettura non valida che lo dice: una ventola ESPHome che annuncia quattro gradini e riporta 25 ne è un caso, e non legge mai 625 per cento.

La schermata Discovered elenca ogni topic a cui possono andare i comandi di un componente, compreso il topic della luminosità di una luce e quello della velocità di una ventola, oltre a quello principale. Segnala ogni topic che è fuori da ciò che il componente legge, dentro il prefisso, o rivendicato da un altro dispositivo.

L'intervallo del setpoint di un termostato o di uno scaldabagno è quello della configurazione. Quando la configurazione non ne dà, si applica il valore predefinito del formato: da 7 a 35 °C per un termostato e da 43,3 a 60 °C per uno scaldabagno, in °F quando la configurazione dice `temperature_unit: F`. È l'intervallo del tag: il gate rifiuta quindi 31 °C a una valvola per radiatore che arriva al massimo a 30, prima che venga inviato qualcosa. Le sue modalità sono l'elenco della configurazione, e una modalità che non elenca viene rifiutata allo stesso modo. Le schermate offrono esattamente quelle, e quando un cambiamento applicato porta una nuova modalità, la ottengono anche le schermate.

Il `code` di un pannello d'allarme è ciò che la schermata di un utente consumer chiede prima di inviare qualsiasi cosa. In HotLoop è il gate a decidere chi può armare o disarmare. Una persona arma il tag e ogni comando è registrato: l'azione parte quindi come dice la configurazione. Un pannello il cui template di comando vuole il codice stesso (`{{ code }}`) non può essere comandato: HotLoop non ha alcun codice da metterci, e la schermata Discovered lo dice. Il `send_command_topic` di un aspirapolvere non viene usato: un comando arbitrario è esattamente ciò che HotLoop non può verificare rispetto alla configurazione.

L'immagine di una telecamera o di un componente immagine è tenuta in memoria, l'ultima per componente, fino a 4 MiB. È servita da `GET /api/entities/{entity_id}/image`. HotLoop la conserva solo se i byte sono un JPEG, un PNG, un GIF o un WebP, qualunque cosa dichiari il `content_type` della configurazione. Un SVG esegue script, e una «immagine» che esegue script per chiunque apra la schermata Glass è una falla. Il suo tag contiene un hash breve: la storia dice così quando l'immagine è cambiata, senza un database pieno di JPEG. Un'immagine annunciata tramite URL è un link, che HotLoop mostra solo se è http o https e non scarica mai: un server che scarica qualsiasi indirizzo nominato da un dispositivo può essere puntato su qualsiasi cosa della rete. Nessuna delle due entra nel registro: una telecamera cambia ogni secondo, e tag_history ha già ogni cambiamento.

Ogni componente che il formato definisce diventa qualcosa. Un componente che non definisce (un `kettle`) viene memorizzato con ciò che ha annunciato ed elencato come uno che non crea nulla. Il formato non ha un componente data, ora o datetime, quindi nemmeno questo elenco.

Gli ID delle entità sono di HotLoop, formati dal dispositivo e dal tag. HotLoop ignora `object_id` e `default_entity_id` di una configurazione, perché una configurazione non sceglie il proprio nome: una ostile sceglierebbe `switch.boiler_main` nel namespace di HotLoop.

## Ogni annuncio non è affidabile finché una persona non lo accetta

Tutto ciò che dice una configurazione viene da chiunque possa pubblicare sul prefisso. Quindi:

- nomi e testi hanno un limite di lunghezza e sono privati dei caratteri di controllo, e la schermata li mostra come testo, mai come HTML;
- HotLoop rifiuta un topic con un carattere jolly, un topic `$` e una `~` senza una base da mettere al suo posto. Ne dà il motivo;
- HotLoop rifiuta una configurazione oltre 64 KiB. Un dispositivo ha al massimo 512 componenti, e al massimo 256 dispositivi aspettano una decisione su un broker. I messaggi di configurazione oltre 200 al secondo vengono scartati e contati. Ogni rifiuto è contato e mostrato nella schermata Discovered, mai scartato senza una parola;
- HotLoop si iscrive a `<prefix>/+/+/config` e `<prefix>/+/+/+/config`, mai a `#` sotto il prefisso: un topic profondo sperduto non può fargli analizzare nulla;
- un payload di stato oltre 256 KiB, o che non è UTF-8, è una lettura errata.

Con le connessioni anonime sul broker integrato, chiunque sulla rete può annunciare dispositivi e pubblicare su qualsiasi topic di comando. La schermata Discovered lo dice in rosso. Dai a ogni dispositivo il suo login creato in HotLoop, dal suo profilo, con il nome del suo topic ([Il broker MQTT integrato](/it/iot/broker/)). Allora può annunciare se stesso e nient'altro, e non può toccare il topic di comando di un altro dispositivo.

## Configura il lato broker

La scoperta gira sul broker integrato (vedi [il broker MQTT integrato](/it/iot/broker/)), attiva per impostazione predefinita ogni volta che lo è il broker. Il client di HotLoop accede con un login creato a ogni avvio e tenuto solo in memoria: non c'è nulla da configurare e nulla in un backup che possa trapelare. Pubblica una sola cosa sua, la nascita (`<prefix>/status` = `online`). Gli editori che lo ascoltano si annunciano di nuovo.

| Variabile | Predefinito | <span class="sr-only">Dettagli</span> |
|---|---|---|
| `HOTLOOP_BROKER_DISCOVERY` | `true` | Ascolta gli annunci sul broker integrato |
| `HOTLOOP_BROKER_DISCOVERY_PREFIX` | `homeassistant` | Il prefisso di topic sotto cui arrivano |

Un client per broker, `hotloop-disc-embedded`, condiviso dal listener e dal driver di ogni dispositivo scoperto. Un helper `--mcp-stdio` non ne apre nessuno. Un secondo client con lo stesso id scaccerebbe quello del Gateway dal broker ogni pochi secondi. Con più repliche su un unico database, ascolta solo quella che detiene il lock della scoperta.

## Usa un broker diverso da quello di HotLoop

Molti stabilimenti hanno già un broker: un Mosquitto che fa da UNS, quello che una scatola Zigbee2MQTT si è portata dietro, e HotLoop ascolta anche quelli. Vai in Impostazioni, MQTT, e aggiungi un broker. Richiede un id, che dà il nome al broker in ogni dispositivo che ne proviene, oltre all'indirizzo del broker, un login e il prefisso sotto cui i suoi editori si annunciano. Il broker integrato non deve essere attivo: HotLoop non ne ha bisogno per farlo.

Tre cose sono diverse dal broker di HotLoop:

- **I dispositivi aspettano nella posta in arrivo.** Il broker di uno stabilimento molto attivo può mostrare trecento nuovi dispositivi prima di pranzo. Un dispositivo annunciato viene quindi elencato nella schermata Discovered, senza creare né leggere nulla, finché qualcuno non lo accetta. Allora viene creato, legge, e i suoi punti possono essere armati come ogni altro. Un broker di cui ti fidi che ti riversi addosso tutto può essere impostato su «i dispositivi compaiono da soli».
- **Nessuna last will.** HotLoop si connette senza. Una will `offline` su un broker condiviso direbbe a ogni altro editore che qualcosa è sparito, mentre sarebbe solo HotLoop. I test controllano il pacchetto CONNECT stesso e staccano la connessione per dimostrare che non viene detto nulla.
- **Le sue ACL sono sue.** HotLoop non può vedere chi ha pubblicato cosa sul broker di qualcun altro, quindi lì non esiste un «annunciato dal login». Ciò che ogni login può toccare è affare di quel broker. Dai a HotLoop un login che legge il prefisso e i topic dei dispositivi che accetti. Scrive la nascita e i topic di comando, e nient'altro. Per Mosquitto:

  ```
  user hotloop
  topic read homeassistant/+/+/config
  topic read homeassistant/+/+/+/config
  topic write homeassistant/status
  # the devices you accept, for example a Zigbee2MQTT bridge:
  topic read zigbee2mqtt/#
  topic write zigbee2mqtt/+/set
  ```

**Solo ascolto** serve per un broker su cui HotLoop non deve parlare: l'UNS di produzione, lo stabilimento di qualcun altro. HotLoop non vi pubblica mai nulla, né una nascita né un comando. È la regola della sessione, non della schermata, perché la sua pubblicazione rifiuta. Safe writes rifiuta ogni comando ai suoi dispositivi con «the broker plant-uns is listen-only». Comprende una prova a secco, e vale anche per un dispositivo che qualcuno ha accettato e un punto che qualcuno ha armato. Il suo login non ha bisogno d'altro che di righe `topic read`.

La password è sigillata con la chiave delle credenziali dei dispositivi (`HOTLOOP_SECRET_KEY_FILE`), come quella di una console UniFi. Non esce mai più dall'API. Senza chiave, un broker con una password viene rifiutato, non memorizzato in chiaro. Un backup la porta sigillata e si ripristina con la stessa regola delle credenziali di un dispositivo ([Backup e ripristino](/it/iot/backup/)). Un broker la cui password non può essere aperta viene elencato, non connesso, e dice perché.

Modificate un broker e il listener e ogni dispositivo che ne proviene si riconnettono con le nuove impostazioni. Disattivatene uno e i suoi dispositivi restano, leggono male e dicono che il loro broker qui non è in esecuzione. Rimuoverne uno porta via la casella, ed è rifiutato, nominandoli, finché esistono dispositivi che qualcuno ha accettato da lì.

## Esegui la scoperta su un Relay

Anche un Relay scopre, con lo stesso codice. Non ha un database in cui tenere una decisione né una schermata su cui prenderla: prende quindi tutto ciò che sente, lo legge e lo inoltra via Sparkplug. Nulla di ciò che trova può essere armato, perché i suoi tag sono di sola lettura e i suoi dispositivi non vengono mai accettati. Il Relay non ha alcun percorso di scrittura. Nomina i broker nel suo file dei dispositivi; vedi [Riferimento del Relay](/it/relay/reference/#discovery-41810). Un dispositivo che vuoi comandare prende l'altra strada: lo accetti e lo armi su un Gateway, in un file che il Gateway invia. Dimentica ciò che ha sentito quando si ferma, e lo risente dal broker.

## Riavvii e riproduzioni

I dispositivi accettati funzionano dalle loro righe di dispositivo. HotLoop non ha bisogno di un solo messaggio retained per ripartire con il suo impianto.

Il broker integrato non conserva nulla tra un riavvio e l'altro, quindi ogni configurazione è poi «mancante». **Una configurazione mancante non è un ritiro**: lo è solo una configurazione esplicitamente vuota. Altrimenti l'intero stabilimento verrebbe ritirato a ogni riavvio della macchina. Finché un dispositivo non invia il suo stato successivo, le sue entità leggono sconosciuto. Non mostrano mai il valore di prima del riavvio travestito da attuale.

Un broker che rigioca centinaia di configurazioni retained in una volta è un unico lotto. HotLoop aspetta due secondi di quiete, poi fa un solo passaggio e un solo ricaricamento. Il replay di ciò che è già registrato non cambia nulla e non ricarica nulla.

## Backup

Ogni backup contiene tre tabelle:

- `mqtt_devices` registra chi ha accettato e ignorato cosa.
- `mqtt_configs` contiene ogni configurazione com'è arrivata, byte per byte.
- `mqtt_discovered` contiene ogni componente, normalizzato.

Le decisioni sono la parte che nessun dispositivo può annunciare di nuovo.

## L'API

Sotto `/api/discovery`. Vedi [l'API HTTP](/it/iot/api/#rilevamento-mqtt).

## Trovato sulla rete

La stessa schermata elenca i dispositivi che HotLoop ha sentito sulla rete dello stabilimento via mDNS, SSDP e DHCP. Decidi su di essi allo stesso modo. Vedi [Scoperta di rete](/it/iot/network-discovery/).
