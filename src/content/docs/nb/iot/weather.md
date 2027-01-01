---
title: "Vær og værstasjon"
description: "En værstasjon på taket som én entitet, med duggpunkt, varmeindeks og vindkjøling regnet ut på boksen, uten skytjeneste."
---

En værstasjon på taket av anlegget vises som én ting på skjermen. HotLoop ringer ingen for å finne ut at det regner, fordi stasjonen sier det. En Ecowitt eller en Tempest rapporterer over MQTT. En Davis eller en Vaisala rapporterer over Modbus, og alt annet rapporterer over OPC UA. En avlesning fra noen av dem er allerede en tag. En weather-entity er taggene til én stasjon, hver i sin rolle. Rollene er temperatur, fuktighet, trykk, vind, regn og sollys.

Ingen værtjeneste, ingen API-nøkkel, ingen internettforbindelse. Et anlegg der opplinken døde for tre uker siden, viser fortsatt temperaturen på sitt eget tak. For hvor solen står, se [solen](/nb/iot/sun/). HotLoop regner det ut fra anleggets breddegrad og lengdegrad, så den trenger ingen stasjon i det hele tatt.

## Bygg en stasjon ved å navngi taggene

En admin bygger en weather-entity slik en motor bygges (se [Entities](/nb/iot/entities/#sammensatt-utstyr)): ved å navngi taggene. På Entities-skjermen velger du New equipment, så Weather. Eller bruk API-et:

```json
POST /api/entities
{
  "domain": "weather",
  "name": "Roof station",
  "bindings": [
    {"role": "temperature", "device_id": "roof", "tag_name": "Temp"},
    {"role": "humidity",    "device_id": "roof", "tag_name": "Humidity"},
    {"role": "wind_speed",  "device_id": "roof", "tag_name": "Wind"},
    {"role": "wind_bearing","device_id": "roof", "tag_name": "Bearing"}
  ]
}
```

Bare `temperature` er påkrevd. En stasjon uten regnmåler har ingen `rain_rate` og viser ingen regnrad. Hver rolle tar en tall-tag, og ingen av dem skrives. En stasjon leses og styres aldri, så ingen tag trenger å armeres og entityen tar ingen tjeneste.

| Rolle | <span class="sr-only">Detaljer</span> | Attributt den lager |
|---|---|---|
| `temperature` | påkrevd, tilstanden | `unit_of_measurement` |
| `humidity` | relativ fuktighet, i prosent | `humidity` |
| `pressure` | lufttrykk, i taggens enhet | `pressure` |
| `wind_speed` | gjennomsnittlig vind | `wind_speed` |
| `wind_gust` | sterkeste nylige vindkast | `wind_gust` |
| `wind_bearing` | hvor vinden kommer fra, 0 til 360 grader | `wind_bearing` |
| `rain_rate` | hvor hardt det regner nå | `rain_rate` |
| `rain_today` | regn siden midnatt | `rain_today` |
| `solar_radiation` | sollys på sensoren, vanligvis i W/m² | `solar_radiation` |
| `uv_index` | UV-indeksen | `uv_index` |

Hvert attributt har også `<name>_unit` med enheten til taggen sin. En skjerm trenger aldri å gjette om trykket er i hPa eller inHg.

## Duggpunkt, varmeindeks og vindavkjøling regnes ut på boksen

En stasjon sender sjelden tre verdier, så HotLoop regner dem ut fra sine egne avlesninger:

| Attributt | Fra | Hvordan |
|---|---|---|
| `dew_point` | temperatur, fuktighet | Magnus-formelen (Sonntag 1990), holdt mot de psykrometriske tabellene fra 0 til 30 °C |
| `heat_index` | temperatur, fuktighet | Rothfusz-regresjonen til National Weather Service med de to publiserte justeringene. Den finnes bare fra 80 °F (26,7 °C) og opp, fordi det er der NWS slutter å bruke den |
| `wind_chill` | temperatur, vindhastighet | NWS-indeksen fra 2001. Den finnes bare ved 50 °F (10 °C) eller lavere med vind over 3 mph, området den ble tilpasset |

De kommer tilbake i temperaturens egen enhet. En stasjon i grader Fahrenheit får et duggpunkt i grader Fahrenheit. HotLoop konverterer disse enhetene, og den leser dem fra taggens enhet:

* Temperatur: °C, °F og K.
* Vind: m/s, km/h, mph, knop og ft/s.

En temperatur-tag uten enhet konverteres ikke ved å gjette. Entityens egen `unit_of_measurement` kan si hva den er, og uten noen av dem regnes ingenting ut fra den.

En manglende varmeindeks eller vindavkjøling er ikke en feil:

* Under 80 °F finnes ingen varmeindeks.
* I stille eller varm luft finnes ingen vindavkjøling.

Kortet har ingen rad for noen av dem.

## En manglende avlesning vises aldri som null

En weather-entity er aldri optimistisk, og den fyller aldri et hull med et tall:

* En sensor som ikke er bundet, er ikke en rad.
* En bundet sensor som ikke kan leses akkurat nå, navngis i `unavailable` og utelates fra attributtene. Taggen kan være dårlig, enheten kan være nede, eller ingenting har kommet ennå. Kortet sier **Unavailable** der tallet ville stått.
* En avlesning som ikke kan være en måling, behandles på samme måte. En fuktighet over 105 prosent er en. Det er også en retning utenfor 0 til 360 grader og en negativ nedbør eller vindhastighet.
* En fuktighet på 101 eller 102, som en sensor i tåke leser, vises som 100. En pyranometers lille negative avlesning om natten vises som 0.
* En verdi regnet ut fra en avlesning som er utilgjengelig, er utilgjengelig også, og den navngis. Ingen fuktighet betyr ingen `dew_point` og ingen `heat_index`.
* Hvis temperaturen ikke kan leses, er tilstanden `unknown`. Den er `unavailable` når enheten er nede. Resten av kortet viser fortsatt hva de andre sensorene sier.

## Én flis viser hver avlesning stasjonen gir

En værstasjon er én flis på Entities-skjermen. Den viser temperaturen med stor skrift, så en rad for hver avlesning i en fast rekkefølge:

* Fuktighet.
* Trykk.
* Vind og vindretning.
* Vindkast.
* Regnrate og regn i dag.
* Sollys og UV-indeks.
* Duggpunkt, varmeindeks og vindavkjøling.

Temperaturen har den vanlige trendlinja. Kortet leses på hvert språk brukergrensesnittet har, og det legges ut fra høyre mot venstre på arabisk.

## Agenter leser og bygger en stasjon gjennom fem MCP-verktøy

Agenter bruker verktøyene hver entity har, pluss ett som lister hva en stasjon tar:

| Verktøy | Gjør |
|---|---|
| `list_composite_entities` | Leser hva `create_entity` kan lage, hvert domene med rollene sine, hvilke som er påkrevd og hvilke en tjeneste skriver. Vær har ti roller, én påkrevd, og ingen tjenester |
| `create_entity` | Bygger en stasjon fra tagger, som `POST /api/entities`. Den trenger en begrunnelse og MCP-skrivebryteren som alle endringer |
| `get_states` | Leser én: tilstanden er temperaturen, og teksten en modell leser lister alle attributtene ved siden av, `unavailable` inkludert |
| `list_entities` | Finner stasjoner med `domain: weather` |
| `delete_entity` | Fjerner én |

`call_service` på en weather-entity avvises, fordi den ikke tar noen tjeneste.

## Hva du får fra en værstasjon

* **Din egen stasjons målinger.** Vær er det stasjonen din måler, uten en prognosetjeneste imellom.
* **Historikken er taggens.** Trendlinja på flisen er temperatur-taggens. Hver annen tag ligger i historian som alle andre.
* **Stasjonen kommer først som tagger.** Legg til enheten (MQTT, Modbus eller OPC UA) og bind deretter taggene.
