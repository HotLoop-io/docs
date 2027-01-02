---
title: "Historian-mål"
description: "Skriv hver måling HotLoop lagrer også til anleggets egen PostgreSQL, TimescaleDB, SQL Server, InfluxDB, MySQL eller MariaDB."
---

Anlegget ditt har allerede en database. IT tar sikkerhetskopi av den, patcher den, peker Power BI mot den og svarer for den i en revisjon. HotLoop beholder også sin egen historikk, og den blir. Ingen bør ta i bruk en andre database for å få en trend, så HotLoop skriver historikk ut til din også.

Hver måling den innebygde historian beholder, går til hvert mål. Det er de samme målingene, etter samme dødbånd, med samme kvalitet. En trend tegnet fra målet og en tegnet i HotLoop stemmer, fordi de er de samme radene.

Mål finnes i HotLoop IoT, Edge og Gateway. Relay har ingen egen historikk å ta et mål igjen fra. Hele jobben dens er å få målinger til en Gateway, som kan skrive dem hvor som helst.

HotLoop skriver til disse databasene:

| Type | Versjoner testet mot | <span class="sr-only">Detaljer</span> |
|---|---|---|
| PostgreSQL og TimescaleDB | PostgreSQL 16 med TimescaleDB 2.30 | [nedenfor](#postgresql-og-timescaledb) |
| Microsoft SQL Server | SQL Server 2025 CU9 | [nedenfor](#microsoft-sql-server) |
| InfluxDB 2 og 3 | InfluxDB 2.9.1 og InfluxDB 3 Core 3.12.0 | [nedenfor](#influxdb-2-og-3) |
| MySQL og MariaDB | MySQL 26.7.0 og MariaDB 13.0.2 | [nedenfor](#mysql-og-mariadb) |
| Kafka-API (hendelsesstrøm) | Apache Kafka 4.4.0 og Redpanda 26.2.6; gjensidig TLS, Kerberos, OAuth og Avro-, JSON Schema- og Protobuf-registre på Apache Kafka 4.4.0 | [nedenfor](#kafka-api-hendelsesstrøm) |
| Amazon S3 og S3-kompatible lagre | Garage 2.4.1 (signert i en egen region); Amazon S3 selv er neste | [nedenfor](#amazon-s3-og-s3-kompatible-lagre) |
| Azure Event Hubs og Microsoft Fabric Eventstream | Apache Kafka 4.4.0 med tjenestenes innlogging; selve Azure-tjenestene er neste | [nedenfor](#azure-event-hubs-og-microsoft-fabric) |

## Legg til et mål

Gå til **Settings, Historian targets, Add a target**, eller kall `POST /api/historian/targets` (se [HTTP API-et](/nb/iot/api/#historian-mål)). Bare en admin kan legge til ett. Et mål er et sted anleggsdata går, og å bestemme hvor, er en admins avgjørelse. Alle som kan lese innstillingene, ser målene og hvordan hvert enkelt har det.

Et mål er en type, en adresse (`host` eller `host:port`), en database, en tabell og en innlogging. HotLoop forsegler passordet med samme nøkkel som enhetslegitimasjon (`HOTLOOP_SECRET_KEY_FILE`, se [Backups and restore](/nb/iot/backup/)). API-et returnerer det aldri. Uten nøkkel avvises et mål med passord. En databaseinnlogging i klartekst i en sikkerhetskopi er nøyaktig det den nøkkelen finnes for å hindre.

HotLoop lager tabellen hvis den ikke finnes. Anta at tabellen finnes og HotLoop ikke lagde den, så den mangler de seks kolonnene nedenfor. Målet er da nede og sier hvilke kolonner som mangler. Det slår å avvise hver måling én etter én.

## Sjekk hva som havner i tabellen til målet

Tabellen har de samme seks kolonnene HotLoops egen historikk har, så en spørring skrevet for den ene leser den andre:

| Kolonne | <span class="sr-only">Detaljer</span> |
|---|---|
| `ts` | Når målingen ble tatt, UTC, til mikrosekundet |
| `device_id` | Enheten |
| `tag_name` | Taggen |
| `value` | Tallet, eller tomt for en tekstmåling |
| `string_val` | Teksten, eller tomt for et tall |
| `quality` | `good`, `bad` eller `uncertain` |

Primærnøkkelen er `(device_id, tag_name, ts)`. Enhet og tag kommer først, fordi en trend spør om én tag over tid. Nøkkelen er også grunnen til at det er harmløst å sende en måling to ganger: det er én rad. Innhentingen nedenfor bygger på det.

## Hva som skjer med målingene når et mål er nede

Her er nøyaktig hva som skjer når et mål er nede, fordi dette er delen som betyr noe.

**Pollingen venter aldri på et mål.** Målinger går til et mål gjennom en kø i minnet, dimensjonert som den innebygde historians (`HOTLOOP_HISTORIAN_QUEUE_SIZE`). Å levere fra seg en måling blokkerer aldri. En full kø dropper sin eldste måling for å gjøre plass. Den innebygde historian følger samme regel av samme grunn. En ubegrenset kø på en pod med minnegrense er en OOM-kill. Du mister bakloggen, de levende dataene og prosessen. Et mål bak en brannmur som sluker hver pakke, er testet til å ikke holde opp noe. Pollingen, den innebygde historian og en nedstengning fortsetter alle.

**Det tar igjen når det er tilbake.** Det som ventet i køen, går først. Så kommer målingene køen måtte droppe, hentet fra HotLoops egen historikk, som har hver eneste. Du dimensjonerer ingen andre kopi på disk og fyller ingen. Innhentingen virker så lenge HotLoop beholder historikken sin (`HOTLOOP_HISTORIAN_RETENTION_DAYS`, 90 dager som standard).

**En omstart midt i glemmer ikke.** Det et mål skylder, er et tidsrom skrevet i raden dets. Det er ikke en haug med målinger i minnet. En ren stopp skriver ned nøyaktig hva som er skyldt. Et krasj kan ikke det, så HotLoop skriver ned hvor problemet startet, uten slutt. Den gjør det i det øyeblikket et mål går ned eller begynner å droppe. Neste oppstart sender alt fra der.

**Det sier høyt hva det ikke kan sende.** To ting kan ikke tas igjen, og begge havner i systemloggen, med hvor mange og når:

- Målinger som er eldre enn HotLoops egen oppbevaringstid når målet er tilbake. De er borte fra HotLoop også, og loggen navngir det nøyaktige området.
- Målinger målets database rett og slett avviser. Et eksempel er en verdi kolonnen ikke kan holde, eller en sjekkbegrensning noen la på tabellen. HotLoop deler batchen til den finner målingene databasen ikke tar. Én dårlig måling holder aldri opp resten, og HotLoop teller de som avvist. Den sier det høyst én gang i minuttet, fordi en tag databasen ikke kan holde, avvises ved hver polling.

En database som ikke slipper HotLoop inn i det hele tatt, er **nede**, aldri «avviser». Det dekker et feil passord, ingen rett til å sette inn og en tabell som mangler en kolonne. Målingene venter, og i det øyeblikket noen retter det, lander de. HotLoop gir opp en måling bare når avvisningen gjelder selve målingen.

En database som tar imot tilkoblingen og aldri svarer, er **nede** også, og HotLoop holder høyst tre ventende forsøk på den. Statusen sier hvorfor, og neste forsøk starter i det øyeblikket ett av de tre slutter. En anleggsboks med en database som henger en hel dag, holder jevnt tre åpne tilkoblinger og ingen voksende haug.

Hvert trinn havner i systemloggen, under emnet `historian/<id>`:

```
warning  Historian target plant-pg (Plant historian) is down: dial tcp 10.20.0.9:5432: connect: connection refused.
         Readings wait in memory, up to 50000 of them; past that they're sent from HotLoop's own history when it's back.
info     Historian target plant-pg is back after 41m12s down. What waited in memory goes first.
warning  Historian target plant-pg couldn't keep up, and its queue dropped readings taken between
         2026-10-03T10:12:40Z and 2026-10-03T10:43:19Z (182211 readings dropped since HotLoop started).
         They go out from HotLoop's own history next.
info     Historian target plant-pg caught up: 182211 readings taken between 2026-10-03T10:12:40Z and
         2026-10-03T10:43:19Z went out from HotLoop's own history.
```

Settings-kortet viser det samme live. Det viser tilstanden (`writing`, `catching up`, `down`, `off`) og hvorfor det er nede. Det viser hvor mye som venter og hva som fortsatt er skyldt.

Innhentingen venter ett minutt bak den nyeste målingen den skylder. Den venter også på at den innebygde historian skal henge med. En måling som fortsatt står i den køen, er ikke i databasen ennå. Å lese forbi den ville hoppet over den for godt.

## Slå et mål av, endre det eller fjern det

Slått av får et mål ingenting og skylder ingenting for tiden det er av. Det det allerede skyldte, forblir skyldt. En endring (et nytt passord, en ny adresse) starter målet på nytt med de nye innstillingene. Det det skyldte, er fortsatt skyldt. Å fjerne et mål glemmer hva det skyldte, og det det allerede holder, blir i databasen sin.

Bare HotLoop-en som serverer grensesnittet, skriver til mål. En `--mcp-stdio`-hjelper som kjører ved siden av, gjør det ikke, fordi alt ville gått ut to ganger.

## PostgreSQL og TimescaleDB

```json
{"id":"plant-pg","name":"Plant historian","kind":"postgres","address":"db.plant.local","database":"plant",
 "username":"hotloop","password":"...","useTls":true}
```

- Porten er 5432 som standard, og tabellen `hotloop_history`. Tabellen kan ha et skjema (`history.hotloop`), som må finnes.
- Hvis databasen har TimescaleDB-utvidelsen, er tabellen HotLoop lager, en hypertabell på `ts`. Hvis det å gjøre den til det feiler, forblir tabellen vanlig og tar fortsatt hver måling, og systemloggen sier hvorfor.
- Innloggingen må kunne koble til, lage tabellen første gang og sette inn i den. Du kan lage tabellen selv, med de seks kolonnene ovenfor. Innloggingen trenger ikke noe mer. En innlogging som kan lese tabellen men ikke sette inn, er et mål som er nede. Det er ikke ett som avviser målinger.
- `useTls` sjekker serverens sertifikat (`sslmode=verify-full`), mens `insecureSkipVerify` krypterer uten å sjekke det (`sslmode=require`). Uten `useTls` er tilkoblingen ikke kryptert (`sslmode=disable`).
- NaN og uendelighetene går inn som de er, fordi `double precision` holder dem.
- Setninger klargjøres ikke, så en PgBouncer i transaksjonsmodus foran databasen er i orden.

Her er tabellen, hvis du heller vil lage den selv:

```sql
CREATE TABLE hotloop_history (
    ts         timestamptz      NOT NULL,
    device_id  text             NOT NULL,
    tag_name   text             NOT NULL,
    value      double precision,
    string_val text,
    quality    text             NOT NULL,
    PRIMARY KEY (device_id, tag_name, ts)
);
```

## Microsoft SQL Server

```json
{"id":"plant-sql","name":"Plant historian","kind":"sqlserver","address":"sql.plant.local","database":"plant",
 "username":"hotloop","password":"...","useTls":true}
```

- Porten er 1433 som standard, og tabellen `hotloop_history` i `dbo`-skjemaet. Et skjema foran (`history.hotloop`) brukes som oppgitt, og må finnes.
- Databasen må finnes, fordi HotLoop lager tabellen og ikke databasen.
- Tabellen HotLoop lager, har `ts` som `datetime2(6)` og navnene som `nvarchar`. Den har `value` som `float` og `string_val` som `nvarchar(max)`. Primærnøkkelen er `(device_id, tag_name, ts)`. Den nøkkelen er grunnen til at et tagnavn kan være høyst 380 tegn. HotLoop avviser et lengre som en måling og sier det, fordi en klynget nøkkel kan være 900 byte.
- Innloggingen må kunne koble til, lage tabellen første gang og sette inn i den. Du kan lage tabellen selv, med de seks kolonnene. En innlogging som kan lese tabellen men ikke sette inn, er et mål som er nede. Det er ikke ett som avviser målinger.
- **NaN og uendelighetene går inn med tid og kvalitet og uten tall.** SQL Servers `float` kan ikke holde dem, så målingen er der og `value` er NULL.
- SQL Server krypterer selve innloggingen, så passordet krysser aldri i klartekst. `useTls` krypterer målingene også og sjekker serverens sertifikat. `insecureSkipVerify` krypterer uten å sjekke det.
- En måling som allerede er der, hoppes over, så å sende én to ganger er én rad.

Her er tabellen, hvis du heller vil lage den selv:

```sql
CREATE TABLE dbo.hotloop_history (
    ts         datetime2(6)  NOT NULL,
    device_id  nvarchar(64)  NOT NULL,
    tag_name   nvarchar(380) NOT NULL,
    value      float         NULL,
    string_val nvarchar(max) NULL,
    quality    varchar(16)   NOT NULL,
    CONSTRAINT PK_hotloop_history PRIMARY KEY CLUSTERED (device_id, tag_name, ts)
);
```

## MySQL og MariaDB

```json
{"id":"plant-mysql","name":"Plant historian","kind":"mysql","address":"mysql.plant.local","database":"plant",
 "username":"hotloop","password":"...","useTls":true}
```

Én type dekker begge. De snakker samme protokoll og tar de samme setningene her, og begge kjøres i testpakken.

- Porten er 3306 som standard, og tabellen `hotloop_history`. Et navn med databasen foran (`other.hotloop`) brukes som oppgitt. Databasen må finnes, fordi HotLoop lager tabellen og ikke databasen.
- Tabellen HotLoop lager, er InnoDB. Dens `ts` er `DATETIME(6)` i UTC, dens `value` er `DOUBLE` og dens `string_val` er `LONGTEXT`. Primærnøkkelen er `(device_id, tag_name, ts)`. Navnene er `utf8mb4_bin`. HotLoops tagnavn skiller store og små bokstaver og serverens standard-collation gjør det ikke, så `Temp` og `TEMP` ville vært én nøkkel. Den nøkkelen er grunnen til at et tagnavn kan være høyst 512 tegn. HotLoop avviser et lengre som en måling og sier det.
- **INSERT er det eneste privilegiet den trenger** når tabellen er der. Legg til CREATE første gang hvis du heller vil at HotLoop skal lage tabellen. HotLoop leser ikke tabellen, og den bruker ikke `ON DUPLICATE KEY UPDATE`, som også ville bedt om UPDATE. En måling som allerede er der, er en duplikat på primærnøkkelen, og HotLoop hopper over den.
- **NaN og uendelighetene går inn med tid og kvalitet og uten tall.** `DOUBLE` kan ikke holde dem, så `value` er NULL.
- En duplikat på en annen unik indeks noen la til, er ikke den samme målingen. HotLoop avviser den og sier det, som en sjekkbegrensning.
- `useTls` krypterer og sjekker serverens sertifikat, mens `insecureSkipVerify` krypterer uten å sjekke det. Uten `useTls` krysser passordet fortsatt ikke i klartekst. MySQL 8s standardinnlogging sender det kryptert med serverens nøkkel. Hvem som helst i midten kan derimot bytte den nøkkelen. Si `useTls` for alt som ikke ligger på anleggets egen ledning.

Her er tabellen, hvis du heller vil lage den selv:

```sql
CREATE TABLE hotloop_history (
    ts         DATETIME(6)  NOT NULL,
    device_id  VARCHAR(64)  CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL,
    tag_name   VARCHAR(512) CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL,
    value      DOUBLE       NULL,
    string_val LONGTEXT     CHARACTER SET utf8mb4 NULL,
    quality    VARCHAR(16)  NOT NULL,
    PRIMARY KEY (device_id, tag_name, ts)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
```

## InfluxDB 2 og 3

```json
{"id":"plant-influx","name":"Plant historian","kind":"influxdb","address":"influx.plant.local:8086",
 "org":"plant","database":"hotloop","password":"<an API token>","useTls":true}
```

Ett mål snakker med InfluxDB 2 og InfluxDB 3, over vanlig HTTP (`/api/v2/write`, linjeprotokoll, mikrosekund-tidsstempler). Begge svarer på den, så det finnes ingen driver å feste og ingenting å velge.

- Porten er 8086 som standard, InfluxDB 2s. InfluxDB 3 lytter på 8181 med mindre du har endret det, så oppgi porten.
- `database` er bucketen. `org` er InfluxDB 2s organisasjon, og InfluxDB 2 vil ha en. Uten den er hver skriving en 400 som sier det, og målet er nede med den meldingen. InfluxDB 3 har ingen organisasjoner, så utelat den.
- `password` er API-tokenet, og det trenger skriving på bucketen (InfluxDB 2) eller på databasen (InfluxDB 3). HotLoop lager ikke bucketen. En bucket som ikke finnes, er en 404, som er målet nede og ikke avviste målinger. InfluxDB 3 lager en database når det skrives til en.
- `table` er målingen (measurement), `hotloop_history` med mindre du sier noe annet.
- En måling er et punkt. Enheten og taggen er tagger, så hver HotLoop-tag er én serie. Tallet (`value`) eller teksten (`string_val`) og kvaliteten (`quality`) er felt. Å sende en måling to ganger overskriver seg selv.
- **NaN og uendelighetene går inn med tid og kvalitet og uten `value`-felt.** Linjeprotokollen kan ikke skrive dem.
- InfluxDB holder et felts type for godt (per shard i 2, per kolonne i 3). Anta at noe annet allerede skrev et tall i `string_val` eller tekst i `value`. HotLoops målinger av den andre typen avvises da, telles og navngis i systemloggen. Resten går inn.
- En 401 eller 403 er målet nede og ikke en avvisning. Det betyr et token HotLoop ikke kjenner, eller ett som ikke kan skrive. HotLoop kaster ingenting, og målingene går inn i det øyeblikket tokenet er riktig.
- `useTls` bytter til `https` og sjekker sertifikatet, og `insecureSkipVerify` sjekker det ikke.

### Fra chartet

En utrulling kan navngi sin InfluxDB, så ingen trenger å legge den til i Settings. I chartet er det `historian.influx`: `address` (host:port), `database` (bucketen), `org` og `existingSecret` som holder API-tokenet. Den er på som standard og venter på en adresse, slik edge-utgiveren venter på en megler. Ved oppstart lager HotLoop et mål navngitt av `historian.influx.id`. Det er `influxdb` med mindre du endrer det. Hvis målet allerede er der, oppdaterer HotLoop det.

Chartet eier det det navngir: adressen, bucketen, organisasjonen og tokenet. Et mål noen slo av i Settings, forblir av. Unified namespace-starteren i EmberNET App Store fyller disse ut. Den bruker InfluxDB-en den installerer ved siden av HotLoop og Grafana, så historikken lander der Grafana leser.

## Kafka-API (hendelsesstrøm)

Et Kafka-mål er en strøm og ikke en database. Hver måling historian beholder, går til et Kafka-emne. Gi det et andre emne, så går hver linje HotLoop skriver til sin egen systemlogg dit også. Det dekker alarmer, enheter som går opp og ned, og konfigurasjonsendringer. Det snakker Kafka API-et, så Apache Kafka, Redpanda og alt annet som svarer på den protokollen, tar det. Det bruker den samme køen og den samme innhentingen fra HotLoops egen historikk som hvert annet mål. Det gir det samme løftet også: en megler som er nede, forsinker ingenting.

```json
{"id":"plant-stream","name":"Plant event stream","kind":"kafka","address":"kafka1.plant.local:9093,kafka2.plant.local:9093",
 "table":"hotloop.tags","username":"hotloop","password":"...","useTls":true,
 "options":{"sasl":"scram-sha-512","caCert":"-----BEGIN CERTIFICATE-----...","eventsTopic":"hotloop.events"}}
```

- `address` er en liste over meglere, kommaseparert, port 9092 med mindre oppgitt. Én er nok å starte fra, fordi megleren sier hvor resten er.
- `table` er emnet for målinger (`hotloop.tags` med mindre du sier noe annet). `options.eventsTopic` er emnet for hendelser. Det er `hotloop.events` når du legger til målet fra skjemaet eller utelater det i API-kallet. Det er tomt for ingen hendelser. De to kan ikke være samme emne.
- HotLoop lager emnene hvis de ikke finnes, med meglerens egne standard partisjoner og replikering. En innlogging som ikke kan lage dem, er et mål som er nede med meglerens begrunnelse. Lag emnene først hvis dine ikke kan det.
- `options.sasl` er `scram-sha-512`, `scram-sha-256` eller `plain`, med `username` og `password`. PLAIN sender passordet som det er, så HotLoop avviser det uten `useTls`. En innlogging megleren avviser, er **nede**, med «the broker refused the login» i statusen. Det er aldri «avviser målinger».
- `useTls` sjekker meglerens sertifikat, og et sertifikat fra din egen CA legges i `options.caCert` som PEM. `insecureSkipVerify` krypterer uten å sjekke.
- Gjensidig TLS, Kerberos, OAuth og et skjemaregister settes opp på samme måte, i seksjonene nedenfor.

### Logge inn

Alt her ligger på det samme skjemaet som resten (Settings, Historian targets), og i den samme API-kroppen. HotLoop skriver hemmeligheter og leser dem aldri tilbake, og API-et sier hvilke som er lagret (`secretsSet`). En hemmelighet utelatt fra en oppdatering forblir som den er, og `""` fjerner den. HotLoop forsegler dem med nøkkelen i `HOTLOOP_SECRET_KEY_FILE`, som passordet.

**Gjensidig TLS.** Bruk det for en megler som ber hver klient om et sertifikat (`ssl.client.auth=required`). Legg klientsertifikatet, og en eventuell kjede bak det, i `options.clientCert` som PEM. Legg nøkkelen i `secrets.clientKey`. Det virker med eller uten en SASL-innlogging oppå, og trenger `useTls`. En megler som vil ha et sertifikat og ikke får noe, er **nede**, med sine egne ord (`tls: certificate required`).

```json
{"kind":"kafka","address":"kafka.plant.local:9095","useTls":true,
 "options":{"caCert":"-----BEGIN CERTIFICATE-----...","clientCert":"-----BEGIN CERTIFICATE-----..."},
 "secrets":{"clientKey":"-----BEGIN PRIVATE KEY-----..."}}
```

**Kerberos (SASL/GSSAPI).** `options.sasl` er `gssapi`. `username` er principalen, `user` eller `user@REALM`. Oppgi realmen i `options.kerberosRealm` (eller skriv den i principalen) og KDC-en i `options.kerberosKdc`, `host` eller `host:port` (88 hvis ikke oppgitt), og HotLoop skriver `krb5.conf`; eller lim inn en hel egen `krb5.conf` i `options.kerberosConfig`, som vinner. Meglerens tjenestenavn er `kafka` med mindre `options.kerberosService` sier noe annet, og billetten HotLoop ber om er `service/broker-host`, med verten nøyaktig slik megleren kunngjør den. Logg inn med `password`, eller med en keytab i `secrets.keytab` (keytab-filen, base64). Det fungerer over TLS (`SASL_SSL`) og uten (`SASL_PLAINTEXT`). En KDC som avviser principalen, gjør målet **down**, med KDC-ens årsak.

```json
{"kind":"kafka","address":"kafka.plant.local:9093","username":"hotloop","useTls":true,
 "options":{"sasl":"gssapi","kerberosRealm":"PLANT.EXAMPLE","kerberosKdc":"kdc.plant.local"},
 "secrets":{"keytab":"BQIAAAA..."}}
```

**OAuth (SASL/OAUTHBEARER).** Sett `options.sasl` til `oauthbearer`. HotLoop er en klient av identitetsleverandøren din, og alt med client credentials-grant virker (Keycloak, Entra ID, Okta). `username` er klient-id-en og `options.oauthTokenUrl` er token-endepunktet. `secrets.oauthSecret` er klienthemmeligheten, og `options.oauthScope` er et valgfritt scope. HotLoop henter et token når en tilkobling logger inn og beholder det til det snart går ut. Det trenger `useTls`, fordi et bærertoken er like godt som et passord for den som leser det. En hemmelighet identitetsleverandøren avviser, er **nede** med svaret dens. Et token megleren ikke godtar, er meglerens.

```json
{"kind":"kafka","address":"kafka.plant.local:9096","username":"hotloop-kafka","useTls":true,
 "options":{"sasl":"oauthbearer","oauthTokenUrl":"https://idp.plant.local/realms/plant/protocol/openid-connect/token"},
 "secrets":{"oauthSecret":"..."}}
```

### Skrive gjennom et skjemaregister

Oppgi `options.registryUrl`, og postene bærer skjemaet sitt som et nummer, slik Confluents serialiserere skriver dem, så Confluents egne konsumenter, ksqlDB, Flink, Spark og kcat leser dem uten kode fra oss. Det fungerer med ethvert register som snakker Confluents REST-API: Confluent Schema Registry, Apicurio Registry (adressen `/apis/ccompat/v7`), Karapace, Redpandas.

- `options.registryFormat` er `avro` (standard når det finnes en registry-URL), `json` (JSON Schema) eller `protobuf`.
- `options.registryUser` og `secrets.registryPassword` er registerets grunnleggende innlogging, når det har en.
- HotLoop registrerer skjemaene sine under `<topic>-value` (registerets standard navngiving av subject) hver gang målet kobler til. Å registrere det registeret allerede holder, gjør ingenting. Hvis subjectet holder et skjema dette kolliderer med, er målet **nede** med registerets ord. Det skriver ingen poster ingen kan lese.
- Med `https` gjelder målets `caCert` og `insecureSkipVerify` for registeret også.

Verdien i hver post er wire-formatet: byte `0`, den 4-byte store skjema-id-en fra registeret (big endian), for Protobuf meldingsindeksen `0`, så nyttelasten: Avro binær, Protobuf eller, for JSON Schema, den samme JSON-en som over. Nøkkelen forblir `deviceId/tag`. `content-type` sier `application/avro`, `application/x-protobuf` eller `application/json`.

Skjemaene sier det samme som JSON-en, felt for felt. En avlesning er `ts` (`timestamp-micros` i Avro, `ts_micros` i Protobuf, en dato-tid-streng i JSON Schema), `deviceId`, `tag`, `value` (nullbar), `text` (nullbar), `nonFinite`, `quality` og `unit`; en hendelse er `at`, `severity`, `category`, `subject`, `actor`, `message` og `detail`, som er JSON-en linjen bar som tekst i Avro og Protobuf. Et felt legges bare til, med en standardverdi, så et register satt til bakoverkompatibilitet fortsetter å ta imot dem.

Avro er HotLoops egen koder over [hamba/avro](https://github.com/hamba/avro) (MIT); Protobuf skrives med wire-kodingen til Go-protobuf-biblioteket.

**Hva som lander på målingsemnet.** HotLoop skriver ett JSON-objekt per måling. Nøkkelen er `deviceId/tag`, så én tags målinger holder rekkefølgen på én partisjon:

```json
{"ts":"2026-10-31T12:00:00.123456Z","deviceId":"press-01","tag":"Zone1_Temp","value":21.5,"quality":"good","unit":"°C"}
{"ts":"2026-10-31T12:00:00Z","deviceId":"press-01","tag":"Program","value":null,"text":"Grade A","quality":"good"}
{"ts":"2026-10-31T12:00:00Z","deviceId":"press-01","tag":"Speed","value":null,"nonFinite":"NaN","quality":"bad"}
```

Et tall er `value`, og tekst er `text` med `value` null. JSON kan ikke bære NaN eller en uendelighet, så de sier `nonFinite` (`NaN`, `+Inf`, `-Inf`) og `value` er null. HotLoop legger bare til et felt her og endrer aldri et. Headerne er `hotloop-type: reading` og `content-type: application/json`. Postens eget tidsstempel er når den ble produsert, og målingens tid er `ts`.

**Hva som lander på hendelsesemnet.** HotLoop skriver ett JSON-objekt per systemloggline. Nøkkelen er emnet dets, eller kategorien når det ikke har noe, og headeren er `hotloop-type: event`:

```json
{"at":"2026-10-31T12:00:00.456Z","severity":"warning","category":"alarm","subject":"press-01/Zone1_Temp",
 "actor":"system","message":"Zone 1 is over 250","detail":{"limit":250,"value":251.5}}
```

`detail` er JSON-en linja bar, som JSON, eller tekst når den ikke var JSON. HotLoop utelater linjer om selve historian-målene, fordi en megler som er nede, ville meldt seg selv nede til seg selv.

**Målinger er minst én gang, og hendelser er beste innsats.**

- Målinger: meglerens in-sync-replikaer bekrefter alle leveransen. Innhentingen etter et brudd overlapper det som gikk ut før, så en måling kan komme to ganger. `deviceId`, `tag` og `ts` navngir en duplikat, og en forbruker som bryr seg, dropper gjentakelsen. En måling som aldri når megleren, er skyldt og sendes fra HotLoops egen historikk, som for en database.
- Hendelser er den levende strømmen, uten historikk å ta igjen fra. En produsert mens megleren er borte, eller forbi en full buffer, går tapt. Målets status teller den (`eventsLost`), og Settings-kortet sier det.
- En megler som forsvinner midt i en skriving, gjør målet **nede** innen 25 sekunder. Målingene i den skrivingen er skyldt. franz-go ville ellers ventet for alltid på en skriving det ikke kan bevise ikke landet. HotLoop lar det gi opp, og det er derfor en duplikat er mulig.
- En måling større enn en melding kan være, er en megleren aldri vil ta. HotLoop avviser den på egen hånd, teller den og navngir den i systemloggen. Resten av batchen går likevel.

## Azure Event Hubs og Microsoft Fabric

Send målinger til Azure Event Hubs, eller til en Microsoft Fabric Eventstream gjennom det egendefinerte endepunktet. Begge svarer på Kafka API-et på port 9093. De er to typer, `eventhubs` og `fabric`. Alt ovenfor gjelder dem. JSON-en på emnet, køen, innhentingen og minst-én-gang-løftet er alle det samme. Det de fikser for deg, er innloggingen.

```json
{"id":"cloud","name":"Plant to Azure","kind":"eventhubs",
 "password":"Endpoint=sb://plant.servicebus.windows.net/;SharedAccessKeyName=send;SharedAccessKey=...;EntityPath=press-line"}
```

- Passordet er **tilkoblingsstrengen** Azure deler ut for event hubben. Den ligger under Settings, Shared access policies. For Fabric er det Eventstreamens egendefinerte endepunkt, Kafka-fanen. HotLoop leser navneområdet fra `Endpoint=` og hubben fra `EntityPath=`, så strengen alene er et helt mål. Oppgi også `address` (`name.servicebus.windows.net`) og `table` (hubben) når strengen er navneområdets. Den har ingen `EntityPath`.
- TLS er på, innloggingen er SASL PLAIN med brukeren `$ConnectionString`, og porten er 9093. Ingenting av det kan endres på disse typene, og `insecureSkipVerify` ignoreres.
- **Event hubben må finnes.** Azure lager ingen når en Kafka-klient ber om det, så HotLoop prøver ikke. En hub som ikke finnes, er målet nede, med «there is no event hub named ...». Det kobler til av seg selv når hubben er laget.
- Systemloggstrømmen (`eventsTopic`) er av med mindre du setter den gjennom API-et til en andre hub du lagde.
- Produsenten ber hver replika bekrefte. Den ber ikke om en idempotent skriving. Et nytt forsøk kan lande to ganger, noe strømmen allerede sier: `deviceId`, `tag` og `ts` navngir det.
- En shared access policy med **Send** er nok. Et navneområde på Basic-nivået har ikke noe Kafka-endepunkt i det hele tatt (Azures grense), så bruk Standard eller høyere.

**Verifisert:** innloggingen, tilkoblingsstrengen, den manglende hubben og målkontrakten, mot Apache Kafka 4.4.0. Kontrakten dekker brudd, omstart, hengende megler og oppbevaring. Megleren kjørte med TLS, `$ConnectionString`-innloggingen og automatisk emneopprettelse av. **Neste:** den samme kontrakten kjørt mot et Azure Event Hubs-navneområde og en Fabric Eventstream.

## Amazon S3 og S3-kompatible lagre

Du kan skrive målinger som objekter til Amazon S3 eller alt som snakker API-et dets. Det dekker Garage (lageret EmberNET driver selv), MinIO, Ceph, Wasabi og Cloudflare R2. Hver batch er ett objekt med linjeskilt JSON, én måling per linje. Det er den samme JSON-en Kafka-typen legger på et emne (se ovenfor). Så det som leser den ene, leser den andre, og Athena, Fabric, Spark og DuckDB leser det som det ligger.

```json
{"id":"archive","name":"Plant archive","kind":"s3","address":"","database":"plant-archive","table":"hotloop",
 "username":"AKIA...","password":"<secret access key>","options":{"region":"us-east-2"}}
```

- `address` er endepunktet. Tomt betyr Amazon S3 i `options.region` (`s3.us-east-2.amazonaws.com`, over TLS). Et eget lager er `host:port`, med `useTls` på eller av slik det er satt opp. Amazons egne endepunkter legger bucketen i vertsnavnet. Hvert annet endepunkt legger den i stien, som er det Garage og MinIO vil ha.
- `database` er bucketen og `table` er mappen i den (`hotloop` med mindre du sier noe annet). Bucketen må finnes, fordi HotLoop lager ingen.
- `username` er tilgangsnøkkel-id-en og `password` den hemmelige tilgangsnøkkelen. Nøkkelen trenger `s3:PutObject` og `s3:ListBucket`, fordi HotLoop ser på bucketen når den kobler til, og skriver.
- `options.region` er regionen forespørselen signeres for, `us-east-1` med mindre du sier noe annet. Garage svarer bare til den det ble satt opp med, og sier det.
- CA-en til et lager med et eget sertifikat legges i `options.caCert`, som for Kafka.

**Hvordan nøklene ser ut:** `hotloop/dt=2026-12-06/hh=14/20261206T143000.123456Z-1a2b3c4d.jsonl`. Mappen og timen er de til den første målingen i batchen (UTC). Halen er åtte heksadesimale sifre av batchens egen hash. Den samme batchen sendt to ganger er den samme nøkkelen og erstatter seg selv. Innhentingen etter et brudd overlapper det som gikk ut live. En batch som bare overlapper, er et annet objekt, så strømmen er minst én gang, som Kafka-typens. `deviceId`, `tag` og `ts` navngir en duplikat. Mappene `dt=` og `hh=` er det Athena og Spark leser som partisjoner.

En feil nøkkel er målet nede. Det samme er en feil hemmelighet, en feil region og en bucket som ikke finnes. Statusen sier hva S3 sa. Ingen Amazon-SDK er i HotLoop. HotLoop signerer forespørslene med Signature Version 4 selv, og testen holder signereren til Amazons egne gjennomgåtte eksempler.

**Verifisert:** hele målkontrakten, innloggings- og regionavvisningene, og hvert objekt lest tilbake, mot Garage 2.4.1. Kontrakten dekker brudd, omstart, hengende lager og oppbevaring. Signereren ble sjekket mot to eksempler fra Amazons dokumentasjon. **Neste:** den samme kontrakten kjørt mot Amazon S3 selv.

HotLoop snakker Kafka-API-et gjennom [franz-go](https://github.com/twmb/franz-go) (BSD-3-Clause), med Kerberos-pakken på [gokrb5](https://github.com/jcmturner/gokrb5) (permissivt lisensiert) og golang.org/x/oauth2 (BSD-3-Clause) for OAuth-tokenet, alt kreditert i `NOTICE`. Det la omtrent 5 MiB til binærfilen.

## Hva det er kjørt mot

Hver type mål er kjørt mot den virkelige databasen eller brokeren, gjennom et avbrudd som faktisk ble kuttet og gjenopprettet: målet ender med å inneholde nøyaktig det HotLoop inneholder, en omstart mens det er nede tar igjen ved neste oppstart, og et mål som henger, holder ikke igjen verken pollingen eller den innebygde historianen.
