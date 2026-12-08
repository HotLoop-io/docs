---
title: "Dispositivi seriali e a testo"
description: "Porta online ricevitori AV, proiettori, display, matrici, illuminazione e piscine con un solo driver. Scrivi, prova e condividi tu le definizioni."
---

Molte apparecchiature parlano a righe di testo o con frame semplici su un socket o una porta seriale. Questo include ricevitori AV, proiettori, display, matrici di commutazione, processori di illuminazione e controller per piscine e allarmi. HotLoop ha un solo driver per tutte, `serialdef`, e il protocollo non è nel driver. È una **definizione** scritta dentro HotLoop. Ha un piccolo file YAML per l'inquadramento. Ha uno script Lua facoltativo in sandbox per ciò che un modello non può dire. Ha vettori di prova che devono passare prima del salvataggio. Ne sono incluse circa venticinque famiglie. Chiunque può scriverne una, aggiungerla e condividerla.

## Aggiungere un dispositivo

1. Aggiungi un dispositivo con il protocollo `serialdef`.
2. L'indirizzo dice dove e come, come mostra questa tabella:

| Indirizzo | Che cosa fa |
|---|---|
| `192.168.1.40` oppure `192.168.1.40:23` | un protocollo testuale su un socket, sulla porta della definizione quando non ne viene data una |
| `tcp://host:4999` | lo stesso, detto a voce alta; anche un adattatore seriale nella sua modalità socket semplice |
| `rfc2217://host:4001` | una porta seriale su un adattatore di rete che parla RFC 2217. Velocità, bit di dati, parità e bit di stop vengono inviati all'adattatore, così le impostazioni della definizione raggiungono la linea |
| `serial:/dev/ttyUSB0`, `/dev/ttyUSB0`, `COM3` | una porta seriale di questa macchina, come un adattatore USB |

3. Le opzioni: `{"definition":"denon-avr-telnet"}`. Seguono tutte. `definition` è l'id. `version` fissa una versione, e vuoto è la più recente. `transport` (`type`, `port`, `baud`, `dataBits`, `parity`, `stopBits`) sostituisce le impostazioni di linea della definizione. `username`, `password` e `setId` vanno allo script della definizione. Questo li legge come `opts.username`, `opts.password` e `opts.id`. `staleSeconds` fa leggere come cattivo uno stato più vecchio di così.
4. Tag. L'indirizzo di un tag è uno **stato** che la definizione legge (`power`, `volume`). Oppure è un'**azione** che la definizione può inviare. Esempi sono `action:power_on` e `action:output_set?id=3` con parametri fissi. Uno stato è in sola lettura a meno che un'azione della definizione dica che lo `sets`. Allora scrivere il tag invia quell'azione con il valore scritto. Browse elenca ogni stato e azione della definizione.

La stessa definizione funziona invariata su un socket, un adattatore seriale di rete e una porta seriale USB. Cambiano solo l'indirizzo (e le impostazioni di linea). Una linea attiva con un dispositivo diventato silenzioso viene data per caduta. Succede quando il dispositivo non ha detto nulla per tre volte la sua interrogazione più lenta. Il runtime si riconnette allora, come fa per ogni driver.

Modbus non è un protocollo testuale. Il driver Modbus di HotLoop parla già Modbus TCP, RTU e RTU incapsulato in TCP. Quindi un adattatore nella sua modalità Modbus (un USR-W610, un gateway Waveshare, un Elfin EW11) è un dispositivo Modbus. Il driver testuale serve per le modalità raw e RFC 2217 dell'adattatore.

## Una definizione

```yaml
id: denon-avr-telnet            # lower case; the name a device's options use
version: 1.0.0                  # semver; every save is a new version, never a replacement
label: Denon AVR (telnet or RS-232)
transport: { type: tcp, port: 23, baud: 9600 }     # tcp, rfc2217 or serial; the device can override
framing:
  encoding: ascii               # ascii, utf8 or binary
  terminator: "\r"              # ends a frame, both ways; send_terminator to differ
  idle_timeout_ms: 200          # or end a frame after this much silence
  gap_ms: 50                    # least time between two commands sent
checksum: none                  # none, sum8, neg8, xor8, crc16-modbus, crc16-xmodem, crc32
polling:
  - { command: "PW?", every_s: 30 }
map:
  - action: power_on
    format: "PWON"
  - action: volume_set
    format: "MV{volume:02d}"    # {name:03d}, {name:02x}, {name:.1f}, {name:s}; {{ and }} are braces
    param: volume               # what the one value written to a tag is called in the format
    sets: volume                # writing the tag called volume sends this
  - state: power
    match: "^PW(ON|STANDBY)$"   # a regular expression (Go's syntax)
    value: "$1"                 # default: group 1, or the whole match
tests:
  - { in: "PWON\r", state: { power: "ON" } }
  - { action: power_on, out: "PWON\r" }
```

Tutto ciò che una definizione può dire:

* **transport**: `type`, `port`, `baud`, `data_bits`, `parity` (`none`, `even`, `odd`), `stop_bits`.
* **framing**: `encoding`, `terminator`, `send_terminator`, `fixed_length`, `idle_timeout_ms`, `max_frame`, `gap_ms` e `reply_timeout_ms`. `max_frame` vale 4096 per impostazione predefinita, e una riga che non finisce mai viene tagliata lì. `reply_timeout_ms` vale 2000 per impostazione predefinita. Uno script `frame()` può inquadrare ciò che questi non possono.
* **checksum**: un nome, oppure `{type, encode: raw|hex, lower}`. Viene aggiunto a ciò che si invia (prima del terminatore), e su ciò che si riceve viene controllato e rimosso. Un frame con un controllo sbagliato viene scartato e contato, e i suoi stati non vengono letti. `verify: false` mantiene la rimozione ed elimina il controllo.
* **connect**: comandi inviati ogni volta che la sessione si apre. **chat**: coppie `{match, send}` che rispondono a un prompt che il dispositivo lascia senza terminare la riga (`login:`), una volta per sessione. **keepalive**: un'interrogazione inviata solo su una linea silenziosa.
* **polling**: `command` (testo letterale, con controllo e terminatore aggiunti) oppure `action` (un'azione della mappa), `every_s` e `reply`. `reply` è un'espressione a cui la risposta deve corrispondere.
* **map**: regole `action` (`format`, `param`, `sets`, `reply`) e regole `state` (`match`, `value`, `lookup`). Un nome di stato può contenere ciò che la corrispondenza ha trovato: `state: "zone${1}_volume"`. Ogni regola di stato che corrisponde a un frame imposta il suo stato, quindi un frame può impostarne diversi.
* **ref** (in una voce di polling o in una regola di mappa): dove il documento del produttore mostra il comando, come `p.<page>: <text>`. È documentazione, e il costruttore con IA la compila.
* **discovery**: ciò che si sa per trovare il dispositivo (`method`, `name`); descrive, e l'indirizzo connette.
* **tests**: vettori di prova. Il vettore `{in, state}` fornisce byte (`in_hex` per il binario) e controlla gli stati che danno. Il vettore `{in, ignored: true}` dice che non ne danno nessuno. Il vettore `{in, dropped: true}` dice che il frame è rifiutato (un controllo sbagliato). Il vettore `{action, params, out}` controlla i byte che un'azione invia.
* **script**: Lua, più sotto.

Una chiave che una definizione usa e che HotLoop non conosce è un errore. Lo è anche ogni espressione regolare che non compila. Lo è anche un formato con un campo che non può riempire. Lo è anche un controllo che non ha. Lo è anche una definizione senza vettori di prova. Si segnalano tutti i problemi, non solo il primo.

## La metà Lua

Per ciò che YAML non può dire: un'intestazione con prefisso di lunghezza, un controllo su una parte di un frame, una risposta binaria, JSON. Lo script è Lua 5.3, eseguito da un Lua scritto in Go, senza cgo e senza libreria C. Lua 5.3 ha ciò che serve a un protocollo: interi a 64 bit e operatori sui bit. Ha `string.pack` e `string.unpack`. Ogni chiamata in uno script riceve un budget di cicli CPU, memoria e tempo reale. La VM la ferma nell'istante in cui uno si esaurisce, ovunque sia. Questo include un `while true do end` e una ricerca di pattern che non finisce mai. Include una stringa raddoppiata finché la macchina resta senza memoria. L'errore dice quale. Il frame è perso, e il driver e tutte le altre connessioni restano attivi.

Uno script vede `base`, `string`, `table`, `math` e `utf8`, e nient'altro. Non ha `io`, `os`, `package`, `debug` né `coroutine`. Non ha `load`, `dofile`, `loadfile`, `require` né `print`. Non c'è file, processo, rete né modo di caricare altro codice. La sua unica via d'uscita è `hl`. Offre `hl.sum8`, `hl.neg8` e `hl.xor8`. Offre `hl.crc16_modbus`, `hl.crc16_xmodem` e `hl.crc32`. Ciascuna restituisce i byte di controllo grezzi. Offre anche `hl.md5`, `hl.sha256`, `hl.hex`, `hl.unhex`, `hl.json_decode`, `hl.json_encode` e `hl.log`. Gli viene detto del dispositivo come `opts` (`opts.username`, `opts.password`, `opts.id`).

Gli hook, tutti facoltativi, tutte funzioni globali:

| Hook | Chiamato | Restituisce |
|---|---|---|
| `frame(buf)` | con i byte ricevuti finora | quanti byte di `buf` sono un frame completo; `0` se ne servono altri; un numero negativo per scartarne altrettanti |
| `parse(frame)` | con ogni frame (il controllo già verificato e rimosso) | una tabella di `state = value`, o niente |
| `format(action, params)` | per un'azione la cui voce della mappa non ha `format` | i byte da inviare, esattamente (lo script possiede l'inquadramento) |
| `on_connect()` | quando la sessione si apre | un elenco di stringhe di byte da inviare |
| `prepare(text)` | per il testo in uscita, prima del suo controllo e terminatore | il testo da inviare: un prefisso di lunghezza, un token di accesso |

Limiti per chiamata: 5.000.000 di cicli, 16 MiB e 250 ms.

## L'editor e la console dal vivo

**Build, Serial protocols** è la libreria. Mostra ciò che è incluso, ciò che questo impianto ha scritto o installato, con ciò che ciascuna parla, e chi la usa. Aprine una per modificarla. La definizione viene controllata mentre la scrivi. Ogni problema compare, e ogni vettore di prova viene eseguito come verrebbe eseguito nel driver. **Una definizione non si può salvare finché i suoi vettori di prova non passano**. Salvare crea sempre una nuova versione, e la versione nel file deve essere superiore alla più recente. Quelle incluse sono in sola lettura; copiane una per cambiarla.

La console è a destra dell'editor. Dalle un indirizzo e si connette con la bozza. Mostra ogni byte inviato e ricevuto (testo ed esadecimale), ogni stato dato dai frame e ogni errore. Invia testo (terminatore e controllo vengono aggiunti; ci sono anche "esattamente come digitato" ed esadecimale). Invia un'azione con i suoi parametri. Attende una risposta che corrisponda a un'espressione che indichi tu. Oppure collegati a un dispositivo che esegue già la definizione, per osservare e inviare tramite la sua sessione. Una porta seriale, o un dispositivo che ammette un solo client, non può essere aperta due volte. La console invia byte alle apparecchiature, quindi è `protocols.console`, da amministratore.

## Condivisione

Una definizione viaggia come **bundle**. `GET /api/protocols/defs/{id}/bundle` crea il file. `POST /api/protocols/defs/import` ne installa uno. Un bundle porta la firma di un firmatario. I firmatari di cui un nodo si fida sono nel file che `HOTLOOP_PROTOCOL_SIGNERS` nomina. Contiene un `name base64-ed25519-public-key` per riga. Un bundle la cui firma è verificata viene installato come **signed** e gira con la fiducia di quelli inclusi. Uno senza firma viene installato come **community**. Gira comunque, ma nella sandbox con metà del budget e senza credenziali (`opts` contiene solo `id`). Porta il badge finché un revisore non lo firma. Una firma presente e sbagliata viene rifiutata. Un utente può sempre tenere privata una definizione: una definizione salvata qui è dell'impianto stesso.

### La libreria dell'App Store

L'App Store EmberNet pubblica un **catalogo** di definizioni. È `https://hotloop.io/protocols/index.json` e un bundle per definizione sotto `bundles/`. Lo store firma ciascuno con **ML-DSA-87** (FIPS 204). La chiave pubblica dello store è integrata in ogni HotLoop, quindi ciò che ha firmato è fidato senza configurare nulla. Un firmatario Ed25519 classico in `HOTLOOP_PROTOCOL_SIGNERS` funziona ancora come ripiego. Il tipo di una firma si riconosce dalla lunghezza. **Build, Serial protocols, App Store library** lo elenca. Dice per ogni voce se è inclusa, installata, ha un aggiornamento o è disponibile. Un amministratore ne installa una con un clic. Il nodo controlla il checksum del bundle rispetto all'indice, e la sua firma, prima di salvare qualsiasi cosa. Esegue gli stessi vettori di test del salvataggio. `HOTLOOP_PROTOCOL_CATALOGUE` punta un nodo a un mirror.

Il catalogo contiene ogni definizione che arriva con il prodotto, così un nodo indietro può vedere cosa ha lo store. Contiene anche quelle che vivono solo nel catalogo (`protocols/` nel repository, come `atlona-matrix`). Un id distribuito è di sola lettura, quindi un aggiornamento arriva con la release successiva. Una definizione solo da catalogo si aggiorna da sola. `protopublish publish` scrive il catalogo. Esegue ogni vettore di test di ogni definizione e rifiuta una che fallisce. Firma e controlla la firma appena fatta. Scrive i file, che vengono pubblicati con il sito dello store.

Condividere nell'altro senso: **Bundle** su qualsiasi definizione scrive il file. La revisione dello store è la firma. Una definizione rivista arriva nel catalogo come le altre.

### Il costruttore di definizioni con IA

**Build, Serial protocols, Draft with AI**: scegli il documento di protocollo del produttore e di' a che cosa serve. Può essere un PDF o un file di testo. Il nodo legge le pagine che somigliano di più a un riferimento di comandi. Chiede a un modello una definizione e dei vettori di test. Fa passare la bozza dagli stessi controlli di quella di una persona. La bozza si analizza, regge e ogni vettore passa. Il documento vince. Ogni comando, query e voce di polling della bozza cita la pagina da cui viene, come `ref: "p.8: MV80"`. Qualsiasi definizione può portare quella chiave, e non cambia nulla di ciò che fa il driver. Una bozza viene controllata rispetto al testo dato al modello. Un comando senza citazione torna al modello con il comando indicato. Lo stesso vale per un comando che cita una pagina non mostrata al modello. Lo stesso vale per un testo citato che non è su quella pagina. Lo stesso vale per un comando il cui testo non è sulla pagina. Torna indietro anche un terminatore che il documento contraddice. Un esempio sono comandi che finiscono con CR, nessun a capo da nessuna parte e un terminatore CR LF. Una bozza che fallisce un controllo torna al modello con ciò che è fallito, fino a tre volte. Ciò che si apre nell'editor è l'ultima bozza, con i suoi problemi se ne ha ancora. È un punto di partenza che appartiene alla persona. Provala sul dispositivo nella console dal vivo prima di salvarla. Il modello viene da tre impostazioni. Sono `HOTLOOP_AI_KEY` (o `HOTLOOP_AI_KEY_FILE`), `HOTLOOP_AI_BASE_URL` e `HOTLOOP_AI_MODEL`. L'URL di base è qualsiasi API compatibile con OpenAI, quella di DeepInfra di default. Il documento viene inviato a quel servizio, e solo quando qualcuno chiede una bozza.

## Che cosa è incluso

Ogni definizione è inclusa con vettori di prova che devono passare. Circa venticinque famiglie sono nella confezione:

| Famiglia | Come parla |
|---|---|
| Denon AVR (`denon-avr-telnet`) | ASCII, CR, TCP 23 |
| Marantz AVR (`marantz-avr-telnet`) | lo stesso set di comandi di Denon |
| Onkyo, Integra, Pioneer (`onkyo-eiscp`) | eISCP, TCP 60128, un'intestazione di 16 byte, un breve script |
| Yamaha YNCA (`yamaha-ynca`) | `@SUBUNIT:FUNCTION=VALUE`, CRLF, TCP 50000 |
| PJLink (`pjlink`) | ASCII, TCP 4352, con l'handshake della password md5 |
| Epson ESC/VP21 (`epson-escvp21`) | ASCII, CR, RS-232 |
| Sony ADCP (`sony-adcp-projector`) | ASCII, TCP 53595 |
| BenQ (`benq-projector-rs232`) | `\r*pow=on#\r` |
| Sony Bravia (`sony-bravia-simple-ip`) | Simple IP, righe da 24 byte, TCP 20060 |
| LG commerciale (`lg-commercial-display`) | `ka 00 01`, le risposte terminano con `x` |
| Samsung MDC (`samsung-mdc`) | binario, 0xAA, una somma, uno script |
| Lutron Integration (`lutron-integration`) | `#OUTPUT,3,1,75`, accesso telnet |
| Global Cache iTach (`globalcache-itach`) | ASCII, TCP 4998 |
| Russound RIO (`russound-rio`) | `GET`/`SET`/`WATCH`, TCP 9621 |
| Nuvo Grand Concerto (`nuvo-grand-concerto`) | `*Z1VOL33`, `#Z1,ON,SRC4,VOL60`, 57600 |
| Pentair IntelliCenter (`pentair-intellicenter`) | JSON delimitato da a capo, TCP 6681, uno script |
| Jandy AquaLink RS (`jandy-aqualink-rs`) | `#POOLTMP ?` e `!00 POOLTMP = 75 F` sul RS Serial Adapter |
| CoolMasterNet (`coolmasternet`) | `ls2`, `on L1.100` |
| Elk M1 (`elk-m1`) | `06as0066`, una lunghezza e un controllo a due cifre, uno script |
| DSC IT-100 (`dsc-it100`) | comandi a tre cifre, un controllo a due cifre |
| Extron SIS (`extron-sis`) | `2!`, `In2 All` |
| Kramer Protocol 3000 (`kramer-protocol-3000`) | `#ROUTE 1,1,2`, `~01@ROUTE 1,1,2 OK` |
| Victron VE.Direct (`victron-vedirect`) | modalità testo, un campo per riga |
| Anthem MRX (`anthem-mrx`) | `Z1POW1;` |
| Rotel (`rotel-ascii`) | `power_on!`, `power=on$` |

Qualsiasi altra cosa che parli testo o frame semplici è una definizione che scrivi tu nell'editor, a fronte del dispositivo. I trasporti sono stati eseguiti contro software scritto da altri: vedi [Protocolli testuali e seriali](/it/iot/protocols/).

## Trovare un adattatore e condividere la sua linea

**Trovarlo.** Con il sondaggio attivo su una rete (vedi [Scoperta di rete](/it/iot/network-discovery/)), HotLoop invia la ricerca propria dei server seriali. L'impostazione è `HOTLOOP_NETDISC_PROBE_NETWORKS`. La ricerca va via UDP all'indirizzo di broadcast di quella rete sulla porta 48899. Ciò che risponde è un ritrovamento nella schermata Discovered. Uno è un USR IoT USR-W610 (parola chiave `www.usr.cn`, dal suo manuale). Un altro è un modulo Hi-Flying, di cui è fatta la linea Elfin (`HF-A11ASSISTHREAD`). HotLoop non scansiona mai, e non interroga mai una rete a cui non è stato detto. Un ritrovamento è una proposta. HotLoop non può sapere che cosa c'è sulla linea seriale dell'adattatore, quindi accettarlo non crea alcun dispositivo. La scheda dice di aggiungerne uno con il protocollo `serialdef`, l'indirizzo dell'adattatore e la definizione dell'apparecchiatura. Nulla apre una porta su un router. Il nodo chiama l'adattatore dall'interno della LAN, e il traffico dell'adattatore resta lì.

**Condividere la linea.** La porta TCP di un server seriale e una porta seriale accettano un programma alla volta. HotLoop è quel programma. Imposta `"virtualTty": "/run/hotloop/tty/avr"` nelle opzioni del dispositivo. HotLoop crea un dispositivo seriale a quel percorso. È un link a uno pseudo-terminale, solo Linux. Gli altri programmi del nodo lo aprono come `/dev/ttyUSB0`. Ciò che il dispositivo dice sulla linea arriva a loro oltre che a HotLoop. Ciò che scrivono esce dalla stessa linea. La linea è condivisa e non posseduta. Un programma che vi scrive parla con il dispositivo nel mezzo del polling di HotLoop. Sente anche le risposte di HotLoop. Il dispositivo viene ricreato, allo stesso percorso, a ogni riconnessione di HotLoop, e rimosso quando il dispositivo viene chiuso. Un percorso che non è un link di questo tipo non viene mai sostituito. In un container, dai all'altro programma la stessa directory.
