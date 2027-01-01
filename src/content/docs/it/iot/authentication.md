---
title: "Autenticazione: login, ruoli e utenti"
description: "Imposta login, ruoli, token e la schermata utenti, e scopri cosa deve dichiarare un'installazione dietro un proxy fidato per farne a meno."
sidebar:
  label: "Autenticazione e utenti"
---

:::note[Comprende anche ciò che sta arrivando]
Questa pagina comprende anche alcune novità successive a HotLoop core 4.33.1, l'ultimo rilascio. Alcune parti potrebbero non essere in ciò che hai installato. Le [note di rilascio](/it/releases/) dicono cosa è cambiato.
:::

Ogni scrittura nel tuo stabilimento dovrebbe portare il nome di una persona, e i login, i ruoli e i token di HotLoop lo rendono possibile. Fanno parte di HotLoop dalla 4.4.0, e ogni prodotto richiede ormai un login per impostazione predefinita. Prima della 4.4.0 il reverse proxy del dashboard EmberNET e una NetworkPolicy erano l'intero perimetro: l'attore registrato per una scrittura veniva da un header impostato dal proxy, e qualsiasi altra cosa sullo stesso segmento in grado di raggiungere la porta poteva falsificarlo.

Un semplice `helm install` o un'unità Podman Quadlet parte ora richiedendo un login. Funzionare senza login resta possibile, di proposito, per un'installazione isolata dietro il dashboard: vedi [Funzionare senza login](#funzionare-senza-accesso).

## In breve: chi può accedere e cosa può fare

- **Utenti locali, password bcrypt, sessioni lato server.** Non c'è ancora un provider di identità esterno. Vedi [Accesso degli agenti](/it/iot/mcp/) per il perimetro separato a bearer token che protegge l'interfaccia degli agenti, e che questo non sostituisce.
- **Tre ruoli d'impianto, admin, operator e viewer, e tre ruoli domestici, adult, kid e guest.** Admin può fare tutto, compreso gestire gli utenti. Operator può leggere tutto e scrivere tag, riconoscere allarmi e attivare automazioni, mentre viewer può leggere tutto e nient'altro. A un utente si può anche dare un elenco esplicito di permessi al posto di un ruolo, per qualsiasi cosa più ristretta. I ruoli domestici sono in [Ruoli domestici](#ruoli-domestici).
- **Una sessione è un cookie o un token bearer**, quello che al client riesce più comodo. L'interfaccia del browser usa il cookie; uno script o un altro servizio usa `Authorization: Bearer <token>`.
- **Un pannello condiviso fa accedere le persone con un PIN o un badge** e le disconnette quando nessuno lo tocca. Ogni scrittura porta il nome di una persona. Vedi [Pannelli kiosk](#pannelli-kiosk-pin-o-badge-e-disconnessione-per-inattività).
- **Le sessioni scadono.** `HOTLOOP_AUTH_SESSION_TTL`, 12 ore per impostazione predefinita. Non esiste "ricordami": una sessione che dura più di un turno di lavoro è una sessione che nessuno sorveglia.

## Crea il primo account

Il chart ne genera uno alla prima installazione e lo mostra una sola volta, nell'output NOTES di `helm install`:

```
helm install hotloop ./charts/hotloop \
  --namespace hotloop --create-namespace
```

Se avviate direttamente il binario, generate un hash e impostate due variabili:

```sh
hotloop hash-password
# Password: ********
# Confirm password: ********
# $2a$10$....................................................

export HOTLOOP_AUTH_ENABLED=true
export HOTLOOP_ADMIN_USER=admin
export HOTLOOP_ADMIN_PASSWORD_HASH='$2a$10$....................................................'
```

`hash-password` accetta anche `-password` direttamente, per uno script che ne ha già una:

```sh
hotloop hash-password -password 'something-long'
```

L'account admin così creato è un **bootstrap**, non un interruttore di reset. Una volta esistente, cambiare `HOTLOOP_ADMIN_PASSWORD_HASH` e riavviare non fa nulla. `EnsureAdminUser` crea l'account solo se quel nome utente non esiste: un valore qui non sovrascrive quindi mai una password cambiata da un operatore nell'interfaccia. Conta soprattutto in un aggiornamento Helm: riapplicare lo stesso `values.yaml` non deve ripristinare in silenzio la password di qualcuno.

## I ruoli decidono cosa può fare ciascuno

| Ruolo | Cosa può fare |
|---|---|
| **admin** | Tutto: `*`. Compreso creare, disabilitare ed eliminare utenti. |
| **operator** | Leggere ogni schermata. Scrivere tag (`POST /api/write`) e comandare entità (`POST /api/services/...`), impostare helper (`helpers.write`, vedi [Helper](/it/iot/helpers/)), avviare e fermare script (`scripts.run`, vedi [Script](/it/iot/scripts/)), applicare ricette (`recipes.apply`, vedi [Ricette di setpoint](/it/iot/recipes/)), creare una regola da un blueprint e aggiornarla (`blueprints.apply`, vedi [Blueprint](/it/iot/blueprints/)), vedere le schermate Glass offerte al ruolo (`dashboards.read`, vedi [HotLoop Glass](/it/iot/dashboards/)), leggere l'energia usata e quanto è costata (`energy.read`, vedi [Energia](/it/iot/energy/); creare un contatore o una tariffa è `energy.write`, compito di un admin), riorganizzare la bacheca, riconoscere, sospendere e riattivare gli allarmi, avviare le automazioni. Non può modificare le *definizioni* di dispositivi, tag, allarmi, automazioni, script, ricette, blueprint o schermate Glass, e non può gestire gli utenti. |
| **viewer** | Leggere ogni schermata. Nient'altro. |
| **adult** | Ciò che fa un operator, e dove si trova la casa (`presence.read`, `presence.report`, vedi [Presenza e famiglia](/it/iot/presence/)). Non può gestire gli utenti. |
| **kid** | Legge le stanze, le entità e le dashboard. Comanda luci, ventilatori e interruttori e nient'altro: niente serrature, coperture, valvole, clima, numeri, scene o script, niente scrittura diretta di tag, niente registro, niente utenti. Riferisce il luogo del proprio telefono. |
| **guest** | Legge le stanze e le dashboard, e comanda le luci. Nient'altro: niente registro, niente presenza, niente utenti. |

A un utente si può dare un elenco `permissions` esplicito al posto di un ruolo. L'elenco **sostituisce** del tutto il ruolo e non vi si aggiunge mai: un utente è o «il ruolo operator» o «esattamente questi permessi». Un solo posto mostra così cosa può fare qualcuno.

Le stringhe di permesso sono `resource.action`, `tags.write`, `alarms.ack`, oppure un jolly di risorsa, `tags.*`, oppure il jolly globale `*`. Non possono quindi discostarsi da ciò che controlla il codice.

## Ruoli domestici

Una casa ha tre tipi di persone, e l'operator e il viewer dell'impianto non sono nessuno dei tre. La differenza sta nei tipi di entità che una persona può comandare, che è una forma circoscritta di `values.write`:

| Permesso | Cosa permette di comandare a una persona |
|---|---|
| `values.write` | Ogni tipo di entità e una scrittura diretta di tag. Ogni account che esisteva prima dei ruoli domestici la possiede. |
| `values.write.<domain>` | Solo le entità di quel dominio: `values.write.light`, `values.write.fan`, `values.write.switch`. |
| `values.write.*` | Tutti i domini, ma non una scrittura diretta di tag. |

Un kid ha `light`, `fan` e `switch`; un guest ha `light`. Una chiamata su una serratura, una copertura, una valvola o un numero da parte di uno dei due risponde `403` indicando il permesso. Il rifiuto compare nel registro dell'entità come ogni altro.

### Chiamare come la persona che ha parlato

L'assistente vocale sente una persona e agisce per lei. Accede come account di servizio la cui lista di permessi è esattamente `users.actas`, e invia a ogni chiamata il nome account della persona:

```
Authorization: Bearer <the assistant's token>
X-HotLoop-Act-As: ben
```

La chiamata è allora di Ben. Decidono i suoi permessi. Il suo nome è l'attore nell'audit delle scritture e nel registro, e la sorgente della scrittura è `voice`. Il nome dell'account di servizio è solo la porta, e viene registrato. Nulla in quell'account amplia ciò che Ben può fare.

`users.actas` non fa mai parte di un ruolo, e un jolly non lo possiede. Una sessione admin non può quindi essere trasformata in qualcun altro da un header. Qualsiasi altro account che invii `X-HotLoop-Act-As` viene rifiutato con `403`, come un nome che non è un account attivo. Una chiamata non viene mai fatta in silenzio come la persona sbagliata. Non dare all'account dell'assistente nessun altro permesso.

## Scegli un livello di sicurezza

Un ruolo dice cosa può fare una persona in HotLoop. Un **livello di sicurezza** dice quali scritture sull'impianto una persona può fare, come fa Ignition. Un livello si indica con un percorso, `Authenticated/Roles/Maintenance`, e una persona ne tiene una lista accanto al ruolo. Impostali in **Impostazioni, Utenti** (Modifica, Livelli di sicurezza), oppure con `securityLevels` su `POST /api/users` e `PUT /api/users/{username}`. Un `PUT` che omette il campo mantiene i livelli della persona; una lista vuota li toglie.

Un tag può richiedere livelli (`writeLevels` sul tag). Il server rifiuta una scrittura su di esso quando la persona non ne possiede nessuno, qualunque schermata, client o token l'abbia prodotta. La risposta è `403`, con i livelli necessari. Un livello posseduto soddisfa uno richiesto quando è quel livello o sta sotto di esso lungo il percorso: una persona con `Authenticated/Roles/Engineer` soddisfa quindi un controllo su `Authenticated/Roles`. Un account con il permesso `*` (il ruolo admin) soddisfa ogni livello, così nessun admin perde nulla. Un tecnico di manutenzione ottiene esattamente le scritture di manutenzione.

Un tag salvato senza `writeLevels` mantiene quelli che ha; una lista vuota li cancella. L'importazione Perspective li imposta dalle protezioni che avevano le vecchie schermate ([Importazione Perspective](/it/iot/perspective-import/#livelli-di-sicurezza)). I livelli sono nella risposta di accesso e in `GET /api/auth/session`, così una schermata può mostrare o nascondere un controllo. È il server a rifiutare.

## Pannelli kiosk: PIN o badge, e disconnessione per inattività

Un pannello condiviso non dovrebbe mai scrivere a nome proprio. Sul tuo computer hai digitato la password una volta: una scrittura passa direttamente da Safe writes e registra te, come sempre. Un pannello a parete non è il computer di nessuno. Con l'accesso come `panel-3`, la traccia di controllo dice «panel-3 ha aperto la valvola», il che non dice nulla. Un pannello fa quindi accedere una persona con un PIN o un badge: ogni scrittura è di quella persona, e il pannello la disconnette quando nessuno lo tocca.

### Cosa vede l'operatore

Un pannello è uno schermo fisico: HotLoop aperto su `/?screen=<name>` (vedi [HotLoop Glass](/it/iot/dashboards/#ruoli-e-schermi)). Senza nessuno connesso mostra un solo campo, «PIN o badge», e nulla dell'impianto. Digita il PIN e premi Invio, oppure scansiona il badge. Il pannello apre allora la sua schermata Glass con il nome di chi è connesso e un pulsante **Esci** nell'angolo. Un pulsante di scrittura chiede la conferma e il motivo come ovunque. La scrittura è registrata a nome di quella persona.

Un pannello non ha una tastiera per il PIN, perché il suo browser (Firefox in modalità kiosk su Linux) non ne disegna nessuna. L'accesso mostra quindi un **tastierino PIN** in fondo allo schermo non appena il pannello lo chiede. Il tastierino mostra il PIN come puntini e conserva ogni cifra: un PIN che inizia con uno zero non è lo stesso PIN senza di esso. Il suo tasto Invio fa accedere. Un lettore di badge che digita continua a digitare nel campo. Un valore di badge che non è fatto di cifre ha un tasto **abc** che trasforma il tastierino in una tastiera. Un PIN sbagliato svuota il campo e riporta il tastierino. Il tastierino si può disattivare per un pannello con `keys=off` nel suo indirizzo; vedi [Tastiera su schermo](/it/iot/dashboards/#ruoli-e-schermi).

Dopo il limite di inattività, il pannello disconnette la persona e torna al campo PIN. Il server applica il limite oltre alla pagina: elimina una sessione kiosk inattiva per quel tempo. Una scrittura inviata dopo con il suo cookie viene rifiutata con un `401`, così una pagina chiusa o bloccata non lascia mai qualcuno connesso. Per usare il pannello con una password, scegli «Usa una password» sotto il campo. È l'accesso ordinario, con le 12 ore ordinarie e senza limite di inattività, perché è il login personale di qualcuno.

Toccare significa un tocco, un clic, un tasto o una scrittura. La schermata Glass che aggiorna i suoi numeri e il flusso in tempo reale non contano, perché girano con o senza qualcuno.

### Configurazione

Un admin dà a ciascuna persona un codice in **Impostazioni, Utenti**: **PIN o badge** sulla sua riga, il codice due volte, **Imposta**. Oppure tramite l'API, che è ciò che userebbe uno script che emette badge:

```sh
curl -X PUT -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' \
  -d '{"code":"482913"}' https://gateway/api/users/olga/pin

# Take it away (also signs them out of every panel)
curl -X DELETE -H "Authorization: Bearer $TOKEN" https://gateway/api/users/olga/pin
```

- **Un PIN è una credenziale.** È memorizzato come hash bcrypt allo stesso costo di una password. Non compare mai in chiaro, né nel registro di sistema né in una risposta. L'elenco utenti dice solo `hasPin`. Un backup contiene gli hash esattamente come quelli delle password ([Backup e ripristino](/it/iot/backup/)).
- **Un badge è un valore che digita un lettore a emulazione di tastiera.** Non c'è un driver hardware. Un lettore che si comporta come una tastiera digita il numero del badge nell'unico campo del pannello e preme Invio. Un badge è quindi un codice come un PIN: è ciò che il lettore digita, da 6 a 72 caratteri senza spazi, impostato sull'account.
- **Un codice, un account.** Il pannello trova la persona dal solo codice, perché un lettore di badge non digita un nome utente. Impostare un codice che ha già un altro account viene quindi rifiutato.
- Il codice viene controllato contro ogni account che ne ha uno, con lo stesso bcrypt che costa una password. Un hash con salt non si può cercare per valore. Al massimo servono un paio di secondi con decine di account con codice, e lo stesso tempo sia che il codice sia giusto o sbagliato.
- **Un codice fa accedere con il ruolo dell'account.** Daglielo a qualcuno il cui ruolo è quello che dovrebbe avere a un pannello. Una sessione kiosk ha i permessi propri dell'account, nulla di più ristretto. Il codice di un viewer fa accedere un viewer, le cui scritture il gate rifiuta come sempre.
- **Disabilitare un account** termina le sue sessioni di pannello come le altre, e il codice di un account disabilitato non fa più accedere. Togliere il codice disconnette l'account dai pannelli. La sua password e la sessione del suo computer restano.

### Il tempo di disconnessione per inattività

Quindici minuti per impostazione predefinita: abbastanza per condurre un cambio formato con una cartella a portata di mano, o per andare alla valvola e guardarla muoversi; abbastanza poco perché un pannello lasciato a fine lavoro non sia ancora il nome di qualcuno per la persona successiva. È un mio giudizio, non un numero fissato dal codice o da una norma. Cambialo in **Impostazioni, Impianto, Disconnessione kiosk per inattività (secondi)**, da 10 secondi a 12 ore, senza redeploy. Oppure imposta un valore predefinito con `HOTLOOP_AUTH_KIOSK_IDLE` (una durata, `15m`). Ciò che è impostato in Impostazioni vince sulla variabile. La sessione termina comunque a `HOTLOOP_AUTH_SESSION_TTL`, come ogni sessione.

### Il blocco dopo password e PIN errati

Una password o un PIN sbagliato viene contato contro l'**account** su cui è stato provato. Dieci errori di fila bloccano quell'account per cinque minuti, e nessun altro. Una password o un PIN giusto prima del decimo azzera il conteggio. Un blocco scaduto dà dieci nuovi tentativi. Un account bloccato rifiuta un accesso qualunque cosa si digiti, con un `429` che dice quanto aspettare. Un blocco ferma i nuovi accessi e nient'altro: una sessione che l'account ha già prosegue, richieste e flusso in tempo reale compresi. Dieci tentativi sbagliati di qualcun altro non possono quindi spegnere lo schermo di un operatore in linea. Il blocco vale allo stesso modo per gli accessi con password e con PIN. Ogni blocco è nel registro di sistema (categoria `auth`).

- **Da dove vengono i numeri.** NIST SP 800-63B dice che un verificatore limita i tentativi falliti consecutivi su un singolo account. La revisione 3, sezione 5.2.2, e la revisione 4, sezione 3.2.2, fissano entrambe il massimo a 100. Entrambe dicono che un operatore può impostarlo più basso, e la revisione 4 consente anche di far attendere il richiedente dopo i fallimenti. Questa è quell'attesa, non una disabilitazione permanente. Dieci è un decimo del tetto del NIST, e più di quanto chiunque sbagli per caso. A dieci tentativi ogni cinque minuti, il milione di possibilità di un PIN di sei caratteri richiede circa 350 giorni. È anche abbastanza breve perché un operatore che ha sbagliato tasto torni dopo un caffè. Sei caratteri come minimo per un PIN è il limite della revisione 3, sezione 5.1.1.2, per un segreto assegnato: un amministratore che consegna un PIN ne assegna uno. Dieci e cinque sono una mia scelta entro il limite del NIST, non numeri del NIST.
- **Entrambi sono impostazioni.** **Impostazioni, Impianto**: «Blocca un account dopo questo numero di password o PIN errati» vale 10 per impostazione predefinita, da 1 a 100, e 0 lo disattiva. «Quanto resta bloccato un account bloccato» vale 5 minuti per impostazione predefinita, da 10 secondi a un giorno. Le variabili sono `HOTLOOP_AUTH_LOCKOUT_ATTEMPTS` e `HOTLOOP_AUTH_LOCKOUT_DURATION` (una durata, `5m`). Impostazioni vince sulla variabile.
- **Un admin può sbloccare un account.** **Impostazioni, Utenti** mostra un account bloccato come `locked` con un pulsante **Sblocca**, oppure `DELETE /api/users/{username}/lockout`. Il conteggio riparte da zero.
- **Mai il pannello.** Un codice sbagliato digitato a un pannello non viene mai contato contro il pannello: gli errori di una persona non fermano quindi mai la successiva.
- **Un codice da solo non si può contare, quindi il pannello viene rallentato.** Un lettore di badge digita solo il badge, e un PIN sbagliato digitato da solo non corrisponde a nessun account, quindi non c'è un account contro cui contarlo. Contarlo contro il pannello bloccherebbe il lavoratore successivo per gli errori dell'ultimo, ed è per questo che un pannello non viene mai bloccato. Invece ogni errore consecutivo fa attendere quel pannello mezzo secondo in più prima di controllare il successivo: l'attesa è di 0,5 secondi dopo il primo errore e di 1 dopo il secondo, fino al tetto predefinito di 3 secondi. Un codice giusto riparte da capo. Il lavoratore successivo entra quindi dopo al massimo il tetto. Chi tenta di indovinare ottiene un tentativo per tetto e per pannello: un milione di PIN a sei cifre richiederebbe oltre un mese. I tentativi inviati insieme si mettono in coda e ognuno aspetta il suo turno. Un PIN digitato con il suo nome utente non viene rallentato: appartiene all'account, e blocca l'account come una password sbagliata. Imposta l'attesa massima in **Impostazioni, Impianto, Attesa massima di un pannello dopo PIN errati (secondi)**, da 0 a 30. `HOTLOOP_AUTH_PANEL_DELAY_CAP` imposta il valore predefinito (una durata, `3s`), e 0 lo disattiva. Tre secondi sono una pausa che un lavoratore che ha sbagliato può sopportare, e abbastanza lenta da contare per chi prova ogni codice. Il passo di mezzo secondo è fisso.
- **Quale pannello è quale.** È l'indirizzo del client: il primo salto di `X-Forwarded-For` quando un proxy ne ha impostato uno, altrimenti l'indirizzo della connessione stessa. L'elenco delle sessioni registra lo stesso indirizzo. Prima dell'accesso non si sa nulla di meglio: non c'è ancora una sessione, e un client può buttare un cookie per ricominciare l'attesa. Dietro un proxy che imposta `X-Forwarded-For`, ogni pannello attende quindi per conto suo. Dietro uno che non lo imposta, tutti i pannelli condividono l'indirizzo del proxy e si rallentano a vicenda, al massimo del tetto. E un client che raggiunge direttamente la porta può inviare un proprio `X-Forwarded-For` ed evitare l'attesa. Per questo è un rallentamento e il blocco sull'account è il controllo vero. Dove indovinare conta, usa la forma con il nome utente, o valori di badge lunghi e casuali.
- **Dice che l'account esiste.** Il `429` è per un account che esiste, quindi dice a chi prova dei nomi quali esistono. È ciò che è un blocco.

### Che cosa fa il pannello

- **Il blocco segue l'account.** Una password, o un PIN con il suo nome utente, si blocca come descritto in [Il blocco](#il-blocco-dopo-password-e-pin-errati).
- **Disconnette quando il tempo è scaduto.** Il pannello torna al campo del PIN.
- **Un pannello connesso con una password** (come si doveva gestire prima) continua a funzionare come prima e scrive ancora come quell'account. Per un pannello condiviso, date PIN alle persone che lo usano e nessun accesso operatore permanente.
- **Un lettore di tipo tastiera è il lettore di badge.** I permessi sono quelli della persona connessa.

## Gestire gli utenti dalla schermata utenti

Solo admin. Nell'interfaccia è **Impostazioni, Utenti**. Elenca ogni account con il suo ruolo, se è attivo e quando ha effettuato l'ultimo accesso. Offre Aggiungi un utente, Modifica (ruolo, e disattivazione), Nuova password ed Elimina. Non viene disegnato nulla per chi non ha `users.manage`, o quando l'autenticazione è disattivata. Un account i cui permessi sono stati elencati uno per uno compare come `custom` con il loro numero. Modifica mantiene la lista a meno che tu scelga un ruolo, che la sostituisce. Le stesse azioni via API REST:

Una password è di 8-72 byte: 72 è il limite proprio di bcrypt, e una più lunga viene rifiutata con questa spiegazione. Funziona allo stesso modo su OPC UA (vedi [Server OPC UA](/it/edge/opc-ua-server/#chi-può-accedere)). Nelle versioni precedenti una password oltre 64 byte poteva accedere qui e non là.

```sh
# List
curl -H "Authorization: Bearer $TOKEN" https://gateway/api/users

# Create
curl -X POST -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' \
  -d '{"username":"j.smith","password":"something-long","role":"operator"}' \
  https://gateway/api/users

# Disable (does not delete; also revokes every session that account holds)
curl -X PUT -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' \
  -d '{"role":"operator","disabled":true}' \
  https://gateway/api/users/j.smith

# Reset a password an operator forgot
curl -X POST -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' \
  -d '{"password":"a-new-one"}' \
  https://gateway/api/users/j.smith/password
```

Due rifiuti vale la pena conoscerli prima che sorprendano qualcuno:

- **Non potete eliminare il vostro account mentre siete connessi con esso.** Passate prima a un altro account admin.
- **Non puoi disattivare né eliminare l'ultimo account admin attivo.** Promuovi un secondo account ad admin, o lasciane uno in pace, prima di rimuovere il primo. Senza questo controllo, un solo errore in una sincronizzazione utenti via script chiude fuori tutti, senza una sessione admin per rimediare.

Qualsiasi utente connesso può cambiare la propria password senza nessuna delle due restrizioni:

```sh
curl -X POST -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' \
  -d '{"currentPassword":"old","newPassword":"new"}' \
  https://gateway/api/auth/password
```

Un cambio di password revoca ogni sessione che quell'account possiede, compresa quella che ha fatto la richiesta. Il client deve accedere di nuovo.

## Le credenziali dei dispositivi sono in sola scrittura

Aggiunto nella 4.15.1. Prima, `GET /api/devices` e `GET /api/devices/{id}` restituivano il `config` e l'`address` di un dispositivo esattamente come memorizzati: qualsiasi utente connesso, viewer compresi, poteva quindi leggere la password del broker MQTT, le credenziali HTTP e MTConnect e qualunque altro segreto salvato in un dispositivo. La 4.15.0 nascondeva solo la password OPC UA. Dalla 4.15.1 le credenziali di un dispositivo non possono essere rilette tramite l'API da nessun ruolo, **admin compreso**. Per cambiarne una si invia un nuovo valore.

### Cosa conta come credenziale

| Protocollo | Nascosto nella configurazione | Nascosto anche |
|---|---|---|
| MQTT | `password` | le informazioni utente e i valori segreti della query nell'indirizzo (`mqtt://user:pass@broker`) |
| HTTP | `password`; ogni valore in `headers` tranne alcuni semplici (`Accept`, `Accept-Encoding`, `Accept-Language`, `Cache-Control`, `Content-Type`, `User-Agent`); `body` e `writeBody` quando citano una credenziale (`password`, `token`, `apiKey`, e simili); un valore di query dall'aspetto segreto in `writeUrl` | le informazioni utente e i valori segreti della query nell'indirizzo e in `writeUrl` |
| MTConnect | `password`; ogni valore in `headers`, con le stesse eccezioni | le informazioni utente e i valori segreti della query nell'indirizzo |
| OPC UA | `password` | anche le informazioni utente nell'indirizzo sono nascoste, e il driver le ignora, dato che l'URL di un endpoint OPC UA non porta credenziali |
| Modbus, S7comm, EtherNet/IP | nessuna delle loro opzioni è una credenziale | le informazioni utente nell'indirizzo sono nascoste e ignorate dal driver, per lo stesso motivo |

Il percorso di un file di chiave (`keyFile`) non è materiale di chiave e viene mostrato. Neppure un flag come `allowInsecureCredentials`.

Gli elenchi qui sopra sono verificati nel codice. Un test legge la struttura delle opzioni di ogni driver. Fallisce quando un'opzione non è né nell'elenco delle credenziali né in quello delle opzioni note come non tali (`plainConfigKeys`). Fallisce anche quando una mappa di voci libere o un campo di testo libero non è nell'elenco delle credenziali, e quando uno dei due elenchi nomina qualcosa che nessun driver legge. Una nuova opzione non può quindi uscire finché qualcuno non decide di che tipo sia.

Come rete sotto gli elenchi, qualsiasi chiave a qualsiasi profondità della configurazione di un dispositivo viene nascosta per nome, in ogni protocollo. Una chiave è nascosta quando contiene `password`, `passwd`, `passphrase`, `pwd`, `secret`, `token`, `apikey`, `authorization`, `credential`, `private`, `bearer`, `cookie`, `basicauth`, `signature`, `jwt`, `oauth`, `sessionid` o `connectionstring`, o termina con `key`, o ha come parola intera una tra `pass`, `pw`, `pwd`, `passwd`, `auth`, `cred`, `creds`, `sig`, `signature`, `sas`, `jwt`, `otp`, `pin` o `psk`. Le parole si dividono alla punteggiatura e al passaggio da minuscola a maiuscola: `db_pass`, `smtp_pw`, `apiAuth` e `sasToken` contano, `bypass`, `compass`, `passive`, `authority` e `pinned` no. Maiuscole e punteggiatura sono ignorate, come le grafie che `encoding/json` leggerebbe comunque come la stessa chiave (una s lunga per s, il segno Kelvin per k). La regola delle parole brevi è brusca: una chiave che nessuno ha esaminato, come `authMode`, è nascosta finché non viene aggiunta a `plainConfigKeys`.

Un valore nascosto per nome, e tutto ciò che sta sotto una chiave del genere, viene sostituito qualunque sia il suo tipo (un numero viene nascosto come una stringa), tranne un booleano, che non può essere una credenziale. Una stringa che porta una credenziale nel suo testo viene nascosta per intero ovunque sia: una riga di comando con `--password hunter2`, una coppia `password=...` o una stringa di connessione, `Authorization: Bearer ...`. Un dispositivo senza credenziale impostata non ne mostra nessuna, così "nessuna password" e "una password che non posso vedere" si distinguono. Una configurazione che non si può leggere come JSON viene mostrata come `{}` anziché così com'è.

Un valore nascosto appare come `[redacted]`. In un indirizzo sostituisce la password e mantiene il nome utente (`http://svc:[redacted]@meter/api`), oppure l'intera informazione utente quando non ci sono i due punti, e il valore di ogni parametro dall'aspetto segreto della query e del frammento (`?fmt=json&token=[redacted]`, `#access_token=[redacted]`). I parametri sono separati da `&` o `;`, o dalle loro forme con percentuale `%26` e `%3B`, e ciascuno è giudicato da solo, quindi `?fmt=json` resta leggibile. Un parametro chiamato `code` conta come segreto in un indirizzo, per la chiave di Azure Functions in `?code=`, e in nessun altro posto. Una query che non si può leggere in modo pulito (un escape percentuale non valido, un carattere di controllo) viene nascosta per intero anziché indovinata.

### Salvare un dispositivo

`POST /api/devices` crea un dispositivo quando l'id è nuovo e lo sostituisce quando l'id esiste. Non c'è un `PUT` separato. Per ogni credenziale nell'indirizzo e nella configurazione:

| Cosa invia la richiesta | Risultato |
|---|---|
| Un nuovo dispositivo con un valore reale | Il valore viene memorizzato così com'è. |
| Un nuovo dispositivo con `[redacted]` | Rifiutato con un 400. Il segnaposto non viene mai memorizzato come credenziale. |
| Un dispositivo esistente, `[redacted]` | Il valore memorizzato viene mantenuto. |
| Un dispositivo esistente, chiave omessa | Il valore memorizzato viene mantenuto. Un client che non conosce i segreti non può cancellarne uno per errore. |
| Un dispositivo esistente, una nuova stringa o un nuovo numero | Sostituisce il valore memorizzato. |
| Un dispositivo esistente, una stringa vuota o `null` | Cancella il valore memorizzato. È l'unico modo per rimuovere una credenziale. |
| `[redacted]`, senza nulla di memorizzato da mantenere | Rifiutato con un 400. |

Il segnaposto non viene mai memorizzato, ovunque compaia in una configurazione o in un indirizzo: viene sostituito dal valore memorizzato nello stesso punto, oppure rifiutato quando non ce n'è.

Due dettagli. Dentro `headers` (una mappa le cui voci sono state scelte dalla persona) l'unità è la mappa: una voce omessa viene rimossa, `{}` le cancella tutte, e omettere l'intera chiave `headers` le mantiene. Una chiave viene confrontata senza distinguere le maiuscole, come la confrontano i driver. E tutto ciò che non è una credenziale viene sostituito come sempre: un dispositivo salvato senza alcun `config` mantiene le sue credenziali e nient'altro.

L'editor dei dispositivi dell'interfaccia web mostra la configurazione di un dispositivo come la restituisce l'API, segnaposto compresi, e salva ciò che mostra. Modificare un dispositivo senza toccare una credenziale la mantiene quindi. **Per cambiare un segreto nell'interfaccia, sostituite il `[redacted]` nella configurazione (o nell'indirizzo) con il nuovo valore.** Nulla viene precompilato con il vecchio, quindi chi modifica un dispositivo deve conoscere la credenziale per cambiarla.

### Spostare un dispositivo non porta con sé i suoi segreti

Le credenziali conservate vengono inviate a ciò che il dispositivo indica. Se venissero mantenute quando un dispositivo viene spostato, chiunque potesse salvare un dispositivo potrebbe leggere una credenziale memorizzata puntandolo a un listener proprio e lasciando che il gateway la presentasse. Quando un salvataggio cambia quindi l'host o la porta dell'indirizzo, o di `writeUrl`, e manterrebbe una credenziale memorizzata (tramite segnaposto o omettendola), viene rifiutato con un 400 che nomina le credenziali. Inseriscile di nuovo, oppure invia una stringa vuota per cancellarle. Cambiare il percorso, lo schema o qualsiasi altra cosa del dispositivo non conta come spostamento, e un dispositivo senza credenziali memorizzate può essere spostato liberamente.

### Dove una credenziale non compare

Per un dispositivo di ogni protocollo, con una credenziale in ogni posto in cui può trovarsi, i test la cercano in questi posti: ogni endpoint dei dispositivi (risposte di elenco, lettura, creazione e aggiornamento) per un viewer, un operator e un admin; ogni altro endpoint di lettura; `/api/diagnostics` e `/api/status`; `/api/sites` e i server MCP in uscita che elenca; il flusso di eventi in tempo reale; il registro di sistema e l'audit delle scritture; le risposte di errore; ogni strumento e risorsa MCP; e il log del processo a livello debug, dal runtime e dai driver. Il testo di errore di un driver e gli eventi e i log del runtime sono ripuliti dalle credenziali di un dispositivo, per valore e per forma, perché un errore può ripetere un indirizzo o la risposta di un server. Una credenziale di uno o due caratteri viene sostituita solo dove compare come parola a sé, perché sostituirla ovunque rovinerebbe il messaggio.

### Dove le credenziali restano in chiaro

Sola scrittura riguarda l'API. Il gateway ha bisogno dei valori reali per connettersi, e questi posti li conservano come sono memorizzati:

- **Il database.** Le credenziali dei dispositivi sono nelle colonne `config` e `address`. Con `HOTLOOP_SECRET_KEY_FILE` impostato, quelle con chiave in `config` (ogni `password`, i valori delle intestazioni) sono cifrate con una chiave tenuta fuori dal database, e così un indirizzo o un'opzione con una credenziale scritta nel testo (`mqtt://user:pass@host`, `?token=`), sigillati per intero. Vedi [Backup e ripristino](/it/iot/backup/#credenziali-dei-dispositivi-e-chiave-segreta).
- **Backup.** `devices.copy` in un backup le contiene, cifrate o meno esattamente come il database (vedi [Backup e ripristino](/it/iot/backup/#proteggere-i-file-di-backup)).
- **File dei dispositivi del Relay.** Il Relay legge un file JSON che porta le credenziali dei suoi dispositivi, descritto in [Riferimento del Relay](/it/relay/reference/#credenziali-nel-file-dei-dispositivi-4150).
- **L'invio della configurazione alla flotta.** Un file dei dispositivi inviato a un relay viene pubblicato così com'è su un topic MQTT, retained. Vedi [Gestione della flotta](/it/gateway/fleet/).

Proteggete di conseguenza il database, il volume dei backup, il file dei dispositivi del relay e il broker. Oscurare l'API non cambia nulla di tutto questo.

### Se utenti non fidati potessero raggiungere l'API

Prima della 4.15.1, qualsiasi utente connesso poteva leggere le credenziali dei dispositivi memorizzate tramite l'API. Un operatore il cui gateway era raggiungibile da utenti che non avrebbero dovuto averle (un account viewer consegnato a un appaltatore, per esempio) dovrebbe ruotare le credenziali dei dispositivi che contiene: il broker MQTT, gli endpoint HTTP e MTConnect e gli account OPC UA. Non c'è stata alcuna versione pubblica dalla 4.3.1, quindi l'esposizione è limitata alle installazioni di build non rilasciate.

## Cosa registra la traccia di controllo

Ogni scrittura passava già da `write_audit` con una colonna `actor`, vedi Safe writes nel README principale. Quella colonna ora viene dalla sessione, non da un'intestazione, e su un pannello kiosk la sessione è la persona che ha effettuato l'accesso con il suo PIN o badge:

```
> write_tag tag=press-01/Zone1_Temp value=99 reason="testing"
```

registra `j.smith`, il nome utente della sessione che ha fatto la chiamata, non ciò che `X-Forwarded-User` diceva. Il registro di sistema (`GET /api/events`, categoria `auth`) registra gli accessi, gli accessi kiosk, le disconnessioni, i cambi di password e ogni azione di gestione utenti, compresa l'impostazione o la cancellazione di un PIN (mai il PIN stesso). Esiste per lo stesso motivo dell'audit delle scritture: una modifica di sei mesi fa deve poter essere spiegata, non solo vista.

## Funzionare senza accesso

Impostate `HOTLOOP_AUTH_INSECURE=true` (o `auth.insecure: true` nel chart) per funzionare esattamente come ogni versione precedente alla 4.4.0: nessuna sessione richiesta, l'attore registrato per una scrittura viene da `X-EmberNET-User` o da intestazioni di proxy simili, e ricade su `"operator"` se non ce n'è nessuna.

È una scelta reale e difendibile per un'installazione in cui la NetworkPolicy propria del dashboard EmberNET è il vero perimetro e nient'altro può raggiungere il pod. Non è più il valore predefinito. Quella condizione è facile da credere e difficile da verificare dall'interno del pod. Tutto il senso della 4.4.0 è che un errore in una NetworkPolicy, o un'installazione che si scopre non essere dietro il dashboard, non faccia mai restituire a `actor(r)` qualcosa che un attaccante ha scelto.

`config.Validate` rifiuta di avviarsi con l'autenticazione né abilitata né riconosciuta in questo modo, proprio perché "nessuna autenticazione" sia sempre una decisione che qualcuno ha preso scritta nella configurazione stessa dell'installazione, e non un valore predefinito che nessuno ha scelto.

## Accedere dalla dashboard EmberNET

Un tenant che installa HotLoop dall'App Store EmberNET va da LAUNCH nell'app già connesso come sé stesso, senza che venga distribuita alcuna password. L'host delle app della dashboard mette `X-Embernet-Assertion` su ogni richiesta che porta a questo pod: un token ES256, valido per circa un minuto, firmato con una chiave privata che solo la dashboard possiede. Nomina la persona (`email`), il tenant, l'unica app per cui è stato fatto (`aud`, `<tenant>/<Service name>`) e il ruolo HotLoop a cui il tenant associa il ruolo dashboard di quella persona (`role`: `admin`, `operator` o `viewer`).

È disattivato a meno che non sia configurata una chiave pubblica, e in tal caso tutto il resto funziona come prima: account locali, il cookie, il token bearer, il pannello kiosk.

| Variabile | Valore del chart | Cosa fa |
|---|---|---|
| `HOTLOOP_AUTH_ASSERTION_PUBLIC_KEY` | `embernetSignin.publicKey` | la chiave PUBBLICA della dashboard, PEM PKIX, ECDSA P-256. Lo store la compila in fase di deploy. |
| `HOTLOOP_AUTH_ASSERTION_AUDIENCE` | ricavato dal namespace e dal nome della release | `<tenant>/<Service name>`. Obbligatorio con la chiave; un token fatto per un'altra app o un altro tenant viene rifiutato. |
| `HOTLOOP_AUTH_ASSERTION_ISSUER` | `embernetSignin.issuer` | `embernet-dashboard` |
| `HOTLOOP_AUTH_ASSERTION_HEADER` | `embernetSignin.header` | `X-Embernet-Assertion` |

Cosa fa un'asserzione valida: la persona ottiene un utente qui la prima volta che la dashboard garantisce per lei (con nome tratto dal suo indirizzo, senza password, quindi niente da indovinare), il ruolo dell'utente segue ciò che la dashboard ha inviato a ogni richiesta, e la traccia di controllo la nomina. Cosa fa una non valida: 401, e non viene messa da parte in silenzio a favore di un cookie di sessione che si trova lì per caso. Vengono rifiutati una firma errata, qualsiasi algoritmo diverso da ES256, un token scaduto o non ancora valido, uno che dura più di dieci minuti, un emittente errato, il pubblico di un'altra app o di un altro tenant, una dichiarazione di tenant in disaccordo con il pubblico, un ruolo che non è uno dei nostri e un nome senza indirizzo.

Un admin locale ha l'ultima parola su qualcuno che la dashboard ha lasciato entrare: disabilitate l'utente e resta fuori, dategli un elenco di autorizzazioni esplicito e lo mantiene. Le scritture hanno ancora bisogno degli interruttori di scrittura del pod; un'asserzione non li amplia mai. Uscire da una sessione creata dalla dashboard non la termina: l'accesso finisce alla prima richiesta che la dashboard smette di firmare.
