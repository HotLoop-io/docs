---
title: "Installer HotLoop for CODESYS ved en runtime"
description: "Installer HotLoop for CODESYS fra EmberCORE App Store eller med Helm, og se hva noden trenger, hva den gjør selv og hvordan du sjekker det."
sidebar:
  label: "Installasjon"
---

Du kan ha skjermer ved siden av CODESYS-runtimen din med én installasjon. HotLoop for CODESYS er et Helm-chart, `hotloop-codesys`, som installerer HotLoop Edge og en provisioner på samme node som runtime. Chartet er publisert på `{{codesysChartRepo}}`, med {{codesys}} som det nyeste, og provisioner-imaget hentes uten innlogging. På EmberNET er det en App Store-app, og ellers er det Helm på k3s.

## Sjekk fire ting på noden før du installerer

- **En CODESYS-kjøretid på samme node som publiserer OPC UA-serveren sin på port 4840.** Klargjøreren finner nodens egen adresse fra Kubernetes og leser `<node address>:4840`. Kjøretidens eget chart publiserer den porten på verten.
- **En Symbol Configuration i PLS-programmet** med *Support OPC UA features* på, som lister variablene du vil se, eller `{attribute 'symbol' := 'read'}` på dem i deklarasjonen. En PLS uten Symbol Configuration svarer på oppsettet med en melding som ber deg legge til en. Dette er den eneste endringen i PLS-prosjektet.
- **HotLoop {{codesysNeeds}}**, som chartet pakker inn. CODESYS-koblingen kom med HotLoop 4.19.4. Chartet avhenger av `hotloop-edge`-chartet på linjen `~{{codesysNeeds}}`.
- **En profil.** Én Secret med én nøkkel. [Profilsiden](/nb/codesys/profile/) har formen.

## Fra EmberCORE App Store

Chartet er merket for ansatte, så Store lister det for EmberNET-ansatte, som installerer det på kundens tenant. Spør den som tar vare på tenanten din, så gjør de det for deg. Store skriver profilen inn i tenantens namespace som `<release>-profile`. Det sender også noden du valgte og tenantens etiketter inn i chartet, og dashbordets offentlige nøkkel for innlogging. Etter det er det ingenting igjen å gjøre.

## Installer med Helm på k3s

```bash
kubectl -n <namespace> create secret generic <release>-profile --from-file=profile.json
helm repo add hotloop-codesys {{codesysChartRepo}}
helm repo update
helm install <release> hotloop-codesys/hotloop-codesys --version {{codesys}} -n <namespace>
```

Gi Secret navnet `<release>-profile`, eller endre det chartet leter etter med `profile.existingSecret` (Secret) og `profile.key` (nøkkelen, `profile.json` som standard). For å feste installasjonen til kjøretidens node, sett `nodeSelector`. For HotLoop alene uten profil, for å sette opp for hånd, installer med `--set provisioner.enabled=false`.

## Kjør runtime på nodens nettverk

En runtime installert fra sitt chart med `network.hostNetwork=true` holder vertsport 8080 for WebVisu, så HotLoops side kan ikke også lytte på 8080 der. Chartet får HotLoops side til å lytte på 8090 inne i poden. Det beholder Service på 8080, så App Store-flisen og provisioneren når den som før. Installer med vertsnettverket på for begge:

```bash
helm install <release> hotloop-codesys/hotloop-codesys --version {{codesys}} -n <namespace> \
  --set hotloop-edge.hostNetwork=true --set hotloop-edge.service.targetPort=8090
```

HotLoops OPC UA PubSub-lyttere binder en UDP-port eksklusivt, så to lyttere på én port kan ikke begge koble til. Klargjøreren avviser en profil som ber om det, og sier hvorfor.

## Se installasjonen sette seg opp selv

1. HotLoop Edge starter på den noden med SQLite på nodens local-path-lagring. Ingen database-pod, én replika, og oppdateringsstrategien er `Recreate`.
2. Klargjøreren starter på samme node. Den leser den monterte profilen ved hver runde, slik at en nyere profil når en installasjon som kjører. Den venter på HotLoop og på nodens egen CODESYS-kjøretid, og setter deretter opp profilens enhet, variabler, alarmer og skjermbilde.
3. Den ser etter på nytt hvert femte minutt og holder enheten riktig etter hvert som PLS-programmet endres. Variabler en profil lister og som PLS-en nå har, legges til, og en som PLS-en ikke lenger har, leses som dårlig med serverens begrunnelse.
4. Begge poddene tåler `node.kubernetes.io/unreachable` og `not-ready` uten `tolerationSeconds`, slik at en node som mister kontrollplanet sitt, beholder dem. Chartet har dette med seg selv og avhenger ikke av klyngens innstilling.

OPC UA-serveren, den innebygde megleren, edge-publisering med store and forward og sikkerhetskopier er alle på fra første oppstart. Hver HotLoop Edge-funksjon er der ved siden av runtime, og verdiene for `hotloop-edge` endrer hvilken som helst av dem.

## Bekreft at den leser PLS-en din

```bash
kubectl -n <namespace> logs deploy/<release>-provision
```

En god oppstart sier at enheten ble satt opp med variablene sine, ingen skrivbare, og at alarmene og skjermbildet ble laget. Åpne HotLoop-tjenesten, logg inn som `admin` og se på Enheter og Glass. Admin-passordet ligger i release-Secret, akkurat som i alle HotLoop-chart.

## Logg folk inn fra dashbordet

Fra HotLoop 4.19 logger Edge-chartet en person inn fra EmberCORE-dashbordets signerte assertion (`embernetSignin`-verdiene, fire `HOTLOOP_AUTH_ASSERTION_*`-variabler og Service-annotasjonen `embernet.ai/signin: assertion`). Dette chartet arver alt det fra `hotloop-edge`-underchartet, og Store sender den offentlige nøkkelen inn i det. Provisioneren bruker chartets administratorkonto, som lokal innlogging fortsatt tillater. I en testklynge logget en god assertion en person inn som operatør eller administrator. En feil app, en feil tenant, en utløpt, en feil utsteder og en manipulert ble hver avvist.

## Kjør på bare metal, og gjengitt fra den levende indeksen

Det er kjørt på bare metal (2026-11-17), og chartet rendres fra den levende indeksen med Helm. [Hvor det står](/nb/codesys/where-it-stands/).

