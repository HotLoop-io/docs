---
title: "Importer en Home Assistant-sikkerhetskopi"
description: "Last opp kopien, les planen, bekreft. Automatiseringer, skript og scener kommer som regler og skript i HotLoop, og hver enhet får sin entitet."
---

Du bygde en hel hjems verdi av automatiseringer, skript og scener, og de kommer over uten ombygging. Last opp sikkerhetskopien Home Assistant lagde, les hva HotLoop vil gjøre med den, og bekreft. Automatiseringene, skriptene og scenene dine kommer som HotLoop-regler og -skript. Hver enhet Home Assistant kjente, matches mot entityen HotLoop allerede har for den.

Importen er en lesing av en fil, så ingenting i sikkerhetskopien kjører. HotLoop beholder bare de få konfigurasjonsfilene den trenger. Den hopper over recorder-databasen og mediene mens filen strømmer forbi.

## Importer en sikkerhetskopi og bekreft planen i fem steg

1. I Home Assistant tar du en sikkerhetskopi (Settings, System, Backups) og laster ned `.tar`. En sikkerhetskopi med passord går fint, så ha passordet for hånden.
2. Ingenting å gjøre først. Sikkerhetskopien sier hvordan Home Assistant nådde enhetene sine, og importen lager de samme tilkoblingene (se «Enhetene Home Assistant var koblet til» nedenfor). Enheter som kommer inn gjennom en bro, eller som ingen HotLoop-driver snakker med, listes opp med måten å hente dem inn på ([MQTT-oppdagelse](/nb/iot/mqtt-discovery/), [Shelly-enheter](/nb/iot/shelly/), [ONVIF-kameraer](/nb/iot/onvif/)).
3. I HotLoop åpner du Automation rules eller Procedures og velger Import from Home Assistant. Velg `.tar`, og skriv inn passordet hvis den har ett. Over API-et er det `POST /api/import/home-assistant` med `.tar` som forespørselskropp ([HTTP API-et](/nb/iot/api/)). Ingenting er laget ennå. Du får en plan og et token.
4. Les planen. Hver regel, hvert skript og hver scene sier hva som skjer med den. Hver som kan opprettes har en avmerkingsboks, huket av.
5. Fjern haken for alt du heller vil utelate, og bekreft. Over API-et er det `POST /api/import/home-assistant/{token}`, med `skip` for det samme.

Etter den første importen melder enhetene bak MQTT-megleren seg selv. Importer den samme sikkerhetskopien en gang til, så kommer hver regel som ventet på dem, ut klar. Du kan importere på nytt når du legger til en enhet. En andre import erstatter det den første lagde, og lar alt noen skrev for hånd, være i fred.

## Enhetene Home Assistant var koblet til, kommer også over

Home Assistant beholder hver integrasjon den hadde satt opp, i sikkerhetskopien (`.storage/core.config_entries`). Den beholder adressen og innloggingen den brukte. For de HotLoop har en driver for, lister planen en tilkobling som skal lages, og å bekrefte lager den:

| Home Assistant-integrasjon | I HotLoop |
|---|---|
| MQTT | Megleren, slik HotLoop lytter til den for oppdagelse ([MQTT-oppdagelse](/nb/iot/mqtt-discovery/)), under id-en `ha-<host>` (punktum som bindestrek), med samme innlogging og oppdagelsesprefiks, TLS når Home Assistant brukte det, og hver enhet den kunngjør, opprettes av seg selv |
| Shelly | En `shelly`-enhet på samme adresse, med passordet hvis den hadde ett ([Shelly-enheter](/nb/iot/shelly/)) |
| ONVIF | En `onvif`-enhet på samme adresse, med brukernavn og passord ([ONVIF-kameraer](/nb/iot/onvif/)) |

Hver innlogging forsegles med HotLoops hemmelige nøkkel før den lagres. Den vises i ingen plan og intet API-svar, og den skrives aldri til en logg. En HotLoop uten hemmelig nøkkel lager ikke en tilkobling som bærer en innlogging. Planen sier det, og sier hva som skal settes (`HOTLOOP_SECRET_KEY_FILE`). En tilkobling HotLoop allerede har, til samme megler eller på samme adresse, lades stå som den er. Tilkoblinger lages først, før reglene.

Enhetene bak en megler er kjent for HotLoop først når de melder seg selv. Det skjer etter at tilkoblingen er laget, og derfor gjør en andre import ventende regler klare. Den matcher hver entity med `unique_id` Home Assistant ga den, som enheten melder igjen. En Shelly eller et kamera blir en enhet, og taggene dukker opp ved første polling. En regel som overvåker en av entitiene deres, matches mot HotLoop-entityen med samme entity-id. Planen lister hver entity den ikke matchet, med hva du skal gjøre.

Integrasjoner HotLoop ikke har noen driver for (ESPHomes egen protokoll, Hue, Zigbee, Z-Wave og Matter uten bro) listes som før, med måten å hente dem inn på.

## Hver enhet matches først med unique_id

Home Assistants register gir hver entity en `unique_id`. En enhet som melder seg til HotLoops megler, bærer den samme. HotLoop matcher først på den, og så på samme `entity_id`. En regel som overvåket `light.kitchen` i Home Assistant, overvåker det HotLoop nå kaller det lyset.

En entity uten treff listes med hva du kan gjøre med den. Du kan:

* Hente enheten inn over MQTT.
* Legge til Shellyen eller kameraet etter adresse.
* For en Zigbee-, Z-Wave-, Matter- eller Thread-enhet, koble den til gjennom MQTT-broen. Bro-ene er Zigbee2MQTT, Z-Wave JS UI og en Matter-bro.

## Regler, skript, scener og områder kommer over, med triggere og handlinger

| I sikkerhetskopien | I HotLoop |
|---|---|
| `automations.yaml` | En regel, id `ha_<id>`, beskrivelse som starter med "Imported from Home Assistant" |
| `scripts.yaml` | Et skript med samme id |
| `scenes.yaml` | Et skript, `scene_<name>`, som setter hver entitet til det scenen tok opp. En regel som slår på scenen kaller det |
| Områderegister | Et område i utstyrstreet, og enhetene Home Assistant hadde i det, plassert der |
| Entitets- og enhetsregistre | Samsvaret, og området en handling «slå av kjøkkenlysene» utvides til |

Triggere som kommer over:

* Tilstand, med `from`, `to` og `for`.
* En tilstandstrigger på et attributt (`attribute`, med `from` og `to`).
* Numerisk tilstand, med én grense, som en kryssing.
* Klokkeslett og tidsmønster (timer og minutter).
* Sol, med en forskyvning.
* En person som ankommer eller forlater en sone.
* Home Assistant som starter, et MQTT-emne og en webhook.

Betingelser som kommer over, er tilstand, numerisk tilstand, tid på døgnet og ukedag, og mal. `and`, `or` og `not` av dem kommer også over.

Handlinger som kommer over:

* Et tjenestekall på entities, eller på entitiene i et område av det domenet.
* Et kall gjennom `homeassistant.turn_on`, `turn_off` og `toggle`.
* `script.turn_on`, og å kalle et skript ved navn.
* `scene.turn_on`.
* Forsinkelse.
* En betingelse midt i en sekvens.
* `choose`, og `if`.
* `repeat` med et antall.
* `wait_template` med tidsavbruddet sitt.
* `stop`.

Kallet trenger en tjeneste som HotLoops entity av det domenet har.

## Navn og data er HotLoops, så hvert kall oversettes nøyaktig

Home Assistant og HotLoop staver noen tjenester og dataene deres ulikt. Hvert kall oversettes før det gjøres, nøyaktig:

* `cover.open_cover` er `cover.open`.
* `cover.set_cover_position` er `cover.set_position`.
* Ventiltjenestene følger samme mønster.
* Et lys' lysstyrke er HotLoops 0 til 100. Den kommer fra `brightness_pct` som den er, og fra `brightness` (0 til 255) skalert og avrundet.

Data HotLoops tjeneste ikke har noe felt for, avviser regelen, fordi det endrer hva lyset gjør. Eksempler er en farge, en fargetemperatur og en overgang. En scene er det ene stedet det utelates i stedet. Scenen setter fortsatt lysstyrken og av eller på. Planens `notes` sier hvilke farger den ikke setter.

## Områder havner på utstyrstreet

Hvert område i sikkerhetskopien blir et område på HotLoops utstyrstre. Enhetene Home Assistant hadde i det, plasseres der når de er i HotLoop. Hjem-pakken ([Hjem-pakken](/nb/iot/home-pack/)) bygger et dashbord for hvert. Et område HotLoop allerede har med det navnet, slås sammen med, ikke duplisert. En enhet noen allerede har plassert, eller som følger en enhet noen har plassert, blir der den er. Et område uten noe i ennå lages likevel, og planen sier det. Importer på nytt når enhetene er inne.

## Maler kommer over som uttrykk

HotLoop regner ut en betingelse eller en verdi skrevet som ett `{{ expression }}` når regelen kjører. Den bruker sitt eget uttrykksspråk. Importøren leser:

* `states('light.kitchen')` og `is_state('light.kitchen', 'on')`, med en liste over tilstander.
* `has_value(...)`, `state_attr(...)`, `is_state_attr(...)` og `states.light.kitchen.state`.
* `now()` med `.hour`, `.minute`, `.day`, `.month`, `.year`, `.weekday()` og `.isoweekday()`.
* `trigger.entity_id`, `trigger.to_state.state` og `trigger.from_state.state`.
* `and`, `or`, `not`, sammenligninger, `in`, `not in`, `is none`, aritmetikk, `~` og `x if y else z`.
* Filtrene `float` (med en standardverdi), `int`, `round`, `abs`, `lower`, `upper`, `string` og `length`.

Hver entity i en mal nevnes i klartekst. Planen kan da si hvilken HotLoop-entity hver ble til. En verdi i et tjenestekall som er en hel mal, regnes ut når steget kjører. Et eksempel er `brightness: "{{ states('sensor.lux') | int }}"`.

## Choose, if og repeat blir små skript

HotLoops sekvens kjører ovenfra og ned, så en gren lages av det den har. Betingelsene regnes ut én gang, ved steget, i den rekkefølgen Home Assistant regner dem ut. Hver gren blir et lite skript for seg, `<rule>_b1`, `<rule>_b2`. Steget kaller hvert og venter på det, og bare den valgte grenen får beskjed om å gå. En gren som endrer det en senere betingelse leser, kan ikke velge en andre gren. Skriptene lages sammen med regelen og bærer importens markør. Neste import erstatter dem sammen med alt annet.

En `repeat` med et antall skrives ut så mange ganger, opptil 20.

## Å ankomme og forlate en sone

Å ankomme en sone er at personens tilstand blir sonen. Å forlate den er at den endres fra den ([Presence and the Household](/nb/iot/presence/)). HotLoops person er i den minste sonen som rommer telefonen. En person som går inn i en sone inne i en annen, har derfor forlatt den største etter den lesingen. Planen sier det. En sone HotLoop ikke har ennå, får regelen til å vente.

## Det den ikke gjetter

Én ting HotLoop ikke kan si nøyaktig, avviser hele elementet, og planen navngir den. En regel som styrer utstyr, ville kjørt og gjort feil hvis den kom med halvparten av stegene. Den ville gjort det samme med en trigger som utløses av noe annet enn det den utløstes av. Det er verre enn å ikke komme.

Disse er `unsupported`, med årsaken i planen:

* En mal som ikke er ett uttrykk.
* En mal som bruker en funksjon, et filter eller en variabel utenfor listen ovenfor.
* En `condition` eller en `stop` (annet enn en som feiler kjøringen) inni en `choose` eller en `if`. Home Assistant avslutter hele kjøringen der, og en gren er et skript som bare ville avsluttet seg selv.
* `repeat` med `while`, `until` eller `for_each`.
* `repeat` med et malt `count`, et antall utenfor 1 til 20, eller `repeat.index`.
* `choose` eller `if` nøstet forbi skriptdybdegrensen.
* `parallel` og `wait_for_trigger`.
* En `wait_template` uten tidsavbrudd.
* En attributtrigger med holdetid.
* Enhets-, hendelses-, kalender- og maltriggere.
* Enhets- og label-mål.
* Hver nøkkel på en trigger eller betingelse som importøren ikke leser. En nøkkel som `weekday` endrer hva en trigger betyr.

Tre statuser til:

* **waiting**: den konverteres, men nevner en entity HotLoop ikke har ennå. Legg til enheten og importer på nytt.
* **exists**: HotLoop har en regel eller et skript med den id-en som en import ikke lagde. Den er din og forblir som den er.
* **ready**: nøyaktig, hver entity funnet. Å bekrefte lager den.

En regel kommer armert med mindre Home Assistant hadde den av. Noen få ting er annerledes uten å stoppe importen, og planen sier det i `notes`:

* En tilstandstrigger uten `attribute` følger tilstanden, ikke attributtene.
* En tidsplan kjører på minuttet.
* En webhook ligger på HotLoops `/api/webhook/<id>`.

## Beskyttede sikkerhetskopier åpnes med passordet du sender

En sikkerhetskopi tatt med passord er kryptert, og HotLoop leser den med det passordet. Den leser SecureTar versjon 1, 2 og 3, som er hver sikkerhetskopi Home Assistant har skrevet. Send passordet med filen. Dialogen har et felt for det, og over API-et er det `X-Backup-Password`-headeren. Passordet åpner filen og lagres ingen steder. Et feil passord avvises ved navn, før noe leses.

## Tillatelser: importen er en admins

Å lage en regel er `automations.write` og å lage et skript er `scripts.write`. Importen trenger begge, så den er en admins. Hver regel og hvert skript går inn gjennom de samme sjekkene som en person lagrer. Regelen kompileres først, og det den skriver, går gjennom skriveporten som enhver annen regel.

Planen holdes i 30 minutter, for personen som lastet den opp, og brukes én gang.
