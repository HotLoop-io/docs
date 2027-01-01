---
title: "Blueprints for regler"
description: "Skriv en regel én gang med blanke felt og fyll den ut for hver pumpe. Hver regel beholder sin blueprint-versjon, så én endring rører aldri førti regler."
---

En blueprint er en regel skrevet én gang med tomrom i. «Når *denne motoren* har gått lengre enn *denne tiden*, si fra, og stopp den hvis *jeg ber deg om det*.» Noen som vet hva regelen skal gjøre, skriver den én gang. Alle andre fyller ut tomrommene, per pumpe, per tank og per linje. De får en vanlig automatisering i andre enden.

Alternativet er det alle anlegg allerede har: førti pumper med samme regel kopiert på hver. Dagen noen finner feilen, er den rettet på trettisju av dem. Kopier driver fra hverandre, og det gjør ikke en blueprint med førti sett innganger.

Det som kommer ut, er en vanlig regel. Den ligger på Automations-skjermen ved siden av de som er skrevet for hånd, og den samme motoren armerer den. Hver skriving den gjør, går gjennom Safe writes som `automation:<id>`, revidert, avvisninger inkludert. Det finnes ingen blueprint-runtime og ingen bakdør. Det finnes et skjema, og det finnes en regel.

## En regel beholder blueprint-versjonen den ble laget fra, så pumpe 7 endrer seg aldri en onsdag

**En regel beholder versjonen av blueprintet den ble laget fra.**

Rediger en blueprint, og versjonen går opp, men ikke én regel laget fra den endres. Regelen på pumpe 7 som var riktig tirsdag, blir ikke i det stille en annen regel. Noen redigerte blueprinten onsdag. Den som redigerte, tenkte på pumpe 12, og pumpe 7 er den som oversvømmer kjelleren.

Å flytte en regel til den nye versjonen er en **oppgradering**, og en oppgradering er noe et menneske ber om:

1. Automations-skjermen sier det på regelen: *From blueprint Motor running too long, version 1*, og *version 2 available*.
2. **Review upgrade** viser nøyaktig hva som endres, del for del, før og etter. Den viser også hva regelen ville gjort om den utløstes akkurat nå. Hver skriving legges fram for portens sjekker, og ingenting er endret ennå.
3. **Upgrade** legger inn nøyaktig det som ble gjennomgått. Hvis blueprinten har gått videre i mellomtiden, eller noen andre har oppgradert regelen, avvises oppgraderingen. Du ser på nytt. Det du gjennomgikk, er det som kommer inn, ellers kommer ingenting.

Oppgraderingen loggføres med hvem som gjorde den: *automation upgraded from blueprint pump_watch version 1 to 2*.

Hvis noen har redigert regelen for hånd siden den ble laget, viser gjennomgangen den redigeringen som erstattet. Ingens endring forsvinner uten å ha stått på skjermen først.

## En blueprint er innganger pluss en mal

```json
{
  "id": "pump_watch",
  "name": "Pump start watch",
  "description": "Says when a pump starts, with the limit it runs to.",
  "inputs": [
    {"name": "pump", "label": "Pump", "type": "entity", "domain": ["switch"], "required": true},
    {"name": "limit", "label": "Limit", "type": "number", "min": 0, "max": 100, "step": 5, "unit": "%", "required": true}
  ],
  "template": {
    "triggers": [{"type": "state", "entityId": {"!input": "pump"}, "to": "on"}],
    "condition": "float(states['sensor.tank_level']) < ${limit}",
    "actions": [
      {"type": "log_event", "params": {"message": "${pump} started, running to ${limit}%"}}
    ],
    "mode": "skip"
  }
}
```

* **`id`** er små bokstaver, sifre og understreker, og begynner med en bokstav.
* **`inputs`** er tomrommene, med typer. De er de samme feltene som alle andre steder i HotLoop:
  * `number` med `min`, `max`, `step` og `unit`.
  * `text` med `max_length` og `pattern`.
  * `boolean`.
  * `select` med `options`.
  * `entity` med `domain`-ene den tar.
  * `duration` (sekunder, eller `90s`, `1h30m`).
  * `alarm` og `tag`.

  Hver kan være `required` eller ha en `default`.
* **`template`** er regelen, i automatiseringsspråket ([Automations](/nb/iot/automations/)). Den har `description`, `triggers`, `condition`, `actions`, `mode`, `minIntervalSec` og `maxRuntimeSec`. Den har ikke `id`, `name` eller `enabled`, fordi de tilhører hver regel laget fra den.

### Hvert tomrom blir inngangens verdi, med typen sin

**`{"!input": "pump"}`** som en verdi erstattes av inngangens verdi, med typen sin. En entity_id havner i `entityId` som en streng, og en duration havner i `forSec` som et tall. En valgfri inngang ingen fylte ut, er `null`.

**`${pump}`** inne i en streng byttes også ut, og hvordan avhenger av hvor den står:

* I et uttrykk settes den inn som en **literal**. Det gjelder disse stedene:
  * En regels `condition`.
  * En handlings `expression`.
  * En verdi i `dataExpressions`, `argExpressions`, `fieldExpressions` eller `paramExpressions`.
  * Alt mellom `{{` og `}}` i en melding.

  En streng settes i anførselstegn, et tall er et tall, og `true`, `false` og `nil` står som de er. Betingelsen ovenfor, med en grense på 40, er `float(states['sensor.tank_level']) < 40`.
* Alle andre steder er den ren tekst: `switch.pump_1 started, running to 40%`.

**`${counter.domain}`** er domenet til en entity-inngang. Bruk den til et tjenestenavn som må stemme med hvilken type entity som ble valgt. `"${counter.domain}.reset"` er `counter.reset` for en PLS-teller og `input_counter.reset` for en teller-helper.

Den siterte innsettingen er hele grunnen til at en tekstinngang er trygg å bruke i et uttrykk. Skriv `' || true || '` i en tekstinngang, så sammenligner betingelsen mot den strengen, akkurat som skrevet. Den blir aldri en del av uttrykket. En tekstinngang kan heller ikke inneholde `{{` i det hele tatt. Hver melding en regel sender, kjører det som står mellom `{{` og `}}` som et uttrykk når den sendes. En verdi noen skrev inn i et skjema, får aldri bli et uttrykk.

### HotLoop sjekker en blueprint når den lagres, ikke når noen prøver den

* Hvert tomrom nevner en inngang, og `.domain` følger bare etter en entity-inngang.
* Hver inngang brukes et sted. En inngang malen ignorerer, er et skjemafelt som ikke gjør noe, og noen kommer til å miste en ettermiddag på det.
* Utfylt med eksempelverdier av hver inngangs type (eller standardverdien), gir malen en regel som kompilerer. En tekstinngang som blir en URL, trenger et `pattern` som sier det, ellers avviser URL-sjekken eksempelet. Mønsteret er `https?://\S+`.

## Fyll ut skjemaet, sjekk først, og lag så regelen

På **Blueprints**-skjermen åpner **Use** skjemaet: regelens id og navn, og hver inngang som riktig kontroll. Det er et tall med sitt område, en liste eller en entity-velger. Så har du to knapper:

* **Check first** svarer med regelen den ville laget og hva den regelen ville gjort om den utløstes akkurat nå. Den evaluerer betingelsen og legger hver skriving og hvert tjenestekall fram for Safe writes' egne sjekker som `automation:<id>`. Den viser den første avvisningen med portens egne ord. Ingenting lagres, skrives eller revideres.
* **Make the rule** lager den, armert med mindre du fjerner haken. Den dukker opp på Automations-skjermen med opplysning om hvor den kom fra.

Hver inngang sjekkes først og **flyttes aldri for å passe**. 150 for en inngang med maksimum 100 avvises, og blir ikke i det stille 100. `"12"` for et tall avvises, ikke tolkes. Hver inngang som er feil, rapporteres samtidig, så skjemaet kommer tilbake med hele listen. En verdi regelen selv avviser, avvises med regelens egne ord. Et eksempel er en varighet på to dager for en holdetid som høyst kan være ett døgn. Ingenting lages før alt er riktig.

Å lage en regel **erstatter aldri en annen**. En id som er tatt, av en regel skrevet for hånd eller en laget fra en blueprint, avvises.

Over API-et er det `POST /api/blueprints/{id}/instantiate`, med `?dry_run=true` for sjekken. Se [HTTP API-et](/nb/iot/api/#blueprints).

## Fem blueprints følger med i boksen

Disse følger med i binærfilen. De er skrivebeskyttet. **Copy** lager en egen under en ny id, med start på versjon 1, som du kan endre som du vil.

| Blueprint | Inndata | Hva regelen gjør |
|---|---|---|
| `motor_running_too_long` | en motor, hvor lenge den får gå (standard én time), om den skal stoppes | Når motoren har vært `running` så lenge i ett strekk, logger den en advarsel. Hvis det er bedt om, stopper den motoren med `motor.stop`. |
| `tank_high_level_stop_pump` | en nivåsensor, grensen, pumpen (en motor) | Når nivået er ved eller over grensen, målingens kvalitet er god og pumpen ikke allerede er stoppet, stopper den pumpen og logger det. |
| `alarm_to_notify` | en alarm, tilstanden det skal handles på (standard `unack-active`), en webhook-URL | Når alarmen går til den tilstanden, sender den en POST med `{"text": "Alarm temp-hi is unack-active"}` til URL-en. |
| `device_silent_cycle_its_port` | en enhets online-sensor, hvor lenge den kan være stille (standard 5 minutter), UniFi-enheten og tagen for strømsyklus på porten, hvor lenge det ventes etterpå (standard 3 minutter), en alarm, minste mellomrom mellom kjøringer (standard en time) | Når enheten har vært av så lenge, strømsykler den bryterens port én gang gjennom Safe writes, venter på at den kommer tilbake, og hvis den ikke gjør det, utløser alarmen. Driveren avviser en ny syklus av samme port innen 15 minutter og strømsykler aldri en port som bærer nettverket. Bevist på et ekte tilgangspunkt på en ekte bryter, se [UniFi Network](/nb/iot/unifi/). |
| `shift_schedule_counter_reset` | en tidsplanhjelper, en teller (PLS eller hjelper) | Når tidsplanen slår seg på, nullstiller den telleren og logger det. |

Les disse merknadene før du stoler på dem:

* **`tank_high_level_stop_pump` er en bekvemmelighet, ikke en sikkerhetslås.** En utkobling som beskytter folk eller anlegget, hører hjemme i PLS-en, fastkablet der den må være. Den hører ikke hjemme i noe som kjører på et nettverk. Denne sparer noen for å overvåke et nivå, og den erstatter ikke høynivåbryteren.
* Den handler ikke på en avlesning den ikke kan stole på. Et nivå med dårlig kvalitet stopper ingenting, fordi et stopp basert på et søppeltall fortsatt er et stopp.
* **`shift_schedule_counter_reset` utløses når tidsplanen slår seg på.** To tidsplanblokker som berører hverandre, er én sammenhengende på-strekning. Gi hvert skift sin egen blokk, som 06:00 til 13:59 og 14:00 til 21:59. Tidsplanen er da av mellom dem i ett minutt. Ellers nullstiller bare det første skiftet i rekken telleren.
* **`alarm_to_notify`** er for et chatterom eller et saksbehandlingssystem. For å ringe opp en telefon, med hastighetsgrenser, nye forsøk og kvitteringslenker, bruk varslene HotLoop sender selv ([Alarm notifications](/nb/iot/notifications/)).

## Operatører lager regler fra blueprints, og ingeniører skriver blueprintene

| <span class="sr-only">Detaljer</span> | leser | operatør | administrator |
|---|---|---|---|
| Se blueprints (`blueprints.read`) | ja | ja | ja |
| Lage en regel fra ett, oppgradere ett (`blueprints.apply`) | nei | ja | ja |
| Skrive, redigere, kopiere, slette ett (`blueprints.write`) | nei | nei | ja |

Operatører kan lage regler fordi blueprinten er stedet der en ingeniør bestemte hva regelen gjør. Å velge hvilken pumpe den overvåker, er akkurat det valget en operatør tar hele dagen. Den farlige delen, hva regelen styrer, ble bestemt da blueprinten ble skrevet, av noen med `blueprints.write`. Å slette eller redigere regelen for hånd etterpå er fortsatt `automations.write`, admin.

Å slette en blueprint som en regel er laget fra, avvises, og avvisningen nevner reglene. Slett dem først. En innebygd blueprint kan ikke redigeres eller slettes.

## Agenter forhåndsviser først og lager så regelen

En agent får `list_blueprints`, `preview_blueprint` og `instantiate_blueprint`. Den får også `upgrade_blueprint_automation`, `create_blueprint`, `update_blueprint` og `delete_blueprint`. Den finner riktig blueprint, regner ut inngangene, viser hva regelen ville gjort, og lager den. Den går gjennom samme rute som skjermen bruker, med de samme inngangssjekkene. Agentens navn står mot den i loggboken.

En regel er en stående ordre om å styre utstyr hver gang triggeren utløses, så forhåndsvisningen kommer først. Hver skriving regelen deretter gjør, møter Safe writes. Se [Agent access](/nb/iot/mcp/#blueprints).

## Hvor blueprints og reglene deres lagres

* **Blueprints** anlegget skrev, ligger i tabellen `blueprints`. De innebygde ligger i binærfilen og lagres aldri.
* **En regel laget fra en** er en rad i `automations` som alle andre. Den har `blueprint_id`, `blueprint_version` og `blueprint_inputs`, som sier hvor den kom fra. `GET /api/automations` har dem som `blueprintId`, `blueprintVersion` og `blueprintInputs`.
* **Hver endring** står i systemloggen og loggboken, med hvem som gjorde den:
  * *blueprint created*.
  * *blueprint saved, now version 2*.
  * *automation made from blueprint motor_running_too_long version 1*.
  * *automation upgraded from blueprint pump_watch version 1 to 2*.
  * *blueprint deleted*.
* **Sikkerhetskopier** bærer både blueprintene og hver regels festing, så et gjenopprettet anlegg tilbyr nøyaktig de oppgraderingene det tilbød før. En sikkerhetskopi fra før blueprints fantes, gjenoppretter hver regel som skrevet for hånd.
* En regel hvis blueprint er borte, fortsetter å kjøre akkurat som den er. Et eksempel er en innebygd en som en senere utgave fjernet. Det er bare ingenting å oppgradere den til.
