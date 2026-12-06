---
title: "Importer en Home Assistant-sikkerhetskopi"
description: "Last opp kopien, les planen, bekreft. Automatiseringer, skript og scener kommer som regler og skript i HotLoop, og hver enhet får sin entitet."
sidebar:
  badge:
    text: Next release
    variant: caution
---

:::caution[Kommer i neste versjon]
HotLoop core 4.25.7 er siste versjon og har ikke det denne siden beskriver ennå. En installasjon av 4.25.7 stemmer ikke med denne siden.
:::

Ta med hjemmet du har bygget. Last opp sikkerhetskopien Home Assistant lagde, les hva HotLoop vil gjøre med den, og bekreft. Automatiseringene, skriptene og scenene dine kommer som regler og skript i HotLoop. Hver enhet Home Assistant kjente blir koblet til entiteten HotLoop allerede har for den.

Det er en lesing av en fil. Ingenting i sikkerhetskopien kjøres. HotLoop beholder bare de få konfigurasjonsfilene det trenger. Recorder-databasen og mediene i sikkerhetskopien hoppes over mens filen strømmer forbi.

## Slik går det

1. Ta en sikkerhetskopi uten passord i Home Assistant (Innstillinger, System, Sikkerhetskopier) og last ned `.tar`-filen.
2. Pek enhetene dine mot HotLoop først, så det er noe å koble til. Send MQTT-enheter til HotLoops broker ([MQTT-oppdaging](/nb/iot/mqtt-discovery/)). Legg til Shelly-enheter og kameraer med adresse ([Shelly-enheter](/nb/iot/shelly/), [ONVIF-kameraer](/nb/iot/onvif/)).
3. `POST /api/import/home-assistant` med `.tar`-filen som forespørselens innhold ([HTTP-API-et](/nb/iot/api/)). Ingenting lages. Du får en plan og et token.
4. Les planen. Hver regel, hvert skript og hver scene sier hva som skjer med den.
5. `POST /api/import/home-assistant/{token}` for å lage det, med `skip` for alt du heller vil utelate.

Du kan importere på nytt hver gang du legger til en enhet. En andre import erstatter det den første lagde og lar alt noen har skrevet for hånd være i fred.

## Slik kobles en enhet

Registeret til Home Assistant gir hver entitet en `unique_id`. En enhet som melder seg til HotLoops broker har den samme. Så HotLoop kobler først på den og deretter på samme `entity_id`. En regel som overvåket `light.kitchen` i Home Assistant overvåker det HotLoop nå kaller det lyset.

En entitet uten treff listes opp med hva du kan gjøre. Ta enheten inn over MQTT, eller legg til Shellyen eller kameraet med adresse. For en Zigbee-, Z-Wave-, Matter- eller Thread-enhet bruker du MQTT-broen. Det vil si Zigbee2MQTT, Z-Wave JS UI eller en Matter-bro.

## Hva som kommer med

| I sikkerhetskopien | I HotLoop |
|---|---|
| `automations.yaml` | En regel, id `ha_<id>`, beskrivelse som starter med "Imported from Home Assistant" |
| `scripts.yaml` | Et skript med samme id |
| `scenes.yaml` | Et skript, `scene_<name>`, som setter hver entitet til det scenen tok opp. En regel som slår på scenen kaller det |
| Registre for entiteter, enheter og områder | Koblingen, og området en handling "slå av kjøkkenlysene" utvides til |

Utløsere: tilstand (med `from`, `to` og `for`), numerisk tilstand (én grense, som en kryssing), klokkeslett. Også tidsmønster (timer og minutter), sol med forskyvning, oppstart av Home Assistant, MQTT-topic og webhook.

Betingelser: tilstand, numerisk tilstand, tid på døgnet og ukedag, og `and`, `or` og `not` av disse.

Handlinger: et tjenestekall på entiteter, eller på entitetene i et område av det domenet. Kallene `homeassistant.turn_on`, `turn_off` og `toggle` fungerer også. Å kalle et skript ved navn fungerer også. Det samme gjelder `script.turn_on` og `scene.turn_on`. Forsinkelse og en betingelse midt i en sekvens fungerer også. Kallet trenger en tjeneste som HotLoops entitet av det domenet har.

## Det den ikke gjetter

Én ting HotLoop ikke kan si nøyaktig avviser hele elementet, og planen nevner den. En regel som styrer utstyr kunne kommet med halvparten av trinnene. Den kunne kommet med en utløser som slår til på noe annet enn det den gjorde. Den ville kjørt og gjort noe galt, og det er verre enn å ikke komme.

Så disse er `unsupported`, med årsaken i planen. Jinja-maler hvor som helst (i en betingelse, en verdi, en forsinkelse) støttes ikke. Det gjør heller ikke `choose`, `if`, `repeat`, `parallel`, `wait_template` og `wait_for_trigger`. Attributtutløsere er ute, og det samme gjelder enhets-, sone-, hendelses-, kalender- og malutløsere. Enhets- og etikettmål er også ute. Enhver nøkkel på en utløser eller betingelse som importen ikke leser, er ute. En nøkkel som `weekday` endrer hva en utløser betyr.

Tre statuser til:

- **waiting**: den lar seg konvertere, men nevner en entitet HotLoop ikke har ennå. Legg til enheten og importer på nytt.
- **exists**: HotLoop har en regel eller et skript med den id-en som ikke en import lagde. Det er ditt og blir som det er.
- **ready**: nøyaktig, alle entiteter funnet. Å bekrefte lager det.

En regel kommer inn aktivert med mindre Home Assistant hadde den av. Noen ting er annerledes uten å stoppe importen, og planen sier det i `notes`. HotLoops tilstandsutløser følger tilstanden, ikke attributtene. En timeplan kjører på minuttet. En webhook ligger på HotLoops `/api/webhook/<id>`.

## Beskyttede sikkerhetskopier

En sikkerhetskopi tatt med passord er kryptert. Ta en uten passord i Home Assistant og importer den.

## Rettigheter

Å lage en regel er `automations.write` og å lage et skript er `scripts.write`. Importen trenger begge, så den er en administrators. Hver regel og hvert skript går gjennom de samme kontrollene som ett en person lagrer. Regelen kompileres først. Det den skriver går gjennom skrivegrinda som hos enhver annen regel.

Planen holdes i 30 minutter, for personen som lastet den opp, og brukes én gang.
