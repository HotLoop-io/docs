---
title: "Note di rilascio: HotLoop core 4.25.0"
description: "Cosa porta HotLoop core 4.25.0, cosa cambia all'aggiornamento e cosa leggere prima di toccare un impianto in funzione."
sidebar:
  label: "4.25.0"
---

Un progetto Ignition Perspective arriva come Glass, con le stesse schermate, gli stessi faceplate e gli stessi pulsanti, e i pulsanti scrivono. I livelli di sicurezza decidono quale persona può fare quale scrittura su quale apparecchiatura, e il server lo fa rispettare. I pannelli Glass guadagnano trend, materiale in movimento, un banner di allarmi, temi chiaro e scuro e veri layout per telefono.

## Cosa è cambiato

- **Importazione da Perspective.** Un progetto Perspective da un backup del gateway o da un'esportazione di progetto arriva come pannelli Glass. Ogni vista mantiene layout, componenti, colori, binding, faceplate, popup con i loro parametri, dock, navigazione e controlli di ruolo. Le espressioni e i gestori di eventi Python arrivano come erano stati scritti e vengono eseguiti nella pagina come li legge il server. I tag che le schermate scrivono sono contrassegnati come scrivibili, e il rapporto di importazione elenca tutto ciò che non è stato mappato. Niente viene scartato in silenzio. `POST /api/dashboards/import/perspective` e lo strumento MCP `perspective_import` sono una prova a secco salvo diversa indicazione.
- **La scheda pannello Glass.** Un'intera schermata operatore in una sola scheda: binding che seguono l'impianto, pulsanti che scrivono tramite Safe writes, popup che si aprono sopra la schermata con i parametri forniti da chi li apre, dock e navigazione tra pannelli.
- **Elementi e layout dei pannelli.** Uno sparkline legato a un tag, materiale che scorre lungo una linea, un banner di allarmi per priorità con riconoscimento, temi del pannello chiaro e scuro, un layout disegnato per il telefono, un faceplate per telefono, cifre tabulari per i numeri che cambiano e popup che scorrono quando sono più alti dello schermo.
- **Livelli di sicurezza.** Livelli con nome che una persona possiede, impostati in Impostazioni, Utenti, e livelli che un tag richiede per essere scritto. Il server controlla ogni scrittura, da qualsiasi schermata, client o token, e la rifiuta con `403` indicando i livelli richiesti. Gli amministratori soddisfano ogni livello, quindi nessuno perde una scrittura che aveva. L'importazione imposta i livelli a partire dalle protezioni usate dalle vecchie schermate.
- **Gli impianti grandi si aprono in fretta.** Equipment entities disegna una finestra di riquadri alla volta e lascia assestare la ricerca. In un impianto con 11.840 tag, Equipment entities e Tags si aprono ciascuno entro 15 secondi, mentre prima entrambi andavano in timeout.
- **OPC UA PubSub Security Key Service.** Le chiavi ruotano e nessuno le digita. Un Gateway o un Edge risponde a `GetSecurityKeys` tramite il suo server OPC UA, attivo per impostazione predefinita, e il suo publisher e subscriber PubSub seguono questo servizio o quello di un altro fornitore.
- **Array, strutture e discovery PubSub.** Il publisher invia un array o una struttura come un unico campo, costruito da più tag. Un subscriber chiede a un publisher i suoi metadati, i suoi endpoint e la configurazione dei writer, e il publisher risponde, verificato con lo stack .NET dell'OPC Foundation.
- **Scritture sul server OPC UA.** Un client scrive un tag scrivibile tramite il server OPC UA, attraverso Safe writes, con lo stesso armamento e lo stesso audit di ogni altra scrittura. L'accesso con certificato X.509 è attivo per impostazione predefinita nel binario e nei chart.
- **SNMP set e BACnet WriteProperty.** Un tag armato viene scritto con un SNMP set o un BACnet WriteProperty tramite Safe writes, con priorità BACnet e relinquish, verificato su un agente reale e un dispositivo reale.
- **Ripristinare un backup su un gateway in esecuzione.** Un amministratore ripristina un backup con nome tramite l'API o MCP in un'unica transazione. Un backup che lo schema non può contenere, o un errore a metà strada, lascia il database com'era.
- **Interruttori dei servizi in Impostazioni.** Il server OPC UA, lo store and forward, il broker e i backup hanno ciascuno un interruttore nella schermata delle impostazioni, in tutte e quattordici le lingue.
- **UniFi.** HotLoop spegne e riaccende la porta di uno switch tramite la console, per qualsiasi porta e per il dispositivo sconosciuto più recente di una rete OT. L'Overview traccia il download e l'upload di ogni WAN. La sorveglianza OT conosce la porta su cui un PLC è stato collocato per la prima volta e genera un allarme quando il suo cavo compare su un'altra porta o su un altro switch, verificato su un vero UDM Pro.
- **Il Service del broker resta sulla 1883.** I chart di Gateway ed Edge pubblicano il broker sulla 1883 e sulla 8883 qualunque sia la porta su cui ascolta il pod, così un pod sulla rete del nodo accanto al broker del nodo stesso mantiene funzionanti tutti i client nel cluster.

## Migrazioni

- `0031_unifi_known_home`: dove appartiene un client UniFi sorvegliato.
- `0032_security_levels`: `users.levels` e `tags.write_levels`.

Entrambe si limitano ad aggiungere. Un rollback alla 4.24.7 funziona sul nuovo schema; è stato provato così.

## Modifiche all'API

- Novità: `POST /api/dashboards/import/perspective`, `GET /api/panels`, `GET /api/panels/compile`, `GET /api/tags/kinds`, `POST /api/backup/{name}/restore`.
- Nuovo campo: `securityLevels` su `POST /api/users` e `PUT /api/users/{username}`, e nella risposta di accesso e in `GET /api/auth/session`. Un `PUT` che lo omette mantiene i livelli della persona.
- Nuovo campo: `writeLevels` su un tag. Un tag salvato senza di esso mantiene i livelli che ha.
- Nuovo rifiuto: una scrittura su un tag i cui livelli la persona non possiede risponde `403` e indica i livelli richiesti.
- Nuovo strumento MCP: `perspective_import`.
- OPC UA: `GetSecurityKeys` sul server, e scritture sui tag scrivibili.

## Aggiornare dalla 4.24.7

Un semplice `helm upgrade`. Le due migrazioni vengono eseguite al primo avvio. Nessun nuovo secret.

Cambiano due impostazioni predefinite. L'accesso X.509 sul server OPC UA è attivo (`opcuaServer.allowX509: true`), e un certificato accede solo come l'utente a cui è associato. Il Service del broker pubblica la 1883 e la 8883 per nome, qualunque sia la porta su cui ascolta il pod.
