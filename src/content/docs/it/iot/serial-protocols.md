---
title: "Dispositivi seriali e a testo"
description: "Porta online ricevitori AV, proiettori, display, matrici, illuminazione e piscine con un solo driver. Scrivi, prova e condividi tu le definizioni."
---

Ogni ricevitore AV, proiettore e controller di piscina parla il proprio protocollo di testo, quindi un driver per marca non finirebbe mai. HotLoop ha un solo driver per tutti, `serialdef`, e il protocollo vive fuori dal driver. È una **definizione** scritta dentro HotLoop. Un piccolo file YAML contiene l'inquadramento, e uno script Lua facoltativo in sandbox contiene ciò che un template non può dire. I vettori di test devono passare prima che la definizione venga salvata. Ne arrivano circa venticinque famiglie, e chiunque può scriverne una, aggiungerla e condividerla.

Il driver copre le apparecchiature che parlano righe di testo o semplici frame su un socket o una porta seriale: ricevitori AV, proiettori, display, matrici di commutazione, processori di illuminazione, controller di piscina e di allarme.

## Porta online un dispositivo a protocollo di testo in quattro passi

1. Aggiungi un dispositivo con il protocollo `serialdef`.
2. L'indirizzo dice dove e come, come mostra questa tabella:

| Indirizzo | Che cosa fa |
|---|---|
| `192.168.1.40` oppure `192.168.1.40:23` | un protocollo testuale su un socket, sulla porta della definizione quando non ne viene data una |
| `tcp://host:4999` | lo stesso, detto a voce alta; anche un adattatore seriale nella sua modalità socket semplice |
| `rfc2217://host:4001` | una porta seriale su un adattatore di rete che parla RFC 2217. Velocità, bit di dati, parità e bit di stop vengono inviati all'adattatore, così le impostazioni della definizione raggiungono la linea |
| `serial:/dev/ttyUSB0`, `/dev/ttyUSB0`, `COM3` | una porta seriale di questa macchina, come un adattatore USB |

3. Scegli le opzioni, per esempio `{"definition":"denon-avr-telnet"}`. Ecco tutte le opzioni del passo 3.

* `definition` è l'id.
* `version` fissa una versione, e vuoto significa la più recente.
* `transport` (`type`, `port`, `baud`, `dataBits`, `parity`, `stopBits`) sostituisce le impostazioni di linea proprie della definizione.
* `username`, `password` e `setId` vanno allo script della definizione, che li legge come `opts.username`, `opts.password` e `opts.id`.
* `staleSeconds` fa leggere non valido uno stato più vecchio di quel tempo.

4. Aggiungi i tag. L'indirizzo di un tag è uno **stato** che la definizione legge (`power`, `volume`). Può anche essere un'**azione** che la definizione invia, per esempio `action:power_on` e `action:output_set?id=3` con parametri fissi. Uno stato è di sola lettura, a meno che un'azione della definizione dica che lo `sets`. Scrivere il tag invia allora quell'azione con il valore scritto. Sfoglia elenca ogni stato e ogni azione della definizione.

La stessa definizione gira invariata su un socket, su un adattatore seriale di rete e su una porta seriale USB: cambiano solo l'indirizzo e le impostazioni di linea. Un dispositivo può tacere mentre la sua linea resta su. HotLoop dichiara la linea caduta quando il dispositivo non ha detto nulla per tre volte la sua lettura più lenta, e il runtime si riconnette allora, come per ogni driver.

Modbus non è un protocollo di testo. Il driver Modbus di HotLoop parla già Modbus TCP, RTU e RTU incapsulato su TCP: un adattatore nella sua modalità Modbus (un USR-W610, un gateway Waveshare, un Elfin EW11) è quindi un dispositivo Modbus. Usa il driver di testo per le modalità raw e RFC 2217 dell'adattatore.

## Una definizione è un file YAML con la sua prova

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

* **transport**: `type`, `port`, `baud`, `data_bits`, `parity` (`none`, `even`, `odd`) e `stop_bits`.
* **framing**: `encoding`, `terminator`, `send_terminator`, `fixed_length`, `idle_timeout_ms`, `max_frame`, `gap_ms` e `reply_timeout_ms`. `max_frame` vale 4096 per impostazione predefinita, e una riga che non finisce mai viene tagliata lì. `reply_timeout_ms` vale 2000 per impostazione predefinita, e un `frame()` di script inquadra ciò che queste chiavi non possono.
* **checksum**: un nome, oppure `{type, encode: raw|hex, lower}`. Il checksum viene aggiunto a ciò che si invia, prima del terminatore. Su ciò che si riceve viene controllato e rimosso. Un frame con un controllo sbagliato viene scartato e contato, e i suoi stati non vengono letti. `verify: false` mantiene la rimozione e toglie il controllo.
* **connect**: comandi inviati ogni volta che la sessione si apre.
* **chat**: coppie `{match, send}` che rispondono a un prompt che il dispositivo lascia senza terminare la riga (`login:`), una volta per sessione.
* **keepalive**: una lettura inviata solo su una linea silenziosa.
* **polling**: `command` (testo letterale, con controllo e terminatore aggiunti) oppure `action` (un'azione della mappa), `every_s` e `reply`. `reply` è un'espressione a cui la risposta deve corrispondere.
* **map**: regole `action` (`format`, `param`, `sets`, `reply`) e regole `state` (`match`, `value`, `lookup`). Un nome di stato porta ciò che la corrispondenza ha trovato, come in `state: "zone${1}_volume"`. Ogni regola di stato che corrisponde a un frame imposta il proprio stato, quindi un frame ne imposta diversi.
* **ref** (in una voce di polling o in una regola di mappa): dove il documento del produttore mostra il comando, come `p.<page>: <text>`. È documentazione, e il costruttore con IA la compila.
* **discovery**: ciò che si sa per trovare il dispositivo (`method`, `name`). Descrive il dispositivo, e l'indirizzo connette.
* **tests**: vettori di prova. Il vettore `{in, state}` fornisce byte (`in_hex` per il binario) e controlla gli stati che danno. Il vettore `{in, ignored: true}` dice che non ne danno nessuno. Il vettore `{in, dropped: true}` dice che il frame è rifiutato (un controllo sbagliato). Il vettore `{action, params, out}` controlla i byte che un'azione invia.
* **script**: Lua, più sotto.

HotLoop segnala ogni problema in una volta, non solo il primo. Questi sono errori:

* Una chiave sconosciuta.
* Un'espressione regolare che non compila.
* Un formato con un campo che non può riempire.
* Un checksum che HotLoop non ha.
* Una definizione senza vettori di test.

## Aggiungi uno script Lua per ciò che lo YAML non può dire

Un'intestazione con prefisso di lunghezza, un checksum su parte di un frame, una risposta binaria e JSON richiedono tutti uno script. Lo script è Lua 5.3, eseguito da un Lua scritto in Go, senza cgo né libreria C. Il Lua 5.3 ha ciò che serve a un protocollo: interi a 64 bit e operatori sui bit. Ha anche `string.pack` e `string.unpack`.

Ogni chiamata in uno script riceve un budget di tick di CPU, memoria e tempo reale. La VM ferma lo script nell'istante in cui uno si esaurisce, ovunque sia. Questo ferma un `while true do end`, una ricerca di pattern infinita e una stringa raddoppiata finché il box esaurisce la memoria. L'errore dice quale. Il frame va perso, e il driver e ogni altra connessione restano su.

Uno script vede `base`, `string`, `table`, `math` e `utf8`, e nient'altro. Non ha `io`, `os`, `package`, `debug` né `coroutine`. Non ha `load`, `dofile`, `loadfile`, `require` né `print`. Non ha file, processi né rete, e non può caricare altro codice. La sua unica via d'uscita è `hl`, che offre `hl.sum8`, `hl.neg8` e `hl.xor8`. Offre `hl.crc16_modbus`, `hl.crc16_xmodem` e `hl.crc32`, e ognuno restituisce i byte di controllo grezzi. Offre anche `hl.md5`, `hl.sha256`, `hl.hex`, `hl.unhex`, `hl.json_decode`, `hl.json_encode` e `hl.log`. Il dispositivo raggiunge lo script come `opts` (`opts.username`, `opts.password`, `opts.id`).

Gli hook sono tutti facoltativi, e tutti sono funzioni globali:

| Hook | Chiamato | Restituisce |
|---|---|---|
| `frame(buf)` | con i byte ricevuti finora | quanti byte di `buf` sono un frame completo; `0` se ne servono altri; un numero negativo per scartarne altrettanti |
| `parse(frame)` | con ogni frame (il controllo già verificato e rimosso) | una tabella di `state = value`, o niente |
| `format(action, params)` | per un'azione la cui voce della mappa non ha `format` | i byte da inviare, esattamente (lo script possiede l'inquadramento) |
| `on_connect()` | quando la sessione si apre | un elenco di stringhe di byte da inviare |
| `prepare(text)` | per il testo in uscita, prima del suo controllo e terminatore | il testo da inviare: un prefisso di lunghezza, un token di accesso |

Limiti per chiamata: 5.000.000 di cicli, 16 MiB e 250 ms.

## Scrivi la definizione e guardala girare contro il dispositivo reale

**Build, Protocolli seriali** è la libreria. Mostra ciò che arriva con il prodotto, ciò che questo stabilimento ha scritto o installato, cosa parla ognuno e chi lo usa. Aprine una per modificarla. La definizione viene controllata mentre scrivi: ogni problema compare, e ogni vettore di test gira come girerebbe nel driver. **Una definizione non può essere salvata finché i suoi vettori di test non passano**. Salvare crea sempre una nuova versione, e la versione nel file deve essere superiore alla più recente. Quelle fornite sono di sola lettura: copiane una per modificarla.

La console è a destra dell'editor. Dalle un indirizzo e si connette con la bozza. Mostra ogni byte inviato e ricevuto (testo ed esadecimale), ogni stato che i frame hanno dato e ogni errore. Invia testo, con terminatore e checksum aggiunti, oppure esattamente come digitato, oppure in esadecimale. Invia un'azione con i suoi parametri. Aspetta una risposta che corrisponda a un'espressione che dai. Puoi anche agganciarti a un dispositivo che esegue già la definizione, per guardare e inviare attraverso la sua sessione. Una porta seriale, o un dispositivo che ammette un solo client, non può essere aperto due volte. La console invia byte all'apparecchiatura, quindi è `protocols.console`, admin.

## Condividi una definizione come bundle firmato

Una definizione viaggia come **bundle**, e un bundle porta la firma di un firmatario. `GET /api/protocols/defs/{id}/bundle` crea il file, e `POST /api/protocols/defs/import` ne installa uno. I firmatari di cui un nodo si fida sono nel file che `HOTLOOP_PROTOCOL_SIGNERS` nomina. Contiene una riga `name base64-ed25519-public-key` per ciascuno.

Un bundle la cui firma è valida viene installato come **signed**, e gira con la fiducia di quelli che arrivano con il prodotto. Un bundle senza firma viene installato come **community**: gira comunque, nella sandbox, con metà del budget e senza credenziali (`opts` contiene solo `id`). Porta quel badge finché un revisore non lo firma. Una firma presente e sbagliata viene rifiutata. Un utente può sempre tenere privata una definizione, perché una definizione salvata qui è dello stabilimento.

### Installa una definizione rivista dalla libreria dell'App Store

L'App Store EmberNET pubblica un **catalogo** di definizioni. L'indice è `https://hotloop.io/protocols/index.json`, e ogni definizione ha un bundle sotto `bundles/`. Lo store firma ciascuno con **ML-DSA-87** (FIPS 204). La chiave pubblica dello store è integrata in ogni HotLoop: ciò che ha firmato è quindi affidabile senza alcuna configurazione. Un firmatario Ed25519 classico in `HOTLOOP_PROTOCOL_SIGNERS` funziona ancora come ripiego. Il tipo di firma si riconosce dalla lunghezza.

**Build, Protocolli seriali, Libreria App Store** elenca il catalogo. Dice per ogni voce se è inclusa, installata, ha un aggiornamento o è disponibile. Un admin ne installa una con un clic. Il nodo controlla il checksum del bundle contro l'indice, e la sua firma, prima che venga memorizzato qualsiasi cosa. Esegue gli stessi vettori di test del salvataggio. `HOTLOOP_PROTOCOL_CATALOGUE` punta un nodo a un mirror.

Il catalogo porta ogni definizione fornita, quindi un nodo indietro può vedere cosa ha lo store. Porta anche quelle che vivono solo nel catalogo (`protocols/` nel repository, come `atlona-matrix`). Un id fornito è di sola lettura, quindi un suo aggiornamento arriva con il rilascio successivo. Una definizione solo di catalogo si aggiorna da sola.

`protopublish publish` scrive il catalogo. Esegue ogni vettore di test di ogni definizione e ne rifiuta una che fallisce. Firma, controlla la firma che ha appena fatto e scrive i file, che vengono pubblicati con il sito dello store.

La condivisione funziona anche nell'altro senso: **Bundle** su qualsiasi definizione scrive il file. La revisione dello store è il passo di firma, quindi una definizione rivista arriva nel catalogo come le altre.

### Redigi una definizione dal documento di protocollo del produttore

In **Build, Protocolli seriali**, scegli **Redigi con l'IA** e di' a cosa serve la definizione. Scegli il documento di protocollo del produttore, un PDF o un file di testo. Il nodo legge le pagine che somigliano di più a un riferimento di comandi. Chiede a un modello una definizione e dei vettori di test, poi fa passare la bozza dagli stessi controlli di una bozza umana: la bozza si analizza, sta insieme, e ogni vettore passa.

Il documento vince. Ogni voce di comando, interrogazione e lettura della bozza cita la pagina da cui viene, come `ref: "p.8: MV80"`. Qualsiasi definizione può portare quella chiave, e non cambia nulla di ciò che fa il driver. Una bozza viene controllata contro il testo dato al modello. Torna al modello con il comando nominato quando si verifica una di queste cose:

* Un comando non ha citazione.
* Un comando cita una pagina che il modello non ha visto.
* Un testo citato non è su quella pagina.
* Il testo proprio di un comando non è sulla pagina.
* Un terminatore contraddice il documento: per esempio comandi terminati da CR senza alcun avanzamento riga da nessuna parte e un terminatore CR LF.

Una bozza che fallisce un controllo torna al modello con ciò che è fallito, fino a tre volte. Ciò che si apre nell'editor è l'ultima bozza, con i suoi problemi se ne ha ancora. È un punto di partenza di cui la persona è proprietaria: provala contro il dispositivo nella console dal vivo prima di salvarla.

Tre impostazioni scelgono il modello:

* `HOTLOOP_AI_KEY` (o `HOTLOOP_AI_KEY_FILE`) è la chiave.
* `HOTLOOP_AI_BASE_URL` è una qualsiasi API compatibile OpenAI, quella di DeepInfra per impostazione predefinita.
* `HOTLOOP_AI_MODEL` è il modello. Il documento viene inviato a quel servizio, e solo quando qualcuno chiede una bozza.

## Parti da una delle circa venticinque famiglie fornite con vettori di test

Ogni definizione è inclusa con vettori di prova che devono passare. Circa venticinque famiglie sono nella confezione:

| Famiglia | Come parla |
|---|---|
| Denon AVR (`denon-avr-telnet`) | ASCII, CR, TCP 23, con `PW`, `MV` e il suo mezzo passo, `MU`, `SI`, `ZM` e `MS` |
| Marantz AVR (`marantz-avr-telnet`) | lo stesso set di comandi di Denon |
| Onkyo, Integra, Pioneer (`onkyo-eiscp`) | eISCP, TCP 60128, un'intestazione di 16 byte, un breve script |
| Yamaha YNCA (`yamaha-ynca`) | `@SUBUNIT:FUNCTION=VALUE`, CRLF, TCP 50000 |
| PJLink (`pjlink`) | ASCII, TCP 4352, con l'handshake della password md5, `POWR`, `AVMT` e la risposta di errore `ERRA` |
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

**Trovarlo.** Attiva il sondaggio attivo per una rete e HotLoop invia la ricerca propria dei server seriali. L'impostazione è `HOTLOOP_NETDISC_PROBE_NETWORKS`, e [Scoperta di rete](/it/iot/network-discovery/) la spiega. La ricerca parte via UDP verso l'indirizzo di broadcast di quella rete, sulla porta 48899. Ciò che risponde è un rilevamento nella schermata Discovered: per esempio un USR IoT USR-W610 (parola chiave `www.usr.cn`, dal suo manuale), o un modulo Hi-Flying, con cui è fatta la linea Elfin (`HF-A11ASSISTHREAD`). HotLoop non scansiona mai e non interroga mai una rete a cui non gli è stato detto.

Un rilevamento è una proposta. HotLoop non può sapere cosa c'è sulla linea seriale dell'adattatore: accettare un rilevamento non crea quindi alcun dispositivo. La scheda dice di aggiungerne uno con il protocollo `serialdef`, l'indirizzo dell'adattatore e la definizione dell'apparecchiatura. Nulla apre una porta su un router: il nodo chiama l'adattatore dall'interno della LAN, così il traffico dell'adattatore resta lì.

**Condividere la linea.** La porta TCP di un server seriale e una porta seriale accettano un programma alla volta, e quel programma è HotLoop. Imposta `"virtualTty": "/run/hotloop/tty/avr"` nelle opzioni del dispositivo e HotLoop crea un dispositivo seriale a quel percorso:

* È un link a uno pseudo-terminale, solo su Linux.
* Altri programmi sul nodo lo aprono come `/dev/ttyUSB0`.
* Ciò che il dispositivo dice sulla linea arriva a loro oltre che a HotLoop.
* Ciò che scrivono esce dalla stessa linea.

La linea è condivisa e non posseduta:

* Un programma che vi scrive parla al dispositivo nel bel mezzo della lettura di HotLoop.
* Sente anche le risposte di HotLoop.
* Il dispositivo viene ricreato, allo stesso percorso, ogni volta che HotLoop si riconnette.
* Viene rimosso quando il dispositivo viene chiuso.
* Un percorso che non è un link di questo tipo non viene mai sostituito.
* Sotto un container, dai all'altro programma la stessa directory.
