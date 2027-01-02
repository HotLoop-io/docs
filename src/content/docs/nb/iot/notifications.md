---
title: "Alarmvarsler"
description: "Send alarmer til ntfy, Gotify, Discord, webhooks og e-post, og kvitter for dem fra telefonen med en signert lenke som bare virker én gang."
---

Ingen ser på en skjerm klokka 03:00, så HotLoop ringer opp personen som kan handle. Når en alarm **utløses**, sender den et varsel gjennom hver aktivert kanal der alarmen når prioritetsgulvet. Alarmoppringing har fulgt med siden 4.10.0 og er på i Helm-chartet siden 4.23.6 (`HOTLOOP_NOTIFY_ENABLED`). Den sender ingenting før du gir en kanal målet sitt. En utrulling uten noen å ringe, har ingenting å konfigurere.

## Hvorfor bare «raised» ringer en telefon

Alarmmotoren utløses ved hver ISA-18.2-overgang: raised, cleared, acked, shelved og unshelved. Denne pakken lytter til alle og handler på nøyaktig én. En oppringing ved hver overgang ville fått en operatørs telefon til å surre når de kvitterer sin egen alarm. Den ville surret igjen når alarmen går tilbake og når noen setter den på vent. Det lærer folk å sveipe bort oppringinger uleste, slik en skranglende alarm lærer dem å ignorere alarmer. Raised er den ene hendelsen som trenger et menneske som ikke er ved en skjerm. Så den er den eneste som ringer.

Den ene andre oppringingen er en eskalering. Ingen kvitterte alarmen, og policyen sier at neste person skal få beskjed, så den samme alarmen når noen andre. Se «Eskalering».

Ett tilfelle som ligner en unshelve, er egentlig en raise. Hvis tilstanden kommer opp mens en alarm er på vent, har ingen fått beskjed. Når ventingen slutter, ved tidsavbrudd eller for hånd, registrerer motoren unshelve og så en raise. Raisen ringer. En alarm som var i alarm da den ble satt på vent, og fortsatt er, kommer tilbake ukvittert uten en andre oppringing. Den ringte første gang.

## Seks kanaler som ringer en telefon uten leverandør-SDK og uten betalt konto

Seks kanaler følger med, og det er hele listen. Se «Notifications» i [HotLoop roadmap](/nb/roadmap/) for hva vi ikke gjør og hvorfor. Ingen trenger leverandør-SDK eller betalt konto. Skyintegrasjoner er valgfrie utgående tilkoblinger en operatør konfigurerer, og appen trenger aldri en for å kjøre.

- **ntfy**: en push til en telefon med en **Acknowledge**-knapp som kvitterer alarmen rett tilbake i HotLoop. Den er gratis, og serveren kan kjøre på anleggsnettverket uten internett i det hele tatt. Se «Sett opp ntfy-pusher med en Acknowledge-knapp».
- **Gotify**: en gratis, selvdrevet push som virker uten internett. Den har ingen knapper og ingen iPhone-app, så den ringer og tar ikke imot svar. Se «Sett opp Gotify-pusher på et anlegg uten internett».
- **Tekstmelding**: en SMS gjennom EmberNET-telefonsystemet ditt (Rung). Hvert nummer du lister, får én kort tekst med alarmens prioritet, navn, melding og kilde. Den har ingen knapper, så den bare ringer. Se «Send alarmtekster gjennom telefonsystemet du allerede driver».
- **Discord-webhook**: en embed i en Discord-kanal, farget etter prioritet, med tag, verdi, grense, område og linje. Lim inn en URL, så virker den, og Critical-alarmer kan pinge en rolle. Den har ingen knapper. Se «Discord ringer en kanal og tar imot Acknowledge- og Shelve-trykk».
- **Discord-bot**: den samme meldingen med **Acknowledge**- og **Shelve**-knapper som virker på alarmen og registrerer hvem som trykket dem. Trykkene kommer tilbake over en tilkobling HotLoop åpner til Discord, så anlegget trenger ingen offentlig adresse. Se «Discord ringer en kanal og tar imot Acknowledge- og Shelve-trykk».
- **Webhook**: en POST av HotLoops egen JSON-kropp til en konfigurert URL. Feltene er `alarmId`, `name`, `priority`, `priorityLabel`, `message`, `deviceId`, `tagName`, `raisedAt` og `event`. `event` er `raised`, eller `escalated` for en eskalering. Den virker med alt som tar JSON-en du sender, som ditt eget skript bak en liten HTTP-lytter, Node-RED, eller en «catch any webhook»-trigger i et arbeidsflytverktøy. Pekt mot et ntfy-emne ringer den med den rå JSON-en som tekst, så bruk ntfy-kanalen i stedet. En oppsummering (se «Hastighetsgrenser og oppsummeringer») har `event` `summary` og en `alarms`-liste som navngir hver alarm i den.

Webhooken passer ikke tjenester som vil ha kroppen i sin egen form. Discord svarer 400 fordi det ikke finnes `content` eller `embeds`. Slack, Teams og Google Chat vil ha sitt eget tekstfelt. Pushover vil ha feltene `token`, `user` og `message`, og PagerDuty sitt Events API vil ha en `routing_key`, en `event_action` og en `payload`. For Discord, bruk Discord-kanalene, som bygger kroppen Discord forventer.

- **E-post over SMTP**: sendt gjennom releet du allerede driver, enten en bedriftsmailserver, en leverandørs SMTP-endepunkt eller et selvdrevet rele. Det trenger ingen API-nøkkel og intet leverandørbibliotek, bare en ren tekstmelding HotLoop bygger selv. Mange telefoner viser e-post som en push av seg selv. Mange oppringingsverktøy godtar også en e-post-til-SMS-broadresse som kontaktmetode, så denne ene kanalen dekker det meste av «ring en telefon» uten at noe må kjøpes.

## Hvor alarmer går: Innstillinger

Hver kanal er på som standard og i hvile til den har et sted å sende. En aktivert kanal uten mål hindrer aldri HotLoop i å starte, så den venter og sier det. En admin gir hver kanal målet sitt under Settings, «Hvor alarmer og målinger går»:

- webhook-URL-en
- e-postreleet og mottakerne
- ntfy-serveren og emnet
- Gotify-serveren og tokenet
- Discord-webhook-URL-en
- Discord-botens token og kanal
- edge-utgiverens megler og Sparkplug-gruppe

Hver kanal viser hva den gjør (sender, venter på et mål, av) og hva den mangler.

- Alarmkanalene gjelder i det øyeblikket innstillingen lagres: dispatcheren bygges om på stedet, det de gamle kanalene holdt tilbake går ut først, og Discord-botens tilkobling lukkes før en ny åpnes. **Send en test** (`POST /api/notify/test`) når da kanalen som nettopp ble lagret.
- Edge-publisereren eier en køfil og en Sparkplug-node, så målet leses når HotLoop starter. Skjermen sier "Saved, applies when HotLoop restarts".
- Det som er lagret der gjelder foran chartet eller miljøet, som bare gir startverdier. En verdi som lades stå tom beholder det som er lagret; Fjern fjerner den. En hemmelighet (en webhook-URL, et ntfy-emne, et token, et passord) vises aldri igjen, bare om den er satt, og forsegles i databasen når HotLoop har en hemmelig nøkkel.
- Et mål sjekkes slik miljøet sjekkes ved oppstart, før noe lagres, og et feil mål avvises med hva som er galt (aldri verdien).
- En bryter per kanal slår den av for godt: av betyr ingen kanal, ingen sending.
- `GET /api/destinations` og `PUT /api/destinations/{kind}` er rutene; PUT krever `settings.write`. Se [HTTP-API-et](/nb/iot/api/).

## Hold webhook-URL-en ute av hver logg

For mange mottakere er URL-en passordet. Discord legger tokenet i stien (`/api/webhooks/{id}/{token}`), ntfy tar det som `?auth=`, og Google Chat som `?key=` og `?token=`. Alle som har URL-en, kan poste til kanalen din. Så når en sending feiler, navngir feilen skjemaet og verten og ingenting annet:

```
webhook request to https://discord.com failed: context deadline exceeded
webhook https://ntfy.example.com returned 401 Unauthorized
```

Den samme teksten står i loggen, i revisjonshendelsen og i `POST /api/notify/test`-svaret. Verten er nok til å se hvilken mottaker som gikk i stykker, og stien og spørringen forlater aldri prosessen. En URL som feiler valideringen ved oppstart, gjentas heller ikke i den feilen. For å se URL-en, les `HOTLOOP_NOTIFY_WEBHOOK_URL` der du satte den.

## Sett opp ntfy-pusher med en Acknowledge-knapp

[ntfy](https://ntfy.sh) er en publiser/abonner-pushserver. HotLoop publiserer hver alarm til et emne, og ntfy-appen på telefonen abonnerer på det.

1. Kjør en server, eller bruk ntfy.sh. På et anleggsnettverk, kjør din egen (`binwiederhier/ntfy`, én container) og lås den ned. Sett `auth-default-access: deny-all`, lag en bruker for HotLoop som kan skrive emnet, og én bruker per person som kan lese det. På ntfy.sh, eller en hvilken som helst server alle kan nå, **er emnenavnet passordet**, fordi alle som gjetter det, leser alarmene dine. Gjør det langt og tilfeldig.
2. Gi HotLoop et tilgangstoken (`ntfy token add hotloop`) eller et brukernavn og passord for den brukeren.
3. Sett `HOTLOOP_PUBLIC_URL` til adressen en telefon når HotLoop på, for eksempel `https://hotloop.plant.example`. Uten den kommer varselet likevel frem, men uten Acknowledge-knapp og uten trykk-for-å-åpne, fordi telefonen ikke har noe sted å sende noen av delene.
4. Konfigurer den og start på nytt:

```
HOTLOOP_NOTIFY_ENABLED=true
HOTLOOP_NOTIFY_NTFY_ENABLED=true
HOTLOOP_NOTIFY_NTFY_URL=https://ntfy.plant.example
HOTLOOP_NOTIFY_NTFY_TOPIC=boiler-house-alarms
HOTLOOP_NOTIFY_NTFY_TOKEN=tk_...
HOTLOOP_PUBLIC_URL=https://hotloop.plant.example
```

5. `POST /api/notify/test` sender et testvarsel. Det har ingen Acknowledge-knapp, fordi ingen alarm ligger bak det å kvittere.

URL-en er bare serveren. Emnet går i sin egen innstilling og aldri i URL-en. Det forteller HotLoop hvilken del som er hemmeligheten, så den holdes ute av hver feil, loggline og revisjonshendelse.

Det som kommer frem:

| <span class="sr-only">Detaljer</span> | <span class="sr-only">Detaljer</span> |
|---|---|
| Tittel | Navnet på alarmen |
| Innhold | Alarmens melding, prioriteten, hvor den kom fra (`device/tag`) og når den ble utløst |
| Prioritet | Kritisk 5 (maks: på Android kan den bryte gjennom Ikke forstyrr, hvis du tillater det), Høy 4, Middels 3, Lav 2 |
| Merker | En emoji etter alvorlighet og prioriteten som et ord, så listen på telefonen kan skannes |
| Trykk | Åpner alarmlisten i HotLoop, når `HOTLOOP_PUBLIC_URL` er satt |
| Knapp | **Kvitter**, når `HOTLOOP_PUBLIC_URL` er satt. Se "Kvitteringslenker" |

### iPhone og ntfy på et anlegg uten internett

Android virker uten internett i det hele tatt. ntfy-appen holder sin egen tilkobling til serveren din og får hver melding øyeblikkelig over anleggets Wi-Fi.

iPhoner tar ett ekstra steg. Apple slipper bare en push gjennom sine egne servere (APNs), og bare ntfy.sh kan snakke med APNs. Konfigurer en selvdrevet server med `upstream-base-url: https://ntfy.sh`. Den videresender da en pollforespørsel til ntfy.sh uten meldingsinnhold, bare «noe kom på dette emnet». ntfy.sh vekker telefonen. Telefonen henter meldingen fra serveren din. På et anlegg uten internett ser iPhoner selvdrevne ntfy-meldinger når appen åpnes. Har folkene dine iPhoner i et luftgapet anlegg? Ring gjennom e-post over et rele, eller gjennom Discord hvis anlegget kan nå det. Gotify har ingen iPhone-app i det hele tatt.

Acknowledge-knappen er en forespørsel fra telefonen til `HOTLOOP_PUBLIC_URL`. Telefonen trenger en rute til den adressen, på anleggets Wi-Fi eller gjennom VPN-en din. Det virker likt på begge plattformer.

## Sett opp Gotify-pusher på et anlegg uten internett

[Gotify](https://gotify.net) er en liten selvdrevet pushserver med en Android-app. Den trenger ikke internett og ingen konto noe sted.

1. Kjør `gotify/server` og logg inn i nettgrensesnittet.
2. Under **Apps**, opprett et program som heter HotLoop. Kopier tokenet.
3. Konfigurer det og start på nytt:

```
HOTLOOP_NOTIFY_ENABLED=true
HOTLOOP_NOTIFY_GOTIFY_ENABLED=true
HOTLOOP_NOTIFY_GOTIFY_URL=https://gotify.plant.example
HOTLOOP_NOTIFY_GOTIFY_TOKEN=A...
HOTLOOP_PUBLIC_URL=https://hotloop.plant.example
```

Tokenet går i `X-Gotify-Key`-headeren. Det går aldri i URL-en som `?token=`, der det ville havnet i hver proxys tilgangslogg.

Prioriteter kobles til det Android-appen gjør med dem. Critical 10 og High 8 er høy viktighet, med lyd og en varselboble. Medium 5 er et vanlig varsel med lyd, og Low 2 er stille. Meldingen er Markdown, med alarmens navn i fet skrift og detaljene som en liste. Alarmens egen tekst escapes, så et navn med en stjerne i leses som det navnet. Å trykke på det åpner HotLoops alarmliste når `HOTLOOP_PUBLIC_URL` er satt.

**Kvitter i HotLoop.** Gotify-varsler har ingen handlingsknapper, og vi later ikke som med en lenke som kvitterer på en vanlig GET. Lenkeforhåndsvisere og sikkerhetsskannere åpner lenker av seg selv. En robot må aldri kvittere en alarm. Gotify har også **ingen iPhone-app**.

## Send alarmtekster gjennom telefonsystemet du allerede driver

HotLoop sender en tekst gjennom Rung, telefonsystemet du allerede driver, og snakker aldri selv med en operatør. Under **Settings > Where alarms and readings go**, åpne **Text message** og skriv inn tre ting:

- **Phone system endpoint**: Rungs tekstendepunkt. På EmberNET har en pod ingen DNS for Flux-navn, så HotLoop kjører EmberNETs Flux-tunnel ved siden av appen (chartets Flux-sidecar, på som standard, startet når Store har laget utgivelsens Flux-identitet). En installasjon uten identiteten starter og kjører som alltid, uten tunnel og uten tekster.
- **Token**: tokenet Rung lagde for denne utrullingen. Det er en hemmelighet og vises aldri igjen.
- **Phone numbers**: kommaseparert, USA eller Canada, skrevet på hvilken som helst måte (`216-555-0100`, `+1 216 555 0100`).

Hver alarm på eller over kanalens prioritet (High som standard) blir én tekst til hvert nummer. Et eksempel er `Critical: Battery voltage very low, Battery at 41.20 V, below 42 V (shunt/battery_voltage)`. En tekst kuttes ved 450 tegn, og en oppsummering navngir de tre første alarmene og teller resten. Et nummer Rung avviser, holder ikke tilbake de andre. Feilen sier hvor mange som feilet og aldri hvilket nummer. Chartet tar de samme innstillingene under `notify.sms` (`url`, `token` eller `existingSecret`, `to`, `minPriority`). Miljøet tar dem som `HOTLOOP_NOTIFY_SMS_URL`, `_TOKEN`, `_TO`, `_MIN_PRIORITY` og `_ENABLED`.

## Discord ringer en kanal og tar imot Acknowledge- og Shelve-trykk

Discord kommer på to måter. Webhooken er en pager, så du limer inn en URL og alarmer lander i en kanal. Boten er en toveis som sender de samme meldingene pluss **Acknowledge**- og **Shelve**-knapper, og revisjonssporet sier hvilken person som trykket dem. Begge trenger at anlegget når Discord over internett. Det betyr utgående HTTPS til `discord.com` og, for boten, en WebSocket til `*.discord.gg`. Ingen av dem trenger at Discord når anlegget.

### Hva som kommer i Discord-kanalen

| <span class="sr-only">Detaljer</span> | <span class="sr-only">Detaljer</span> |
|---|---|
| Tekst | `[Critical] Boiler Trip`, som er det push-varselet på en telefon viser. På en kritisk alarm, et ping til den konfigurerte rollen foran |
| Tittel på innbyggingen | Den samme, med en lenke til alarmlisten i HotLoop når `HOTLOOP_PUBLIC_URL` er satt |
| Farge | Kritisk rød, høy oransje, middels gul, lav blå |
| Beskrivelse | Alarmens melding |
| Felt | Tag (`device/tag`), Verdi (avlesningen som utløste den), Grense (`hi 90`, fra definisjonen), Område / Linje (fra enheten), Utløst (i hver lesers egen tidssone) |
| Bunntekst | `HotLoop | <HOTLOOP_PLANT_NAME>`, slik at en server med flere anlegg kan skille dem (bare `HotLoop` når anleggsnavnet ikke er satt) |
| Knapper (bare bot) | Kvitter, Utsett 1 t, Åpne i HotLoop |

En flom blir en oppsummering, som på hver annen kanal. De første fem går ut. Én melding lister så resten, med et antall for de andre så antallet aldri kuttes.

Discord avviser en melding som er for lang: 2000 tegn tekst, 256 tittel, 4096 beskrivelse, 25 felt og 6000 til sammen. En avvist melding er en oppringing som aldri gikk ut. Så HotLoop kutter til den passer ved en tegngrense og markerer kuttet med `...`.

### Ingen blir pinget ved en feil

Hver melding går ut med `allowed_mentions: {"parse": []}`. Uten den pinger Discord det teksten nevner, så en alarm noen kalte «@everyone tank overflow» ville vekket hele serveren. Med den pinger ingenting i teksten noen. Det ene unntaket er rollen du konfigurerer for Critical (`..._CRITICAL_ROLE`). Den er den eneste tillatte omtalen, og bare på en Critical-alarm eller en oppsummering som har en. Et testvarsel pinger aldri. Alarmens egen tekst er også Markdown-escapet. Et navn med `*` i leses som det navnet, og en `<@&role>` i et navn vises og brukes aldri.

For at pingen skal virke, må rollen kunne nevnes. I serverens rolleinnstillinger, slå på **Allow anyone to @mention this role**. Eller gi boten tillatelsen **Mention @everyone, @here, and All Roles**.

### Discords hastighetsgrenser og utestengelser

Discord svarer «too fast» med en 429 og sier hvor lenge det skal ventes. Det gir tiden i kroppen (`retry_after`, til millisekundet) og i `X-RateLimit-Reset-After`. HotLoop venter så lenge før nytt forsøk, innenfor de vanlige tre forsøkene og 30 sekundene (se «Nye forsøk»). Når Discord sier at budsjettet er brukt før det avviser (`X-RateLimit-Remaining: 0`), venter neste sending på tilbakestillingen og trekker aldri en 429.

Discord utestenger adressen til alt som samler 10,000 avviste forespørsler (401, 403, 429) på ti minutter. Utestengelsen tar hver Discord-integrasjon på den adressen med seg. Så når Discord svarer **401, 403 eller 404**, **slår HotLoop den kanalen av** etter den ene forespørselen. Disse svarene betyr en feil eller slettet webhook, et dårlig bot-token eller en kanal boten ikke ser. HotLoop logger det én gang. Hver alarm etter det avvises uten en forespørsel og revideres som ikke sendt. Så «ble noen varslet» har fortsatt et svar. Kanalen vises i `GET /api/diagnostics` under `notify.channels`, med årsaken og tidspunktet:

```json
{"channel": "discord-webhook", "broken": true,
 "reason": "discord webhook https://discord.com returned 404 Not Found: Unknown Webhook (Discord error 10015)",
 "since": "2026-09-27T03:00:01Z"}
```

Rett innstillingen og start HotLoop på nytt. En 500 eller ikke noe svar i det hele tatt slår ingenting av, og HotLoop prøver de på nytt som for hver annen kanal.

### Sett opp Discord-webhooken

1. Åpne kanalens innstillinger i Discord (tannhjulet), så **Integrations**, **Webhooks**, **New Webhook**. Gi den navnet HotLoop og velg **Copy Webhook URL**.
2. Valgfritt: velg en rolle som skal pinges ved Critical. Slå på **Developer Mode** (User Settings, Advanced), høyreklikk så rollen i Server Settings, Roles, og velg **Copy Role ID**. Det er et tall, ikke et navn.
3. Konfigurer den og start på nytt:

```
HOTLOOP_NOTIFY_ENABLED=true
HOTLOOP_NOTIFY_DISCORD_WEBHOOK_ENABLED=true
HOTLOOP_NOTIFY_DISCORD_WEBHOOK_URL=https://discord.com/api/webhooks/1234.../AbCd...
HOTLOOP_NOTIFY_DISCORD_WEBHOOK_CRITICAL_ROLE=123456789012345678
HOTLOOP_PUBLIC_URL=https://hotloop.plant.example
```

4. `POST /api/notify/test` sender en testmelding.

**Hele URL-en er passordet.** Alle som har den, kan poste til kanalen din som webhooken. HotLoop skriver den aldri ut, så den holdes ute av loggen, hver feil, hver revisjonshendelse og hvert API-svar. En URL som feiler valideringen ved oppstart, gjentas heller ikke i den feilen. I Helm-chartet går den i en Secret. Hvis den lekker, slett webhooken i Discord og lag en ny.

En webhook kan ikke bære en knapp som gjør noe, så den har ingen Acknowledge. Tittelen lenker til alarmlisten i HotLoop. For knapper, bruk boten.

### Sett opp Discord-boten for Acknowledge- og Shelve-knapper

1. Gå til [Discords utviklerportal](https://discord.com/developers/applications), velg **New Application** og kall den HotLoop. **Application ID** på General Information-siden er det invitasjonslenken trenger.
2. På **Bot**-fanen, velg **Reset Token** og kopier det, fordi Discord viser det én gang. Det er `HOTLOOP_NOTIFY_DISCORD_BOT_TOKEN`. På samme side slår du **Public Bot** av, så bare du kan legge den til på en server, og lar alle tre **Privileged Gateway Intents** stå av. HotLoop ber Discord om ingen hendelser i det hele tatt (intents 0), og knappetrykk kommer uansett.
3. Inviter den til serveren din med det minste den trenger: View Channels, Send Messages og Embed Links (tillatelser `19456`), og ingen annen scope enn `bot`:

```
https://discord.com/oauth2/authorize?client_id=<APPLICATION ID>&scope=bot&permissions=19456
```

   Legg til **Mention @everyone, @here, and All Roles** (`permissions=150528`) når Critical-rollen ikke kan nevnes og du heller vil la det være slik. Å redigere sin egen melding etter et trykk trenger ingen tillatelse, fordi det går gjennom selve trykket.
4. Kopier kanal-id-en. Med Developer Mode på, høyreklikk kanalen og velg **Copy Channel ID**. Hvis kanalen er privat, legg botens rolle til i den.
5. Navngi rollene som kan trykke knappene. Lag en rolle, si «Alarm ack», gi den til folkene som kan kvittere fra Discord, og kopier id-en. Å sette på vent tar en alarm av listen i en time, så den har sin egen innstilling. Den kan være samme rolle eller en snevrere.
6. Konfigurer den og start på nytt:

```
HOTLOOP_NOTIFY_ENABLED=true
HOTLOOP_NOTIFY_DISCORD_BOT_ENABLED=true
HOTLOOP_NOTIFY_DISCORD_BOT_TOKEN=MTIz...
HOTLOOP_NOTIFY_DISCORD_BOT_CHANNEL=223456789012345678
HOTLOOP_NOTIFY_DISCORD_BOT_ACK_ROLES=323456789012345678
HOTLOOP_NOTIFY_DISCORD_BOT_SHELVE_ROLES=423456789012345678
HOTLOOP_NOTIFY_DISCORD_BOT_CRITICAL_ROLE=323456789012345678
HOTLOOP_PUBLIC_URL=https://hotloop.plant.example
```

7. Loggen sier `connected to the Discord Gateway; Discord buttons work`, og `GET /api/diagnostics` viser `"gateway": {"connected": true}` under `discord`-kanalen. `POST /api/notify/test` poster en testmelding uten knapper, fordi ingen alarm ligger bak den.

**Før du setter rollene, kan ingen trykke på noe.** Med `HOTLOOP_NOTIFY_DISCORD_BOT_ACK_ROLES` eller `_SHELVE_ROLES` tom, avvises hvert trykk på den knappen. Personen som trykker, får vite hvilken innstilling som er tom, og HotLoop sier det ved oppstart:

```
WARN NOBODY can acknowledge alarms from Discord, because HOTLOOP_NOTIFY_DISCORD_BOT_ACK_ROLES is empty...
```

En knapp alle på serveren kan trykke, er ingen standard å levere, fordi servere samler folk.

**Hvem som trykket.** En kvittering fra Discord registreres under `discord:<username>#<user id>`, med notatet «acknowledged from Discord by alice (1010...)». Den bruker id-en fordi et Discord-brukernavn kan endres og id-en ikke kan det. For å registrere den under HotLoop-brukeren i stedet, koble dem: `HOTLOOP_NOTIFY_DISCORD_BOT_USERS=101010101010101010=alice,202020202020202020=bob`. Koblingen navngir bare aktøren. Den sjekker ikke HotLoop-brukerens tillatelser, fordi Discord-rollen avgjør hvem som kan trykke.

**Shelve** setter på vent i `HOTLOOP_NOTIFY_DISCORD_BOT_SHELVE`, én time som standard og høyst 24 timer, som enhver shelve. Det er en fast tid og ikke en meny. Klokka 03:00 slår én knapp som gjør én kjent ting, en nedtrekksmeny. Den avviser en alarm som er tilbake til normal, siden å sette den på vent ville skjult neste utløsning. Den avviser også en som allerede er satt på vent.

Etter et trykk sier meldingen hvem som gjorde hva og når, og begge knappene blir grå. Den neste som åpner kanalen, ser at det er tatt hånd om. Et avvist trykk besvares bare til personen som trykket, med begrunnelsen. HotLoop registrerer det også i systemloggen.

### Hvordan et knappetrykk autoriseres

Et trykk bruker samme maskineri som ntfys Acknowledge-lenke (se «Kvitteringslenker»), pluss Discords eget ord om hvem som trykket:

- **Knappen er signert.** Hver knapp bærer et token signert med samme hemmelighet som kvitteringslenkene, for den handlingen, på den alarmen, utløst i det øyeblikket. Handlingen (acknowledge eller shelve) er signert inn, så én kan ikke spilles av på nytt som den andre. Discord tillater en knapp 100 tegn data og en alarm-id kan være 64, så dette er en kompakt form av samme påstand: 8 byte utløsningstid, 4 av utløp og en 96-bit HMAC. Å forfalske en betyr å gjette 96 bit, ett Discord-trykk per gjetning, fra innsiden av serveren med riktig rolle.
- **Personen har en rolle du navnga.** Discord forteller boten trykkerens roller med trykket, over botens egen autentiserte tilkobling. Alle som kan dele ut roller på serveren din, kan dele ut denne, så behandle de rollene som tillatelsen de er.
- **Forekomsten er fortsatt gjeldende.** Motoren sjekker, under sin egen lås, at alarmens gjeldende utløsning er den på knappen, så gårsdagens melding ikke kan kvittere dagens utløsning.
- **Én gang.** Den første handlingen på en forekomst fra et hvilket som helst varsel, ntfy eller Discord, registreres og hver senere avvises. Når to trykker samtidig, vinner én og den andre får beskjed.
- **Utløpende.** Etter `HOTLOOP_NOTIFY_ACK_TTL` (12 timer) slutter knappene å virke, så du handler i HotLoop i stedet.

Bot-tokenet er en legitimasjon for hele boten. HotLoop logger det aldri og legger det aldri i en feil eller et API-svar. I Helm-chartet går det i en Secret. Det samme gjelder hvert trykks eget interaksjonstoken, som Discord gir boten i femten minutter til å svare. Hvis bot-tokenet lekker, tilbakestill det i utviklerportalen.

### Discord Gateway-tilkoblingen som bærer trykkene

Trykk kommer over Discord Gateway, en WebSocket HotLoop åpner til Discord og holder åpen. Klienten er HotLoops egen, på [gorilla/websocket](https://github.com/gorilla/websocket) (v1.5.3, festet). Den var allerede i denne modulens avhengighetsgraf, og den er liten og det mest brukte WebSocket-biblioteket i Go. Vi hoppet over et Discord-bibliotek som discordgo, fordi en hel Discord-SDK er langt mer enn den ene hendelsen vi trenger. Dette prosjektet bærer ingen leverandør-SDK-er. Klienten gjør dette:

- Den identifiserer seg med intents 0, så Discord sender den ingenting annet enn trykk.
- Den sender heartbeat med intervallet Discord oppgir og svarer på en heartbeat-forespørsel med en gang. En heartbeat som ikke bekreftes, regnes som en død tilkobling.
- Den gjenopptar økten etter et brudd, en Reconnect (op 7) eller en gjenopptakbar Invalid Session (op 9). Et trykk gjort mens den koblet til på nytt, spilles av igjen og går aldri tapt. En økt som ikke kan gjenopptas, venter ett til fem sekunder og starter en ny.
- Den identifiserer seg høyst én gang hvert femte sekund. Når Discord sier at dagens øktstarter er brukt opp, venter den på tilbakestillingen.
- Den kobler til på nytt med en backoff som dobles fra ett sekund til ett minutt.
- Den stopper for godt på et avvist token eller avviste intents, slår kanalen av og viser det i `/api/diagnostics`. Den kobler aldri til på nytt for alltid.

Discord gir boten tre sekunder til å svare på et trykk. HotLoop svarer først «got it» (en utsatt oppdatering) og gjør så jobben. Det svaret hindrer også to HotLoop-replikaer i å handle begge på ett trykk. Begge mottar det, Discord tar det første svaret og avviser det andre, og den avviste replikaen stopper. Kjørt som en MCP-hjelper (`--mcp-stdio`) åpner HotLoop ingen Gateway-tilkobling i det hele tatt, og den ekte håndterer trykkene.

## Hastighetsgrenser og oppsummeringer hindrer en flom i å begrave den ene alarmen som betyr noe

Et strømbrudd eller en PLS-omstart utløser førti alarmer på ett sekund. Én sending per alarm får et Discord-webhooks IP utestengt og utløser ntfys grense per IP. Det begraver også den ene alarmen som betyr noe, under niogtredve som ikke gjør det. Så hver kanal har et budsjett, en token bucket. En byge går ut på en gang, så én til ved hver påfylling.

| Kanal | Standard salve | Deretter én hvert |
|---|---|---|
| ntfy | 10 | 5 s (under ntfy.sh egen grense på 60, så én hvert 5. s, per IP) |
| Gotify | 10 | 5 s |
| Tekstmelding | 5 | 30 s (en oppsummering erstatter en byge) |
| Webhook | 10 | 5 s |
| SMTP | 5 | 12 s |
| Discord-webhook | 5 | 2 s (Discord tillater en webhook omtrent 5 forespørsler hvert 2. s, og en kanal 30 meldinger i minuttet) |
| Discord-bot | 5 | 2 s |

Endre dem per kanal med `HOTLOOP_NOTIFY_<CHANNEL>_BURST` og `HOTLOOP_NOTIFY_<CHANNEL>_REFILL` (`WEBHOOK`, `SMTP`, `NTFY`, `GOTIFY`, `DISCORD_WEBHOOK`, `DISCORD_BOT`).

Det budsjettet tillater, går ut av seg selv, rett bort. HotLoop holder resten, og når neste sending er på tur, går alt som er holdt, ut som **én** oppsummering:

```
7 more alarms raised in the last 12 s:
- [High] Line 3 Stopped
- [Critical] Boiler Trip
...
```

Ingen alarm droppes. Oppsummeringen navngir hver, opptil 25, og teller resten («...and 13 more»). Den er like alvorlig som den verste alarmen i den. Revisjonshendelsen for den lister hver alarm-id den sto for. Den har ingen Acknowledge-knapp, fordi ingen enkeltalarm finnes for den å kvittere. Hvis bare én alarm ble holdt, går den ut som seg selv, knapp og alt. Når alarmer først holdes, slutter nye seg til batchen selv når budsjettet er tilbake. En oppsummering kommer aldri etter en alarm utløst senere enn alt i den. Ved nedstengning går det som fortsatt holdes, ut på en gang, over budsjett. Én sending for mye slår alarmer ingen hører om.

Budsjettet er per kanal, så en flom som har SMTP-releet i kø, holder ikke opp ntfy. Hver kanals gulv gjelder fortsatt. En Low-alarm havner aldri i oppsummeringen til en kanal satt til High og over.

## Nye forsøk avsluttes innen 30 sekunder og rapporterer feilen

En sending som får en 429, en 5xx eller ikke noe svar i det hele tatt (avvist, nullstilt, tidsavbrudd), prøves på nytt. Den får opptil tre forsøk, alle innen 30 sekunder fra det første. Mottakeren kan si hvor lenge det skal ventes (`Retry-After`, i sekunder eller som en dato). HotLoop venter nøyaktig så lenge. Ellers venter den ett sekund, så to. HotLoop venter ikke på en mottaker som ber om lengre enn de 30 sekundene som er igjen. Den rapporterer feilen med en gang og sier hvorfor. Etter 30 sekunder rapporteres en oppringing som ikke har gått ut, som feilet i loggen og revisjonssporet. Det slår å prøve stille i minutter mens alarmen bare står der.

Enhver annen 4xx (et feil token, et emne brukeren ikke kan skrive, en misformet forespørsel) prøves aldri på nytt. Den gir samme svar hver gang til noen retter konfigurasjonen. Discord utestenger også en IP som fortsetter å sende forespørsler den allerede har avvist.

`POST /api/notify/test` gjør nøyaktig ett forsøk per kanal. En test spør hva kanalen gjør akkurat nå, og et nytt forsøk ville fått en ustø mottaker til å se fin ut.

## Kvitteringslenker

Acknowledge-knappen på et ntfy-varsel er en forespørsel til `POST /api/notify/ack/{token}` på `HOTLOOP_PUBLIC_URL`. Personen som trykker klokka 03:00, er ikke innlogget noe sted, så **tokenet er hele autorisasjonen**. Det virker fordi tokenet er uforfalskelig, snevert, engangs og kortlevd, og HotLoop håndhever hver av de:

- **Uforfalskelig.** Tokenet er en påstand (hvilken alarm, når den ble utløst, hvilken kanal, når lenken utløper) pluss en HMAC-SHA256 av den med en serverhemmelighet. Endre én byte, eller signer med en hvilken som helst annen nøkkel, så avvises den. Hemmeligheten er `HOTLOOP_NOTIFY_ACK_SECRET` hvis du setter den (minst 32 tegn; `openssl rand -hex 32`). Ellers genererer HotLoop 32 tilfeldige byte første gang den trenger dem og beholder dem i databasen sin (`settings`-tabellen, nøkkelen `notify.ackSecret`). Lenker fortsetter å virke gjennom en omstart, og hver replika er enig. Den vises aldri på innstillingsskjermen eller i noe API-svar. Den er i databasesikkerhetskopier, som alt annet i databasen. For å holde den utenfor databasen, sett variabelen fra en Kubernetes Secret (`notify.ackSecret.existingSecret` i chartet). Å endre hemmeligheten ugyldiggjør hver lenke som allerede er sendt, som også er måten du tilbakekaller dem alle på en gang.
- **Snever.** Påstanden navngir én alarm **og øyeblikket den ble utløst**. En knapp fra gårsdagens utløsning av samme alarm kan ikke kvittere dagens, som ingen har sett ennå. Motoren sjekker, under samme lås som kvitteringen, at alarmens gjeldende utløsning er den i påstanden (`alarm.Engine.AckOccurrence`). Lenken kan kvittere og ingenting annet. Den kan ikke sette på vent, nullstille, skrive en tag eller lese noe, så en lekket lenke kan gjøre nøyaktig det å trykke på knappen ville gjort.
- **Engangs.** Den første bruken av en lenke for en forekomst registreres i databasen (`notify_ack_links`), og hver senere bruk avvises. Det gjelder selv når alarmen må kvitteres igjen uten en ny utløsning. Det skjer når en alarm settes på vent mens den fortsatt er i alarm, så tas av vent, og kommer tilbake ukvittert. Alarmens egen tilstand er ikke nok for dette, så registeret avgjør.
- **Kortlevd.** Den utløper 12 timer etter at den sendes som standard (`HOTLOOP_NOTIFY_ACK_TTL`, høyst 168h). Det er lenge nok for «jeg ser på det når jeg kommer inn» og kort nok til at et skjermbilde ikke er noen stående legitimasjon.

Et vellykket trykk er en vanlig ISA-18.2-kvittering gjennom alarmmotoren. Den revideres nøyaktig som en fra alarmskjermen, med en alarmhendelse og en systemloggføring. Aktøren er `notify:ntfy` og notatet lyder «acknowledged from the ntfy notification». ntfy sier ikke hvilken telefon som trykket knappen. Når flere deler et emne, navngir revisjonssporet telefonen og ikke personen. Discord-boten kjenner brukeren og registrerer personen (se «Discord ringer en kanal og tar imot Acknowledge- og Shelve-trykk»).

Hver avvisning besvares med hva som gikk galt. Den registreres også i systemloggen under `notify:<channel>`, eller `notify:ack-link` for et token for ødelagt til å si hvilken kanal som sendte det. En knapp som stille ikke gjorde noe, ser lik ut som en ingen trykket, så hver avvisning sier hvorfor:

| Svar | Hvorfor |
|---|---|
| 403 | Forfalsket, endret eller signert med en annen hemmelighet |
| 410 | Ekte, men utløpt |
| 409 | Allerede brukt, eller alarmen ble utløst på nytt siden, eller det er ingenting igjen å kvittere |
| 404 | Alarmen finnes ikke lenger, eller kvitteringslenker er av |

Tokenet er en legitimasjon så lenge det er gyldig. HotLoop logger det aldri, legger det aldri i en revisjonshendelse og returnerer det aldri fra noe API. Det ligger nødvendigvis i ntfy-meldingen, så alle som kan lese ntfy-emnet ditt, kan trykke på knappen. Lås ned emnet.

Endepunktet svarer med `Access-Control-Allow-Origin: *`. Det får knappen til å virke fra ntfy-nettappen også, som trykker den fra sin egen opprinnelse. Det gir ingenting bort, fordi ingenting på denne ruten leser en cookie eller en økt.

## Eskalering

Når ingen kvitterer alarmen på N minutter, får neste person den. Den første oppringingen går ut nøyaktig som den alltid har gjort, til hver kanal der alarmen når gulvet. Eskalering er det som skjer etter det, mens alarmen fortsatt står ukvittert. En oppringing som gikk til en telefon ingen holdt, er feilen dette finnes for. Klokka 03:00 sover den som har vakt, og alarmen venter ikke på dem.

Du setter det opp i **Settings, Alarm escalation**, eller over API-et (`GET` og `PUT /api/notify/escalation`). Det er bare for admin, fordi det holder folks ntfy-emner og avgjør hvem som blir vekket. HotLoop leser kanalene fra miljøet når den starter. Policyen er data du redigerer, og den trer i kraft når du lagrer. Den bruker kanalene utrullingen allerede har konfigurert, som er de fire pushkanalene pluss webhooken og e-posten.

### Policyen

| Felt | <span class="sr-only">Detaljer</span> |
|---|---|
| `enabled` | Av til du slår den på. En avslått policy eskalerer ingenting |
| `minPriority` | Den minst alvorlige alarmen som eskalerer: `critical`, `high`, `medium` eller `low`. Standard `high`. En Middels-alarm som har stått i en time er en arbeidsordre, ikke en telefon klokken 03:00 |
| `contacts` | Menneskene. Hver har et `name`, og et `ntfyTopic`, `emails`, eller begge. Opptil 50 |
| `steps` | Opptil 10. Hvert har `afterMinutes` (1 til 1440) og hvem som skal varsles: `contacts` etter navn, `channels` etter navn, eller begge |
| `repeatEveryMinutes`, `repeatTimes` | Etter siste trinn, send det igjen så ofte, så mange ganger til (høyst 20). Begge null for ingen gjentakelse |

En **person** får et eget varsel. Deres `ntfyTopic` er et emne på ntfy-serveren dette HotLoop allerede publiserer til, med samme innlogging. Telefonen deres abonnerer på et emne som bare er deres. Deres `emails` går gjennom SMTP-releet HotLoop allerede har. En person med et emne trenger at ntfy er konfigurert, og en med en adresse trenger at e-post er konfigurert. HotLoop avviser policyen og sier det når en av dem mangler. På en server alle kan nå, er et emne et passord, så gjør det langt og tilfeldig. API-et viser emner for admins og ingen andre. De vises aldri i loggboken, systemloggen eller en feil.

En **kanal** i et steg er en av utrullingens egne (`ntfy`, `gotify`, `smtp`, `webhook`, `discord-webhook`, `discord`). Den når den som er på den. Eksempler er den delte Discord-kanalen, en Gotify-app et mannskap deler, eller en webhook inn i noe som ringer. HotLoop avviser policyen når et steg navngir en kanal den ikke har konfigurert. Svaret lister de den har.

### Når hvert eskaleringssteg går ut

Et steg forfaller `afterMinutes` etter det før det. Det første steget forfaller `afterMinutes` etter at alarmen ble utløst. Det er en sum fra utløsningen og ikke fra da den siste sendingen ble ferdig. Et tregt rele eller en omstart strekker aldri tidsplanen du skrev. Med steg på 5 og 10 og en gjentakelse på 15 minutter, to ganger:

```
 0 min  alarm raised: the first page, as always
 5 min  step 1
15 min  step 2
30 min  step 2 again (repeat 1)
45 min  step 2 again (repeat 2), and that is the last
```

### Hva som stopper en eskalering

Kjeden dekker én forekomst av én alarm. Den stopper, med en rad som sier hvorfor, når noe av dette skjer:

- **Noen kvitterer den.** Fra hvor som helst: alarmskjermen, Acknowledge-knappen på ntfy eller Discord, API-et eller en automatisering. De ender alle i alarmmotoren, og før hvert steg går ut, spør eskalatoren motoren om denne forekomsten fortsatt er ukvittert. En hook som kommer sent, kan ikke ringe en alarm noen allerede har besvart.
- **Den går tilbake til normal.** Alarmen blir stående på alarmlisten til noen kvitterer den, og ingen vekkes for noe som rettet seg selv. Det valget tok vi, og du endrer gulvet eller stegene for et annet.
- **Den settes på vent.**
- **Den utløses igjen.** Det er en ny forekomst med sin egen kjede, talt fra sin egen utløsning, så gårsdagens kjede aldri ringer for dagens alarm.

En alarm noen besvarer før steg 1 forfaller, etterlater ingen spor i eskaleringssporet. Det betyr at systemet virker.

### Hvordan en eskalering ser ut på telefonen

En eskalering er alarmens eget varsel med tittelen endret og en linje lagt til:

```
NOT ACKNOWLEDGED 15 min: Boiler Trip
Nobody has acknowledged this alarm in 15 minutes (step 2 of 4). boiler/Pressure hi 90 (now 95)
```

Den beholder alarmens prioritet, så en Critical er fortsatt maks prioritet på Android. På ntfy og Discord bærer den den samme signerte Acknowledge-knappen som den første oppringingen (se «Kvitteringslenker»). Personen den vekker, kvitterer derfra de fikk beskjed. Gotify og e-post har ingen knapp. En webhook får HotLoops vanlige JSON med `event` satt til `escalated`.

En delt kanal tempos som enhver annen (se «Hastighetsgrenser og oppsummeringer»). Et strømfall som etterlater førti alarmer ukvittert, eskalerer som én oppsummering, «40 alarms nobody has acknowledged». Det blir aldri førti oppringinger og en utestengelse. En persons eget varsel er en egen sending.

### Revisjonssporet for hver eskalering

Hver eskalering er en rad i alarmens eget spor, som er det [loggboken](/nb/iot/logbook/) leser. Den dukker opp der uten ekstra oppsett, ført under alarmen med aktøren `escalation`:

```
alarm Boiler Trip escalated: boiler/Pressure hi 90 (now 95) (note: step 1 of 2: nobody acknowledged it in 5 min; notified Ana (email), Ana (ntfy))
alarm Boiler Trip escalation-ended: boiler/Pressure hi 90 (now 95) (note: escalation stopped after 1 sent: acknowledged by notify:ntfy)
```

`GET /api/alarms/events` og loggbokens `alarm`-type bærer de samme radene som typene `escalated` og `escalation-ended`. Et steg som ikke nådde noen, sier det med store bokstaver (`NOBODY WAS REACHED`) med hver feil etter det. Kjeden fortsetter til neste steg likevel. Ett dødt rele stopper aldri oppringingen som går ut en annen vei. Å lagre policyen står i systemloggen uten emnene.

### Eskalering overlever en omstart

Kjedene lever i minnet, og en omstart klokka 03:00 midt i en må ikke miste den. Når HotLoop starter, ser den på hver alarm som fortsatt er ukvittert. Den leser hvor mange steg revisjonsradene sier gikk ut for den forekomsten. Den fortsetter derfra, så den aldri sender steg 1 igjen og aldri hopper over steg 2. Et steg som forfalt mens HotLoop var nede, går ut i løpet av de første sekundene etter at den er tilbake. Et steg under arbeid da prosessen ble drept, kan gå ut to ganger. Det er riktig vei å ta feil for en alarm.

En lagret policy gjelder alarmer utløst etter at du lagrer den. En omstart plukker opp hver alarm som fortsatt er ukvittert, uansett når den ble utløst.

Gateway kjører eskalering. En `--mcp-stdio`-hjelper gjør det ikke, så to prosesser eskalerer aldri én alarm.

## E-post over SMTP oppgraderer til TLS av seg selv

Kanalen oppgraderer til TLS gjennom STARTTLS automatisk når releet annonserer utvidelsen, uansett hva innstillingene nedenfor sier. Gos eget e-postbibliotek nekter å sende brukernavn og passord over en tilkobling som ikke allerede er TLS. Det nekter også en server som bokstavelig heter `localhost`. I praksis hver ekte leverandør som krever autentisering, krever STARTTLS på port 587 eller implisitt TLS på 465 (se nedenfor). Det omfatter Gmail, SendGrid, Mailgun og en nettleverandørs rele. Et rele uten autentisering på et isolert nettverk kan hoppe over STARTTLS, og denne kanalen krever det ikke der.

`HOTLOOP_NOTIFY_SMTP_TLS` slår ikke oppgraderingen på. Den gjør *fraværet* av oppgraderingen til en hard feil. Med den satt og ingen STARTTLS annonsert, avviser `Send` før den forsøker `AUTH`. HotLoop autentiserer aldri i klartekst mot et rele som tilfeldigvis svarer som `localhost`. `HOTLOOP_NOTIFY_SMTP_TLS_SKIP_VERIFY` hopper over sertifikatverifisering på oppgraderingen, for et rele med et selvsignert sertifikat. `HOTLOOP_EDGE_PUBLISH_TLS_SKIP_VERIFY` og `HOTLOOP_FLEET_TLS_SKIP_VERIFY` gjør det samme for sine egne MQTT-tilkoblinger.

### Implisitt TLS, port 465

Et rele på port 465 forventer TLS fra første byte (RFC 8314), uten klartekstinnledning og uten oppgradering. HotLoop pleide å gjøre bare oppgraderingen. På 465 snakket den klartekst til et rele som ventet på et TLS-håndtrykk, og sendingen døde. Nå er **port 465 implisitt TLS** og hver annen port er STARTTLS som før, uten noen innstilling å røre:

```
HOTLOOP_NOTIFY_SMTP_PORT=465
```

Et rele som gjør implisitt TLS på en egen port, eller snakker STARTTLS på 465, tar `HOTLOOP_NOTIFY_SMTP_IMPLICIT_TLS`. Sett `true` eller `false` der, så vinner den over porten. I Helm-chartet setter du den under `extraEnv`. Alt annet er det samme på begge. Brukernavnet og passordet går over den krypterte tilkoblingen. `HOTLOOP_NOTIFY_SMTP_TLS` er oppfylt av den, så det er ingenting å kreve. `HOTLOOP_NOTIFY_SMTP_TLS_SKIP_VERIFY` hopper over sertifikatsjekken på håndtrykket, og releets sertifikat sjekkes med mindre du slår det av. Planlagte rapporter bruker de samme releinnstillingene og den samme regelen.

Hvis håndtrykket feiler, sier feilen det og navngir `HOTLOOP_NOTIFY_SMTP_IMPLICIT_TLS=false`. Et rele som starter i klartekst, trenger den innstillingen.

Bevist mot et ekte SMTP-serverbibliotek med en TLS-only-lytter. Også bevist mot Mailpit kjørt med `--smtp-require-tls`, den festede labversjonen v1.31.2. Ikke verifisert mot en kommersiell leverandørs 465-endepunkt.

## Alarm-e-post og planlagte rapporter deler én SMTP-kodesti

Siden 4.14.0 sender alarmkanalen gjennom én delt e-postfunksjon. Den sender én melding, med valgfrie vedlegg, til en liste av mottakere. Planlagte rapporter (se [Scheduled reports](/nb/gateway/reports/)) sender CSV- og HTML-filene sine gjennom samme funksjon. De bruker de samme releinnstillingene (`HOTLOOP_NOTIFY_SMTP_HOST`, `_PORT`, `_USERNAME`, `_PASSWORD`, `_FROM`, `_TLS`, `_TLS_SKIP_VERIFY`). Ett sted kobler til, oppgraderer med STARTTLS, autentiserer og avgjør hva en header kan inneholde. Bare releet er delt. `HOTLOOP_NOTIFY_ENABLED`, `HOTLOOP_NOTIFY_SMTP_ENABLED` og `HOTLOOP_NOTIFY_SMTP_TO` handler om alarmer, og et rele konfigurert for rapporter slår ikke alarmkanalen på.

To oppførsler i alarm-e-posten endret seg, begge i retning av sikkerhet. HotLoop validerer avsenderen og hver mottaker som vanlige adresser før den kobler til noe. En misformet pleide å feile ved releet. Et emne med ikke-ASCII-tegn sendes som et RFC 2047-kodet ord og ikke lenger som rå UTF-8. Et alarmnavn med et kontrolltegn flates ut til mellomrom og avvises aldri. En oppringing må gå ut uansett hva en alarm heter.

## Prioritetsgulv lar hver kanal følge et ulikt sett alarmer

Hver kanal har sin egen `MinPriority`. Det er den minst alvorlige prioriteten kanalen fortsatt utløses for. Alarmprioritet går fra 1 (Critical, mest alvorlig) til 4 (Low), så «High og over» er `MinPriority = 2`. En alarm når en kanals gulv når dens eget prioritetsnummer er mindre enn eller lik gulvet. En webhook satt til bare Critical og et SMTP-rele satt til Medium og over følger den samme alarmmotoren. De utløses for ulike sett alarmer, og ingenting får dem til å være enige.

## Hva alarmoppringing overlater til deg

**Kanaler lagret i Settings gjelder med en gang.** En admin som lagrer et mål under Settings, bygger alarmkanalene om på stedet. Neste alarm bruker det nye målet uten omstart. `HOTLOOP_NOTIFY_*` sår de kanalene ved oppstart, og det som er lagret i Settings, vinner. Å endre en miljøvariabel trenger fortsatt en omstart. Å slå varsler på etter en oppstart med `HOTLOOP_NOTIFY_ENABLED` false trenger også en omstart. HotLoop bygger dispatcheren bare når varsler var på ved oppstart. Edge-utgiverens mål gjelder ved omstart, fordi den eier en køfil og en Sparkplug-node. Eskaleringspolicyen er data du redigerer, og den trer i kraft når du lagrer (se «Eskalering»).

**Ingen egen tabell.** HotLoop skriver hvert varselforsøk, vellykket eller ikke, som en revisjonshendelse. Det er den samme mekanismen hver alarm og flåtehandling allerede logger gjennom. En funksjon av denne størrelsen trenger ingen dedikert `notifications`-tabell. Systemloggen svarer allerede på «ble et varsel sendt, og virket det».

**Ingen varig kø.** Nye forsøk er begrenset (tre forsøk, 30 sekunder, se «Nye forsøk») og holdte alarmer lever i minnet til oppsummeringen deres går ut. En oppringing som fortsatt feiler, logges og revideres, og dispatcheren går videre. En alarm ingen kvitterte, forblir synlig på alarmskjermen og i alarmhendelseshistorikken, enten en oppringing noen gang kom frem eller ikke. Varselet er en bekvemmelighet oppå alarmsystemet og aldri en erstatning for det.

## Konfigurasjon

| Variabel | Standard | <span class="sr-only">Detaljer</span> |
|---|---|---|
| `HOTLOOP_NOTIFY_ENABLED` | `false` | Funksjonen er av til dette er satt |
| `HOTLOOP_NOTIFY_WEBHOOK_ENABLED` | `false` | |
| `HOTLOOP_NOTIFY_WEBHOOK_URL` | n/a | Påkrevd når webhook-kanalen er aktivert. Må være `http://` eller `https://` |
| `HOTLOOP_NOTIFY_WEBHOOK_MIN_PRIORITY` | `high` | `critical`, `high`, `medium`, `low`, eller `1`-`4` |
| `HOTLOOP_NOTIFY_SMTP_ENABLED` | `false` | |
| `HOTLOOP_NOTIFY_SMTP_HOST` | n/a | Påkrevd når SMTP-kanalen er aktivert |
| `HOTLOOP_NOTIFY_SMTP_PORT` | `25` | |
| `HOTLOOP_NOTIFY_SMTP_USERNAME` / `_PASSWORD` | n/a | Valgfritt. Utelat begge for et anonymt relé |
| `HOTLOOP_NOTIFY_SMTP_FROM` | n/a | Påkrevd når SMTP-kanalen er aktivert |
| `HOTLOOP_NOTIFY_SMTP_TO` | n/a | Påkrevd når SMTP-kanalen er aktivert. Adresser adskilt med komma |
| `HOTLOOP_NOTIFY_SMTP_TLS` | `false` | Krev at reléet tilbyr STARTTLS; se "E-post over SMTP oppgraderer til TLS av seg selv" over, STARTTLS brukes automatisk når det tilbys, uansett denne innstillingen |
| `HOTLOOP_NOTIFY_SMTP_TLS_SKIP_VERIFY` | `false` | Hopp over sertifikatkontrollen ved STARTTLS-oppgraderingen, eller i håndtrykket for implisitt TLS. Valg per anlegg; sett aldri denne som standard |
| `HOTLOOP_NOTIFY_SMTP_IMPLICIT_TLS` | `true` på port 465, ellers `false` | TLS fra første byte i stedet for STARTTLS; se "Implisitt TLS, port 465". Sett den for å overstyre porten |
| `HOTLOOP_NOTIFY_SMTP_MIN_PRIORITY` | `high` | De samme verdiene som for webhooken |
| `HOTLOOP_NOTIFY_SMS_ENABLED` | `true` | Kanalen er inaktiv til den har en URL, et token og et nummer |
| `HOTLOOP_NOTIFY_SMS_URL` | ingen | Påkrevd. Telefonsystemets tekstendepunkt, `http://` eller `https://` |
| `HOTLOOP_NOTIFY_SMS_TOKEN` | ingen | Påkrevd. Bærertokenet telefonsystemet utstedte for denne utplasseringen |
| `HOTLOOP_NOTIFY_SMS_TO` | ingen | Påkrevd. Kommaseparerte telefonnumre |
| `HOTLOOP_NOTIFY_SMS_MIN_PRIORITY` | `high` | Samme verdier som for webhooken |
| `HOTLOOP_NOTIFY_NTFY_ENABLED` | `false` | |
| `HOTLOOP_NOTIFY_NTFY_URL` | none | Påkrevd. Bare serveren, `https://ntfy.example.com`, uten sti |
| `HOTLOOP_NOTIFY_NTFY_TOPIC` | none | Påkrevd. 1 til 64 bokstaver, sifre, `-` og `_`. På en offentlig server er det passordet |
| `HOTLOOP_NOTIFY_NTFY_TOKEN` | none | Et ntfy-tilgangstoken (`tk_...`), sendt som et bearer-token |
| `HOTLOOP_NOTIFY_NTFY_USERNAME` / `_PASSWORD` | none | Grunnleggende autentisering i stedet for et token. Ikke begge |
| `HOTLOOP_NOTIFY_NTFY_ACK` | `true` | Legg en Kvitter-knapp på hver alarm (trenger `HOTLOOP_PUBLIC_URL`) |
| `HOTLOOP_NOTIFY_NTFY_MIN_PRIORITY` | `high` | De samme verdiene som for webhooken |
| `HOTLOOP_NOTIFY_GOTIFY_ENABLED` | `false` | |
| `HOTLOOP_NOTIFY_GOTIFY_URL` | none | Påkrevd. `https://gotify.example.com` |
| `HOTLOOP_NOTIFY_GOTIFY_TOKEN` | none | Påkrevd. Program-tokenet Gotify ga deg for HotLoop |
| `HOTLOOP_NOTIFY_GOTIFY_MIN_PRIORITY` | `high` | De samme verdiene som for webhooken |
| `HOTLOOP_NOTIFY_DISCORD_WEBHOOK_ENABLED` | `false` | |
| `HOTLOOP_NOTIFY_DISCORD_WEBHOOK_URL` | none | Påkrevd. URL-en Kopier webhook-URL i Discord gir. Hele den er passordet |
| `HOTLOOP_NOTIFY_DISCORD_WEBHOOK_CRITICAL_ROLE` | none | En rolle-id som pinges på kritiske alarmer |
| `HOTLOOP_NOTIFY_DISCORD_WEBHOOK_MIN_PRIORITY` | `high` | De samme verdiene som for webhooken |
| `HOTLOOP_NOTIFY_DISCORD_BOT_ENABLED` | `false` | |
| `HOTLOOP_NOTIFY_DISCORD_BOT_TOKEN` | none | Påkrevd. Botens token, alene, uten `Bot ` foran |
| `HOTLOOP_NOTIFY_DISCORD_BOT_CHANNEL` | none | Påkrevd. Kanal-id-en det skal postes i |
| `HOTLOOP_NOTIFY_DISCORD_BOT_ACK_ROLES` | none | Rolle-id-er adskilt med komma hvis medlemmer kan trykke Kvitter. **Tom betyr ingen** |
| `HOTLOOP_NOTIFY_DISCORD_BOT_SHELVE_ROLES` | none | Det samme for Utsett. **Tom betyr ingen** |
| `HOTLOOP_NOTIFY_DISCORD_BOT_USERS` | none | `discordUserId=hotloopUser`, adskilt med komma: hvis handlinger registreres under deres HotLoop-navn |
| `HOTLOOP_NOTIFY_DISCORD_BOT_SHELVE` | `1h` | Hvor lenge Utsett utsetter. Høyst `24h` |
| `HOTLOOP_NOTIFY_DISCORD_BOT_CRITICAL_ROLE` | none | En rolle-id som pinges på kritiske alarmer |
| `HOTLOOP_NOTIFY_DISCORD_BOT_MIN_PRIORITY` | `high` | De samme verdiene som for webhooken |
| `HOTLOOP_NOTIFY_DISCORD_API_URL` | `https://discord.com/api/v10` | Bare for å sende botens forespørsler gjennom en proxy |
| `HOTLOOP_NOTIFY_<CHANNEL>_BURST` / `_REFILL` | per kanal | Hastighetsgrensen; se "Hastighetsgrenser og oppsummeringer". `<CHANNEL>` er `WEBHOOK`, `SMTP`, `NTFY`, `GOTIFY`, `DISCORD_WEBHOOK` eller `DISCORD_BOT` |
| `HOTLOOP_PUBLIC_URL` | none | Adressen en telefon når HotLoop på, grunnsti inkludert. Trengs for trykk for å åpne og Kvitter-knappen |
| `HOTLOOP_NOTIFY_ACK_SECRET` | generert | Signerer kvitteringslenker. Minst 32 tegn. Ikke satt: generert én gang og lagret i databasen |
| `HOTLOOP_NOTIFY_ACK_TTL` | `12h` | Hvor lenge en kvitteringslenke virker. Høyst `168h` |

I Helm-chartet ligger disse under `notify.ntfy`, `notify.gotify`, `notify.discordWebhook`, `notify.discordBot`, `notify.ackSecret`, `notify.ackTtl` og `publicUrl` på toppnivå. Tokens, passord og Discord-webhook-URL-en går i en Secret chartet styrer, eller du navngir din egen med `existingSecret`.

## API

| Rute | Tillatelse | <span class="sr-only">Detaljer</span> |
|---|---|---|
| `POST /api/notify/test` | `notify.test` | Sender et syntetisk testvarsel gjennom hver konfigurerte kanal akkurat nå |
| `POST /api/notify/ack/{token}` | ingen; tokenet er autorisasjonen | Kvitterer alarmforekomsten tokenet ble utstedt for. Se "Kvitteringslenker" |
| `GET /api/notify/escalation` | `notify.escalation` | Eskaleringspolicyen, kanalene et trinn kan navngi og kjedene som er åpne akkurat nå. Se "Eskalering" |
| `PUT /api/notify/escalation` | `notify.escalation` | Erstatter hele policyen. Avvises med årsaken hvis et trinn ikke navngir noen eller en kanal som ikke er konfigurert |
| `GET /api/diagnostics` | `status.read` | Under `notify.channels`, hver kanals stilling: om Discord har avvist den (og hvorfor, og siden når), og Discord-botens Gateway-forbindelse |

`notify.escalation` er bare for admin på samme måte, og å lese policyen trenger den også, fordi policyen holder folks ntfy-emner.

`notify.test` er bare for admin. Jokertegnet admin-rollen allerede bærer, gir den, og den mangler med vilje i operatørrollens tillatelsesliste. Å sende en ekte ekstern melding bruker den kvoten en oppringingsleverandør eller et SMTP-rele tillater. Det setter den nærmere `fleet.restart` og `fleet.config` enn en lesing. De to er også bare for admin, og begge gjør noe med omverdenen akkurat nå.

Svaret rapporterer hver kanals eget utfall og ikke ett bestått eller feilet for forespørselen:

```json
{
  "results": [
    {"channel": "webhook", "success": true},
    {"channel": "smtp", "success": false, "error": "dial smtp server mail.example.com:587: i/o timeout"}
  ]
}
```

## Det det har kjørt mot

HotLoop er kjørt mot ekte utstyr og ekte servere, og på bare metal 2026-11-17.
