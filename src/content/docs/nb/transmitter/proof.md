---
title: "Bevis: fire uavhengige lesere er enige"
description: "Hvordan biblioteket ble bygd, kjørt og lest tilbake av fire uavhengige lesere, og det ene stedet der to av dem er uenige."
---

Denne siden dekker kjøringen av 1.0.0. Kjøringen av 1.1.0, med tidsstempler og `.package`, står i [utgivelsesnotatene for 1.1.0](/nb/releases/transmitter-1-1-0/). Biblioteket har siden kjørt på bare metal (2026-11-17).

## Den bygger rent: 0 feil, 0 advarsler

* Bibliotek: kompilerer med 0 feil og 0 advarsler i ScriptEngine i CODESYS 3.5.22.30 (SP22 Patch 3).
* Eksempelapplikasjonen bygger mot det installerte biblioteket med 0 feil og 0 advarsler, klar til nedlasting. Den har CODESYS Control for Linux SL-enheten som mål (4102, 0000 0005, 4.20.0.0).

## Den lastes og kjører på CODESYS Control for Linux SL 4.22.0.0

CODESYS Control for Linux SL 4.22.0.0 laster applikasjonen som boot-prosjekt. Den melder `Application started` og `CODESYS Control ready`. Den kjører i demomodus, fordi det ikke finnes noen runtime-lisens.

## Fire uavhengige lesere leser hver verdi direkte fra ledningen

Eksempelapplikasjonen har to publishere. Writer group 1 og dataset writer 1 bruker Variant-kodingen (1142 byte). Writer group 2 og dataset writer 2 bruker RawData-kodingen (1144 byte). Sytten felt hver: ett av hver type biblioteket støtter, en REAL-array med 250 elementer, en INT-array med 4 elementer og to tellere.

Fire uavhengige lesere leste det.

| Leser | Hva det er | Variant | RawData |
|---|---|---|---|
| En dekoder skrevet fra spesifikasjonen | skrevet kun fra OPC 10000-14 og 10000-6, og leser også de samme variablene fra kjøretidens OPC UA-server og sammenligner | hvert felt likt PLS-ens, ingen hull i sekvensnumrene for NetworkMessage og DataSetMessage over opptaket | det samme |
| En uavhengig OPC UA PubSub-stack | en subscriber med DataSet-metadata for de 17 feltene | alle 15 kontrollerte verdier er like, inkludert strengen, begge matrisene og TIME | de 11 numeriske skalarene er like. Den stacken leser ikke RawData-strenger av noen lengde eller RawData-matriser i det hele tatt |
| HotLoop cores UADP-subscriber | driveren i HotLoop core 4.19.4 og alle utgivelser etter den, kjørt mot en levende kjøretid og fortalt RawData-oppsettet i DataSet-typene sine | 21 verdier kontrollert like, inkludert strengen, TIME og element 0, 1, 124 og 249 av REAL-matrisen på 250 og alle fire i INT-matrisen, og begge tellerne økte mellom to lesinger med 3 sekunders mellomrom | de samme 21 verdiene og de samme to tellerne. 62 key frames mottatt, ingen avvist |
| En andre dekoder | UADP-dekoderen i vår egen mottakerkode, kjørt på 222 opptatte datagrammer med oppsettet for de 17 feltene | alle 111 meldinger dekodet, hver kontrollerte verdi riktig | alle 111 meldinger dekodet, hver kontrollerte verdi riktig, matrisene med Int32-lengden og utfyllingen |

## RawData-arrayer og strenger følger spesifikasjonsteksten

Dette biblioteket skriver et Int32-elementantall foran hver RawData-array. Det skriver en streng som en Int32-lengde, bytene og deretter null-utfylling opp til MaxStringLength. Det er det OPC Foundations referansestakk gjør. Det følger spesifikasjonsteksten: OPC 10000-14 7.2.4.5.11 («håndteres som en Structure-datatype», utfylling «til maksimal størrelse angitt av ArrayDimensions eller MaxStringLength») sammen med OPC 10000-6 5.2.5 («endimensjonale arrayer kodes som en sekvens av elementer, innledet av antall elementer kodet som en Int32-verdi»).

Subscriberen i HotLoop-kjernen og den andre dekoderen leser RawData-arrayene på denne måten, med lengde og utfylling. Begge dekoder RawData fra dette biblioteket.

En forskjell fra referansestakken: Den kaster en unntaksfeil når en streng er lengre enn MaxStringLength. Dette biblioteket kutter strengen ved en tegngrense, fordi en PLS-task ikke har noe sted å kaste unntaket til.

## Hva du bør sjekke på din egen kontroller

* Kjøringen var på CODESYS Control for Linux SL 4.22.0.0 på x86-64. Biblioteket er Structured Text, og håndteringen av byterekkefølge for et big endian-mål er skrevet. Sjekk den på din egen kontroller.
* Multicast: blokken setter TTL, loopback og sendegrensesnitt for en multicast-gruppe. Sjekk gruppen på ditt eget nettverk.
* Blokken teller sendefeil og venter lenger mellom forsøkene når nettverket forsvinner eller en adresse mangler. Programmet fortsetter å skanne.
* I demomodus stopper kjøretiden ved slutten av to-timersvinduet sitt, slik CODESYS sier at den gjør.
