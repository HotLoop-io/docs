---
title: "Serielle og tekstbaserte enheter"
description: "Få AV-mottakere, prosjektorer, skjermer, matriser, belysning og bassengutstyr på nett med én driver. Skriv, test og del definisjonene selv."
---

Hver AV-mottaker, projektor og bassengstyring snakker sin egen tekstprotokoll, så en driver per merke tar aldri slutt. HotLoop har én driver for alle, `serialdef`, og protokollen bor utenfor driveren. Den er en **definisjon** skrevet inne i HotLoop. En liten YAML-fil holder rammingen, og et valgfritt Lua-skript i sandkasse holder det en mal ikke kan si. Testvektorer må bestå før definisjonen lagres. Rundt femogtjue familier følger med, og alle kan skrive en, legge den til og dele den.

Driveren dekker utstyr som snakker tekstlinjer eller enkle rammer over en socket eller en seriell port. Det omfatter AV-mottakere, projektorer, skjermer, matrisesvitsjer, lysprosessorer, og basseng- og alarmstyringer.

## Få en tekstprotokoll-enhet online i fire steg

1. Legg til en enhet med protokollen `serialdef`.
2. Adressen sier hvor og hvordan, som denne tabellen viser:

| Adresse | Hva den gjør |
|---|---|
| `192.168.1.40` eller `192.168.1.40:23` | en tekstprotokoll på en socket, på definisjonens port når ingen er oppgitt |
| `tcp://host:4999` | det samme, sagt høyt; også en serieadapter i sin enkle socket-modus |
| `rfc2217://host:4001` | en serieport på en nettverksadapter som snakker RFC 2217. Baudrate, databit, paritet og stoppbit sendes til adapteren, så definisjonens innstillinger når linjen |
| `serial:/dev/ttyUSB0`, `/dev/ttyUSB0`, `COM3` | en serieport på denne maskinen, som en USB-adapter |

3. Velg valgene, for eksempel `{"definition":"denon-avr-telnet"}`. Her er alle valgene for steg 3.

* `definition` er id-en.
* `version` fester en versjon, og tom er den nyeste.
* `transport` (`type`, `port`, `baud`, `dataBits`, `parity`, `stopBits`) overstyrer definisjonens egne linjeinnstillinger.
* `username`, `password` og `setId` går til definisjonens skript, som leser dem som `opts.username`, `opts.password` og `opts.id`.
* `staleSeconds` får en tilstand som er eldre enn det, til å leses som dårlig.

4. Legg til tagger. Adressen til en tag er en **tilstand** definisjonen leser (`power`, `volume`). Den kan også være en **handling** definisjonen sender. Eksempler er `action:power_on` og `action:output_set?id=3` med faste parametere. En tilstand er skrivebeskyttet med mindre en handling i definisjonen sier at den `sets` den. Da sender skriving til taggen den handlingen med verdien som ble skrevet. Browse lister hver tilstand og handling i definisjonen.

Den samme definisjonen kjører uendret over en socket, en nettverksserieladapter og en USB-serieport. Bare adressen og linjeinnstillingene endres. En enhet kan bli stille mens linja holder seg oppe. HotLoop regner linja som nede når enheten ikke har sagt noe på tre ganger sin tregeste polling. Kjøretiden kobler da til igjen, som den gjør for hver driver.

Modbus er ikke en tekstprotokoll. HotLoops Modbus-driver snakker allerede Modbus TCP, RTU og RTU tunnelert over TCP. En adapter i Modbus-modusen sin (en USR-W610, en Waveshare-gateway, en Elfin EW11) er derfor en Modbus-enhet. Bruk tekstdriveren for adapterens rå modus og RFC 2217-modus.

## En definisjon er en YAML-fil med sitt eget bevis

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

* **transport**: `type`, `port`, `baud`, `data_bits`, `parity` (`none`, `even`, `odd`) og `stop_bits`.
* **framing**: `encoding`, `terminator`, `send_terminator`, `fixed_length`, `idle_timeout_ms`, `max_frame`, `gap_ms` og `reply_timeout_ms`. `max_frame` er 4096 som standard, og en linje som aldri slutter, kuttes der. `reply_timeout_ms` er 2000 som standard, og et skripts `frame()` rammer det disse nøklene ikke kan.
* **checksum**: et navn, eller `{type, encode: raw|hex, lower}`. Sjekksummen legges til det som sendes, før terminatoren. På det som mottas, sjekkes og fjernes den. En ramme med feil sjekk droppes og telles, og tilstandene leses ikke. `verify: false` beholder fjerningen og dropper sjekken.
* **connect**: kommandoer som sendes hver gang økten åpnes.
* **chat**: `{match, send}`-par som svarer på en prompt enheten legger igjen uten å avslutte linja (`login:`), én gang per økt.
* **keepalive**: en polling som bare sendes på en stille linje.
* **polling**: `command` (ren tekst, med sjekk og terminator lagt til) eller `action` (en handling i kartet), `every_s` og `reply`. `reply` er et uttrykk svaret må treffe.
* **map**: `action`-regler (`format`, `param`, `sets`, `reply`) og `state`-regler (`match`, `value`, `lookup`). Et tilstandsnavn bærer det matchen fant, som i `state: "zone${1}_volume"`. Hver tilstandsregel som matcher en ramme, setter tilstanden sin, så én ramme setter flere.
* **ref** (på en pollingoppføring eller en kartregel): der produsentens dokument viser kommandoen, som `p.<page>: <text>`. Det er dokumentasjon, og KI-byggeren fyller det ut.
* **discovery**: det som er kjent om å finne enheten (`method`, `name`). Den beskriver enheten, og adressen kobler til.
* **tests**: testvektorer. Vektoren `{in, state}` mater inn byte (`in_hex` for binært) og sjekker tilstandene de gir. Vektoren `{in, ignored: true}` sier at de ikke gir noen. Vektoren `{in, dropped: true}` sier at rammen avvises (feil sjekk). Vektoren `{action, params, out}` sjekker byte en handling sender.
* **script**: Lua, nedenfor.

HotLoop rapporterer hvert problem samtidig, ikke bare det første. Dette er feil:

* En ukjent nøkkel.
* Et regulært uttrykk som ikke kompilerer.
* Et format med et felt det ikke kan fylle.
* En sjekksum HotLoop ikke har.
* En definisjon uten testvektorer.

## Legg til et Lua-skript for det YAML ikke kan si

En lengdeprefikset header, en sjekksum over en del av en ramme, et binært svar og JSON trenger alle et skript. Skriptet er Lua 5.3, kjørt av en Lua skrevet i Go, uten cgo og uten C-bibliotek. Lua 5.3 har det en protokoll trenger: 64-biters heltall og bitoperatorer. Det har også `string.pack` og `string.unpack`.

Hvert kall inn i et skript får et budsjett av CPU-tikk, minne og veggklokketid. VM-en stopper skriptet i det øyeblikket noe er brukt opp, uansett hvor det er. Det stopper en `while true do end`, en endeløs mønstermatch og en streng som dobles til boksen går tom. Feilen sier hvilken. Rammen går tapt, og driveren og hver annen tilkobling holder seg oppe.

Et skript ser `base`, `string`, `table`, `math` og `utf8`, og ingenting annet. Det har ingen `io`, `os`, `package`, `debug` eller `coroutine`. Det har ingen `load`, `dofile`, `loadfile`, `require` eller `print`. Det har ingen fil, ingen prosess og intet nettverk, og det kan ikke laste mer kode. Den eneste veien ut er `hl`, som tilbyr `hl.sum8`, `hl.neg8` og `hl.xor8`. Den tilbyr `hl.crc16_modbus`, `hl.crc16_xmodem` og `hl.crc32`, og hver returnerer de rå sjekkbytene. Den tilbyr også `hl.md5`, `hl.sha256`, `hl.hex`, `hl.unhex`, `hl.json_decode`, `hl.json_encode` og `hl.log`. Enheten når skriptet som `opts` (`opts.username`, `opts.password`, `opts.id`).

Krokene er alle valgfrie, og alle er globale funksjoner:

| Krok | Kalles | Returnerer |
|---|---|---|
| `frame(buf)` | med byte mottatt så langt | hvor mange byte av `buf` som er én hel ramme; `0` for trenger mer; et negativt tall for å kaste så mange |
| `parse(frame)` | med hver ramme (sjekken allerede kontrollert og fjernet) | en tabell av `state = value`, eller ingenting |
| `format(action, params)` | for en handling hvis kartoppføring ikke har `format` | byte som skal sendes, nøyaktig (skriptet eier rammingen) |
| `on_connect()` | når økten åpnes | en liste med bytestrenger å sende |
| `prepare(text)` | for tekst på vei ut, før sjekk og terminator | teksten som skal sendes: et lengdeprefiks, et påloggingstoken |

Grenser per kall: 5 000 000 tikk, 16 MiB og 250 ms.

## Skriv definisjonen og se den kjøre mot den ekte enheten

**Build, Serial protocols** er biblioteket. Det viser hva som følger med, hva dette anlegget skrev eller installerte, hva hver snakker, og hvem som bruker den. Åpne en for å redigere. Definisjonen sjekkes mens du skriver. Hvert problem vises, og hver testvektor kjører slik den ville kjørt i driveren. **En definisjon kan ikke lagres før testvektorene består**. Å lagre lager alltid en ny versjon, og versjonen i filen må være høyere enn den nyeste. De som følger med, er skrivebeskyttet, så kopier en for å endre den.

Konsollen ligger til høyre i redigereren. Gi den en adresse, så kobler den til med utkastet. Den viser hver byte sendt og mottatt (tekst og hex), hver tilstand rammene ga og hver feil. Den sender tekst, med terminator og sjekksum lagt til, eller nøyaktig som skrevet, eller som hex. Den sender en handling med parameterne. Den venter på et svar som matcher et uttrykk du gir. Du kan også koble deg til en enhet som allerede kjører definisjonen, for å se og sende gjennom dens egen økt. En seriell port, eller en enhet som bare tillater én klient, kan ikke åpnes to ganger. Konsollen sender byte til utstyr, så den er `protocols.console`, admin.

## Del en definisjon som en signert bundle

En definisjon reiser som en **bundle**, og en bundle bærer en signatur fra en signerer. `GET /api/protocols/defs/{id}/bundle` lager filen, og `POST /api/protocols/defs/import` installerer en. Signererne en node stoler på, står i filen `HOTLOOP_PROTOCOL_SIGNERS` nevner. Den har ett `name base64-ed25519-public-key` per linje.

En bundle der signaturen stemmer, installeres som **signed**, og den kjører med samme tillit som de som følger med. En bundle uten signatur installeres som **community**. Den kjører fortsatt, i sandkassen med halve budsjettet og uten legitimasjon (`opts` har bare `id`). Den bærer merket til en gjennomgåer signerer den. En signatur som finnes og er feil, avvises. En bruker kan alltid holde en definisjon privat, for en definisjon lagret her er anleggets egen.

### Installer en gjennomgått definisjon fra App Store-biblioteket

EmberNET App Store publiserer en **katalog** med definisjoner. Indeksen er `https://hotloop.io/protocols/index.json`, og hver definisjon har én bundle under `bundles/`. Butikken signerer hver med **ML-DSA-87** (FIPS 204). Butikkens offentlige nøkkel er bygd inn i hver HotLoop, så det den signerte, er det stoles på uten oppsett. En klassisk Ed25519-signerer i `HOTLOOP_PROTOCOL_SIGNERS` virker fortsatt som reserve. En signaturs type avgjøres av lengden.

**Build, Serial protocols, App Store library** lister katalogen. Den sier for hver oppføring om den er inkludert, installert, har en oppdatering eller er tilgjengelig. En admin installerer en med ett klikk. Noden sjekker bundlens sjekksum mot indeksen, og signaturen, før noe lagres. Den kjører de samme testvektorene som ved lagring. `HOTLOOP_PROTOCOL_CATALOGUE` peker en node mot et speil.

Katalogen har hver definisjon som følger med, så en node som ligger etter, kan se hva butikken har. Den har også de som bare bor i katalogen (`protocols/` i repositoryet, som `atlona-matrix`). En medfølgende id er skrivebeskyttet, så en oppdatering av en kommer med neste utgave. En definisjon som bare finnes i katalogen, oppdateres av seg selv.

`protopublish publish` skriver katalogen. Den kjører hver testvektor i hver definisjon og avviser en som feiler. Den signerer, sjekker signaturen den nettopp laget, og skriver filene, som publiseres med butikkens nettsted.

Deling virker også den andre veien. **Bundle** på en hvilken som helst definisjon skriver filen. Butikkens gjennomgang er signeringssteget, så en gjennomgått definisjon kommer i katalogen som resten.

### Lag et utkast til en definisjon fra produsentens protokolldokument

I **Build, Serial protocols**, velg **Draft with AI** og si hva definisjonen er til for. Velg produsentens protokolldokument, en PDF eller en tekstfil. Noden leser sidene som ligner mest på en kommandoreferanse. Den ber en modell om en definisjon og testvektorer. Så kjører den utkastet gjennom de samme sjekkene en persons utkast får. Utkastet parser, det henger sammen, og hver vektor består.

Dokumentet vinner. Hver kommando-, spørre- og pollingoppføring i utkastet siterer siden den kommer fra, som `ref: "p.8: MV80"`. En hvilken som helst definisjon kan ha den nøkkelen, og den endrer ingenting driveren gjør. Et utkast sjekkes mot teksten modellen fikk. Det går tilbake til modellen med kommandoen navngitt når noe av dette er sant:

* En kommando har ingen kilde.
* En kommando siterer en side modellen ikke fikk se.
* Sitert tekst står ikke på den siden.
* En kommandos egen tekst står ikke på siden.
* En terminator motsier dokumentet. Et eksempel er kommandoer som slutter på CR uten linjeskift noe sted, og en CR LF-terminator.

Et utkast som feiler en sjekk, går tilbake til modellen med det som feilet, opptil tre ganger. Det som åpnes i redigereren, er det siste utkastet, med problemene det fortsatt har. Det er et utgangspunkt personen eier. Prøv det mot enheten i den levende konsollen før du lagrer.

Tre innstillinger velger modellen:

* `HOTLOOP_AI_KEY` (eller `HOTLOOP_AI_KEY_FILE`) er nøkkelen.
* `HOTLOOP_AI_BASE_URL` er et hvilket som helst OpenAI-kompatibelt API, DeepInfras som standard.
* `HOTLOOP_AI_MODEL` er modellen. Dokumentet sendes til den tjenesten, og bare når noen ber om et utkast.

## Start fra en av rundt femogtjue familier som følger med testvektorer

Hver definisjon følger med testvektorer som må bestå. Omtrent tjuefem familier er i esken:

| Familie | Hvordan den snakker |
|---|---|
| Denon AVR (`denon-avr-telnet`) | ASCII, CR, TCP 23, med `PW`, `MV` og halvtrinnet, `MU`, `SI`, `ZM` og `MS` |
| Marantz AVR (`marantz-avr-telnet`) | samme kommandosett som Denon |
| Onkyo, Integra, Pioneer (`onkyo-eiscp`) | eISCP, TCP 60128, en 16 byte header, et kort skript |
| Yamaha YNCA (`yamaha-ynca`) | `@SUBUNIT:FUNCTION=VALUE`, CRLF, TCP 50000 |
| PJLink (`pjlink`) | ASCII, TCP 4352, med md5-passordhåndtrykket, `POWR`, `AVMT` og `ERRA`-feilsvaret |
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

**Å finne den.** Slå på aktiv probing for et nettverk, så sender HotLoop serverenes eget søk. Innstillingen er `HOTLOOP_NETDISC_PROBE_NETWORKS`, og [Network discovery](/nb/iot/network-discovery/) dekker den. Søket går med UDP til nettverkets kringkastingsadresse på port 48899. Det som svarer, er et funn på Discovered-skjermen. Ett er en USR IoT USR-W610 (nøkkelord `www.usr.cn`, fra manualen). Et annet er en Hi-Flying-modul, som Elfin-serien er laget av (`HF-A11ASSISTHREAD`). HotLoop skanner aldri, og spør aldri et nettverk den ikke ble fortalt om.

Et funn er et forslag. HotLoop kan ikke vite hva som ligger på adapterens serielle linje, så å godta et funn lager ingen enhet. Kortet sier at du skal legge til en med protokollen `serialdef`, adapterens adresse og definisjonen av utstyret. Ingenting åpner en port på en ruter. Noden ringer adapteren innenfra LAN-et, så adapterens trafikk blir der.

**Å dele linja.** En seriellservers TCP-port og en seriell port tar ett program om gangen, og det programmet er HotLoop. Sett `"virtualTty": "/run/hotloop/tty/avr"` i enhetsvalgene, så lager HotLoop en seriell enhet på den stien:

* Den er en lenke til en pseudoterminal, bare på Linux.
* Andre programmer på noden åpner den som `/dev/ttyUSB0`.
* Det enheten sier på linja, når de andre programmene like godt som HotLoop.
* Det de skriver, går ut på samme linje.

Linja er delt og ikke eid:

* Et program som skriver til den, snakker til enheten midt i HotLoops polling.
* Det hører også HotLoops svar.
* Enheten lages på nytt, på samme sti, hver gang HotLoop kobler til igjen.
* Den fjernes når enheten lukkes.
* En sti som ikke er en lenke av denne typen, erstattes aldri.
* Under en container gir du det andre programmet den samme katalogen.
