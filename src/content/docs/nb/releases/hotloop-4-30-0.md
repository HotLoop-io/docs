---
title: "Utgivelsesnotater: HotLoop core 4.30.0"
description: "Hva HotLoop core 4.30.0 gir deg, hva som endrer seg ved oppgradering og hva du bør lese før du rører et anlegg i drift."
sidebar:
  label: "4.30.0"
---

Ta den gamle historikeren med deg, logg inn på Kafka slik et anlegg sin megler faktisk vil ha det, og snakk ordentlig med Ignitions MQTT Engine.

- **Importer en eldre historiker.** Settings, Import history, eller `POST /api/import/history`. Den leser Ignitions SQL-historikertabeller, InfluxDB line protocol og annotert CSV, innspilte verdier fra PI Web API, eksporter fra AVEVA Historian og PI, og hvilken som helst CSV, lang eller bred. Trenden fortsetter over skjøten, en rapport dekker året, og ingen holder den gamle serveren oppe for å slå opp noe. Tider uten sone leses i sonen du oppgir, fordi eksporten fra en gammel historiker nesten alltid er i lokal tid, og importen forteller deg første og siste måling så du kan sjekke dem mot den gamle trenden. Se docs/HISTORIAN-IMPORT.md.
- **Kafka som logger inn som et anleggs megler.** Kafka-historikermålet tar nå et klientsertifikat (gjensidig TLS), Kerberos med passord eller keytab, eller et OAuth-token, og skriver gjennom et skjemaregister med Avro, JSON Schema eller Protobuf. Hemmeligheter forsegles og leses aldri tilbake. En megler som avviser deg, vises som nede med sine egne ord. Se [Historikermål](/nb/iot/historian-targets/#kafka-api-hendelsesstrøm).
- **Edge-publisereren snakker MQTT Engine.** Typede metrikker med enheter og områder, en verts skriving går gjennom den samme skriveporten som all annen skriving, og rebirth erklæres. Jeg kjørte den mot MQTT Engine på Ignition, og det en vert ser, er det et menneske ser.
- **Tester som ikke trenger internett.** Protokollkatalogtesten leser et øyeblikksbilde servert lokalt og ikke 26 pakker fra hotloop.io, og loggbok-testen blar til den går tom.
- **Oppgradere fra 4.29.0.** En vanlig `helm upgrade`. Ingen migrering og ingen ny hemmelighet.
