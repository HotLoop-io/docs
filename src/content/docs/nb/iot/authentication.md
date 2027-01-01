---
title: "Innlogging, roller og brukere"
description: "Sett opp innlogginger, roller, tokens og brukerskjermen, og se hva en installasjon bak en betrodd proxy må oppgi for å hoppe over dem."
sidebar:
  label: "Innlogging og brukere"
---

:::note[Dekker også det som kommer]
Denne siden tar også med noen ting som er nyere enn HotLoop core 4.33.1, den siste utgivelsen. Deler av dette finnes kanskje ikke i det du har installert. [Utgivelsesnotatene](/nb/releases/) viser hva som har flyttet seg.
:::

Hver skriving i fabrikken din bør bære navnet til et menneske, og HotLoops egne innlogginger, roller og tokens gjør det slik. De har vært en del av HotLoop siden 4.4.0, og hvert produkt krever nå innlogging som standard. Før 4.4.0 var reverse proxyen til EmberNET-dashbordet og en NetworkPolicy hele perimeteret. Aktøren som ble registrert på en skriving, kom fra en header proxyen satte. Alt annet på samme segment som når porten, kan forfalske den.

En bar `helm install` eller en Podman Quadlet-enhet kommer nå opp med krav om innlogging. Å kjøre uten er fortsatt mulig, bevisst, for en installasjon som er isolert bak dashbordet: se [Å kjøre uten innlogging](#kjøre-uten-innlogging).

## Kortversjonen: hvem som kan logge inn og hva de kan gjøre

- **Lokale brukere, bcrypt-passord, sesjoner på serveren.** Det finnes ingen ekstern identitetsleverandør ennå. Se [Agenttilgang](/nb/iot/mcp/) for perimeteret med bearer-token som beskytter agentgrensesnittet, som dette ikke erstatter.
- **Tre anleggsroller, admin, operatør og viewer, og tre husholdningsroller, voksen, barn og gjest.** Admin kan alt, også administrere brukere. Operatør kan lese alt og skrive tagger, kvittere alarmer og utløse automasjoner, mens viewer kan lese alt og ingenting annet. En bruker kan også få en uttrykkelig tillatelsesliste i stedet for en rolle, for alt som er smalere. Husholdningsrollene står under [Husholdningsroller](#husholdningsroller).
- **En økt er en cookie eller et bearer-token**, det som er enklest for klienten. Nettleserens grensesnitt bruker cookien; et skript eller en annen tjeneste bruker `Authorization: Bearer <token>`.
- **Et felles panel logger folk inn med PIN eller adgangskort** og logger dem ut når ingen rører det. Hver skriving der bærer navnet til et menneske. Se [Kioskpaneler](#kioskpaneler-pin-eller-adgangskort-og-utlogging-ved-inaktivitet).
- **Økter utløper.** `HOTLOOP_AUTH_SESSION_TTL`, 12 timer som standard. Det finnes ingen «husk meg»: en økt som varer lenger enn et arbeidsskift er en økt ingen følger med på.

## Lag den første kontoen

Chartet lager én ved første installasjon og viser den én gang, i NOTES-utskriften fra `helm install`:

```
helm install hotloop ./charts/hotloop \
  --namespace hotloop --create-namespace
```

Hvis du kjører binærfilen direkte, generer en hash og sett to variabler:

```sh
hotloop hash-password
# Password: ********
# Confirm password: ********
# $2a$10$....................................................

export HOTLOOP_AUTH_ENABLED=true
export HOTLOOP_ADMIN_USER=admin
export HOTLOOP_ADMIN_PASSWORD_HASH='$2a$10$....................................................'
```

`hash-password` tar også `-password` direkte, for et skript som allerede har ett:

```sh
hotloop hash-password -password 'something-long'
```

Admin-kontoen dette lager, er en **bootstrap**, ikke en tilbakestillingsbryter. Når den finnes, gjør det ingenting å endre `HOTLOOP_ADMIN_PASSWORD_HASH` og starte på nytt. `EnsureAdminUser` oppretter bare kontoen når brukernavnet ikke finnes. Så en verdi her overskriver aldri et passord en operatør har endret i grensesnittet. Det betyr mest ved en Helm-oppgradering: Å bruke samme `values.yaml` på nytt må ikke stille tilbakestille passordet til noen.

## Roller avgjør hva hver enkelt kan gjøre

| Rolle | Kan |
|---|---|
| **admin** | Alt: `*`. Også opprette, deaktivere og slette brukere. |
| **operator** | Lese alle skjermer. Skrive tags (`POST /api/write`) og styre entiteter (`POST /api/services/...`), sette hjelpere (`helpers.write`, se [Hjelpere](/nb/iot/helpers/)), kjøre og stoppe skript (`scripts.run`, se [Skript](/nb/iot/scripts/)), bruke oppskrifter (`recipes.apply`, se [Settpunktoppskrifter](/nb/iot/recipes/)), lage en regel fra en blueprint og oppgradere den (`blueprints.apply`, se [Blueprints](/nb/iot/blueprints/)), se Glass-skjermbildene som tilbys rollen (`dashboards.read`, se [HotLoop Glass](/nb/iot/dashboards/)), lese energien som er brukt og hva den kostet (`energy.read`, se [Energi](/nb/iot/energy/); å lage en måler eller en tariff er `energy.write`, en admins oppgave), ordne om tavlen, kvittere, utsette og gjenoppta alarmer, utløse automasjoner. Kan ikke redigere *definisjonene* av enheter, tags, alarmer, automasjoner, skript, oppskrifter, blueprints eller Glass-skjermbilder, og kan ikke administrere brukere. |
| **viewer** | Lese alle skjermer. Ingenting annet. |
| **adult** | Det en operator gjør, og hvor husholdningen er (`presence.read`, `presence.report`, se [Tilstedeværelse og husholdningen](/nb/iot/presence/)). Kan ikke administrere brukere. |
| **kid** | Leser rommene, entitetene og dashbordene. Styrer lys, vifter og brytere og ingenting annet: ingen lås, dekke, ventil, klima, tall, scene eller skript, ingen rå tag-skriving, ingen loggbok, ingen brukere. Rapporterer stedet til sin egen telefon. |
| **guest** | Leser rommene og dashbordene, og styrer lys. Ingenting annet: ingen loggbok, ingen tilstedeværelse, ingen brukere. |

En bruker kan få en uttrykkelig `permissions`-liste i stedet for en rolle. Listen **erstatter** rollen helt og legger aldri til. En bruker er enten "operatørrollen" eller "akkurat disse tillatelsene". Da viser ett sted hva noen kan gjøre.

Tillatelser har formen `resource.action`, `tags.write`, `alarms.ack`, eller et ressurs-jokertegn, `tags.*`, eller det globale jokertegnet `*`. Da kan den ikke avvike fra det koden sjekker.

## Husholdningsroller

Et hjem har tre slags mennesker, og operatøren og viewer i fabrikken er ingen av dem. Forskjellen er hvilke typer entiteter en person kan styre, en avgrenset form av `values.write`:

| Tillatelse | Hva den lar en person styre |
|---|---|
| `values.write` | Alle slags entiteter og rå tag-skriving. Hver konto som fantes før husholdningsrollene, har den. |
| `values.write.<domain>` | Bare entiteter i det domenet: `values.write.light`, `values.write.fan`, `values.write.switch`. |
| `values.write.*` | Alle domener, men ikke rå tag-skriving. |

En kid har `light`, `fan` og `switch`; en guest har `light`. Et kall mot en lås, et dekke, en ventil eller et tall fra en av dem svarer `403` og navngir tillatelsen. Avslaget står i entitetens logg som alle andre.

### Kall som personen som snakket

Stemmeassistenten hører en person og handler for dem. Den logger inn som en tjenestekonto der tillatelseslisten er nøyaktig `users.actas`. Den sender kontonavnet til personen ved hvert kall:

```
Authorization: Bearer <the assistant's token>
X-HotLoop-Act-As: ben
```

Kallet er da Bens. Tillatelsene hans avgjør. Navnet hans er aktøren i skriverevisjonen og loggboken, og kilden til skrivingen er `voice`. Tjenestekontoens eget navn er bare døren og logges. Ingenting ved kontoen utvider hva Ben kan gjøre.

`users.actas` er aldri en del av en rolle, og et jokertegn holder den ikke. Så en admin-sesjon kan ikke gjøres om til noen andre med en header. Enhver annen konto som sender `X-HotLoop-Act-As`, avvises med `403`. Det samme gjelder et navn som ikke er en aktiv konto. Et kall gjøres aldri i stillhet som feil person. Gi assistentens konto ingen annen tillatelse.

## Velg et sikkerhetsnivå

En rolle sier hva en person kan gjøre i HotLoop. Et **sikkerhetsnivå** sier hvilke utstyrsskrivinger en person kan gjøre, slik Ignition gjør det. Et nivå navngis med en sti, `Authenticated/Roles/Maintenance`, og en person har en liste av dem ved siden av rollen. Sett dem i **Innstillinger, Brukere** (Rediger, Sikkerhetsnivåer), eller med `securityLevels` på `POST /api/users` og `PUT /api/users/{username}`. En `PUT` som utelater feltet, beholder nivåene personen har; en tom liste tar dem bort.

En tag kan kreve nivåer (`writeLevels` på taggen). Serveren avviser en skriving til den når personen ikke har noen av dem, uansett hvilket skjermbilde, hvilken klient eller hvilket token som gjorde den. Svaret er `403`, og det sier hvilke nivåer som trengs. Et nivå personen har, oppfyller et påkrevd nivå når det er det nivået eller ligger under det på stien. Så en som har `Authenticated/Roles/Engineer`, oppfyller en sjekk på `Authenticated/Roles`. En konto med tillatelsen `*` (admin-rollen) oppfyller hvert nivå, så ingen admin mister noe. En vedlikeholdstekniker får akkurat vedlikeholdsskrivingene.

En tag som lagres uten `writeLevels`, beholder de den har; en tom liste fjerner dem. Perspective-importen setter dem fra vaktene de gamle skjermbildene hadde ([Perspective-import](/nb/iot/perspective-import/#sikkerhetsnivåer)). Nivåene står i innloggingssvaret og i `GET /api/auth/session`, så et skjermbilde kan vise eller skjule en kontroll. Det er serveren som avviser.

## Kioskpaneler: PIN eller adgangskort, og utlogging ved inaktivitet

Et felles panel bør aldri skrive som seg selv. På din egen maskin skrev du passordet ditt én gang. En skriving går rett gjennom Safe writes og logger deg, slik den alltid har gjort. Et panel på veggen er ingens maskin. Innlogget som `panel-3` får revisjonssporet til å si "panel-3 åpnet ventilen", som ikke sier deg noe. Derfor logger et panel inn en person med en PIN eller et adgangskort. Hver skriving er den personens, og panelet logger dem ut når ingen rører det.

### Hva operatøren ser

Et panel er en fysisk skjerm: HotLoop åpnet på `/?screen=<name>` (se [HotLoop Glass](/nb/iot/dashboards/#roller-og-skjermer)). Uten noen innlogget viser det ett felt, "PIN eller adgangskort", og ingenting av fabrikken. Skriv PIN-en og trykk Enter, eller skann kortet. Panelet åpner da Glass-skjermbildet sitt med hvem som er innlogget og en **Logg ut**-knapp i hjørnet. En skriveknapp ber om bekreftelse og årsak som ellers. Skrivingen registreres på den personen.

Et panel har ikke tastatur til PIN-en, fordi nettleseren (Firefox i kioskmodus på Linux) ikke tegner noe. Derfor viser innloggingen en **PIN-blokk** nederst på skjermen så snart panelet ber om det. Blokken viser PIN-en som prikker og beholder hvert siffer. En PIN som begynner med null, er ikke den samme PIN-en uten den. Enter-tasten logger inn. En kortleser som skriver, skriver fortsatt inn i feltet. En kortverdi som ikke er sifre, har en **abc**-tast som gjør blokken om til et tastatur. En feil PIN tømmer feltet og setter blokken tilbake. Blokken kan slås av for et panel med `keys=off` i adressen; se [Skjermtastatur](/nb/iot/dashboards/#roller-og-skjermer).

Etter inaktivitetsgrensen logger panelet personen ut og går tilbake til PIN-feltet. Serveren håndhever grensen like mye som siden. Den sletter en kiosksesjon som har stått så lenge. En skriving som sendes med informasjonskapselen etterpå, avvises med `401`, så en lukket eller hengt side aldri lar noen stå innlogget. For å bruke panelet med et passord i stedet, bruk "Use a password" under feltet. Det er den vanlige innloggingen, med de vanlige 12 timene og uten inaktivitetsgrense, fordi det er noens egen innlogging.

Å røre betyr et trykk, et klikk, et tastetrykk eller en skriving. At Glass-skjermbildet oppdaterer tallene sine og at livefeeden går, teller ikke, for de kjører med eller uten at noen er der.

### Oppsett

En admin gir hver person en kode under **Innstillinger, Brukere**: **PIN eller adgangskort** på raden deres, koden to ganger, **Sett**. Eller via API-et, som er det et skript som utsteder adgangskort ville brukt:

```sh
curl -X PUT -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' \
  -d '{"code":"482913"}' https://gateway/api/users/olga/pin

# Take it away (also signs them out of every panel)
curl -X DELETE -H "Authorization: Bearer $TOKEN" https://gateway/api/users/olga/pin
```

- **En PIN er en legitimasjon.** Den lagres som en bcrypt-hash med samme kostnad som et passord. Den vises aldri i klartekst, i systemloggen eller i et svar. Brukerlisten sier bare `hasPin`. En sikkerhetskopi holder hashene på samme måte som passordene ([Sikkerhetskopier og gjenoppretting](/nb/iot/backup/)).
- **Et adgangskort er en verdi en tastaturemulerende leser skriver.** Det finnes ingen maskinvaredriver. En leser som fungerer som et tastatur, skriver nummeret på kortet inn i panelets ene felt og trykker Enter. Så et kort er en kode som en PIN. Det er det leseren skriver, 6 til 72 tegn uten mellomrom, satt på kontoen.
- **Én kode, én konto.** Panelet finner personen ut fra koden alene, fordi en kortleser ikke skriver noe brukernavn. Så å sette en kode en annen konto har, avvises.
- Koden sjekkes mot hver konto som har en, med samme bcrypt som et passord koster. En saltet hash kan ikke slås opp på verdi. Det tar et par sekunder i verste fall med titalls kontoer med kode. Det tar like lang tid enten koden er riktig eller feil.
- **En kode logger inn med rollen til kontoen.** Gi den til noen der rollen er det de skal ha på et panel. En kiosksesjon har kontoens egne tillatelser og ingenting smalere. Koden til en viewer logger inn en viewer, der gaten avviser skrivingene som alltid.
- **Å deaktivere en konto** avslutter panelsesjonene den har sammen med resten, og koden til en deaktivert konto logger ikke inn. Å ta bort koden logger kontoen ut av panelene. Passordet og sesjonen på kontoens egen maskin blir.

### Tiden før utlogging ved inaktivitet

Femten minutter som standard. Det er lenge nok til å gjennomføre et skifte av jobb med en skriveplate i hånden, eller til å gå bort til ventilen og se den bevege seg. Det er kort nok til at et panel som er igjen etter en jobb, ikke fortsatt er noens navn når neste person kommer. Det er min vurdering, ikke et tall koden eller en standard setter. Endre det under **Innstillinger, Anlegg, Kioskutlogging ved inaktivitet (sekunder)**, fra 10 sekunder til 12 timer, uten ny utrulling. Eller sett en standard med `HOTLOOP_AUTH_KIOSK_IDLE` (en varighet, `15m`). Det som er satt i innstillingene, går foran variabelen. Sesjonen avsluttes også fortsatt ved `HOTLOOP_AUTH_SESSION_TTL`, som enhver sesjon.

### Låsing etter feil passord og PIN

Et feil passord eller en feil PIN telles mot den **kontoen** det ble prøvd på. Ti feil på rad låser den kontoen i fem minutter, og ingen andres. Et riktig passord eller en riktig PIN før den tiende starter tellingen på nytt. En lås som har gått ut, gir ti nye. En låst konto avviser enhver innlogging, uansett hva som skrives, med en `429` som sier hvor lenge man må vente. En lås stopper nye innlogginger og ingenting annet. En sesjon kontoen allerede har, fortsetter, med forespørsler og livefeed. Så ti feil gjetninger fra en annen kan ikke slukke skjermen til en operatør på linja. Låsen gjelder passord- og PIN-innlogging likt. Hver lås står i systemloggen (kategori `auth`).

- **Hvor tallene kommer fra.** NIST SP 800-63B sier at en verifikator begrenser antall mislykkede forsøk på rad på én konto. Revisjon 3, avsnitt 5.2.2, og revisjon 4, avsnitt 3.2.2, setter begge høyst 100. Begge sier at en operatør kan sette det lavere, og revisjon 4 tillater også å la den som logger inn vente etter feil. Dette er den ventingen, ikke en permanent deaktivering. Ti er en tiendedel av taket til NIST, og mer enn noen skriver feil ved et uhell. Ved ti gjetninger per fem minutter tar de en million mulighetene til en sekssifret PIN omtrent 350 dager å prøve. Det er også kort nok til at en operatør som slo feil på passordet, er tilbake etter en kaffe. Seks tegn som minimum for en PIN er gulvet i revisjon 3, avsnitt 5.1.1.2, for en tildelt hemmelighet. En admin som deler ut en PIN, tildeler en. Ti og fem er mitt valg innenfor grensen til NIST, ikke tall fra NIST.
- **Begge er innstillinger.** **Innstillinger, Anlegg**: «Lås en konto etter så mange feil passord eller PIN» (standard 10, fra 1 til 100, og 0 slår det av) og «Hvor lenge en låst konto forblir låst» (standard 5 minutter, fra 10 sekunder til ett døgn). Variablene er `HOTLOOP_AUTH_LOCKOUT_ATTEMPTS` og `HOTLOOP_AUTH_LOCKOUT_DURATION` (en varighet, `5m`). Innstillingen går foran variabelen.
- **En admin kan låse opp en konto.** **Innstillinger, Brukere** viser en låst konto som `locked` med en **Lås opp**-knapp, eller `DELETE /api/users/{username}/lockout`. Tellingen starter fra null.
- **Aldri panelet.** En feil kode skrevet på et panel telles aldri mot panelet, så én persons feil stopper aldri den neste.
- **En kode alene kan ikke telles, så panelet bremses i stedet.** En kortleser skriver bare kortet, og en feil PIN skrevet alene passer til ingen konto, så det finnes ingen konto å telle den mot. Å telle den mot panelet ville låst neste arbeider ute for feilene til den forrige, og derfor blir panelet aldri låst. I stedet lar hver påfølgende feil kode panelet vente et halvt sekund lenger før den neste sjekkes: Ventetiden er 0,5 sekunder etter første bom og 1 etter den andre, opp til taket på 3 sekunder som standard. En riktig starter den på nytt. Så neste arbeider kommer inn etter høyst taket. Den som gjetter, får ett forsøk per tak per panel, så en million sekssifrede PIN-er ville tatt over en måned. Forsøk som sendes samtidig, står i kø og venter hver på sin tur. En PIN skrevet med brukernavn bremses ikke. Den er kontoens, og den låser kontoen som et feil passord. Sett lengste ventetid under **Innstillinger, Anlegg, Lengste ventetid for et panel etter feil PIN (sekunder)**, 0 til 30. `HOTLOOP_AUTH_PANEL_DELAY_CAP` setter standarden (en varighet, `3s`), og 0 slår det av. Tre sekunder er en pause en arbeider som slo feil, tåler. Det er tregt nok til å bety noe for noen som prøver hver kode. Steget på et halvt sekund er fast.
- **Hvilket panel som er hvilket.** Det er klientadressen: første hopp i `X-Forwarded-For` når en proxy har satt en, ellers tilkoblingens egen. Sesjonslisten registrerer den samme adressen. Noe bedre er ikke kjent før innlogging. Det finnes ingen sesjon ennå, og en klient kan kaste en informasjonskapsel for å starte ventetiden på nytt. Så bak en proxy som setter `X-Forwarded-For` venter hvert panel for seg. Bak en som ikke gjør det, deler alle paneler adressen til proxyen og bremser hverandre, med høyst taket. Og en klient som kan nå porten direkte, kan sende sin egen `X-Forwarded-For` og unngå ventetiden. Derfor er dette en bremsing, og låsen på kontoen er kontrollen. Der gjetting betyr noe, bruk formen med brukernavn, eller lange tilfeldige kortverdier.
- **Det sier at kontoen finnes.** `429` gjelder en konto som finnes, så den forteller den som prøver navn hvilke som finnes. Det er det en lås er.

### Hva panelet gjør

- **Utestengingen følger kontoen.** Et passord, eller en PIN med brukernavnet sitt, stenges ute slik [Utestengingen](#låsing-etter-feil-passord-og-pin) beskriver.
- **Det logger ut når tiden er ute.** Panelet går tilbake til PIN-feltet.
- **Et panel som er logget inn med passord** (slik et panel måtte kjøres før) fungerer som før og skriver fortsatt som den kontoen. For et delt panel gir du personene ved det PIN-koder og ingen fast operatørinnlogging.
- **En leser som oppfører seg som et tastatur er adgangskortleseren.** Tillatelsene er den innloggede personens egne.

## Administrer brukere fra brukerskjermen

Bare admin. I grensesnittet er det **Innstillinger, Brukere**. Den lister hver konto med rollen, om den er på og når den sist logget inn. Den tilbyr Legg til en bruker, Rediger (rolle, og å slå den av), Nytt passord og Slett. Ingenting tegnes for noen uten `users.manage`, eller når autentisering er av. En konto der tillatelsene ble listet én og én, vises som `custom` med antallet. Rediger beholder listen med mindre du velger en rolle, som erstatter den. De samme tingene over REST-API-et:

Et passord er 8 til 72 byte: 72 er bcrypts egen grense, og et lengre avvises med det sagt. Det virker likt over OPC UA (se [OPC UA-server](/nb/edge/opc-ua-server/#hvem-som-kan-logge-inn)). I tidligere utgivelser kunne et passord over 64 byte logge inn her og ikke der.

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

To avvisninger er verdt å kjenne til før de overrasker noen:

- **Du kan ikke slette din egen konto mens du er innlogget med den.** Bytt til en annen admin-konto først.
- **Du kan ikke deaktivere eller slette den siste aktive admin-kontoen.** Gjør en annen konto til admin, eller la en være, før du fjerner den første. Uten denne sjekken låser én feil i et skript for brukersynkronisering alle ute, uten en admin-sesjon igjen til å angre.

Enhver innlogget bruker kan endre sitt eget passord uten noen av begrensningene:

```sh
curl -X POST -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' \
  -d '{"currentPassword":"old","newPassword":"new"}' \
  https://gateway/api/auth/password
```

En passordendring tilbakekaller hver økt den kontoen har, også den som sendte forespørselen. Klienten forventes å logge inn på nytt.

## Enhetslegitimasjon er skrivebeskyttet

Lagt til i 4.15.1. Før det returnerte `GET /api/devices` og `GET /api/devices/{id}` `config` og `address` til en enhet nøyaktig slik de var lagret, så enhver innlogget bruker, viewer inkludert, kunne lese MQTT-megler-passordet, HTTP- og MTConnect-legitimasjonen og alt annet som var lagret i en enhet. 4.15.0 skjulte bare OPC UA-passordet. Fra 4.15.1 kan legitimasjonen til en enhet ikke leses tilbake gjennom API-et av noen rolle, **admin inkludert**. For å endre en sender du en ny verdi.

### Hva som regnes som legitimasjon

| Protokoll | Skjult i konfigurasjonen | Også skjult |
|---|---|---|
| MQTT | `password` | brukerinformasjon og hemmelige spørringsverdier i adressen (`mqtt://user:pass@broker`) |
| HTTP | `password`; hver verdi i `headers` unntatt noen vanlige (`Accept`, `Accept-Encoding`, `Accept-Language`, `Cache-Control`, `Content-Type`, `User-Agent`); `body` og `writeBody` når de nevner legitimasjon (`password`, `token`, `apiKey`, og lignende); en hemmelighetslignende spørringsverdi i `writeUrl` | brukerinformasjon og hemmelige spørringsverdier i adressen og i `writeUrl` |
| MTConnect | `password`; hver verdi i `headers`, med de samme unntakene | brukerinformasjon og hemmelige spørringsverdier i adressen |
| OPC UA | `password` | brukerinformasjon i adressen skjules også, og driveren ignorerer den, siden en OPC UA-endepunkt-URL ikke bærer legitimasjon |
| Modbus, S7comm, EtherNet/IP | ingen av alternativene deres er legitimasjon | brukerinformasjon i adressen skjules og ignoreres av driveren, av samme grunn |

En sti til en nøkkelfil (`keyFile`) er ikke nøkkelmateriale og vises. Det er heller ikke et flagg som `allowInsecureCredentials`.

Listene over sjekkes i koden. En test leser options-strukturen til hver driver. Den feiler når et alternativ står verken på listen over legitimasjon eller på listen over alternativer som er kjent for ikke å være det (`plainConfigKeys`). Den feiler også når et kart med frie oppføringer eller et fritekstfelt ikke står på legitimasjonslisten, og når en av listene nevner noe ingen driver leser. Så et nytt alternativ kan ikke utgis før noen har avgjort hva det er.

Som et sikkerhetsnett under listene skjules enhver nøkkel på enhver dybde i konfigurasjonen til en enhet med navn, i alle protokoller. En nøkkel skjules når den inneholder `password`, `passwd`, `passphrase`, `pwd`, `secret`, `token`, `apikey`, `authorization`, `credential`, `private`, `bearer`, `cookie`, `basicauth`, `signature`, `jwt`, `oauth`, `sessionid` eller `connectionstring`, eller slutter på `key`, eller har som et helt ord ett av `pass`, `pw`, `pwd`, `passwd`, `auth`, `cred`, `creds`, `sig`, `signature`, `sas`, `jwt`, `otp`, `pin` eller `psk`. Ord deles ved tegnsetting og ved overganger fra liten til stor bokstav, så `db_pass`, `smtp_pw`, `apiAuth` og `sasToken` teller og `bypass`, `compass`, `passive`, `authority` og `pinned` gjør det ikke. Store og små bokstaver og tegnsetting ignoreres, og det samme gjelder stavemåter `encoding/json` fortsatt ville lest som samme nøkkel (en lang s for s, Kelvin-tegnet for k). Regelen for korte ord er grov: En nøkkel ingen har gjennomgått, som `authMode`, skjules til den legges til i `plainConfigKeys`.

En verdi som skjules ut fra navnet, og alt under en slik nøkkel, erstattes uansett type (et tall skjules like godt som en streng), unntatt en boolsk verdi, som ikke kan være legitimasjon. En streng som bærer legitimasjon i teksten sin skjules helt uansett hvor den står: en kommandolinje med `--password hunter2`, et `password=...`-par eller en tilkoblingsstreng, `Authorization: Bearer ...`. En enhet uten satt legitimasjon viser ingen, så «ikke noe passord» og «et passord jeg ikke kan se» kan skilles. En konfigurasjon som ikke kan leses som JSON vises som `{}` i stedet for som den er.

En skjult verdi vises som `[redacted]`. I en adresse erstatter den passordet og beholder brukernavnet (`http://svc:[redacted]@meter/api`), eller hele brukerinformasjonen når det ikke er kolon, og verdien av hver hemmelighetslignende parameter i spørringen og fragmentet (`?fmt=json&token=[redacted]`, `#access_token=[redacted]`). Parametere skilles med `&` eller `;`, eller med de prosentkodede formene `%26` og `%3B`, og hver vurderes for seg, så `?fmt=json` forblir lesbar. En parameter som heter `code` regnes som en hemmelighet i en adresse, på grunn av Azure Functions-nøkkelen i `?code=`, og ingen andre steder. En spørring som ikke kan leses rent (en ugyldig prosent-escape, et kontrolltegn) skjules helt i stedet for å bli gjettet på.

### Lagre en enhet

`POST /api/devices` oppretter en enhet når id-en er ny og erstatter den når id-en finnes. Det finnes ingen egen `PUT`. For hver legitimasjon i adressen og konfigurasjonen:

| Hva forespørselen sender | Resultat |
|---|---|
| En ny enhet med en ekte verdi | Verdien lagres som gitt. |
| En ny enhet med `[redacted]` | Avvist med en 400. Plassholderen lagres aldri som legitimasjon. |
| En eksisterende enhet, `[redacted]` | Den lagrede verdien beholdes. |
| En eksisterende enhet, nøkkelen utelatt | Den lagrede verdien beholdes. En klient som ikke kjenner til hemmeligheter kan ikke slette en ved et uhell. |
| En eksisterende enhet, en ny streng eller et nytt tall | Den erstatter den lagrede verdien. |
| En eksisterende enhet, en tom streng eller `null` | Den sletter den lagrede verdien. Dette er den eneste måten å fjerne en legitimasjon på. |
| `[redacted]`, uten noe lagret å beholde | Avvist med en 400. |

Plassholderen lagres aldri, uansett hvor den står i en konfigurasjon eller adresse: den erstattes av den lagrede verdien på samme sted, eller avvises når det ikke finnes noen.

To detaljer. Inne i `headers` (et kart hvis oppføringer personen valgte) er kartet enheten: en utelatt oppføring fjernes, `{}` sletter alle, og å utelate hele `headers`-nøkkelen beholder dem. En nøkkel sammenlignes uten hensyn til store og små bokstaver, slik driverne sammenligner den. Og alt som ikke er legitimasjon erstattes som alltid: en enhet lagret uten noen `config` beholder legitimasjonen sin og ingenting annet.

Enhetsredigereren i nettgrensesnittet viser en enhets konfigurasjon slik API-et returnerer den, plassholdere inkludert, og lagrer det den viser. Å redigere en enhet uten å røre legitimasjonen beholder den derfor. **For å endre en hemmelighet i grensesnittet, erstatt `[redacted]` i konfigurasjonen (eller i adressen) med den nye verdien.** Ingenting forhåndsutfylles med den gamle, så den som endrer en enhet må kjenne legitimasjonen for å endre den.

### Å flytte en enhet tar ikke hemmelighetene med

Lagret legitimasjon sendes til det enheten peker på. Hvis den ble beholdt da en enhet ble flyttet, kunne alle som har lov til å lagre en enhet, lese en lagret legitimasjon ved å peke den mot en egen lytter og la gatewayen legge den fram. Så når en lagring endrer verten eller porten i adressen, eller i `writeUrl`, og ville beholdt en lagret legitimasjon (med plassholder eller ved å utelate den), avvises den med en 400 som nevner legitimasjonen. Skriv dem inn på nytt, eller send en tom streng for å fjerne dem. Å endre stien, skjemaet eller noe annet ved enheten regnes ikke som en flytting, og en enhet uten lagret legitimasjon kan flyttes fritt.

### Hvor en legitimasjon ikke dukker opp

For en enhet av hver protokoll, med en legitimasjon på hvert sted den kan ligge, søker testene etter den på disse stedene: hvert enhetsendepunkt (svar fra liste, henting, opprettelse og oppdatering) for en viewer, en operatør og en admin; hvert annet lese-endepunkt; `/api/diagnostics` og `/api/status`; `/api/sites` og de utgående MCP-serverne den lister; den levende hendelsesstrømmen; systemloggen og skriverevisjonen; feilsvar; hvert MCP-verktøy og hver MCP-ressurs; og prosessloggen på debug-nivå, fra kjøretiden og fra driverne. Feiltekst fra en driver og hendelsene og loggene til kjøretiden renses for legitimasjonen til en enhet, etter verdi og etter form, fordi en feil kan gjenta en adresse eller svaret fra en server. En legitimasjon på ett eller to tegn erstattes bare der den står som et eget ord, siden å erstatte den overalt ville ødelagt meldingen.

### Hvor legitimasjon fortsatt ligger i klartekst

Skrivebeskyttet gjelder API-et. Gatewayen trenger de ekte verdiene for å koble til, og disse stedene holder dem slik de er lagret:

- **Databasen.** Enhetslegitimasjon ligger i kolonnene `config` og `address`. Med `HOTLOOP_SECRET_KEY_FILE` satt krypteres de nøkkelbaserte i `config` (hvert `password`, topptekstverdier) med en nøkkel som holdes utenfor databasen, og det samme gjelder en adresse eller et alternativ med legitimasjon skrevet inn i teksten (`mqtt://user:pass@host`, `?token=`), forseglet i sin helhet. Se [Sikkerhetskopier og gjenoppretting](/nb/iot/backup/#enhetslegitimasjon-og-den-hemmelige-nøkkelen).
- **Sikkerhetskopier.** `devices.copy` i en sikkerhetskopi holder dem, kryptert eller ikke akkurat som databasen (se [Sikkerhetskopier og gjenoppretting](/nb/iot/backup/#beskytt-sikkerhetskopifilene)).
- **Relay-enhetsfiler.** Relayen leser en JSON-fil som bærer legitimasjonen til enhetene sine, beskrevet i [Relay-referansen](/nb/relay/reference/#legitimasjon-i-enhetsfilen-4150).
- **Konfigurasjonspush til flåten.** En enhetsfil som pushes til et relay publiseres på et MQTT-topic, retained, som den er. Se [Flåteadministrasjon](/nb/gateway/fleet/).

Beskytt databasen, sikkerhetskopivolumet, relayets enhetsfil og brokeren deretter. At API-et sladdes endrer ingen av dem.

### Hvis upålitelige brukere kunne nå API-et

Før 4.15.1 kunne enhver innlogget bruker lese lagret enhetslegitimasjon gjennom API-et. En operatør der gatewayen kunne nås av brukere som ikke skulle hatt den (en viewer-konto gitt til en entreprenør, for eksempel), bør rotere legitimasjonen til enhetene den holder: MQTT-megleren, HTTP- og MTConnect-endepunktene og OPC UA-kontoene. Det har ikke vært noen offentlig utgivelse siden 4.3.1, så eksponeringen er begrenset til installasjoner av uutgitte bygg.

## Hva revisjonssporet registrerer

Hver skriving gikk allerede gjennom `write_audit` med en kolonne `actor`, se Safe writes i hoved-README-en. Den kolonnen kommer nå fra sesjonen, ikke fra en header, og på et kiosk-panel er sesjonen personen som logget inn med PIN eller adgangskort:

```
> write_tag tag=press-01/Zone1_Temp value=99 reason="testing"
```

Det som registreres, er `j.smith`, brukernavnet på sesjonen som gjorde kallet, ikke det `X-Forwarded-User` tilfeldigvis sa. Systemloggen (`GET /api/events`, kategori `auth`) registrerer innlogginger, kioskinnlogginger, utlogginger, passordendringer og hver brukeradministrasjonshandling, også å sette eller fjerne en PIN (aldri selve PIN-en). Den finnes av samme grunn som skriverevisjonen: En endring om seks måneder bør kunne forklares, ikke bare sees.

## Kjøre uten innlogging

Sett `HOTLOOP_AUTH_INSECURE=true` (eller chartets `auth.insecure: true`) for å kjøre nøyaktig som hver versjon før 4.4.0: ingen økt kreves, aktøren som registreres for en skriving kommer fra `X-EmberNET-User` eller lignende proxy-topptekster, og faller tilbake til `"operator"` hvis ingen er satt.

Dette er et ekte, forsvarlig valg for en installasjon der NetworkPolicy til EmberNET-dashbordet er det faktiske perimeteret og ingenting annet kan nå poden. Det er ikke lenger standarden. Den betingelsen er lett å tro og vanskelig å verifisere innenfra selve poden. Hele poenget med 4.4.0 er at en feil i en NetworkPolicy, eller en installasjon som viser seg ikke å ligge bak dashbordet likevel, aldri betyr at `actor(r)` returnerer noe en angriper valgte.

`config.Validate` nekter å starte når autentisering verken er slått på eller bekreftet på denne måten, nettopp for at «ingen autentisering» alltid skal være en beslutning noen har tatt skrevet ned i installasjonens egen konfigurasjon, og ikke en standard ingen valgte.

## Innlogging fra EmberNET-dashbordet

En tenant som installerer HotLoop fra EmberNET App Store går fra LAUNCH inn i appen allerede innlogget som seg selv, uten at noe passord deles ut. Dashbordets apptjener setter `X-Embernet-Assertion` på hver forespørsel den bærer til denne poden: et ES256-token, gyldig i omtrent ett minutt, signert med en privat nøkkel bare dashbordet har. Det nevner personen (`email`), tenanten, den ene appen det ble laget for (`aud`, `<tenant>/<Service name>`) og HotLoop-rollen tenanten kobler den personens dashbordrolle til (`role`: `admin`, `operator` eller `viewer`).

Det er av med mindre en offentlig nøkkel er konfigurert, og da fungerer alt annet som før: lokale kontoer, cookien, bearer-tokenet, kioskpanelet.

| Variabel | Chart-verdi | Gjør |
|---|---|---|
| `HOTLOOP_AUTH_ASSERTION_PUBLIC_KEY` | `embernetSignin.publicKey` | dashbordets OFFENTLIGE nøkkel, PKIX PEM, ECDSA P-256. Storen fyller den inn ved en utrulling. |
| `HOTLOOP_AUTH_ASSERTION_AUDIENCE` | utledet fra namespace og release-navn | `<tenant>/<Service name>`. Påkrevd med nøkkelen; et token laget for en annen app eller tenant avvises. |
| `HOTLOOP_AUTH_ASSERTION_ISSUER` | `embernetSignin.issuer` | `embernet-dashboard` |
| `HOTLOOP_AUTH_ASSERTION_HEADER` | `embernetSignin.header` | `X-Embernet-Assertion` |

Hva en god påstand gjør: personen får en bruker her første gang dashbordet går god for dem (navngitt etter adressen deres, uten passord, så det er ingenting å gjette), brukerens rolle følger det dashbordet sendte ved hver forespørsel, og revisjonssporet nevner dem. Hva en dårlig gjør: 401, og den legges ikke i det stille til side til fordel for en øktcookie som tilfeldigvis er der. Avvist blir en dårlig signatur, enhver annen algoritme enn ES256, et utløpt eller ennå ikke gyldig token, ett som lever lenger enn ti minutter, en feil utsteder, en annen apps eller tenants audience, et tenant-krav som er uenig med audience, en rolle som ikke er en av våre og et navn uten adresse.

En lokal admin har det siste ordet om noen dashbordet slapp inn: deaktiver brukeren og de blir ute, og gi dem en eksplisitt tillatelsesliste og de beholder den. Skrivinger trenger fortsatt podens egne skrivebrytere; en påstand utvider dem aldri. Å logge ut av en økt dashbordet laget avslutter den ikke: tilgangen slutter ved neste forespørsel dashbordet slutter å signere.
