---
title: "Høytytende HMI og web-HMI"
description: "Høytytende HMI og web-HMI-programvare i nettleseren. HotLoop Glass kjører på et panel, på en vegg og på en telefon. Gratis, uten lisensnøkler."
sidebar:
  label: "Glass"
---

HotLoop Glass er der anleggets skjermbilder bor, og et Glass-skjermbilde er en side med kort som noen har bygd. Målere, trender, lister over entiteter, en knapp som starter pumpa, en planløsning med temperaturene plassert der sonene er. Bygg så mange anlegget trenger, gi hvert til rollene som trenger det eller til den ene skjermen det bor på, og den gamle Board er bare ett av dem.

It is in HotLoop IoT, Edge and Gateway. The Edge Relay has no UI and no Glass screens. Glass panel mode is built out of this page and nothing else, which is the reason the rest of it is the way it is.

## Høytytende HMI, bygget for ISA-101

Rotete skjermbilder bremser operatørene. HotLoop Glass gir deg høytytende operatørbilder etter ISA-101 som holder seg rolige når linjen er travel. [Snakk med en ingeniør](https://hotloop.io/talk-to-an-engineer/).

## ISA-101 HMI som operatørene leser med et blikk

ISA-101 HMI er måten du holder bildet rent på. HotLoop Glass følger den praksisen, så teamet ditt ser tilstanden på linjen og ikke en vegg av farger. [Prøv HotLoop gratis](/nb/iot/install/).

## Web-HMI og nettbasert HMI-programvare i nettleseren

Slutt å bygge en egen klient for hver stasjon. HotLoop Glass er web-HMI og nettbasert HMI-programvare du åpner i en nettleser. [Prøv HotLoop gratis](/nb/iot/install/).

## Mobil HMI og nettleserbasert HMI på enheten du allerede har

Mobil HMI og nettleserbasert HMI betyr samme skjermbilde på en telefon, et nettbrett eller et panel. HotLoop Glass er det skjermbildet, og det er responsiv HMI-programvare: én layout som tilpasser seg fra panel-PC til telefon. [Last ned HotLoop](/nb/iot/install/) og åpne Glass på telefonen din.

## Hvorfor det er bygd slik

**A card commands nothing.** The first design question for any page of buttons is whether the page is a second way to run the plant. It isn't. A card names a tag, an entity, a script or a recipe, and the browser does what every other screen does with them. A write button posts to `POST /api/write`. An entity's controls call `POST /api/services`. A script button opens the Scripts screen's run prompt and a recipe card opens the Recipes screen's apply drawer. Every one of those has its own permission and meets Safe writes, so a Glass screen can't be a way round either. What `dashboards.write` guards is who decides what the buttons are, which is an engineer's call and is admin-only for the same reason writing a script is.

Følgen: Et Glass-skjermbilde lagret av en administrator gjør ingenting før en operatør trykker på noe, og det trykket gjør er nøyaktig det et trykk på en hvilken som helst annen skjerm gjør, helt ned til revisjonsraden.

**A layout is a flow, not coordinates.** Cards go in reading order. Each says how wide it is out of twelve columns and how tall in rows, and knows nothing about where it lands. Twelve columns on a panel PC, six on a laptop with another window beside it, two on a tablet, one on a phone. A layout of pixel positions is right on exactly the screen it was drawn on, and Glass panel mode has to be right on whichever screen the machine has.

Følgen: Ingen bygger noen gang telefonversjonen. Det finnes ingen.

**Lagringer nevner versjonen.** At to personer redigerer ett Glass-skjermbilde, er noe som skjer ved skiftbytte. En lagring bærer `version`-en den ble åpnet på, og en utdatert avvises med en `409` som sier hvem som kom først. Uten det sletter den andre som trykker Lagre den første sin ettermiddag uten at noen av dem ser det.

## Modellen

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

- **`id`** er små bokstaver, sifre, bindestreker og understreker, og begynner med en bokstav. Den står i adressen og endres aldri. `wall` er veggtavlas.
- **`kind`** er `cards`, eller `wall` for veggtavla.
- **`roles`** er rollene Glass-skjermbildet tilbys. Tom betyr alle roller. Den som har `dashboards.write`, ser alle Glass-skjermbilder uansett hva de sier, fordi vedkommende må kunne fikse det ingen andre kan åpne. En rolle som ikke tilbys ett, får en `404` for det ved navn, så listen over hva som finnes, ikke er noe en leser kan få vite ved å spørre.
- **`homeFor`** er rollene det åpnes for når de kommer inn uten en adresse som ber om noe. En rolle har høyst ett; Glass-skjermbildet må tilbys rollene det er startside for.
- **`screens`** er de fysiske skjermene det er for. Et skjermnavn hører til ett Glass-skjermbilde.
- **`position`** ordner bryteren. Nye havner sist.
- **`cards`** står i lesefølge, opptil 60 per Glass-skjermbilde, 2 MB til sammen.
- **`version`** går opp med én ved hver lagring.

Et kort er `id` (unik i Glass-skjermbildet, laget av siden), `type`, en valgfri `title`, `w` (1 til 12) og `h` (1 til 8), og en `config` som avhenger av typen. Utelat `w` og `h`, så brukes typens standard. En config kontrolleres strengt: en nøkkel typen ikke har, er en feil, og det som lagres, har hver standardverdi fylt ut. Et kort som nevner en tag, entitet, skript eller oppskrift som ikke finnes, avvises når Glass-skjermbildet lagres. En knapp på en tag som ikke er merket skrivbar, eller en knapp med et tall utenfor taggens område, avvises også: porten ville avvist hvert trykk, og personen som bygger den, bør få høre det, ikke personen som trykker.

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
| `symbols` | Et bilde av en maskin eller en prosess: symboler plassert per piksel på en bakgrunn, forbundet med rør, tegnet fra taggene sine | `image`, `width`, `height`, `symbols`, `pipes`, `view` | 8 x 5 |

Ting som er verdt å vite om dem som ikke er opplagte:

- **`button`** sender `value` som typen den ble lagret som. Et tall er et tall, `true` er en boolsk verdi, en streng er tekst. `1` og `1.0` er ulike skrivinger på en PLS og porten avgjør etter JSON-typen, så kortet gjør ikke det ene til det andre. `confirm` er på med mindre det slås av, og da spør det «dette styrer ekte utstyr» med den gjeldende verdien og en begrunnelse som går inn i revisjonssporet (`Glass screen <id> / <card>` hvis den lades tom). Å slå det av er for et panel der det å holde knappen er poenget; det er en ingeniørs avgjørelse, og «Bekreft før skriving» i Innstillinger slår det på igjen.
- **`alarms`** lister hele anleggets alarmer med mindre du peker den et annet sted. `devices` er en liste over enhets-id-er. `equipment` er en liste over utstyrsnode-id-er fra `GET /api/equipment`, på hvilket som helst nivå (et sted, et område, en linje, en celle), og en node står for hver enhet plassert på eller under den, så et områdes side kan vise områdets alarmer og ingen andres. Med begge listes en alarm når den er på en av dem. Utelat dem, eller la dem være tomme, så er kortet hele anlegget, som er det hvert kort lagret før disse feltene, gjorde. Grensen teller det som er igjen etter filteret, og `outstanding` dropper fortsatt det som er tilbake til normal og kvittert. Et kort begrenset til et sted uten alarmer sier «her», så ingen leser det som et rolig anlegg, og et kort der utstyret siden er slettet, sier det i stedet for å vise en tom liste. Utstyret lagres som nodens id, så å gi en node nytt navn eller flytte den ødelegger ikke kortet. Glass-skjermbildet avvises ved lagring hvis en enhet eller en node ikke finnes. I byggeren taster du stien (`Plant 2 / Scrubbers / Kettle 3`) og den beholder id-en. Dette kortet leser treet, så en rolle trenger `equipment.read` (operatører og lesere har det).

  ```json
  {
    "id": "kettle-alarms", "type": "alarms", "title": "Scrubber alarms", "w": 6, "h": 3,
    "config": { "outstanding": true, "limit": 10, "equipment": [14], "devices": ["oven-1"] }
  }
  ```
- **`trend`** tegner vinduet du ba om, som slutter nå, og ikke bare spennet avlesningene tilfeldigvis dekket: `minutes: 480` er en akse over de siste åtte timene med en strek ved hver hele time, i tidssonen til den som ser på. En tag som ikke har beveget seg, er en flat linje ved sin siste gode avlesning, for det er slik en stoppet mølle eller en lukket ventil ser ut, og historian beholder bare en avlesning når en verdi passerer dødbåndet, så det kan være én avlesning i vinduet, eller ingen. Ingenting på linjen er funnet på. Det taggen holdt da vinduet begynte, er den siste gode avlesningen før det (`GET /api/history` sier det med `carry=true`), og linjen er den verdien fra vinduets start til den første avlesningen i det. Etter den siste avlesningen holdes den til siste gang det ble hørt fra taggen, aldri forbi nå. Det er ingen linje før den første avlesningen noen har, og en tag der siste avlesning før vinduet var dårlig, har ingen overføring i det hele tatt, for det den holdt, er ikke kjent. Et strekk med dårlige avlesninger er et hull, som det alltid har vært. Én avlesning alene er en linje til nå, eller en prikk hvis det ikke er noe sted å tegne den til.

  Forklaringen navngir hver linje med taggens eget navn, det samme navnet talkortet viser, uten enheten foran. To linjer med samme navn fra ulike enheter beholder de fulle id-ene så du kan skille dem. `labels` er et valgfritt objekt fra en tag i `tags` til teksten du vil ha i stedet, 1 til 80 tegn, og en etikett for en tag som ikke plottes, avvises. Svevehjelpen har alltid den fulle id-en ved siden av etiketten.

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
- **`camera`** laster adressen i nettleseren, ikke på serveren. Et korts config kan leses av hver rolle som åpner Glass-skjermbildet, så en adresse med en pålogging eller et token i, avvises når Glass-skjermbildet lagres. Bruk en adresse på anleggsnettverket som ikke trenger noen, eller en proxy som legger til påloggingen. Et stillbilde hentes på nytt hvert `refreshSec` sekund med en `_hl`-spørringsparameter så nettleseren ikke viser det første for alltid.
- **`map`** er et bilde og markører. Bildet er en http(s)-adresse eller ett lastet opp i kortet (png, jpeg, webp eller gif, opptil 500 KB, lagret i kortet). Markører er tagger, plassert i prosent av bildets bredde og høyde så de blir der de ble satt i enhver størrelse. Dette er en planløsning, ikke et gatekart: et flisekart trenger en flisetjener på internett, og et anleggs panel-PC kan vanligvis ikke nå en.
- **`setpoint`** is for a number somebody types: a temperature, a speed, a   level. The field knows the tag's unit (or the card's `unit`) and its limits:   `min` and `max` together, or the tag's own range when the card gives none. A   card can only narrow the tag's range, never widen it, because Safe writes   refuses a value outside the tag's range whatever a card says; a card that   offers more is refused when the Glass screen is saved, and so is a card on a tag   that holds text or a switch (use a `button` for those). Outside the limits, off   the `step`, or not a number, the entry says so under the field and **Set** stays   off. **Set** asks first, with the current value and a reason for the audit   trail, unless the card was built with `confirm` off and Settings does not   override it, then it goes through `POST /api/write`: the master write switch,   the tag's writable flag, the role's permission and the audit row are the same as   for every other write. The card then waits for the device's reading to show the   value and watches it for two seconds more, and says what the device holds:   "Read back 70 C from the device: it is the value sent"; or, if the PLC took the   write and brought it back to its own limit, "The device took 70 C and then   changed it to 60 C"; or, if the reading never showed it, "The device reports   60 C, not 70 C". The "in the device now" line is the live reading all the time,   so it also shows a PLC program overwriting the value later. While the device has no good reading (a PLC that is   off or unreachable) the field and Set are off and the card says the device is not   answering, because a write could only be refused.
- **`symbols`** er et bilde av en maskin. `width` og `height` er sidens egen størrelse i piksler (800 ganger 450 hvis utelatt), `image` er en valgfri bakgrunn (en http(s)-adresse, eller et bilde lastet opp i kortet, det samme som for `map`), og `symbols` er en liste med ting plassert per piksel fra øvre venstre hjørne: `{"id": "p1", "type": "pump", "x": 120, "y": 300, "tag": "plc/bPumpRun"}`. Siden tegnes som ett skalert bilde, så hvert symbol beholder plassen sin ved enhver kortstørrelse og på en telefon. Typene er `pump`, `motor` og `fan` (de snurrer mens taggen er på), `valve` (åpen eller stengt), `tank` (fylt mellom `min` og `max`, eller taggens område, eller 0 til 100), `heater` og `lamp` (lyser mens på), `pipe` (det som er i det beveger seg mens den valgfrie taggen er på), `readout` (tallet, med `unit` og `decimals`) og `label` (fast tekst). `invert` leser en tag andre veien, og `tone` på en lampe (`ok`, `warn`, `bad` eller `info`) er fargen den lyser i: en driftslampe er grønn og en feillampe er rød, og taggen sier bare når den lyser. Ethvert symbol kan bære to regler som leser en tag. `show` får det til å vises bare mens regelen gjelder (`"show": {"tag": "plc/bDoorOpen", "op": "off"}`): mens den ikke gjelder, tegnes ikke symbolet, og byggeren viser det utvasket så det fortsatt kan velges. `colors` er opptil fire regler, hver med en `tone` (`ok`, `warn`, `bad` eller `info`): den første som gjelder maler symbolet i den tonen, uansett hva dets egen tag sier, og når ingen gjelder tegnes det som det var. En regel er `tag`, en `op` og, for sammenligningene som trenger en, en `value`: `on` (taggen er ikke 0, standard), `off`, `eq`, `ne`, `gt`, `ge`, `lt` og `le`. En regel hvis tag ikke har noen god lesning gjelder ikke og skjuler ingenting, så en tapt forbindelse får aldri et symbol til å forsvinne. En regel kan i stedet kombinere regler: `{"all": [...]}` gjelder mens hver av dem gjelder og `{"any": [...]}` mens én gjør det (en PLS-s AND og OR), opptil tre nivåer dypt og åtte deler, og har ingen egen tag. En tapt tag får en `all` til å ikke gjelde, og en `any` gjelder gjennom de andre. En lampe kan også bære en `lit`-regel i stedet for taggen sin, for en lampe som lyser av en sammenligning eller en kombinasjon (`"lit": {"tag": "plc/Mode", "op": "eq", "value": 3}`); da trenger den ingen tag. Reglenes tagger er tagger skjermen nevner, så en skjermfil lister dem og flytter dem med resten. Et symbol sier tilstanden sin i ord i tillegg til farge (en tekst og en tittel), tegnes rødt eller varmt når taggen er i alarm eller har kommet tilbake fra en, og utvaskes med "no reading" når taggen ikke har noen god lesning. Bevegelse stopper når personen har bedt systemet sitt om mindre av den. Symbolene tegnes av HotLoop for HotLoop; ingen er lånt. Et symbol med en tag åpner den taggen når det klikkes, som en nål på en planløsning. Det styrer ingenting: sett et `setpoint`- eller `button`-kort ved siden av for det. I byggeren plukkes et symbol opp og flyttes med pekeren, eller med piltastene (Shift flytter ti piksler), eller får pikslene sine oppgitt som tall.

  **Prosesssymboler og rør.** Et symbols-kort er også et P&ID. I tillegg til typene over plasserer det `controlvalve`, `checkvalve`, `compressor`, `heatexchanger`, `filter`, `vessel`, `flowmeter`, `instrument` (en ISA-boble: `label` er bokstavene, og den viser taggens tall), `junction`, `source` og `sink`. Et symbol har `rot` (`90`, `180` eller `270`) for å vri det en kvart omdreining om gangen rundt senteret; tekst vrir seg ikke. De fleste symboler har koblingspunkter: en pumpes `in` og `out`, en tanks `top`, `bottom`, `left-1` til `left-3` og `right-1` til `right-3`, en ventils `w` og `e`, og så videre. Et rør forbinder to av dem:

  ```json
  "pipes": [
    { "id": "tank-out", "from": { "symbol": "tank-1", "port": "bottom" },
      "to": { "symbol": "p1", "port": "in" }, "medium": "water", "tag": "plc/Flow" }
  ]
  ```

  Bare det som er forbundet lagres. Siden regner ut ruten overalt der den tegner røret: rette vinkler, rundt hvert symbol på siden med klaring, med så få hjørner som mulig, og et rør som forlater et symbol forlater det den veien koblingspunktet vender. Flytt et symbol og rørene legger seg om mens det flyttes, i byggeren og i en lagret fil. En T er et `junction`-symbol med tre rør på seg (punktene `n`, `e`, `s` og `w` ligger alle i senteret), og i byggeren deler det å slippe et rør på et annet røret med en forgrening for deg. `medium` er ett av `process` (standard), `water`, `wastewater`, `fuel`, `oil`, `air`, `steam`, `gas`, `chemical`, `coolant`, `hydraulic`, `vacuum`, `nitrogen`, `power` eller `signal`. Hver har sin farge, og signal og power har også sitt eget linjemønster, så et rør skilles aldri bare på farge. `tag` (med `invert`) sier når mediet beveger seg i røret, fra `from` til `to`, og `flow` sier det med en regel, de samme reglene som `show` og `colors` på et symbol bruker. Et rør med ingen av delene tegnes fullt og stille. `label` er opptil 24 tegn langs røret. Et rør holder én tag eller én regel, ikke begge. En side rommer opptil 120 symboler og 240 rør.

  **Verktøylinjen.** Hvert symbols-kort har, når det vises og når det bygges, en verktøylinje øverst til høyre: zoom inn, zoom ut, tilpass siden, minikartet og høyytelsesvisningen. Zoom er også Ctrl og hjulet (et vanlig hjul fortsetter å rulle Glass-skjermbildet), `+`, `-` og `0` på siden; dra siden for å panorere. Når du har zoomet inn, viser minikartet hele siden med en ramme der du er, og å trykke eller dra på det tar deg dit. Høyytelsesvisningen er den grå ISA-101-siden: grått utstyr og grå rør, en mørkere fyll for i drift eller åpen i stedet for grønt, rørets medium som en kort kode ved siden av (W for vann, S for damp, SIG for signal), og en farge bare på det som er i alarm eller malt av en regel. `view` satt til `hp` får en side til å åpne i den; verktøylinjen bytter begge veier for den som ser, og ingenting lagres av det. Flyt animeres bare når personen ikke har bedt systemet sitt om mindre bevegelse.
- **`markdown`** bygges til DOM-noder og aldri til HTML, så ingenting som tastes inn i det, kan bli markup eller et skript.
- **`gauge`, `value`, `map`, `setpoint`** viser «ikke lenger på denne gatewayen» hvis taggen slettes etter at Glass-skjermbildet ble lagret, i stedet for en skive som aldri beveger seg.

## The panel card

A `panel` card is a whole operator screen drawn the way an engineer laid it out: elements placed in a box (text, buttons, toggles, entries, bars, pictures, other boxes), each with the colors, text and visibility that follow the plant, and presses, releases and entries that do things. It is what a Perspective project comes across as ([Perspective import](/nb/iot/perspective-import/)), and it is still a card: a screen file carries it, the roles that may open the Glass screen see it, and a card commands nothing of its own. Every write a button makes is a `POST /api/write` as the person who pressed it, and meets the same gate.

The config keeps the text people wrote, so a screen file reads like the screen it came from:

* `width`, `height`: the box the elements are placed in, scaled to the screen.
* `root`: a box. A box places its children by fraction (`mode` percent, `pos` x, y,   w, h from 0 to 1) or by pixel (`fixed`). Element types: `box`, `text`, `button`,   `toggle`, `input`, `number`, `image`, `bar`, `alarms`, `alarmlog`, `view`, `spark`,   `flow`, `alarmbanner`.
* `props`: what the element shows (`text`, `enabled`, `style`, and so on). A style is   an allowlist of CSS properties with no address in it.
* `bind`: a property and the expression that drives it, for example   `"style.backgroundColor": "if(tag(\"[edge]M1/Sts_Run\"), \"#D7E5DC\", \"#E1E5E7\")"`.   The language has `tag`, `if`, `isGood`, `getBit`, `numberFormat`, `toStr`,   `replace`, `now`, `dateExtract`, `dateFormat`, `upper`, `isAuthorized` and a few   more, the operators `+ - * / % = != < <= > >= && || !`, and `{view.params.x}`,   `{view.custom.x}`, `{page.props.path}` and `{session.props.auth.user.userName}`   references. A tag with no good reading is a bad value, and `isGood` tells it apart.
* `on`: an event (`action`, `press`, `release`, `cancel`, `leave`, `startup`,   `shutdown`) and the handler, a small Python: assignment, `if`, `for`, `def`,   calls, lists, dicts, slices, the arithmetic and bit operators. It reads and writes   tags, opens and closes popups, navigates, checks the person's security levels and   queries alarms. A handler that calls anything else cannot be saved.
* `params`, `custom`: the panel's parameters and its own values, each with an   expression that keeps it current. A faceplate takes its parameters from whatever   opened it.
* `path`, `route`, `hidden`, `popup`, `docks`: how the others open it, the address it   is a page at, whether the switcher lists it, how a popup opens, and the panels   drawn along its top and bottom.
* `spark`: a small trend of one tag from the history (`props.tag` or a binding on   `tag`, `minutes`, `step`, `min`, `max`, `threshold`, `color`, `unit`, `format`), ending   at the reading the page holds now. `flow`: a track that moves while its `active`   binding is true (`direction` 1 or -1, `thickness`, `color`), still when it is not,   and still for a person who asks their device for less motion. `alarmbanner`: the   worst alarm standing, its priority by number and shape as well as color, the count   at each priority, and Acknowledge for whoever holds `alarms.ack` (`readOnly: true`   leaves the button off, for a wall board).
* `themes`: the CSS custom properties a panel's styles read as `var(--name)`, one set   for `light` and one for `dark`, applied as the person switches theme. A panel with   one set draws it in both. `phone`: the `path` of the panel a screen under 700   pixels wide draws in its place, laid out for a phone at its natural size.
* `tags`: which device each tag provider is. `[edge]A/B` is the tag `A/B` on the   device `tags.edge` names, so moving a panel to another PLC is one entry   (`remap.devices`).

Saving parses everything and names every problem by element. A panel screen can be 4 MiB with its pictures inside.

## Veggtavla

Veggtavla er Glass-skjermbildet `wall`, av typen `wall`. Den er alltid der, kan ikke slettes, og har ingen kort: målerne er taggene festet på Board-skjermen, holdt i tavlas egen innstilling der de alltid har vært. `GET` og `PUT /api/board`, adressen `#board`, festevelgeren og dragingen for å ordne er urørt.

Det den får av å være et Glass-skjermbilde, er bryteren (den er den første pillen på hvert Glass-skjermbilde og Board har linjen også) og tilordningene: den kan tilbys noen roller, være en rolles startside og være en fysisk skjerms. En TV på veggen åpner `/?screen=wall-tv` og får Board uten topptekst og faner.

## Roller og skjermer

**Per rolle.** `roles` bestemmer hvem som tilbys et Glass-skjermbilde. `homeFor` bestemmer hvor en rolle havner. En operatør med `line-2` som startside åpner HotLoop på Linje 2. Med et URL-fragment i adressen (`#alarms`) åpnes siden der adressen sier.

**Per skjerm.** En skjerm er en fysisk skjerm. Åpne HotLoop på `/?screen=<name>`, så viser den Glass-skjermbildet der `screens` har det navnet, uten topptekst, uten faner og med større trykkflater, fordi ingen som går forbi en panel-PC trenger en vei ut av siden. Et navn ingen Glass-skjermbilde har, sier det i stedet for å vise noe annet.

**A panel signs people in, not itself.** With nobody signed in it shows a single "PIN or badge" field. An operator types their PIN, or scans their badge (a keyboard-wedge reader types it into the field), and the panel opens the Glass screen. Their name and a **Sign out** button sit in the corner, since the header that would show them is gone. Every write a button on that Glass screen makes goes through Safe writes as that person, and the audit trail and the Logbook name them: "olga wrote 250 to line-02/Speed", not "panel-3". After fifteen minutes of nobody touching the screen (a setting) the panel signs them out and goes back to the field, and a write sent after that is refused. An admin gives each person a code under **Settings, Users**. The whole of it, what a badge is, how the code is stored and what it does not do, is in [Authentication and users](/nb/iot/authentication/#kioskpaneler-pin-eller-adgangskort-og-utlogging-ved-inaktivitet).

På din egen datamaskin gjelder ingenting av dette: du er innlogget med passordet ditt, en knapps skriving går rett gjennom porten og logger deg, og det er ingen utlogging ved inaktivitet. Et panel som var innlogget med en fast operatørkonto, slik et panel måtte drives før PIN-ene, virker fortsatt og skriver fortsatt som den kontoen. Gi ikke et delt panel en slik pålogging.

This is what Glass panel mode is: a Glass screen with `screens` set, on a machine that opens that address, with the people at it signing in by PIN or badge.

## Bygge

Den som har `dashboards.write` (administratorer), ser **Rediger** på et Glass-skjermbilde og **Nytt Glass-skjermbilde** i linjen. Under redigering:

- er kortene inerte, så å gripe en knapp for å flytte den, ikke kan trykke den;
- dra et kort til et annet for å sette det der, eller bruk pilene i verktøylinjen, som er det en telefon har, fordi en berøringsskjerm ikke starter et drag;
- dra hjørnet for å endre størrelse: bredden hekter seg på en kolonne av tolv, høyden på en rad;
- tannhjulet redigerer kortet, kopiknappen dupliserer det, krysset sletter det;
- **Innstillinger** er navnet, hvem det tilbys, hvem det åpnes først for, de fysiske skjermene og plassen i bryteren.

Ingenting lagres før **Lagre**. **Forkast** kaster endringene. En `409` ved lagring betyr at noen lagret først: siden tilbyr å laste deres.

**Eksporter** (ved siden av Rediger) lagrer Glass-skjermbildet på skjermen som en fil, og **Importer** (i linjen ved siden av Nytt Glass-skjermbilde, for den som har `dashboards.write`) laster ett inn i denne installasjonen, så en skjerm er kundens data og flyttes mellom installasjoner uten at noen bygger den på nytt. Se [Skjermfiler](/nb/iot/screen-file/).

## Oppsett

| Bredde | Kolonner | Et kort med `w` tar |
|---|---|---|
| Over 1100 px | 12 | `w` |
| 700 til 1100 px | 6 | halvparten av `w`, rundet opp |
| 480 til 700 px | 2 | én, eller begge når `w` er over 4 |
| Under 480 px | 1 | hele |

Radene er 76 px med et mellomrom på 16 px på de brede oppsettene. På en telefon er et kort så høyt som innholdet med et gulv fra radene, så ingenting kuttes. Bryteren ruller sideveis inni seg selv og siden gjør aldri det.

## På en telefon

Web-grensesnittet kan installeres på en telefon og åpnes uten tilkobling. Det er den samme siden med et manifest, ikoner og en service worker, servert av HotLoop selv, så det er ingenting å bygge og ingenting å installere på serveren.

**Installere det.** På Android har Chromes meny **Installer app**. På en iPhone har Safaris Del-ark **Legg til på Hjem-skjerm**. Det åpnes i fullskjerm, med anleggets navn, og på Android gir et langt trykk på ikonet Alarmer og Glass. En nettleser installerer bare en side og kjører en service worker over **https**, eller på `localhost`. På et anleggs vanlige `http://`-adresse åpnes HotLoop fortsatt i en fane akkurat som alltid, men det kan ikke installeres og vil ikke virke frakoblet. Sett et sertifikat foran for telefonene (ingressen eller reverse proxyen du allerede har). Nettleseren forteller deg hvorfor den ikke installerer: Chromes utviklerverktøy, Application, Manifest.

**Hva den beholder.** Selve siden, og det siste svaret på avlesningene en person ser på: alarmlisten, Glass-skjermbildene, avlesningene og entitetstilstandene, enhetene og taggene, statusen, utstyrstreet og board. Mens siden er åpen og tilkoblet, spør den om disse én gang i minuttet så det er noe å åpne til, og ikke mens telefonen ligger i en lomme. Åpne den uten tilkobling, så lastes siden, alarmlisten og Glass-skjermbildene viser det telefonen sist så, og en linje nederst sier det, med klokkeslettet:

```
Offline. This is what this phone last saw as of 10/22/2026, 05:42:23. Nothing you
do here is sent until the connection is back.
```

Når tilkoblingen er tilbake, innen noen få sekunder, forsvinner linjen, skjermen oppdateres fra levende svar og den levende strømmen kobler til igjen.

**Frakoblet og aldri innlogget.** En telefon som har appen men ikke er innlogget (den var det aldri, eller den logget ut, noe som tømmer det den hadde beholdt), har ingenting å vise uten tilkobling, så den viser innloggingsskjermen og sier hvorfor: HotLoop svarer ikke herfra, og den fortsetter å prøve. I det øyeblikket HotLoop svarer, laster siden seg selv på nytt inn i den ekte innloggingen. Den viser aldri en app med ingenting i.

**Hva den aldri gjør.** Ingenting som endrer noe, sendes fra en frakoblet side. En skriving, enten det er en verdi til en tag, et skript, en oppskrift eller en kvittering, avvises før den forlater siden, med begrunnelsen:

```
You are offline, so nothing was sent. Everything here is as of 10/22/2026, 05:42:23.
Try again when the connection is back.
```

Service worker svarer ikke på, beholder ikke og køer ikke en skriving, og det er ingen bakgrunnssynkronisering i den. En kommando til utstyr sendes bare av en person som ser på et levende svar, og en knapp trykket uten tilkobling venter ikke et sted på å gå ut senere. Å kvittere fra et varsel er noe eget og trenger nettverket på samme måte: ntfy-appen trykker sin egen knapp.

**Hva den ikke beholder.** Den levende strømmen, trender og historikk, loggboken, innstillingene, brukerne, eskaleringspolicyen og alt om varsler. Noe er for stort og ulikt hver gang til å være verdt å beholde, og noe inneholder ting (folks ntfy-emner, kontoer) som ikke hører hjemme i en telefons hurtigbuffer, så de skjermene trenger at HotLoop svarer.

**På telefonen.** Det som beholdes, bor i nettleserens hurtigbufferlagring på den telefonen, høyst 200 svar, de eldste droppes først. **Utlogging tømmer den**, og det gjør også en økt som har utløpt eller er tilbakekalt (den første `401` tømmer den). Bare en innlogget økt blir noen gang beholdt, så en frakoblet telefon åpnes aldri på andres data. En ny HotLoop-versjon får en egen sidehurtigbuffer og den gamle slettes; siden hentes levende når det er tilkobling, så en ny versjon eller et omdøpt anlegg vises ved neste åpning.

Den samme testen tar serveren bort, for siden og workeren likt, og laster på nytt: Siden åpnes, alarmlisten og et Glass-skjermbilde viser det som ble beholdt, en skriving til en tag og en Kvitter avvises begge, alarmen er fortsatt ukvittert og skriverevisjonen tom etter at tilkoblingen er tilbake, og utlogging tømmer det som ble beholdt. Kjørt på ekte maskinvare (2026-11-17), inkludert installasjon på en ekte telefon, Safari på en iPhone, og at Wi-Fi-et i et ekte anlegg falt ut.

## Rettigheter

| Rettighet | Leser | Operatør | Administrator |
|---|---|---|---|
| `dashboards.read` | ja | ja | ja |
| `dashboards.write` | nei | nei | ja |

Å lese er hver rolles, filtrert av `roles`. Å skrive er administratorens. Det et kort kan gjøre når det trykkes, er den trykkende personens egne rettigheter: en leser ser en skriveknapp deaktivert, og serveren ville avvist den hvis de kom forbi det.

## API-et

| Metode | Rute | Rettighet |
|---|---|---|
| `GET` | `/api/dashboards` | `dashboards.read` |
| `POST` | `/api/dashboards` | `dashboards.write` |
| `GET` | `/api/dashboards/{id}` | `dashboards.read` |
| `PUT` | `/api/dashboards/{id}` | `dashboards.write` |
| `DELETE` | `/api/dashboards/{id}` | `dashboards.write` |
| `GET` | `/api/dashboards/{id}/export` | `dashboards.read` |
| `POST` | `/api/dashboards/import` | `dashboards.write` |

Referansen med kropper og feil står i [HTTP-API-et](/nb/iot/api/#glass). Hver opprettelse, lagring og sletting står på protokollen som en `config`-hendelse på subjektet `dashboard:<id>`, så loggboken sier hvem som endret det et panel viser.

Tabellen er `dashboards`, lagt til i migrering 0023 for PostgreSQL, TimescaleDB og SQLite. Den bare legger til ([Migreringer legger bare til](/nb/iot/migrations/)). Veggtavlas rad lages av applikasjonen første gang den blir bedt om, ikke av migreringen, så en database gjenopprettet fra en sikkerhetskopi tatt før Glass-skjermbilder har den igjen.

## Hva som ikke er her

- **Pikselnøyaktige oppsett.** Med vilje, se over. Hvis en maskins HMI virkelig trenger en kontroll på et fast sted, er det en skjerm bygd for den maskinen, og det er ikke det dette er.
- **Synlighet per kort.** Et Glass-skjermbilde tilbys roller; et kort ikke. To målgrupper med ulike kort er to Glass-skjermbilder.
- **Et flisekart.** Se `map`-kortet.
- **Glass-skjermbilder i Edge Relay.** Det har ikke noe brukergrensesnitt.
