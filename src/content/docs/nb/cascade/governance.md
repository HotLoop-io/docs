---
title: "Styre en Cascade-instans"
description: "Variabler, mapper, kommenterte kjøringer, sladding, Insights, eksterne hemmeligheter og loggstrømming, for et anlegg med stadig flere arbeidsflyter."
---

Hold en voksende bunke med arbeidsflyter under kontroll. Denne siden dekker delte innstillinger, mapper, annoterte kjøringer, sladding, tall over tid, eksterne hemmeligheter, loggstrømming og et sted for store data. Alt her er gratis og med i hver build.

Hvert endepunkt som nevnes nedenfor, står i OpenAPI-dokumentet på `/api/v1/openapi.json`. Hvert av dem har en test som kaller det, på SQLite og på Postgres.

## Variabler

I redigeringsvinduet finner du Variables i den øvre linjen. De for hele instansen ligger øverst og hvert prosjekts under navnet sitt, og redigeringsvinduet tilbyr bare det rollen din tillater.

En variabel er en navngitt verdi en arbeidsflyt leser som `vars.NAME`. Eksempler er et settpunkttak, navnet på et anlegg eller en base-URL som er ulik mellom pilotlinjen og den ekte.

```yaml
- name: Check limit
  type: core.if
  version: 1
  params:
    condition: "{{ item.json.temp > toNumber(vars.TEMP_LIMIT) }}"
```

- En variabel gjelder **hele instansen** eller tilhører **ett prosjekt**. Når begge har et navn, vinner prosjektets, og bare for arbeidsflytene i det prosjektet.
- En verdi er tekst, opptil 8 KiB. Bruk `toNumber(vars.X)` når du trenger et tall.
- Et navn er bokstaver, sifre og understreker, opptil 64 tegn langt, og starter med en bokstav eller en understrek, fordi det må leses som `vars.NAME`.
- **Variabler er ikke hemmeligheter.** Alle som kan lese prosjektet, leser variablene dets, og verdien blir i kjøringsdata. Et passord, et token eller en nøkkel hører hjemme i Credential vault, eller i et eksternt hemmelighetslager (nedenfor).
- En kjøring leser variablene sine når den starter, og igjen hvis den gjenopptas etter en pause eller en omstart. En endring når den neste kjøringen, ikke en som allerede er midt i et trinn. Et navn som ikke finnes, leses som ingenting, ikke som en feil.

| Kall | Hva det gjør |
|---|---|
| `GET /api/v1/variables` | Instansvariabler og de i prosjekter du kan lese; `?project=` begrenser til ett prosjekt. |
| `POST /api/v1/variables` | Lager en. Med `projectId` tilhører den prosjektet, uten gjelder den hele instansen. |
| `PUT /api/v1/variables/{variable}` | Endrer navn og verdi. |
| `DELETE /api/v1/variables/{variable}` | Sletter den. |

Hvem som kan bruke dem: i et prosjekt lister tillatelsen `variable.read` dem, og `variable.create`, `variable.update` og `variable.delete` endrer dem. Visere og operatører leser, redaktører og administratorer endrer. Alle som er logget inn, kan lese variabler for hele instansen, fordi arbeidsflyten i et hvilket som helst prosjekt kan lese dem. Bare en instanseier eller administrator endrer dem. En egendefinert rolle kan bære hver av de fire tillatelsene. Endringer står i revisjonsloggen som `variable.created`, `variable.updated` og `variable.deleted`, med navnet og aldri verdien.

## Mapper

I redigeringsvinduet: arbeidsflytlisten er mappene. Lag en med New folder og nest den med Add subfolder, og flytt en arbeidsflyt fra listen, på sin egen rad. Velger du en mappe når du lager en arbeidsflyt, havner den der.

Mapper grupperer et prosjekts arbeidsflyter og nøstes, slik et anlegg er bygget opp: område, linje, celle.

- En mappe ligger i ett prosjekt. Navn er unike blant mapper ved siden av hverandre, og et navn er opptil 100 tegn langt.
- Mapper nøstes opptil 10 nivåer dypt.
- En arbeidsflyt ligger i én mappe eller øverst i prosjektet sitt. Å lagre en ny versjon flytter den ikke.
- En mappe med arbeidsflyter eller mapper i kan ikke slettes (409), så ingen arbeidsflyt forsvinner med en mappe. En mappe kan ikke flyttes inn i seg selv eller en av undermappene sine, og kan ikke flyttes til et annet prosjekt.

| Kall | Hva det gjør |
|---|---|
| `GET /api/v1/folders` | Mapper i prosjekter du kan lese, flatt, hver med sin `parentId`; `?project=` begrenser. |
| `POST /api/v1/folders` | Lager en i `projectId`, inni `parentId` eller øverst. |
| `PATCH /api/v1/folders/{folder}` | Gir den nytt navn, eller flytter den med `parentId` (tom streng for øverst). |
| `DELETE /api/v1/folders/{folder}` | Sletter en tom mappe. |
| `PUT /api/v1/workflows/{workflow}/folder` | Legger en arbeidsflyt i en mappe, eller øverst med en tom `folderId`. |
| `GET /api/v1/workflows?folder=` | Arbeidsflytene i én mappe, eller `folder=none` for toppen av hvert prosjekt. |

Hver arbeidsflyt API-et returnerer, oppgir sin `folderId`. Tillatelsene `folder.read`, `folder.create`, `folder.update` og `folder.delete` virker som variabeltillatelsene, og å flytte en arbeidsflyt krever `workflow.update`. Mappeendringer står i revisjonsloggen, og flyttinger som `workflow.moved`.

## Merknader på kjøringer

I redigeringsvinduet har hver kjørings side en Annotation-boks med tommel opp eller ned, et notat og tagger. Kjøringslisten filtrerer på tagg og stemme.

En person kan si noe om en kjøring etter at den har skjedd, med tommel opp eller ned, et notat og tagger å finne den med. Notater som «Første gode parti etter verktøybyttet» og tagger som `scrap` hører hjemme her.

```sh
curl -X PUT $CASCADE/api/v1/executions/$RUN/annotation -H "Authorization: Bearer $KEY" \
  -d '{"vote":"up","note":"first good batch after the die change","tags":["die-change","first-shift"]}'
```

- En stemme er `up`, `down` eller tom. Et notat er opptil 2000 tegn. En kjøring har opptil 20 tagger, hver på 1 til 40 tegn uten kontrolltegn, oppført én gang.
- `PUT` erstatter hele merknaden, så send alt du vil beholde. En merknad som ikke sier noe, er det samme som ingen. `DELETE /api/v1/executions/{execution}/annotation` fjerner den.
- Hver kjøring API-et returnerer, har merknaden sin, og listen har den på hver rad. `GET /api/v1/executions?tag=scrap` og `?vote=down` filtrerer, og de kombineres med de andre filtrene.
- Merknaden registrerer hvem som la den igjen og når, fra samme identitet som revisjonsloggen bruker.
- Å legge inn merknader krever tillatelsen `execution.annotate`, som operatorer, editorer og admins har, og viewere ikke har. Viewere leser merknader.
- En annotering forsvinner når kjøringen slettes. Revisjonsloggen beholder `execution.annotated` og `execution.annotation_cleared` med stemmen og taggene. Den registrerer at et notat ble lagt igjen, og holder notatets ord utenfor.

## Beholde ferdige kjøringer

I editoren: Innstillinger, Behold ferdige kjøringer i (dager). Gjennom API-et: `PATCH /api/v1/settings` med `{"retentionDays": 90}`, som krever tillatelsen `instance.settings` som resten av innstillingene.

Som standard beholdes hver ferdige kjøring for alltid, slik det alltid har vært. Skriv inn et antall dager, og en hovedprosess sletter de ferdige kjøringene (vellykkede, mislykkede eller avbrutte) som endte for lenger siden enn det. Den sletter også stegdataene deres, én gang i timen. 0 slår det av igjen.

- En kjøring som står i kø, kjører eller venter, røres aldri. Det gjør heller ikke en kjøring der forelderen fortsatt går, fordi forelderen kommer til å spørre hva den gjorde.
- Hvert parti på opptil 500 kjøringer er sin egen transaksjon. Det skriver én `execution.pruned`-rad i revisjonsloggen, med hvor mange som gikk og skjæringstidspunktet. Å endre innstillingen skriver `instance.retention`.
- Hver main kjører runden, og to samtidig finner bare mindre å gjøre.
- Blob-opprydding følger i samme runde. Den kjører én gang i timen enten oppbevaring er på eller ikke, så en kjøring slettet for hånd blir også ryddet. Se «Blob cleanup» nedenfor.

## Begrense en API-nøkkel

I editoren: Innstillinger, API-forespørsler per nøkkel per minutt. Gjennom API-et: `PATCH /api/v1/settings` med `{"apiRateLimit": 120}`, med tillatelsen `instance.settings`.

Som standard kan en nøkkel kalle så ofte den vil. Sett et tall, så gjør hver API-nøkkel så mange forespørsler i minuttet. Hver agent som er logget inn over MCP med en nøkkel, gjør like mange. Et kall over grensen besvares med `429` og en `Retry-After`-header som sier hvor mange sekunder du skal vente. Hver nøkkel har sin egen telling, så ett løpsk skript kan ikke bruke opp en annens. Personer som er logget inn i redigeringsvinduet, er ikke underlagt den.

Tellingen er hver prosess sin egen, fordi det er det som beskytter prosessen. Med tre hovedprosesser gjør en nøkkel opptil tre ganger tallet, fordelt på dem. En endring av innstillingen når hver hovedprosess innen fem sekunder. Å endre den skriver `instance.api_rate_limit` til revisjonsloggen, med det gamle og det nye tallet.

En webhook har sin egen grense, satt på triggeren, og en konto låses etter gjentatte feil passord; ingen av delene endres.

## Sikkerhetskopi og gjenoppretting

```
hotloop-cascade backup /backups/2026-11-20
hotloop-cascade restore /backups/2026-11-20
```

`backup` skriver en ny katalog. Den inneholder en konsistent kopi av SQLite-databasen, tatt mens serveren kjører, med `VACUUM INTO`. Den inneholder også nøkkelfilen som forsegler hver lagret legitimasjon, blob-filene og `manifest.json` med SHA-256 for hver. Den tar de samme innstillingene `--database`, `--key-file` og `--blob-dir` som serveren, fra de samme miljøvariablene. Katalogen må ikke finnes ennå, eller være tom; en sikkerhetskopi blandes aldri inn i en gammel. Uten nøkkelfil er det ingen sikkerhetskopi, fordi en database uten nøkkelen sin har legitimasjon ingen kan lese.

`restore` legger dem tilbake, og serveren må stoppes først. Den sjekker hver fil mot manifestet før den skriver noe, så en skadet eller ufullstendig sikkerhetskopi endrer ingenting. Den lar en database, eller en nøkkelfil som er forskjellig, som allerede finnes, være urørt. `--replace` sier at du mener å overskrive. Start serveren etterpå, så oppdaterer den skjemaet. Den avviser en sikkerhetskopi tatt av en nyere utgivelse enn seg selv.

PostgreSQL: `backup` skriver nøkkelen, blobene og manifestet. Den skriver ut kommandoen `pg_dump --format=custom` som lager databasens halvdel, fordi det programmet er PostgreSQLs eget og Cascade-avbildet ikke har det med. `restore` legger nøkkelen og blobene tilbake og skriver ut kommandoen `pg_restore`. Blober lagret i S3 eller Azure kopieres ikke; ta sikkerhetskopi av bøtten der.

Før du oppgraderer til en utgivelse som migrerer, ta en. Migreringer går bare framover, så å gå tilbake til det gamle avbildet trenger sikkerhetskopien.

## Sladdingspolicyer for kjøringer

I editoren: Innstillinger, Sladding lager policyene. En arbeidsflyt velger en i editorens sidepanel uten noe valgt, under Arbeidsflytinnstillinger.

Credential vault holder allerede hemmeligheter ute av alt en kjøring lagrer. En sladdingspolicy dekker data som ikke er legitimasjon, men som ikke hører hjemme i kjøringshistorikken heller. Eksempler er et adgangskortnummer, en operatørs navn eller et kortnummer som kom inn på en webhook.

En policy er et navn og regler:

- **fields**: nøkkelnavn på elementer. En nøkkel som en policy nevner, får hele verdien erstattet med `[redacted]`, på alle dybder, uansett hvilken type verdien har. Sammenligningen ignorerer store og små bokstaver, og `*` og `?` virker som jokertegn, slik at `*secret*` tar `plant_secret` og `SecretKey`.
- **patterns**: regulære uttrykk, i Gos RE2-syntaks. Hvert treff i hvilken som helst tekst erstattes med `[redacted]`. Et mønster som treffer den tomme teksten, avvises.
- **steps**: valgfri. Policyen dekker bare stegene som står på listen, mens tom betyr hvert steg.
- **appliesToAll**: valgfritt. Policyen dekker alle arbeidsflyter, enten de nevner den eller ikke.

En arbeidsflyt velger en med navn i innstillingene sine:

```yaml
settings:
  redaction: Badges
```

Hva den gjør og når:

- Den kjører **når kjøringen er ferdig**, i samme transaksjon som markerer den som ferdig: vellykket, mislykket eller stoppet. Frem til da har kjøringen sine ekte data, fordi neste trinn trenger dem og en omstart fortsetter fra dem. En kjøring som venter, har fortsatt sine ekte data.
- Den renser hvert trinns lagrede utdata, hvert trinns lagrede feilmelding, kjøringens egen feil og et lagret webhook-svar. Den rører ikke filinnhold: en policy leser elementdata, og en fil er en referanse til byte.
- En avspilling eller et nytt forsøk fra midt i den kjøringen starter fra det som ble lagret, så en avspilling ser de rensede verdiene. Arbeidsflytens trigger-elementer ligger i det første stegets utdata, og de renses også.
- Den leser arbeidsflyten slik den kjøringen hadde den. Å redigere en arbeidsflyt, eller policyen, endrer aldri en kjøring som allerede er over.
- En arbeidsflyt som navngir en policy som ikke finnes, **feiler lukket**. Kjøringene beholder ingen elementdata i det hele tatt, slik lagringsinnstillingen `metadata` virker. Arbeidsflytens `problems` sier det. En manglende policy må aldri bety at data beholdes som noen mente å rense.
- En policy som arbeidsflyter nevner, kan ikke slettes (409), og navnet kan ikke endres. Reglene kan.

| Kall | Hva det gjør |
|---|---|
| `GET /api/v1/redaction-policies` | Alle policyer. Alle som er logget inn, kan lese dem, fordi de som skriver arbeidsflyter, trenger navnene. |
| `POST /api/v1/redaction-policies` | Lager en. |
| `PUT /api/v1/redaction-policies/{policy}` | Erstatter beskrivelsen og reglene. |
| `DELETE /api/v1/redaction-policies/{policy}` | Sletter en ingen arbeidsflyt nevner. |

Å lage, endre og slette en policy krever instanstillatelsen `redaction.manage`, som eiere og administratorer har. Hver av dem står i revisjonsloggen som `redaction.created`, `redaction.updated` og `redaction.deleted`.

## Insights

I redigeringsvinduet: Insights, i den øvre linjen. Velg et vindu, et prosjekt og en arbeidsflyt. Siden viser summene, en graf og en tabell per dag, og en tabell per arbeidsflyt.

`GET /api/v1/insights` legger sammen kjøringene i et vindu, per dag og per arbeidsflyt. Den rapporterer hvordan de endte og hvor lang tid de tok.

```sh
curl "$CASCADE/api/v1/insights?from=2026-10-10&to=2026-10-14&project=$PROJECT" -H "Authorization: Bearer $KEY"
```

- `from` og `to` er et RFC 3339-tidspunkt eller en dato (midnatt UTC). Uten noen av dem er det de siste sju dagene frem til nå. Det meste den svarer for, er 366 dager.
- `project` og `workflow` begrenser det. Uten dem teller den alle prosjekter der den som kaller, kan lese kjøringer, så hver persons tall er deres egne.
- En kjøring teller på UTC-dagen den ble opprettet.
- `totals` og hver rad i `days` og `workflows` bærer `total`, `succeeded`, `failed`, `canceled` og `unfinished` (i kø, kjører eller venter). De bærer også `failureRate`, og gjennomsnittlig og lengste kjøretid i millisekunder over kjøringer som har både start og slutt.
- `failureRate` er mislykkede delt på vellykkede pluss mislykkede. En avbrutt kjøring er ikke en feil og en uferdig har ikke avgjort seg, så ingen av dem er med. Den er 0 når ingenting har blitt ferdig i den ene eller andre retningen.
- `days` lister hver UTC-dag i vinduet, med nuller for en dag der ingenting kjørte, så en graf ikke har hull. `workflows` holder de 50 travleste, den travleste først.

Den leser de samme kjøringsradene som kjøringslisten. Den trenger derfor tillatelsen `execution.read` og en nøkkel med det omfanget.

## Eksterne hemmeligheter

I redigeringsvinduet: Settings, External secrets. Legg til en leverandør og prøv den mot en sti fra samme kort. Kortet viser også hvordan referansen ser ut.

Hemmelighetsfeltet i en legitimasjon kan peke på en hemmelighet som ligger i HashiCorp Vault eller OpenBao. Legitimasjonen holder da ingen hemmelighet selv. Roter passordet i lageret, så bruker hver arbeidsflyt det nye ved neste kjøring. Ingen redigerer en legitimasjon. En kopi av databasen din inneholder aldri passordet.

En referanse ser slik ut, i et hvilket som helst hemmelighetsfelt i en legitimasjon:

```
secret://bao/plant/line-3/db#password
```

Det er leverandøren som heter `bao`, hemmeligheten på `plant/line-3/db` og nøkkelen `password`. Legitimasjonen lagrer den teksten, forseglet som enhver hemmelighet. Ingenting den peker på, lagres her. Verdien leses når en kjøring åpner legitimasjonen og holdes i minnet så lenge leverandørens bufferetid er. Den renses ut av alt kjøringen lagrer, som et passord i Credential vault. Bare hemmelighetsfelt tar referanser. En referanse skrevet i et felt som ikke er en hemmelighet, er bare tekst.

### Sette opp en leverandør

En leverandør er serveren, hvordan Cascade logger inn på den, og hvor den kan lese. En instanseier eller administrator lager, endrer og fjerner en, med tillatelsen `secrets.manage`. Det krever en person som er logget inn, ikke en API-nøkkel.

```sh
curl -X POST $CASCADE/api/v1/secret-providers -H "X-CSRF-Token: ..." -d '{
  "name": "bao",
  "address": "https://bao.plant.example:8200",
  "authMethod": "approle", "roleId": "...", "secretId": "...",
  "allowedPaths": ["plant"]
}'
```

| Felt | Hva det gjør |
|---|---|
| `name` | 1 til 40 små bokstaver, sifre og bindestreker. Det står i hver referanse, så det kan ikke endres senere. |
| `address` | Serverens URL. |
| `mount`, `kvVersion` | Hvor KV-motoren er montert (`secret` som standard) og om den er versjon 1 eller 2 (2 som standard). |
| `namespace` | Sendes som `X-Vault-Namespace`, for et navneområde på serveren. |
| `authMethod` | `token` med `token`, eller `approle` med `roleId` og `secretId`. `authMount` er hvor AppRole er montert (`approle` som standard). AppRole logger inn selv og på nytt når tokenet går ut. |
| `caCert` | En PEM-sertifikatutsteder som skal stoles på for serveren, når sertifikatet ikke er fra en systemet stoler på. |
| `allowedPaths` | **Påkrevd.** De eneste stedene en referanse kan lese fra. `plant` tillater `plant` og alt under, og ikke `plantation`. |
| `projects` | Valgfritt. De eneste prosjektene som kan bruke leverandøren. Er det tomt, kan alle prosjekter. |
| `cacheSeconds` | Hvor lenge en lest hemmelighet holdes i minnet, 0 til 3600. 30 som standard. 0 leser hver gang. |

Hvordan Cascade logger inn (tokenet, eller AppRole-ID og hemmelighet) er forseglet under instansnøkkelen. En nøkkelrotasjon pakker det inn på nytt sammen med alt annet, og ingen kall viser det noen gang. Utelat det i en endring, så blir det lagrede stående.

`POST /api/v1/secret-providers/{provider}/test` logger inn og, med en `path`, leser den, og sier om det virket. Den returnerer aldri en verdi. `GET /api/v1/secret-providers` lister leverandører for alle som er logget inn, fordi de som lager legitimasjon, trenger navnene. Kallene står i revisjonsloggen som `secrets.provider_created`, `_updated` og `_deleted`.

### Hva det ikke gjør

- **En leverandør trenger tillatte stier.** Et token for Vault leser som regel langt mer enn den som redigerer legitimasjon bør navngi. Listen over tillatte stier hindrer en legitimasjon i å peke på enhver hemmelighet tokenet rekker og i at en arbeidsflyt sender den et annet sted. Gi leverandøren stiene legitimasjonen trenger, og policyen dens de samme.
- **En referanse sjekkes når legitimasjonen lagres**, og igjen når en kjøring bruker den. Leverandøren må finnes, være åpen for legitimasjonens prosjekt og tillate stien. En sti med en tom del, et punktum eller en `..` avvises.
- **En kjøring som ikke kan lese hemmeligheten, feiler og sier hvorfor.** Den navngir leverandøren, stien og nøkkelen, og aldri en verdi. Årsakene er ingen slik leverandør, en sti leverandøren ikke tillater, ingen hemmelighet der, ingen slik nøkkel, eller serverens egen avvisning. En policy som ikke tillater lesingen, gir «permission denied».
- **Å slette en leverandør lar legitimasjonen stå som den er.** De som peker på den, feiler når en kjøring åpner dem, og sier at leverandøren er borte.
- En hemmelighetsverdi som virkelig begynner med `secret://`, kan ikke lagres som hemmelighet, fordi den leses som en referanse.
- Verdier som er tall eller sann eller usann, leses som tekst. En verdi som er et helt objekt eller en liste, avvises.
## Loggstrømming

I redigeringsvinduet: Settings, Log streaming (eiere og administratorer). Hvert mål viser hvor mye det har sendt, når det sist leverte og siste feil. En knapp sender én testhendelse.

Send revisjonsloggen, og en linje for hver kjøring som avsluttes, dit anlegget ditt allerede oppbevarer loggene sine. Det betyr en syslog-server, eller noe som tar imot OTLP-logger over HTTP, som en OpenTelemetry-samler, Loki eller en loggplattform. Hendelsene forlater systemet etter hvert som de skjer, så et SIEM ser en mislykket innlogging i løpet av sekunder. Revisjonssporet finnes også et sted en administrator for denne instansen ikke kan skrive det om.

Et mål er ett sted. Lag så mange du trenger:

```sh
curl -X POST $CASCADE/api/v1/log-destinations -H "X-CSRF-Token: ..." -d '{
  "name": "plant syslog", "kind": "syslog",
  "address": "syslog.plant.example:6514", "network": "tls",
  "caCert": "-----BEGIN CERTIFICATE-----..."
}'
curl -X POST $CASCADE/api/v1/log-destinations -H "X-CSRF-Token: ..." -d '{
  "name": "collector", "kind": "otlp", "endpoint": "https://otel.plant.example/v1/logs",
  "headers": {"Authorization": "Bearer ..."}
}'
```

Instanseiere og administratorer (`logstream.manage`) lager, endrer og fjerner mål. En person som er logget inn, gjør det, ikke en API-nøkkel, fordi et mål er stedet revisjonsloggen går til. Kallene står i revisjonsloggen som `logstream.destination_created`, `_updated` og `_deleted`.

### Hva som sendes

- **Revisjonshendelser**: hver rad i revisjonsloggen, med sekvensnummeret og hashen sin. Sekvensnummeret og hashen er hvordan en mottaker oppdager en gjentakelse. Hashen er radens egen, så kjeden kan sjekkes ut fra det som kom fram. En mislykket eller avvist innlogging er en advarsel, alt annet en merknad.
- **Kjøringshendelser**: én for hver kjøring som avsluttes, uansett hvordan den ender. En hendelse holder kjøringens ID, arbeidsflytens ID og navn, prosjektet, statusen og modusen dens, og når den ble opprettet, startet og avsluttet. Den holder også hvor lenge den kjørte, og feilen dens og steget den feilet på. En mislykket kjøring er en feil, en stoppet en merknad, en vellykket informasjon. De sendes et par sekunder etter at kjøringen er slutt.
- **Aldri elementdata.** Det trinnene i en kjøring så og lagde, blir i kjøringen, der sladdingspolicyene beskytter det. Revisjonsloggen har aldri en hemmelighet.

`events` velger én eller begge (`["audit"]`, `["execution"]`, som standard begge). `start` sier hvor et nytt mål begynner: `now`, standarden, sender det som skjer etter at det er laget, og `beginning` sender først hele revisjonsloggen og hver ferdige kjøring.

### Syslog

En melding følger RFC 5424, som `<priority>1 time host hotloop-cascade pid msgid - {json}`, med hendelsen som én linje JSON. Prioriteten er facility ganger åtte pluss alvorlighetsgraden. Msgid er revisjonshandlingen (`workflow.saved`) eller kjøringens status.

| Felt | Hva det gjør |
|---|---|
| `address` | `host:port`. |
| `network` | `tcp` (standard), `udp` eller `tls`. |
| `framing` | For `tcp` og `tls`: `octet` (RFC 6587 oktettelling, standard) eller `newline`. UDP er ett datagram hver. |
| `facility` | `local0` som standard; et hvilket som helst syslog-facility-navn. |
| `appName` | Headerens APP-NAME, `hotloop-cascade` som standard. |
| `caCert`, `serverName` | For `tls`: utstederen som skal stoles på, og navnet sertifikatet må gjelde for når det ikke er verten. Det finnes ingen innstilling som hopper over sjekken. |

### OTLP

Logger går til `endpoint` som OTLP over HTTP med en JSON-kropp. Hver hendelse er en loggpost med hendelsen som JSON i kroppen. Delene er attributter (`cascade.event`, `cascade.action`, `cascade.status`, `cascade.project`, `cascade.actor.name` og resten), så en mottaker kan filtrere uten å tolke. Ressursen sier `service.name=hotloop-cascade`, versjonen og verten. `headers` sendes med hver forespørsel, for et token eller en tenant. De forsegles under instansnøkkelen og pakkes inn på nytt av en nøkkelrotasjon, og listen viser bare navnene deres. `caCert` og `serverName` virker som for syslog.

### Hvordan leveringen oppfører seg

- **Minst én gang, i rekkefølge.** Et mål husker den siste revisjonsraden og den siste ferdige kjøringen det sendte. Et som er nede, får alt det gikk glipp av når det er tilbake, i rekkefølge. En omstart fortsetter der den stoppet. Hvis senderen blir avskåret mellom sending og notering, sendes de hendelsene på nytt, og det er det sekvensnumrene er til for.
- **Et mål som feiler, trekker seg tilbake**, fra ett sekund og doblet opp til fem minutter. Statusen dens sier hva som gikk galt og når, i `lastError` og `lastErrorAt`. En suksess fjerner den. Ingenting forkastes mens det er nede, så revisjonsloggen er grensen, ikke en kø.
- **Én sender om gangen.** Med flere hovedprosesser sender den som holder et måls lease, til det. De andre venter og tar over hvis den stopper.
- **Å endre et mål beholder plassen det har.** Å flytte det til en annen adresse sender aldri noe på nytt og hopper aldri over noe. Headere som utelates i en endring, beholdes, og et tomt objekt fjerner dem. Navnet og typen kan ikke endres.
- `POST /api/v1/log-destinations/{destination}/test` sender én oppdiktet hendelse gjennom samme vei. Den sier om hendelsen kom fram, med årsaken når den ikke gjorde det. Den flytter ingenting.
- `GET /api/v1/log-destinations` viser statusen til hvert mål. Det dekker hvor mange hendelser det har sendt, det siste leverte revisjonssekvensnummeret, når det sist lyktes og siste feil.

## Hvor store data lever

En kjøring lagrer filene og de store nyttelastene den bærer, som blober, atskilt fra databasen. En nedlastet PDF, et kamerabilde og et regneark er eksempler. Som standard ligger de på instansens disk. Sett `HOTLOOP_CASCADE_BLOB_STORE` for å legge dem i en S3-bøtte eller en Azure-blobbeholder i stedet. Hovedprosessen kan da bygges opp på nytt uten å bære dem med seg, og flere hovedprosesser deler én kopi.

| Innstilling | Betydning |
| --- | --- |
| `HOTLOOP_CASCADE_BLOB_STORE` | `fs` (standard), `s3` eller `azure`. |
| `HOTLOOP_CASCADE_BLOB_SPOOL_DIR` | Hvor en blob venter mens den hashes før opplasting. Standard er `blob-spool` i datakatalogen. |
| `HOTLOOP_CASCADE_BLOB_S3_BUCKET`, `_ACCESS_KEY`, `_SECRET_KEY` | Påkrevd for `s3`. Hemmeligheten leser også `_SECRET_KEY_FILE`. |
| `HOTLOOP_CASCADE_BLOB_S3_ENDPOINT`, `_REGION` | La endepunktet utgå for AWS. Sett det for Garage, MinIO eller Ceph. |
| `HOTLOOP_CASCADE_BLOB_S3_PATH_STYLE` | `true` eller `false`. Path-stil er standard så snart et endepunkt er satt. |
| `HOTLOOP_CASCADE_BLOB_S3_CA_FILE` | En CA-pakke for et endepunkt med privat sertifikat. |
| `HOTLOOP_CASCADE_BLOB_S3_PREFIX` | En mappe inne i bøtta, slik at én bøtte kan holde mer enn én instans. |
| `HOTLOOP_CASCADE_BLOB_AZURE_CONTAINER` | Påkrevd for `azure`. |
| `HOTLOOP_CASCADE_BLOB_AZURE_CONNECTION_STRING`, eller `_ACCOUNT` med `_KEY`, eller `_SAS` | Én måte å logge inn på. Hemmeligheter leser også en `_FILE`-form. |
| `HOTLOOP_CASCADE_BLOB_AZURE_ENDPOINT`, `_PREFIX` | Et endepunkt for Azurite eller en privat sky, og en mappe inne i containeren. |

På charten setter du disse gjennom `env` og `extraEnv`, med hemmelighetene fra en Kubernetes-Secret.

- **Adressert etter innhold.** En blob lagres under SHA-256 (`sha256/ab/cdef...`), så den samme filen lagres én gang, uansett hvor mange kjøringer som bærer den. Å legge den inn igjen gjør ingenting, også når to kjøringer gjør det i samme øyeblikk.
- **Hashet før opplasting.** Dataene leses én gang inn i spool-filen og hashes. Så sendes de, så minnet holder seg flatt for enhver størrelse. En blob over størrelsesgrensen avvises, og en avbrutt opplasting etterlater ingenting i bøtten.
- **Sjekket på vei ut.** En lesing verifiseres mot hashen sin mens den strømmer. Et ødelagt objekt feiler høylytt i stedet for å gi en kjøring dårlige data.
- **Størrelse.** En enkelt opplasting går opp som en flerdelt overføring på S3 og i blokker på Azure, så den vanlige grensen på 5 GiB for en enkelt forespørsel gjelder ikke.
- **Blob-opprydding.** En gang i timen fjerner en runde blobene ingen rad peker på. Det er en stegutdata lagret som fil fordi den var for stor for databasen, og vedleggene elementer bærer. En blob beholdes så lenge en stegkjøring, delutdata, lagret svar eller arbeidsflyt fortsatt navngir den. Den kan navngi blobben direkte, eller gjennom en lagret utdata som holder vedlegget. En fil som deles av to kjøringer med identisk utdata, blir derfor stående til den siste er borte. Bare blober sist skrevet for mer enn 24 timer siden blir sett på. Å legge inn bytes som allerede er lagret, teller som å skrive dem på nytt etter den første timen. En fil et steg nettopp har lagret og ennå ikke notert, fjernes derfor aldri. En runde som ikke kan lese en lagret utdata, fjerner ingenting. Den skriver én `blobs.collected`-rad i revisjonsloggen med hvor mange filer og byte som gikk. Runden forutsetter at blob-lageret tilhører én instans, altså at workerne og hovedprosessen i én installasjon deler det. To installasjoner pekt mot samme bøtte eller mappe ville fjernet hverandres filer. Gi hver sin egen, og bruk `HOTLOOP_CASCADE_BLOB_S3_PREFIX` til det.
- **Bytte lager senere.** Eksisterende blober blir der de ble skrevet. Flytt dem til det nye lageret før du bytter, for en referanse til en blob det nye lageret mangler, er en manglende fil.

Disse to backendene prøves mot Garage og Azurite i teststakken, med samme samsvarssuite som disklageret. Den dekker skriving og lesing, tomme blober, deduplisering under samtidighet, ødeleggelse, grensen, ugyldige ID-er, sletting, listing og en avbrutt skriving. Den dekker også en strømmet opplasting på 192 MiB med en heap-sjekk.

Hva det betyr for deg: en main som er bygd opp igjen eller byttet ut, finner hver fil kjøringene dens bar med seg, uten å kopiere noe.
