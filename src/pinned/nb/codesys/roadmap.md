---
title: "Veikart for HotLoop for CODESYS"
description: "Se hva HotLoop for CODESYS leverer i dag, fra chartet og provisioneren til kjøringer på bare metal, og hva som kommer neste."
sidebar:
  label: "Veikart"
---

Her er det HotLoop for CODESYS leverer i dag og det som kommer neste, så du kan planlegge installasjonen din. [Slik står det til](/nb/codesys/where-it-stands/) har beviset.

## Levert i dag: det du kan installere nå

- Et chart rundt HotLoop Edge med standardverdier for en kjøretid på en node: SQLite, én replika, toleranser som beholder begge podene ved tapt kontrollplan.
- En provisioner som bruker en profil og holder den riktig, med en revisjon som beskytter det en person har endret.
- En profil som bærer en liste over enheter med en hvilken som helst protokoll HotLoop snakker, slik at en lytter kommer tilbake konfigurert uten behov for en PLS.
- Enheten, taggene, alarmen og skjermbildet laget uten håndgrep, mot en CODESYS Control for Linux SL 4.22.0.0-kjøretid i en container.
- Gjenoppretting etter omstart av kjøretiden uten inngrep, på omtrent 88 sekunder.
- En signert innlogging fra EmberCORE-dashbordet, med avvisningene.
- HotLoop {{codesysNeeds}}, utgivelsen chartet pakker inn.
- Chartet publisert på `{{codesysChartRepo}}`, med {{codesys}} som det nyeste.
- Provisioner-imaget offentlig, så det kan hentes uten innlogging, 0.3.3.
- Et multiarkitektur-provisioner-image, amd64 og arm64, fra 0.3.3 og chart 0.3.8.
- To OPC UA PubSub-lyttere på én UDP-port, med HotLoop 4.22.0 og chart 0.3.7.
- [Utgivelsesnotater](/nb/releases/codesys-0-3-10/) for hvert chart, 0.3.0 til 0.3.10.
- Kjørt på bare metal (2026-11-17), inkludert en installasjon fra den ekte App Store-siden slik ansatte gjør den, k3s v1.35.7, en node som faktisk mister forbindelsen til kontrollplanet mens podene beholdes, en nedlasting fra CODESYS IDE mens kjøretiden forblir oppe, en kjøretid på vertens eget nettverk ved siden av HotLoop-poden på én node, og en kjøretid med brukeradministrasjon på og et sertifikatsikret OPC UA-endepunkt.

## Neste: mer enn én skjerm per profil

- **Flere skjermer i én profil.** En profil vil kunne bære flere skjermer, hver laget uten noe håndtrinn.
