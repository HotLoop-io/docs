---
title: "Hvor Flow står"
description: "Hva Flow kjører mot på ekte utstyr, og hvor det kom fra før det ble HotLoop Flow."
---

**Det kjører.** Den starter, serverer API-et og editoren, laster flyter fra volumet, flytter meldinger og kommer tilbake etter en omstart med flytene, legitimasjonen og konteksten sin. Charten ruller den ut i alle tre nettverksmodiene, og hele publiseringskjeden løses opp. Den kjører på et ekte fabrikkgulv.

**Bekreftet mot ekte infrastruktur**: Mosquitto, InfluxDB og PostgreSQL. InfluxDB-tagverdien kom ut av en ekte database som `press 01,west` med mellomrommet og kommaet intakt. Det er unnslippingsfeilen som ellers splitter opp en serie i det stille og koster noen en dag å finne.

**Cookies og multipart svarer slik Node-REDs egne biblioteker gjør**, fordi de ble sjekket mot dem, over hundre tilfeller, og svarene havnet i en golden-fil som testene spiller av gjennom ekte sockets. Det inkluderer de stygge: et UTF-8-filnavn kommer ut ødelagt nøyaktig slik Node-RED-stakken ødelegger det, og en cookie som heter `value` mister verdien sin i `msg.responseCookies`, akkurat som der. Å treffe feilene er poenget. En flyt som lener seg på en av dem, går i stykker den dagen den forsvinner.

**Kjørt på ekte maskinvare (2026-11-17):** S7- og EtherNet/IP-nodene, varige koblinger (lagre og send videre og diskskrivingene) og plugin-er, med fallgruvene og avvisningene deres og en signert plugin i en ekte klynge.

Hva Flow gjør videre står i <a href="/nb/flow/roadmap/">veikartet</a>.

## Før det het HotLoop Flow

Det het Emberwire, og `v0.1.0` ligger fortsatt der det var, på `ghcr.io/embernet-ai/emberwire:0.1.0`. `2.0.0` var den første utgivelsen under dette navnet og starter rent: `EMBERWIRE_*`-variablene, de to `emberwire-`-databasenodetypene, en WASM-modul bygd mot de gamle eksportene og 0.1.0-legitimasjonsfilen gjøres på nytt for 2.x. Siden 2.0.1 får en gammel legitimasjonsfil en tydelig melding som navngir filen, sier at Emberwire skrev den og ber deg skrive inn legitimasjonen på nytt.