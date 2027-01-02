---
title: "Referanse for Relay"
description: "Den hodeløse Sparkplug B-noden som spør og videresender: hva den gjør, hver innstilling, køen på disk, flåtekonfigurasjon og hvordan den settes i drift."
---

:::note[Covers what is coming]
Deler av denne siden er nyere enn HotLoop core 4.34.9, så [utgivelsesnotatene](/nb/releases/) sier hva din installasjon har.
:::

Edge Relay er nå Relay, så produktet er HotLoop Relay. HotLoop Edge er et annet produkt og forblir som det var.

En installasjon som allerede kjører, fortsetter å virke, og disse tidligere identifikatorene gjør fortsatt det de gjorde:

| <span class="sr-only">Detaljer</span> | Nå | Fungerer fortsatt |
|---|---|---|
| Image | `ghcr.io/hotloop-io/hotloop-relay` | `ghcr.io/hotloop-io/hotloop-edge-relay` er det samme imaget, inkludert `:stable` |
| Helm-chart | `hotloop-relay` | `hotloop-edge-relay` publiseres fortsatt. Oppgrader en eksisterende release med det chartet slik at pod-velgeren forblir den samme. En ny installasjon bruker `hotloop-relay` |
| Binærfil i imaget | `/relay` | `/edge-relay` er den samme filen |
| Miljø | `HOTLOOP_RELAY_DEVICES_FILE`, `HOTLOOP_RELAY_PUSHED_FILE`, `HOTLOOP_RELAY_LISTEN_ADDR`, `HOTLOOP_RELAY_UPDATE_MODE` | `HOTLOOP_EDGE_RELAY_*` leses når det nye navnet ikke er satt. Det nye navnet vinner når begge er satt |
| Quadlet | `deploy/quadlet/relay.container` | `edge-relay.container` installerer fortsatt `edge-relay.service` og beholder volumet `edge-relay-data`. Ikke installer begge enhetene |
| App Store | kort «HotLoop Relay», chart `hotloop-relay`, etikett `HotLoop-Relay` | chartet `hotloop-edge-relay` oppgraderer fortsatt en app installert under det navnet. Korttittelen er HotLoop Relay. Etiketten forblir `HotLoop-Edge-Relay` slik at butikken finner ikonet |
| Konfigurasjonsemne | `hotloop/edge-relay-config/<group>/<node>` | uendret. En Gateway og en relay som allerede er utplassert, snakker dette emnet |

En Relay fortsetter å videresende målingene dine gjennom et opplenkebrudd, fra en boks uten database. Siden 4.6.0 har den vært en andre binærfil som kjører for seg selv. Den er en poll-og-videresend Sparkplug B edge-node uten database, uten nettgrensesnitt, uten autentisering og uten skrivebane. Den kjører på en rimelig boks eller en liten industri-PC ved kanten. Derfra videresender den alt den leser til en full Gateway som har en ekte database. Utgiveren er Sparkplug B-en 4.5.0 la til.

Merknaden for 4.5.0 sa at edge publish var en funksjon du slo på inne i den fulle Gateway-prosessen. Den kalte Relay «ikke ennå den frittstående lettere utgaven», og Relay er den utgaven.

## En Relay linker bare det den trenger for å polle og videresende

**En annen binærfil, med et mye mindre sett avhengigheter.** Den har ingen database, intet nettgrensesnitt, ingen autentisering og ingen MCP-server eller -klient. Den har ingen automatiseringsmotor og intet entity-register. Ingen `HOTLOOP_RELAY_MODE`-bryter sitter i Gateway for å slå funksjoner av. En test sjekker det. Den feiler hvis noen av de pakkene sniker seg inn gjennom en delt en.

**En Relay leser og videresender, og ikke noe mer.** Å servere et grensesnitt, ta imot en skriving eller svare på et MCP-verktøykall trenger noen å tilskrive handlingen. Denne binærfilen har med vilje ingen, fordi en relay ikke bestemmer noe og ikke bekrefter noe tilbake til et menneske.

**Konfigurasjonen kommer fra en fil, og en relay har ikke noe eget konfigurasjons-API.** Enheter og tagger kommer fra en lokal JSON-fil lest ved oppstart. De kan også komme fra en fil Gateway pusher over megleren, som gjelder live (se [Config push](#konfigurasjonssending-480)). Ingenting lytter på relayen etter en ny konfigurasjon. Den eneste veien inn er meglertilkoblingen den allerede ringer ut på.

## Hvordan det henger sammen

Internt gjenbruker Relay Gateways faktiske pollingmotor og implementerer den ikke på nytt. Koden for worker, gjenoppkobling, tilbaketrekking og pollsløyfe kjører her uendret, slik den har gjort i produksjon inne i Gateway. Det som er annerledes, er *hvor konfigurasjon og historikk går*. Historikkskriving gjør ingenting, fordi denne binærfilen videresender i stedet for å lagre. Systemlogg-kallene Gateway ville sendt til en databasetabell, blir en strukturert loggline.

Alt nedstrøms for en polling er nøyaktig den samme koden Gateway bruker når `HOTLOOP_EDGE_PUBLISH_ENABLED` er satt. Det dekker driveren, tagbussen, Sparkplug-utgiveren og videresendingskøen på disk. Se Edge publish-siden for hva den utgiveren gjør. Den dekker births, sekvensnumre, bufring gjennom et brudd og avspilling ved gjenoppkobling. Ingenting av det endret seg her, fordi denne binærfilen er en annen måte å komme frem til det samme `Offer()`-kallet på.

## Beskriv enhetene og taggene dine i én fil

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

En tag tar alt Gateways tagger gjør, `noData` inkludert. Det er en liste over rå verdier som betyr «ingen måling» (en opptakers 0x8005), hver med en årsak. En død kanal leses da som dårlig på relayen og i Sparkplug-strømmen, i stedet for som et tall. Se [No-data values](/nb/iot/protocols/#verdier-uten-data).

Filen bruker de samme `Device`- og `Tag`-JSON-formene Gateways eget API tar. De samme reglene validerer den, så en enhet trenger en kjent protokoll og en tag trenger en enhet som finnes. En enkelt fil kan gjøre to feil en database ville fanget, så relayen sjekker begge. De er en enhets-id deklarert to ganger og en tag som peker på en enhet som aldri ble deklarert.

Alle tjueen av Gateways protokolldrivere er kompilert inn:

- OPC UA, Modbus, MQTT/Sparkplug B, EtherNet/IP, S7comm, MTConnect, HTTP, BACnet/IP, CODESYS og SNMP.
- OPC UA PubSub, Box health, Shelly, IEC 61850, ONVIF, Bambu Lab, tekst- og seriellprotokollene og Firmata.
- UniFi Network, UniFi Protect og UniFi Access.

Enhetsfilformatet er Gateways eget.

### Discovery (4.18.10)

En relay kan lytte til en MQTT-megler etter enheter som melder seg selv, som Gateway gjør (se [MQTT discovery](/nb/iot/mqtt-discovery/)). Den leser og videresender alt den hører, så navngi meglerne i enhetsfilen:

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

`id` er 1 til 63 små bokstaver, sifre og `-`, og er ikke `embedded`. `broker`, `username`, `password`, `useTls` og `insecureSkipVerify` er det Gateways innstillinger for MQTT tar, sjekket av den samme koden. `prefix` er som standard `homeassistant`, og `tasmota` og `shelly` er på. En fil som ikke navngir noen megler, endrer ingenting ved hvordan en relay kjører.

Det relayen hører, blir enheter og tagger, laget av koden Gateway kjører. Den koden leser `homeassistant/`-formatet, Tasmotas eget og Shellys statuser. De pollers og videresendes over Sparkplug som alle andre. En enhets id kommer fra meglerens id og hvem enheten sier den er. Den er den samme hver gang (`disc-<identity>-<hash>`), så en relay som starter på nytt, navngir målingene sine likt. En enhet dukker opp et par sekunder etter at den melder seg. En tilbaketrukket forlater nodens birth i en rebirth. Ingen av delene koster Sparkplug-økten eller videresendingskøen. En pushet fil som legger til eller fjerner en megler, gjelder også live.

**Ingenting den oppdager kan armeres, og ingen sjekk er årsaken.** Hver tag discovery lager, er skrivebeskyttet, som på Gateway. Hver enhet den lager, er ikke godtatt, fordi ingen på en relay kan godta en. En relay har ingen skrivebane i det hele tatt. En kommando til et oppdaget punkt, eller til et hvilket som helst punkt, avvises før den kommer i nærheten av en enhet. Testen ber en relay med skriving tillatt om å slå en oppdaget pumpe. Den sjekker så at pumpens kommandoemne forble stille.

En enhet du kan styre, når en relay den andre veien. Du godtar den på en Gateway, armerer punktene du mener, og pusher filen. To enheter regnes som den samme når de deler en identitet og en megler-id eller adresse. Når filen har en av dem, vinner dens kopi. Relayen lager ingen oppdaget kopi, så én enhet videresendes aldri to ganger.

`listenOnly` er på som standard, så relayen publiserer ingenting til den megleren:

- Ingen birth-melding som får en utgiver til å melde seg igjen.
- Ingen Shelly `status_update`.
- Ingen Tasmota-strømspørring.

En enhet som bare snakker når den endres, leses som ukjent til den gjør det. Slå `listenOnly` av, så er de de eneste tingene relayen sender, til emnene DISCOVERY.md navngir.

En relay beholder ingenting om det den hørte. `homeassistant/`- og Tasmota-konfigurasjonene er beholdt på megleren sin, så de kommer tilbake når den starter. En Shelly sier statusene sine når noe endres. En som har vært stille siden relayen startet, dukker opp når den snakker. Det, og det å ikke ha en database å huske en godtatt enhet i, er forskjellen fra Gateway.

For hver megler sier `/status` under `discovery` om den lytter og er tilkoblet. Den gir også meldingene mottatt, droppet og avvist, problemene på den, og enhetene og taggene laget. Den holder hvor en megler er, og hvilket emne et problem var på, ute av rapporten.

### Legitimasjon i enhetsfilen (4.15.0)

Relays OPC UA-driver er Gateways. En enhet kan bære en OPC UA `username` og `password` i `config`-blokken sin. Det kan også en enhet med en hvilken som helst annen protokoll: MQTT- og HTTP-passord, HTTP-headere og legitimasjon i en adresse. Sikkerhetsvalgene står i [Native drivers](/nb/iot/protocols/#opc-ua-sikkerhet-og-legitimasjon). Legitimasjonen ligger i enhetsfilen i klartekst, og relayen har intet API å skjule dem bak. API-redigeringen lagt til i Gateway i 4.15.1 gjelder ikke for den (se [Authentication and users](/nb/iot/authentication/#hvor-legitimasjon-fortsatt-ligger-i-klartekst)). Så hvor filen ligger, har betydning:

- **I Helm-chartet, bruk `devicesSecret`.** Chartet rendrer enheter og tagger fra verdiene sine til en ConfigMap. Alle som kan lese ConfigMaps i navnerommet, kan lese den, og Helm beholder en kopi i utgivelsesposten. For enheter med legitimasjon, legg hele enhetsfilen i en Secret under nøkkelen `devices.json`. Navngi den Secret-en i `devicesSecret`, så monteres den i stedet for ConfigMap-en, som da ikke lages.
- **En pushet enhetsfil bærer dem også.** En fil pushet med `POST /api/fleet/{id}/config` publiseres, beholdt, til et MQTT-emne. Megleren må ha TLS og begrense hvem som kan lese `hotloop/edge-relay-config/#`. Ellers kan alle som kan abonnere på det, lese hver legitimasjon i den. Relayen skriver en pushet fil med modus `0600` på datavolumet sitt. Det er `/data/pushed-devices.json` i chartet og Quadlet-enheten. Så den ligger også på PVC-en, og ikke i en Secret.
- **En sikret OPC UA-enhet beholder et sertifikat og et trust store.** De ligger under `/data/opcua-client-pki` (`HOTLOOP_OPCUA_CLIENT_PKI_DIR`), på samme persistensvolum som videresendingskøen. Med chartets persistens av er det en emptyDir, så hver ny pod lager et nytt sertifikat. Hver sikret server må stole på det på nytt (se «Run without a persistent volume» nedenfor). En anonym enhet på en usikret kanal bryr seg ikke. Godkjenn en servers sertifikat som på Gateway, ved å flytte det fra `rejected/` til `trusted/`. Gjør det på relayens volum.

## Fjernkommandoer (4.7.0)

Relay tar tre Sparkplug NCMD-kommandoer. Alle tre kommer over tilkoblingen den allerede ringer ut på, så ingen innkommende tilkobling kreves:

- **Restart** (`Node Control/Reboot`) har vært der siden 4.7.0. Relayen publiserer sin egen elegante NDEATH og avslutter. Supervisoren starter den opp igjen: en Quadlet-enhets `Restart=always`, eller en Deployments standard `restartPolicy: Always`.

- **Update** (`Node Control/Update`) er en operatør som godkjenner imageoppdateringen en relay holder for. Den virker på en relay satt til å holde oppdateringer. Se [Updating a relay](#oppdatere-en-relay).

Ingenting på relayens egen side avgjør hvem som får sende disse. Se flåtestyringssiden for flåtebehandleren på Gateway-siden som sender dem. Den navngir også meglerens ACL-krav, som er den faktiske autorisasjonsgrensen.

## Oppdatere en relay

Gateway oppdaterer ikke en relay, fordi den ikke har noen vei inn på boksen. Relayen kan ikke erstatte sin egen container. «Fjernoppdatering» betyr derfor ulike ting for de to måtene å installere en på. Denne siden sier hvilken, fordi et løfte plattformen ikke kan holde, er verre enn ingen.

**Hver HotLoop-boks følger én regel: følg `:stable`, fest aldri.** En relay festet til `4.17.0` er nøyaktig like gammel som dagen noen installerte den. Ingen husker å gå tilbake til et anleggsgulv og løfte den. Så imaget en relay følger, er `ghcr.io/hotloop-io/hotloop-relay:stable`, og hver utgivelse flytter den taggen. Det som er ulikt, er hvem som starter relayen på det.

### Quadlet på en rimelig boks eller en liten industri-PC: den oppdaterer seg selv

Enheten i [`deploy/quadlet`](/nb/install/quadlet/) følger `:stable` og bærer etiketten Podmans automatiske oppdatering leter etter. Slå på timeren én gang per boks:

```sh
sudo systemctl enable --now podman-auto-update.timer
```

Når timeren utløses, henter Podman `:stable`. Hvis digesten endret seg, starter den enheten på nytt på det nye imaget. Tre ting gjør det trygt å la stå, og alle tre ble bevist ved å kjøre dem:

- **En relay som ikke kommer tilbake, settes tilbake.** Enheten har en helsesjekk (`/relay --healthcheck`, fordi imaget ikke har noe skall eller curl å kjøre en med). Den sier til systemd at den ikke er oppe før den består. Hvis det nye imaget aldri gjør det, flytter Podman det forrige imaget tilbake under `:stable` og starter det. En utgivelse som ikke kan starte, koster noen få minutter på én boks, og relayen blir ikke stående nede. På Podman 4.9 (Ubuntu 24.04) gjør `Notify=healthy` alene ikke dette. Podman leser det som vanlig `true` og regner relayen som oppe i det containeren starter. Den rapporterer så oppdateringen som en suksess mens relayen er død. Enheten setter `--sdnotify=healthy` eksplisitt av den grunn.
- **Gateway ser hver oppdatering.** En relay legger versjonen sin og digesten til imaget sitt i hver birth. Gateways flåteliste viser begge per relay. Den skriver en linje til systemloggen når en endres. Linja gir hva den var, hva den er nå, og begge digestene. Det er revisjonssporet, og det dekker en oppdatering uansett årsak, også en operatør på boksen.
- **En oppdatering lar dataene være.** Videresendingskøen og en pushet enhetsfil ligger på datavolumet, som et nytt image lar være. Kostnaden er pollingen mens relayen starter på nytt, noen få sekunder på det meste.

Digesten en relay rapporterer, er det `podman image inspect --format '{{.Digest}}'` skriver ut på den boksen. Auto-update følger den digesten. Podman kan kjenne ett image på mer enn én digest, og de listes under `RepoDigests`. Det skjer når et register lagrer et annet manifestformat enn det Podman jobber med. Sammenlign digesten på samme måte på hver relay, og ikke mot et registers header.

### Quadlet, holde tilbake oppdateringer til en operatør godkjenner (valgfritt)

Noen anlegg vil heller si når, som en relay på en linje som ikke kan blunke under et skift. Det valget er `relay-hold.conf`, et systemd drop-in, og det er aldri standarden. Med det rapporterer relayen `"updateMode": "approve"` og timeren er av. Ingenting oppdateres før en admin sender `POST /api/fleet/{id}/update` fra Gateway. Relayen avslutter da med status 75, og systemd starter den igjen på imaget den har. En egen jobb venter på at den er frisk og kjører `podman auto-update`. Den henter det nye imaget hvis det finnes ett, med samme tilbakerulling. Hvis det ikke finnes ett, blunket relayen for ingenting. Det ble bevist med en ekte oppdatering, holdt i 30 sekunder mens relayen kjørte urørt og tatt på godkjenning.

Holdet har to kostnader å kjenne til:

- Timeren må være av for hele maskinen. Podmans auto-update virker på hver merkede container og kan ikke få beskjed om å hoppe over én. En boks som må kjøre den til andre ting, kan ikke holde denne relayen.
- Gateway lister hva hver relay kjører nå, så sammenlign flåtelisten med hva `:stable` er før du godkjenner. En godkjenning bærer ikke noe image, fordi relayen bare kan få beskjed om å oppdatere til det enheten selv følger.

### Helm: du kjører `helm upgrade`

En pod kan ikke erstatte seg selv, og en Deployment er Helms å endre. Så chartet har ingen fjernoppdatering. Chartets `image.tag` har `appVersion` som standard, som er utgivelsen, så:

```sh
helm repo update
helm upgrade relay hotloop/hotloop-relay --reuse-values
```

ruller poden over på den nye utgivelsen. Chartets strategi stopper den gamle poden før den starter den nye (`maxSurge: 0`). Videresendingskøen er en fil med én skriver på ett volum, så et gap åpnes mens den nye poden starter. Gateway ser fortsatt den nye versjonen i relayens neste birth og logger endringen. Under Helm rapporterer en relay versjonen sin og ingen image-digest. En container kan ikke se sin egen digest, og Kubernetes gir den ikke ned. `Node Control/Update` gjør ingenting her, og relayen sier det i loggen sin, fordi Helm er godkjenningen.

### Hva Relay overlater til Gateway, og hvorfor

- **Signerte images og en digest-tillatelsesliste.** Gateway kan ikke håndheve noen av dem på en boks den ikke har noen vei inn på. En sjekk relayen kjører på seg selv, er en en kompromittert relay hopper over. Podman verifiserer signaturer ved henting (`policy.json`), som er stedet det virker. Du setter opp den policyen, og `:stable` stoles på slik en hvilken som helst tag gjør.
- **Trinnvis utrulling.** Hver relay på en boks følger samme tag på sin egen timer. En flåte oppdateres derfor over timerens spredning og ikke i bølger. Tilbakerullingen ovenfor er det som begrenser en dårlig utgivelse. For å trinnvise bevisst, hold anleggene som skal vente, med hold-drop-in-en og godkjenn dem i din rekkefølge.

## Konfigurasjonssending (4.8.0)

En ny enhetsfil kan pushes på et eget, vanlig (ikke Sparkplug), beholdt MQTT-emne. Se flåtestyringssidens «Config push»-seksjon for Gateways side. Til og med 4.17 stagede en push bare filen, så relayen fortsatte å polle den gamle listen til en omstart. Det gjorde hver endring i det en relay poller, til en omstart av relayen. Omstarten kostet meglerøkten og hver enhetsøkt den holdt. En boks som denne skal stå der i månedsvis urørt. Nå gjelder en push i det øyeblikket den lander.

- **Pushet mens denne relayen kjører:** bytene valideres med de samme reglene `LoadDeviceFile` bruker ved oppstart. De lagres til `HOTLOOP_RELAY_PUSHED_FILE`, eller over `HOTLOOP_RELAY_DEVICES_FILE` når den ikke er satt (se nedenfor), og brukes live. Relayen lagrer først. En liste som kjørte men aldri ble lagret, ville stille gått tilbake ved neste oppstart.
- **En dårlig push avvises og den gamle listen kjører videre.** En push som ikke parser, ikke validerer eller ikke kan lagres, endrer ingenting. De kjørende enhetene og filen på disk forblir begge som de var. Ugyldig betyr en duplikatenhet, en tag på en enhet ingen deklarerte, eller en ukjent protokoll. Loggen sier hvorfor. Det gjør også `/status` under `config.rejected`, som er der Gateways flåteskjerm henter det opp.
- **Pushet mens relayen er offline:** ingenting er der til å ta imot den før neste oppstart. Ved den oppstarten venter relayen et par sekunder på en beholdt push, og laster så sin lokale enhetsfil. Hvis en kommer, starter den rett inn i den. En push som dukker opp etter de to sekundene, gjelder live som enhver annen.
- **Megleren leverer den beholdte pushen tilbake ved hver gjenoppkobling.** Relayen kjenner filen den kjører på sha256-en, så de samme bytene som kommer igjen, endrer ingenting.

### Hva en direkte bruk beholder, og hva den endrer

Relayen regner ut hva som endret seg mellom filen den kjører og den nye, enhet for enhet. Den rører bare det:

- **En enhet som ikke endret seg, beholder økten sin.** Den beholder den samme TCP-tilkoblingen til PLS-en og det samme OPC UA-abonnementet. Målingene har ikke noe gap.
- **En endret enhet** (adresse, protokoll, spørreintervall, tidsavbrudd, konfigurasjonsblokk eller tagger) kobles til på nytt med den nye definisjonen.
- **En ny enhet** kobles til og begynner å bli spurt.
- **En fjernet enhet** (eller en som nå har `"enabled": false`) kobles fra.
- **Sparkplug-økten holder seg oppe.** Ingen NDEATH, ingen gjenoppkobling, samme bdSeq, og videresendingskøen røres ikke. En omlasting under et meglerbrudd lar hver bufret måling bli i køen. De tømmes når megleren er tilbake, som uten en omlasting.

På ledningen er relayen én Sparkplug B edge-node, og hver tag er en node-metrikk kalt `device/tag`. Nodens metrikksett er det som endres. Sparkplug gir en node nøyaktig én måte å endre det på, en ny NBIRTH, som erstatter den forrige i sin helhet. Så:

- **Metrikker som forsvant** er en fjernet enhet, eller en fjernet eller deaktivert tag. De sendes én gang til i en NDATA som null. Så gjør noden rebirth uten dem, med samme økt, samme bdSeq og seq tilbake til 0. Det er den samme rebirth en `Node Control/Rebirth` gir. En vert har lov til å beholde siste verdi for en metrikk en ny birth utelater. Gateways egen Sparkplug-vert gjør nøyaktig det, så nullen er der. Med den sitter ikke en ventil du tok av relayen, på sin siste gode avlesning for alltid og ser frisk ut.
- **Metrikker som er nye** går inn i en birth ved enhetens første polling, som hver metrikk gjør ved oppstart. En birth navngir aldri en metrikk før det er en måling bak den.
- **Målinger av en fjernet tag som fortsatt står i videresendingskøen**, droppes når køen tømmes. En loggline teller dem. Nodens birth bærer ikke lenger den metrikken. Sparkplug har ingen lovlig måte å sende målinger for en metrikk birthen ikke bærer. Å sende dem ville bety et alias ingen vert noen gang fikk beskjed om.

Å redigere den lokale enhetsfilen for hånd krever fortsatt en omstart. Relayen leser den ved oppstart og når en push fjernes, og følger den ikke. Under chartet er det det en `helm upgrade` som endrer `devices` uansett gjør.

### Hvor en sendt fil ligger, og hvilken fil som vinner

Begge støttede installasjoner monterer den lokale enhetsfilen skrivebeskyttet. Chartet monterer den fra en ConfigMap (eller Secret) og Quadlet-enheten som en `:ro`-binding. Begge kjører også på et skrivebeskyttet rotfilsystem. Til og med 4.16.0 skrev relayen en push rett ved siden av den filen. På begge installasjoner betydde det at hver eneste push døde med

```
a pushed config was rejected; keeping the current one and continuing to run
error="write /etc/relay/devices.json.tmp: open /etc/relay/devices.json.tmp: read-only file system"
```

og relayen fortsatte å polle den gamle listen, selv om Gateway sa `config pushed` og omstarten gikk gjennom. Rettelsen gir pushen sitt eget hjem:

- **`HOTLOOP_RELAY_PUSHED_FILE`** er der en push skrives. Chartet setter den til `/data/pushed-devices.json` på PVC-en (`pushedDevicesFile` i values.yaml). Quadlet-enheten setter den samme stien på sitt navngitte datavolum. Begge overlever containeren, og PVC-en overlever en ny planlegging, som er bevisst. En emptyDir ville også vært skrivbar, men den er borte i det poden flytter. En relay som stille går tilbake til sin gamle enhetsliste etter en node-drenering, har den samme feilen. Det tar bare flere steg.
- **Den pushede filen vinner.** Ved oppstart laster relayen den pushede filen hvis den finnes, og den lokale når den ikke gjør det. Det gjelder etter en omstart og etter en ny planlegging. Det gjelder etter at megleren mister den beholdte pushen (en Mosquitto-omstart uten persistens). Det gjelder også etter en `helm upgrade` som endrer `devices` eller `tags`. Pushen er den nyere, bevisste endringen. Megleren ville levert den beholdte kopien rett tilbake ved neste oppstart uansett. Å la den lokale filen vinne ville bare holdt i én omstart. De første linjene i loggen sier hvilken fil den startet fra. En push lyder `booting from the pushed device file; the local one is ignored until the push is cleared`.
- **Å gå tilbake til den lokale filen** (chartets `devices`, eller `/etc/relay/devices.json` under Quadlet) er `DELETE /api/fleet/{id}/config` på Gateway. Slettingen fjerner den beholdte pushen på megleren, så ingen senere oppstart bruker den. En relay som er tilkoblet da, laster sin lokale fil og sletter sin pushede fil. Den logger `the config push was cleared; the local device file takes over`. Den bruker den lokale filen live, slik en push brukes. Hvis den lokale filen ikke lastes, beholder relayen den pushede filen kjørende og på disk. Den sier det i loggen og i `/status`. Å slette den først ville etterlatt en relay som starter inn i en ødelagt fil ved neste omstart. Rett den lokale filen og send slettingen igjen. Gjør det mens relayen er **online**, fordi en fjerning ikke beholdes. En relay som var offline for den, hører aldri om det, og beholder sin pushede fil. Start den opp og send slettingen igjen, som er trygt å gjenta.
- En pushet fil som finnes men ikke lastes, logges som en feil. Det skjer ved en diskfeil, eller med en senere utgivelse som har strengere regler. Relayen starter fra den lokale filen og holder seg oppe.
- Med `HOTLOOP_RELAY_PUSHED_FILE` usatt overskriver en push selve `HOTLOOP_RELAY_DEVICES_FILE`, slik det var i 4.8.0. Det passer bare for en naken binærfil med en skrivbar enhetsfil. Det finnes da ingen egen kopi for en fjerning å droppe.

Hvis en push «ikke tok», se på relayens logg før noe annet. Den sier hvilken fil den startet fra, eller den sier hvorfor pushen ble avvist.

## Les relayens helse over HTTP

Relayen svarer på to endepunkter, begge uautentiserte og begge skrivebeskyttede:

- `GET /healthz` sier at prosessen er oppe, og ikke noe mer. At en enhet er frakoblet, er ikke at denne prosessen er usunn.
- `GET /status` er et øyeblikksbilde av hva relayen gjør. Det er en overvåkingsflate og ikke en mindre kopi av Gateways Glass-skjerm. Det har ingen tagverdier, ingen enhetsadresser og ingen konfigurasjon.

`/status`-øyeblikksbildet gir deg:

- Enhetstall etter tilkoblingstilstand, tagantallet, videresendingskøens dybde og listen over innkompilerte protokoller.
- `uplink`, som sier om megleren er tilkoblet og om en avspilling kjører. Den sier også hva videresendingskøen holder, veier på disk og har droppet ved grensen sin. Se Edge publish-siden, «When the uplink is down.»
- `version`, `imageDigest` og `updateMode`, som sier hvilket bygg det er og om den holder oppdateringer.
- `config`, som sier hvilken enhetsfil som kjører: `source` (`local` eller `pushed`), `path`, dens sha256 `digest`, `appliedAt` og `rejected`. Feltet `rejected` er den siste filen relayen avviste og hvorfor, til en push etter den brukes.
- `discovery`, når filen navngir en megler. Den sier hvordan hver av dem har det og hvor mange enheter den fant (se [Discovery](#discovery-41810)).

`/status` rapporterer digesten og ikke filen, så Gateway kan matche den mot det den pushet. Filens adresser og legitimasjon går aldri ut på en uautentisert port.

Ingen av endepunktene har autentisering foran seg. En relay har ingen brukerdatabase, intet øktlager og intet identitetssystem å bygge ett av. Ett delt token ville vært teater og ikke sikkerhet for to endepunkter som ikke avslører noe følsomt. Kjør relayen bak det nettverksperimeteret selve enheten sitter bak. Gateways egen `auth.insecure`-modus dokumenterer den samme forventningen for en utrulling bak en betrodd proxy.

## Konfigurasjon

| Variabel | Standard | <span class="sr-only">Detaljer</span> |
|---|---|---|
| `HOTLOOP_RELAY_DEVICES_FILE` | n/a | Påkrevd. Sti til enhetsfilen beskrevet ovenfor |
| `HOTLOOP_RELAY_PUSHED_FILE` | unset | Hvor en sendt enhetsfil oppbevares, og den vinner over den ovenfor så lenge den finnes. Må være skrivbar og persistent; charten og Quadlet-enheten bruker `/data/pushed-devices.json`. Se [Hvor en sendt fil ligger](#hvor-en-sendt-fil-ligger-og-hvilken-fil-som-vinner) |
| `HOTLOOP_RELAY_LISTEN_ADDR` | `:8081` | Serveren for `/healthz` og `/status` |
| `HOTLOOP_RELAY_UPDATE_MODE` | `auto` | `auto` overlater oppdatering til supervisoren og ignorerer en godkjenning fra Gateway; `approve` holder tilbake oppdateringer til en kommer. Se [Oppdatere en relay](#oppdatere-en-relay) |
| `HOTLOOP_IMAGE_DIGEST` | unset | Digesten til imaget denne relayen kjører fra, slik supervisoren kjenner den. Quadlet-enheten setter den før hver oppstart. Rapporteres i `/status` og i hver birth; tom er greit |
| `HOTLOOP_LOG_LEVEL` | `info` | |
| `HOTLOOP_POLL_INTERVAL` | `5s` | Standard spørreintervall; en enhets eget `pollIntervalMs` overstyrer det |
| `HOTLOOP_MIN_POLL_INTERVAL` | `100ms` | Gulv som gjelder hver enhet, uansett dens egen innstilling |
| `HOTLOOP_POLL_TIMEOUT` | `10s` | Standard tidsavbrudd per spørring; en enhets eget `timeoutMs` overstyrer det |
| `HOTLOOP_MAX_CONCURRENT_POLLS` | `32` | Enheter som kan være midt i en polling samtidig |
| `HOTLOOP_RECONNECT_MIN` / `HOTLOOP_RECONNECT_MAX` | `1s` / `60s` | Backoff-grenser mellom gjenoppkoblingsforsøk, med jitter |
| `HOTLOOP_RING_SIZE` | `120` | Målinger per tagg som beholdes til diagnostikk i nærheten av `/status` |
| `HOTLOOP_OPCUA_CLIENT_PKI_DIR` | `/data/opcua-client-pki` | OPC UA-driverens sertifikat og lagrene `trusted/` og `rejected/`; en enhets eget `pkiDir` overstyrer det. Bare en sikret OPC UA-enhet rører det |

Variabelnavnene og standardene er identiske med Gateways egen `RuntimeConfig`. Se dens «Polling»-seksjon på k3s- og Helm-siden for de samme innstillingene uttrykt som Helm-verdier. Begge binærfilene laster denne konfigurasjonen gjennom den samme `config.LoadRuntimeConfig()`-funksjonen, så det finnes ikke to kopier som kan drive fra hverandre.

Hver `HOTLOOP_EDGE_PUBLISH_*`-variabel Edge publish-siden dokumenterer, gjelder også, med én forskjell. `HOTLOOP_EDGE_PUBLISH_ENABLED` ignoreres og videresending er alltid på, fordi å publisere det den leser er hele formålet med denne binærfilen. Det er ikke en valgfri funksjon, slik det er på Gateway.

## Det det har kjørt mot

HotLoop er kjørt mot ekte utstyr og ekte servere, og på ekte maskinvare 2026-11-17.

## Utrull den med Helm eller Quadlet

To støttede veier, begge containere, starter relayen og holder den kjørende etter at skallet som startet den, er borte:

- **`charts/hotloop-relay`** er et k3s Helm-chart, adskilt fra Gateways eget chart (`charts/hotloop`). En relay er en genuint annen artefakt. Den kjører ofte i en annen, mindre klynge enn Gateway den videresender til. Du deklarerer enheter og tagger i `values.yaml`, og chartet rendrer dem til en ConfigMap. Videresendingskøen ligger på en liten PVC (se «Run without a persistent volume» nedenfor før du slår den av).
- **`deploy/quadlet`** er en Podman Quadlet-enhet. Den er for en rimelig boks eller en liten industri-PC utenfor en k3s-klynge. Quadlet gjør containeren til en ekte systemd-tjeneste som starter ved oppstart, starter på nytt ved feil og logger til journald. Se den mappens egen README for installasjonstrinn.

Begge bruker det samme imaget og de samme miljøvariablene dokumentert ovenfor.

Hver utgivelse publiserer begge, fra 4.16.0 og fremover. Imaget er `ghcr.io/hotloop-io/hotloop-relay`:

- Tagger: utgivelsesversjonen, pluss `major.minor`, `major`, `latest` og `stable`. Quadlet-enheten følger `stable` (se [Updating a relay](#oppdatere-en-relay)).
- Arkitekturer: amd64 og arm64, pluss 32-bits arm (arm/v7) fra den første utgivelsen etter 4.17.0. En 32-bits OS-installasjon er nøyaktig boksen en relay ender opp på.

Chartet ligger i samme Helm-repository som Gateways:

```sh
helm repo add hotloop https://hotloop.io/hotloop/
helm install relay hotloop/hotloop-relay \
  --namespace hotloop --create-namespace \
  --set edgePublish.broker=tcp://gateway.example.local:1883 \
  --set edgePublish.group=Plant1
```

### Kjør uten et persistent volum

`persistence.enabled=false` gir deg en relay som kjører uten PVC. På 4.16.0 kjørte den ikke engang. Ingenting var montert på `/data` og roten er skrivebeskyttet. Relayen døde ved oppstart med `open forward queue at /data/forward.db: no such file or directory`. Nå er `/data` en emptyDir, begrenset til `persistence.size`, og alt relayen skriver, havner der.

En emptyDir lever så lenge poden. En containeromstart inni samme pod beholder den, og en ny pod gjør ikke det. Du får en ny pod ved en node-drenering, en node som dør, en eviction eller en `kubectl delete pod`. Du får også en ved hver `helm upgrade` som ruller Deployment-en. Hver gang mister du:

- **Videresendingskøen.** Hver måling bufret mens megleren var nede, er borte, og ingenting på Gateway-siden vet at den mangler.
- **En pushet enhetsfil.** Relayen starter fra chartets `devices` igjen uten klager. Det varer til Gateway pusher igjen eller megleren spiller av en beholdt push. Det er nøyaktig feilen PVC-en er der for å hindre, og å slå den av velger deg tilbake til den.
- **OPC UA-klientsertifikatet og tillitslageret.** Hver sikret server må stole på det nye sertifikatet, og operatøren må godkjenne hver servers sertifikat på nytt.

En ubegrenset kø (`queueMaxBytes: 0`; standarden er 64 MiB) fyller taket i et langt nok brudd. Det får poden evictet og mister alle tre på en gang. Det er fortsatt bedre enn å fylle nodens disk under alt annet på den. Installasjonsmerknadene skriver ut en advarsel når persistens er av. Det passer for en prøve. For en relay hvis målinger betyr noe, gi den PVC-en.

### Fra EmberNET App Store

Butikken lister relayen som HotLoop Relay, én per node. En butikkutrulling gir chartet tre ting. De er visningsnavnet (utgivelsesnavnet), en nodevelger og tenant-etikettene. Butikken har intet skjema å be om noe annet med. Relayen kan ikke kjøre uten en megler og en Sparkplug-gruppe. Så en butikkutrulling av relayen stopper ved rendringen. Feilen i helm-install-jobbens logg navngir det som mangler og skriver ut den nøyaktige kommandoen for å rette det.

Chartet har ingen standardmegler, fordi ingen megler er riktig for alles anlegg. En relay pekt mot en oppdiktet adresse ville sett utrullet ut mens den ikke videresender noe. Relayen kan heller ikke vente på en pushet enhetsfil. En push kommer over meglertilkoblingen den ikke har ennå.

Løsningen er å legge de to verdiene inn i det butikken skrev, så prøver installasjonen på nytt av seg selv:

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

Når den er oppe, vises den i Running Apps under navnet butikken ga. Den har HotLoop-ikonet, er avgrenset til tenanten som rullet den ut, og har ingen LAUNCH-knapp. Chartet merker den `embernet.ai/gui-type: none`. `/healthz` og `/status` er for en probe og en operatørs curl, ikke en side i en iframe.

Relayen og Gateway deler et versjonsnummer. En utgivelse starter ikke med mindre begge chartene bærer tagens versjon. Relays Quadlet-enhet må også følge `:stable`. Så relayen får en ny versjon ved hver utgivelse, enten dens egen kode endret seg eller ikke. Du får ett nummer å spørre om, og intet relay-chart som peker på et relay-image ingen pushet.
