---
title: "Energi"
description: "Målere i 15-minuttersbolker, en tariff som setter pris på hver bolk når den lages, effektavgift, skift og kostnaden for én enhet produsert."
---

En energiregning som kommer en måned for sent, forteller deg ingenting om skiftet som forårsaket den. HotLoop teller kilowattimer, gass, vann og trykkluft etter hvert som de brukes, priser dem og deler på det linja lagde, så du ser kostnaden for en enhet på én skjerm. Den trenger ingen ny maskinvare og ingen ny protokoll. En måler er en tag HotLoop allerede leser, og dette er bokføringen oppå den: det taggen talte, lagret i databasen og priset.

## En måler gjør én tag om til en brukt mengde

En måler leser én tag som en brukt mengde, i en av to moduser.

| Modus | Taggen er | Det som ble brukt er |
|---|---|---|
| `counter` | en kumulativ telling: et kWh-register, en gasstotalisator, pulsene fra en vannmåler | hvor langt den har flyttet seg, ganger målerens `factor` |
| `power` | en rate: kW som trekkes akkurat nå, i `W`, `kW` eller `MW` | gjennomsnittet av to avlesninger over tiden mellom dem |

`factor` er hva ett steg på en teller er verdt i målerens enhet. `0.001` gjør et register i Wh om til kWh, og `0.01` betyr at en puls er en hundredels kubikkmeter. Utelatt er den 1. En effektmåler tar ingen faktor, fordi dens `power_unit` og dens `unit` (`Wh`, `kWh` eller `MWh`) sier hvordan den skal konverteres.

| Type | For | Vanlig enhet |
|---|---|---|
| `electricity` | kWh | kWh |
| `gas` | gass | m³ |
| `water` | vann | m³ |
| `air` | trykkluft | m³ |
| `heat` | damp, varmtvann, varme | kWh |
| `production` | produserte enheter | enheter |

En `production`-måler teller det linja lagde. Den har ingen tariff, og kostnaden for en enhet deles på den.

Lag en på Energy-skjermen (New meter) eller med `POST /api/energy/meters` (se [HTTP API-et](/nb/iot/api/#energi)). Bare en admin lager, endrer eller fjerner en måler (`energy.write`), og alle leser (`energy.read`). Taggen må finnes og være et tall. Hvis taggen slettes senere, sier måleren at den venter, og den tar taggen opp igjen når den lages på nytt.

## Et hjem: sol, et batteri og hver enhet

En elektrisitetsmåler har en `role`. Utelatt er den nettet: det hjemmet trekker og betaler for, med en tariff. De andre fire leser ved siden av og teller på samme måte, uten tariff, så ingenting telles to ganger.

| `role` | Måleren leser | Ordlyd i Home |
|---|---|---|
| `grid` (standard) | det huset trekker fra nettet | Fra nettet |
| `solar` | det panelene produserte | Sol produsert |
| `battery_charge` | det som gikk inn i batteriet | Inn i batteriet |
| `battery_discharge` | det som kom ut av batteriet | Ut av batteriet |
| `device` | det én enhet brukte (gi måleren navn etter den) | Hva hver enhet brukte |

En annen rolle enn `grid` er bare for `electricity` og har ingen tariff. Så regningen, kostnaden per produsert enhet og effektleddet forblir nettets. Målernes sensorer bærer rollens ikon. `sensor.<meter>_today` er det Home-skjermene viser.

`GET /api/energy/home/{period}` (eller `?period=`, eller `?from=&to=`) svarer med et hjems egne ord. Alt er i kilowattimer uansett hvilken enhet hver måler holder, med `grid_kwh` og `grid_costs`, og `solar_kwh` og `battery` bare når hjemmet har en måler for dem. Batteriet har `charged_kwh`, `discharged_kwh` og `net_kwh`. Det har også `devices`, med den som brukte mest først. MCP-verktøyet er `get_home_energy`. Energy-skjermen viser de samme flisene. Et solcelle-, batteri- eller enhetsmålerkort sier hva det er. [Hjem-pakken](/nb/iot/home-pack/) bygger en Home energy-skjerm fra målerne.

## Hvordan den teller, så en omstart ikke mister noe og ingenting telles to ganger

Hvert tiende sekund leser motoren hver målers tag fra den samme hurtiglageret hver skjerm leser, og regner ut hva hver ny avlesning legger til. Det den legger til, går inn i bøtter på 15 minutter i databasen, i samme transaksjon som målerens siste avlesning. Så en omstart mister ingenting og teller ingenting to ganger.

* **En teller** legger til hvor langt den flyttet seg siden siste avlesning. Bevegelsen fordeles over tiden mellom de to avlesningene, i forhold til tiden i hver bøtte. * **En teller som går bakover** ble nullstilt eller byttet. Ingenting sier hvor mye som ble brukt, så ingenting legges til. Den nye verdien er det nye startpunktet, og måleren teller nullstillingen (`status.resets`). * **En teller som fortsatte å telle mens HotLoop var av.** Bevegelsen er ekte, så alt beholdes og fordeles jevnt over gapet. Hver bøtte den berørte, merkes **estimated**. Et gap er mer enn ti minutter mellom to avlesninger. * **En effekt** er gjennomsnittet av to avlesninger over tiden mellom dem. For et gap på mer enn ti minutter er det ingenting, fordi måleren ikke finner på en effekt for tid ingen leste. Gapet telles (`status.gap_seconds`). Hver bøtte sier hvor mange av sine 900 sekunder som ble lest (`covered_seconds`), og skjermen sier «Read for 63% of the period» når en effektmåler ikke ble lest for en del av den. En effektavlesning som ikke brukte noe, dekker fortsatt sin tid. * **En avlesning som er dårlig** (taggens kvalitet er ikke god) legger ikke til noe, og måleren sier det på kortet sitt med årsaken. En teller som var uleset og kommer tilbake, teller det den flyttet seg i mellomtiden, som et gap. * **En avlesning som ikke ble lagret**, regnes ut på nytt ved neste tikk fra samme startpunkt.

## Hva det koster: en tariff priser hver bøtte når den lages

En tariff priser hver bøtte når den lages. Den har en flat `price` per enhet og, valgfritt, `bands` for en tidsavhengig tariff. Et bånd er en `from` og `to` på et kvarter i anleggets egen klokke, der en `to` før `from` går forbi midnatt. Det har også `days` det gjelder på (`mon` til `sun`, hver dag når utelatt) og en `price`. Det første båndet som gjelder i øyeblikket, vinner, og utenfor hvert bånd gjelder den flate prisen. En bøtte prises midt i tiden hver avlesning dekker.

Fordi kostnaden lagres sammen med bolken, **endrer ikke en pris som endres senere hva forrige måned kostet.** Å endre tariffen til en måler endrer det den teller fra da av.

`currency` er en kode eller et symbol. Kostnader i to valutaer legges aldri sammen, så oppsummeringen har en kostnad for hver.

### Et effektledd for det høyeste kvarteret

En elektrisitetsmåler i `Wh`, `kWh` eller `MWh` kan ha en `demand_price` i tariffen sin: hva én kilowatt av anleggets høyeste kvarter koster. Over et vindu er en bøttes effekt kilowattene den hadde i snitt, så et kvarter som brukte 25 kWh, hadde i snitt 100 kW. Avgiften er det ganger effektprisen måleren hadde da bøtten ble laget. Vinduets avgift er den høyeste av dem, som for én pris er toppen ganger prisen. Oppsummeringen gir hver slik måler en `demand` med toppen i kW, når den startet og avgiften. Den legger avgiften inn i vinduets kostnad og kostnaden for en enhet laget, og målerens egen `cost` forblir det energien kostet.

Som energiprisen holdes effektprisen med hver bøtte når den lages (migrasjon 0030). Så **å endre en effektpris endrer det som telles fra da av, og aldri måneden som er over.** Bøtter laget før måleren hadde en effektpris, har ingen, og de viser en topp og ingen avgift.

Et nettselskap fakturerer effekt over sin fakturamåned, så be om `this_month` eller `last_month` for å se linja på regningen. Et kortere vindu gir avgiften for det høyeste kvarteret inni det. Hvis toppkvarteret ikke ble lest hele veien (`peak_covered_seconds` under 900), er toppen undervurdert, og skjermen sier det. `Today`-sensorene nedenfor teller bare energi, fordi et effektledd er en linje på månedens regning og ikke påløper hele dagen.

## Kostnaden for én enhet produsert

Kostnaden for en enhet er kostnaden over et vindu for de prisede målerne du velger, delt på det en produksjonsmåler talte i samme vindu. Oppsummeringen gir én for hver produksjonsmåler og valuta. Når ingenting ble laget, er kostnaden per enhet `null` med `reason` `nothing_made`, og skjermen sier «Nothing made». Det er ikke noe svar, og det er ikke null og ikke en deling på null. Det samme gjelder når noe ble laget og ingen pris satt måler har talt noe forbruk ennå (`nothing_counted`, «No energy counted yet»). Målerne leses etter hverandre, så et register som ikke har beveget seg ennå, er ikke et gratis produkt. En måler som talte noe til prisen null, teller fortsatt og gir en kostnad på null.

`GET /api/energy/summary?period=today&meters=line2-electricity,line2-air&per=line2-parts` regner det ut for én linje. `meters` navngir målerne hvis kostnad tas med, og `per` navngir produksjonsmåleren. Uten dem dekker oppsummeringen hver priset måler over hver produksjonsmåler.

## Vinduer: anleggets egen dag, uke, måned og skift

`period` er `today`, `yesterday`, `this_week` (uker starter på mandag), `last_week`, `this_month`, `last_month`, `last_7_days` eller `last_30_days`, et skift, eller `from` og `to` som RFC 3339 (høyst 400 dager). Dager, uker og måneder er **anleggets**, i dets egen tidssone (`HOTLOOP_TIMEZONE`). Midnatt er anleggets midnatt, og døgnet på 23 eller 25 timer er det virkelige døgnet. Et skift skrives `shift:06:00-14:00`, med fra og til på et kvarter i anleggets klokke, og en `to` som ikke er etter `from`, går forbi midnatt (`shift:22:00-06:00`). `shift:` er det siste som har startet, som er det som kjører nå når ett gjør det. `last_shift:` er det før. Et skift bygges fra kalenderdøgnet, så natten klokkene stilles om, er så lang som den virkelig var. Skjermen har en Shift-boks ved siden av periodene, og de samme navnene går inn i MCP-verktøyenes period. Serier kuttes i `quarter`- (høyst 8 dager), `hour`-, `day`- eller `month`-steg.

## Energy-skjermen viser hver måler og kostnaden for perioden

Energy-skjermen (Plant-gruppen) har en periodevelger, kostnaden for perioden, kostnaden per laget enhet for hver produksjonsmåler, og et kort for hver måler. Et kort viser hva den brukte, hva det kostet og en søyle for hver time (eller dag). Når det gjelder, viser kortet også om måleren leses, om noe av det er estimert og hvor mye av perioden en effektmåler ble lest for. En søyle med stiplet kant er estimert, og en måler som ikke kan leses, sier hvorfor. Hvert ord står på alle 14 språk.

## Entities hver skjerm og regel kan bruke

Hver måler gir sensorer som hver skjerm og regel kan bruke:

| Entitet | Tilstand |
|---|---|
| `sensor.<meter>_today` | det måleren har brukt siden lokasjonens midnatt, i sin enhet |
| `sensor.<meter>_cost_today` | det det kostet (en prissatt måler) |
| `sensor.<production meter>_cost_per_unit_today` | dagens kostnad delt på dagens produserte enheter. `unknown` til noe er produsert, og når målere er prissatt i to valutaer |

De er plattformen `energy`, de leser, og tar ingen tjeneste. En måler som sluttet å svare, er fortsatt det den brukte så langt, med kvaliteten `uncertain` og `meter_status` som sier hvorfor.

## MCP-verktøy for agenter

Agenter leser og administrerer målere gjennom de samme rutene:

| Verktøy | Gjør |
|---|---|
| `list_energy_meters`, `get_energy_meter` | målerne, hvordan hver leses, og dagens forbruk og kostnad |
| `get_energy_summary` | hva hver måler brukte og kostet over en navngitt periode, kostnaden i hver valuta og kostnaden for én enhet produsert |
| `get_energy_series` | én måleres forbruk over en navngitt periode i steg |
| `create_energy_meter`, `update_energy_meter`, `delete_energy_meter` | lage, endre og fjerne en måler. Hver krever en begrunnelse og blir gransket |

Filtrene `meters` og `per` for kostnad per enhet er REST-spørringsparametere.

## Sikkerhetskopi og oppdateringer beholder hver bøtte

Tre tabeller holder det (migrering 0029): `energy_meters`, `energy_meter_state` og `energy_buckets`, alle i sikkerhetskopien. Migrering 0030 legger effektprisen til målerne og til hver bolk. Migreringene legger bare til. En bolk er rundt 100 byte, så en måler er rundt 3,5 MB i året.

## Det du setter opp

* **Navngi et skift i forespørselen.** Et skift navngis som `shift:06:00-14:00`, på et kvarter, fordi intervallene er kvarter.
* **Effekt er det høyeste kvarteret.** Avgiften er det høyeste kvarteret i vinduet ganger prisen. Energiselskapets ratchets, minimumsuttak og effektfaktoravgifter er selskapets å bruke på de tallene.
* **Taggen kommer først.** Legg til enheten (Modbus, MQTT, OPC UA, eller Emberburn for en simulert) og lag deretter måleren.
