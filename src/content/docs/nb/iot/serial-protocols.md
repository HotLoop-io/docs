---
title: "Serielle og tekstbaserte enheter"
description: "Få AV-mottakere, prosjektorer, skjermer, matriser, belysning og bassengutstyr på nett med én driver. Skriv, test og del definisjonene selv."
---

Mye utstyr snakker tekstlinjer eller enkle rammer over en socket eller en serieport. Det gjelder AV-mottakere, prosjektorer, skjermer, matrisebrytere, lysprosessorer, og basseng- og alarmstyringer. HotLoop har én driver for alle, `serialdef`, og protokollen ligger ikke i driveren. Det er en **definisjon** skrevet inne i HotLoop. Den har en liten YAML-fil for rammingen. Den har et valgfritt Lua-skript i sandkasse for det en mal ikke kan si. Den har testvektorer som må bestå før den lagres. Omtrent tjuefem familier følger med. Hvem som helst kan skrive en, legge den til og dele den.

## Legg til en enhet

1. Legg til en enhet med protokollen `serialdef`.
2. Adressen sier hvor og hvordan, som denne tabellen viser:

| Adresse | Hva den gjør |
|---|---|
| `192.168.1.40` eller `192.168.1.40:23` | en tekstprotokoll på en socket, på definisjonens port når ingen er oppgitt |
| `tcp://host:4999` | det samme, sagt høyt; også en serieadapter i sin enkle socket-modus |
| `rfc2217://host:4001` | en serieport på en nettverksadapter som snakker RFC 2217. Baudrate, databit, paritet og stoppbit sendes til adapteren, så definisjonens innstillinger når linjen |
| `serial:/dev/ttyUSB0`, `/dev/ttyUSB0`, `COM3` | en serieport på denne maskinen, som en USB-adapter |

3. Alternativene: `{"definition":"denon-avr-telnet"}`. Alle følger her. `definition` er id-en. `version` fester en versjon, og tom er den nyeste. `transport` (`type`, `port`, `baud`, `dataBits`, `parity`, `stopBits`) overstyrer definisjonens egne linjeinnstillinger. `username`, `password` og `setId` går til definisjonens skript. Det leser dem som `opts.username`, `opts.password` og `opts.id`. `staleSeconds` gjør at en tilstand eldre enn det leses som dårlig.
4. Tagger. Adressen til en tagg er en **tilstand** definisjonen leser (`power`, `volume`). Eller den er en **handling** definisjonen kan sende. Eksempler er `action:power_on` og `action:output_set?id=3` med faste parametere. En tilstand er skrivebeskyttet med mindre en handling i definisjonen sier at den `sets` den. Da sender skriving av taggen den handlingen med verdien som ble skrevet. Browse lister hver tilstand og handling i definisjonen.

Den samme definisjonen kjører uendret over en socket, en nettverks-serieadapter og en USB-serieport. Bare adressen (og linjeinnstillingene) endres. En linje som er oppe med en enhet som har gått stille, regnes som nede. Det skjer når enheten ikke har sagt noe på tre ganger den tregeste pollingen. Kjøretiden kobler da til på nytt, som for alle drivere.

Modbus er ikke en tekstprotokoll. HotLoops Modbus-driver snakker allerede Modbus TCP, RTU og RTU tunnelert over TCP. Så en adapter i sin Modbus-modus (en USR-W610, en Waveshare-gateway, en Elfin EW11) er en Modbus-enhet. Tekstdriveren er for adapterens rå modus og RFC 2217-modus.

## En definisjon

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

Alt en definisjon kan si:

* **transport**: `type`, `port`, `baud`, `data_bits`, `parity` (`none`, `even`, `odd`), `stop_bits`.
* **framing**: `encoding`, `terminator`, `send_terminator`, `fixed_length`, `idle_timeout_ms`, `max_frame`, `gap_ms` og `reply_timeout_ms`. `max_frame` er 4096 som standard, og en linje som aldri slutter kuttes der. `reply_timeout_ms` er 2000 som standard. Et skript `frame()` kan ramme det disse ikke kan.
* **checksum**: et navn, eller `{type, encode: raw|hex, lower}`. Den legges til det som sendes (før terminatoren), og på det som mottas sjekkes og fjernes den. En ramme med feil sjekk forkastes og telles, og tilstandene leses ikke. `verify: false` beholder fjerningen og dropper sjekken.
* **connect**: kommandoer som sendes hver gang økten åpnes. **chat**: `{match, send}`-par som svarer på en melding enheten legger igjen uten å avslutte linjen (`login:`), én gang per økt. **keepalive**: en polling som bare sendes på en stille linje.
* **polling**: `command` (ren tekst, med sjekk og terminator lagt til) eller `action` (en handling i kartet), `every_s` og `reply`. `reply` er et uttrykk svaret må treffe.
* **map**: `action`-regler (`format`, `param`, `sets`, `reply`) og `state`-regler (`match`, `value`, `lookup`). Et tilstandsnavn kan bære det treffet fant: `state: "zone${1}_volume"`. Hver tilstandsregel som treffer en ramme setter sin tilstand, så én ramme kan sette flere.
* **ref** (på en pollingoppføring eller en kartregel): der produsentens dokument viser kommandoen, som `p.<page>: <text>`. Det er dokumentasjon, og KI-byggeren fyller det ut.
* **discovery**: det som er kjent for å finne enheten (`method`, `name`); den beskriver, og adressen kobler til.
* **tests**: testvektorer. Vektoren `{in, state}` mater inn byte (`in_hex` for binært) og sjekker tilstandene de gir. Vektoren `{in, ignored: true}` sier at de ikke gir noen. Vektoren `{in, dropped: true}` sier at rammen avvises (feil sjekk). Vektoren `{action, params, out}` sjekker byte en handling sender.
* **script**: Lua, nedenfor.

En nøkkel en definisjon bruker som HotLoop ikke kjenner er en feil. Det er også hvert regulære uttrykk som ikke kompilerer. Det er også et format med et felt det ikke kan fylle. Det er også en sjekk det ikke har. Det er også en definisjon uten testvektorer. Hvert problem rapporteres, ikke bare det første.

## Lua-halvdelen

For det YAML ikke kan si: en header med lengdeprefiks, en sjekk over en del av en ramme, et binært svar, JSON. Skriptet er Lua 5.3, kjørt av en Lua skrevet i Go, uten cgo og uten C-bibliotek. Lua 5.3 har det en protokoll trenger: 64-bits heltall og bitoperatorer. Den har `string.pack` og `string.unpack`. Hvert kall inn i et skript får et budsjett av CPU-tikk, minne og sanntid. VM-en stopper det i det øyeblikket noe er brukt opp, uansett hvor det er. Det gjelder en `while true do end` og et mønstersøk som aldri slutter. Det gjelder en streng som dobles til maskinen går tom for minne. Feilen sier hvilket. Rammen går tapt, og driveren og alle andre tilkoblinger forblir oppe.

Et skript ser `base`, `string`, `table`, `math` og `utf8`, og ingenting annet. Det har ingen `io`, `os`, `package`, `debug` eller `coroutine`. Det har ingen `load`, `dofile`, `loadfile`, `require` eller `print`. Det finnes ingen fil, prosess, nettverk og ingen måte å laste mer kode på. Den eneste veien ut er `hl`. Den tilbyr `hl.sum8`, `hl.neg8` og `hl.xor8`. Den tilbyr `hl.crc16_modbus`, `hl.crc16_xmodem` og `hl.crc32`. Hver returnerer de rå sjekkbytene. Den tilbyr også `hl.md5`, `hl.sha256`, `hl.hex`, `hl.unhex`, `hl.json_decode`, `hl.json_encode` og `hl.log`. Det får vite om enheten som `opts` (`opts.username`, `opts.password`, `opts.id`).

Krokene, alle valgfrie, alle globale funksjoner:

| Krok | Kalles | Returnerer |
|---|---|---|
| `frame(buf)` | med byte mottatt så langt | hvor mange byte av `buf` som er én hel ramme; `0` for trenger mer; et negativt tall for å kaste så mange |
| `parse(frame)` | med hver ramme (sjekken allerede kontrollert og fjernet) | en tabell av `state = value`, eller ingenting |
| `format(action, params)` | for en handling hvis kartoppføring ikke har `format` | byte som skal sendes, nøyaktig (skriptet eier rammingen) |
| `on_connect()` | når økten åpnes | en liste med bytestrenger å sende |
| `prepare(text)` | for tekst på vei ut, før sjekk og terminator | teksten som skal sendes: et lengdeprefiks, et påloggingstoken |

Grenser per kall: 5 000 000 tikk, 16 MiB og 250 ms.

## Redigeringsprogrammet og live-konsollen

**Build, Serial protocols** er biblioteket. Det viser det som følger med, det dette anlegget skrev eller installerte, det hver snakker, og hvem som bruker den. Åpne en for å redigere den. Definisjonen sjekkes mens den skrives. Hvert problem vises, og hver testvektor kjøres slik den ville kjørt i driveren. **En definisjon kan ikke lagres før testvektorene består**. Lagring lager alltid en ny versjon, og versjonen i filen må være høyere enn den nyeste. De som følger med er skrivebeskyttet; kopier en for å endre den.

Konsollen er til høyre for redigeringsprogrammet. Gi den en adresse, så kobler den til med utkastet. Den viser hver byte sendt og mottatt (tekst og hex), hver tilstand rammene ga og hver feil. Den sender tekst (terminator og sjekk legges til; "nøyaktig som skrevet" og hex finnes også). Den sender en handling med parameterne sine. Den venter på et svar som treffer et uttrykk du gir. Eller koble til en enhet som allerede kjører definisjonen, for å se og sende gjennom dens egen økt. En serieport, eller en enhet som tillater én klient, kan ikke åpnes to ganger. Konsollen sender byte til utstyr, så den er `protocols.console`, administrator.

## Deling

En definisjon reiser som en **bundle**. `GET /api/protocols/defs/{id}/bundle` lager filen. `POST /api/protocols/defs/import` installerer en. En bundle bærer en signatur fra en signerer. Signererne en node stoler på står i filen `HOTLOOP_PROTOCOL_SIGNERS` peker på. Den har én `name base64-ed25519-public-key` per linje. En bundle med gyldig signatur installeres som **signed** og kjører med tilliten til dem som følger med. En uten signatur installeres som **community**. Den kjører likevel, men i sandkassen med halve budsjettet og uten legitimasjon (`opts` har bare `id`). Den bærer merket til en gjennomgåer signerer den. En signatur som finnes og er feil avvises. En bruker kan alltid holde en definisjon privat: en definisjon lagret her er anleggets egen.

### App Store-biblioteket

EmberNet App Store publiserer en **katalog** med definisjoner. Det er `https://hotloop.io/protocols/index.json` og én pakke per definisjon under `bundles/`. Butikken signerer hver med **ML-DSA-87** (FIPS 204). Butikkens offentlige nøkkel er innebygd i hver HotLoop, så det den har signert, er stolt på uten oppsett. En klassisk Ed25519-signerer i `HOTLOOP_PROTOCOL_SIGNERS` fungerer fortsatt som reserve. En signaturs type avgjøres av lengden. **Build, Serial protocols, App Store library** lister den. Den sier for hver oppføring om den er med, installert, har en oppdatering eller er tilgjengelig. En administrator installerer en med ett klikk. Noden sjekker pakkens sjekksum mot indeksen, og signaturen, før noe lagres. Den kjører de samme testvektorene som ved lagring. `HOTLOOP_PROTOCOL_CATALOGUE` peker en node til et speil.

Katalogen har hver definisjon som følger med, så en node som ligger etter, kan se hva butikken har. Den har også de som bare finnes i katalogen (`protocols/` i repoet, som `atlona-matrix`). En medfølgende id er skrivebeskyttet, så en oppdatering kommer med neste utgave. En definisjon som bare er i katalogen, oppdaterer seg selv. `protopublish publish` skriver katalogen. Den kjører hver testvektor i hver definisjon og avviser en som feiler. Den signerer og sjekker signaturen den nettopp lagde. Den skriver filene, som publiseres med butikkens nettsted.

Deling den andre veien: **Bundle** på en hvilken som helst definisjon skriver filen. Butikkens gjennomgang er signeringen. En gjennomgått definisjon havner i katalogen som de andre.

### KI-definisjonsbyggeren

**Build, Serial protocols, Draft with AI**: velg produsentens protokolldokument og si hva det er for. Det kan være en PDF- eller tekstfil. Noden leser sidene som ligner mest på en kommandoreferanse. Den ber en modell om en definisjon og testvektorer. Den kjører utkastet gjennom de samme kontrollene som en persons utkast. Utkastet parses, det henger sammen, og hver vektor består. Dokumentet vinner. Hver kommando, spørring og pollingoppføring i utkastet siterer siden den kommer fra, som `ref: "p.8: MV80"`. Enhver definisjon kan bære den nøkkelen, og den endrer ikke noe driveren gjør. Et utkast kontrolleres mot teksten modellen fikk. En kommando uten sitat går tilbake til modellen med kommandoen navngitt. Det samme gjelder en kommando som siterer en side modellen ikke ble vist. Det samme gjelder sitert tekst som ikke står på den siden. Det samme gjelder en kommando hvis egen tekst ikke står på siden. En terminator dokumentet motsier, går også tilbake. Et eksempel er kommandoer som slutter med CR, ingen linjeskift noe sted og en CR LF-terminator. Et utkast som feiler en kontroll, går tilbake til modellen med det som feilet, opptil tre ganger. Det som åpnes i editoren, er det siste utkastet, med problemene sine hvis det fortsatt har noen. Det er et utgangspunkt personen eier. Prøv det mot enheten i live-konsollen før det lagres. Modellen kommer fra tre innstillinger. De er `HOTLOOP_AI_KEY` (eller `HOTLOOP_AI_KEY_FILE`), `HOTLOOP_AI_BASE_URL` og `HOTLOOP_AI_MODEL`. Base-URL-en er et hvilket som helst OpenAI-kompatibelt API, DeepInfras som standard. Dokumentet sendes til den tjenesten, og bare når noen ber om et utkast.

## Hva som følger med

Hver definisjon følger med testvektorer som må bestå. Omtrent tjuefem familier er i esken:

| Familie | Hvordan den snakker |
|---|---|
| Denon AVR (`denon-avr-telnet`) | ASCII, CR, TCP 23 |
| Marantz AVR (`marantz-avr-telnet`) | samme kommandosett som Denon |
| Onkyo, Integra, Pioneer (`onkyo-eiscp`) | eISCP, TCP 60128, en 16 byte header, et kort skript |
| Yamaha YNCA (`yamaha-ynca`) | `@SUBUNIT:FUNCTION=VALUE`, CRLF, TCP 50000 |
| PJLink (`pjlink`) | ASCII, TCP 4352, med md5-passordhåndtrykket |
| Epson ESC/VP21 (`epson-escvp21`) | ASCII, CR, RS-232 |
| Sony ADCP (`sony-adcp-projector`) | ASCII, TCP 53595 |
| BenQ (`benq-projector-rs232`) | `\r*pow=on#\r` |
| Sony Bravia (`sony-bravia-simple-ip`) | Simple IP, 24 byte linjer, TCP 20060 |
| LG kommersiell (`lg-commercial-display`) | `ka 00 01`, svar slutter på `x` |
| Samsung MDC (`samsung-mdc`) | binær, 0xAA, en sum, et skript |
| Lutron Integration (`lutron-integration`) | `#OUTPUT,3,1,75`, telnet-pålogging |
| Global Cache iTach (`globalcache-itach`) | ASCII, TCP 4998 |
| Russound RIO (`russound-rio`) | `GET`/`SET`/`WATCH`, TCP 9621 |
| Nuvo Grand Concerto (`nuvo-grand-concerto`) | `*Z1VOL33`, `#Z1,ON,SRC4,VOL60`, 57600 |
| Pentair IntelliCenter (`pentair-intellicenter`) | linjeskilt JSON, TCP 6681, et skript |
| Jandy AquaLink RS (`jandy-aqualink-rs`) | `#POOLTMP ?` og `!00 POOLTMP = 75 F` på RS Serial Adapter |
| CoolMasterNet (`coolmasternet`) | `ls2`, `on L1.100` |
| Elk M1 (`elk-m1`) | `06as0066`, en lengde og en tosifret sjekk, et skript |
| DSC IT-100 (`dsc-it100`) | tresifrede kommandoer, en tosifret sjekk |
| Extron SIS (`extron-sis`) | `2!`, `In2 All` |
| Kramer Protocol 3000 (`kramer-protocol-3000`) | `#ROUTE 1,1,2`, `~01@ROUTE 1,1,2 OK` |
| Victron VE.Direct (`victron-vedirect`) | tekstmodus, ett felt per linje |
| Anthem MRX (`anthem-mrx`) | `Z1POW1;` |
| Rotel (`rotel-ascii`) | `power_on!`, `power=on$` |

Alt annet som snakker tekst eller enkle rammer er en definisjon du skriver i redigeringsprogrammet, mot enheten. Transportene er kjørt mot programvare noen andre skrev: se [Tekst- og serieprotokoller](/nb/iot/protocols/).

## Finne en adapter og dele linjen

**Å finne den.** Med aktiv probing på et nettverk (se [Nettverksoppdagelse](/nb/iot/network-discovery/)) sender HotLoop de serielle serverne sitt eget søk. Innstillingen er `HOTLOOP_NETDISC_PROBE_NETWORKS`. Søket går over UDP til det nettverkets kringkastingsadresse på port 48899. Det som svarer, er et funn på Discovered-skjermen. Ett er en USR IoT USR-W610 (nøkkelord `www.usr.cn`, fra manualen). Et annet er en Hi-Flying-modul, som Elfin-linjen er laget av (`HF-A11ASSISTHREAD`). HotLoop skanner aldri, og spør aldri et nettverk det ikke har fått beskjed om. Et funn er et forslag. HotLoop kan ikke vite hva som er på adapterets serielle linje, så å godta det lager ingen enhet. Kortet sier at du skal legge til en med protokollen `serialdef`, adapterets adresse og definisjonen av utstyret. Ingenting åpner en port på en ruter. Noden ringer opp adapteren fra innsiden av LAN-et, og adapterens trafikk blir der.

**Å dele linjen.** TCP-porten til en seriell server og en serieport tar ett program om gangen. HotLoop er det programmet. Sett `"virtualTty": "/run/hotloop/tty/avr"` i enhetens alternativer. HotLoop lager en serieenhet på den stien. Den er en lenke til en pseudo-terminal, bare Linux. Andre programmer på noden åpner den som `/dev/ttyUSB0`. Det enheten sier på linjen, når dem i tillegg til HotLoop. Det de skriver, går ut på samme linje. Linjen er delt og ikke eid. Et program som skriver til den, snakker med enheten midt i HotLoops polling. Det hører også HotLoops svar. Enheten lages på nytt, på samme sti, hver gang HotLoop kobler til igjen, og fjernes når enheten lukkes. En sti som ikke er en lenke av denne typen, erstattes aldri. Under en container gir du det andre programmet den samme mappen.
