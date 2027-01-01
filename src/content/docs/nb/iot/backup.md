---
title: "Sikkerhetskopier og gjenoppretting"
description: "Ta logiske øyeblikksbilder av databasen, gjenopprett dem med vern mot et nyere skjema, og sikkerhetskopier passordnøkkelen til enhetene adskilt fra dem."
---

:::note[Dekker også det som kommer]
Denne siden tar også med noen ting som er nyere enn HotLoop core 4.33.1, den siste utgivelsen. Deler av dette finnes kanskje ikke i det du har installert. [Utgivelsesnotatene](/nb/releases/) viser hva som har flyttet seg.
:::

HotLoop sikkerhetskopierer dataene fra fabrikken din hver dag og gjenoppretter dem med én kommando. En død disk koster deg da en gjenoppretting, ikke en gjenoppbygging. Det tar logiske øyeblikksbilder av historian, med bare tabelldata, og gjenoppretter dem, siden 4.12.0. Sikkerhetskopier er på som standard, daglig (`HOTLOOP_BACKUP_ENABLED`, `HOTLOOP_BACKUP_INTERVAL` 24h), i binærfilen og i Helm-chartet. De havner under `HOTLOOP_BACKUP_DIR`, som som standard er `backups` i datamappen til HotLoop. Det er `HOTLOOP_DATA_DIR`, ellers `/data` når den er skrivbar, ellers `~/.local/share/hotloop`. En installasjon uten konfigurert sikkerhetskopivolum skriver derfor aldri sikkerhetskopier i stillhet inn i det flyktige filsystemet til en container.

## Hva en sikkerhetskopi gir deg

En sikkerhetskopi er et øyeblikksbilde av hver rad i hver tabell med brukerdata. Hver sikkerhetskopi er en mappe med én fil per tabell og en liten `manifest.json`. Manifestet holder HotLoop-versjonen, migreringene databasen hadde kjørt og tidsstempelet. Det holder også radantallet og kolonnene med typene deres for hver tabell.

## Der sikkerhetskopiene slutter og din egen plan begynner

- **Ikke `pg_dump`/`pg_restore`.** Kjøretidsbildet til Gateway (`gcr.io/distroless/static-debian12:nonroot`) er bevisst en statisk binærfil og ingenting annet. Det har ikke noe skall, ingen pakkebehandler og ingen eksterne binærfiler av noe slag. Alt her går over den samme databasetilkoblingen appen allerede har.
- **Ikke en skjemasikkerhetskopi.** Skjemaet bygges automatisk opp igjen ved hver oppstart (`HOTLOOP_DB_MIGRATE`, på som standard). En sikkerhetskopi tar bare med *dataene* i tabellene, og en gjenoppretting forutsetter alltid at skjemaet først er bygd opp av disse migreringene.
- **Ikke gjenoppretting til et vilkårlig tidspunkt.** Det finnes ikke WAL-arkivering og ingen kontinuerlig replikering her, så en sikkerhetskopi er et øyeblikksbilde fra det øyeblikket den kjørte. Alt som er skrevet etter den og før den neste, er ikke dekket.
- **Ikke lagring utenfor boksen.** Sikkerhetskopimappen (`HOTLOOP_BACKUP_DIR`, støttet av `backup.persistence`-PVC-en i chartet) er fortsatt ett volum i samme klynge. Å få sikkerhetskopiene over på varig, replikert eller frakoblet lagring er driftsansvarliges jobb. Kopier volumet til objektlagring, ta et øyeblikksbilde av PVC-en, eller bruk det infrastrukturen din tilbyr. HotLoop ser på varig lagring som infrastrukturens ansvar og finner ikke opp en flerskyadapter for det.

## Beskytt sikkerhetskopifilene

Sikkerhetskopifiler er sensitive. Filen `users.copy` holder bcrypt-passord- og kiosk-PIN-hasher. `sessions.copy` og `write_audit.copy` holder sesjonsoppføringer og revisjonssporet for skriving. Filene opprettes med modus `0640` (sikkerhetskopimappen med `0750`). En fil som allerede finnes, er en feil og overskrives aldri. Det er et gulv, ikke en erstatning for å beskytte volumet. Hold sikkerhetskopivolumet på lagring som er kryptert i hvile, og begrens hvem og hva som kan lese det. Gi hver kopi utenfor boksen samme omsorg.

Filen `devices.copy` holder adressen og protokollkonfigurasjonen til hver enhet slik de er lagret. Det inkluderer legitimasjonen driverne logger inn med. Hvor lesbar den er, avhenger av nøkkelen, under. Siden 4.15.1 skjuler API-et all enhetslegitimasjon for alle roller, admin inkludert, men en sikkerhetskopifil ligger ikke bak API-et. Se [Innlogging og brukere](/nb/iot/authentication/#hvor-legitimasjon-fortsatt-ligger-i-klartekst).

## Enhetslegitimasjon og den hemmelige nøkkelen

En sikkerhetskopi blir kopiert til en laptop, en delt mappe og en sak, så legitimasjonen i den er kryptert. Nøkkelen ligger aldri i databasen og aldri i en sikkerhetskopi.

- **Med `HOTLOOP_SECRET_KEY_FILE` satt** (chartet setter den, med en nøkkel det lager ved installasjon og beholder gjennom oppgraderinger og avinstallasjoner) er hver nøklet legitimasjon kryptert i databasen. Det dekker `password` for OPC UA-, CODESYS-, MQTT-, HTTP-, MTConnect- og UniFi-enheter, `community` og passfraser for SNMP-enheter, verdiene i HTTP- og MTConnect-headere som API-nøkler, passordet til hver annen MQTT-megler discovery lytter til, og passordet til hvert historian-mål. `devices.copy`, `mqtt_sources.copy` og `historian_targets.copy` holder chifferteksten. Manifestet lister nøkkelen den ble kryptert med som `secretKeyIds`: en id, aldri nøkkelen.
- **Uten den** ligger denne legitimasjonen i databasen og i `devices.copy` i klartekst, og HotLoop sier det i oppstartsloggen. Uten nøkkel kan du ikke lagre UniFi-konsoller, MQTT-meglere med passord eller historian-mål med passord. Sett en og start på nytt, så krypteres alt som allerede er lagret, ved den starten.
- **En legitimasjon skrevet inn i en URL eller en tekst forsegles også**: `mqtt://user:pass@host`, en `?token=`- eller `?api_key=`-spørringsverdi, eller en HTTP-`body` som nevner et passord. En adresse eller et alternativ på en enhet som har en i seg, forsegles helt. Driverne får den tilbake akkurat slik den ble skrevet. En URL uten noe hemmelig i seg forblir lesbar. Uten nøkkel ligger disse i klartekst som resten, og oppstartsloggen sier det. Med nøkkel forsegles alt som allerede er lagret, ved den starten. Passordalternativet er fortsatt det bedre stedet for en.

**Gjenoppretting trenger samme nøkkel.** `--restore-from` sjekker manifestet før den laster en rad, og avviser en sikkerhetskopi kryptert med en nøkkel HotLoop som gjenoppretter, ikke har. Feilen nevner nøkkelen den trenger. Gjenopprett med den nøkkelfilen montert. Hvis nøkkelen er borte for godt, legg til `--restore-keep-unreadable-credentials`. Alt annet kommer tilbake. Hver enhet der legitimasjonen ikke kan åpnes, forblir nede og sier hvilken nøkkel den trenger, til noen skriver inn legitimasjonen på nytt. En sikkerhetskopi tatt før det fantes en nøkkel, gjenopprettes hvor som helst. Legitimasjonen krypteres så snart gjenopprettingen er ferdig.

**Ha nøkkelen et sted sikkerhetskopien ikke er.** En nøkkel som ligger ved siden av sikkerhetskopiene sine, beskytter ingenting. Med chartet er det Secret-en `<release>-secret-key`, som du sikkerhetskopierer separat, som resten av hemmelighetene i klyngen.

## Hva som sikkerhetskopieres, og i hvilken rekkefølge

Hver brukerdatatabell, i avhengighetsrekkefølge for fremmednøkler (en tabell kommer alltid etter alle tabellene dens egne fremmednøkler peker til):

```
devices → tags → tag_latest → alarm_definitions → alarm_state →
alarm_events → automations → automation_runs → blueprints → scripts → script_runs →
recipes → recipe_versions → recipe_applications → events → write_audit →
settings → users → sessions → user_certificates → energy_meters → energy_meter_state →
energy_buckets → fleet_members → report_definitions →
report_runs → entity_state_log → tag_history
```

Denne listen er forkortet, og `backup.Tables` er hele listen, med entitets- og utstyrstabellene og `entity_last_state`. `entity_state_log` i loggboken er partisjonert per måned i begge historikkmodusene. Den står rett før `tag_history`, den eneste tabellen som er større. En gjenoppretting laster radene før noen av månedspartisjonene finnes, så de havner i standardpartisjonen. Når en opptakende Gateway starter, lager vedlikeholdet av loggboken partisjonene for forrige og denne måneden rundt radene som hører hjemme der. Det sletter eldre rader fra standardpartisjonen etter hvert som de passerer oppbevaringstiden, så oppbevaringen når hver gjenopprettet rad. Se [Loggbok](/nb/iot/logbook/).

Skript kommer tilbake med historikken sin. En kjøring sikkerhetskopien fanget midt i, kommer tilbake som `running`. Den første starten til Gateway markerer den som avbrutt, `interrupted by restart`, på samme måte som en kjøring et krasj kuttet av, fordi ingenting gjenopptar en kjøring. Se [Skript](/nb/iot/scripts/).

Oppskrifter kommer tilbake med hver versjon og hver anvendelse. En anvendelse sikkerhetskopien fanget halvveis, kommer tilbake som `applying`. Den første starten til Gateway markerer den som `failed`, med henvisning til call-id-en i skriverevisjonen, fordi ingenting gjenopptar en og ingenting angrer en. Se [Settpunktoppskrifter](/nb/iot/recipes/).

`schema_migrations` er med vilje utelatt: `store.Migrate` bygger den opp igjen, sammen med DDL-en til hver tabell, fra de innebygde migreringene. Den er den eneste oppføringen i `backup.ExcludedTables`, som registrerer hvorfor hver utelatt tabell er utelatt.

Listen vedlikeholdes for hånd, og slik kan en tabell bli lagt til av en migrering og i det stille mangle i alle sikkerhetskopier etterpå. To tester verner mot det, og begge kjører mot en ekte database i begge lagringsmodusene. Tabellene for planlagte rapporter (`report_definitions`, `report_runs`) er de første tabellene som er lagt til under disse vernene. Rapportenes utdatafiler ligger på rapportvolumet og er ikke en del av en databasesikkerhetskopi. `tag_history` lastes sist ved gjenoppretting: den har ingen egen fremmednøkkel og er med god margin den største tabellen, så hver liten konfigurasjonstabell feiler raskt, hvis den skal feile, før det lange trinnet i det hele tatt starter.

**`settings` har ett bevisst unntak.** Raden `history_mode` skrives av `store.ensureHistorySchema` selv, én gang, i det øyeblikket `Migrate` bygger et skjema fra ingenting. Den registrerer om *denne serveren* bygde `tag_history` som en TimescaleDB-hypertabell eller som en nativt partisjonert tabell, noe som er et faktum om databasen `Migrate` nettopp kjørte mot, ikke om fabrikken. Den er utelatt fra både sikkerhetskopien og gjenopprettingen av `settings`: Å gjenopprette den historiske beslutningen til en kildeinstallasjon på et mål med andre egenskaper (eller bare på en fersk `Migrate`-kjøring mot samme type server) ville skrevet om denne raden til å beskrive en form målet ikke har. Målets eget `Migrate` har allerede tatt det riktige valget før `Restore` i det hele tatt ser på `settings`, og det valget blir stående.

## Ta en sikkerhetskopi på forespørsel

- `POST /api/backup` (`backup.run`, bare administrator) tar en sikkerhetskopi akkurat nå og returnerer manifestet.
- `GET /api/backup` (`backup.read`, bare administrator) lister det som ligger på sikkerhetskopivolumet: navn, størrelse på disk og manifestet (tabelliste, radantall, HotLoop-versjon, tidsstempel) for hver enkelt.

Begge er bare for admin ved utelatelse fra operatørrollen, den samme innsnevringen `fleet.restart`/`fleet.config`/`notify.test` allerede bruker på andre operative "gjør det nå"-handlinger eller administrativt avgrensede handlinger. Radantallene i en sikkerhetskopiliste, også `users` og `sessions`, ligner mer på en administrativ diagnose enn på lesingene på anleggsnivå (enheter, tagger, alarmer) operatørrollen skal se, så `backup.read` ble ikke delt ut til en lavere tillatelse slik noen lesinger er; det er et skjønn, ikke en teknisk begrensning, og det er åpent for endring når en ekte operatørarbeidsflyt trenger det.

## Planlegg sikkerhetskopier og bestem hvor lenge de beholdes

`HOTLOOP_BACKUP_INTERVAL` (f.eks. `24h`) kjører en sikkerhetskopi i et fast tak. Det er bevisst et enkelt intervall og ikke en cron-uttrykksparser, fordi det reelle behovet er "ta sikkerhetskopi av dette iblant", og dette prosjektet bygger ingenting for et behov ingen har ennå. Lar du det stå usatt (eller `0`), er planleggeren av; endepunktet på forespørsel virker fortsatt, for en operatør eller en ekstern cron som heller vil utløse det selv.

`HOTLOOP_BACKUP_RETAIN` (standard `7`) beholder de nyeste N sikkerhetskopikatalogene og sletter eldre etter hver vellykket sikkerhetskopi. `0` eller lavere beholder alt, et valg driftspersonell må ta bevisst på et lite volum.

## Gjenopprette en sikkerhetskopi

**På en Gateway i drift gjenoppretter en administrator gjennom API-et eller MCP.** `POST /api/backup/{name}/restore` (`backup.restore`, bare for administratorer) og MCP-verktøyet `restore_backup` tar et navn fra sikkerhetskopilisten. Hver tabell sikkerhetskopien har, tømmes og lastes fra den i én transaksjon, så en sikkerhetskopi skjemaet ikke kan romme, eller en feil underveis, lar databasen stå akkurat som den var. Ved commit forsegles lagrede enhetspåloggingar med denne HotLoops nøkkel, og kjøretiden laster seg på nytt på det gjenopprettede anlegget. En valgfri body, `{"keepUnreadableCredentials": true}`, gjenoppretter en sikkerhetskopi med påloggingsdata forseglet med en nøkkel denne HotLoop ikke har; hver slik enhet ber da om påloggingen sin på nytt. Sesjonstabellen er en del av sikkerhetskopien, så de som var pålogget kommer tilbake slik de var da den ble tatt.

På en ny boks, eller med ingenting i gang, er den samme gjenopprettingen et flagg på binæren, kjørt én gang mot en nymigrert, tom database:

```sh
hotloop --restore-from=/data/backups/20260918T220000Z
```

En standby gjør det samme ved hver oppstart med `--restore-latest-if-empty=/data/backups`: den laster den nyeste sikkerhetskopien i mappen bare når databasen ikke inneholder noe av disse dataene, og avslutter med 0 uten å røre noe når den gjør det, når mappen ikke har noen sikkerhetskopi ennå, eller når den nyeste fortsatt kommer inn (en sikkerhetskopi teller når manifestet er der, og manifestet skrives sist). En sikkerhetskopi den ikke kan laste, fra et nyere skjema eller forseglet med en nøkkel dette HotLoop ikke har, er en feil, og poden starter ikke tom. Chartet kjører den som en init-container når `backup.restoreLatestIfEmpty` er true, noe EmberCORE setter på den andre installasjonen i et redundanspar.

Hva dette gjør, i rekkefølge:

1. Laster konfigurasjonen og kobler til databasen akkurat som en vanlig oppstart: `store.Open` kjører de samme migreringene og bygger skjemaet gjenopprettingen straks laster data inn i.
2. **Avviser en sikkerhetskopi den ikke kan laste uten å miste noe**: en tatt med et nyere skjema enn denne databasens, eller en med en tabell eller kolonne denne versjonen ikke lenger har. Begge kontrolleres før en eneste rad lastes. Se «Gjenopprette til en annen versjon» nedenfor.
3. **Flagget nekter hvis en måltabell allerede har data** utover det `Migrate` selv nettopp la inn (den ene `history_mode`-raden i `settings`), så en tabell med selv én eksisterende rad stopper hele gjenopprettingen før noen `COPY FROM STDIN` kjører. API-ruten er måten å gjenopprette over en database som har data.
4. Laster hver tabell, i avhengighetsrekkefølge, i én enkelt transaksjon, inn i kolonnene manifestet oppgir.
5. Nullstiller den underliggende sekvensen for hver tabell med `bigserial`-primærnøkkel (`tags`, `alarm_events`, `automation_runs`, `events`, `write_audit`, `sessions`) til én over den høyeste gjenopprettede iden: `COPY FROM STDIN` laster eksplisitte id-verdier uten å røre sekvensen, så å hoppe over dette ville latt den aller neste vanlige innsettingen kollidere med en gjenopprettet rad.
6. Teller hver tabell på nytt og sammenligner med manifestets radantall, i den samme fortsatt åpne transaksjonen.
7. Committer først når hvert antall stemte. En avvikende verdi, eller en feil i et tidligere trinn, ruller hele transaksjonen tilbake. Måldatabasen forblir akkurat så tom som den ble funnet, aldri delvis lastet.
8. Avslutter. Ingenting annet i prosessen starter: ingen polling-planlegger, ingen alarmmotor, ingen API-server. En gjenoppretting har ingen bruk for noen av dem, og å starte kjøretiden mot en database midt i gjenoppretting ville vært en fare i seg selv.

### Bytte til PostgreSQL 17

Denne sikkerhetskopien tas av appen som kjører, over forbindelsen til databasen som kjører, så den kan ikke være sikkerhetskopien for byttet fra PostgreSQL 16 til 17: det byttet skjer før databasen starter. Selve oppgraderingens sikkerhet er at den aldri skriver til PostgreSQL 16-katalogen, som den beholder hel som `pgdata.pg16` (siden om k3s og Helm, «PostgreSQL 17»). Ta likevel denne sikkerhetskopien på den gamle utgaven før du oppgraderer, for den er kopien som ligger utenfor enheten. Å gjenopprette den på den nye databasen er den vanlige gjenopprettingen nedenfor: den bærer rader, ikke motoren, så den bryr seg ikke om hvilken hovedversjon som skrev dem.

### Gjenopprette til en annen versjon

Utgaven du gjenoppretter med, er sjelden den som tok sikkerhetskopien. Sikkerhetskopien ble tatt for måneder siden med det som kjørte da, og enheten du bygger opp igjen, kjører dagens. Her er hva som gjenopprettes på hva.

**En eldre sikkerhetskopi på en nyere HotLoop: ja.** Det er tilfellet som teller, og det er testet fra hvert skjemanivå som har vært, `0001_core` til i dag, på TimescaleDB og på vanlig PostgreSQL, med appen startet etterpå.

- Hvert manifest registrerer hver tabells kolonner, navn og typer. Gjenopprettingen laster hver fil inn i nøyaktig disse kolonnene, etter navn. En kolonne lagt til siden sikkerhetskopien får standardverdien sin. `entity_id`, `service` og `call_id` i `write_audit` kommer tilbake tomme på hver revisjonsrad fra før entitetstjenestene, som er det de radene var: vanlige tag-skrivinger.
- En tabell lagt til siden sikkerhetskopien forblir tom, og appen fyller det den kan ved oppstart. Entitetsregisterets første synkronisering gir hver gjenopprettet tag sin leseentitet, hver aktivert tag sin kontrollentitet og hver alarmdefinisjon sin alarmentitet, med navnene registeret ville gitt dem. Enheter fra en sikkerhetskopi eldre enn utstyrstreet plasseres i det etter sted-, område- og linjeteksten under selve gjenopprettingen, på samme måte som oppgraderingen plasserte dem. Det som aldri var i sikkerhetskopien, kan ikke komme tilbake: etiketter, sammensatte entiteter og entitetsnavn en operatør tilpasset etter at sikkerhetskopien ble tatt.

**En nyere sikkerhetskopi på en eldre HotLoop: nei, avvist.** Manifestet registrerer hver migrering sikkerhetskopiens database hadde kjørt. Hvis det har en denne databasen aldri har kjørt, stopper gjenopprettingen før den laster en rad og sier det:

```
refusing to restore: this backup was taken by HotLoop <its version> with the
database schema at <its newest migration>, which is newer than this database's
schema at <this database's newest migration> (HotLoop <this version>). ...
Restore it with HotLoop <its version> or a later release
```

«Nyere» betyr migreringer, ikke versjonsstrenger. En versjonsstreng sier hvilken binærfil som tok sikkerhetskopien, og utviklerbygg, kandidatutgaver og hurtigfiks-grener gjør sammenligningen av dem til et gjetningsspill. Migreringene sier hva skjemaet faktisk var, og de sammenlignes som en mengde, så en manglende migrering fanges uansett hvor den ligger i rekkefølgen. Versjonene står i meldingen fordi versjonen er det du kan handle på: hvilken utgave du skal gjenopprette med.

**En sikkerhetskopi med en kolonne denne versjonen ikke lenger har: avvist, med navn.** Den dagen en migrering fjerner, omdøper eller endrer typen på en kolonne, har en sikkerhetskopi fra før den data den nye tabellen ikke har plass til. Gjenopprettingen gjetter ikke. Den navngir hver slik kolonne, i alle tabeller, før den laster noe:

- en kolonne den kjørende tabellen ikke har, avvises, med mindre `backup.columnRenames` knytter den til det nye navnet. En migrering som omdøper en kolonne legger til den oppføringen, og en test som gjenoppretter en sikkerhetskopi fra før den, i samme endring. Det finnes ingen omdøpinger i dag, så tabellen er tom;
- en kolonne der typen er endret, avvises. Binær COPY bærer ingen typer, så bytene ville blitt lest som den nye typen eller avvist halvveis;
- en kolonne som den kjørende tabellen har lagt til som `NOT NULL` uten standardverdi, avvises, fordi ingenting kan fylle den.

Utveien er den samme for alle tre: gjenopprett med utgaven som tok sikkerhetskopien, og oppgrader deretter den databasen på stedet, som er måten migreringen var ment å møte de dataene på.

Å laste etter navn dekker også endringen ingen legger merke til: en kolonne som er fjernet og lagt til igjen, eller en tabell som er bygd om, slik at kolonnene står i en annen rekkefølge. Å laste etter posisjon ville lagt en kolonnes verdier inn i en annen uten feil hver gang typene passer. Etter navn havner hver der den hører hjemme.

**Sikkerhetskopier tatt før manifestene registrerte noe av dette** (hver sikkerhetskopi tatt før denne utgaven) har ingen kolonnelister og intet skjema. De gjenopprettes likevel:

- Uten kolonnelister faller gjenopprettingen tilbake på posisjon. En fil med færre kolonner enn tabellen går inn i tabellens første kolonner, og resten får standardverdiene. Det stemmer for alle skjemaer så langt, fordi hver migrering til nå bare har lagt til kolonner, og `ALTER TABLE ADD COLUMN` legger alltid til sist. En fil med flere kolonner enn tabellen avvises av PostgreSQL selv.
- Uten skjema antar gjenopprettingen at sikkerhetskopien er så ny den mulig kan være: `0007_service_audit.sql`, den nyeste migreringen det fantes da manifestene begynte å registrere den. Den antakelsen kan bare avvise en gjenoppretting som ville virket, aldri slippe gjennom en som ikke ville. I praksis avviser den ingenting, fordi enhver HotLoop med denne sjekken allerede har kjørt hver migrering fram til den.

Den første sikkerhetskopien denne utgaven tar, registrerer alt, så reserveløsningen betyr bare noe for sikkerhetskopier som allerede ligger på et sikkerhetskopivolum.

### Gjenopprettingsprosedyre, trinn for trinn

1. Få sikkerhetskopikatalogen over på maskinen eller volumet `hotloop`-binærfilen i måldriftsmiljøet kan lese: dette er punktet der driftspersonellets egen kopi av sikkerhetskopivolumet utenfor enheten kommer inn igjen.
2. Pek `HOTLOOP_DB_*` mot **mål**databasen. Den må være nåbar og ikke ha data ennå i noen av de sikkerhetskopierte tabellene (en splitter ny, tom database er det normale; skjemaet bygges i trinn 3).
3. Kjør `hotloop --restore-from=<path to the backup directory>`.
4. Les den siste logglinjen: `restore complete` med tabell- og radantall, eller en feil som forklarer nøyaktig hva som ble avvist og hvorfor.
5. Start `hotloop` som vanlig mot den samme databasen.

## Flytte mellom databaser

En sikkerhetskopi er det samme uansett hvilken database som tok den: PostgreSQLs binære COPY-filer og et manifest som navngir hver kolonnes Postgres-type. Å flytte et anlegg fra en database til en annen er derfor en sikkerhetskopi på den gamle og en gjenoppretting inn i den nye. Ingenting mer.

- **SQLite til Postgres eller TimescaleDB.** For en boks som har vokst ut av filen sin: ta en sikkerhetskopi, pek `HOTLOOP_DB_*` mot den nye serveren (`HOTLOOP_DB_TYPE=postgres`), gjenopprett. På en TimescaleDB-server havner historikken i en hypertabell.
- **Postgres eller TimescaleDB til SQLite.** For en fabrikk som går ned på en liten boks, gjør det samme andre veien, med `HOTLOOP_DB_TYPE=sqlite`.
- **Vanlig Postgres til TimescaleDB, og tilbake.** Historikkmodusen er klebrig, så å peke en Gateway mot en IoT-enhets vanlige Postgres beholder partisjonene. For å få en hypertable, gjenopprett inn i en fersk TimescaleDB. Motsatt vei får du partisjoner.

Det som kontrolleres på vei inn, er det som kontrolleres for enhver gjenoppretting: hver kolonne etter navn og type mot målet, med SQLites kolonner lest som sine Postgres-typer, slik at en sikkerhetskopi fra den ene gjenopprettes inn i den andre eller avvises av samme grunn som ellers. `history_mode` kopieres aldri: målet beholder det sine egne migreringer bestemte. Sekvensene blir riktige på begge: på Postgres flytter `fixSequences` dem, og SQLites AUTOINCREMENT flytter seg selv forbi enhver id gjenopprettet inn i den.

## Ta et øyeblikksbilde før en oppdatering

På som standard (`snapshot.enabled` i chartet, krever `backup.enabled`). Når en Helm-oppgradering flytter releasen til en annen chart-versjon, kjører en Job før oppgradering `hotloop --snapshot-to=/data/backups/snapshots/<the version it left>` før noe endres, og legger igjen en markør-ConfigMap kalt `<release>-snap-<version>` (punktum som bindestrek) når øyeblikksbildet er helt. Øyeblikksbildet er en sikkerhetskopi som alle andre, tatt i én konsistent lesing og lagret i en egen mappe slik at oppbevaringen av de daglige sikkerhetskopiene aldri teller eller sletter det.

- **Ingen migrering kjører først.** Jobben er det nye imaget pekt mot den gamle databasen, så den åpner databasen uten å migrere, og tar sikkerhetskopi av tabellene databasen har: en tabell den nye releasen legger til er ikke der og har ingenting å miste. Det betyr også at den første oppdateringen til en release som har denne funksjonen er dekket, selv om releasen som forlates ikke har øyeblikksbilde-kommandoen.
- **Et øyeblikksbilde som ikke kan tas, stopper oppdateringen.** Ingenting endres uten ett.
- **Tilbakerullingen setter dataene tilbake.** Dashbordets ett-trykks tilbakerulling til en versjon der markøren finnes, setter `snapshot.restore`, og chartet kjører `hotloop --snapshot-restore` i en init-container, etter at databasen svarer og før appen starter, med den nyere poden borte. Den erstatter alle tabeller øyeblikksbildet har i én transaksjon, nøyaktig som API-ets gjenoppretting, og legger igjen `.restored` i øyeblikksbildets mappe med navnet på bildet den satte tilbake, så en pod-omstart aldri legger samme øyeblikksbilde over det anlegget har skrevet siden. Det anlegget skrev etter oppdateringen og før tilbakerullingen, erstattes av øyeblikksbildet: øyeblikksbildet er punktet tilbakerullingen går tilbake til.
- **Hva den kan nå.** Gjenopprettingen er en del av chartet du ruller tilbake til, så den første tilbakerullingen som bringer data tilbake, går til en versjon som har denne funksjonen.

## Slå sikkerhetskopier av og på

En admin slår den av eller på igjen under Innstillinger, Innebygde tjenester, eller med `save_settings` i MCP (`ui.backupEnabled`, true eller false). Av stopper planen og knappen Kjør sikkerhetskopi (sikkerhetskopirutene svarer at sikkerhetskopiering er slått av); på starter en ny plan fra det øyeblikket. Sikkerhetskopiene som allerede er tatt, blir liggende på volumet i begge tilfeller. Valget lagres i databasen, går foran `HOTLOOP_BACKUP_ENABLED` og består gjennom en omstart og en oppgradering; variabelen er bare standarden for en installasjon som aldri har valgt. Oppføringen viser om den kjører, og når den er på og ikke kjører, hvorfor (en sikkerhetskopi kunne ikke starte). Hver endring står i systemloggen med hvem som gjorde den.

## Konfigurasjon

| Variabel | Standard | <span class="sr-only">Detaljer</span> |
|---|---|---|
| `HOTLOOP_BACKUP_ENABLED` | `true` | På i binæren og chartet; `false` slår av timeplanen og API-rutene. Et valg gjort i Innstillinger går foran |
| `HOTLOOP_BACKUP_DIR` | `/data/backups` | Hvor sikkerhetskopier skrives; ment å være en PVC (`backup.persistence` i chartet) |
| `HOTLOOP_BACKUP_RETAIN` | `7` | De nyeste N sikkerhetskopiene beholdes; `0` eller lavere beholder alt |
| `HOTLOOP_BACKUP_INTERVAL` | ikke satt | f.eks. `24h`; ikke satt betyr bare på forespørsel |

`--restore-from=<dir>` er et kommandolinjeflagg på `hotloop`-binærfilen, ikke en miljøvariabel, se «Gjenopprette en sikkerhetskopi» ovenfor.

## Det det har kjørt mot

HotLoop er kjørt mot ekte utstyr og ekte servere, og på bare metal 2026-11-17.
