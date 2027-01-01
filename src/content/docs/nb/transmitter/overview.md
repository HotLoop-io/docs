---
title: "HotLoop Transmitter: oversikt"
description: "Send PLS-verdier ut på nettet som OPC UA PubSub (UADP) med ett enkelt CODESYS-bibliotek i Structured Text. Uten andre biblioteker og uten konfigurator."
---

HotLoop Transmitter legger PLS-verdier ut på nettet som OPC UA PubSub, i tråd med del 14. Det er et bibliotek du slipper inn i CODESYS-prosjektet. Det er en transmitter i betydningen instrumentsløyfe: Det legger prosessverdien på ledningen slik at hva som helst kan lese den.

Det er skrevet i Structured Text over UDP fra `SysSocket`. Det trenger ikke noe annet bibliotek, ingen ekstra lisens og ingen konfigurator. Du legger til biblioteket og kaller én funksjonsblokk én gang per syklus. En UADP NetworkMessage går da ut i hvert publiseringsintervall, til en unicast-adresse eller en multicast-gruppe.

Noen få linjer Structured Text er nok til at en CODESYS-PLS mater alle OPC UA PubSub-abonnenter, HotLoop inkludert. Hver melding har et tidsstempel fra PLS-ens klokke, og `bTimestamp` slår det av.

## Den kjører inne i PLS-ens egen syklus, i Structured Text

Biblioteket kjører inne i PLS-ens egen syklus, i IEC 61131-3-runtimen, og prosjektet refererer til det. En CODESYS-runtime kjører Structured Text, og det er derfor biblioteket er skrevet i det. Testene og verktøyene rundt (opptaksverktøyet og verifikatoren) er skrevet i Go.

## Publiser de første verdiene dine i to steg

1. Installer `HotLoopTransmitter-1.3.0.library` fra Tools, Library Repository, Install, eller installer `HotLoopTransmitter-1.3.0.package` med CODESYS Installer. Legg den deretter til i prosjektets Library Manager. [Installasjonssiden](/nb/transmitter/install/) har nedlastingene og detaljene.
2. Deklarer en publisher, legg til variablene du vil publisere én gang ved oppstart, og kall den hver syklus:

```iecst
PROGRAM PLC_PRG
VAR
    pub : HLTX.FB_HLTX_Publisher;
    bInit : BOOL;
END_VAR

IF NOT bInit THEN
    bInit := TRUE;
    pub.sDestination := '239.0.0.22';        // a unicast host or a multicast group
    pub.uiPort := 4840;
    pub.uiPublisherId := 1;
    pub.uiWriterGroupId := 1;
    pub.uiDataSetWriterId := 1;
    pub.tPublishingInterval := T#100MS;
    pub.AddReal(ADR(GVL.rTemperature));
    pub.AddBool(ADR(GVL.bRunning));
    pub.AddArray(ADR(GVL.aValues), HLTX.E_HLTX_Type.REAL_T, 250);
END_IF
pub.bEnable := TRUE;
pub();
```

[API-siden](/nb/transmitter/api/) lister alle innganger, utganger og metoder. [Siden om dataformatet](/nb/transmitter/wire-format/) viser pakken byte for byte, med de delene av spesifikasjonen som definerer hver byte.

## Syklusen din beholder tiden sin

* Det blokkerer aldri. Socketen er ikke-blokkerende, og meldingen bygges i en fast buffer.
* Et kall koster ett meldingsbygg, og det betales bare i sykluser som sender. På en task på 20 ms med to publishere og tidsstempler på legger det i snitt til rundt 9,6 us per syklus. Syklusene som sender legger til 10 til 100 us, og den lengste syklusen i kjøringen var 81 us. En travel vert har strukket et enkelt sendt til millisekunder. [Tidssiden](/nb/transmitter/timing/) har de målte tallene og begrensningene deres.
* En socketfeil, en feil adresse eller en for stor feltliste setter aldri applikasjonen i feil. Blokken melder en `eState` og en `eError`, teller feilen, og programmet fortsetter å skanne.
* Hver melding får plass i én pakke, på høyst 1472 byte, så ingenting fragmenteres. En feltliste som ikke får plass, setter blokken i `ConfigError`, og ingenting sendes.

## Bevis: Den kjørte på CODESYS Control for Linux og på bare metal

Den kjørte på CODESYS Control for Linux SL 4.22.0.0 og på bare metal (2026-11-17). [Tidssiden](/nb/transmitter/timing/) og [bevissiden](/nb/transmitter/proof/) viser hva som ble kjørt og hva som ble lest tilbake.

Bruker du det på et anlegg? [Bruke HotLoop i en bedrift](/nb/business/) forklarer lisensiering og hvordan du når oss.

## Lisens

HotLoop Source License Agreement 1.0, som for alle HotLoop-produkter. Under HotLoop Source License Agreement 1.0 er det gratis å bruke og har tilgjengelig kildekode. Hver versjon går over til AGPL-3.0 eller nyere fire år etter utgivelsen. Seksjon 5 lar deg bygge biblioteket inn i dine egne PLS-prosjekter og levere eller selge det kompilerte resultatet, aldri selve biblioteket. [Lisenssiden](https://hotloop.io/license/) har teksten.
