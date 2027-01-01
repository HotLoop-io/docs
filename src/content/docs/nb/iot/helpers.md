---
title: "Hjelpere"
description: "Verdiene som folkene på anlegget eier, som batchmålet eller hvilket skift som går: brytere, tall, valg, tekst, tellere, tidtakere og tidsplaner."
---

Noe av det et anlegg kjører på, ligger aldri i et register:

* «Linje 2 er i omstilling.»
* «Dagens batchmål er 1,250 kg.»
* «B-skiftet er på.»
* «Tolv deler kassert siden forrige nullstilling.»
* «Spylingen har ni minutter igjen.»

Anleggets folk eier disse verdiene, og regler og skjermer trenger dem likevel. En helper er en verdi anleggets folk eier, og HotLoop har sju typer av dem.

En helper er en entity som alle andre, med en `entity_id`, en tilstand, attributter og tjenester. Den sitter på equipment-treet, og den dukker opp i:

* `/api/states`.
* Entities-skjermen.
* `list_entities` over MCP.
* Tilstandstriggeren i en automatisering.

Forskjellen er hvor verdien bor. HotLoop holder den i databasen, og **ingen tjeneste på en helper skriver noen gang en tag**.

## Sju typer helpers dekker brytere, tall, valg, tekst, tellere, tidtakere og tidsplaner

| Domene | Tilstand | Valg | Tjenester |
|---|---|---|---|
| `input_boolean` | `on` / `off` | `initial` (true/false), `restore` | `turn_on`, `turn_off`, `toggle` |
| `input_number` | tallet, `"1250"` | `min`, `max` (begge påkrevd), `step` (standard 1), `mode` (`slider` eller `box`), `initial`, `restore` og en `unit_of_measurement` | `set_value {value}`, `increment`, `decrement` |
| `input_select` | valget | `choices` (påkrevd, opptil 100), `initial`, `restore` | `select_option {option}`, `select_next {cycle}`, `select_previous {cycle}` |
| `input_text` | teksten | `max_length` (standard og tak 255), `pattern`, `initial`, `restore` | `set_value {value}` |
| `input_counter` | et heltall | `initial` (standard 0), `step` (standard 1), `min`, `max`, `restore` | `increment`, `decrement`, `reset`, `set_value {value}` |
| `timer` | `idle` / `active` / `paused` | `duration_sec` (påkrevd, 1 sekund til 7 dager), `restore` | `start {duration}`, `pause`, `cancel`, `finish` |
| `schedule` | `on` / `off` | `schedule` (påkrevd) | ingen: den følger klokka |

Telleren er `input_counter`, ikke `counter`. `counter` er allerede PLS-komposittet der nullstilling skriver en tag, og den forblir akkurat det den er.

HotLoop sjekker hvert valg når helperen lagres, og sjekker `initial` mot alle de andre. En `input_number` fra 0 til 100 som starter på 150, avvises, og startes ikke på 100. Et valg et domene ikke tar, er en feil, ikke en innstilling som stille ignoreres. Helper-valgene (`initial`, `restore`, `choices`, `duration_sec`, `mode`, `schedule`) avvises på alle andre domener av samme grunn.

## En admin lager en helper i ett steg

En admin lager helpers (`entities.write`). Bruk **New helper** på Entities-skjermen, eller API-et:

```
POST /api/helpers
{"name": "Batch target", "domain": "input_number", "unit_of_measurement": "kg",
 "options": {"min": 0, "max": 5000, "step": 50, "initial": 1000}}
```

`entity_id` lages fra navnet (`input_number.batch_target`) med mindre du oppgir en. To ruter til følger:

* `PUT /api/helpers/{entity_id}` endrer navn, ikon, enhet eller valg.
* `DELETE /api/helpers/{entity_id}` sletter den og verdien.

Hele API-et står i [HTTP API-et](/nb/iot/api/#hjelpere).

En endring av valg som ville latt helperens nåværende verdi havne utenfor dem, avvises. Det gjelder å snevre inn et område forbi verdien og å fjerne valget som er valgt. Sett verdien først, eller velg valg som inkluderer den. En verdi flyttes aldri for å passe.

## Operatører setter helpers, og en helper skriver ingen tag

Alle med `helpers.write` setter helpers. Operatørene har den, fordi å kjøre skiftvelgeren og telle kassert er drift og ikke konfigurasjon. Seere har den ikke. Den er ikke `values.write`, fordi en helper ikke skriver noen tag.

Å sette en helper er et entity-tjenestekall, det samme kallet alle andre entities tar:

```
POST /api/services/input_counter/increment   {"entity_id": "input_counter.scrap", "reason": "short shot"}
POST /api/services/timer/start               {"entity_id": "timer.purge", "duration": "0:15:00"}
```

Svaret sier hva helperen er nå: `{"call_id": "...", "state": "13", "writes": []}`. `?dry_run=true` virker også. Det svarer med de samme ordene som det ekte kallet ville gjort, uten å endre noe.

En helper får sin egen flis på Entities-skjermen. Hver endring bekreftes først, med en begrunnelse, som hver annen kommando. Flisen bærer kontrollene for den som har `helpers.write`.

Fra MCP finnes det ikke noe nytt verktøy:

* `list_entities` finner helpers.
* `get_states` leser dem.
* `call_service` setter dem.

En agent endrer en helper bare med `HOTLOOP_ALLOW_WRITES` på, samme bryter som en skriving til en tag trenger. En helper flytter ikke noe utstyr, men regler reagerer på den. En agent som slår om omstillingsbryteren, er en agent som starter det omstillingsregelen gjør.

## En verdi en helper ikke tar, avvises og klemmes aldri

En avvist verdi endrer ingenting. Disse avvises:

* Et tall utenfor `min`..`max`, eller utenfor `step` (regnet fra `min`).
* En `increment` som ville passert `max`, eller en `decrement` som ville passert `min`. De avvises og stoppes ikke ved grensen, fordi «stoppet ved grensen» er en verdi ingen ba om.
* Et valg som ikke er ett av de mulige valgene, og `select_next` forbi det siste valget med `cycle: false`.
* En tekst lengre enn `max_length`, eller som ikke matcher `pattern`. Hele teksten må matche.
* En telling som ikke er et helt tall, eller som går forbi tellerens `min` eller `max`.
* En tidtaker satt på pause når den ikke kjører, eller avbrutt eller avsluttet når den er inaktiv.
* En tidtaker startet for mindre enn ett sekund eller mer enn sju dager.
* En deaktivert helper, en som kaller uten `helpers.write`, og en agent med MCP-skriving av.

Hver avvisning er en advarsel i systemloggen (`GET /api/events`) mot helperen. Den sier hvem som ba om det og hvorfor det ble avvist, akkurat som en avvist alarmkvittering. En feil i selve forespørselen er innringerens feil, og den svarer 400 og registrerer ingenting. Eksempler er et felt tjenesten ikke tar, og `"50"` der et tall skal stå.

## Hver endring er på protokollen med hvem, hva og hvorfor

Hver endring er én linje i systemloggen mot helperen. Linjen sier hvem som gjorde endringen, fra hva til hva, og kall-id-en. Den sier også hvor endringen kom fra og begrunnelsen, hvis en ble oppgitt.

```
otto   input_counter.increment: 12 -> 13; reason: short shot
system timer finished: active -> idle, due at 2026-09-27T21:10:00Z
```

Linjen skrives i samme transaksjon som verdien. Det finnes aldri en endring uten linje eller en linje uten endring.

En tilstandsendring er også en linje i [loggboken](/nb/iot/logbook/). Den skrives i samme transaksjon, med samme hvem, kilde og kall-id. Prosessen som gjorde endringen, skriver den, uansett hvilken prosess det er. En agents endring gjennom `--mcp-stdio` loggføres derfor også, og loggføres én gang. Helper-linjer har aldri hastighetsbegrensning, fordi hver eneste er noen som bestemmer noe. Et kall som ikke endrer noe, står i systemloggen men ikke i loggboken. Et tall satt til verdien det allerede har, er ett eksempel.

## En helper beholder verdien sin gjennom en omstart

Gateway kommer tilbake med skiftet fortsatt B og telleren fortsatt 13. Sett `restore: false` på en helper som skal starte på nytt hver gang, som en «siden siste omstart»-teller. Gateway setter den tilbake til startverdien når den starter, og sier det i loggen.

Bare Gateway selv gjør det. En `--mcp-stdio`-prosess en agent starter ved siden av en kjørende Gateway, holder de samme helperne og hører hver endring. Den nullstiller aldri noe, fordi det ville vært absurd å tilbakestille anleggets verdier hver gang en agent koblet til.

## En tidtaker går etter veggklokka, så en omstart strekker den ikke

En tidtaker startet for ti minutter blir ferdig ti minutter senere, uansett hva som skjer imellom. En omstart som tok to minutter, lar den ha åtte igjen. En tidtaker på pause forblir på pause, med tiden den hadde igjen, gjennom et hvilket som helst antall omstarter, og `start` gjenopptar den.

En tidtaker som gikk ut **mens ingen HotLoop kjørte**, settes tilbake til `idle` når HotLoop starter neste gang. `finished_late_at` settes til når den skulle vært ferdig, og en advarsel havner i loggen. **Ingenting utløses for den.** En regel som venter på at tidtakeren skal bli inaktiv, kjører ikke. Motorens første blikk på den etter en oppstart er en baseline og ikke en endring. Det den tok tiden på, en spyling eller en herding, skjedde for lenge siden eller ikke i det hele tatt. Å gjøre det nå, for sent og uten at noen ba om det, er verre enn å si at det ble forpasset. Se etter `finished_late_at` og avgjør.

En tidtaker er ikke en sikkerhetslås. Den går på en prosess' klokke, gjennom en database og et nettverk, til sekundet og som regel til millisekundet. Alt som må stoppe til riktig tid, hører hjemme i PLS-en.

## En tidsplan er på innenfor blokkene sine og av utenfor dem

```json
{"schedule": {
  "mon": [{"from": "06:00", "to": "14:00", "data": {"crew": "A"}},
          {"from": "14:00", "to": "22:00", "data": {"crew": "B"}}],
  "fri": [{"from": "22:00", "to": "06:00", "data": {"crew": "C"}}]
}}
```

* Dagene er `mon` til `sun`. Et klokkeslett er `HH:MM` eller `HH:MM:SS`, og `24:00` er slutten på en dag.
* En blokk der `to` er tidligere enn `from`, går forbi midnatt. Fredagens 22:00 til 06:00 er på til lørdag 06:00.
* Blokker som berører hverandre, er én sammenhengende på-strekning. Blokker som overlapper, avvises, fordi hvilken blokks data som gjelder, ville vært en gjetning.
* Mens en blokk er på, ligger `data` i entityens attributter (`crew: "B"`). `next_event` sier alltid når tidsplanen endres neste gang.
* En tidsplan leses etter veggklokka i anleggets tidssone (`HOTLOOP_SITE_TIMEZONE`). Et skift som starter 06:00, starter 06:00 også den dagen klokkene stilles om. Natten klokkene går fram, er timen som ikke finnes, ikke på. Natten de går tilbake, er timen som skjer to ganger, på begge gangene.

## Hver prosess som holder helpers, er enig

HotLoop kunngjør hver endring med Postgres `NOTIFY`, og hver prosess som holder helperne, lytter. En helper satt i én prosess viser den nye verdien i alle andre innen en runde. En helper opprettet eller slettet i én, dukker opp eller forsvinner i de andre. En endring gjort gjennom `PUT /api/helpers/{entity_id}` fanges opp på samme måte. En gjort gjennom `PUT /api/entities/{entity_id}` når de andre ved neste registersynk, som for alle entities.

Hver skriving er betinget av radens revisjon. To prosesser som teller på samme teller samtidig, taper aldri en telling. Nøyaktig én av dem fullfører en tidtaker begge holder.

## Helpers følger med hver sikkerhetskopi

Helpers er med i hver sikkerhetskopi. Konfigurasjonen ligger hos entities, og verdiene ligger i `helper_state`, revisjoner inkludert. Et gjenopprettet anlegg kommer tilbake med skiftet, målene og tellingene det hadde. En tidtaker som gikk, går fortsatt etter veggklokka. Hvis den gikk ut i mellomtiden, kommer den tilbake inaktiv og merket som sen, som ovenfor.

## Regler reagerer på helpers og setter dem

```json
{"triggers": [{"type": "state", "entityId": "input_boolean.changeover", "to": "on"}],
 "actions": [{"type": "call_service", "params": {"entityId": "number.line_2_speed_sp",
   "service": "number.set_value", "data": {"value": 0}}}]}
```

Regelens skriving til taggen går gjennom Safe writes som alle andre, med regelen som aktør. `states['input_select.shift'] == 'B'` virker i en betingelse. En regel kan også sette en helper med `call_service`, på samme måte som den setter en bryter.
