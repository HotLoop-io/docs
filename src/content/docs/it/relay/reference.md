---
title: "Riferimento di Relay"
description: "Nodo Sparkplug B senza interfaccia che interroga e inoltra: cosa fa, ogni impostazione, la coda su disco, la config di flotta e come si distribuisce."
---

:::note[Comprende anche ciò che sta arrivando]
Questa pagina è in parte più recente di HotLoop core 4.34.9, quindi le [note di rilascio](/it/releases/) dicono cosa contiene la tua installazione.
:::

Edge Relay ora si chiama Relay, e il prodotto è HotLoop Relay. HotLoop Edge è un altro prodotto e resta com'era.

Un'installazione già in funzione continua a funzionare, e questi vecchi identificatori fanno ancora ciò che facevano:

| <span class="sr-only">Dettagli</span> | Ora | Funziona ancora |
|---|---|---|
| Immagine | `ghcr.io/hotloop-io/hotloop-relay` | `ghcr.io/hotloop-io/hotloop-edge-relay` è la stessa immagine, `:stable` compreso |
| Chart Helm | `hotloop-relay` | `hotloop-edge-relay` è ancora pubblicato. Aggiorna una release esistente con quel chart perché il selettore del pod resti lo stesso. Una nuova installazione usa `hotloop-relay` |
| Binario nell'immagine | `/relay` | `/edge-relay` è lo stesso file |
| Ambiente | `HOTLOOP_RELAY_DEVICES_FILE`, `HOTLOOP_RELAY_PUSHED_FILE`, `HOTLOOP_RELAY_LISTEN_ADDR`, `HOTLOOP_RELAY_UPDATE_MODE` | `HOTLOOP_EDGE_RELAY_*` viene letto quando il nuovo nome non è impostato. Il nuovo nome prevale quando sono impostati entrambi |
| Quadlet | `deploy/quadlet/relay.container` | `edge-relay.container` installa ancora `edge-relay.service` e mantiene il volume `edge-relay-data`. Non installare entrambe le unità |
| App Store | scheda "HotLoop Relay", chart `hotloop-relay`, etichetta `HotLoop-Relay` | il chart `hotloop-edge-relay` aggiorna ancora un'app installata con quel nome. Il titolo della sua scheda è HotLoop Relay. La sua etichetta resta `HotLoop-Edge-Relay` perché lo store trovi l'icona |
| Topic di configurazione | `hotloop/edge-relay-config/<group>/<node>` | invariato. Un Gateway e un relay già distribuiti parlano questo topic |

Un Relay continua a inoltrare le tue letture durante un'interruzione del collegamento, da un dispositivo senza database. Dalla 4.6.0 è un secondo binario che gira da solo. È un nodo edge Sparkplug B che interroga e inoltra, senza database, senza interfaccia web, senza autenticazione e senza percorso di scrittura. Gira su un dispositivo economico o su un piccolo PC industriale al margine. Da lì inoltra tutto ciò che legge a un Gateway completo che ha un vero database. Il publisher è quello Sparkplug B che la 4.5.0 ha aggiunto.

La nota della 4.5.0 diceva che la pubblicazione edge era una funzione da attivare nel processo del Gateway completo. Chiamava il Relay « non ancora l'edizione autonoma più leggera », e il Relay è quell'edizione.

## Un Relay collega solo ciò che gli serve per interrogare e inoltrare

**Un altro binario, con molte meno dipendenze.** Non porta database, interfaccia web, autenticazione né server o client MCP. Non ha motore di automazione né registro di entità. Nessun interruttore `HOTLOOP_RELAY_MODE` sta nel Gateway per spegnere funzioni. Un test lo verifica. Fallisce se uno di quei pacchetti entra attraverso uno condiviso.

**Un Relay legge e inoltra, e nient'altro.** Servire un'interfaccia, accettare una scrittura o rispondere a una chiamata di strumento MCP richiede qualcuno a cui attribuire l'azione. Questo binario non ne ha di proposito, perché un relay non decide nulla e non conferma nulla a una persona.

**La configurazione viene da un file, e un relay non ha una propria API di configurazione.** Dispositivi e tag vengono da un file JSON locale letto all'avvio. Possono anche venire da un file che il Gateway spinge sul broker, che si applica in diretta (vedi [Spinta della configurazione](#invio-della-configurazione-480)). Nulla sul relay ascolta una nuova configurazione. L'unico accesso è la connessione al broker che già apre verso l'esterno.

## Come si incastra tutto

Internamente il Relay riusa il vero motore di interrogazione del Gateway e non lo reimplementa. Il codice di worker, riconnessione, attesa progressiva e ciclo di polling gira qui invariato, come in produzione dentro il Gateway. Ciò che differisce è *dove vanno configurazione e storico*. La scrittura dello storico non fa nulla, perché questo binario inoltra invece di conservare. Le chiamate al registro di sistema che il Gateway manderebbe a una tabella del database diventano una riga di log strutturata.

Tutto ciò che segue un'interrogazione è esattamente il codice che il Gateway usa quando `HOTLOOP_EDGE_PUBLISH_ENABLED` è impostato. Comprende il driver, il bus dei tag, il publisher Sparkplug e la coda di inoltro su disco. Vedi la pagina Edge publish per cosa fa quel publisher. Comprende nascite, numeri di sequenza, buffer durante un'interruzione e riproduzione alla riconnessione. Nulla di questo è cambiato qui, perché questo binario è un altro modo di arrivare alla stessa chiamata `Offer()`.

## Descrivi dispositivi e tag in un solo file

```json
{
  "devices": [
    {
      "id": "press-01",
      "name": "Press 1",
      "protocol": "opcua",
      "address": "opc.tcp://press-01.local:4840",
      "enabled": true,
      "pollIntervalMs": 1000
    }
  ],
  "tags": [
    {
      "deviceId": "press-01",
      "name": "Zone1_Temp",
      "address": "ns=2;s=Zone1.Temp",
      "dataType": "float",
      "enabled": true
    }
  ]
}
```

Un tag prende tutto ciò che prendono i tag del Gateway, `noData` compreso. È un elenco di valori grezzi che significano « nessuna misura » (lo 0x8005 di un registratore), ciascuno con un motivo. Un canale morto risulta allora errato sul relay e nel flusso Sparkplug, invece di un numero. Vedi [Valori senza dato](/it/iot/protocols/#valori-senza-dati).

Il file usa le stesse forme JSON `Device` e `Tag` che accetta l'API del Gateway. Le stesse regole lo validano, quindi un dispositivo richiede un protocollo noto e un tag richiede un dispositivo che esiste. Un singolo file può fare due errori che un database coglierebbe, così il relay controlla entrambi. Sono un id di dispositivo dichiarato due volte e un tag che punta a un dispositivo mai dichiarato.

Tutti e ventuno i driver di protocollo del Gateway sono compilati:

- OPC UA, Modbus, MQTT/Sparkplug B, EtherNet/IP, S7comm, MTConnect, HTTP, BACnet/IP, CODESYS e SNMP.
- OPC UA PubSub, Box health, Shelly, IEC 61850, ONVIF, Bambu Lab, i protocolli testuali e seriali e Firmata.
- UniFi Network, UniFi Protect e UniFi Access.

Il formato del file dei dispositivi è quello del Gateway.

### Discovery (4.18.10)

Un relay può ascoltare un broker MQTT per i dispositivi che si annunciano, come fa il Gateway (vedi [Scoperta MQTT](/it/iot/mqtt-discovery/)). Legge e inoltra tutto ciò che sente, quindi nomina i broker nel file dei dispositivi:

```json
{
  "devices": [],
  "tags": [],
  "discovery": [
    {
      "id": "yard",
      "broker": "10.0.0.5:1883",
      "username": "hotloop",
      "password": "...",
      "prefix": "homeassistant",
      "listenOnly": true,
      "tasmota": true,
      "shelly": true
    }
  ]
}
```

`id` è composto da 1 a 63 lettere minuscole, cifre e `-`, e non è `embedded`. `broker`, `username`, `password`, `useTls` e `insecureSkipVerify` sono ciò che accettano le impostazioni MQTT del Gateway, verificate dallo stesso codice. `prefix` vale `homeassistant` per impostazione predefinita, e `tasmota` e `shelly` sono attivi. Un file che non nomina alcun broker non cambia nulla nel funzionamento di un relay.

Ciò che il relay sente diventa dispositivi e tag, creati dal codice che il Gateway esegue. Quel codice legge il formato `homeassistant/`, quello proprio di Tasmota e gli stati di Shelly. Vengono interrogati e inoltrati via Sparkplug come ogni altro. L'id di un dispositivo viene dall'id del broker e da ciò che il dispositivo dice di essere. È lo stesso ogni volta (`disc-<identity>-<hash>`), così un relay che si riavvia dà alle sue metriche gli stessi nomi. Un dispositivo compare un paio di secondi dopo il suo annuncio. Uno ritirato esce dalla nascita del nodo in una rinascita. Nessuno dei due costa la sessione Sparkplug o la coda di inoltro. Anche un file spinto che aggiunge o toglie un broker si applica in diretta.

**Nulla di ciò che scopre può essere armato, e nessun controllo ne è il motivo.** Ogni tag creato dalla scoperta è in sola lettura, come sul Gateway. Ogni dispositivo che crea non è accettato, perché nessuno su un relay può accettarne uno. Un relay non ha alcun percorso di scrittura. Un comando a un punto scoperto, o a qualsiasi punto, viene rifiutato prima di avvicinarsi a un dispositivo. Il test chiede a un relay con le scritture consentite di azionare una pompa scoperta. Poi verifica che il topic di comando della pompa sia rimasto silenzioso.

Un dispositivo che puoi comandare arriva su un relay nel verso opposto. Lo accetti su un Gateway, armi i punti che intendi e spingi il file. Due dispositivi contano come uno solo quando condividono un'identità e un id di broker o un indirizzo. Quando il file ne ha uno, la sua copia prevale. Il relay non fa alcuna copia scoperta, così un dispositivo non viene mai inoltrato due volte.

`listenOnly` è attivo per impostazione predefinita, quindi il relay non pubblica nulla su quel broker:

- Nessun messaggio di nascita che faccia riannunciare un publisher.
- Nessun `status_update` di Shelly.
- Nessuna richiesta di alimentazione di Tasmota.

Un dispositivo che parla solo quando cambia risulta sconosciuto finché non lo fa. Disattiva `listenOnly` e queste sono le uniche cose che il relay invia, ai topic che DISCOVERY.md nomina.

Un relay non conserva nulla di ciò che ha sentito. Le configurazioni `homeassistant/` e Tasmota sono trattenute sul loro broker, quindi tornano al suo avvio. Uno Shelly dice i suoi stati ogni volta che qualcosa cambia. Uno rimasto in silenzio dall'avvio del relay compare quando parla. Questa, e l'assenza di un database che ricordi un dispositivo accettato, è la differenza dal Gateway.

Per ogni broker, `/status` dice sotto `discovery` se sta ascoltando ed è connesso. Dà anche i messaggi ricevuti, scartati e rifiutati, i problemi che ha e i dispositivi e tag creati. Tiene fuori dal rapporto dove si trova un broker e su quale topic era un problema.

### Credenziali nel file dei dispositivi (4.15.0)

Il driver OPC UA del relay è quello del Gateway. Un dispositivo può portare uno `username` e una `password` OPC UA nel suo blocco `config`. Può farlo anche un dispositivo di qualsiasi altro protocollo: password MQTT e HTTP, header HTTP e credenziali in un indirizzo. Le opzioni di sicurezza sono in [Driver nativi](/it/iot/protocols/#opc-ua-sicurezza-e-credenziali). Le credenziali sono in chiaro nel file dei dispositivi, e il relay non ha un'API dietro cui nasconderle. L'oscuramento delle API aggiunto al Gateway nella 4.15.1 non vale qui (vedi [Autenticazione e utenti](/it/iot/authentication/#dove-le-credenziali-restano-in-chiaro)). Conta quindi dove sta il file:

- **Nel chart Helm, usa `devicesSecret`.** Il chart genera dispositivi e tag dai suoi valori in un ConfigMap. Chiunque possa leggere i ConfigMap nel namespace può leggerlo, e Helm ne tiene una copia nel record della release. Per i dispositivi con credenziali, metti l'intero file dei dispositivi in un Secret sotto la chiave `devices.json`. Nomina quel Secret in `devicesSecret`, e viene montato al posto del ConfigMap, che allora non viene creato.
- **Anche un file di dispositivi spinto le porta.** Un file spinto con `POST /api/fleet/{id}/config` viene pubblicato, trattenuto, su un topic MQTT. Il broker deve avere TLS e limitare chi può leggere `hotloop/edge-relay-config/#`. Altrimenti chiunque possa iscriversi può leggere ogni credenziale che contiene. Il relay scrive un file spinto con modo `0600` sul suo volume di dati. È `/data/pushed-devices.json` nel chart e nell'unità Quadlet. Sta quindi anche sul PVC, e non in un Secret.
- **Un dispositivo OPC UA protetto tiene un certificato e un trust store.** Vivono sotto `/data/opcua-client-pki` (`HOTLOOP_OPCUA_CLIENT_PKI_DIR`), sullo stesso volume di persistenza della coda di inoltro. Con la persistenza del chart spenta è un emptyDir, quindi ogni nuovo pod fa un nuovo certificato. Ogni server protetto deve fidarsene di nuovo (vedi « Girare senza volume persistente » più sotto). A un dispositivo anonimo su un canale non protetto non importa. Approva il certificato di un server come sul Gateway, spostandolo da `rejected/` a `trusted/`. Fallo sul volume del relay.

## Comandi remoti (4.7.0)

Il Relay accetta tre comandi Sparkplug NCMD. Tutti e tre arrivano sulla connessione che già apre verso l'esterno, quindi non serve alcuna connessione in ingresso:

- **Riavvio** (`Node Control/Reboot`) c'è dalla 4.7.0. Il relay pubblica il proprio NDEATH pulito ed esce. Il suo supervisore lo riavvia: il `Restart=always` di un'unità Quadlet, o il `restartPolicy: Always` predefinito di un Deployment.

- **Aggiornamento** (`Node Control/Update`) è un operatore che approva l'aggiornamento dell'immagine che un relay sta trattenendo. Agisce su un relay impostato per trattenere gli aggiornamenti. Vedi [Aggiornare un relay](#aggiornare-un-relay).

Nulla dal lato del relay decide chi può inviare questi comandi. Vedi la pagina di gestione della flotta per il gestore di flotta lato Gateway che li invia. Nomina anche il requisito di ACL del broker, che è il vero confine di autorizzazione.

## Aggiornare un relay

Il Gateway non aggiorna un relay, perché non ha modo di entrare nel dispositivo. Il relay non può sostituire il proprio container. L'« aggiornamento remoto » significa quindi cose diverse per i due modi di installarlo. Questa pagina dice quale, perché una promessa che la piattaforma non può mantenere è peggio di nessuna.

**Ogni dispositivo HotLoop segue una sola regola: segui `:stable`, non fissare mai.** Un relay fissato a `4.17.0` è vecchio esattamente come il giorno in cui qualcuno l'ha installato. Nessuno si ricorda di tornare su un reparto produttivo per aggiornarlo. Quindi l'immagine che un relay segue è `ghcr.io/hotloop-io/hotloop-relay:stable`, e ogni release sposta quel tag. Ciò che differisce è chi riavvia il relay su di essa.

### Quadlet su un dispositivo economico o un piccolo PC industriale: si aggiorna da solo

L'unità in [`deploy/quadlet`](/it/install/quadlet/) segue `:stable` e porta l'etichetta che cerca l'aggiornamento automatico di Podman. Attivi il timer una volta per macchina:

```sh
sudo systemctl enable --now podman-auto-update.timer
```

Quando il timer scatta, Podman scarica `:stable`. Se il digest è cambiato, riavvia l'unità sulla nuova immagine. Tre cose rendono sicuro lasciarlo da solo, e tutte e tre sono state provate eseguendole:

- **Un relay che non riesce a tornare viene rimesso.** L'unità ha un controllo di salute (`/relay --healthcheck`, perché l'immagine non ha shell né curl per eseguirne uno). Dice a systemd che non è attiva finché non passa. Se la nuova immagine non ci riesce mai, Podman rimette l'immagine precedente sotto `:stable` e avvia quella. Una versione che non parte costa qualche minuto su un dispositivo, e il relay non resta fermo. Su Podman 4.9 (Ubuntu 24.04) `Notify=healthy` da solo non fa questo. Podman lo legge come un semplice `true` e dichiara il relay attivo appena il suo container parte. Riporta poi l'aggiornamento come riuscito mentre il relay è morto. L'unità imposta `--sdnotify=healthy` esplicitamente per questo motivo.
- **Il Gateway vede ogni aggiornamento.** Un relay mette la sua versione e il digest della sua immagine in ogni nascita. L'elenco flotta del Gateway mostra entrambi per relay. Scrive una riga nel registro di sistema quando uno cambia. La riga dà cos'era, cos'è adesso e entrambi i digest. È la traccia di controllo, e copre un aggiornamento da qualsiasi causa, compreso un operatore sul dispositivo.
- **Un aggiornamento lascia in pace i dati.** La coda di inoltro e un file di dispositivi spinto vivono sul volume dei dati, che una nuova immagine non tocca. Il costo è il polling mentre il relay si riavvia, pochi secondi al massimo.

Il digest che un relay riporta è ciò che `podman image inspect --format '{{.Digest}}'` stampa su quel dispositivo. L'aggiornamento automatico segue quel digest. Podman può conoscere un'immagine con più di un digest, e li elenca sotto `RepoDigests`. Succede quando un registro conserva un formato di manifest diverso da quello con cui lavora Podman. Confronta il digest allo stesso modo su ogni relay, e non con l'header di un registro.

### Quadlet, trattenere gli aggiornamenti finché un operatore approva (facoltativo)

Alcuni siti preferiscono dire quando, come un relay su una linea che non può sfarfallare durante un turno. Quella scelta è `relay-hold.conf`, un drop-in di systemd, e non è mai il predefinito. Con esso il relay riporta `"updateMode": "approve"` e il timer è spento. Nulla si aggiorna finché un admin non invia `POST /api/fleet/{id}/update` dal Gateway. Il relay esce allora con stato 75, e systemd lo riavvia sull'immagine che ha. Un lavoro separato attende che sia sano ed esegue `podman auto-update`. Quello porta la nuova immagine se c'è, con lo stesso rollback. Se non c'è, il relay ha sfarfallato per niente. È stato provato con un vero aggiornamento, trattenuto per 30 secondi mentre il relay girava indisturbato e accettato su approvazione.

La trattenuta ha due costi da conoscere:

- Il timer deve essere spento per l'intera macchina. L'auto-update di Podman agisce su ogni container etichettato e non si può dirgli di saltarne uno. Un dispositivo che deve eseguirlo per altro non può trattenere questo relay.
- Il Gateway elenca cosa esegue ora ogni relay, quindi confronta l'elenco flotta con ciò che `:stable` è prima di approvare. Un'approvazione non porta alcuna immagine, perché al relay si può dire solo di aggiornarsi a ciò che la sua stessa unità segue.

### Helm: si esegue `helm upgrade`

Un pod non può sostituire se stesso, e un Deployment spetta a Helm cambiarlo. Quindi il chart non ha aggiornamento remoto. Il `image.tag` del chart ha come predefinito il suo `appVersion`, che è la release, quindi:

```sh
helm repo update
helm upgrade relay hotloop/hotloop-relay --reuse-values
```

porta il pod sulla nuova release. La strategia del chart ferma il vecchio pod prima di avviare il nuovo (`maxSurge: 0`). La coda di inoltro è un file a scrittore singolo su un volume, quindi si apre un buco mentre il nuovo pod parte. Il Gateway vede comunque la nuova versione nella prossima nascita del relay e registra il cambio. Sotto Helm un relay riporta la sua versione e nessun digest dell'immagine. Un container non può vedere il proprio digest, e Kubernetes non glielo passa. `Node Control/Update` qui non fa nulla e il relay lo dice nel suo log, perché Helm è l'approvazione.

### Cosa il Relay lascia al Gateway, e perché

- **Immagini firmate e lista di digest consentiti.** Il Gateway non può imporre né l'una né l'altra su un dispositivo in cui non può entrare. Un controllo che il relay esegue su se stesso è un controllo che un relay compromesso salta. Podman verifica le firme al momento del pull (`policy.json`), ed è il punto in cui funziona. Quella policy la imposti tu, e `:stable` è considerato affidabile come ogni tag.
- **Rollout a fasi.** Ogni relay su un dispositivo segue lo stesso tag con il proprio timer. Una flotta si aggiorna quindi sulla dispersione del timer e non a ondate. Il rollback qui sopra è ciò che limita una versione difettosa. Per scaglionare di proposito, trattieni i siti che devono aspettare con il drop-in di trattenuta e approvali nel tuo ordine.

## Invio della configurazione (4.8.0)

Un nuovo file di dispositivi può essere spinto su un topic MQTT separato, semplice (non Sparkplug), trattenuto. Vedi la sezione « Spinta della configurazione » della pagina di gestione della flotta per il lato Gateway. Fino alla 4.17 una spinta preparava soltanto il file, così il relay continuava a interrogare la vecchia lista fino a un riavvio. Ogni cambio di ciò che un relay interroga era quindi un riavvio del relay. Il riavvio costava la sua sessione broker e ogni sessione di dispositivo che teneva. Un dispositivo così dovrebbe restare lì per mesi senza essere toccato. Ora una spinta si applica nel momento in cui arriva.

- **Spinta mentre questo relay gira:** i byte vengono validati con le stesse regole che `LoadDeviceFile` applica all'avvio. Vengono salvati in `HOTLOOP_RELAY_PUSHED_FILE`, o sopra `HOTLOOP_RELAY_DEVICES_FILE` quando quello non è impostato (vedi sotto), e applicati in diretta. Il relay salva per primo. Una lista che ha girato senza essere salvata tornerebbe in silenzio indietro al prossimo avvio.
- **Una spinta errata viene rifiutata e la vecchia lista continua a girare.** Una spinta che non si analizza, non si valida o non si può salvare non cambia nulla. I dispositivi in esecuzione e il file su disco restano com'erano. Non valido significa un dispositivo duplicato, un tag su un dispositivo che nessuno ha dichiarato o un protocollo sconosciuto. Il log dice perché. Lo dice anche `/status` sotto `config.rejected`, dove lo prende la schermata flotta del Gateway.
- **Spinta mentre il relay è offline:** non c'è nulla che la riceva fino al prossimo avvio. A quell'avvio il relay attende un paio di secondi una spinta trattenuta, poi carica il suo file di dispositivi locale. Se ne arriva una, parte direttamente con essa. Una spinta che compare dopo quei due secondi si applica in diretta come ogni altra.
- **Il broker restituisce la spinta trattenuta a ogni riconnessione.** Il relay conosce il file che esegue dal suo sha256, quindi gli stessi byte che arrivano di nuovo non cambiano nulla.

### Cosa conserva un'applicazione in diretta e cosa cambia

Il relay calcola cosa è cambiato tra il file che esegue e quello nuovo, dispositivo per dispositivo. Tocca solo quello:

- **Un dispositivo che non è cambiato mantiene la sua sessione.** Mantiene la stessa connessione TCP al PLC e la stessa sottoscrizione OPC UA. Le sue letture non hanno buchi.
- **Un dispositivo modificato** (indirizzo, protocollo, intervallo di interrogazione, timeout, blocco di configurazione o tag) viene riconnesso con la nuova definizione.
- **Un nuovo dispositivo** viene connesso e inizia a essere interrogato.
- **Un dispositivo rimosso** (o ora `"enabled": false`) viene disconnesso.
- **La sessione Sparkplug resta attiva.** Nessun NDEATH, nessuna riconnessione, stesso bdSeq, e la coda di inoltro non viene toccata. Un ricaricamento durante un'interruzione del broker lascia ogni lettura in buffer nella coda. Si svuotano quando il broker torna, come senza ricaricamento.

Sul filo il relay è un nodo edge Sparkplug B, e ogni tag è una metrica di nodo chiamata `device/tag`. Ciò che cambia è l'insieme di metriche del nodo. Sparkplug dà a un nodo un solo modo di cambiarlo, una nuova NBIRTH, che sostituisce interamente l'ultima. Quindi:

- **Le metriche scomparse** sono un dispositivo rimosso, o un tag rimosso o disabilitato. Vengono inviate un'ultima volta in un NDATA come nulle. Poi il nodo rinasce senza di esse, con la stessa sessione, lo stesso bdSeq e seq tornato a 0. È la stessa rinascita che ottiene un `Node Control/Rebirth`. Un host può conservare l'ultimo valore di una metrica che una nuova nascita omette. L'host Sparkplug del Gateway fa esattamente questo, ed è per questo che c'è il nullo. Con esso, una valvola che hai tolto dal relay non resta per sempre sulla sua ultima lettura valida, con l'aria di stare bene.
- **Le metriche nuove** entrano in una nascita alla prima interrogazione del loro dispositivo, come ogni metrica all'avvio. Una nascita non nomina mai una metrica prima che ci sia una lettura dietro.
- **Le letture di un tag rimosso ancora nella coda di inoltro** vengono scartate quando la coda si svuota. Una riga di log le conta. La nascita del nodo non porta più quella metrica. Sparkplug non ha un modo legale di inviare letture per una metrica che la nascita non porta. Inviarle significherebbe un alias di cui nessun host è mai stato informato.

Modificare a mano il file dei dispositivi locale richiede ancora un riavvio. Il relay lo legge all'avvio e quando una spinta viene cancellata, e non lo osserva. Con il chart è comunque ciò che fa un `helm upgrade` che cambia `devices`.

### Dove sta un file inviato e quale file vince

Entrambe le installazioni supportate montano il file dei dispositivi locale in sola lettura. Il chart lo monta da un ConfigMap (o Secret) e l'unità Quadlet come bind `:ro`. Entrambe girano anche su un filesystem radice in sola lettura. Fino alla 4.16.0 il relay scriveva una spinta accanto a quel file. Su entrambe le installazioni ogni singola spinta moriva quindi con

```
a pushed config was rejected; keeping the current one and continuing to run
error="write /etc/relay/devices.json.tmp: open /etc/relay/devices.json.tmp: read-only file system"
```

e il relay continuava a interrogare la vecchia lista, anche se il Gateway diceva `config pushed` e il riavvio passava. La correzione dà alla spinta una casa propria:

- **`HOTLOOP_RELAY_PUSHED_FILE`** è dove una spinta viene scritta. Il chart lo imposta su `/data/pushed-devices.json` sul PVC (`pushedDevicesFile` in values.yaml). L'unità Quadlet imposta lo stesso percorso sul suo volume dati con nome. Entrambi sopravvivono al container, e il PVC sopravvive a una ripianificazione, ed è voluto. Un emptyDir sarebbe scrivibile anch'esso, ma sparisce nel momento in cui il pod si sposta. Un relay che torna in silenzio alla sua vecchia lista di dispositivi dopo un drain del nodo ha lo stesso bug. Servono solo più passaggi.
- **Il file spinto prevale.** All'avvio il relay carica il file spinto se esiste, e quello locale se non esiste. Vale dopo un riavvio e dopo una ripianificazione. Vale dopo che il broker perde la spinta trattenuta (un riavvio di Mosquitto senza persistenza). Vale anche dopo un `helm upgrade` che cambia `devices` o `tags`. La spinta è la modifica più recente e deliberata. Il broker restituirebbe comunque la copia trattenuta al prossimo avvio. Lasciar vincere il file locale durerebbe solo un riavvio. Le prime righe del log dicono da quale file è partito. Una spinta si legge `booting from the pushed device file; the local one is ignored until the push is cleared`.
- **Tornare al file locale** (i `devices` del chart, o `/etc/relay/devices.json` con Quadlet) è `DELETE /api/fleet/{id}/config` sul Gateway. La cancellazione elimina la spinta trattenuta sul broker, così nessun avvio successivo la applica. Un relay connesso in quel momento carica il suo file locale ed elimina il suo file spinto. Registra `the config push was cleared; the local device file takes over`. Applica il file locale in diretta, come si applica una spinta. Se il file locale non si carica, il relay tiene in esecuzione e su disco il file spinto. Lo dice nel log e in `/status`. Eliminarlo prima lascerebbe un relay che al prossimo riavvio parte con un file rotto. Correggi il file locale e invia di nuovo la cancellazione. Fallo mentre il relay è **online**, perché una cancellazione non è trattenuta. Un relay offline in quel momento non lo sa mai, e tiene il suo file spinto. Riavvialo e invia di nuovo la cancellazione, cosa che si può ripetere senza rischi.
- Un file spinto che esiste ma non si carica viene registrato come errore. Succede con un guasto del disco, o con una versione successiva dalle regole più severe. Il relay parte dal file locale e resta attivo.
- Con `HOTLOOP_RELAY_PUSHED_FILE` non impostato, una spinta sovrascrive `HOTLOOP_RELAY_DEVICES_FILE` stesso, il comportamento della 4.8.0. Va bene solo per un binario nudo con un file dei dispositivi scrivibile. Non c'è allora una copia separata che una cancellazione possa eliminare.

Se una spinta « non ha preso », guarda il log del relay prima di ogni altra cosa. Dice da quale file è partito, o perché la spinta è stata rifiutata.

## Leggi lo stato di salute del relay via HTTP

Il relay risponde a due endpoint, entrambi senza autenticazione e in sola lettura:

- `GET /healthz` dice che il processo è attivo, e nient'altro. Un dispositivo disconnesso non significa che questo processo non sia sano.
- `GET /status` è un'istantanea di ciò che sta facendo il relay. È una superficie di monitoraggio e non una copia ridotta della schermata Glass del Gateway. Non porta alcun valore di tag, alcun indirizzo di dispositivo e alcuna configurazione.

L'istantanea `/status` ti dà:

- Il numero di dispositivi per stato di connessione, il numero di tag, la profondità della coda di inoltro e l'elenco dei protocolli compilati.
- `uplink`, che dice se il broker è connesso e se è in corso una riproduzione. Dice anche cosa contiene la coda di inoltro, quanto pesa su disco e cosa ha scartato al suo limite. Vedi la pagina Edge publish, « Quando il collegamento è giù ».
- `version`, `imageDigest` e `updateMode`, che dicono che build è e se trattiene gli aggiornamenti.
- `config`, che dice quale file dei dispositivi è in esecuzione: `source` (`local` o `pushed`), `path`, il suo `digest` sha256, `appliedAt` e `rejected`. Il campo `rejected` è l'ultimo file che il relay ha rifiutato e perché, finché non si applica una spinta successiva.
- `discovery`, quando il file nomina un broker. Dice come sta andando ciascuno e quanti dispositivi ha trovato (vedi [Scoperta](#discovery-41810)).

`/status` riporta il digest e non il file, così il Gateway può confrontarlo con ciò che ha spinto. Indirizzi e credenziali del file non escono mai su una porta senza autenticazione. 

Nessuno dei due endpoint ha un'autenticazione davanti. Un relay non ha un database di utenti, un archivio di sessioni né un sistema di identità da cui costruirne una. Un singolo token condiviso sarebbe teatro e non sicurezza per due endpoint che non espongono nulla di sensibile. Fai girare il relay dietro il perimetro di rete dietro cui sta il dispositivo stesso. La modalità `auth.insecure` del Gateway documenta la stessa aspettativa per un'installazione dietro un proxy fidato.

## Configurazione

| Variabile | Predefinito | <span class="sr-only">Dettagli</span> |
|---|---|---|
| `HOTLOOP_RELAY_DEVICES_FILE` | n/a | Obbligatoria. Percorso del file dei dispositivi descritto sopra |
| `HOTLOOP_RELAY_PUSHED_FILE` | unset | Dove si conserva un file dei dispositivi inviato; vince su quello sopra finché esiste. Deve essere scrivibile e persistente; il chart e l'unità Quadlet usano `/data/pushed-devices.json`. Vedi [Dove sta un file inviato](#dove-sta-un-file-inviato-e-quale-file-vince) |
| `HOTLOOP_RELAY_LISTEN_ADDR` | `:8081` | Il server di `/healthz` e `/status` |
| `HOTLOOP_RELAY_UPDATE_MODE` | `auto` | `auto` lascia l'aggiornamento al supervisore e ignora un'approvazione dal Gateway; `approve` trattiene gli aggiornamenti finché ne arriva una. Vedi [Aggiornare un relay](#aggiornare-un-relay) |
| `HOTLOOP_IMAGE_DIGEST` | unset | Il digest dell'immagine da cui gira questo relay, come lo conosce il suo supervisore. L'unità Quadlet lo imposta prima di ogni avvio. Riportato in `/status` e in ogni birth; vuoto va bene |
| `HOTLOOP_LOG_LEVEL` | `info` | |
| `HOTLOOP_POLL_INTERVAL` | `5s` | Intervallo di interrogazione predefinito; il `pollIntervalMs` proprio di un dispositivo lo sostituisce |
| `HOTLOOP_MIN_POLL_INTERVAL` | `100ms` | Minimo imposto a ogni dispositivo, qualunque sia la sua impostazione |
| `HOTLOOP_POLL_TIMEOUT` | `10s` | Timeout predefinito per interrogazione; il `timeoutMs` proprio di un dispositivo lo sostituisce |
| `HOTLOOP_MAX_CONCURRENT_POLLS` | `32` | Dispositivi che possono essere in polling nello stesso momento |
| `HOTLOOP_RECONNECT_MIN` / `HOTLOOP_RECONNECT_MAX` | `1s` / `60s` | Limiti di backoff tra i tentativi di riconnessione, con jitter |
| `HOTLOOP_RING_SIZE` | `120` | Campioni per tag conservati per la diagnostica vicina a `/status` |
| `HOTLOOP_OPCUA_CLIENT_PKI_DIR` | `/data/opcua-client-pki` | Il certificato del driver OPC UA e i suoi archivi `trusted/` e `rejected/`; il `pkiDir` proprio di un dispositivo lo sostituisce. Lo tocca solo un dispositivo OPC UA protetto |

I nomi delle variabili e i predefiniti sono identici a `RuntimeConfig` del Gateway. Vedi la sua sezione « Polling » nella pagina k3s e Helm per le stesse impostazioni espresse come valori Helm. Entrambi i binari caricano questa configurazione con la stessa funzione `config.LoadRuntimeConfig()`, quindi non ci sono due copie che possano divergere.

Si applica anche ogni variabile `HOTLOOP_EDGE_PUBLISH_*` che la pagina Edge publish documenta, con una differenza. `HOTLOOP_EDGE_PUBLISH_ENABLED` viene ignorata e l'inoltro è sempre attivo, perché pubblicare ciò che legge è l'intero scopo di questo binario. Non è una funzione facoltativa, come lo è sul Gateway.

## Contro che cosa è stato eseguito

HotLoop è stato eseguito su apparecchiature reali e server reali, e su hardware reale il 2026-11-17.

## Distribuiscilo con Helm o Quadlet

Due percorsi supportati, entrambi container, avviano il relay e lo tengono in funzione dopo che la shell che l'ha avviato non c'è più:

- **`charts/hotloop-relay`** è un chart Helm k3s, separato dal chart proprio del Gateway (`charts/hotloop`). Un relay è un artefatto davvero diverso. Spesso gira in un cluster diverso, più piccolo, del Gateway a cui inoltra. Dichiari dispositivi e tag in `values.yaml`, e il chart li genera in un ConfigMap. La coda di inoltro vive su un piccolo PVC (vedi « Girare senza volume persistente » più sotto prima di spegnerlo).
- **`deploy/quadlet`** è un'unità Podman Quadlet. È per un dispositivo economico o un piccolo PC industriale fuori da qualsiasi cluster k3s. Quadlet trasforma il container in un vero servizio systemd che parte all'avvio, riparte in caso di errore e registra su journald. Vedi il README di quella cartella per i passi di installazione.

Entrambi usano la stessa immagine e le stesse variabili d'ambiente documentate sopra.

Ogni release pubblica entrambi, dalla 4.16.0 in poi. L'immagine è `ghcr.io/hotloop-io/hotloop-relay`:

- Tag: la versione, più `major.minor`, `major`, `latest` e `stable`. L'unità Quadlet segue `stable` (vedi [Aggiornare un relay](#aggiornare-un-relay)).
- Architetture: amd64 e arm64, più arm a 32 bit (arm/v7) dalla prima release dopo la 4.17.0. Un'installazione di sistema a 32 bit è esattamente il dispositivo su cui un relay finisce.

Il chart è nello stesso repository Helm di quello del Gateway:

```sh
helm repo add hotloop https://hotloop.io/hotloop/
helm install relay hotloop/hotloop-relay \
  --namespace hotloop --create-namespace \
  --set edgePublish.broker=tcp://gateway.example.local:1883 \
  --set edgePublish.group=Plant1
```

### Girare senza volume persistente

`persistence.enabled=false` ti dà un relay che gira senza PVC. Alla 4.16.0 non girava nemmeno. Nulla era montato su `/data` e la radice è in sola lettura. Il relay moriva all'avvio con `open forward queue at /data/forward.db: no such file or directory`. Ora `/data` è un emptyDir, limitato a `persistence.size`, e tutto ciò che il relay scrive finisce lì.

Un emptyDir vive finché vive il pod. Un riavvio del container dentro lo stesso pod lo mantiene, un nuovo pod no. Ottieni un nuovo pod con un drain del nodo, la morte di un nodo, uno sfratto o un `kubectl delete pod`. Ne ottieni uno anche con ogni `helm upgrade` che fa ruotare il Deployment. Ogni volta perdi:

- **La coda di inoltro.** Ogni lettura accumulata mentre il broker era giù sparisce, e nulla sul lato Gateway sa che manca.
- **Un file di dispositivi spinto.** Il relay riparte di nuovo sui `devices` del chart senza lamentarsi. Dura finché il Gateway non spinge di nuovo o il broker non riproduce una spinta trattenuta. È esattamente il guasto che il PVC serve a prevenire, e spegnerlo ti ci riporta.
- **Il certificato client OPC UA e il trust store.** Ogni server protetto deve fidarsi del nuovo certificato, e l'operatore deve approvare di nuovo il certificato di ogni server.

Una coda illimitata (`queueMaxBytes: 0`; il predefinito è 64 MiB) riempie il limite in un'interruzione abbastanza lunga. Il pod viene sfrattato e perdi tutti e tre in una volta. È comunque meglio che riempire il disco del nodo sotto tutto ciò che c'è su di esso. Le note di installazione stampano un avviso quando la persistenza è spenta. Va bene per una prova. Per un relay le cui letture contano, dagli il PVC.

### Dall'App Store EmberNET

Lo store elenca il relay come HotLoop Relay, uno per nodo. Un deploy dallo store consegna al chart tre cose. Sono il nome visualizzato (il nome della release), un selettore di nodo e le etichette del tenant. Lo store non ha un modulo per chiedere altro. Il relay non può girare senza un broker e un gruppo Sparkplug. Un deploy del relay dallo store si ferma quindi al rendering. L'errore nel log del job helm-install nomina ciò che manca e stampa il comando esatto per correggerlo.

Il chart non ha un broker predefinito, perché nessun broker è vero per l'impianto di tutti. Un relay puntato a un indirizzo inventato sembrerebbe distribuito mentre non inoltra nulla. Il relay non può nemmeno attendere un file di dispositivi spinto. Una spinta arriva sulla connessione al broker che non ha ancora.

La soluzione è mettere i due valori in ciò che lo store ha scritto, e l'installazione riprova da sola:

```sh
# a node on the local cluster: add them under spec.valuesContent
kubectl -n default edit helmchart hotloop-relay-<node>

# a tenant on its own cluster (Fleet): add them under spec.helm.values
kubectl -n fleet-default edit helmop hotloop-relay-<node>
```

```yaml
edgePublish:
  broker: tcp://<gateway-or-broker>:1883
  group: <sparkplug group id>
```

Una volta attivo compare in Running Apps con il nome dato dallo store. Ha l'icona HotLoop, è limitato al tenant che l'ha distribuito e non ha un pulsante LAUNCH. Il chart lo etichetta `embernet.ai/gui-type: none`. `/healthz` e `/status` servono a una sonda e al curl di un operatore, non a una pagina in un iframe.

Il relay e il Gateway condividono un numero di versione. Una release non parte se entrambi i chart non portano la versione del tag. Anche l'unità Quadlet del relay deve seguire `:stable`. Così il relay riceve una nuova versione a ogni release, che il suo codice sia cambiato o no. Hai un solo numero da chiedere, e nessun chart del relay che punta a un'immagine del relay che nessuno ha pubblicato.
