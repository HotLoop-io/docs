---
title: "Skript"
description: "Skriv en syklus én gang, gi den navn og kjør den fra en regel, skjerm eller MCP. En prøvekjøring går gjennom den ekte skriveporten før noe flytter seg."
---

Hvert anlegg har en håndfull prosedyrer det kjører nøyaktig likt hver gang. CIP-syklusen, linjespylingen og omstillingen til produkt B er tre av dem. Dagen en fjerde automatisering får en kopi og bare tre får rettelsen, er dagen det svir. Så du skriver prosedyren én gang, gir den et navn, og alt som trenger den, kaller den ved navn:

* En operatør, fra Scripts-skjermen.
* En regel, med et `call_script`-steg.
* En agent, med `run_script`.
* Hva som helst, gjennom `POST /api/services/script/turn_on`.

Et skript snakker automatiseringsspråket og kjører på den samme sekvenskjøreren som en regels handlinger. Hver skriving det gjør, går gjennom Safe writes. Det har ingen bakdør, og har aldri hatt.

## Et skript er en navngitt sekvens med typede innganger

```json
{
  "id": "cip_cycle",
  "name": "CIP cycle",
  "description": "Caustic wash, rinse, done. Tank must be empty.",
  "fields": [
    {"name": "minutes", "label": "Wash time", "type": "number", "min": 5, "max": 60, "step": 5, "unit": "min", "required": true},
    {"name": "circuit", "type": "select", "options": ["tank_1", "tank_2"], "default": "tank_1"}
  ],
  "sequence": [
    {"type": "condition", "params": {"expression": "float(states['sensor.cip_tank_level']) < 5"}},
    {"type": "call_service", "params": {"entityId": "switch.cip_pump", "service": "switch.turn_on"}},
    {"type": "delay", "params": {"seconds": 5}},
    {"type": "wait", "params": {"expression": "float(states['sensor.cip_return_temp']) > 70", "timeoutSec": 900}},
    {"type": "log_event", "params": {"message": "CIP on {{ vars.circuit }} for {{ vars.minutes }} minutes"}},
    {"type": "call_service", "params": {"entityId": "switch.cip_pump", "service": "switch.turn_off"}}
  ],
  "mode": "skip",
  "maxRuntimeSec": 1800
}
```

* **`id`** er små bokstaver, sifre og understreker, og begynner med en bokstav. Den er også entityens objekt-id, så dette er `script.cip_cycle`, og den endres aldri.
* **`fields`** er det en kjøring tar. De er de samme typede inngangene overalt i HotLoop:
  * `number` med `min`, `max`, `step` og `unit`.
  * `text` med `max_length` og `pattern`.
  * `boolean`.
  * `select` med `options`.
  * `entity` med `domain`-ene den tar.
  * `duration` (sekunder, eller `90s`, `1h30m`).
  * `alarm` og `tag`.

  Hvert felt kan være `required` eller ha en `default`. En standardverdi feltet selv ville avvist, avvises når du lagrer. Et steg leser et felt som `vars.<name>`.
* **`sequence`** er hele automatiseringsspråket, og [Automations](/nb/iot/automations/) har alle stegene. Stegtypene er:
  * `call_service`, `write_tag`, `condition`, `wait` og `stop`.
  * `call_script`, `set_variable`, `delay`, `log_event` og resten.
* **`mode`** og **`maxRuntimeSec`** står nedenfor.

Et skript kompileres når det lagres, som en regel. Alt dette avvises ved lagring:

* Et steg som ikke lar seg dekode.
* Et uttrykk som ikke kompilerer.
* En ventetid lengre enn en kjøring kan vare.
* Et felt som ikke gir mening.

Du finner det ut i redigereren, ikke klokka 03 om natten med pumpa halvveis i en vask.

## Felt sjekkes og rettes aldri, så verdien er den noen skrev inn

Før det første steget kjører, sjekker HotLoop det kjøringen fikk, mot feltene. Hver verdi må være en feltet tar, og hver påkrevde må være der. Et felt skriptet ikke har, er en feil, ikke noe som stille ignoreres.

**En verdi flyttes aldri for å passe.** Disse avvises, ikke rettes:

* 70 minutter på et felt med maksimum 60 avvises, ikke kuttet til 60.
* `"12"` for et tall avvises, ikke tolket.
* 12.5 på et steg på 5 avvises, ikke avrundet.

Verdien som går videre for å styre utstyr, er nøyaktig den noen skrev inn, ellers kjører ingenting i det hele tatt. En avvist kjøring etterlater ingen kjøring, fordi ingenting startet.

## Kjør et skript fra skjermen, en flis, API-et, en regel eller en agent

| Fra | Hvordan | Krever |
|---|---|---|
| Skript-skjermen | **Kjør** på kortet, fyll ut skjemaet | `scripts.run` |
| Entiteten | **Kjør** på flisen, eller `POST /api/services/script/turn_on` med feltene som data | `scripts.run` |
| API-et | `POST /api/scripts/{id}/run` med `{"fields": {...}, "reason": "..."}` | `scripts.run` |
| En regel | et `call_script`-trinn | regelens egen rettighet |
| En agent | `run_script` over MCP | MCP-skriving på |

Operatører kjører skript og admins skriver dem. Å kjøre CIP-syklusen er det knappen er til for. Å bestemme hvilke ventiler CIP-syklusen åpner, er en ingeniørs avgjørelse, og det forblir det.

En kjøring svarer så snart den har startet, med id-en sin. Be den om å `wait`, så svarer den når den er ferdig. Svaret bærer utfallet og sporet av hvert steg. **Stop** avbryter hver kjøring av skriptet der den er, i hver prosess, også en ventetid eller en forsinkelse. Bruk `POST /api/scripts/{id}/stop` eller `script.turn_off`. Det et steg allerede hadde skrevet, blir stående skrevet. Å angre er også en skriving, gjort uten at noen ba om det, til utstyr som allerede har flyttet seg. Det er operatørens avgjørelse, ikke vår.

## Hver skriving går gjennom porten

Et skript kjører som **`script:<id>`**. Hver skriving det gjør, hvert tjenestekall og hver loggline bærer det som aktør. Hver skriving revideres mot det i `GET /api/writes`, avvist eller ikke. **Kilden** er den som startet kjøringen: `ui` fra skjermen, `automation` fra en regel, `mcp` fra en agent.

Det har betydning fordi porten avgjør ut fra kilde, så et skript en agent starter, skriver som `mcp`. Med `HOTLOOP_ALLOW_WRITES` av, avvises hver av skrivingene. Agentens egen `write_tag` ville også blitt avvist. `run_script` og en agents `script.turn_on` avviser på forhånd i det tilfellet. De kjører ikke et skript der hver skriving kommer til å sprette tilbake.

Kjøringen registrerer hvem som ba om den (`actor`), hvordan (`source`) og hva som kalte den (`parent`: `automation_run:812`, `script_run:77`). Du kan gå fra en skriving tilbake til regelen, skriptet og personen eller agenten bak.

## Sjekk et skript mot det levende anlegget før du kjører det

Bruk `POST /api/scripts/{id}/run?dry_run=true`, **Check first** i kjøreskuffen, eller `run_script` med `dryRun`. Feltene sjekkes på samme måte. Deretter gås hvert steg gjennom mot anlegget slik det er akkurat nå:

* Hver `write_tag` og `call_service` legges fram for Safe writes' egne sjekker. Det er den samme koden den ekte skrivingen kjører. En tørrkjøring kan derfor ikke si ja til noe den ekte skrivingen ville avvist. Ingenting skrives og ingenting revideres.
* En `condition` evalueres nå, og en som er usann, avslutter gjennomgangen der den ville avsluttet kjøringen.
* En `set_variable` bindes, så stegene etter den ser det de ville sett.
* En `call_script` går gjennom skriptet den kaller, med stegene nummerert under kallet (`3.1`, `3.2`).
* En `wait`, en `delay` og alt som ikke skriver til noe utstyr, er `not_checked`. Eksempler er en melding, et HTTP-kall og en alarm som utløses. En tørrkjøring venter ikke femten minutter for å fortelle deg hva tanken da vil vise.

Den første skrivingen som ville blitt avvist, avslutter gjennomgangen, fordi den ville avsluttet kjøringen. Svaret sier det med portens ord: `step 2 (call_service): cip/pump: this tag is not marked writable`.

En ren tørrkjøring er et råd, ikke et løfte. En enhet kan falle ut og noen kan avarmere en tag. En ventetid gir anlegget all den tiden det trenger til å ombestemme seg mellom sjekken din og steget.

## Kjøremodi avgjør hva en andre kjøring gjør

Modusen sier hva en kjøring ba om mens en annen kjøring av samme skript pågår. Den bruker de samme ordene som en regel, med én forskjell.

| Modus | En andre kjøring |
|---|---|
| `skip` | avvist, `409`, og en `skipped`-kjøring i historikken som sier hvorfor. **Standarden**, og det riktige svaret for alt som styrer utstyr |
| `queue` | venter på tur og starter når den foran er ferdig. Bare én dyp: en tredje avvises |
| `restart` | avbryter den pågående der den er, og starter så snart den har stoppet. To kjøringer overlapper aldri |
| `parallel` | kjører ved siden av |

En regels kø dropper den eldre ventende kjøringen i stillhet, og et skripts kø avviser den nyere høylytt. En regel utløses av en trigger som ikke bryr seg. Noen, eller noe, ber om et skript og kan vente på svaret. «Kjøringen din skjedde aldri, i det stille» er ikke et svar.

Et `call_script`-steg som venter på et opptatt skript, feiler (`script busy`). Et steg som ikke venter, noterer det i sporet og går videre. Alt det noen gang skulle gjøre, var å starte skriptet.

`maxRuntimeSec` begrenser én kjøring, og den er fem minutter når den er null. En kjøring som går ut på tid, er `timed_out`. Det gjelder mellom steg og midt i en ventetid.

## Skript som kaller skript, stopper før en løkke

Et `call_script`-steg kjører et skript fra en regel eller fra et annet skript. Med `wait` tar steget skriptets utfall som sitt eget. Skriptet er en del av kjøringen som kalte det. Avbryt kalleren, eller la den gå ut på tid, så stopper skriptet den venter på også. Uten `wait` startes skriptet og overlates til å bli ferdig selv.

To grenser hindrer et skript i å gå i løkke:

* **Et skript som ville kalt seg selv, avvises når det lagres**, direkte eller gjennom en hvilken som helst kjede av andre skript. Avvisningen lyder `script b would call itself: b calls a calls b`. Det samme gjelder en redigering som lukker en løkke.
* **Fem nivåer dypt, ved kjøring.** Et sjette skript i én kjede feiler steget som ville kalt det, og kjeden med det. En løkke kan komme forbi lagringen når to prosesser lagrer to halvdeler av den i samme øyeblikk. Kjøringen fanger den. Et skript som allerede kjører i sin egen kjede, avvises og kjøres ikke en gang til.

## Hvert skript er en entity du kan se, kjøre og trigge på

Hvert skript er en entity, `script.<id>`, plattform `script`. Tilstanden er `on` mens en kjøring av det pågår, i en hvilken som helst prosess, og `off` når ingen gjør det. Attributtene bærer `mode`, `fields` og hvor mange kjøringer som pågår (`current`). De sier også når det sist startet og hvordan det endte.

Entityen ligger på Entities-skjermen med en **Run**-knapp, i `list_entities` over MCP og i `/api/states`. En regel kan ha en tilstandstrigger på den: «når CIP-syklusen går av, logg batchen». Å slette et skript gjør entityen foreldreløs, på samme måte som å slette en alarmdefinisjon. En admin sletter den foreldreløse når ingenting refererer til den lenger.

## Kjørehistorikken viser hvem som kjørte hva, og hvordan det endte

Hver kjøring er en rad i `script_runs`. Raden har hvem som kjørte den og hvordan, og feltene den fikk etter at de var sjekket. Den har sporet av hvert steg, med oppløste innganger og ikke maler. Den har også hvordan kjøringen endte og hvorfor.

Du leser den gjennom `GET /api/scripts/{id}/runs` og kjøreskuffen. [Loggboken](/nb/iot/logbook/) viser skriptkjøringer som typen `script`. Den finner dem via skriptets entity eller via alt en kjøring skrev til. Historikken beholder de nyeste 500 kjøringene av hvert skript, samme grense som automatiseringskjøringer har.

En kjørings rad åpnes før det første steget og avsluttes etter det siste. Når prosessen stopper, avbryter den hver pågående kjøring der den er og registrerer `cancelled: interrupted by restart`. Et krasj kan kutte en kjøring uten at noen er igjen til å avslutte raden. Gateway merker den kjøringen på samme måte ved neste oppstart.

**Ingenting gjenopptar en kjøring.** Å fortsette fra steg fire i en CIP-syklus en time senere, uten at noen ba om det, er verre enn å si at den stoppet. Anlegget har gått videre.

## Mer enn én prosess kjører skript, og alle er enige

Gateway og en `--mcp-stdio`-prosess ved siden av (eller to pods midt i en utrulling) kjører begge skript. En kjørings tilstand ligger i databasen, og hver prosess lytter etter endringer på `hotloop_script`. Derfor:

* Et skript startet i én prosess viser `on` i entityen i hver prosess.
* Et skript lagret på én pod er skriptet på den andre. Kjøringene der avbrytes hvis stegene endret seg.
* **Stop** stopper hver kjøring av det, i hver prosess.

En kjøremodus holdes per prosess. To prosesser kan hver starte én kjøring av et `skip`-skript i samme øyeblikk. Når en agents helper og operatørens skjerm kjører samme prosedyre i samme sekund, bestemmer teamet ditt hva som skjer. Ingen lås fra oss avgjør det.

## Skript og kjøringene deres kommer tilbake med hver sikkerhetskopi

`scripts` og `script_runs` er med i hver sikkerhetskopi og kommer tilbake ved gjenoppretting, med historikken. En kjøring sikkerhetskopien tok midt i, kommer tilbake som `running`. Den merkes `interrupted by restart` ved første oppstart, som alle andre. Se [Backups and restore](/nb/iot/backup/).

## Tillatelser for hver skriptrute, etter rolle

Hver rute, dens rettighet og svarene dens står i [HTTP-API-et](/nb/iot/api/#skript).

| Rettighet | leser | operatør | administrator |
|---|---|---|---|
| `scripts.read`: liste dem, kjøringene deres | ja | ja | ja |
| `scripts.run`: kjøre, prøvekjøre, stoppe, `script.turn_on`/`turn_off` | nei | ja | ja |
| `scripts.write`: opprette, redigere, slette | nei | nei | ja |
