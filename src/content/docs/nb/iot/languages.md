---
title: "Språk i nettgrensesnittet"
description: "Nettgrensesnittet på engelsk og tretten språk til, med arabisk satt fra høyre mot venstre, valgt i toppfeltet eller på innloggingskortet."
---

En operatør som leser skjermen på sitt eget språk, gjør færre feil ved panelet. Nettgrensesnittet til HotLoop IoT, Edge og Gateway kommer på engelsk og 13 språk til. HotLoop for CODESYS kjører Edge-grensesnittet, så det gjør det også. Språkene er:

* Spansk (es), fransk (fr), italiensk (it) og tysk (de).
* Norsk bokmål (nb), bulgarsk (bg), gresk (el) og koreansk (ko).
* Japansk (ja), vietnamesisk (vi), hindi (hi) og forenklet kinesisk (zh-Hans).
* Arabisk (ar), lagt ut fra høyre mot venstre.

Velg ett i språkboksen i toppfeltet, eller på innloggingskortet. Valget huskes i denne nettleseren. Er ikke noe valgt, bruker siden det første av nettleserens språk som HotLoop har, og engelsk hvis ingen passer. Et språk står i valglisten bare når filen er komplett.

Språket setter mer enn ordene:

* Hvert ord på hver skjerm.
* Rekkefølgen og tegnene i tall, som desimalkomma på tysk, fransk og spansk.
* Datoer og klokkeslett, på 24-timersklokke.
* Flertallsformer. Arabisk har seks.
* Sidens retning.

Produkt- og protokollnavn (HotLoop, Modbus, OPC UA, MQTT, Sparkplug, CODESYS, UniFi) står som de er skrevet. Verdier fra anlegget vises som de er. Det gjelder tagnavn, enhetsnavn, alarmmeldinger noen har skrevet og feiltekst sendt tilbake av serveren.

## Hver skjerm er komplett på hvert språk i velgeren

* Hver skjerm tegnes fra én melding per setning. Et språk er aldri en halv side med egne ord og en halv på engelsk. Det vises i velgeren bare når hver skjerm er komplett.
* Flertall følger Unicode CLDR-reglene for hvert språk. «1 enhet», «2 enheter» og arabisks seks former leses alle slik en morsmålsbruker forventer.
* Tall og datoer kommer fra nettleserens egen formatering for språket du valgte. En tysk leser ser 1.234,5 og en amerikansk leser ser 1,234.5.
* Å bytte språk tegner hver skjerm på nytt på én gang, uten omlasting, mens engelsk lastes med siden. Hvert annet språk hentes bare når noen velger det. Et anlegg som kjører på ett språk, laster aldri ned de tolv andre.
* Oppsettet snur seg selv for arabisk. Marger, justering og avstand snur alle med språket.

En nettlesertest i den fulle testpakken beviser det på den ekte siden. Den åpner HotLoop på hvert språk i skrivebordsbredde og telefonbredde og går gjennom hver skjerm. Den sjekker disse tingene:

* Retningen er riktig.
* Ingenting ruller sideveis.
* Ingen melding vises som en plassholder.
* Tall leses språkets måte.
* Valget overlever en omlasting.

## Servertekst, dokumentasjon og chart-verdier beholder sine egne ord

* Tekst serveren sender: feilmeldinger fra API-et, varslings- og alarmmeldinger, og CLI-en. Grensesnittet viser dem slik de kommer.
* Dokumentasjonen, navnene til OPC UA-serveren, MQTT-brokeren og Helm-chartets verdier.
