---
title: "Nettverksoppdagelse"
description: "HotLoop lytter med mDNS, SSDP og DHCP og viser hva som er på anleggsnettverket, og sender ingenting med mindre du oppgir et nettverk å sondere."
---

Enheten noen koblet til og glemte, er den som biter deg klokka tre om natten. HotLoop lytter på anleggsnettverket og forteller deg hva som er på det:

* ESPHome-noden ute på tunet.
* Shellyen på kompressoren.
* OPC UA-serveren på linje 3.
* UPnP-boksen ingen husker.
* Det som nettopp ba om en adresse.

Hver og en dukker opp under Devices, Discovered, under enhetene som meldte seg selv over MQTT ([MQTT discovery](/nb/iot/mqtt-discovery/)). Den kommer med hva den er og hvordan HotLoop snakker med den.

Så avgjør et menneske. Ingenting som høres på nettverket, legges noen gang til av seg selv, og ingenting armeres noen gang.

## Lytt, ikke skann: HotLoop sender ingenting før du lister et nettverk

På et OT-nettverk leser du, du skanner ikke. Et portsveip har veltet mer enn én PLS som svarte på en pakke den aldri forventet. «Det er bare oppdagelse» er ingen trøst klokka tre om natten. Så som standard sender HotLoop ingenting i det hele tatt:

* **mDNS** (på): enheter kunngjør tjenestene sine når de starter. Hvert svar på noens spørsmål sendes som multicast til hele segmentet. En telefon som åpner en app eller en laptop som leter etter en skriver, spør, og HotLoop overhører det.
* **SSDP** (på): UPnP-enheter sender `NOTIFY ssdp:alive` som multicast når de kommer med og hvert par minutter etter det. HotLoop overhører også de.
* **DHCP** (av, se nedenfor): en enhet som kommer inn på nettverket, kringkaster en forespørsel om en adresse. Forespørselen bærer MAC-adressen og som regel navnet.

Å spørre er **probing**. Driftsoppsettet slår det på per nettverk, og en knapp gjør det aldri:

| Variabel | Standard | <span class="sr-only">Detaljer</span> |
|---|---|---|
| `HOTLOOP_NETDISC_MDNS` | `true` | lytt etter mDNS |
| `HOTLOOP_NETDISC_SSDP` | `true` | lytt etter SSDP |
| `HOTLOOP_NETDISC_DHCP` | `false` | lytt etter DHCP-forespørsler på UDP 67 |
| `HOTLOOP_NETDISC_PROBE_NETWORKS` | tom | nettverkene sondering er på for, som CIDR-er: `10.20.0.0/24,192.168.7.0/24` |
| `HOTLOOP_NETDISC_PROBE_INTERVAL` | `15m` | hvor ofte en sondering kjører der |

På et listet nettverk gjør en probe fire ting:

* Den sender et mDNS-spørsmål for hver tjenestetype, også typene HotLoop har et navn på.
* Den spør på nytt om hver type som dukket opp.
* Den sender ett SSDP `M-SEARCH`.
* Den leser hver UPnP-enhets beskrivelse (navn, produsent og modell) fra enheten.

På alle andre nettverk sender den ingenting, og Probe now-knappen avvises der ingenting er listet. List nettverkene du mener. Et /8 er 16 millioner adresser, og HotLoop vil spørre på det hvis du ber den om det.

## Hva den kan snakke med

| Hørt | Det er | Når du godtar den |
|---|---|---|
| mDNS `_opcua-tcp._tcp` | en OPC UA-server (OPC 10000-12 vedlegg C: endepunktet er SRV-ens adresse og port pluss TXT-ens `path`) | lager en OPC UA-enhet på det endepunktet, anonym og usikret til å begynne med, uten tags. Bla gjennom den med Discover tags og sett sikkerheten før den bærer noe som betyr noe |
| mDNS `_shelly._tcp`, eller `_http._tcp` med `gen` | en Shelly, Gen2 eller nyere (TXT-ens `gen`, `app` og `ver`) | lager en HTTP-enhet som leser `http://<it>/rpc/Shelly.GetStatus`, Shellys eget statuskall, skrivebeskyttet, uten tags. Discover tags lister hver verdi. En Shelly med innlogging på vil ha digest-autentisering, som HTTP-driveren ikke støtter |
| mDNS `_esphomelib._tcp` | en ESPHome-node (TXT-en: `friendly_name`, `version`, `mac`, `platform`, `board`, `network`) | registrerer den som kjent og lager ingenting. HotLoop leser ESPHome over MQTT: gi noden en `mqtt:`-blokk som peker mot HotLoops broker, så melder den seg selv, og kortet sier det (samsvar på MAC) |
| mDNS `_mqtt._tcp` | en MQTT-broker | registrerer den. Legg den til under Settings, MQTT for å høre hva som melder seg på den |
| mDNS `_http._tcp`, alt annet | en nettside, eller en tjeneste HotLoop ikke har ord for | registrerer den |
| SSDP | en UPnP-enhet, etter uuid: enhetstyper, `SERVER` og, med sondering på, beskrivelsen | registrerer den |
| DHCP | en enhet som ber om en adresse: MAC, vertsnavn, leverandørklasse | registrerer den |
| et UDP-søk på 48899 (probing på) | en seriell server: en USR IoT USR-W610 (nøkkelord `www.usr.cn`, svarer med IP, MAC, MID og versjon, fra Search in LAN i USR-W610-manualen) eller en Hi-Flying-modul som Elfin EW11 (`HF-A11ASSISTHREAD`, svarer `ip,mac,model`, slik andre prosjekters oppdagelse bruker den) | registrerer den og lager ingen enhet: HotLoop kan ikke vite hva som er koblet til adapterets serielle linje. Kortet sier hvordan du legger til enheten (protokoll `serialdef`, adresse `tcp://` eller `rfc2217://` og definisjonen av utstyret, se [Serielle og tekstbaserte enheter](/nb/iot/serial-protocols/)) |

«Registrerer den» er fortsatt verdt et klikk. På et anleggsnettverk bør hver boks være en noen kjenner til. Et godtatt funn er en beslutning med et navn og et tidspunkt på. Den neste ukjente tingen skiller seg ut.

Et kort sier fra når to funn er samme boks. Et eksempel er en ESPHome-nodes mDNS-MAC og MQTT-kunngjøringen. Et annet er en DHCP-forespørsel og en mDNS-vert på samme adresse.

Å godta armerer ingenting. En enhet som godtakelsen lager, har ingen tagger før noen velger dem. Hvert punkt på den er skrivebeskyttet til noen armerer det i tagredigereren. Armering går gjennom de samme Safe writes som alt annet. Adressen i forslaget kom fra enhetens egen kunngjøring. Godta-dialogen viser den, så du kan sjekke at det er boksen du tror det er.

**Ignore** skjuler et funn og holder det skjult når det høres igjen. **Un-ignore** henter det tilbake.

## Hver pakke er ubetrodd, så hver streng renses

Alle som kan legge en pakke på segmentet, kan påstå å være hva som helst. Så HotLoop behandler alt som ubetrodd:

* Hver streng kuttes og fjernes for kontrolltegn. Skjermen legger den på siden som tekst, aldri HTML.
* En UPnP-beskrivelse leses bare fra adressen kunngjøringen kom fra. Den leses bare på et probenettverk, aldri gjennom en omdirigering, og aldri mer enn 64 KiB. En forfalsket `NOTIFY` som peker `LOCATION` mot en PLS-ers nettside, eller mot HotLoop selv, får ingenting hentet.
* Hver lytter tar 500 datagrammer i sekundet og dropper og teller resten.
* Registeret holder 1,024 funn. Nye utover det droppes og telles til noen tar seg av noen, og skjermen sier det.
* Et spørsmål på ledningen er noens spørsmål, ikke en kunngjøring. De kjente svarene det bærer, er spørrerens antakelser, og det gjøres ingenting ut av dem.

## HotLoop må sitte på anleggssegmentet for å høre noe

Multicast og kringkasting krysser ikke en ruter, en NAT eller et containernettverk. HotLoop hører segmentet den står på, og ingenting annet:

* **En boks på anleggsnettverket** (binærfilen, eller Podman med `--network host`) hører alt.
* **Kubernetes med et pod-nettverk** hører ingenting fra anlegget. Discovered-skjermen viser grensesnittene den lytter på, og slik finner du det ut. Gi poden `hostNetwork: true`, eller et andre grensesnitt på anleggssegmentet, så hører den anlegget. Det andre grensesnittet er Multus med macvlan. Chartet gjør ingen av delene for deg. Å sette en pod på vertens nettverk er en beslutning om noden og ikke en standard.

mDNS (5353) og SSDP (1900) er vanlige porter over 1024, så de trenger ingen privilegier. HotLoop deler dem med det som allerede holder dem, også en avahi-daemon på verten.

## DHCP trenger to ting en container ikke får som standard

DHCP-lytting er mulig, og den er av som standard fordi den trenger to ting:

1. **Anleggets kringkastinger.** En DHCP-forespørsel går til 255.255.255.255, så HotLoop må være på segmentet. Det betyr vertsnettverk eller et grensesnitt på det, som ovenfor.
2. **UDP-port 67**, som er under 1024. HotLoops image kjører som uid 65532. Enten gi binærfilen `CAP_NET_BIND_SERVICE` med `setcap cap_net_bind_service=+ep /hotloop`. Eller sett vertens `net.ipv4.ip_unprivileged_port_start` til 67 eller lavere. I Kubernetes gjør det ikke capabilityen virksom av seg selv å legge `NET_BIND_SERVICE` til en ikke-root-containers capabilities. Fil-capabilityen eller sysctl-en gjør det.

HotLoop trenger aldri en rå socket eller en privilegert container. En vanlig UDP-socket på port 67 mottar kringkastingene. Den svarer aldri, tilbyr aldri en adresse og sender aldri en byte. Den deler porten, så en DHCP-server på samme vert som også deler den, fortsetter å virke. En server som holder porten for seg selv, får HotLoops lytter til å feile. Skjermen sier hvorfor, og serveren røres ikke.

DHCP-lytting kan ikke se fornyelser, som går unicast til serveren. HotLoop hører en enhet når den kommer med, og ikke hver time etter det.

## Flere replikaer deler én lytter

Bare replikaen som holder nettverksoppdagelseslåsen, lytter og prober. De andre prøver igjen hvert 30. sekund, så én tar over hvis innehaveren forsvinner. To som prober, ville spurt hver enhet to ganger.

## Sikkerhetskopier beholder hvem som godtok eller ignorerte hva

`net_finds` og `net_finds_adapters` er med i hver sikkerhetskopi, og seriellserverne har en tabell for seg. Begge holder det som ble hørt, og hvem som godtok eller ignorerte hva. Beslutningene er den delen nettverket aldri sier igjen.

## Oppdagelse har kjørt på ekte nettverk mot ekte kunngjørere

Oppdagelse har kjørt på ekte nettverk mot ekte kunngjørere. Kunngjørerne var ESPHome-, Shelly- og OPC UA-noder, en UPnP-medieserver og DHCP-klienter. Den har også kjørt på bare metal, 2026-11-17.
