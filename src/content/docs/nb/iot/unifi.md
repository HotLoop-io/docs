---
title: "UniFi-nettverk"
description: "Svitsjer, porter, PoE, WAN-failover og klienter fra UniFi-konsoll som vanlige tags, med skjermbilder, hendelser og kommandoer som er av til du slår på."
---

:::note[Dekker også det som kommer]
Denne siden tar også med noen ting som er nyere enn HotLoop core 4.33.1, den siste utgivelsen. Deler av dette finnes kanskje ikke i det du har installert. [Utgivelsesnotatene](/nb/releases/) viser hva som har flyttet seg.
:::

Nettverket i en fabrikk er også utstyr. Når en PLS blir stille, er det første spørsmålet om feilen sitter i PLS-en eller i switchporten den står på. Til nå lå svaret i UniFi-appen på telefonen til en eller annen. Derfor leser HotLoop selve UniFi-konsollen. Hver switch, hver port, PoE-forbruket, WAN-linjene og tilstanden til anlegget kommer inn som helt vanlige tagger. Da virker alarmer, trender, entiteter, automasjoner, OPC UA og MCP på dem uten å vite at UniFi finnes.

Denne siden dekker driveren og OT-overvåkingen oppå den, i tillegg til skjermbildene, hendelsesstrømmen og de første kommandoene (U1 til U5 på [veikartet](/nb/roadmap/)). **Den leser nettverket, og endrer det bare når et menneske har armert en tag for det.** Hver tag lages skrivebeskyttet. De få punktene som er kommandoer (under, "Commands") går gjennom Safe writes som alle andre tagger. Ingenting sendes før noen markerer taggen som skrivbar. Selve konsollen avviser en konsollkonto som bare er View Only. For alt bortsett fra kommandoene kan kontoen den bruker være View Only.

## Legg til UniFi-konsollen din

Én HotLoop-enhet er **ett anlegg på én konsoll**. Cloud Gateway og Express bak den er to konsoller. Det er to enheter med to innlogginger, fordi hver konsoll har sine egne lokale kontoer.

1. **Lag en lokal konto på konsollen.** Settings, Admins & Users, Add Admin, huk av **Restrict to Local Access Only**, rolle **View Only**. En Ubiquiti-skykonto kan ikke logge inn fra noe annet enn appen. Den krever MFA, og konsollen svarer et skript med 403. Vår heter `hotloop-ro`.
2. **Legg til enheten.** Bruk protokollen `unifi` og URL-en til konsollen som adresse. For en konsoll med UniFi OS (Cloud Gateway, Dream Machine, UniFi OS Server) er det `https://host`. For den selvhostede Network Application er det `https://host:8443`. Et pollingintervall på 15 s passer bra. Driveren leser aldri en konsoll oftere enn hvert 10. sekund, uansett hva intervallet sier.
3. **Lagre uten fingeravtrykk.** Den første tilkoblingen feiler og oppgir fingeravtrykket til sertifikatet konsollen viste fram. Sjekk at det er din konsoll, for konsollen viser sertifikatet sitt, og du kan også regne ut fingeravtrykket selv. Send `openssl s_client -connect host:443` gjennom `openssl x509 -pubkey -noout`, så gjennom `openssl pkey -pubin -outform der`, så gjennom `sha256sum`. Lim resultatet inn i `certFingerprint` og lagre.
4. Taggene opprettes av seg selv ved neste polling. Se nedenfor.

HotLoop lagrer en UniFi-enhet bare når den har en nøkkel å kryptere passordet med. Det er `HOTLOOP_SECRET_KEY_FILE`, som chartet setter opp av seg selv. Se [Sikkerhetskopi og gjenoppretting](/nb/iot/backup/#enhetslegitimasjon-og-den-hemmelige-nøkkelen).

| Valg | Standard | Hva det gjør |
|---|---|---|
| `site` | `default` | Kortnavnet på lokasjonen, det som står i konsollens URL-er. `default` er den første lokasjonen på hver konsoll |
| `username`, `password` | påkrevd | Den lokale kontoen. Passordet er skrivbart men ikke lesbart gjennom API-et og er kryptert i databasen |
| `certFingerprint` | ingen | SHA-256 av den offentlige nøkkelen i konsollens sertifikat, som hex. Kolon, mellomrom og store bokstaver går fint |
| `caFile` | ingen | Stol på en CA i stedet for en pin, for konsoller med ekte sertifikater |
| `insecureSkipVerify` | `false` | Stol på ethvert sertifikat. For en testbenk, aldri for et anlegg |
| `clientTimeoutSec` | `90` | Hvor lenge etter at konsollen sist så en klient den fortsatt regnes som på nettverket. Minimum 30. Se [klienter](#klienter-ot-nettverk-og-hvor-en-pls-er-koblet-til) |

### Hvorfor sertifikatet pinnes

Konsoller leveres med selvsignerte sertifikater, og det late svaret er å hoppe over kontrollen. Det går for en måleravlesning, men ikke for en innlogging som ser hele fabrikknettverket. Fra skrive-PR-ene og utover kan den også slå porter av og på. En festet konsoll som viser fram et annet sertifikat, avvises i TLS-håndtrykket. Det skjer **før brukernavn eller passord sendes**. Feilmeldingen nevner begge fingeravtrykkene. Festet ligger på den offentlige nøkkelen, så en konsoll som utsteder sertifikatet på nytt med samme nøkkel, virker fortsatt.

Det finnes ingen stille "trust on first use". Å stole på et sertifikat betyr noe bare når et menneske ser på det, så det er da det skjer.

## Innlogginger: én gang, og ikke igjen med mindre det må

Å logge inn ved hver sjekk fikk vår egen Cloud Gateway til å svare 429 og låse kontoen. To ganger. Derfor:

- **Én sesjon per konsoll per prosess.** Hver polling, og hver lokasjon på konsollen, bruker samme innlogging. To enheter for to lokasjoner på én konsoll med samme konto er én sesjon.
- **Den logger bare inn igjen når konsollen sier at sesjonen er borte** (401). Én kaller gjør det om gangen, og **aldri oftere enn én gang i minuttet**. En sesjon som dør to ganger i løpet av et minutt, gir dårlig lesing på enheten til minuttet er gått. Den avveiningen vil vi ha.
- **En avvist innlogging prøves ikke på nytt.** Feil passord, en skykonto eller en 429-sperre venter minst fem minutter. Lenger hvis `Retry-After` fra konsollen sier det. Feilen på enheten sier hvilken av dem det var. Å slå enheten av og på gir ikke et nytt forsøk: Prosessen husker det.
- Den logger ut når den siste enheten som bruker en konsoll stopper, slik at omstarter aldri hoper opp sesjoner.
- **En `--mcp-stdio`-hjelper logger aldri inn.** Den kjører ved siden av Gateway, som allerede har sesjonen. En ny innlogging fra samme boks er nøyaktig det som gir 429. UniFi-enhetene dens står nede der mens de kjører i Gateway.

## Hver switch, port og WAN-linje kommer inn som en tag

Driveren lager hver tag, og den er skrivebeskyttet til et menneske armerer den. Tagger får navn fra MAC-adresser og portnumre, aldri visningsnavn, så å endre navn i UniFi-appen ødelegger ingenting. Her er `<mac>` MAC-adressen til enheten med små bokstaver og uten skilletegn, og `<nn>` er portnummeret med to sifre.

| Tag | Type | Hva det er |
|---|---|---|
| `d.<mac>.state` | tekst | `connected`, `disconnected`, `pending`, `upgrading`, `provisioning`, `heartbeat_missed`, `adopting`, ... |
| `d.<mac>.online` | bool, connectivity | Koblet til konsollen |
| `d.<mac>.uptime_s` | int, s | Oppetid |
| `d.<mac>.cpu_pct`, `.mem_pct` | float, % | CPU og minne |
| `d.<mac>.temp_c` | float, °C | Temperatur, på enheter som har en sensor |
| `d.<mac>.clients` | int | Klienter som er koblet til gjennom den |
| `d.<mac>.fw` | tekst | Fastvareversjon |
| `d.<mac>.wan<N>.up` | bool, connectivity | WAN N er **i live** etter gatewayens egne helsesjekker (`last_wan_interfaces`, deretter `last_wan_status`). Ikke `up` i WAN-blokken, som betyr konfigurert. En konsoll som ikke gir noen av dem, leser dårlig, aldri oppe |
| `d.<mac>.wan<N>.latency_ms` | float, ms | Forsinkelsen, god bare så lenge WAN er i live |
| `d.<mac>.wan<N>.rx_bps`, `.tx_bps` | float, bit/s | Det WAN-et bærer nå, nedlasting og opplasting, fra gatewayens egne `rx_bytes-r` og `tx_bytes-r` på WAN-blokken. Gyldig bare mens WAN-et lever. Oversikten tegner et spor for hver |
| `d.<mac>.wan<N>.availability_pct` | float, % | Tilgjengelighet etter gatewayens egne overvåkere over vinduet (ett døgn), når den rapporterer en |
| `d.<mac>.wan.active` | tekst | Hvilken WAN som bærer trafikken: opplenkens WAN hvis den lever, ellers den første som lever, `none` hvis ingen gjør det |
| `d.<mac>.wan.failover` | bool, problem | Trafikken går over noe annet enn den første WAN-en: anlegget er på reserven |
| `p.<mac>.<nn>.up` | bool, connectivity | Portens lenke |
| `p.<mac>.<nn>.enabled` | bool | Porten er slått på. Skrivbar: `false` slår porten av (se Kommandoer) |
| `p.<mac>.<nn>.speed_mbps` | int, Mbit/s | Lenkehastighet; 0, god, på en port uten lenke |
| `p.<mac>.<nn>.rx_bps`, `.tx_bps` | float, bit/s | Trafikk |
| `p.<mac>.<nn>.errors` | int | Mottaks- pluss sendefeil |
| `p.<mac>.<nn>.poe_w` | float, W, power | PoE-forbruk, på porter som kan levere PoE |
| `p.<mac>.<nn>.poe_mode` | tekst | `auto`, `off`, `pasv24`, `passthrough` |
| `site.<subsystem>.status` | tekst | Helsen til lokasjonen: `wan`, `www`, `lan`, `wlan`, `vpn` |
| `site.www.latency_ms` | float, ms | Internett-forsinkelse, når den rapporteres |
| `site.network_version` | tekst | Network-versjonen konsollen kjører |
| `site.events_live` | bool, connectivity | Konsollens hendelses-websocket er tilkoblet. 0 betyr at HotLoop bare poller, noe som koster fart og ingenting annet |
| `site.last_event` | tekst | Den nyeste hendelsen konsollen rapporterte på lokasjonen, med sine egne ord |
| `d.<mac>.last_event` | tekst | Den nyeste hendelsen om den enheten. Tom til den har hatt en |

Enhetsklassene går videre til entitetene, så linker blir tilkoblingssensorer og PoE-forbruk blir effektsensorer. Ingen trenger å stille inn noen av dem.

**Tagger legger seg til selv, og forsvinner aldri av seg selv.** En switch som adopteres neste uke, dukker opp som tagger ved neste polling, i samme sesjon og uten omstart. En switch som er trukket ut, leser `online` 0, og portene får dårlig kvalitet. En alarm på den sier fra om det, i stedet for å forsvinne med den. Å slette taggene er et menneskes beslutning. En tag som noen har skrudd av, forblir av: Driveren har ingen stemme.

Bare adopterte enheter får tagger. En switch som noen har koblet til og ingen har adoptert, er ennå ikke en del av fabrikkens nettverk. Et punkt som konsollen ikke rapporterer, leser dårlig, aldri som en oppdiktet null. En switch som ikke rapporterer PoE-forbruk, får `poe_w`-taggene sine lest som dårlige.

Relay kan også polle en konsoll. Den leser taggene enhetsfilen deklarerer og legger ikke til noen, fordi den ikke har noe sted å lagre dem.

## Armer en kommando før HotLoop sender den

Åtte typer punkter er kommandoer. Hver lages skrivebeskyttet som alle andre tagger, og gjør ingenting før noen markerer den som skrivbar. Kontoen HotLoop logger inn med, må være lokal administrator for disse. Som View Only svarer konsollen med HTTP 403, og HotLoop sier det. Ingenting endres.

| Tag | Skriv | Hva konsollen gjør |
|---|---|---|
| `d.<mac>.locate` | `true` eller `false` | Blinker enhetens LED til den slås av. Leser tilbake det konsollen sier. |
| `d.<mac>.restart` | `true` | Starter enheten på nytt neste gang den melder seg. `false` gjør ingenting. Leser 0. |
| `p.<mac>.<nn>.power_cycle` | `true` | Slår portens PoE av og på. `false` gjør ingenting. Leser 0. |
| `p.<mac>.<nn>.poe_mode` | `auto`, `off`, `pasv24` eller `passthrough` | Setter PoE-modus på porten. Switchens andre portinnstillinger leses først og sendes tilbake med endringen, så ingen går tapt. `off` avvises på en port som bærer nettverket, det samme som en strømsyklus. |
| `p.<mac>.<nn>.enabled` | `false` eller `true` | Slår porten av, eller på igjen. En port som bærer nettverket (en uplink, eller en som annet utstyr henger på) slås aldri av, som for en strømsyklus. Å slå den på igjen fjerner det konsollen la til, så en port uten innstillinger får ingen igjen, og et navn eller annen innstilling noen ga porten blir stående. |
| `n.<network>.unknown_port_enabled` | `false` eller `true` | `false` slår av switchporten til den nyeste ukjente kablede enheten på et OT-nettverk, så en fremmed som er koblet til SCADA-switchen er av, ikke bare navngitt. Avvises når den fremmede ikke er alene på porten, når den er på en port som bærer nettverket, og når enheten ikke er kablet. `true` slår på igjen hver port som er slått av slik. Leser 1 så lenge ingen er av. |
| `w.<id>.enabled` | `true` eller `false` | Slår et trådløst nettverk på eller av. Bare det feltet sendes, så passordfrasen og alle andre innstillinger blir. `<id>` er konsollens id for nettverket, som ikke endres av å gi det nytt navn. |
| `c.<mac>.blocked` | `true` eller `false` | Blokkerer en overvåket klient fra nettverket, eller slipper den inn igjen. Punktet finnes for en klient konsollen har sett. |

Den har ingen locate, ingen PoE-modus og ingen portdeaktivering, og klienthandlingene dekker bare gjestegodkjenning. En oppdatering av Wifi Broadcast erstatter hele nettverket, og API-et vil ha en nøkkel, en ekstra legitimasjon. Derfor sender HotLoop alt dette gjennom konsollens egne kommandoer. Den bruker én sesjon og én innlogging til alt, slik nettgrensesnittet gjør.

**Slik slås en port av.** Konsollens egen "Disabled"-tilstand for porter er en port override med `port_security_enabled` på. Listen over tillatte MAC-adresser er tom (`port_security_mac_address`). Ingen enhet slipper gjennom. Konsollen skriver deretter `forward: "disabled"` og `tagged_vlan_mgmt: "block_all"` selv, og porttabellen viser `enabled` false. En port override med bare `forward: "disabled"` lagres tilbake som `all`. Konsollen har ingen innebygd Disabled-portprofil å peke en port mot, fordi `rest/portconf` er tom. Derfor virket det som om 10.6 ikke kunne gjøre det. Det er samme form som den vedlikeholdte Terraform-leverandøren for UniFi endte opp med (<https://github.com/ubiquiti-community/terraform-provider-unifi/pull/470>). Tar du override-en bort igjen, slås porten på.

En strømsykling kan skade en fabrikk, for en automasjon som sykler en PLS hvert andre minutt, steker strømforsyningen. Derfor gjelder to regler, uansett hvem som spør. En port sykles høyst én gang per 15 minutter. Tidspunktet for forrige sykling ligger i databasen, så en omstart glemmer det ikke. HotLoop avviser en sykling der den ikke kan kontrollere tidspunktet. En port som bærer nettverket, sykles aldri. Det er en opplenke og enhver port som annet utstyr henger på, slik konsollens egen topologi viser. Porten som gir strøm til en 5G-reserve, er en av dem. En avvisning sier hvilken regel det var. En kommando som konsollen selv avviser, bruker ikke opp ventetiden.

## Klienter, OT-nettverk og hvor en PLS er koblet til

To oppgaver, begge skrivebeskyttet.

**Hvor står den koblet til?** En PLS blir stille, og det første spørsmålet er om det er PLS-en eller switchporten. Koble HotLoop-enheten til klienten sin i nettverket én gang. Skuffen viser da "on USW Lite 8 PoE port 5, link down" før noen åpner UniFi-appen. Koblingen gir også klienten tagger på konsollens enhet. Så tilstanden til porten får trend og alarm ved siden av Modbus-verdiene som sluttet å komme.

**Hva er på SCADA-nettverket?** Marker et nettverk som OT og godkjenn det som hører hjemme der. Alt annet som dukker opp, utløser en alarm som nevner det ved navn. Noen kobler en laptop til SCADA-switchen klokka 02, og du vet det klokka 02.

### Ingenting identifiseres med IP

Altså:

- **En klient er MAC-adressen sin.** Koblingen foreslår en klient etter IP, for det er den du kjenner til PLS-en. Et menneske bekrefter det én gang, og fra da av er MAC-adressen nøkkelen. IP-taggen viser at det er konsollens oppfatning.
- **Online er ikke det samme som "står i listen".** En klient er online når konsollen har sett den innenfor `clientTimeoutSec` (90 s). En kablet klient trenger **i tillegg** en link på switchporten. Porten er den raske halvdelen av dette. Trekk ut kabelen, så leser porten ned ved neste lesing mens listen fortsatt henger etter.

### Koble til en enhet

Åpne skuffen til en enhet. Hvis en UniFi-konsoll som HotLoop leser, viser en klient med IP-en til enheten, foreslår Network-delen den. En admin klikker **Link**. En enhet som er adressert med navn, har ingen IP å gå etter, så koble den med MAC. Du kan også koble den gjennom API-et, `PUT /api/devices/{id}/network`, se [HTTP-API-et](/nb/iot/api/#put-apidevicesidnetwork).

Klienten til en koblet enhet får tagger og en alarm, **"PLC-07 off the network"**, med prioritet 1. Alarmen har 120 s på-forsinkelse, så en PLS som starter på nytt, ikke varsler noen.

### OT-nettverk og listen over kjente

Marker et nettverk som OT (`PUT /api/unifi/{id}/networks/{network}` med `{"ot": true}`). Godkjenn så det som er på det, enten alt på én gang (`POST .../accept-all`) eller én enhet om gangen. Markeringen lager alarmen **"Unknown device on SCADA"**, prioritet 1, på `n.<network>.unknown`. `n.<network>.unknown_last` nevner den nyeste fremmede. Den oppgir MAC-adressen, enhetens eget navn, IP-en og switchporten eller SSID-en den kom inn på.

Du kan **overvåke** en kjent enhet (`"watch": true`). Den får de samme taggene og den samme off-the-network-alarmen som en koblet enhet. En overvåket enhet på kabel hører hjemme på switchporten den satt i da den ble godkjent. En andre alarm, **"PLC-07 on a different port"**, går når den dukker opp et annet sted. Det kan være en annen port, en annen switch eller lufta. Noen har flyttet kabelen, eller noen er i skapet. Flyttet med vilje? Godkjenn den på nytt som den er, med `{"watch": true, "rehome": true}`, så er den porten hjemmet. Konsollen har ikke plassert en enhet som ble godkjent i de første sekundene på nettverket. Den får hjemmet sitt fra den første porten konsollen setter den på. En PLS overvåkes. En vedlikeholdslaptop som har lov til å være på nettverket, men kommer og går, holder du kjent og ikke overvåket. Ellers varsler den noen hver gang den går.

Alarmene er vanlige alarmdefinisjoner. Sett dem på vent, kvitter dem, send dem til Discord og endre forsinkelsen. Tar du bort overvåkingen, koblingen eller OT-markeringen, fjerner HotLoop alarmen den lagde for den. En tag som ingen leser lenger, holder aldri en alarm åpen. En som en admin har skrevet for hånd, blir aldri rørt.

Oppføringen tilhører HotLoop, i HotLoops egen database (`unifi_networks`, `unifi_known`, `unifi_links`, alle med i sikkerhetskopiene), aldri konsollen. En endring når den kjørende driveren ved neste lesing, i sesjonen den allerede har. Enheten starter ikke på nytt. En omstart logger ut, og innloggingsbudsjettet på én gang i minuttet ville holdt den ute i et minutt.

### Taggene

| Tag | Type | Hva det er |
|---|---|---|
| `n.<network>.clients` | int | Klienter på nettverket nå, online etter testen over. Hvert LAN-nettverk får en |
| `n.<network>.unknown` | int | På et OT-nettverk: online klienter som ikke står på listen over kjente |
| `n.<network>.unknown_last` | tekst | Den nyeste av dem, i ord. Tom når det ikke er noen |
| `n.<network>.unknown_port_enabled` | bool | På et OT-nettverk: 1 så lenge ingen port er slått av for en ukjent enhet gjennom det. Skrivbar (se Kommandoer) |
| `c.<mac>.online` | bool, connectivity | Overvåket eller tilkoblet klient på nettverket |
| `c.<mac>.ip` | tekst | IP-en, slik konsollen sist så den |
| `c.<mac>.sw_mac`, `.sw_port` | tekst, int | Svitsjen og porten en kablet klient er på. Beholdes etter at kabelen er trukket ut: hvor den *var* er poenget |
| `c.<mac>.port_up` | bool, connectivity | Lenken på den porten. Dårlig når selve svitsjen har falt ut av konsollen, for da vet ingen |
| `c.<mac>.last_seen_s` | int, s | Sekunder siden konsollen sist så den |
| `c.<mac>.home` | text | Switchen og porten den hører til: der den var da den ble godkjent som overvåket (eller godkjent på nytt med `"rehome": true`) |
| `c.<mac>.moved` | bool, problem | Den er på nettverket fra en annen port enn hjemmet, eller fra lufta når den hører til en kabel. Ute av nettverket er ikke flyttet: det er frakoblingsalarmens |

`<network>` er konsollens ID for nettverket, så å gi SCADA nytt navn i appen ødelegger ingenting. Et nettverk markert OT som konsollen siden har slettet, leser dårlig med den grunnen, aldri en stille null. En klient konsollen aldri har sett, leser `online` 0 og resten dårlig, og sier det.

Bare overvåkede og koblede klienter får `c.*`-tagger, så et gjestenett med 300 telefoner som kommer og går, ikke lager 300 tag-sett.

### Lese uten å spørre konsollen

`GET /api/unifi/{id}/networks`, `/clients` og `/known`, skuffen og MCP-verktøyet `find_network_client` leser alle den siste lesingen til driveren. Ingen av dem sender noen egen forespørsel, så de rører aldri konsollen. Et skjermbilde som står åpent, eller en agent som spør i en løkke, koster konsollen ingenting og gir ikke 429. Baksiden: En `--mcp-stdio`-hjelper, som aldri logger inn, sier at det ikke finnes noen konsolllesing i prosessen sin.

## Skjermbilder for nettverket

UniFi-fanen har seks visninger og en konsollvelger. Alt på den er driverens siste lesing av konsollen. Å la den stå åpen koster konsollen ingenting og gir ikke 429. Den spør HotLoop på nytt hvert par sekunder og tegner bare om når noe har endret seg. Et kart som noen har scrollet til hjørnet, blir stående der de la det.

- **Overview.** Det er ett kort per konsoll, og kortet til en gateway åpner med WAN-stripen, ett segment per WAN. Et segment er grønt når gatewayens egen helsesjekk sier at WAN-et lever, og rødt når det ikke gjør det. Det som bærer trafikken, har omriss. Når anlegget går på en reserve, blir hele stripen gul og sier hvilken og siden når. Den "siden" er når HotLoop først leste det slik, ikke når gatewayen byttet. En HotLoop som startet mens anlegget allerede gikk på 5G, sier det fra sin egen start. Vi skriver ikke ut et tidspunkt vi ikke har. Under ser du enheter online, klienter kablet og trådløse, og klienter per nettverk. Du ser også enhetene konsollen har mistet og de siste hendelsene. Et WAN konsollen ikke sier noe om, er grått og sier "no liveness reported", aldri grønt. Hvert WAN som rapporterer en latens, har en kurve ved siden av tallet. Det er samme linje som entitetsflisene tegner, fra HotLoops eget buffer for den taggen. Hvert levende WAN har også en nedlasting og en opplasting, hver med sin egen kurve. De kommer fra gatewayens egne tellere, i Mbit/s eller Gbit/s. En admin får **Create the usual alarms** nederst på kortet, se [startalarmene](#startalarmene).
- **Map.** Det går fra venstre til høyre fra gatewayen og legges ut på samme måte hver gang. Det er et ryddig tre uten fysikk, så én lesing tegner ett bilde og en veggtavle står stille. Kablene er konsollens egen `downlink_table`: En switch er koblet til en annen bare fordi konsollen sier det. En enhet som ingenting lister som koblet til noe, står for seg selv og sier "no uplink listed". HotLoop henger den ikke på gatewayen på gjetning. En gjetning ville tatt feil om hvor nettverket til PLS-en går. Kablede klienter sitter på switchen og porten konsollen lærte dem på. Trådløse sitter på AP-en og SSID-en sin, talt i en chip på kortet. Klikk på en enhet, så dempes alt som ikke ligger under den. Sidepanelet lister det som ligger under, klientene og linjene i Plant-treet den mater. Det er HotLoop-enhetene som er koblet til en klient under, hver med utstyrsstien den står på. Kartet kan zoomes og flyttes. Knip med to fingre, dra med én eller ctrl-scroll. Et knip på pekeflaten zoomer rundt pekeren, og knappene pluss, minus og Fit virker også. Det går fra hele kartet og opp til åtte ganger. Det er ren SVG, så det holder seg skarpt i alle skalaer. Der du la det, blir det liggende mens skjermen oppdateres. Et drag som ender på en enhet, velger den ikke. **Plant overlay** legger HotLoop-enhetene som er koblet til en klient, i en stiplet boks per linje i Plant-treet. Boksen står til høyre for nettverket og viser stien til linjen. Hver enhet har en kabel til switchporten den er koblet til. Den viser også hva nettverket sier om den (oppe, nede eller ikke sett) og hva HotLoop sier om den. En enhet som er koblet, men ikke står på noen linje, ligger i en boks som heter "Not on the Plant tree". Den blir stående på når du har slått den på. To konsoller er ett bilde. En boks fra en annen konsoll som HotLoop leser, tegnes her med sitt eget undertre, stiplet og merket "separate console". Denne konsollen lister den som en kablet klient. Kartet eksporteres som SVG til anleggsmappen.
- **Devices.** Det er en tabell, og du klikker på en enhet for å se frontplaten. Frontplaten tegner portene som frontpanelet. En liten switch får én rad, og 24 og 48 porter får to, med oddetallene over partallene. Grønt betyr link og grått betyr ingen. Rødt betyr en port som var oppe og gikk ned, og HotLoop husker at den var oppe siden den begynte å følge med. Stiplet betyr en deaktivert port. Et PoE-lyn markerer PoE, med watt i tooltipen og detaljene til porten, og en pil markerer opplenken. Klikk på en port for å se hvem som er på den og hva som er koblet til. Du ser også PoE-modus, watt og trafikk, med en kurve over det den har mottatt og sendt. En enhet som konsollen har mistet, viser ingen tall og ingen portlinker, fordi det den sa sist, ikke er aktuelt.
- **Clients.** Søk på navn, MAC eller IP, og hver klient viser hvor den er og når konsollen sist så den. På et OT-nettverk viser den kjent eller ukjent, og den viser HotLoop-enheten som er koblet til den. Admins godkjenner en ukjent rett fra raden.
- **Networks.** Den har OT-bryteren per nettverk og "accept all as they are", som begge endrer HotLoops oppføring, ikke konsollen.
- **WiFi.** SSID-ene, om hver sender, hvilket nettverk den ligger på og hvor mange klienter som er på den. Hvis konsollen ikke viser kontoen de trådløse nettverkene sine, sier skjermen det i stedet for å påstå at det ikke finnes noen.

Rutene bak er `GET /api/unifi/consoles`, `.../overview`, `.../topology`, `.../devices`, `.../wifi` og `.../events`, dokumentert i [HTTP-API-et](/nb/iot/api/).

### Startalarmene

Dette er alarmene en fabrikk vil ha på nettverket sitt før noen har måttet tenke på det. HotLoop lager dem ut fra det konsollen har nå. **Create the usual alarms** i Overview (eller `POST /api/unifi/{id}/starter-alarms`, se [HTTP-API-et](/nb/iot/api/)) lager:

| Alarm | På | Prioritet | På-forsinkelse |
|---|---|---|---|
| en enhet offline | `d.<mac>.online`, for hver adopterte svitsj, AP og gateway | 2 | 60 s, så en fastvareomstart ikke varsler noen |
| en opplenke nede | `p.<mac>.<nn>.up` på porten hver enhet er koblet til oppstrøms på | 1 | 10 s |
| en gateway på en reserve-WAN | `d.<mac>.wan.failover`, for en gateway med to eller flere WAN | 2 | 30 s |
| en PoE-port over en grense | `p.<mac>.<nn>.poe_w`, bare når du oppgir en grense i watt | 3 | 30 s |

De er vanlige alarmdefinisjoner, så du kan sette dem på vent, kvittere, redigere eller slette dem, og sende dem til Discord. Trykker du på nytt etter å ha adoptert mer utstyr, legges bare det nye utstyret til. En tag som allerede har en alarm, laget for hånd eller ved et tidligere trykk, blir latt i fred. PoE-alarmen tar en grense du oppgir, ikke en HotLoop velger. Ingen konsoll vi leser, sier hva budsjettet til en port er. Et tall vi gjettet, ville blitt et tall noen stolte på. Knappen lager ikke "Unknown device on an OT network" eller "a watched client off the network". HotLoop lager de taggene når et nettverk er OT eller en enhet er overvåket eller koblet.

## Hendelser

Hendelses-websocketen til konsollen deler sesjon med alle andre kall. Stien er `/proxy/network/wss/s/<site>/events` på UniFi OS og `/wss/s/<site>/events` på den selvhostede applikasjonen. Den logger aldri inn på egen hånd. Et avvist håndtrykk med 401 går gjennom samme innloggingsbudsjett som en lesing. HotLoop venter ut en avvist innlogging i stedet for å prøve på nytt.

**Polling er fortsatt sannheten.** En hendelse skriver aldri en tag, og den gjør dette:

1. Den havner i **loggboken** i det den kommer, med kontrollerens egen setning ("Switch[...] was disconnected") og nøkkelen. En switch som faller ut, vises på tidslinjen når det skjer, ikke når neste polling oppdager det. Den føres under switchen, aksesspunktet eller gatewayen den gjelder, ikke under konsollens egen enhet. Konsollen er boksen kontrolleren kjører på, ikke det som falt ut. En hendelse som bare nevner en klient, føres under switchen eller AP-en der forrige lesing plasserte den. Konsollen sier hvem som ble med, ikke hvor. Er klienten ny, venter den opptil tretti sekunder på lesingen hendelsen nettopp har bedt om. Har heller ikke den lesingen klienten, havner hendelsen under konsollen. Where-filteret i loggboken finner en hendelse fra fabrikken. Start fra en HotLoop-enhet som er koblet til klienten sin, eller fra switchen konsollen setter klienten på. Du kan også starte fra hver switch mellom der og gatewayen etter konsollens egen downlink-tabell. En switch som faller ut, står på tidslinjen til hver linje den mater, og ingen den ikke mater. Å spørre etter selve konsollen virker som alltid. Systemloggen med `subject` lik id-en til konsollen gir alle hendelsene til den konsollen, også de per switch. Det gjør loggboken også, med konsollen blant enhetene i omfanget.
2. Den går inn i loggen Overview viser og i `site.last_event` og `d.<mac>.last_event`. En automasjon kan trigge på begge.
3. Den ber om neste lesing med en gang. Gulvet for lesing er ti sekunder, og en hendelse kutter det til fem. Så tagger og entiteter henger med ved neste polling, ikke opptil ti sekunder senere. Et travelt WiFi sender en hendelse for hver telefon som går forbi. Konsollen leses ikke for hver av dem.

Kontrolleren flagger hendelsene som betyr at noe gikk galt (`is_negative`), og de er advarsler i loggboken. En switch som mister kontakten er en, en klient som kobler fra er ikke det. Alt annet er informasjon, også nøkler HotLoop aldri har sett.

**En død websocket koster fart, aldri riktighet.** Den kobler til på nytt med en backoff fra to sekunder opp til ett minutt, og den sender ping. En strøm som ikke svarer på noe på 90 sekunder, er død uansett hva nettverket sier, så HotLoop lukker og åpner den på nytt. Mens den er nede, leser `site.events_live` 0, og Overview sier "polling only" med årsaken. Pollingen fortsetter akkurat som før.
## SmartPower PDU-uttak

En SmartPower PDU adopteres i Network Application som alle andre enheter. `outlet_table` lager taggene for uttakene, i samme enhet. Et uttak er `o.<mac>.<nn>.…`:

| Tag | Skriving | Hva det er |
|---|---|---|
| `o.<mac>.<nn>.on` | `true` eller `false` | Uttakets relé. Å skrive den slår uttaket om: hele `outlet_overrides`-arrayet til PDU-en leses først og sendes tilbake med den ene endringen (konsollens PUT erstatter arrayet, så ellers ville navnet på et uttak gå tapt). |
| `o.<mac>.<nn>.cycle` | `true` | Slår uttaket av, venter fem sekunder og slår det på igjen. Uttaket slås alltid på igjen, selv om forespørselen avbrytes midt i. Høyst én gang per 15 minutter, den samme nedkjølingen en ports strømsyklus har, holdt på samme måte. Leser 0. |
| `o.<mac>.<nn>.power_w`, `.current_a`, `.voltage_v`, `.pf` | | Det uttaket måler. |
| `d.<mac>.pdu_power_w` | | PDU-ens totale forbruk, som mater energiarbeidet. |

Et uttak kan være en maskin. Derfor slår ingenting her av eller på et uttak med mindre et menneske har armert den taggen, og hver skriving går gjennom gaten. Uttakets egen sykling (auto-recovery i PDU-en, `cycle_enabled`) røres ikke. PDU-testene kjører mot en konsoll som holder tilstand og tar imot PUT. En konsoll lærer uttakstabellen til en PDU bare fra enhetens egen inform, så testene gir den slik.

## UniFi Protect

En egen enhet med protokollen `unifi-protect`, fordi Protect har sitt eget API og sin egen nøkkel. Se [Native drivers](/nb/iot/protocols/#unifi-protect) for tagger, hendelser og skriving. Integration API er det konsollen dokumenterer (`/proxy/protect/integration/v1`, nøkkelen i `X-API-KEY`-headeren). Du lager nøkkelen på Integrations-siden til konsollen. Du kan trekke den tilbake alene, og det rører ikke Network-innloggingen. Sertifikatet festes som for Network-enheten. Kamerabevegelse trenger hendelses-websocketen: Mens den er nede, leser bevegelsen til kameraet dårlig og `site.events_live` 0. Sensorenes egen tilstand ligger i REST-oppføringen og forblir god.

## UniFi Access

Det er en egen enhet med protokollen `unifi-access`, med sitt eget API-token og port 12445 (se [Native drivers](/nb/iot/protocols/#unifi-access)). Å låse opp er en skriving som alle andre. Et menneske armerer `door.<id>.unlock`, og Safe writes og revisjonsloggen gjelder, enten det kommer fra skjermbildet, en automasjon eller MCP.

## Hva den er kjørt mot

UniFi-driveren og skjermbildene er kjørt mot ekte UniFi Network Applications og UniFi OS-konsoller, skrivebeskyttet som en View Only-konto, og på ekte maskinvare 2026-11-17: innloggingen og den ene sesjonen, tagene for enhet, port, PoE, WAN og klient, den levende hendelsesstrømmen og skjermbildene bygget på dem.
