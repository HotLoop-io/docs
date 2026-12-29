---
title: "Importer en Home Assistant-sikkerhetskopi"
description: "Last opp kopien, les planen, bekreft. Automatiseringer, skript og scener kommer som regler og skript i HotLoop, og hver enhet får sin entitet."
---

Ta med hjemmet du har bygget. Last opp sikkerhetskopien Home Assistant lagde, les hva HotLoop vil gjøre med den, og bekreft. Automatiseringene, skriptene og scenene dine kommer som regler og skript i HotLoop. Hver enhet Home Assistant kjente blir koblet til entiteten HotLoop allerede har for den.

Det er en lesing av en fil. Ingenting i sikkerhetskopien kjøres. HotLoop beholder bare de få konfigurasjonsfilene det trenger. Recorder-databasen og mediene i sikkerhetskopien hoppes over mens filen strømmer forbi.

## Slik går det

1. Ta en sikkerhetskopi i Home Assistant (Innstillinger, System, Sikkerhetskopier) og last ned `.tar`-filen. En sikkerhetskopi med passord går fint: ha passordet for hånden.
2. Ingenting å gjøre først. Sikkerhetskopien sier hvordan Home Assistant nådde enhetene sine, og importen lager de samme tilkoblingene (se «Enhetene Home Assistant var koblet til» nedenfor). Enheter som kommer inn gjennom en bro, eller som ingen HotLoop-driver snakker med, listes opp med måten å hente dem inn på ([MQTT-oppdagelse](/nb/iot/mqtt-discovery/), [Shelly-enheter](/nb/iot/shelly/), [ONVIF-kameraer](/nb/iot/onvif/)).
3. Åpne Automation rules eller Procedures i HotLoop og velg Import from Home Assistant. Velg `.tar`-filen og skriv inn passordet hvis den har ett. Over API-et er det `POST /api/import/home-assistant` med `.tar`-filen som forespørselens innhold ([HTTP-API-et](/nb/iot/api/)). Ingenting opprettes. Du får en plan og et token.
4. Les planen. Hver regel, hvert skript og hver scene sier hva som skjer med den. Hver som kan opprettes har en avmerkingsboks, huket av.
5. Fjern avmerkingen for alt du heller vil utelate, og bekreft. Over API-et er det `POST /api/import/home-assistant/{token}`, med `skip` for det samme.

Etter den første importen melder enhetene bak MQTT-megleren seg, så importer den samme sikkerhetskopien en gang til: hver regel som ventet på dem, kommer ut klar. Du kan importere på nytt hver gang du legger til en enhet. En ny import erstatter det den første lagde og lar alt noen har skrevet for hånd, være i fred.

## Enhetene Home Assistant var koblet til

Home Assistant lagrer hver integrasjon den hadde satt opp i sikkerhetskopien (`.storage/core.config_entries`), med adressen og innloggingen den brukte. For dem HotLoop har en driver for, lister planen en tilkobling som skal lages, og bekreftelse lager den:

| Home Assistant-integrasjon | I HotLoop |
|---|---|
| MQTT | Megleren, slik HotLoop lytter til den for oppdagelse ([MQTT-oppdagelse](/nb/iot/mqtt-discovery/)), under id-en `ha-<host>` (punktum som bindestrek), med samme innlogging og oppdagelsesprefiks, TLS når Home Assistant brukte det, og hver enhet den kunngjør, opprettes av seg selv |
| Shelly | En `shelly`-enhet på samme adresse, med passordet hvis den hadde ett ([Shelly-enheter](/nb/iot/shelly/)) |
| ONVIF | En `onvif`-enhet på samme adresse, med brukernavn og passord ([ONVIF-kameraer](/nb/iot/onvif/)) |

Hver innlogging forsegles med HotLoops hemmelige nøkkel før den lagres, vises ikke i noen plan eller API-svar, og skrives aldri til en logg. Et HotLoop uten hemmelig nøkkel lager ikke en tilkobling som bærer en innlogging: planen sier det og hva som må settes (`HOTLOOP_SECRET_KEY_FILE`). En tilkobling HotLoop allerede har, til samme megler eller på samme adresse, blir som den er. Tilkoblinger lages først, før reglene.

HotLoop kjenner enhetene bak en megler først når de melder seg, og det skjer etter at tilkoblingen er laget. Derfor gjør en ny import de ventende reglene klare: den matcher hver entitet med `unique_id` Home Assistant ga den, som enheten melder på nytt. En Shelly eller et kamera blir en enhet, og taggene vises ved første polling. En regel som følger med på en av entitetene deres, matches med HotLoop-entiteten med samme entitets-id, og planen lister hver entitet den ikke fikk matchet, med hva som må gjøres.

Integrasjoner HotLoop ikke har noen driver for (ESPHomes egen protokoll, Hue, Zigbee, Z-Wave og Matter uten bro) listes som før, med måten å hente dem inn på.

## Slik kobles en enhet

Registeret til Home Assistant gir hver entitet en `unique_id`. En enhet som melder seg til HotLoops broker har den samme. Så HotLoop kobler først på den og deretter på samme `entity_id`. En regel som overvåket `light.kitchen` i Home Assistant overvåker det HotLoop nå kaller det lyset.

En entitet uten treff listes opp med hva du kan gjøre. Ta enheten inn over MQTT, eller legg til Shellyen eller kameraet med adresse. For en Zigbee-, Z-Wave-, Matter- eller Thread-enhet bruker du MQTT-broen. Det vil si Zigbee2MQTT, Z-Wave JS UI eller en Matter-bro.

## Hva som kommer med

| I sikkerhetskopien | I HotLoop |
|---|---|
| `automations.yaml` | En regel, id `ha_<id>`, beskrivelse som starter med "Imported from Home Assistant" |
| `scripts.yaml` | Et skript med samme id |
| `scenes.yaml` | Et skript, `scene_<name>`, som setter hver entitet til det scenen tok opp. En regel som slår på scenen kaller det |
| Områderegister | Et område i utstyrstreet, og enhetene Home Assistant hadde i det, plassert der |
| Entitets- og enhetsregistre | Samsvaret, og området en handling «slå av kjøkkenlysene» utvides til |

Utløsere: tilstand (med `from`, `to` og `for`), numerisk tilstand (én grense, som en kryssing), klokkeslett. Også tidsmønster (timer og minutter), sol med forskyvning, oppstart av Home Assistant, MQTT-topic og webhook.

Betingelser: tilstand, numerisk tilstand, tid på døgnet og ukedag, mal, og `and`, `or` og `not` av disse.

Handlinger: et tjenestekall på entiteter, eller på entitetene i et område av det domenet. Kallene `homeassistant.turn_on`, `turn_off` og `toggle` fungerer også. Å kalle et skript ved navn fungerer også. Det samme gjelder `script.turn_on` og `scene.turn_on`. Forsinkelse og en betingelse midt i en sekvens fungerer også. Kallet trenger en tjeneste som HotLoops entitet av det domenet har.

## Navn og data er HotLoops

Home Assistant og HotLoop staver noen tjenester og dataene deres forskjellig. Hvert kall oversettes før det gjøres, nøyaktig. `cover.open_cover` er `cover.open`. `cover.set_cover_position` er `cover.set_position`. Ventiltjenestene likedan. Lysstyrken til et lys er HotLoops 0 til 100. Den kommer fra `brightness_pct` som den er, og fra `brightness` (0 til 255) skalert og avrundet. Data som HotLoops tjeneste ikke har noe felt for (en farge, en fargetemperatur, en overgang) får regelen avvist. De endrer hva lyset gjør. En scene er det eneste stedet de utelates i stedet. Scenen setter fortsatt lysstyrken og på eller av. Planens `notes` sier hvilke farger den ikke setter.

## Områder

Hvert område i sikkerhetskopien blir et område i HotLoops utstyrstre. Enhetene Home Assistant hadde i det, plasseres der når de er i HotLoop. Hjempakken ([Hjempakken](/nb/iot/home-pack/)) bygger et dashbord for hvert. Et område HotLoop allerede har med det navnet, slås sammen, ikke duplisert. En enhet noen allerede har plassert, eller som følger en noen har plassert, blir der den er. Et område uten noe i seg ennå opprettes likevel, og planen sier det. Importer på nytt når enhetene er på plass.

## Maler

En betingelse eller en verdi skrevet som ett enkelt `{{ expression }}` beregnes når regelen kjører. Den bruker HotLoops uttrykksspråk. Det importøren leser:

- `states('light.kitchen')` og `is_state('light.kitchen', 'on')`, med en liste over tilstander. Også `has_value(...)`, `state_attr(...)`, `is_state_attr(...)` og `states.light.kitchen.state`
- `now()` med `.hour`, `.minute`, `.day`, `.month`, `.year`, `.weekday()` og `.isoweekday()`
- `trigger.entity_id`, `trigger.to_state.state` og `trigger.from_state.state`
- `and`, `or`, `not`, sammenligninger, `in`, `not in`, `is none`, aritmetikk, `~` og `x if y else z`
- filtrene `float` (med en standardverdi), `int`, `round`, `abs`, `lower`, `upper`, `string` og `length`

Hver entitet i en mal navngis åpent. Planen kan si hvilken HotLoop-entitet hver av dem ble. En verdi i et tjenestekall kan være en hel mal (`brightness: "{{ states('sensor.lux') | int }}"`). Den beregnes når trinnet kjører.

## Choose, if og repeat

HotLoops sekvens kjører fra topp til bunn, så en gren bygges av det den har. Betingelsene beregnes én gang, ved trinnet, i den rekkefølgen Home Assistant beregner dem. Hver gren blir et lite skript for seg, `<rule>_b1`, `<rule>_b2`. Trinnet kaller hvert av dem og venter på det. Bare den valgte grenen får beskjed om å gå. En gren som endrer det en senere betingelse leser, kan ikke velge en andre gren. Skriptene opprettes med regelen og bærer importens merke. Neste import erstatter dem sammen med alt annet.

En `repeat` med et antall skrives ut så mange ganger, opptil 20.

## Soner

Å komme til en sone er at personens tilstand blir sonen. Å forlate den er at den endres fra den ([Tilstedeværelse og husholdningen](/nb/iot/presence/)). HotLoops person er i den minste sonen som rommer telefonen. En person som går inn i en sone inne i en annen, har forlatt den større etter den lesingen. Planen sier det. En sone HotLoop ikke har ennå, får regelen til å vente.

## Det den ikke gjetter

Én ting HotLoop ikke kan si nøyaktig avviser hele elementet, og planen nevner den. En regel som styrer utstyr kunne kommet med halvparten av trinnene. Den kunne kommet med en utløser som slår til på noe annet enn det den gjorde. Den ville kjørt og gjort noe galt, og det er verre enn å ikke komme.

Så disse er `unsupported`, med årsaken i planen. En Jinja-mal som ikke er ett uttrykk, støttes ikke. `choose` og `if` kommer over som gren-hjelpeskript. En `repeat` med et heltalls `count` fra 1 til 20 skrives ut så mange ganger. En `repeat` med `while`, `until` eller `for_each` støttes ikke. Et malantall, et antall utenfor 1 til 20 og `repeat.index` støttes heller ikke. En `choose` eller `if` nestet forbi skriptdybdegrensen avvises. En enkel `condition`, eller en `stop` som ikke får kjøringen til å feile, inne i en gren avvises. `parallel` og `wait_for_trigger` støttes ikke. En `wait_template` uten tidsavbrudd støttes ikke. Attributtutløsere er ute, og det samme gjelder enhets-, sone-, hendelses-, kalender- og malutløsere. Enhets- og etikettmål er også ute. Enhver nøkkel på en utløser eller betingelse som importen ikke leser, er ute. En nøkkel som `weekday` endrer hva en utløser betyr.

Tre statuser til:

- **waiting**: den lar seg konvertere, men nevner en entitet HotLoop ikke har ennå. Legg til enheten og importer på nytt.
- **exists**: HotLoop har en regel eller et skript med den id-en som ikke en import lagde. Det er ditt og blir som det er.
- **ready**: nøyaktig, alle entiteter funnet. Å bekrefte lager det.

En regel kommer inn aktivert med mindre Home Assistant hadde den av. Noen ting er annerledes uten å stoppe importen, og planen sier det i `notes`. HotLoops tilstandsutløser følger tilstanden, ikke attributtene. En timeplan kjører på minuttet. En webhook ligger på HotLoops `/api/webhook/<id>`.

## Beskyttede sikkerhetskopier

En sikkerhetskopi laget med passord er kryptert. HotLoop leser den med det passordet. Den leser SecureTar versjon 1, 2 og 3, som er hver sikkerhetskopi Home Assistant har skrevet. Send passordet sammen med filen. Dialogen har et felt for det. Over API-et er det `X-Backup-Password`-headeren. Passordet åpner filen og lagres ingen steder. Feil passord avvises ved navn, før noe leses.

## Rettigheter

Å lage en regel er `automations.write` og å lage et skript er `scripts.write`. Importen trenger begge, så den er en administrators. Hver regel og hvert skript går gjennom de samme kontrollene som ett en person lagrer. Regelen kompileres først. Det den skriver går gjennom skrivegrinda som hos enhver annen regel.

Planen holdes i 30 minutter, for personen som lastet den opp, og brukes én gang.
