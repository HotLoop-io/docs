---
title: "Typede ledninger"
description: "Legg et JSON Schema på json-noden og sjekk meldinger på en ledning: en feil form havner i en Catch-node som navngir hvert feil felt."
---

En melding med feil form er feilen vi minst av alt vil ha på en linje i drift. En temperatur som kommer inn som strengen `"hot"`, en manglende `id`, et tall der det skulle vært en liste: hver av dem lar flyten fortsette å kjøre mens noe lenger ned i kjeden i det stille gjør feil. Flow løser det problemet med JSON Schema i tre steg.

## Skjema på `json`-noden

Gi `json`-noden et skjema i innstillingene, så sjekkes hver verdi den behandler mot det. En verdi som passer, går videre, og en som ikke gjør det, går til en Catch-node og stopper der. Feilen nevner hvert feil felt:

```
does not match the schema: payload.temp: got string, want number; payload.id: missing property "id"
```

`msg.schemaError` bærer det samme som en liste med `{path, keyword, message}`-objekter, for en Catch-node som ruter på den. Stiene skrives slik en Change-node skriver dem: `payload.sensors[2].temp`.

Hvis noden ikke har skjema i innstillingene og en melding bærer `msg.schema`, validerer noden mot det i stedet, slik Node-REDs `json`-node gjør. En melding som består, mister `msg.schema`, og en som feiler, beholder det, og skjemaet i innstillingene vinner når begge finnes.

- Skjemaet er JSON Schema draft 2020-12 med mindre det navngir et annet utkast med `$schema`. Utkast 4, 6, 7 og 2019-09 godtas.
- Et ugyldig skjema i innstillingene lar utrullingen feile med validatorens begrunnelse. Et ugyldig `msg.schema` er en feil på den meldingen.
- Et skjema er selvstendig. En `$ref` til en annen URL eller en fil avvises og hentes aldri, så en edge-boks uten vei ut oppfører seg som alle andre.
- `format` sjekkes for formatene validatoren kjenner og ignoreres for resten, slik de fleste validatorer gjør.
- En flyt uten skjema noe sted oppfører seg nøyaktig som før.

Alt annet i Flow som trenger å sjekke en verdi mot et skjema, bruker den samme pakken.

## Skjemaer på porter

Enhver node kan oppgi hva den tar imot og hva hver utgangsport lover. Det er to valgfrie nøkler på noden som ligger i flytfilen. Alle andre verktøy som leser den, ignorerer dem, så en flyt som bærer dem, går fortsatt fram og tilbake byte for byte:

```json
{"id":"sensor","type":"function","outputs":2,"wires":[["limit"],[]],
 "ew_outSchemas":[{"type":"object","properties":{"payload":{"type":"object",
   "required":["temp"],"properties":{"temp":{"type":"number"}}}}}, null]},
{"id":"limit","type":"switch","wires":[[],[]],
 "ew_inSchema":{"type":"object","required":["topic"]}}
```

`ew_inSchema` er det noden tar imot. `ew_outSchemas` er en liste med ett skjema eller `null` for hver utgangsport. Et skjema beskriver hele meldingen, så payload er `properties.payload`. Nøkler som begynner med understrek, `_msgid` og resten av kjøretidens interne bokføring, holdes utenfor det skjemaet ser, og et lukket skjema trenger ikke nevne dem. Det er JSON Schema som i `json`-noden, og samme pakke sjekker dem.

**En uoverensstemmelse editoren kan se, avvises ved deploy.** Når begge ender av en ledning oppgir et skjema og ingen melding kan tilfredsstille begge, avvises deployen før en eneste byte er skrevet, akkurat som testporten. Svaret er en 422, ingenting startes på nytt eller lagres, og revisjonssporet registrerer `deploy.refused` med årsaken `typed wires`.

```
the deploy was refused because of 1 typed wire problem, and the flows already running are untouched; junction "sensor" (sensor) output 1 -> "limit" (limit): payload.temp: the sender sends string and the receiver takes number
```

Den avviser bare det den kan bevise. De avviste tilfellene er ulike typer i samme felt, en verdi utenfor den andre endens `enum` eller område, et felt mottakeren krever som senderens lukkede skjema utelukker, og et felt senderen alltid sender som mottakerens lukkede skjema avviser. En sender som bare ikke nevner et felt mottakeren krever, avvises ikke, fordi meldingen godt kan bære det. Et skjema som bruker `$ref`, `allOf`, `anyOf`, `oneOf`, `not` eller `if` overprøves ikke på den delen. En falsk avvisning stopper en deploy for ingenting, og alt den ikke kan bevise, fanges fortsatt under kjøring. Et skjema som ikke kompilerer, eller en `ew_outSchemas` som er lengre enn nodens utganger, avvises på samme måte. Tilbakerullinger sjekkes ikke, av samme grunn som tester ikke stopper dem.

**De bokstavelige verdiene i en Inject-node teller som en type.** En Inject har ikke noe eget skjema, og det den setter med sikkerhet, er like godt som ett. Når en Inject er koblet rett til en node med `ew_inSchema`, sjekkes den bokstavelige payload, og enhver annen bokstavelig egenskap den setter, mot det skjemaet ved deploy. En bokstavelig verdi mottakeren aldri kan ta imot, avvises på samme måte, med samme 422 og samme `deploy.refused` i revisjonssporet:

```
inject "reading" (i1) output 1 -> "limit" (l1): payload: the inject sets "hot", which the receiver does not take: got string, want number
```

Bare en bokstavelig verdi sjekkes: en streng, et tall, en boolsk verdi eller JSON. Et tidsstempel, en miljøvariabel, flyt- eller global kontekst, en annen meldingsegenskap, JSONata, en buffer eller et regulært uttrykk er ikke kjent før noden utløses, så sjekken hopper over det og gjetter aldri. En påkrevd egenskap som Inject ikke setter, er heller ikke en konflikt, fordi en verdi som ikke er statisk, kan sette den. Bare ledningen fra Inject til noden vurderes. En bokstavelig verdi som går gjennom en annen node først, overlates til sjekken under kjøring. Editoren tegner den samme konflikten på den ledningen.

**En uoverensstemmelse editoren ikke kan se, går til en Catch-node og til en metrikk.** En melding som kommer til en node og bryter `ew_inSchema`, når aldri noden. En melding som forlater en port og bryter skjemaet, stoppes hos senderen og leveres aldri. Uansett heves den som en feil fra noden som holdt skjemaet. Catch-noden får stien til hvert feil felt i `msg.error.message` og som en liste i `msg.error.violations`, hver `{path, keyword, message}`:

```
the message does not match the schema of output 1: payload.temp: got string, want number
```

`hotloop_flow_node_schema_mismatches_total` teller dem per node, og teller også `json`-nodens avvik. En node uten skjemaer koster én nil-sjekk, og en flyt uten noen oppfører seg nøyaktig som før.

## Typer på ledningene, i editoren

En ledning med en type i begge ender bærer den. Editoren skriver typen på ledningen, midt på kurven. Den viser senderens type med noen få tegn (`payload {temp: number}`), og hele historien når du holder musen over ledningen.

- **Begge ender oppgir en type og er enige:** grønn kontur, avsenderens type.
- **Bare én ende oppgir en:** stiplet og dempet, så du ser hvor en ledning fortsatt er utypet.
- **Begge oppgir en, og de kan aldri bli enige:** ledningen og etiketten blir røde og sier hvilket felt, `≠ payload.temp`. Verktøytipset har kjøretidens begrunnelse. Deployen ville avvist det, og nå ser du det før du trykker Deploy.

Det røde er ikke editoren som gjetter. Den spør kjøretiden, med `POST /flows/types`, som kjører den samme sjekken deployen avviser med. Lerretet og deployen kan derfor ikke være uenige. Editoren spør bare når noe på lerretet har et skjema, litt etter siste redigering. En flyt uten skjemaer gjør ingen kall og tegner ikke noe nytt.

Sett typene i en nodes dialog, under **Types**: et inngangsskjema og ett for hver utgangsport. Tom betyr ingen type, og en node du aldri har typet, får ikke nøklene. Å skrive noe som ikke er JSON, eller som ikke er et objekt, avvises i dialogen.
