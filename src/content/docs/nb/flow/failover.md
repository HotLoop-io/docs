---
title: "Varm standby med lease"
description: "To Flow-installasjoner deler én jobb: et lease i PostgreSQL og en sperre på hver skriving til utstyr, slik at bare én skriver om gangen."
---

To Flow-installasjoner kan dele jobben til én. Den ene er skriveren: det er den eneste som sender noe til utstyr. Den andre er standby. Den kjører de samme flowene, leser, abonnerer og holder konteksten varm, men holder tilbake all skriving til utstyr til den tar skriverens plass. Hvis skriveren dør, henger seg eller mister forbindelsen, tar standby over på omtrent like lang tid som et lease. Den som var skriveren, kan ikke skrive igjen før den har vunnet leaset tilbake.

Dette er for tilfellet der en omstart ikke er rask nok og en andre skriver er verre enn en kort ventetid. Hvis en omstart er rask nok, er én enkelt installasjon og en omplanlegging i Kubernetes enklere, og det er det chartet gjør som standard.

## Slik fungerer det

Leaset er én rad i en PostgreSQL begge installasjonene kan nå. Skriveren fornyer det hvert par sekunder. Standby prøver å få det i samme takt og får det først etter at det er utløpt. Hver gang innehaveren skifter, øker fencing-nummeret på raden, og Flow rapporterer det.

Hver skriving til utstyr stiller det samme spørsmålet rett før den sender: Har jeg leaset, med mer igjen av det enn en skriving trenger? Hvis ikke, avvises skrivingen med en talt feil som når flowens Catch-node. Ingenting sendes, ikke engang en forbindelse. Den sjekken, gjort i øyeblikket for hver skriving, er det som hindrer to installasjoner i å skrive samtidig:

- Innehaveren regner leaset fra øyeblikket den ba om det, ikke fra øyeblikket svaret kom tilbake, så den tror aldri at den har lengre tid enn databasen.
- Innehaveren slutter å skrive når den har mindre lease igjen enn en skriving trenger (`writeMargin`), og det skjer før leaset går ut. Standby kan først ta leaset etter at det har gått ut. Det er altså et gap, og ingen overlapp.
- En innehaver som fryses og tines, eller kobles fra og kobles til igjen, finner leaset sitt borte og avviser skrivingene sine. Deretter ber den om leaset som alle andre.
- Databasens klokke avgjør når leaset slutter, så to maskiner med klokker som ikke stemmer, er likevel enige om hvem som har det.

Skrivingene som stiller spørsmålet, er de som kan styre utstyr: `modbus write`, `s7 write`, `opcua write` og `ethernetip write`, enten direkte eller gjennom HotLoops Safe writes, og nodene `hotloop script` og `hotloop recipe`. I et FlowLab-diagram er de den serielle skrivingen, en instrumentkommando som skriver (ved siden av instrumentets egen skrivebryter) og HotLoop-skrivingen. Å sende en melding til en MQTT-megler, en database eller et varsel går ikke gjennom sperren. Det er ikke en kommando til utstyr, og en gjentakelse er ufarlig der et gjentatt settpunkt kan ha betydning. En flowtest står inn for omverdenen og holdes aldri tilbake.

## Hva det koster og hva det ikke gir deg

- **Overtakelsestiden** er omtrent leasets lengde. Med standardverdiene (15 sekunders lease, fornyet hvert 5. sekund, 5 sekunders margin) tok en standby over 14,7 sekunder etter at skriveren ble drept. Med 6 sekunders lease tok det 5,7 sekunder. En skriver som stopper rent, gir fra seg leaset, og standby tok over på 0,35 sekunder.
- **En skriving som tar lengre tid enn `writeMargin`,** kan overleve leaset. Hold protokolltidsavbruddene til nodene som skriver, under den. En skriving som allerede er underveis når en prosess fryses, har allerede passert sjekken og kan fortsatt komme frem.
- **Minst én gang.** En PLS som tok imot en skriving der kvitteringen gikk tapt, ser at den nye skriveren sender den igjen. Det er trygt for et settpunkt og ikke for en puls eller en økning, så skriv settpunkter, ikke differanser.
- **Køer forblir lokale.** Varige ledninger og kontekst ligger på hver installasjons egen disk. Det som sto i kø på en skriver som døde, er ikke hos standby.
- **Databasen er en avhengighet.** En skriver som ikke når den, kan ikke fornye, så den slutter å skrive når leaset blir for kort. Legg leaset på en database som er minst like tilgjengelig som utstyret den beskytter.

## Sette det opp

Installer Flow to ganger, som to Helm-releaser eller to Quadlet-enheter, hver med sitt eget volum. Pek begge mot det samme leaset. Gi den andre den samme flowfilen som den første, og hold den der med en push til stasjoner ([Sending til en tenants stasjoner](/nb/flow/stations/)). Flow kopierer ikke flows mellom de to.

| Innstilling | Miljø | Hva det er |
|---|---|---|
| `failover.urlFile` | `HOTLOOP_FLOW_FAILOVER_URL_FILE` | En fil med PostgreSQL-URL-en til lease-databasen. Å sette den slår på failover. |
| `failover.name` | `HOTLOOP_FLOW_FAILOVER_NAME` | Leaset. Det samme på begge. Standard `flow`. |
| `failover.holder` | `HOTLOOP_FLOW_FAILOVER_HOLDER` | Denne installasjonens eget navn. Det må være forskjellig mellom de to, og er som standard vertsnavnet. |
| `failover.ttl` | `HOTLOOP_FLOW_FAILOVER_TTL` | Hvor lenge en tildeling varer, og dermed omtrent overtakelsestiden. Standard `15s`. |
| `failover.renewEvery` | `HOTLOOP_FLOW_FAILOVER_RENEW_EVERY` | Hvor ofte innehaveren spør på nytt. Standard en tredjedel av ttl. |
| `failover.writeMargin` | `HOTLOOP_FLOW_FAILOVER_WRITE_MARGIN` | Hvor mye lease en skriving trenger igjen. Standard `5s`. |

Flow nekter å starte når innstillingene ville få innehaveren til å havne under marginen sin mellom fornyelsene, som med en margin like lang som ttl.

I chartet er disse `failover.urlSecret`, `failover.name`, `failover.ttl`, `failover.renewEvery` og `failover.writeMargin`. Den første er en Secret der nøkkelen inneholder URL-en, montert som en fil og aldri lagt i ConfigMap. Med Quadlet er det miljøvariablene over, og URL-en er en Podman-secret montert som en fil:

```ini
Environment=HOTLOOP_FLOW_FAILOVER_URL_FILE=/run/secrets/flow-lease-url
Environment=HOTLOOP_FLOW_FAILOVER_NAME=line3
Secret=hotloop-flow-lease-url,type=mount,target=flow-lease-url
```

## Se det

- `GET /failover` (og MCP-verktøyet `get_failover`) sier om denne installasjonen er `active`, `standby` eller `lost`. Den sier også hvem som har leaset, fencing-nummeret den har, og hvor mange skrivinger den har holdt tilbake, fordelt på det som skrev. Den krever `status.read` og finnes bare når failover er satt opp.
- Editoren viser et banner på en standby og på en innehaver som har mistet leaset sitt.
- Metrikkendepunktet har `hotloop_flow_failover_active`, `hotloop_flow_failover_epoch`, `hotloop_flow_failover_takeovers_total` og `hotloop_flow_failover_refused_total{op}`.
- Begge installasjonene logger når de tar leaset og når det tas fra dem.

## Det det har kjørt mot

Beviset kjørte på to ekte Flow-prosesser mot en ekte PostgreSQL og en Modbus TCP-server som logger hver skriving, der hver installasjon skrev en merket verdi hvert 200 ms. Med skriveren drept midt i strømmen tok standby over etter ett lease, og ingen skriving fra standby kom før skriverens siste skriving eller etter den (0 og 0). Med skriveren frosset lenger enn leaset og tint, skrev den ikke igjen. Med skriveren stoppet rent tok standby over på 0,35 sekunder. En test for hver skrivevei over viser at skrivingen fra en standby eller en utgått innehaver avvises før noe er sendt. Den viser også at den samme skrivingen sendes når sperren er åpen.

