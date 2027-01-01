---
title: "Skjermfiler"
description: "Eksporter et Glass-skjermbilde til en fil og importer det i en annen installasjon, med hver tag, enhet og skript listet opp og en kobling for andre navn."
---

En skjerm tilhører en kunde, og den reiser som en fil. Eksporter en Glass-skjerm fra én installasjon og importer den i en annen. Ingenting ved den bor i HotLoops kode: ikke oppsettet, ikke tagnavnene, ikke teksten. Den samme filen virker i HotLoop IoT, Edge og Gateway, fordi de kjører ett sett Glass-skjermer ([HotLoop Glass](/nb/iot/dashboards/)).

Relay har ikke noe grensesnitt og ingen skjermer. Flows Glass-skjermer er en del av flytene, som har sin egen Import og Export. For HotLoop for CODESYS er skjermene Edges.

## Eksporter fra Glass-skjermen, importer i linja

På Glass-skjermen lagrer **Export** (ved siden av Edit) `<id>.hotloop-screen.json`. **Import**, i linja ved siden av New Glass screen, leser en fil. Den forteller hva filen trenger og hva som mangler her. Du kobler hver manglende tag, enhet, entity, skript eller oppskrift til en som finnes. Den sjekker så på nytt og lagrer.

Import krever `dashboards.write`, så det er en admins. Eksport krever `dashboards.read`, og Glass-skjermen må være en du får tilbudt.

Gjennom API-et bruker du [`GET /api/dashboards/{id}/export`](/nb/iot/api/#get-apidashboardsidexport) og [`POST /api/dashboards/import`](/nb/iot/api/#post-apidashboardsimport). Det er det skjermen kaller. En import lagrer aldri noe som det å bygge den samme Glass-skjermen ville avvist.

Skjermer som følger med HotLoop, kommer også som skjermfiler: se SCREEN-TEMPLATES.md.

## Filen er ren JSON, opptil 4 MiB, med alt skjermen trenger

Filen er UTF-8 JSON, opptil 4 MiB.

```json
{
  "format": "hotloop-screen",
  "formatVersion": 1,
  "exported": { "product": "edge", "version": "4.22.1", "at": "2026-11-19T16:00:00Z" },
  "screen": {
    "id": "line-2",
    "name": "Line 2",
    "kind": "cards",
    "roles": ["operator", "admin"],
    "homeFor": ["operator"],
    "screens": ["line-2-panel"],
    "position": 1,
    "cards": [
      { "id": "temp", "type": "gauge", "title": "Zone 1", "w": 3, "h": 3, "config": { "tag": "press-01/Zone1_Temp" } }
    ]
  },
  "requires": {
    "tags": [ { "key": "press-01/Zone1_Temp", "dataType": "float", "unit": "C", "writable": false } ],
    "entities": [], "scripts": [], "recipes": [], "devices": [], "equipment": []
  }
}
```

**`format` og `formatVersion`.** `format` er alltid `hotloop-screen`, og `formatVersion` er et helt tall fra 1. En HotLoop leser sin egen versjon og eldre. Den avviser en nyere og sier hvilken versjon filen er og hvilken den leser. Et felt lagt til i filen er en ny versjon, fordi en leser avviser et felt den ikke kjenner, og et felt som faller bort uten et ord, er verre enn en avvisning. Dette er versjon 1.

**`exported`.** Den sier hvilket produkt og hvilken versjon som skrev filen, og når. Den er for personen som leser filen. Ingenting avgjøres ut fra den. Korttypene avgjør om en HotLoop kan vise skjermen, og en ukjent korttype avvises ved navn.

**`screen`.** Den er Glass-skjermen slik Glass-skjerm-API-et holder den, uten installasjonens egen bokføring. Den bokføringen er `version`, `updatedBy`, `createdAt` og `updatedAt`. `description` utelates når den er tom.

Kort står i leserekkefølge. Hvert har sin størrelse (`w` av 12 kolonner, `h` i rader) og sin `config`, nøyaktig slik [HotLoop Glass](/nb/iot/dashboards/#kortene) beskriver hver type.

Oppsettet er en flyt av kort, aldri pikselkoordinater. Et symbolkort plasserer symbolene sine etter piksel på sin egen side, inni sin config. Rørene ligger i configen ved siden av dem. Et rør registrerer hva som kobler hvilket tilkoblingspunkt på hvilket symbol, i hvilket medium, og taggen det strømmer med. En rute står aldri i filen. Siden regner den ut på nytt der skjermen åpnes, så et P&ID kommer tilbake tegnet slik det gikk ut.

**Ressurser ligger inni.** En plantegning på et kartkort og bakgrunnen til et symbolkort er base64 PNG-data-URL-er. De ligger i kortets `config`. Én fil er hele skjermen, så å sende den er å sende bildet også. Grensene er Glass-skjermens: 700 KB per bilde og 2 MiB per skjerm.

**Lenker mellom skjermer.** En `machine`-korts `screen` og en markdown-lenke på formen `[text](screen:dryer-5)` navngir en annen Glass-skjerm etter id. De står ikke i `requires`, og en import sjekker dem ikke. Skjermene til ett anlegg importeres i en hvilken som helst rekkefølge. Der skjermen mangler eller ikke tilbys personen, leses flisen og lenken som ren tekst. En skjermfil beholder id-ene slik de er skrevet. Importer skjermene en flis åpner, med de samme id-ene.

**`requires`.** Den lister hva skjermen trenger fra installasjonen den lander på, regnet ut fra kortene:

* Hver tag skjermen leser. Hver kommer med typen og enheten den hadde der den ble eksportert. Den sier også om en knapp eller et settpunkt skriver til den.
* Entities, skript, oppskrifter, enheter og utstyrs-id-ene kortene navngir.

Den er for folk og for verktøy som vil se før de importerer. Importen regner det ut på nytt fra kortene og stoler aldri på denne blokken. Der en tags type i filen er en annen enn taggen den lander på, er det en advarsel.

**Veggtavla eksporteres ikke.** Den er en installasjons festede målere, ikke et oppsett. Å eksportere den er en `400`, og en fil der `kind` er `wall` avvises.

**Tildelinger.** `roles`, `homeFor`, `screens` og `position` står i filen, så en skjerm kommer tilbake slik den gikk. De er også delen som er mest knyttet til én installasjon. Et panels navn hører til én Glass-skjerm på en installasjon, og en rolle har ett hjem. En import bruker dem. Den sier det (`assignment`) når denne installasjonen allerede gir det skjermnavnet eller den rollens hjem til en annen Glass-skjerm. **Skip the assignments** utelater `screens` og `homeFor` og beholder `roles`.

## En import består fem sjekker før noe lagres

Ingenting lagres før hver sjekk består:

1. **Filen.** Den er JSON, med riktig `format` og en versjon denne bygget leser. Den har ingen felt dette bygget ikke kjenner, og typen er `cards`.
2. **Endringene dine i den.** Du kan gi den en ny id eller et nytt navn, hoppe over tildelingene og sette **map**. Mappen har disse delene:

* `tags` kobler en hel nøkkel til en hel nøkkel. Den gamle nøkkelen er taggen slik filen navngir den, eller slik den leses når enheten har flyttet seg.
* `devices` kobler id til id. Den flytter også enhetsdelen av hver tag `tags`-mappen ikke navngir. Å flytte en skjerm fra én PLS til en annen er derfor én oppføring.
* `entities`, `scripts`, `recipes` og `equipment` kobler id-er én og én. Id-er er tall som bare betyr noe der de ble laget.

En trends forklaringstekst flytter seg med taggen sin. En mappeoppføring ingen kort brukte, er en advarsel. En kobling som ikke gjorde noe, er slik en skjerm ender med å peke på det gamle.

3. **Glass-skjermens egne regler.** De dekker id-en, navnet, hvert korts config, størrelsene og bytegrensen. De sjekkes i formen som lagres.
4. **Alt kortene navngir, alt sammen.** Hver manglende tag, entity, skript, oppskrift, enhet og utstyrs-id listes, ikke bare den første. Én runde sier hva som skal kobles. En knapp eller et settpunkt på en tag som ikke er skrivbar, er `writable`. En knappeverdi eller settpunktgrense utenfor taggens område er `screen`. En rolle som ikke finnes, er også `screen`.
5. **Id-en og tildelingene.** En id som er tatt, er `exists`, med mindre du ba om å **replace** den. Replace lagrer over den Glass-skjermen ved versjonen den har nå. En lagring gjort mens du så på, er derfor en `409`, ikke en overskriving.

En tørrkjøring gjør alt dette og lagrer ingenting. Importen loggføres som en `config`-hendelse på Glass-skjermen. Hendelsen sier hvem som importerte, fra hvilket produkt og hvilken versjon, og hvor mange kort.

## Flytt en skjerm fra én installasjon til en annen i fire steg

1. Eksporter på den første installasjonen.
2. På den andre, pass på at enhetene og taggene skjermen leser, finnes. De bærer adresser som hører til anlegget, så en skjermfil bærer dem ikke.
3. Importer. Hvis tagnavnene er ulike, koble dem i dialogen, eller koble enheten hvis bare den er ulik.
4. Skjermen åpner på den andre installasjonen slik den var på den første.

## Et Perspective-prosjekt kommer inn som paneler

Et helt Ignition Perspective-prosjekt kommer inn som paneler, mange skjermer på én gang. Det bruker [sin egen import](/nb/iot/perspective-import/) og ikke en skjermfil. Et panel eksporteres og importeres som en skjermfil som ethvert annet kort.

## En CODESYS-visualisering kommer inn på samme måte

Den samme importen leser en CODESYS-visualisering, IDE-ens egen eksport, og lager skjermen av den. Den sier hva den lot ligge: [CODESYS screen import](/nb/iot/codesys-screen-import/).

## Versjon 1 utelater enheter, tagger, veggtavla og signaturer

Versjon 1 utelater enhetene og taggene en skjerm leser. Adressene deres er anleggets og ikke skjermens. Den utelater også veggtavla, flere skjermer i én fil og en signatur på filen. En fil er ren JSON, så les den før du importerer en du har fått tilsendt.
