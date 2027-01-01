---
title: "Connector-SDK"
description: "Beskriv et web-API i én fil, så blir hvert kall et steg: den publiserte spesifikasjonen, verktøy for å prøve det og en indeks for å dele det."
---

En connector er en fil som sier hvordan et web-API kalles. Den sier hvor API-et er, hvordan du logger inn, hva hvert kall tar imot og hva det svarer. Cascade gjør hver operasjon til et steg, uten kode å skrive eller kjøre. Formatet er publisert (`connector schema` skriver ut JSON Schema) og versjonert. En connector skrevet av hvem som helst kjører derfor likt på enhver Cascade som leser samme versjon, og binærfilen har verktøyene for å skrive, prøve, publisere og installere en.

En connector kan gjøre det et HTTP-steg kan: kalle ett API med én pålogging. Det den legger til er et navngitt kall, innganger som er et skjema i editoren, en pålogging som er en egen legitimasjonstype og deling som en fil.

## Hvor de ligger

Connector-filer leses én gang, ved start, fra `HOTLOOP_CASCADE_CONNECTORS_DIR` (som standard mappen `connectors` inne i datamappen). En fil som ikke lar seg lese hoppes over med en advarsel i loggen som sier hva som er galt, mens resten lastes. Start på nytt for å ta en endring i bruk. `hotloop-cascade connector list` sier hva som ligger i mappen. Hver operasjon er en steg-type med navnet `<connector>.<operation>`. Connectorens legitimasjon, hvis den har en, er en egen legitimasjonstype på skjermen Credentials.

Hvert kall går gjennom utgangspolicyen, så et API på anleggsnettverket ditt må tillates (`HOTLOOP_CASCADE_EGRESS_ALLOW`). En connector kan bare nå den ene basisadressen den navngir, og en sti kan ikke forlate den.

## Filen

```yaml
connector: 1                 # the spec version; a build refuses one it doesn't read
name: acme-erp               # lowercase letters, digits, dashes; the steps are acme-erp.<operation>
title: Acme ERP
version: 1.2.0
description: Orders and parts from the Acme ERP.
credential:                  # optional: the login the steps use
  title: Acme ERP login
  fields:
    - {name: baseUrl, title: Base URL, required: true}
    - {name: token, title: API token, secret: true, required: true}
base: credential.baseUrl     # an https:// address, or credential.<field>
auth: {type: bearer, field: token}
headers: {X-Client: cascade} # sent on every call
operations:
  - name: getOrder
    title: Get an order
    method: GET              # GET, POST, PUT, PATCH or DELETE
    path: /orders/{id}
    params:
      - {name: id, title: Order id, in: path, required: true}
      - {name: expand, in: query, kind: boolean}
  - name: listOrders
    title: List orders
    method: GET
    path: /orders
    result: {path: data, each: true}
    paginate: {type: cursor, param: cursor, next: meta.next}
  - name: createOrder
    title: Create an order
    method: POST
    path: /orders
    params:
      - {name: customer, in: body, required: true}
      - {name: quantity, in: body, kind: integer}
      - {name: Idempotency-Key, in: header}
```

**auth** er `none`, `bearer` (`field` holder tokenet), `header` (`name` og `field`), `query` (`name` og `field`) eller `basic`. For den siste navngir `username` og `password` feltene i legitimasjonen. Hemmeligheter blir i legitimasjonen; filen inneholder aldri en.

**params** er inngangene til en operasjon og blir stegets skjema. `in` sier hvor hver går. `path` fyller `{name}` i stien, escapet, og må være påkrevd. De andre stedene er `query`, `header` og `body`, som er et felt i JSON-objektet som sendes. `kind` er `string` (standard), `text`, `number`, `integer`, `boolean`, `object`, `list` eller `options` (med `options: [a, b]`). Et objekt eller en liste går i body. En verdi som ikke passer typen, eller en påkrevd som er tom, stopper steget før noe sendes. Som enhver steginngang kan en param være et uttrykk.

**result** sier hvor elementene er. Uten `result` er svaret elementet. En bar verdi er `{"value": ...}`, tekst er `{"body": ...}` og et tomt svar er `{"status": 204}`. `path` er en punktsti inn i svaret. Med `each: true` blir listen der ett element per oppføring, og slik gir et steg ut mange elementer. Et svar som er `null` der en liste skulle vært, er en tom liste.

**paginate** går gjennom en liste for deg, for en GET med `result.each`. `type: cursor` sender markøren i spørringsparameteren `param` og leser den neste fra svaret ved `next`. Den stopper når den er tom eller mangler. `type: page` teller opp fra `start` (1) og stopper på en side uten elementer. Begge stopper ved `maxPages` (100).

Et mislykket kall er et mislykket steg med det API-et sa, sortert slik de innebygde connectorene sorterer. Stegets gjentaksregel prøver et 429 eller 5xx på nytt, lar et 4xx være og respekterer en `Retry-After`. URL-en settes aldri i en melding, fordi den kan bære en nøkkel.

## Å skrive en

```bash
hotloop-cascade connector init acme -o acme.yaml     # a starting point
hotloop-cascade connector validate acme.yaml         # everything wrong with it, in one list
hotloop-cascade connector call acme.yaml getOrder \
    --param id=7 --credential baseUrl=https://erp.plant.lan --credential token=... \
    --allow erp.plant.lan                            # try one operation against the real API
hotloop-cascade connector schema > connector.schema.json   # for your editor
```

`call` kjører operasjonen slik et steg ville gjort, gjennom samme kode, og skriver ut én JSON-linje per element.

## Publisere og installere

En indeks er en statisk fil hvem som helst kan hoste ved siden av connector-filene, uten at noe kjører bak:

```bash
hotloop-cascade connector index ./published -o ./published/index.yaml
```

`index` leser hver connector-fil i mappen, sjekker hver og lister dem med en SHA-256 hver. Legg mappen på hvilken som helst webserver. På en Cascade-vert:

```bash
hotloop-cascade connector install acme --index https://plant.example/connectors/index.yaml
hotloop-cascade connector install acme --index ... --version 1.1.0
```

`install` henter indeksen, velger versjonen (den nyeste som standard) og henter filen fra ved siden av indeksen. Den avviser filen hvis hashen ikke er indeksens eller navn og versjon ikke er de som ble bedt om. Deretter sjekker den filen mot spesifikasjonen, og først da skriver den til connector-mappen. Start Cascade på nytt for å laste den. Du navngir indeksen én gang, når du kjører `install`, og Cascade henter aldri en på egen hånd.
