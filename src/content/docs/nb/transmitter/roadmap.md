---
title: "Veikart for Transmitter"
description: "Hva HotLoop Transmitter tilbyr i dag, versjon for versjon, fra den første publiseringsblokken til delta-rammer."
---

Hva HotLoop Transmitter tilbyr i dag, versjon for versjon.

## Levert i 1.3.0

* Tidsstempler på millisekundet, fra klokkens høyoppløselige tid. `bHighResTimestamp` går tilbake til hele sekunder.
* WSTRING-felt, sendt som UTF-8 i Variant og RawData (`AddWString`).
* En status per felt, slik at en Bad-verdi sendes som Bad (`SetStatus`).
* Flere DataSetMessages i én NetworkMessage, med Sizes-arrayen, slik at ett datagram kan bære mer enn én writer (`AddDataSet`).
* Data Delta Frames og KeepAlive-meldinger, for å kutte bytene i et stort sett jevnt datasett. Slås på med innstillingen `bDeltaFrames`.

## Levert i 1.2.0

* HotLoop Alarms (`alarms/`), et bibliotek som leser de aktive, ventende og kvitterte alarmene i CODESYS sin alarmbehandler inn i enkle variabler og utfører kvitteringen HotLoop skriver tilbake. Det kjørte på den ekte 4.22.0.0-runtimen, og alarmlisten i HotLoop leste det.

## Levert i 1.1.0

* Tidsstempler i DataSetMessage og NetworkMessage fra PLS-ens sanntidsklokke, på som standard; `bTimestamp` slår dem av.
* Biblioteket som CODESYS `.package`, installert gjennom CODESYS Installer.

## Levert i 1.0.0

* Én publisher-blokk, `FB_HLTX_Publisher`: én NetworkMessage per publiseringsintervall, én DataSetMessage, en Data Key Frame, UADP over UDP, fra Structured Text over SysSocket.
* Feltkodingene Variant og RawData.
* Feltene BOOL, SINT, USINT, INT, UINT, DINT, UDINT, LINT, ULINT, REAL, LREAL, STRING og TIME, og matriser av alle unntatt STRING, i begge kodinger.
* Unicast- og multicast-mål, publisher id, writer group id, dataset writer id, publiseringsintervall, gruppeversjon og konfigurasjonsversjon, alle satt som innganger på blokken.
* En ikke-blokkerende sending, begrenset kostnad per kall, tellere for sendt, avvist og hoppet over, og en feiltilstand som aldri får applikasjonen til å feile.

## Neste

- **ARM64-CODESYS-kjøretiden.** Transmitter kommer til å kjøre som en app på en CODESYS Control for Linux ARM64-kjøretid, lastet ned fra IDE-en til en arm64-enhet.
- **Flere CODESYS-kjøretider og CPU-er.** Publisereren kommer til å kjøre på flere CODESYS-kjøretider og prosessorfamilier, ved siden av Control for Linux SL 4.22.0.0-kjøretiden den kjører på i dag.
- **Big-endian-CPU-er.** Transmitter kommer til å publisere riktige verdier fra big-endian-prosessorer.
- **Multicast over et anleggsnett.** Publisereren kommer til å sende til en multicast-gruppe som mottakere på andre verter og andre segmenter leser.
- **Kundens egen node.** Transmitter kommer til å kjøre på en kundes PLS-node og publisere verdiene fra det anlegget til HotLoop.
