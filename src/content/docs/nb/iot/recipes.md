---
title: "Settpunktoppskrifter"
description: "Settpunktene for en produktkvalitet brukt i ett grep: kontrollert som helhet, avvist som helhet, skrevet i rekkefølge og lest tilbake fra enheten."
---

Hvert anlegg har et laminert ark et sted med tallene for kvalitet A: sonetemperaturer, linjehastighet og dyseåpning. En operatør taster dem inn én og én. Hvert anlegg har historien om natten ett av dem ble tastet feil. Det samme gjelder omstillingen til 500 ml-flasken og nattsenkingen.

En oppskrift (recipe) holder de tallene i HotLoop og sender dem ut samlet. De sjekkes først som helhet og sendes i rekkefølge. Hvert ett leses tilbake fra enheten etterpå, og hvert ett står på protokollen. Hver oppskrift er også en entity, `scene.<id>`. Den er bygd for utstyr som kan skade noen. Derfor handler det meste av denne siden om hva som skjer når noe går galt.

## En oppskrift er et sett verdier, i rekkefølge, med en sjekk på hver

```json
{
  "id": "grade_a",
  "name": "Grade A",
  "description": "The 2pm run. Die at 210, line at whatever the order says.",
  "equipment_id": 7,
  "apply_permission": "recipes.apply",
  "params": [
    {"name": "speed", "label": "Line speed", "type": "number", "min": 0, "max": 400, "step": 10, "unit": "rpm", "required": true}
  ],
  "precondition": "states['input_boolean.line_ready'] == 'on'",
  "targets": [
    {"entity_id": "loop.line_02_die_tic", "service": "set_mode", "data": {"mode": "auto"}},
    {"entity_id": "loop.line_02_die_tic", "service": "set_setpoint", "data": {"value": 210}},
    {"entity_id": "number.line_02_speed", "service": "set_value", "data_expressions": {"value": "vars.speed"}},
    {"entity_id": "switch.line_02_heater", "service": "turn_on"},
    {"entity_id": "input_select.product", "service": "select_option", "data": {"option": "Grade A"}}
  ],
  "verify_sec": 10
}
```

* **`id`** er små bokstaver, sifre og understreker, og begynner med en bokstav. Den er entityens objekt-id, `scene.grade_a`, og endres aldri.
* **`equipment_id`** er noden i utstyrstreet oppskriften hører til, så den kan finnes. Recipes-skjermen grupperer etter den. La den utgå for en oppskrift for hele anlegget.
* **`params`** er det en anvendelse tar. De er de samme typede feltene et skript har. Typene er `number` med `min`, `max`, `step` og `unit`, så `text`, `boolean`, `select`, `entity`, `duration`, `alarm` og `tag`. Et mål leser ett som `vars.<name>` i en `data_expressions`-oppføring.
* **`precondition`** er et uttrykk i automatiseringsspråket som må være sant for at oppskriften skal starte. La den utgå, så finnes ingen.
* **`targets`** er verdiene, **i den rekkefølgen de sendes ut**. Hvert er en entity, tjenesten som setter den, og tjenestens data. Dataene er en verdi (`data`) eller regnet ut fra parameterne (`data_expressions`). Du kan ha opptil 200.
* **`verify_sec`** er hvor lang tid hver skrevne verdi får på seg til å dukke opp i en avlesning fra enheten. Den går fra 1 til 600, og standarden er 10.

### Et mål setter en verdi, aldri en handling

En oppskrift **setter verdier**. Den tar tjenestene som lar utstyret holde en verdi:

| Domene | Tjenester |
|---|---|
| `switch`, `input_boolean` | `turn_on`, `turn_off` |
| `number`, `input_number`, `input_counter` | `set_value` |
| `text`, `input_text` | `set_value` |
| `select`, `input_select` | `select_option` |
| `valve` | `set_position` |
| `motor` | `set_speed` |
| `loop` | `set_setpoint`, `set_mode` |

Et knappetrykk, en motorstart, en tellernullstilling og et ventilstopp avvises ved lagring. Det er handlinger, ikke verdier, og de hører hjemme i et [skript](/nb/iot/scripts/). «Apply grade A» ville trykket på en nullstillingsknapp hver gang noen bruker den. Ingen mener det med en oppskrift, og dagen det skjer under en kjøring, er dagen du finner det ut. Toggle avvises også, fordi en oppskrift som snur en bryter, gjør det motsatte hver annen gang.

HotLoop sjekker tre ting til når du lagrer:

* Et måls entity må finnes.
* Uttrykkene må kompilere.
* Den samme entityen kan ikke settes to ganger av samme tjeneste. To verdier for én innstilling ville overlatt vinneren til en rekkefølge ingen leser.

En sløyfes modus og settpunkt er to innstillinger, og begge kan settes. Sett modusen først, for et settpunkt for auto betyr ingenting for en sløyfe som er igjen i manuell.

## Bruk en oppskrift fra skjermen, en flis, en regel, et skript eller en agent

Du bruker en fra hvilken som helst av disse, og hver eneste gjør nøyaktig det som følger:

* Recipes-skjermen.
* Oppskriftens flis på Entities-skjermen.
* En regels eller et skripts `apply_recipe`-steg.
* MCPs `apply_recipe`.
* `POST /api/services/scene/turn_on`.

### 1. Kontrollert som helhet, avvist som helhet

Før en eneste verdi går noe sted, sjekker HotLoop alt dette:

* Parameterne sjekkes mot feltene sine. **En verdi flyttes aldri for å passe.** Tallet som går til anlegget, er nøyaktig det noen skrev inn, ellers går ingenting:
  * 450 på et felt med maksimum 400 avvises, ikke klemt til 400.
  * `"250"` for et tall avvises, ikke tolket.
  * 255 på et steg på 10 avvises, ikke avrundet.
* Oppskriftens egen tillatelse, når den nevner en (nedenfor), og MCP-skrivebryterne, for en agent.
* Forutsetningen, evaluert mot anlegget slik det er nå.
* Hvert datauttrykk. Et som feiler, avviser oppskriften, fordi et mål aldri sendes uten verdien det var ment å ha.
* Ingenting annet i denne prosessen skriver til en av entitiene (se Overlapp nedenfor).
* **Hvert mål, mot de samme Safe writes-sjekkene skrivingen vil møte, uten at noe skrives eller revideres.** Sjekkene er:
  * Skriving er på.
  * Taggen er skrivbar.
  * Verdien er innenfor taggens område.
      * Entityen er aktivert og godtar verdien. Det omfatter steget, valgene og en sløyfe i manuell for utgangen.
  * Enheten er tilkoblet.

**Hvis noe feiler, avvises hele oppskriften og ingenting skrives.** Du får aldri de ti første målene og så en avvisning. Du får alle årsakene, ikke bare den første, så en operatør retter en oppskrift med førti mål i ett jafs. Hvert mål sier hva det ble: `would_write`, `refused` med portens ord, eller `not_sent`.

### 2. Skrevet i rekkefølge, under én kall-id, og aldri rullet tilbake

Så går målene ut i rekkefølge, hvert gjennom Safe writes, og det finnes ingen bakdør. Hver skriving bærer anvendelsens **kall-id**. Du finner hele anvendelsen med `GET /api/writes?call=<id>`, i revisjonssporet ved siden av alle andre skrivinger.

En sjekk kan bestå og skrivingen likevel feile et øyeblikk senere. En PLS kan svare på en skriving med et unntak. En kabel kan bli sparket løs, eller noen kan avarmere en tag mellom sjekken og skrivingen. **Det første målet som ikke går gjennom, stopper anvendelsen.** De etter den sendes ikke, og de sier `skipped`.

**Ingenting som allerede er skrevet, angres.** Det er bevisst og følger regelen hver HotLoop-skriving følger, fordi å angre i seg selv er en skriving:

* Den gjøres uten at noen ba om den.
* Den lander på utstyr som allerede har flyttet seg.
* Den lander i øyeblikket noe nettopp har vist at anlegget ikke oppfører seg som forventet.

Slik blir en halvt anvendt oppskrift til en fullstendig forvirret linje. Å avgjøre hva man gjør med det, er operatørens jobb. Operatøren får nøyaktig den informasjonen som trengs for å gjøre det:

```text
PARTIAL v3: 2 of 5 written before one failed, nothing undone
  1. set_mode loop.line_02_die_tic: written, verified
  2. set_setpoint loop.line_02_die_tic: written, verified
  3. set_value number.line_02_speed: failed: the device answered the write with an exception
  4. turn_on switch.line_02_heater: skipped
  5. select_option input_select.product: skipped
```

Hvert mål ender i en av fire tilstander:

* `written`.
* `failed`: den gikk ut og enheten sa nei, eller sa ingenting, så det er ikke kjent om den tok.
* `not_sent`: porten avviste den i siste liten.
* `skipped`.

Anvendelsen er `applied` når hvert mål ble skrevet. Den er `partial` når noen ble det, og `failed` når det første ikke ble det.

Recipes-skjermen tilbyr da **Apply the remaining targets**. Det er en ny anvendelse av målene som ikke ble skrevet, med samme versjon og parametere. Den sjekkes hel på nytt først og revideres under sin egen kall-id. Forelderen er `application:<id>`, så de to finnes sammen. Den er aldri automatisk. Noen ser på hva som skjedde, retter det som stoppet den, og trykker på knappen.

### 3. Lest tilbake, for skrevet er ikke det samme som tatt imot

En PLS kan godta en skriving og egen logikk kan overskrive den på neste scan. Et skalert register kan ta imot 12.34 og holde 12.3. Så etter den siste skrivingen leser HotLoop hver skrevne verdi tilbake:

* For et mål på en enhet godtar den bare en avlesning **tatt etter skrivingen**. Hurtiglageret som husker hva enheten sa før, kan ikke bekrefte noe.
* Den leser fra entityens tilstand. For en ventil, en motor og en sløyfe leser den attributtet tjenesten setter, altså ett av disse:
  * `current_position`, `speed`, `setpoint` eller `mode`.
* Et tall stemmer innenfor en milliondel av seg selv. Et flyttallsregister gir 0.1 tilbake som 0.10000000149, som er det samme settpunktet. Alt annet må stemme nøyaktig.

Hvert skrevne mål er **`verified`** når det leses tilbake. Det er **`unconfirmed`** hvis det ikke har gjort det innen `verify_sec`, og linjen sier hva som ble lest i stedet:

```text
  3. set_value number.line_02_speed: written, unconfirmed (not confirmed within 10s: read back 240, not 250)
```

Unconfirmed vises **gult**, aldri grønt, på Recipes-skjermen. Det er en advarsel i loggboken og systemloggen. Det er ikke en feil, fordi verdien gikk ut, enheten godtok den, og anvendelsen er fortsatt `applied`. Det er et flagg som sier gå og se, fordi enheten ikke har vist verdien ennå. En helper holder sin egen verdi, så et helper-mål verifiseres rett fra den.

Svaret kommer når tilbakelesingen er ferdig, så å bruke en oppskrift tar opptil `verify_sec`.

## To oppskrifter skriver aldri til samme settpunkt samtidig

To oppskrifter som fletter skrivingene sine til samme settpunkt, lar det stå på den som landet sist, som ingens oppskrift er. Så mens en anvendelse skriver og leser tilbake, holder den hver entity den retter seg mot. En annen anvendelse som retter seg mot noen av dem, avvises med `409`. Avvisningen sier hvilken oppskrift som er i veien, så vent på den, og bruk deretter.

Holdet lever i prosessen. En anvendelse fra Gateway og en fra en `--mcp-stdio`-prosess ved siden av holder ikke hverandre tilbake. Kjør én skriver, eller hold agentens oppskrifter og operatørenes på ulikt utstyr.

## Hver endring i det en oppskrift skriver, er en ny versjon, og en versjon endres aldri

En oppskrifts navn, beskrivelse, utstyrsnode og tillatelse tilhører oppskriften, og de endres på stedet. **Det den skriver, er en versjon, og en versjon endres aldri.** Å lagre andre mål, parametere, en forutsetning eller `verify_sec` lagrer neste versjon og gjør den gjeldende. Versjon 3 er nøyaktig det den var dagen den ble lagret, for alltid. Hver anvendelse registrerer versjonen og parameterne den kjørte med. Det som gikk ut til anlegget forrige tirsdag, kan alltid besvares.

* Å endre bare navnet, eller bare notatet, lager ingen versjon.
* En lagring gjort mot en versjon noen andre siden har erstattet, avvises med `409`. Deres endring kastes aldri i det stille. Redigereren sender versjonen den redigerte.
* Du kan bruke en eldre versjon ved å velge den i anvendelsesskuffen eller sende `"version": 2`. Anvendelsen sier at det var versjon 2.
* Versions-skuffen viser hver versjon med hvem som lagret den og notatet deres. Den viser også hva som endret seg fra den forrige, mål for mål.

Å slette en oppskrift sletter versjonene. Anvendelsene beholdes, fordi de er det som ble sendt til anlegget, og den historikken overlever oppskriften.

## Fang en kjørende linje i stedet for å taste førti mål

Ingen skriver en oppskrift med førti mål for hånd når linjen allerede kjører kvalitet A. **Capture** tar entitiene du velger og lager et utkast til en oppskrift. Utkastet setter hver tilbake til det den holder akkurat nå, i den rekkefølgen du valgte dem:

* Et talls verdi.
* En bryters på eller av.
* Et valgs alternativ.
* En ventils posisjon.
* En motors hastighet.
* En sløyfes modus, og så settpunktet.

Du gir utkastet navn, trimmer det, gjør tallene som endres per ordre om til parametere, og lagrer.

En entity der verdien ikke er kjent eller ikke er pålitelig, **avvises, ikke fanges**. Det gjelder en avlesning med annen kvalitet enn god, `unknown`, `unavailable` og en deaktivert entity. En oppskrift bygd fra en dårlig avlesning skriver den dårlige avlesningen tilbake til anlegget hver gang noen bruker den.

## Operatører bruker oppskrifter, ingeniører skriver dem

Operatører bruker oppskrifter (`recipes.apply`), admins skriver dem (`recipes.write`), og alle leser dem (`recipes.read`). Å laste kvalitet A er det operatøren er der for. Å bestemme hva kvalitet A er, er en ingeniørs avgjørelse.

En oppskrift kan nevne en snevrere tillatelse av sin egen, som `"apply_permission": "recipes.apply.night_setback"`. Å bruke den krever da også den tillatelsen, og operatørrollen har den ikke. Legg den til i tillatelseslisten til hver person som har lov til å bruke den oppskriften:

```json
["recipes.read", "recipes.apply", "recipes.apply.night_setback"]
```

`recipes.apply.*` gir hver oppskrifts tillatelse, og en admin har alt.

En bruker uten tillatelsen avvises, og **avvisningen står på protokollen**. Den ligger i oppskriftens historikk med navnet deres på, som enhver annen anvendelse. Scene-entityen fungerer på samme måte.

En agent har ingen brukers tillatelser, så **en agent bruker aldri en oppskrift som nevner sin egen tillatelse**. Den kan lese oppskriften og spørre om den ville latt seg bruke, og svaret sier hvorfor ikke.

## En forutsetning stopper de riktige tallene i feil øyeblikk

```json
"precondition": "states['input_boolean.line_ready'] == 'on' and float(states['sensor.line_02_die_temp']) < 250"
```

Forutsetningen er i automatiseringsspråket. Når noen trykker Apply, evaluerer HotLoop den:

* Mot anlegget slik det er akkurat da.
* Med parameterne som `vars`.

Usann avviser oppskriften og sier det. Forutsetningen vokter mot å bruke de riktige tallene i feil øyeblikk, og den er ikke en sikkerhetslås. En sikkerhetslås bor i PLS-en, der den fortsatt virker når nettverket ikke gjør det.

## Bruk en oppskrift fra en regel, et skript eller en agent

En regel eller et skript bruker en med et `apply_recipe`-steg (se [Automations](/nb/iot/automations/)):

```json
{"type": "apply_recipe", "params": {"recipeId": "grade_a", "params": {"speed": 250}}}
```

Den bruker oppskriften som regelen, `automation:<id>`, eller skriptet, `script:<id>`, med den kjøringens kilde på hver skriving. Anvendelsens forelder er kjøringen. Steget feiler med mindre hvert mål ble skrevet. En ubekreftet verdi får det ikke til å feile, og sporet sier `NOT confirmed by read-back`. Et skripts tørrkjøring sjekker også oppskriften.

Over MCP dekker tre verktøy det:

* `list_recipes` viser hver oppskrift med målene og parameterne.
* `validate_recipe` spør om en ville latt seg bruke akkurat nå.
* `apply_recipe` bruker den, med en **påkrevd** begrunnelse.

En agents skrivinger bærer kilden `mcp`, så porten gjelder hver eneste av dem. Med skriving slått av (`HOTLOOP_ALLOW_WRITES`) avvises `apply_recipe` før noe sjekkes. Se [Agent access](/nb/iot/mcp/#oppskrifter).

## Hver oppskrift er en entity du kan se, bruke og trigge på

Hver oppskrift er en `scene`-entity. Tilstanden er tidspunktet for den siste anvendelsen som skrev noe, eller `unknown` før den første. Attributtene sier hvordan den nyeste anvendelsen gikk:

* `last_result`, `last_version`, `last_applied_by` og `last_application`.
* `unconfirmed`, når så mange verdier fra en anvendt en ikke ble lest tilbake.

Flisen har en Apply-knapp, og `scene.turn_on` bruker den, med `params` og `version` i dataene. En regel kan trigge på tilstanden, som flytter seg én gang per anvendelse som skrev noe. Å slette en oppskrift gjør entityen foreldreløs, på samme måte som å slette et skript.

## Protokollen beholder hver anvendelse, avvisninger inkludert

Hver anvendelse, avviste inkludert, er en rad i `recipe_applications`. Raden har oppskriften, versjonen og parameterne. Den har hvem som brukte den, hvorfra og hvorfor. Den har også kall-id-en, hva som ble av hvert mål, og om det ble lest tilbake.

Raden åpnes før den første skrivingen og avsluttes etter tilbakelesingen. En anvendelse prosessen dør midt i, sier derfor fortsatt at den startet. Gateways neste oppstart merker den `failed`, `interrupted by restart`, med peker til kall-id-en i skriverevisjonen. Ingenting gjenopptar den.

Hver anvendelse er én linje i systemloggen under scenen. Den er også én oppføring i [loggboken](/nb/iot/logbook/), typen `recipe`, ved siden av skrivingene den gjorde. En oppskrifts historikk beholder de nyeste 5000 anvendelsene.

## Hver prosess ser hver endring

Hver endring av en oppskrift og hver anvendelse kunngjøres til hver prosess på databasen. En oppskrift lagret på én pod er den den andre bruker. En anvendelse en `--mcp-stdio`-prosess gjør, flytter Gateways scene-entity.

## Oppskrifter, versjoner og anvendelser kommer tilbake med hver sikkerhetskopi

Oppskrifter, hver versjon og hver anvendelse er med i sikkerhetskopier, og de kommer tilbake nøyaktig som de var. En anvendelse sikkerhetskopien tok midt i, kommer tilbake som `applying`. Den merkes `failed` ved første oppstart, som et krasj. Se [Backups and restore](/nb/iot/backup/).

## Hver oppskriftsrute i én tabell

[HTTP-API-et](/nb/iot/api/#oppskrifter) har hver rute. Kort fortalt:

| <span class="sr-only">Detaljer</span> | <span class="sr-only">Detaljer</span> |
|---|---|
| `GET /api/recipes` | hver oppskrift, dens gjeldende innhold og siste anvendelse |
| `POST /api/recipes` | opprett én, som versjon 1 |
| `POST /api/recipes/capture` | et utkast fra det entitetene holder nå |
| `PUT /api/recipes/{id}` | lagre; nytt innhold er en ny versjon |
| `GET /api/recipes/{id}/versions` | hver versjon, som lagret |
| `POST /api/recipes/{id}/validate` | ville den blitt brukt nå? ingenting skrives |
| `POST /api/recipes/{id}/apply` | bruk den: `200` brukt, `409` avvist, `502` delvis eller mislyktes |
| `GET /api/recipes/{id}/applications` | hver anvendelse, avslag inkludert |
