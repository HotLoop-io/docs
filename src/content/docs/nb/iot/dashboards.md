---
title: "Høytytende HMI og web-HMI"
description: "Høytytende HMI og web-HMI-programvare i nettleseren. HotLoop Glass kjører på et panel, på en vegg og på en telefon. Gratis, uten lisensnøkler."
sidebar:
  label: "Glass"
---

Et anlegg med én skjerm per stasjon ender opp med førti skjermer ingen kan endre uten en ingeniør. HotLoop Glass erstatter dem med sider av kort som noen på gulvet bygger én gang. Målere, trender, lister over entities, en knapp som starter pumpen, en plantegning med temperaturene plassert der sonene er. Bygg så mange anlegget trenger. Gi hver til rollene som trenger den, eller til den ene skjermen den bor på. Den gamle Board er bare én av dem.

Glass finnes i HotLoop IoT, Edge og Gateway, og Relay har ikke noe grensesnitt og ingen Glass-skjermer. Glass-panelmodus er bygd av denne siden og ingenting annet, så resten av siden leses slik den gjør.

## Høytytende HMI, bygget for ISA-101

Rotete skjermbilder bremser operatørene. HotLoop Glass gir deg høytytende operatørbilder etter ISA-101 som holder seg rolige når linjen er travel. [Snakk med en ingeniør](https://hotloop.io/talk-to-an-engineer/).

## ISA-101 HMI som operatørene leser med et blikk

ISA-101 HMI er måten du holder bildet rent på. HotLoop Glass følger den praksisen, så teamet ditt ser tilstanden på linjen og ikke en vegg av farger. [Prøv HotLoop gratis](/nb/iot/install/).

## Web-HMI og nettbasert HMI-programvare i nettleseren

Slutt å bygge en egen klient for hver stasjon. HotLoop Glass er web-HMI og nettbasert HMI-programvare du åpner i en nettleser. [Prøv HotLoop gratis](/nb/iot/install/).

## Mobil HMI og nettleserbasert HMI på enheten du allerede har

Mobil HMI og nettleserbasert HMI betyr samme skjermbilde på en telefon, et nettbrett eller et panel. HotLoop Glass er det skjermbildet, og det er responsiv HMI-programvare: én layout som tilpasser seg fra panel-PC til telefon. [Last ned HotLoop](/nb/iot/install/) og åpne Glass på telefonen din.

## Hvorfor en Glass-skjerm aldri styrer anlegget og aldri trenger et telefonoppsett

**Et kort styrer ingenting.** Det første designspørsmålet for enhver side med knapper er om siden er en andre måte å kjøre anlegget på. Det er den ikke. Et kort navngir en tag, en entity, et skript eller en oppskrift, og nettleseren gjør med den det hver annen skjerm gjør. En skriveknapp poster til `POST /api/write`. En entitys kontroller kaller `POST /api/services`. En skriptknapp åpner kjøreforespørselen på Scripts-skjermen, og et oppskriftskort åpner anvendelsesskuffen på Recipes-skjermen. Hver av dem har sin egen tillatelse og møter Safe writes, så en Glass-skjerm kan heller ikke være en vei utenom. `dashboards.write` vokter hvem som bestemmer hva knappene er. Det er en ingeniørs avgjørelse, og den er bare for admin av samme grunn som å skrive et skript er det.

Så en Glass-skjerm lagret av en admin gjør ingenting før en operatør trykker på noe. Det trykket gjør er nøyaktig det å trykke på det på en hvilken som helst annen skjerm gjør, ned til revisjonsraden.

**Et oppsett er en flyt, ikke koordinater.** Kort står i leserekkefølge. Hvert sier hvor bredt det er av tolv kolonner og hvor høyt i rader, og vet ingenting om hvor det lander. Du får tolv kolonner på en panel-PC, seks på en laptop med et annet vindu ved siden av, to på et nettbrett og én på en telefon. Et oppsett av pikselposisjoner er riktig på nøyaktig én skjerm. Glass-panelmodus må være riktig på hvilken skjerm maskinen enn har.

Så ingen bygger noen gang telefonversjonen, fordi det ikke finnes noen.

**Lagringer navngir versjonen.** To personer som redigerer én Glass-skjerm, skjer ved skiftbytte. En lagring bærer `version` den ble åpnet ved. En utdatert avvises med en `409` som sier hvem som kom først. Uten det sletter den andre som trykker Save, den førstes ettermiddag, og ingen av dem ser det.

## Modellen bak hver Glass-skjerm

```json
{
  "id": "line-2",
  "name": "Line 2",
  "description": "The extruder, for the floor.",
  "kind": "cards",
  "roles": ["operator", "admin"],
  "homeFor": ["operator"],
  "screens": ["line-2-panel"],
  "position": 1,
  "version": 3,
  "cards": [
    {"id": "temp", "type": "gauge", "title": "Zone 1", "w": 3, "h": 3,
     "config": {"tag": "press-01/Zone1_Temp"}},
    {"id": "go", "type": "button", "w": 3, "h": 1,
     "config": {"tag": "line-02/Speed", "value": 250, "label": "Run at 250", "confirm": true}}
  ]
}
```

- **`id`** er små bokstaver, sifre, bindestreker og understreker, og begynner med en bokstav. Den står i adressen og endres aldri, og `wall` er veggtavlas.
- **`kind`** er `cards`, eller `wall` for veggtavla.
- **`roles`** er rollene Glass-skjermen tilbys. Tom betyr hver rolle. Den som har `dashboards.write`, ser hver Glass-skjerm uansett hva den sier, fordi de trenger å rette den ingen andre kan åpne. En rolle som ikke tilbys en skjerm, får en `404` for den ved navn. En seer kan ikke finne ut hva som finnes ved å spørre.
- **`homeFor`** er rollene den åpnes for når de kommer uten noen adresse som ber om noe. En rolle har høyst én, og Glass-skjermen må tilbys rollene den er hjem for.
- **`screens`** er de fysiske skjermene den er for. Et skjermnavn hører til én Glass-skjerm.
- **`position`** ordner bryteren, og nye skjermer havner sist.
- **`cards`** står i leserekkefølge, opptil 60 per Glass-skjerm og 2 MB for alle.
- **`version`** går opp med én ved hver lagring.

Et kort har en `id`, unik i sin Glass-skjerm og laget av siden. Det har en `type`, en valgfri `title`, `w` (1 til 12) og `h` (1 til 8). Dets `config` avhenger av typen. Utelat `w` og `h`, så brukes typens standard. En config sjekkes strengt. En nøkkel typen ikke har, er en feil, og det som lagres, har hver standardverdi fylt ut. Et kort som navngir en tag, entity, skript eller oppskrift som ikke finnes, avvises når Glass-skjermen lagres. Det samme gjelder en knapp på en tag som ikke er markert skrivbar, eller en der tallet er utenfor taggens område. Porten ville avvist hvert trykk, og personen som bygger den, bør høre det, ikke personen som trykker.

## Kortene

| Type | Hva det er | Config | Standardstørrelse |
|---|---|---|---|
| `status` | Enheter oppe, tagger som rapporterer, alarmer, historian, oppetid: stripen på Board | ingen | 12 x 1 |
| `gauge` | Én tag som Boards skive, med området og alarmgrensene markert | `tag` | 3 x 3 |
| `value` | Én tag som et stort tall, farget etter alarmtilstanden | `tag`, `decimals` | 3 x 2 |
| `trend` | Opptil seks tagger over 15 minutter til en uke | `tags`, `minutes`, `labels` | 6 x 3 |
| `entities` | Entitetene du velger, som egne fliser med egne kontroller | `entities` (opptil 30) | 6 x 3 |
| `alarms` | Alarmlisten, med Kvitter for den som har lov | `outstanding`, `limit`, `devices`, `equipment` | 6 x 3 |
| `button` | Skriver én verdi til én tag, etter å ha spurt | `tag`, `value`, `label`, `confirm` | 3 x 1 |
| `script` | Kjører et skript gjennom forespørselen på Skript-skjermen | `script`, `label` | 3 x 1 |
| `recipe` | Velger én av opptil åtte oppskrifter og åpner anvendelsesskuffen | `recipes` | 4 x 2 |
| `markdown` | Tekst: overskrifter, lister, fet, kursiv, kode, http(s)-lenker | `text` | 4 x 2 |
| `camera` | Et stillbilde som oppdateres, eller en bevegelses-JPEG-strøm | `url`, `stream`, `refreshSec` | 6 x 4 |
| `map` | En planløsning med levende tagger plassert på den | `image`, `markers` | 6 x 5 |
| `setpoint` | Et tall som tastes inn for én tag, med grenser, en enhet og en bekreftelse, og det enheten melder tilbake | `tag`, `label`, `min`, `max`, `step`, `unit`, `decimals`, `confirm` | 3 x 3 |
| `machine` | En maskin som én flis: tilstanden, trinnet, tid i syklus, to til fire avlesninger og en liten trend, og et trykk som åpner skjermen | `running`, `fault`, `online`, `stage`, `clock`, `readings`, `trend`, `screen` | 3 x 3 |
| `bits` | Alarm- eller statusbiter som et kompakt rutenett av navngitte celler | `bits`, `tone` | 4 x 2 |
| `symbols` | Et bilde av en maskin eller en prosess: symboler plassert per piksel på en bakgrunn, forbundet med rør, tegnet fra taggene sine | `image`, `width`, `height`, `symbols`, `pipes`, `view` | 8 x 5 |

Her er det som er verdt å vite om kortene som ikke er åpenbare:

- **`button`** sender `value` som den typen den ble lagret som. Et tall er et tall, `true` er en boolsk verdi og en streng er tekst. `1` og `1.0` er ulike skrivinger på en PLS, og porten avgjør etter JSON-typen, så kortet gjør aldri den ene om til den andre. `confirm` er på med mindre den slås av, og da spør kortet «this commands real equipment» med gjeldende verdi og en begrunnelse som havner i revisjonssporet (`Glass screen <id> / <card>` hvis den er tom). Å slå den av er en ingeniørs avgjørelse for et panel der det å holde knappen er poenget. Settings-skjermens «Confirm before writing» overstyrer den på igjen.
- **`alarms`** lister hele anleggets alarmer med mindre du peker den et sted. `devices` er en liste over enhets-id-er. `equipment` er en liste over utstyrsnode-id-er fra `GET /api/equipment`. En node kan ligge på hvilket som helst nivå: en site, en area, en line eller en cell. En node står for hver enhet plassert på eller under den, så en areas side viser areaens alarmer og ingen andres. Med begge listes en alarm når den er på en av dem. Utelat dem, eller la dem være tomme, så er kortet hele anlegget, som hvert kort lagret før disse feltene var. Grensen teller det som er igjen etter filteret, og `outstanding` dropper fortsatt det som er tilbake til normal og kvittert. Et kort begrenset til et sted uten alarmer sier «here», så ingen leser det som et stille anlegg. Et kort der utstyret siden er slettet, sier det i stedet for å vise en tom liste. Utstyr lagres som nodens id, så å endre navn på eller flytte en node ødelegger aldri kortet. HotLoop avviser Glass-skjermen ved lagring når en enhet eller en node ikke finnes. I byggeren skriver du stien (`Plant 2 / Scrubbers / Kettle 3`) og den beholder id-en. Dette kortet leser treet, så en rolle trenger `equipment.read`, som operatører og seere har.

```json
{
  "id": "kettle-alarms", "type": "alarms", "title": "Scrubber alarms", "w": 6, "h": 3,
  "config": { "outstanding": true, "limit": 10, "equipment": [14], "devices": ["oven-1"] }
}
```

- **`trend`** tegner vinduet du ba om, til og med nå, og ikke bare tidsrommet avlesningene tilfeldigvis dekket. `minutes: 480` er en akse over de siste åtte timene, med en strek ved hver hele time i tidssonen til den som ser på. En tag som ikke har beveget seg, er en flat linje ved sin siste gode avlesning. Slik ser en stoppet mølle eller en lukket ventil ut. Historian beholder en avlesning bare når en verdi beveger seg forbi dødbåndet sitt, så et vindu kan ha én avlesning, eller ingen. Ingenting på linja er funnet på. Det taggen holdt da vinduet begynte, er dens siste gode avlesning før det (`GET /api/history` sier det med `carry=true`). Linja er den verdien fra starten av vinduet til den første avlesningen inni det. Etter den siste avlesningen holdes den til siste gang taggen ble hørt fra, og aldri forbi nå. Det er ingen linje før den første avlesningen noen har. En tag hvis siste avlesning før vinduet var dårlig, har ingen videreføring i det hele tatt, fordi det den holdt, ikke er kjent. En stripe med dårlige avlesninger er et gap, som den alltid har vært. Én avlesning alene er en linje til nå, eller en prikk hvis det ikke finnes noe sted å tegne den til.

Forklaringen navngir hver linje med taggens eget navn, det samme navnet tallkortet viser, uten enheten foran. To linjer med samme navn fra ulike enheter beholder sine fulle id-er, så du kan skille dem. `labels` er et valgfritt objekt fra en tag i `tags` til teksten du vil ha i stedet, 1 til 80 tegn. HotLoop avviser en etikett for en tag som ikke er tegnet. Verktøytipset ved svev har alltid den fulle id-en ved siden av etiketten.

```json
{
  "id": "mills", "type": "trend", "title": "Mill temperatures", "w": 6, "h": 3,
  "config": {
    "tags": ["plant-5-temperatures/Large Sand Mill Temperature", "plant-5-temperatures/Small Sand Mill Temperature"],
    "minutes": 480,
    "labels": { "plant-5-temperatures/Large Sand Mill Temperature": "Large mill" }
  }
}
```

- **`camera`** laster adressen i nettleseren og ikke på serveren. Hver rolle som åpner Glass-skjermen, kan lese et korts config. Så HotLoop avviser en adresse med en innlogging eller et token i når Glass-skjermen lagres. Bruk en adresse på anleggsnettverket som ikke trenger noen, eller en proxy som legger til innloggingen. Et stillbilde hentes på nytt hvert `refreshSec` sekund med en `_hl`-spørringsparameter, så nettleseren aldri viser det første for alltid.
- **`map`** er et bilde med markører. Bildet er en http(s)-adresse, eller ett lastet opp i kortet (png, jpeg, webp eller gif, opptil 500 KB, lagret i kortet). Markører er tagger, plassert i prosent av bildets bredde og høyde, så de blir der de ble satt i hvilken som helst størrelse. Det er en plantegning og ikke et gatekart. Et flisekart trenger en flisserver på internett, og et anleggs panel-PC kan vanligvis ikke nå en.
- **`setpoint`** er for et tall noen skriver, som en temperatur, en hastighet eller et nivå. Feltet kjenner taggens enhet (eller kortets `unit`) og grensene. Grensene er `min` og `max` sammen, eller taggens eget område når kortet ikke gir noen. Et kort kan bare snevre inn taggens område og aldri utvide det. Safe writes avviser en verdi utenfor taggens område uansett hva et kort sier. HotLoop avviser et kort som tilbyr mer når Glass-skjermen lagres. Det avviser også et kort på en tag som holder tekst eller en bryter, og en `button` dekker de. Utenfor grensene, utenfor `step` eller ikke et tall, sier feltet det under seg og **Set** forblir av. ****Set** spør først, med gjeldende verdi og en begrunnelse for revisjonssporet. Den hopper bare over spørsmålet når kortet ble bygd med `confirm` av og Settings ikke overstyrer det. Så går den gjennom `POST /api/write`, med den samme hovedskrivebryteren, skrivbar-flagget, rolletillatelsen og revisjonsraden som hver annen skriving. Kortet venter så på at enhetens avlesning skal vise verdien. Det følger med i to sekunder til og sier hva enheten holder:
- «Read back 70 C from the device: it is the value sent».
- «The device took 70 C and then changed it to 60 C», når PLS-en tok skrivingen og trakk den tilbake til sin egen grense.
- «The device reports 60 C, not 70 C», når avlesningen aldri viste den.

«I enheten nå»-linja er hele tiden den levende avlesningen. Den viser også et PLS-program som overskriver verdien senere. Mens enheten ikke har noen god avlesning, fordi en PLS er av eller utilgjengelig, er feltet og Set av. Kortet sier at enheten ikke svarer. En skriving ville bare blitt avvist.

- **`symbols`** er et bilde av en maskin. `width` og `height` er sidens egen størrelse i piksler (800 ganger 450 hvis utelatt). `image` er en valgfri bakgrunn, en http(s)-adresse eller et bilde lastet opp i kortet, som `map`. `symbols` er en liste over ting plassert etter piksel fra øvre venstre hjørne: `{"id": "p1", "type": "pump", "x": 120, "y": 300, "tag": "plc/bPumpRun"}`. Siden tegnes som ett skalert bilde, så hvert symbol beholder plassen sin i hvilken som helst kortstørrelse og på en telefon. Typene er:
- `pump`, `motor` og `fan`, som dreier mens taggen er på.
- `valve`, åpen eller stengt.
- `tank`, fylt mellom `min` og `max`, eller taggens område, eller 0 til 100.
- `heater` og `lamp`, tent mens den er på.
- `pipe`, der det som er i den, beveger seg mens den valgfrie taggen er på.
- `readout`, tallet, med `unit` og `decimals`.
- `label`, fast tekst.

`invert` leser en tag andre veien opp. En lampes `tone` (`ok`, `warn`, `bad` eller `info`) er fargen den lyser i. En driftslampe er grønn og en feillampe er rød, og taggen sier bare når den er tent.

Hvert symbol kan ha to regler som leser en tag. `show` får det til å vises bare mens regelen gjelder (`"show": {"tag": "plc/bDoorOpen", "op": "off"}`). Mens den ikke gjelder, tegnes ikke symbolet. Byggeren viser det blekt så det fortsatt kan velges. `colors` er opptil fire regler, hver med en `tone` (`ok`, `warn`, `bad` eller `info`). Den første som gjelder, maler symbolet i den tonen, uansett hva dets egen tag sier. Når ingen gjelder, tegnes det som det var. En regel er `tag`, en `op` og, for sammenligningene som trenger en, en `value`. Operatorene er `on` (taggen er ikke 0, standarden), `off`, `eq`, `ne`, `gt`, `ge`, `lt` og `le`. En regel der taggen ikke har noen god avlesning, gjelder ingenting og skjuler ingenting, så en tapt forbindelse får aldri et symbol til å forsvinne. En regel kan også kombinere regler. `{"all": [...]}` gjelder mens hver av dem gjelder, og `{"any": [...]}` gjelder mens én gjør det, som en PLS-es AND og OR. De nøstes opptil tre dypt og åtte deler, og har ingen egen tag. En tapt tag får en `all` til ikke å gjelde, og en `any` gjelder gjennom de andre. En lampe kan ha en `lit`-regel i stedet for taggen sin. Bruk den for en lampe tent av en sammenligning eller en kombinasjon (`"lit": {"tag": "plc/Mode", "op": "eq", "value": 3}`), og den trenger da ingen tag. Reglenes tagger er tagger skjermen navngir, så en skjermfil lister dem og flytter dem med resten.

Et symbol sier tilstanden sin med ord så vel som farge, med en tekst og en tittel. Det tegnes rødt eller varmt når taggen er i alarm eller har kommet tilbake fra en. Det blekes med «no reading» når taggen ikke har noen god avlesning. Bevegelsen stopper når personen har bedt systemet sitt om mindre av den. HotLoop tegner symbolene for HotLoop, og ingen er lånt. Et symbol med en tag åpner den taggen når det klikkes, som en nål på en plantegning. Det styrer ingenting, så legg et `setpoint`- eller `button`-kort ved siden av for det. I byggeren flytter du et symbol med pekeren eller piltastene (Shift flytter ti piksler), eller oppgir pikslene som tall.

**Prosesssymboler og rør.** Et symbolkort er også et P&ID. Ved siden av typene ovenfor plasserer det `controlvalve`, `checkvalve`, `compressor`, `heatexchanger`, `filter`, `vessel`, `flowmeter`, `instrument`, `junction`, `source` og `sink`. Et `instrument` er en ISA-boble: dets `label` er bokstavene, og den viser taggens tall. Et symbol har `rot` (`90`, `180` eller `270`) for å snu det en kvart omdreining om sentrum. Tekst snur seg ikke. De fleste symboler har tilkoblingspunkter. En pumpe har `in` og `out`. En tank har `top`, `bottom`, `left-1` til `left-3` og `right-1` til `right-3`. En ventil har `w` og `e`. Et rør kobler to av dem:

  ```json
  "pipes": [
    { "id": "tank-out", "from": { "symbol": "tank-1", "port": "bottom" },
      "to": { "symbol": "p1", "port": "in" }, "medium": "water", "tag": "plc/Flow" }
  ]
  ```

  Bare det som er koblet, lagres. Siden regner ut ruten der den tegner røret. Den bruker rette vinkler, holder klaring rundt hvert symbol og tar så få hjørner den kan. Et rør forlater et symbol den veien tilkoblingspunktet vender. Flytt et symbol, så legges rørene om mens det flyttes, i byggeren og i en lagret fil. Et T er et `junction`-symbol med tre rør på (punktene `n`, `e`, `s` og `w` ligger alle i sentrum). I byggeren deler det å slippe et rør på et annet røret med en junction for deg.

`medium` er en av `process` (standarden), `water`, `wastewater`, `fuel`, `oil`, `air`, `steam`, `gas`, `chemical`, `coolant`, `hydraulic`, `vacuum`, `nitrogen`, `power` eller `signal`. Hver har sin farge. Signal og power har også sitt eget linjemønster, så farge alene aldri skiller to rør. `tag` (med `invert`) sier når mediet beveger seg i røret, fra `from` til `to`. `flow` sier det med en regel, de samme reglene som et symbols `show` og `colors` bruker. Et rør med ingen av delene, tegnes fullt og stille. `label` er opptil 24 tegn langs røret. Et rør holder én tag eller én regel, ikke begge, og en side holder opptil 120 symboler og 240 rør.

**Verktøylinja.** Hvert symbolkort har en verktøylinje øverst til høyre, både når det vises og når det bygges. Den har zoom inn, zoom ut, tilpass siden, minikartet og høyytelsesvisningen. Zoom er også Ctrl og hjulet, eller `+`, `-` og `0` på siden. Et vanlig hjul fortsetter å rulle Glass-skjermen. Dra siden for å panorere den. Når du har zoomet inn, viser minikartet hele siden med en ramme der du er. Trykk eller dra på det for å gå dit.

Høyytelsesvisningen er ISA-101-grå siden. Den tegner grått utstyr og grå rør. Gående eller åpen får en mørkere fyll i stedet for grønt. Rørets medium vises som en kort kode ved siden av (W for vann, S for damp, SIG for signal). Farge vises bare på det som er i alarm eller malt av en regel. `view` satt til `hp` får en side til å åpne i den. Verktøylinja bytter begge veier for den som ser på, og ingenting lagres av det. Flyten animeres bare når personen ikke har bedt systemet sitt om mindre bevegelse.

- **`machine`** er én maskin på ett kort, så førti maskiner er førti fliser og ikke fire hundre kort. Kortets tittel er maskinens navn. Tilstanden er den første som passer, i denne rekkefølgen. Den er **fault** når `fault`-regelen gjelder, og **offline** når en gitt `online`-regel ikke gjelder. Den er **running** når `running`-regelen gjelder eller, uten `running`-regel, når trinnet er over null. Ellers er den **idle**. En maskin ingen har hørt fra ennå, er idle, som tegnes rolig og ikke som en feil. En tag uten god avlesning gjør aldri en maskin fault eller offline. Reglene er symbolreglene: `tag`, `op`, `value`, og `all` eller `any` av dem. Så den samme regelen som tenner en lampe, sier at en maskin går.

`stage` er en tag, og `names` kobler trinnummeret, som tekst, til navnet. Et eksempel er `{"tag": "dryer-5/stage", "names": {"1": "Freeze"}}`. Et tall uten navn leses «Stage 3» på personens språk, og null leses som ingen trinn. `clock` er tiden i syklusen, fra en `hours`-, `minutes`- og `seconds`-tag (hvilken som helst av dem), og den vises som `3:25` mens en syklus pågår. En maskin i ro har registre som holder sin siste syklus, så den viser ingen.

`readings` er opptil seks tall. Hvert har en `tag`, en `label` (aldri det rå tagnavnet) og en valgfri `unit` og `decimals`. Taggens egen enhet gjelder ellers. `invalid` lister verdiene en enhet sender for «ingen sensor», som 2519 et termoelement som leser åpent, sender på noen PLS-er. `min` og `max` gir området som er troverdig, så en avlesning utenfor begge vises som en strek. Det gjør også en uten god avlesning, og en sentinelverdi leses aldri som en temperatur.

`trend` er en liten linje for én tag under avlesningene. Den tar `tag` og `minutes` (5 til 10080, 60 hvis utelatt). `screen` er id-en til Glass-skjermen et trykk åpner. HotLoop slår den ikke opp når skjermen lagres, fordi skjermer lagres i hvilken som helst rekkefølge. En skjerm som mangler, eller ikke tilbys denne personen, lar flisen stå uten lenken. På en veggskjerm (nedenfor) er en flis ikke en lenke.

En flis styrer ingenting, så den navngir ingen skrive-tag. Skriften dimensjoneres fra flisens egen bredde og, på en veggskjerm, høyden også. Så en flis leses likt på en telefon og på en TV. Her er ett helt maskinkort:

```json
{
  "id": "d5", "type": "machine", "title": "Dryer 5", "w": 3, "h": 3,
  "config": {
    "running": { "tag": "dryer-5/cycle_running" },
    "fault": { "tag": "dryer-5/fault" },
    "stage": { "tag": "dryer-5/stage", "names": { "1": "Freeze", "2": "Dry" } },
    "clock": { "hours": "dryer-5/cycle_02", "minutes": "dryer-5/cycle_01" },
    "readings": [
      { "tag": "dryer-5/ice_bank_01", "label": "Ice bank 1", "unit": "°F", "decimals": 0, "invalid": [2519] },
      { "tag": "dryer-5/chamber_vac", "label": "Vacuum", "decimals": 2 }
    ],
    "screen": "dryer-5"
  }
}
```

- **`bits`** er et alarm- eller statusord som navngitte biter, opptil 64 av dem. Hver oppføring har en `tag` og en `label`. Etiketten er det fulle navnet, som er cellens verktøytips og det en skjermleser sier. En valgfri `short` på opptil seks tegn er det cellen viser, eller nummeret om den utelates. En celle er tent mens taggen er på, i kortets `tone`: `bad` (standarden), `warn`, `ok` eller `info`. Cellen sier «on» eller «off» med ord så vel som farge. `invert` leser en bit andre veien opp. En bit uten god avlesning er dempet med en stiplet kant, og er verken tent eller en feil. Under rutenettet sier kortet hvor mange som er på og navngir de tre første.
- **Et tall klippes aldri.** `value`-kortet tilpasser tallet sitt til kortets bredde. Så `-1234.56` og `12345` leses hele i et smalt kort, og enheten teller med i bredden.
- **`markdown`** bygges til DOM-noder og aldri til HTML, så ingenting skrevet inn i det kan bli markup eller et skript. En lenke er `[text](https://...)` eller `[text](screen:dryer-5)`. Den andre åpner en annen Glass-skjerm inne i HotLoop, og id-en etter `screen:` er en skjerm-id. Den er en lenke bare der denne personen tilbys den skjermen, og ikke på en veggskjerm. Andre steder leses den som ordene sine.
- **`gauge`, `value`, `map`, `setpoint`** viser «not on this gateway any more» hvis taggen deres slettes etter at Glass-skjermen ble lagret. Du ser aldri en skive som aldri beveger seg.

## Panelkortet

Et `panel`-kort er en hel operatørskjerm tegnet slik en ingeniør la den ut. Elementer står plassert i en boks (tekst, knapper, brytere, felt, søyler, bilder, andre bokser), hvert med fargene, teksten og synligheten som følger anlegget. Trykk, slipp og inntasting gjør ting. Det er det et Perspective-prosjekt kommer over som ([Perspective import](/nb/iot/perspective-import/)), og det er fortsatt et kort. En skjermfil bærer det, rollene som kan åpne Glass-skjermen ser det, og et kort styrer ingenting av seg selv. Hver skriving en knapp gjør, er en `POST /api/write` som personen som trykket, og den møter den samme porten.

Konfigurasjonen beholder teksten folk skrev, så en skjermfil leses som skjermbildet den kom fra:

* `width`, `height`: boksen elementene plasseres i, skalert til skjermen.
* `root`: en boks. En boks plasserer barna sine etter brøkdel (`mode` percent, `pos` x, y, w, h fra 0 til 1) eller etter piksel (`fixed`). Elementtypene er `box`, `text`, `button`, `toggle`, `input`, `number`, `image`, `bar`, `alarms`, `alarmlog`, `view`, `spark`, `flow` og `alarmbanner`.
* `props`: det elementet viser (`text`, `enabled` og `style`, blant andre). En style er en tillatelsesliste av CSS-egenskaper uten noen adresse i.
* `bind`: en egenskap og uttrykket som driver den, for eksempel `"style.backgroundColor": "if(tag(\"[edge]M1/Sts_Run\"), \"#D7E5DC\", \"#E1E5E7\")"`. Uttrykksspråket har `tag`, `if`, `isGood`, `getBit`, `numberFormat`, `toStr`, `replace`, `now`, `dateExtract`, `dateFormat`, `upper`, `isAuthorized` og noen flere. Det har operatorene `+ - * / % = != < <= > >= && || !`. Det leser `{view.params.x}`, `{view.custom.x}`, `{page.props.path}` og `{session.props.auth.user.userName}`. En tag uten god avlesning er en dårlig verdi, og `isGood` skiller den ut.
* `on`: en hendelse (`action`, `press`, `release`, `cancel`, `leave`, `startup`, `shutdown`) og handleren. Handleren er en liten Python med tilordning, `if`, `for`, `def`, kall, lister, dictionaries, slices, og aritmetiske og bitoperatorer. Den leser og skriver tagger, åpner og lukker popup-vinduer, navigerer, sjekker personens sikkerhetsnivåer og spør alarmer. En handler som kaller noe annet, kan ikke lagres.
* `params`, `custom`: panelets parametere og egne verdier, hver med et uttrykk som holder den oppdatert. En faceplate tar parameterne sine fra det som åpnet den.
* `path`, `route`, `hidden`, `popup`, `docks`: adressen panelet er en side på, om bryteren lister det, hvordan et popup-vindu åpnes, hvordan de andre åpner det og panelene tegnet langs toppen og bunnen.
* `spark`: en liten trend av én tag fra historikken, som ender i avlesningen siden holder nå. Den tar `props.tag` eller en binding på `tag`, pluss `minutes`, `step`, `min`, `max`, `threshold`, `color`, `unit` og `format`.
* `flow`: et spor som beveger seg mens `active`-bindingen er sann (`direction` 1 eller -1, `thickness`, `color`). Det står stille når bindingen er usann, og stille for en person som ber enheten sin om mindre bevegelse.
* `alarmbanner`: den verste alarmen som står, med prioriteten sin som tall og form så vel som farge, antallet ved hver prioritet, og Acknowledge for den som har `alarms.ack`. `readOnly: true` lar knappen utgå, for en veggtavle.
* `themes`: CSS-variablene et panels stiler leser som `var(--name)`, ett sett for `light` og ett for `dark`, brukt når personen bytter tema. Et panel med ett sett tegner det i begge.
* `phone`: `path` til panelet en skjerm under 700 piksler bred tegner i stedet, lagt ut for en telefon i sin naturlige størrelse.
* `tags`: hvilken enhet hver tagprovider er. `[edge]A/B` er taggen `A/B` på enheten `tags.edge` navngir, så å flytte et panel til en annen PLS er én oppføring (`remap.devices`).

Lagring tolker alt og navngir hvert problem per element. Et panelskjermbilde kan være 4 MiB med bildene inni.

## Veggtavla beholder hver måler du allerede har festet

Veggtavla er Glass-skjermen `wall`, typen `wall`. Den er alltid der og kan ikke slettes, og den har ingen kort. Målerne er taggene festet på Board-skjermen, holdt i tavlas egen innstilling der de alltid har vært. `GET` og `PUT /api/board`, adressen `#board`, festevelgeren og det å dra for å ordne er urørt.

Å være en Glass-skjerm gir den bryteren og tildelingene. Den er den første pillen på hver Glass-skjerm, og Board har linja også. Den kan tilbys noen roller, være en rolles hjem og være en fysisk skjerms. En TV på veggen åpner `/?screen=wall-tv` og får Board uten header og faner.

## Roller og skjermer

**Per rolle.** `roles` avgjør hvem som tilbys en Glass-skjerm, og `homeFor` avgjør hvor en rolle lander. En operatør hvis hjem er `line-2`, åpner HotLoop på Line 2. Med et URL-fragment i adressen (`#alarms`) åpner siden der adressen sier.

**Per skjerm.** En skjerm er en fysisk skjerm. Åpne HotLoop på `/?screen=<name>`, så viser den Glass-skjermen der `screens` har det navnet. Den har ingen header, ingen faner og større berøringsflater. Ingen som går forbi en panel-PC har bruk for en vei ut av siden. Et navn ingen Glass-skjerm har, sier det og viser aldri noe annet.

**En veggskjerm passer til skjermen sin.** På en skjerm åpnet på denne måten deler kortene hele høyden på skjermen, så et brett bygd for en 1920 x 1080-TV er det samme brettet på en 3840 x 2160, uten rulling: rader er like skiver av skjermen, et korts `h` sier hvor mange skiver det tar, og skriften i en maskinflis, et bitrutenett og et tallkort dimensjoneres fra kortet, så et kort er like lesbart bakerst i rommet som det ved siden av. Sett alarmkortet først, så ligger det øverst. Legg til `&theme=dark` i adressen (`/?screen=wall-tv&theme=dark`) for en mørk skjerm med høy kontrast; skjermen husker det, så adressen trenger det én gang, og `&theme=light` setter det tilbake. Ingenting på en veggskjerm er en lenke eller en knapp, så en flis der åpner ikke en annen skjerm.

**Et panel logger folk inn, ikke seg selv.** Med ingen innlogget viser det ett felt, «PIN or badge». En operatør skriver PIN-en sin eller skanner adgangskortet, og panelet åpner Glass-skjermen. En lesert av typen tastaturkile skriver kortet inn i feltet. Navnet deres og en **Sign out**-knapp står i hjørnet, siden headeren som ville vist dem, er borte. Hver skriving en knapp på den Glass-skjermen gjør, går gjennom Safe writes som den personen. Revisjonssporet og Logbook navngir dem: «olga wrote 250 to line-02/Speed», ikke «panel-3». Etter femten minutter uten at noen rører skjermen (en innstilling), logger panelet dem ut og går tilbake til feltet. En skriving sendt etter det, avvises. En admin gir hver person en kode under **Settings, Users**. Hva et adgangskort er, hvordan koden lagres og hva den ikke gjør, står i [Authentication and users](/nb/iot/authentication/#kioskpaneler-pin-eller-adgangskort-og-utlogging-ved-inaktivitet).

På din egen datamaskin gjelder ikke noe av dette. Du logger inn med passordet ditt, en knapps skriving går rett gjennom porten og logger deg, og det finnes ingen inaktivitetsutlogging. Et panel logget inn med en stående operatørkonto, slik et panel måtte kjøres før PIN-er, virker fortsatt og skriver fortsatt som den kontoen. Gi ikke et delt panel en slik innlogging.

Det er Glass-panelmodus. Det er en Glass-skjerm med `screens` satt, på en maskin som åpner den adressen, med folkene ved den innlogget med PIN eller adgangskort.

**Et panel skriver uten tastatur.** Nettleseren på en panel-PC er Firefox i kioskmodus på Linux, og den tegner ikke noe tastatur selv. En berøringsskjerm uten noe tilkoblet, kan ikke ta en PIN eller et settpunkt. Så når du trykker på et felt, tegner HotLoop et tastatur langs bunnen av skjermen:

- en **PIN-pad** ved innloggingen, oppe så snart panelet ber om en PIN (en feil kode setter den tilbake). PIN-en vises som prikker, og hvert siffer, ledende null inkludert, beholdes slik det er skrevet
- en **tallpad** for et settpunkt, en tallboks og hvert felt som tar et tall, med en fortegnstast der et negativt tall er tillatt og et desimaltegn der en brøk er det. Den holder tallet innenfor feltets min og max. Et siffer som ville tatt det forbi maksimum, avvises og padden sier hva grensen er. Enter på et tall utenfor området forblir åpent og sier det. Den første tasten etter at padden åpner på et tall, erstatter det tallet, så et settpunkt er trykk, skriv, Enter
- et **tastatur** for tekst, med bokstavene i sidens språk. Tysk, fransk, spansk, italiensk, norsk, vietnamesisk, bulgarsk og gresk har sine egne. Det legger til en side med tall og symboler for tagnavn og adresser, Shift og en holdt Backspace

Padden dekker aldri feltet det skrives i. En dialog eller innloggingen krymper seg inn i plassen over den. En side ruller feltet fri. Et panel, som ikke ruller, løftes akkurat langt nok. Enter gjør det Enter gjør på et tastatur (en dialog trykker hovedknappen sin, et skjema sender), og lukker så padden. Det gjør også Escape, skjuletasten og et trykk utenfor, og et trykk på feltet henter den tilbake. Et fysisk tastatur virker som alltid med padden oppe, og padden følger det det skriver.

Padden vises på hvert panel og på hver berøringsskjerm uten mus. På en telefon eller et nettbrett er den for tall og PIN-er, fordi telefonens eget tastatur er bedre for tekst. På en datamaskin med mus holder den seg borte. Den er på med mindre du slår den av, **per skjerm**. **Settings, On-screen keyboard** velger Automatic, Always (en mus henter den frem også) eller Off for skjermen foran deg. Et panels adresse kan si det rett ut, og slik skilles hvert panel fra det neste: `/?screen=press&keys=off`, eller `keys=always`. Adressen vinner over det lagrede valget. Et felt som aldri skal ha padden, bærer `data-osk="off"`, og `data-osk="pin"` eller `data-osk="number"` velger padden for et felt siden tegner.

Tastaturet har bokstaver for det latinske, kyrilliske og greske alfabetet. På et panel på arabisk, hindi, japansk, koreansk eller kinesisk er tastene fortsatt de latinske. En person som skriver på det skriftsystemet, bruker et fysisk tastatur. Tall og PIN-er er de samme på hvert språk.

## Bygg en Glass-skjerm i nettleseren, uten noen fil å redigere

Den som har `dashboards.write` (administratorer), ser **Rediger** på et Glass-skjermbilde og **Nytt Glass-skjermbilde** i linjen. Under redigering:

- kort er inerte, så å gripe en knapp for å flytte den kan ikke trykke på den
- dra et kort til et annet for å sette det der, eller bruk pilene på verktøylinja, som en telefon trenger fordi en berøringsskjerm ikke starter en drag
- dra i hjørnet for å endre størrelse, og bredden hekter seg til en kolonne av tolv og høyden til en rad
- tannhjulet redigerer kortet, kopieringsknappen duplikerer det og krysset sletter det
- **Settings** er navnet, hvem den tilbys, hvem den åpnes først for, de fysiske skjermene og plassen i bryteren

Ingenting lagres før **Save**, og **Discard** kaster endringene. En `409` ved lagring betyr at noen lagret først, og siden tilbyr å laste deres.

**Export** (ved siden av Edit) lagrer Glass-skjermen på skjermen som en fil. **Import** (i linja ved siden av New Glass screen, for den som har `dashboards.write`) laster en inn i denne installasjonen. En skjerm er en kundes data, så den flytter seg mellom installasjoner uten at noen bygger den på nytt. Se [Screen files](/nb/iot/screen-file/).

## Oppsett: tolv kolonner som folder seg ned til én

| Bredde | Kolonner | Et kort med `w` tar |
|---|---|---|
| Over 1100 px | 12 | `w` |
| 700 til 1100 px | 6 | halvparten av `w`, rundet opp |
| 480 til 700 px | 2 | én, eller begge når `w` er over 4 |
| Under 480 px | 1 | hele |

Rader er 76 px med et mellomrom på 16 px på de brede oppsettene. På en telefon er et kort så høyt som innholdet, med et gulv fra radene sine, så ingenting kuttes. Bryteren ruller sideveis inni seg selv, og siden gjør det aldri.

## På en telefon

Nettgrensesnittet installeres på en telefon og åpner uten forbindelse. Det er den samme siden med et manifest, ikoner og en service worker, servert av HotLoop selv. Det er ingenting å bygge og ingenting å installere på serveren.

**Å installere det.** På Android har Chromes meny **Install app**. På en iPhone har Safaris delingsark **Add to Home Screen**. Det åpner i fullskjerm med anleggets navn, og på Android tilbyr et langt trykk på ikonet Alarms og Glass. En nettleser installerer en side og kjører en service worker bare over **https**, eller på `localhost`. På et anleggs vanlige `http://`-adresse åpner HotLoop i en fane nøyaktig som alltid. Det kan ikke installeres der, og det virker ikke frakoblet. Sett et sertifikat foran for telefoner, i ingressen eller reverse proxyen du allerede har. Når en nettleser ikke vil installere det, sier nettleseren hvorfor i Chromes utviklerverktøy, under Application, Manifest.

**Hva den beholder.** Selve siden, og det siste svaret på lesingene en person ser på: alarmlisten, Glass-skjermene, avlesningene og entity-tilstandene, enhetene og taggene, statusen, utstyrstreet og tavla. Mens siden er åpen og tilkoblet, spør den om dem én gang i minuttet så det finnes noe å åpne til. Den stopper mens telefonen ligger i en lomme. Åpne den uten forbindelse, og siden laster. Alarmlisten og Glass-skjermene viser det telefonen sist så. En linje over bunnen sier det, med klokkeslettet:

```
Offline. This is what this phone last saw as of 10/22/2026, 05:42:23. Nothing you
do here is sent until the connection is back.
```

Når tilkoblingen er tilbake, innen noen få sekunder, forsvinner linjen, skjermen oppdateres fra levende svar og den levende strømmen kobler til igjen.

**Frakoblet og aldri innlogget.** En telefon som har appen men ikke er innlogget, har ingenting å vise uten forbindelse. Den var aldri innlogget, eller den logget ut, som tømmer det den beholdt. Så den viser innloggingsskjermen og sier hvorfor: HotLoop svarer ikke herfra, og den prøver fortsatt. I det øyeblikket HotLoop svarer, laster siden seg selv på nytt inn i den ekte innloggingen. Den viser aldri en app uten noe i.

**Hva den aldri gjør.** En frakoblet side sender ingenting som endrer noe. HotLoop avviser en skriving før den forlater siden, enten det er en verdi til en tag, et skript, en oppskrift eller en kvittering. Den sier hvorfor:

```
You are offline, so nothing was sent. Everything here is as of 10/22/2026, 05:42:23.
Try again when the connection is back.
```

Service workeren svarer ikke på, beholder ikke og køer ikke en skriving, og den har ingen bakgrunnssynkronisering. Bare en person som ser på et levende svar, sender noen gang en kommando til utstyr. En knapp trykket uten forbindelse venter ikke et sted på å gå ut senere. Å kvittere fra et varsel er en egen sak og trenger nettverket på samme måte, fordi ntfy-appen trykker sin egen knapp.

**Hva den ikke beholder.** Den levende strømmen, trender og historikk, loggboken, innstillingene, brukerne, eskaleringspolicyen og alt om varsler. Noe er for stort og ulikt hver gang til å være verdt å beholde. Noe holder ting, som folks ntfy-emner og kontoer, som ikke hører hjemme i en telefons hurtiglager. De skjermene trenger at HotLoop svarer.

**På telefonen.** Det den beholder, ligger i nettleserens cache-lagring på den telefonen, høyst 200 svar, med de eldste droppet først. **Å logge ut tømmer det**, og det gjør også en økt som har utløpt eller er tilbakekalt (den første `401` tømmer det). Bare en innlogget økt beholdes noen gang, så en frakoblet telefon åpner aldri til noen andres data. En ny HotLoop-versjon får et eget sidehurtiglager, og det gamle slettes. Siden hentes live når det finnes en forbindelse, så en ny versjon eller et nytt anleggsnavn vises ved neste åpning.

**Hvor det er testet.** Chrome selv blir spurt om manifestet parser og siden er installerbar. Sjekkene er ingen manifestfeil, ingen installerbarhetsfeil, og ikoner som er ekte PNG-er i størrelsen manifestet sier. Den samme testen tar så serveren bort, for siden og workeren likt, og laster på nytt. Siden åpner, og alarmlisten og en Glass-skjerm viser det som ble beholdt. En skriving til en tag og en Acknowledge avvises begge. Etter at forbindelsen er tilbake, er alarmen fortsatt ukvittert og skriverevisjonen tom. Å logge ut tømmer det som ble beholdt. En andre test holder workerens kilde til regelen ovenfor. Kjørt på bare metal (2026-11-17), inkludert installasjon på en ekte telefon, Safari på en iPhone og et ekte anleggs Wi-Fi som falt ut.

## Tillatelser: alle leser, admins bygger, den som trykker sine egne rettigheter avgjør en skriving

| Rettighet | Leser | Operatør | Administrator |
|---|---|---|---|
| `dashboards.read` | ja | ja | ja |
| `dashboards.write` | nei | nei | ja |

Lesing er hver rolles, filtrert etter `roles`, og skriving er admins. Hva et kort kan gjøre når det trykkes, er tillatelsene til personen som trykker. En seer ser en skriveknapp deaktivert, og serveren ville avvist den om de kom forbi det.

## API-et for å lese, lagre og slette Glass-skjermer

| Metode | Rute | Rettighet |
|---|---|---|
| `GET` | `/api/dashboards` | `dashboards.read` |
| `POST` | `/api/dashboards` | `dashboards.write` |
| `GET` | `/api/dashboards/{id}` | `dashboards.read` |
| `PUT` | `/api/dashboards/{id}` | `dashboards.write` |
| `DELETE` | `/api/dashboards/{id}` | `dashboards.write` |
| `GET` | `/api/dashboards/{id}/export` | `dashboards.read` |
| `POST` | `/api/dashboards/import` | `dashboards.write` |

Referansen med kropper og feil står i [HTTP API-et](/nb/iot/api/#glass). Hver opprettelse, lagring og sletting står på protokollen som en `config`-hendelse på emnet `dashboard:<id>`. Logbook sier hvem som endret hva et panel viser.

Tabellen er `dashboards`, lagt til i migrasjon 0023 for PostgreSQL, TimescaleDB og SQLite. Den legger bare til ([Migrations only add](/nb/iot/migrations/)). Applikasjonen lager veggtavlas rad når den først blir spurt om den, og migrasjonen gjør det ikke. Så en database gjenopprettet fra en sikkerhetskopi tatt før Glass-skjermer, har den igjen.

## Hva Glass overlater til andre verktøy

- **Pikselnøyaktige oppsett.** Med vilje, som ovenfor. Hvis en maskins HMI trenger en kontroll på et fast sted, er det en skjerm bygd for den maskinen.
- **Synlighet per kort.** En Glass-skjerm tilbys roller, og et kort gjør det ikke. To målgrupper med ulike kort er to Glass-skjermer.
- **Et flisekart.** Se `map`-kortet.
- **Glass-skjermer i Relay.** Den har ikke noe grensesnitt.
