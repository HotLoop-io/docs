---
title: "Il broker MQTT integrato"
description: "Un broker nello stesso processo, così una piccola macchina può essere l'intera installazione, con listener, account e le impostazioni che lo attivano."
---

:::note[Comprende anche ciò che sta arrivando]
Questa pagina comprende anche alcune novità successive a HotLoop core 4.33.1, l'ultimo rilascio. Alcune parti potrebbero non essere in ciò che hai installato. Le [note di rilascio](/it/releases/) dicono cosa è cambiato.
:::

Una piccola installazione non dovrebbe aver bisogno di un secondo dispositivo solo per MQTT. Per questo HotLoop esegue il proprio broker MQTT nello stesso processo, dalla 4.11.0. È attivo per impostazione predefinita (`HOTLOOP_BROKER_ENABLED`), nel binario e nel chart Helm. Ascolta su :1883.

Il Service dei chart Helm pubblica sempre 1883, e 8883 con TLS attivo. Le porte sono `broker.service.port` e `broker.tls.service.port`, ed entrambe puntano alle porte con nome del container. Il tuo nodo esegue già un broker sulla 1883? Imposta `broker.port` perché il pod ascolti altrove. Resta raggiungibile su `<release>-broker:1883`.

Se un altro broker occupa la porta, il broker integrato resta inattivo e lo scrive nel log. HotLoop parte comunque. Imposta `HOTLOOP_BROKER_LISTEN_ADDR` su un indirizzo libero, oppure disattivalo. Una porta che hai scelto tu e che non può essere associata resta un errore. Un deployment che esegue già Mosquitto o EMQX non ha nulla a cui puntare questo. Un secondo broker accanto a uno esistente non è un'impostazione predefinita sicura da inventare.

## Perché HotLoop esegue un broker da sé

La pubblicazione edge e la gestione della flotta si connettono entrambe verso l'esterno a un broker MQTT tramite `BrokerAddress`. La pubblicazione edge è il Gateway che agisce come nodo edge Sparkplug, e la gestione della flotta tiene traccia dei relay registrati. Nessuna delle due ha mai eseguito un broker da sé, e va bene quando un deployment ne ha già uno. Può essere un'istanza Mosquitto esistente, o una eseguita accanto a HotLoop per altri motivi. Non va bene come unica opzione. HotLoop esiste per ridurre le parti mobili da cui dipende un reparto. Una seconda infrastruttura solo per l'hub Sparkplug di un Gateway rimette una parte mobile dalla porta di servizio.

Con `HOTLOOP_BROKER_ENABLED=true`, lo stesso processo ascolta le connessioni MQTT sul proprio indirizzo. Punta invece la pubblicazione edge, la gestione della flotta o l'`HOTLOOP_EDGE_PUBLISH_BROKER` di un relay esterno a `localhost:1883`. Nel cluster, usa l'indirizzo del Service del Gateway stesso.

## Scegli il broker integrato o uno dedicato

**Usalo** per un singolo Gateway, una manciata di relay e un traffico che un broker integrato può assorbire. Condivide un processo con lo storico, il motore degli allarmi e l'API HTTP. È il caso comune a cui punta tutto questo progetto: uno stabilimento, un dispositivo, infrastruttura minima.

**Usa un broker dedicato** quando ti serve una vera scalabilità. Significa più applicazioni host Sparkplug indipendenti, un fan-out molto alto, il bridging tra siti, il clustering o la scalabilità orizzontale. Significa anche gli strumenti operativi di un broker: metriche dettagliate, ACL dinamiche, ecosistemi di plugin. Esegui Mosquitto, EMQX o un altro broker dedicato. Punta verso di esso l'`EdgePublishConfig` e il `FleetConfig` del Gateway, come in qualsiasi altro deployment. Il broker integrato è per i deployment che altrimenti non avrebbero alcun broker.

## I login e a cosa può accedere ciascuno

Entrano tre tipi di login, e non sono uguali.

**I login creati in HotLoop** (Settings, MQTT, oppure `/api/broker/logins` in [L'API HTTP](/it/iot/api/)) portano regole: i topic su cui il login può pubblicare e quelli a cui può sottoscriversi. `%u` in una regola è il nome del login stesso e `%p` il prefisso di discovery. Partono da un profilo e puoi modificarli in seguito:

| Profilo | Pubblica | Iscrizione | Per |
|---|---|---|---|
| `shelly` | `%u/#`, `shellies/announce` | `%u/#`, `shellies/command`, `%p/status` | uno Shelly Gen2 o successivo, con il login chiamato come il prefisso del suo topic MQTT |
| `esphome` | `%u/#`, `%p/+/%u/+/config`, `esphome/discover/%u` | `%u/#`, `%p/status`, `esphome/discover` | un nodo ESPHome, con il login chiamato come il nodo |
| `tasmota` | `tele/%u/#`, `stat/%u/#`, `tasmota/discovery/+/config`, `tasmota/discovery/+/sensors` | `cmnd/%u/#`, `cmnd/tasmotas/#` | un dispositivo Tasmota, con il login chiamato come il suo topic |
| `zigbee2mqtt` | `%u/#`, `%p/#` | `%u/#`, `%p/status` | un bridge Zigbee2MQTT, con il login chiamato come il suo topic base |
| `integration` | niente | `#` | una dashboard, un historian, voi con MQTT Explorer |
| `full` | `#` | `#` | qualsiasi cosa, l'intero stabilimento |

Dai a uno Shelly un login con il nome del suo prefisso di topic e si annuncia e riporta come sé stesso. Non può pubblicare su `cmnd/boiler/POWER`. Non può annunciare un dispositivo a nome di un altro. Non può sottoscriversi a `#` e leggere lo stabilimento. Il broker controlla ogni pubblicazione, ogni sottoscrizione e ogni messaggio in uscita, quindi un wildcard astuto non può allargare una regola. Controlla anche il last will quando il client si connette. La libreria del broker pubblica i will senza chiedere a nessuno. Per questo un login il cui will punta a un posto in cui non può pubblicare non entra. Altrimenti una presa economica lascerebbe un `ON` retained sulla caldaia e si staccherebbe da sola la spina.

Una modifica a un login ha effetto con il pacchetto successivo di quel client. Restringilo e il dispositivo connesso perde subito quei topic. Eliminalo e il client ancora agganciato non può fare più nulla e non può riconnettersi. Le password sono hash bcrypt in `broker_logins`, che è in ogni backup, e l'API non risponde mai con nessuno dei due.

Zigbee2MQTT è il caso particolare. Un bridge annuncia tutti i dispositivi della sua radio, quindi il suo profilo pubblica ovunque sotto il prefisso. È il compito del bridge, ed è per questo che la schermata Discovered mostra chi ha annunciato cosa.

**`HOTLOOP_BROKER_USERS`** è la vecchia lista di coppie `user:password`. Solo i primi due punti dividono, quindi una password può contenerne uno. Ognuno può fare qualsiasi cosa, su ogni topic, esattamente come in 4.16 e 4.17. Nessuno aggiorna in uno stabilimento il cui traffico Sparkplug improvvisamente rimbalza contro una ACL mai scritta. Rende anche ognuno di quei login una chiave dell'intero stabilimento. Sposta i dispositivi su login creati in HotLoop. Tieni quelli da variabile d'ambiente per ciò che ha bisogno di tutto: la flotta, un relay, il publisher edge. HotLoop li verifica in tempo costante e rifiuta un nome utente con la password sbagliata.

**Anonimo** lascia fare qualsiasi cosa a chiunque raggiunga la porta. La sua impostazione è `HOTLOOP_BROKER_ALLOW_ANONYMOUS`, predefinita `false`. Lo attivi tu, per singolo deployment, per una LAN fidata o un banco di prova. HotLoop non decide mai da solo che va bene, e la schermata Discovered lo dice in rosso finché è attivo. Non allenta nulla per un client che invia un nome utente: una password sbagliata resta una password sbagliata.

Un broker senza `HOTLOOP_BROKER_USERS` e con l'anonimo disattivato si avvia senza problemi. Finché qualcuno non crea un login in HotLoop, l'unica cosa che può connettersi è HotLoop.

Gli altri broker applicano le proprie ACL, lo stesso confine che traccia [la gestione della flotta](/it/gateway/fleet/). Su Mosquitto o EMQX, [la discovery MQTT](/it/iot/mqtt-discovery/) ha una ACL per il login di HotLoop stesso.

## Scopri i dispositivi sul broker, con il login di HotLoop stesso

Con il broker attivo, HotLoop vi ascolta i dispositivi che si annunciano (vedi [la discovery MQTT](/it/iot/mqtt-discovery/)). Il broker annota quale login e quale client ha pubblicato ogni configurazione di discovery, e la schermata Discovered lo mostra. Un dispositivo accettato da un login e annunciato da un altro viene trattenuto per una persona. Il log riporta un avviso: "Kitchen re-announced by login garage-node; it was accepted from kitchen-node". O qualcuno ha spostato il dispositivo su un nuovo login, oppure un login finge di essere un dispositivo che non è. Decide una persona.

Il client di HotLoop su questo broker è il listener di discovery e i driver dei dispositivi scoperti. Accede con un login che il broker crea a ogni avvio e tiene solo in memoria. Può fare qualsiasi cosa. Non c'è nulla da configurare, nulla su disco e nulla in un backup. È diverso dopo ogni riavvio.

## Cifra le connessioni del broker con TLS

Un listener TCP in chiaro (`HOTLOOP_BROKER_LISTEN_ADDR`, predefinito `:1883`) è sempre disponibile una volta attivato il broker. Imposta `HOTLOOP_BROKER_TLS_ENABLED=true` per aggiungere un secondo listener, indipendente. Punta `HOTLOOP_BROKER_TLS_CERT_FILE` e `HOTLOOP_BROKER_TLS_KEY_FILE` al suo certificato e alla sua chiave. Il listener è `HOTLOOP_BROKER_TLS_LISTEN_ADDR`, predefinito `:8883`. Entrambi i listener funzionano insieme quando TLS è attivo, e nulla chiude quello in chiaro. Per consentire solo TLS, imponilo a livello di rete, con una NetworkPolicy o una regola del firewall. Il chart lascia allo stesso modo l'esposizione di rete più ampia a `networkPolicy.ingress`.

Un broker che accetta le credenziali solo in chiaro ha lo stesso problema di un canale SMTP che fa lo stesso. Qui il problema è più diretto, perché è questo processo a chiedere la password. Il listener TLS è un secondo socket, separato. Mosquitto, EMQX e la maggior parte dei broker MQTT usano la stessa forma per una porta in chiaro accanto a una TLS. Si adatta a MQTT, che non ha un upgrade in banda diffusamente implementato.

HotLoop non genera alcun certificato proprio, autofirmato o di altro tipo, perché nulla a valle si fiderebbe di uno che si inventa. Fornisci tu un certificato reale, da una CA interna, da `cert-manager` o da qualsiasi altra fonte.

## Spegni e riaccendi il broker senza riavvio

Un amministratore spegne o riaccende il broker in Settings, Built-in services. Il `save_settings` di MCP fa lo stesso con `ui.brokerEnabled`, true o false. Spegnerlo chiude la porta MQTT e disconnette ogni client. I dispositivi passati dal broker si leggono bad, indicando che il loro broker non è in esecuzione qui. Riaccenderlo riapre la porta con un nuovo login interno. La discovery ascolta di nuovo e quei dispositivi si riconnettono, senza riavvio. I login creati in HotLoop vengono conservati. La scelta è salvata nel database e prevale su `HOTLOOP_BROKER_ENABLED`. Resiste a un riavvio e a un aggiornamento. La variabile è solo il valore predefinito per un'installazione che non ha mai scelto. La voce mostra se il broker è in esecuzione. Quando è attivo ma non in esecuzione, dice perché, per esempio che un altro broker sul dispositivo occupa la sua porta. Ogni modifica è nel log di sistema con chi l'ha fatta.

## Le impostazioni che controllano il broker

| Variabile | Predefinito | <span class="sr-only">Dettagli</span> |
|---|---|---|
| `HOTLOOP_BROKER_ENABLED` | `true` | Attivo nel binario e nel chart; `false` disattiva il broker. Una scelta fatta in Impostazioni prevale |
| `HOTLOOP_BROKER_LISTEN_ADDR` | `:1883` | Il listener TCP in chiaro |
| `HOTLOOP_BROKER_TLS_ENABLED` | `false` | Aggiunge un secondo listener TLS indipendente |
| `HOTLOOP_BROKER_TLS_LISTEN_ADDR` | `:8883` | Usato solo quando TLS è abilitato |
| `HOTLOOP_BROKER_TLS_CERT_FILE` / `_KEY_FILE` | n/a | Richiesti quando TLS è abilitato |
| `HOTLOOP_BROKER_ALLOW_ANONYMOUS` | `false` | Opzione per singola installazione; non attivatela mai per impostazione predefinita |
| `HOTLOOP_BROKER_USERS` | nessuno | `user:password,user2:password2`. Ciascuno può fare qualsiasi cosa; vedere sopra. I login con regole si creano in HotLoop |
| `HOTLOOP_BROKER_DISCOVERY` | `true` | Ascolta i dispositivi che si annunciano; vedere il [rilevamento MQTT](/it/iot/mqtt-discovery/) |
| `HOTLOOP_BROKER_DISCOVERY_PREFIX` | `homeassistant` | Il prefisso di topic sotto cui arrivano gli annunci |

## Contro che cosa è stato eseguito

HotLoop è stato eseguito su apparecchiature reali e server reali, e su hardware reale il 2026-11-17.
