---
title: "Integrazioni guidate"
description: "Puntate HotLoop su un dispositivo di cui avete l'indirizzo, vedete cosa c'è davvero e tenete i punti voluti. SNMP, BACnet/IP e OPC UA, sola lettura."
---

Conosci l'indirizzo di un dispositivo e vuoi le sue letture su una schermata Glass questo pomeriggio. Un'integrazione ce le porta. Punti HotLoop sul dispositivo, rispondi a poche domande e vedi cosa c'è. Poi tieni i punti che vuoi, e l'integrazione crea il dispositivo e i suoi tag. Le entità ne seguono come per ogni tag: i nuovi punti sono nell'API delle entità, nelle automazioni e sulle schermate Glass un minuto dopo.

Un dispositivo entra in HotLoop in tre modi, pensati per stare fianco a fianco:

| <span class="sr-only">Dettagli</span> | Chi la avvia | Cosa serve |
|---|---|---|
| [Rilevamento MQTT](/it/iot/mqtt-discovery/) | Il dispositivo, annunciandosi su un broker | Un publisher che parli uno dei formati |
| [Rilevamento di rete](/it/iot/network-discovery/) | La rete, perché viene ascoltata | Nulla dal dispositivo; vi dice cosa ha sentito e come HotLoop potrebbe parlargli |
| **Integrazioni** (questa pagina) | Voi, con un indirizzo | Un dispositivo che risponda al proprio protocollo |

Un'integrazione non scrive mai sul dispositivo mentre si configura. Nulla di ciò che crea è armato: un punto trovato è un punto di cui nessuno ha ancora deciso che si può comandare. Ogni tag creato da una configurazione è quindi di sola lettura finché qualcuno non lo arma. Arma i tag uno alla volta nell'editor dei tag, come per un tag di qualsiasi altra origine. Una volta che una persona ne ha armato uno, viene scritto tramite Safe writes come ogni tag.

## Arrivano quattro integrazioni, ciascuna provata contro un vero server

| Integrazione | Protocollo | Verificata con |
|---|---|---|
| Server OPC UA (`opcua`) | [OPC UA](/it/iot/protocols/#opc-ua) | Un vero server OPC UA |
| Dispositivo SNMP (`snmp`) | [SNMP](/it/iot/protocols/#snmp) | Un vero agente SNMP, v1, v2c e v3 |
| Dispositivo BACnet/IP (`bacnet`) | [BACnet/IP](/it/iot/protocols/#bacnetip) | Uno stack BACnet indipendente |
| PLC CODESYS (`codesys`) | [CODESYS](/it/iot/protocols/#codesys) | CODESYS Control for Linux SL 4.22.0.0, con due veri programmi PLC, uno molto più grande |

Altre si aggiungono su questa struttura man mano che si possono provare su un vero server.

## Invia le letture di HotLoop all'esterno invece di portare dentro un dispositivo

Un'integrazione porta dentro un dispositivo. Per inviare le letture e gli eventi di HotLoop a un broker Kafka, vedi [il flusso di eventi dell'API Kafka](/it/iot/historian-targets/#api-kafka-flusso-di-eventi) sotto le destinazioni dello storico. Copre Apache Kafka e Redpanda con TLS, SASL, certificati client, Kerberos e OAuth. Aggiunge un registro degli schemi se ne hai uno, con le letture su un topic e il registro di sistema su un altro.

Per inviarle come OPC UA PubSub (UADP su UDP), o per leggere quelle di un publisher, vedi [OPC UA PubSub](/it/iot/protocols/#opc-ua-pubsub-uadp). Leggerne una è un dispositivo con il protocollo `opcua-pubsub`. Non ha un flusso di configurazione, perché un datagramma porta posizioni di campo e nessun nome.

## SNMP

Usala per uno switch, un UPS, un PDU, un contatore di energia o qualsiasi cosa su cui giri un agente SNMP. Le domande seguono la versione, e non c'è una community predefinita:

* La versione 2c chiede una community.
* La versione 3 chiede un utente e solo le passphrase che il suo livello di sicurezza richiede.

Il sondaggio percorre il gruppo di sistema, le tabelle delle interfacce, le risorse dell'host, la tabella del carico e gli output extend di un agente SNMP. Sono gli oggetti che HotLoop sa nominare. Il sondaggio mostra ciascuno con ciò che l'agente ha detto che contiene in quel momento. **Suggerisce** quelli che vuole chi punta a un nuovo dispositivo:

* Il nome, la posizione e il tempo di funzionamento del dispositivo, mostrati in secondi e non nei centesimi dell'agente.
* Lo stato operativo di ogni interfaccia e i suoi contatori di errori.
* I contatori di byte di ogni interfaccia, quelli a 64 bit dove l'agente li ha.
* I carichi medi.
* Tutte le righe extend.

Le note del sondaggio dicono quanti punti suggeriti sono contatori, perché un contatore su un grafico vuole una frequenza.

Tutto il resto che l'agente ha è comunque leggibile: configuralo a mano come un tag il cui indirizzo è l'OID. [Il driver SNMP](/it/iot/protocols/#snmp) dice cosa diventa un tag e cosa fa un oggetto mancante. Dice anche perché una community v2c sbagliata sembra un dispositivo morto.

La configurazione legge soltanto. Un tag che armi viene scritto con un SET SNMP, tramite Safe writes: vedi [il driver SNMP](/it/iot/protocols/#snmp).

## BACnet/IP

Usala per un controller di automazione di edificio, un contatore, un termostato o qualsiasi cosa sulla rete IP che parli BACnet. Le domande sono:

* L'indirizzo del dispositivo.
* L'istanza del dispositivo, se la conosci. HotLoop rifiuta allora un dispositivo diverso che risponda a quell'indirizzo.
* Da quale scheda di rete inviare, se la macchina ne ha due.

Il sondaggio chiede al dispositivo chi è e legge il suo elenco di oggetti. Poi legge:

* Ogni oggetto analogico, binario e multistato che trova.
* I valori intero, analogico grande, accumulatore e stringa di caratteri.

Per ognuno legge nome, descrizione, unità, valore attuale e indicatori di stato. Mostra ognuno con ciò che ha letto in quel momento, e suggerisce i primi cento. Le unità arrivano come etichetta e, dove ne indicano una, come classe di dispositivo: un ingresso `degrees-celsius` è quindi una temperatura in `°C`.

Le note del sondaggio dicono quanti oggetti segnalano un guasto e quanti sono fuori servizio. Un oggetto in guasto legge non valido finché il dispositivo non lo cancella. Un oggetto fuori servizio legge incerto, perché il suo valore è quello che gli è stato scritto. La descrizione di un oggetto multistato elenca i suoi stati, e il suo campione mostra lo stato oltre al numero.

La configurazione legge soltanto. Un tag che armi viene scritto con WriteProperty, tramite Safe writes, alla priorità che il suo indirizzo nomina. HotLoop non raggiunge un dispositivo dietro un router BACnet. Vedi [il driver BACnet/IP](/it/iot/protocols/#bacnetip) per ciò che è coperto e ciò che no.

## CODESYS

Usala per un PLC che esegue un runtime CODESYS Control. Le domande sono quelle di OPC UA: l'indirizzo, la sicurezza, e un nome utente e una password se la gestione utenti del PLC è attiva. Altre tre sono facoltative:

* La parte dell'applicazione da elencare.
* I nomi del PLC e dell'applicazione.
* Quanti elementi di un array elencare.

Il sondaggio si connette al server OPC UA del runtime e trova il PLC e la sua applicazione. Elenca le variabili che l'applicazione esporta (la sua Symbol Configuration) con i nomi che il programmatore ha scritto, ognuna con il suo tipo e se può essere scritta. Suggerisce le variabili proprie dell'applicazione e non gli elementi dei suoi buffer. Le sue note dicono quanti array ha elencato solo in parte. A un PLC senza nulla di esportato viene detto come esportare qualcosa.

Un dispositivo CODESYS viene letto una volta al secondo: è la frequenza con cui il driver chiede al server OPC UA del runtime di guardare ogni variabile. Una schermata è quindi circa un secondo indietro rispetto al PLC e non di più. Il valore predefinito del runtime è di cinque secondi, ed è lento per una schermata: una pompa parte e la pagina lo dice cinque secondi dopo. Cambia l'intervallo di polling del dispositivo, o il suo `samplingIntervalMs`, per chiedere di più. Il minimo a cui ogni dispositivo è tenuto e gli OperationLimits del server si applicano comunque.

Aggiungi `"dashboard": true` alla richiesta di configurazione, e i punti che tieni ricevono anche una schermata Glass. Prende il nome del dispositivo e contiene:

* Un titolo.
* Un trend dei numeri che si muovono.
* Gli allarmi del dispositivo.
* Una scheda di valore per ogni punto, sotto un titolo per il suo elenco di variabili. È una prima schermata fatta dal programma com'è, e si modifica come ogni schermata Glass. Nulla su di essa comanda nulla, e ogni tag resta di sola lettura finché non viene armato.

Un PLC con un runtime che si riavvia o un nuovo programma scaricato viene ripreso da solo. Vedi [il driver CODESYS](/it/iot/protocols/#codesys).

## Tre chiamate ti portano da un indirizzo a un dispositivo con i suoi tag

Le prime due chiamate non salvano nulla.

1. **Chiedi.** `GET /api/integrations` elenca ogni integrazione e le sue domande. Ogni domanda ha un genere (`text`, `number`, `bool`, `choice` o `secret`), un valore predefinito, e dice se è obbligatoria. Quando conta solo dopo un'altra risposta, ha `showWhen`. Una schermata si disegna da questo e da nient'altro, ed è per questo che una nuova integrazione non richiede una nuova schermata.
2. **Guarda.** `POST /api/integrations/{id}/probe` prende le risposte e le controlla. Si connette al dispositivo reale con il driver proprio dell'integrazione e riporta cos'è e cosa ha. Il rapporto contiene un nome suggerito, ciò che il dispositivo dice di sé e note da leggere. Contiene anche ogni punto trovato come record a forma di tag, con un `sample` di ciò che è stato letto: puoi confrontarlo con il numero sul display della macchina.
3. **Tieni.** `POST /api/integrations/{id}/setup` prende le stesse risposte e i nomi dei punti da tenere.
   * Se non ne nomini nessuno, tiene quelli contrassegnati `suggested`.
   * Crea il dispositivo e i suoi tag e ricarica il runtime, così il dispositivo è abilitato e in polling.
   * Un'integrazione in grado di impostare una prima schermata Glass (CODESYS) lo fa quando la richiesta ha `"dashboard": true`. Risponde allora con l'id della schermata Glass.

La configurazione guarda di nuovo il dispositivo invece di fidarsi del sondaggio: l'idea che un client ha di ciò che ha trovato un minuto fa è un'affermazione. I punti vengono controllati contro il dispositivo com'è nel momento in cui viene creato. Un nome che non c'è è un `400`, non un punto saltato, perché qualcuno l'ha chiesto per nome.

Una configurazione che fallisce a metà, con il dispositivo salvato e i tag no, rimuove il dispositivo che ha appena creato. Un dispositivo che esiste già viene rifiutato con un `400` e mai sovrascritto. Per aggiungere punti a un dispositivo che hai, usa il suo Sfoglia e Importa.

## Le risposte vengono controllate prima di tentare qualsiasi cosa

Il framework controlla ogni risposta contro la sua domanda prima che un'integrazione la veda, e segnala tutti i problemi in una volta: un modulo si corregge una volta, non una volta per errore:

* Una domanda obbligatoria lasciata vuota dà «X is required».
* Un numero deve essere intero e dentro l'intervallo della domanda.
* Una scelta deve essere una delle sue scelte.
* Un booleano deve essere un booleano.
* Una risposta a una domanda che l'integrazione non pone viene rifiutata, non ignorata: un `pasword` scritto male e scartato senza una parola è un dispositivo che non riesce ad accedere senza alcun indizio sul perché.
* Un segreto non può essere il segnaposto `[redacted]` che l'API mostra al posto di uno memorizzato: rimandarlo memorizzerebbe il segnaposto come password.
* Una domanda che non è visibile (`showWhen`) viene ignorata e non è obbligatoria.

Le credenziali sono tenute come quelle di un dispositivo: sigillate a riposo quando HotLoop ha una chiave di sigillatura, e nascoste da ogni risposta API e da ogni errore. Un sondaggio non salva mai ciò che gli è stato dato.

## Un dispositivo che non risponde riceve il messaggio proprio del driver

La risposta è un `502` con ciò che è andato storto: dice «could not reach the device: ...» quando nulla si è connesso, e «connected, but could not list its points: ...» quando la connessione c'è stata e poi il dispositivo non ha risposto. È la risposta del dispositivo da leggere, non un guasto di HotLoop né una richiesta sbagliata. Una porta chiusa, una community sbagliata o un firewall finiscono tutti qui, e il messaggio è quello del driver.

## Chi può sondare e configurare

Ogni prodotto porta due permessi:

* `devices.write` per sondare e configurare, che attraversano la rete dalla macchina HotLoop. Anche salvare un dispositivo lo richiede.
* `devices.read` per elencare.

Le route sono in [L'API HTTP](/it/iot/api/#integrazioni).

## Aggiungi un'integrazione per un protocollo che puoi provare contro un vero server

Un'integrazione è un tipo Go con tre metodi e una chiamata `Register` nel suo `init`:

* `Info()` dice cos'è: id, nome, protocollo del driver, come chiedere l'indirizzo, e le domande.
* `Configure()` trasforma le risposte controllate in un indirizzo e nel blocco di configurazione proprio del driver. Rifiuta ciò che una domanda non può esprimere.
* `Discover()` raggiunge il dispositivo vero e riporta cosa c'è su di esso.

All'avvio, il framework rifiuta un'integrazione che non può essere una voce del catalogo. Sono questi casi:

* Un id duplicato.
* Un protocollo che il modello non dichiara.
* Una domanda senza etichetta.
* Una scelta senza opzioni.
* Un valore predefinito che non è una risposta valida.
* Un `showWhen` che nomina una domanda che non esiste.

Un test tiene inoltre ogni integrazione a un protocollo di cui un driver è compilato.

Dove non c'è un vero server su cui girare, non c'è un'integrazione. La [roadmap](/it/roadmap/) dice quali aspettano dell'hardware.
