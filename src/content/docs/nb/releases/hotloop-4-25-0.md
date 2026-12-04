---
title: "Utgivelsesnotater: HotLoop core 4.25.0"
description: "Hva HotLoop core 4.25.0 gir deg, hva som endrer seg ved oppgradering og hva du bør lese før du rører et anlegg i drift."
sidebar:
  label: "4.25.0"
---

Et Ignition Perspective-prosjekt kommer over som Glass, med de samme skjermbildene, de samme faceplatene og de samme knappene, og knappene skriver. Sikkerhetsnivåer avgjør hvilken person som kan gjøre hvilken skriving på hvilket utstyr, og serveren håndhever det. Glass-paneler får trender, materiale i bevegelse, et alarmbanner, lyse og mørke temaer og ekte oppsett for telefon.

## Hva som er endret

- **Perspective-import.** Et Perspective-prosjekt fra en gateway-sikkerhetskopi eller en prosjekteksport kommer inn som Glass-paneler. Hver visning beholder oppsettet, komponentene, fargene, bindingene, faceplatene, popupene med parameterne sine, dockene, navigasjonen og rollesjekkene. Uttrykk og Python-hendelsesbehandlere kommer over slik de ble skrevet og kjører i siden slik serveren leser dem. Tagger som skjermbildene skriver, merkes som skrivbare, og importrapporten lister alt som ikke lot seg tilordne. Ingenting forkastes i stillhet. `POST /api/dashboards/import/perspective` og MCP-verktøyet `perspective_import` er en tørrkjøring med mindre noe annet er oppgitt.
- **Glass-panelkortet.** Et helt operatørskjermbilde i ett kort: bindinger som følger anlegget, knapper som skriver gjennom Safe writes, popuper som åpnes over skjermbildet med parameterne den som åpner dem gir, dock-er og navigasjon mellom paneler.
- **Panelelementer og oppsett.** En sparkline bundet til en tag, materiale som flyter langs en linje, et prioritert alarmbanner med kvittering, lyse og mørke paneltemaer, et oppsett tegnet for telefon, en telefon-faceplate, tabulære sifre for tall som endrer seg, og popuper som ruller når de er høyere enn skjermen.
- **Sikkerhetsnivåer.** Navngitte nivåer en person har, satt under Innstillinger, Brukere, og nivåer en tag krever for å kunne skrives. Serveren sjekker hver skriving, fra hvilket som helst skjermbilde, klient eller token, og avviser med `403` og nivåene som trengs. Administratorer møter alle nivåer, så ingen mister en skriving de hadde. Importen setter nivåene ut fra vaktene de gamle skjermbildene brukte.
- **Store anlegg åpner raskt.** Equipment entities tegner ett vindu med fliser om gangen og lar et søk falle til ro. I et anlegg med 11 840 tagger åpner Equipment entities og Tags hver innen 15 sekunder, der begge tidligere fikk tidsavbrudd.
- **OPC UA PubSub Security Key Service.** Nøkler roteres, og ingen taster dem inn. En Gateway eller en Edge svarer på `GetSecurityKeys` gjennom OPC UA-serveren sin, på som standard, og PubSub-utgiveren og -abonnenten følger den eller en annen leverandørs nøkkeltjeneste.
- **PubSub-arrays, -strukturer og -oppdagelse.** Utgiveren sender en array eller en struktur som ett felt, bygget av flere tagger. En abonnent ber en utgiver om metadata, endepunkter og writer-konfigurasjon, og utgiveren svarer, bevist mot .NET-stakken til OPC Foundation.
- **Skriving mot OPC UA-serveren.** En klient skriver en skrivbar tag gjennom OPC UA-serveren, gjennom Safe writes, med samme armering og samme revisjon som all annen skriving. Pålogging med X.509-sertifikat er på som standard i binærfilen og i chartene.
- **SNMP set og BACnet WriteProperty.** En armert tag skrives med en SNMP set eller en BACnet WriteProperty gjennom Safe writes, med BACnet-prioriteter og relinquish, bevist på en ekte agent og en ekte enhet.
- **Gjenopprett en sikkerhetskopi på en gateway som kjører.** En administrator gjenoppretter en navngitt sikkerhetskopi gjennom API-et eller MCP i én transaksjon. En sikkerhetskopi skjemaet ikke kan romme, eller en feil underveis, lar databasen stå som den var.
- **Tjenestebrytere i Innstillinger.** OPC UA-serveren, store and forward, brokeren og sikkerhetskopiene har hver sin bryter i innstillingsbildet, på alle fjorten språk.
- **UniFi.** HotLoop slår en switchport av og på igjen gjennom konsollen, for hvilken som helst port og for den nyeste ukjente enheten i et OT-nettverk. Overview viser nedlasting og opplasting for hver WAN. OT-overvåkingen kjenner porten en PLS først ble plassert på og slår alarm når kabelen dukker opp på en annen port eller en annen switch, bevist på en ekte UDM Pro.
- **Broker-Servicen blir på 1883.** Gateway- og Edge-chartene publiserer brokeren på 1883 og 8883 uansett hvilken port poden lytter på, så en pod på nodens nettverk ved siden av nodens egen broker holder alle klienter i klyngen i gang.

## Migreringer

- `0031_unifi_known_home`: hvor en overvåket UniFi-klient hører hjemme.
- `0032_security_levels`: `users.levels` og `tags.write_levels`.

Begge legger bare til. En tilbakerulling til 4.24.7 kjører på det nye skjemaet; den ble testet slik.

## API-endringer

- Nytt: `POST /api/dashboards/import/perspective`, `GET /api/panels`, `GET /api/panels/compile`, `GET /api/tags/kinds`, `POST /api/backup/{name}/restore`.
- Nytt felt: `securityLevels` på `POST /api/users` og `PUT /api/users/{username}`, og i påloggingssvaret og i `GET /api/auth/session`. En `PUT` som utelater det beholder personens nivåer.
- Nytt felt: `writeLevels` på en tag. En tag som lagres uten det beholder nivåene den har.
- Nytt avslag: en skriving til en tag der personen ikke har nivåene svarer `403` og navngir nivåene som trengs.
- Nytt MCP-verktøy: `perspective_import`.
- OPC UA: `GetSecurityKeys` på serveren, og skriving til skrivbare tagger.

## Oppgradere fra 4.24.7

En vanlig `helm upgrade`. De to migreringene kjører ved første oppstart. Ingen ny hemmelighet.

To standardverdier endres. X.509-pålogging på OPC UA-serveren er på (`opcuaServer.allowX509: true`), og et sertifikat logger bare inn som brukeren det er knyttet til. Broker-Servicen publiserer 1883 og 8883 ved navn, uansett hvilken port poden lytter på.
