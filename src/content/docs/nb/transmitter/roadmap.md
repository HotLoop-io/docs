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
