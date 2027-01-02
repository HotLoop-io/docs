---
title: "Anleggstre"
description: "Ett ISA-95-tre med foretak, lokasjon, område, linje, celle, enhet og utstyr, pluss etiketter, så regler og agenter snakker om pumpa, ikke register 40001."
---

Et anlegg organiserer seg allerede selv, og hvert SCADA-, MES- og historian-system det eier, bruker ISA-95. Nivåene er enterprise, site, area, line, cell, unit og equipment. HotLoop bruker akkurat dette ene treet, ikke én liste for etasjer, en annen for områder og en tredje for enheter. Se [Entities](/nb/iot/entities/) for det som henger på det.

## Sju nivåer dekker alt fra et selskap til en motor

| Nivå | Hva det vanligvis er |
|---|---|
| `enterprise` | Selskapet |
| `site` | Et anlegg |
| `area` | En avdeling eller en bygning: Pakking, Utilities, Tankpark |
| `line` | En produksjonslinje |
| `cell` | En arbeidscelle på en linje, eller en prosesscelle i et batchanlegg |
| `unit` | En produksjonsenhet: en reaktor, en kjøler, en ovn |
| `equipment` | En maskin eller en del av en: en pumpe, en skid, en motor |

Et barn er alltid et lavere nivå enn forelderen, så en site havner aldri under en line. Nivåer kan hoppes over. En unit rett under en area er helt i orden. Det er en line rett under en site i et anlegg uten areas også. Det ene unntaket er `equipment` inni `equipment`, fordi en skid inneholder pumper og en pumpe inneholder en motor. ISA-95 slutter å navngi nivåer lenge før et anlegg slutter å nøste ting. En node kan ligge i roten på hvilket som helst nivå, og de fleste anlegg starter på `site`.

To søsken med samme nivå og navn er samme sted, så treet avviser den andre.

En node kan aldri bli sin egen forfader, så å flytte en node under seg selv eller noe under den avvises. Den eneste måten å få en løkke på er å redigere tabellen `equipment` for hånd. Hvis noen gjør det, henger ingenting som går gjennom treet seg opp. Å endre en node i løkken avvises. Meldingen nevner nodene og ber deg sette `parent_id` på en av dem til NULL.

## Tekstene for site, area og line virker fortsatt og holdes i takt med treet

Hver enhet har hatt fritekstfeltene `site`, `area` og `line` siden før treet fantes. De forsvinner ikke. Enhetsredigereren i 4.15 skriver dem. `list_devices` og `describe_device` leser dem, og det samme gjør hver agent og hvert skript noen har skrevet mot dem. Derfor holder HotLoop tekst og tre i takt, begge veier, i samme transaksjon som endringen.

**Å lagre en enhet med tekst og uten `equipmentId`** finner site, area og line teksten nevner, eller oppretter dem. Hver havner under den foregående, og enheten lander på den dypeste. To enheter med samme tekst havner på samme node, og ingenting dupliseres noen gang. Teksten du sendte, er akkurat den som lagres. En klient som ikke vet noe om treet, får tilbake det den alltid har fått, pluss en `equipmentId` den kan ignorere.

**Å lagre en enhet med en `equipmentId` som flytter den** henter teksten fra nodens sti. Det som fulgte med av tekst, erstattes. Sett en enhet på en cell under `Plant A / Packing / Line 2`. Teksten blir `Plant A`, `Packing` og `Line 2`.

To detaljer gjør dette trygt for klienter som ikke kjenner til treet:

* Tekst som fortsatt sier det enhetens nåværende node sier, lar enheten bli der den er. Teksten har bare tre kolonner. En enhet på en cell eller en maskin under linjen sin kan derfor bare si linjen. Å lagre den med samme tekst flytter den ikke opp til linjen.
* En klient kan lese en enhet og sende hele greia tilbake, `equipmentId` og alt, med redigert tekst. Den får tekstendringen. `equipmentId` den sendte tilbake, er den enheten allerede hadde, så det er ingen flytting. Teksten avgjør.

En site blir funnet uansett hvor den ligger, ikke bare i roten. At du legger `Plant A` under en enterprise, gjør ikke at neste enhet som sier `Plant A`, oppretter en til.

**Å endre navn på eller flytte en node** skriver om teksten på hver enhet på eller under den, i samme transaksjon. Hvis noe av det feiler, har ingenting skjedd. Å holde begge i takt skulle hindre et tre som sier én ting og en enhetstekst som sier en annen. Svaret og systemloggen lister hver enhet der teksten ble endret.

### Oppgraderingen bygger treet fra tekstene du allerede har

Oppgraderingen bygger treet fra teksten hver eksisterende enhet allerede bærer:

* Én site per distinkte sitenavn.
* Én area per distinkte areanavn under sin site.
* Én line per distinkt line under sin area.
* Hver enhet på den dypeste noden teksten nevner.

En enhet med en area og uten site får en area i roten. En enhet med en line og uten area får en line rett under sin site. Tekst som bare består av mellomrom, nevner ingenting.

Oppgraderingen bruker teksten nøyaktig slik den er lagret, med mellomrom og store og små bokstaver. Treets navn er det teksten senere skrives om fra. Å trimme under oppgraderingen ville i det stille gitt nytt navn til hver enhet med et ekstra mellomrom. Ingen enhets tekst endres under oppgraderingen. Hver enhet oppgraderingen plasserte, blir værende der den er om den lagres på nytt uendret, og treet vokser ikke.

## En node med noe under seg kan ikke slettes

**En node med noe under seg avvises**, enten det er barnenoder eller enheter plassert på den. Flytt dem først. Avvisningen nevner hva som er i veien.

Alternativet var å flytte barna opp til den slettede nodens forelder. Det flytter hver enhet under den og skriver om teksten deres, under en node ingen rørte. Det kan også sette en line rett under en site uten area imellom, og ingen tegnet det treet. Å fjerne plasseringen til enhetene i stedet ville latt teksten deres peke på et sted som ikke finnes lenger. Neste lagring av en av dem ville i det stille opprettet noden igjen. Begge deler er overraskelser, og en avvisning som sier hva som må flyttes, er det ikke.

Entities plassert på en slettet node mister plasseringen og går tilbake til å følge enheten sin.

## Entities sitter også på treet, så en tag kan ligge i ovnen mens PLS-en ligger i Utilities

Hvert entity-svar bærer tre felt til:

| Felt | Hva |
|---|---|
| `equipment_id` | Hvor selve entiteten er plassert, eller null når den bare går dit enheten går |
| `area_id` | Nærmeste `area` ved entitetens egen node eller over, eller enhetens node når den ikke har noen. Alt som grupperer etter område, leser dette feltet. Null når det ikke finnes noe område over |
| `labels` | Entitetens label_ids |

En entitys egen plassering vinner over enhetens. Det har noe å si for en enhet som er en hel PLS. Temperaturtaggen hører hjemme i ovnen, og kjøletaggen hører hjemme i Utilities. Plasser en entity med `PUT /api/entities/{entity_id}`:

```json
{ "equipment_id": 42, "labels": ["critical"] }
```

`"equipment_id": null` går tilbake til å følge enheten, og `labels` erstatter hele settet. Begge krever `entities.write`, som alle andre registerfelt.

## Labels merker enheter og entities med navn teamet ditt allerede bruker

En label er en tag i hverdagslig forstand, som `critical`, `line 1 utilities` eller `calibrate quarterly`. Enheter og entities kan bære så mange de vil.

En label har en `label_id` og et `name`. HotLoop lager `label_id` fra navnet første gang, med små bokstaver, sifre og understreker. En kollisjon får `_2`, så `_3`. Den endres aldri, fordi automatiseringer og skjermer refererer til den. Navnet kan endres når du vil. Du kan også velge `label_id` selv når du oppretter en.

Å slette en etikett tar den bort fra alt som har den.

Enhetslabels settes med `PUT /api/devices/{id}/labels`, ikke gjennom `POST /api/devices`. Hver klient som lagrer en enhet i dag, sender hele enheten uten labels. Det ville tømt dem ved hver lagring.

## Hver rute for equipment og labels, med tillatelsen den krever

Endepunktene for equipment og labels bruker snake_case-feltnavn, som entity-endepunktene. Treet er entity-modellens områderegister, formet for de samme forbrukerne. Enhetens nye felt er `equipmentId`, camelCase, som resten av enhets-API-et.

| Endepunkt | Tillatelse | Hva |
|---|---|---|
| `GET /api/equipment` | `equipment.read` | Hver node, med `path` av navn fra roten. Filter: `?level=` |
| `GET /api/equipment/{id}` | `equipment.read` | `{"equipment", "children", "devices", "entities"}`: noden, nodene rett under den og det som er plassert rett på den |
| `POST /api/equipment` | `equipment.write` | `{"parent_id", "level", "name", "description"}` |
| `PUT /api/equipment/{id}` | `equipment.write` | Hvilket som helst av `name`, `description`, `level`, `parent_id` (null for roten). Svarer `{"equipment", "devices_rewritten"}` |
| `DELETE /api/equipment/{id}` | `equipment.write` | Avvises med 409 så lenge noe er under |
| `GET /api/labels` | `equipment.read` | Hver etikett |
| `GET /api/labels/{label_id}` | `equipment.read` | `{"label", "devices", "entities"}` som har den |
| `POST /api/labels` | `equipment.write` | `{"label_id"?, "name", "color", "icon", "description"}` |
| `PUT /api/labels/{label_id}` | `equipment.write` | Navn, farge, ikon, beskrivelse. Aldri label_id |
| `DELETE /api/labels/{label_id}` | `equipment.write` | Fjerner den fra alt |
| `PUT /api/devices/{id}/labels` | `equipment.write` | `{"labels": [...]}`, hele settet |
| `POST /api/devices` | `devices.write` | Får den valgfrie `equipmentId`, som over |
| `GET /api/devices/{id}` | `devices.read` | Får `labels` ved siden av `device` og `tags` |

To tillatelser styrer rutene:

* Hver rolle har `equipment.read`, fordi en enhets site og area allerede fortalte en seer hvor ting er.
* Bare admin har `equipment.write`, fordi å endre navn på eller flytte én node er konfigurasjon. Det skriver om site, area og line på hver enhet under den.

Hver endring havner i systemloggen, kategori `config`, emne `equipment:<id>` eller `label:<label_id>`.

## MCP-agenter ser den samme teksten som før, pluss treet

`list_devices` og `describe_device` svarer fra teksten, som før, og utdataene er uendret. Du kan omorganisere treet rundt en enhet uten å flytte noe en agent ser. Sett en enterprise over sin site, en cell under sin line, eller legg til en label. Når treet endrer teksten, som et nytt navn gjør, ser en agent den nye teksten. Det er det samme som om noen hadde skrevet den inn på enheten.

`list_entities` er der agenter ser treet. Den filtrerer på en node og alt under den, og gir hver entitys plassering. Se [Agent access](/nb/iot/mcp/#entiteter).

## Sikkerhetskopier bærer treet, og gamle kopier gjenopprettes fortsatt

`equipment`, `labels`, `entity_labels` og `device_labels` er med i sikkerhetskopien, og det samme er de nye `equipment_id`-kolonnene. `equipment` refererer til seg selv (`parent_id`), noe en gjenoppretting ikke kan rekkefølgesette. Etter at en node er flyttet, kan en forelder lett være lagret etter barnet sitt. Begrensningen er `DEFERRABLE INITIALLY DEFERRED`, så den sjekkes når gjenopprettingen committer, når hver rad er inne. Det samme gjelder alt annet som skriver om treet i mer enn én setning.

En sikkerhetskopi tatt før denne versjonen gjenopprettes fortsatt, selv om filene `devices` og `entities` har én kolonne mindre. En ny kolonne legges alltid til sist, så gjenopprettingen laster dem inn i tabellens første kolonner. Den nye får standardverdien. Deretter plasserer gjenopprettingen hver gjenopprettede enhet på treet ut fra teksten, slik oppgraderingen ville gjort.

## Bygg treet på Plant-skjermen

Plant-skjermen viser treet nedover langs siden, med et kort for den noden som er valgt. Kortet har stien, enhetene på den, entities plassert på den og det som ligger under. En admin kan:

* Legge til en node i roten eller under den valgte.
* Gi en node nytt navn, endre nivået, flytte den eller slette den.
* Plassere en enhet på en node eller flytte en bort.
* Sette labels på en enhet.

Nivålisten viser bare nivåene reglene tillater, både mot forelderen og mot barna som allerede ligger under. En flytting viser bare foreldrene en node på det nivået kan havne under. Den tilbyr aldri noden selv eller noe under den. Serveren sjekker alt på nytt. En avvisning, som en sletting med noe fortsatt under, vises akkurat slik serveren skrev den. Å flytte en enhet er den samme lagringen enhetsredigereren gjør, med en `equipmentId`. Teksten følger treet som beskrevet ovenfor.

Labels administreres nederst på skjermen. Hver har et navn, en farge og en beskrivelse, og `label_id` velges én gang og ligger fast. Entities får sin plassering og sine labels fra skuffen sin på Entities-skjermen.

Alle andre ser den samme skjermen uten noe å trykke på.
