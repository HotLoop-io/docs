---
title: "Alarmer fra en CODESYS-PLS"
description: "Se en CODESYS-PLS sine egne alarmer i alarmlisten til HotLoop. Kvitter en i HotLoop, så får alarmbehandleren i PLS-en beskjed."
---

:::note[Dekker også det som kommer]
Noe av denne siden er nyere enn HotLoop core 4.33.1, så [utgivelsesnotatene](/nb/releases/) sier hva installasjonen din inneholder.
:::

CODESYS-PLS-en din vet allerede hvilke alarmer som er aktive og hvilke som venter på kvittering. HotLoop legger dem i alarmlisten sin ved siden av alle andre alarmer, så operatørene jobber fra én liste. En kvittering i HotLoop går tilbake til alarmbehandleren i PLS-en. En CODESYS-enhet leser alarmene til PLS-en fra det øyeblikket den er koblet til, så du trenger ikke slå på noe. En PLS uten alarmer blir latt i fred.

Et CODESYS-prosjekt kan ha en Alarm Configuration: alarmgrupper og -klasser, og alarmer som overvåker en variabel. PLS-ens alarmbehandler holder de aktive alarmene. Den holder de som venter på kvittering. Den holder de som ble kvittert mens tilstanden fortsatt gjelder. HotLoop viser dem i alarmlisten sin. En kvittering gjort i HotLoop går tilbake til PLS-ens alarmbehandler. Ingenting slås på. En CODESYS-enhet leser PLS-ens alarmer fra det øyeblikket den er tilkoblet. En PLS som ikke har noen å gi, lades i fred.

## Én blokk i prosjektet, så når alarmene i PLS-en fram til HotLoop

Prosjektet trenger HotLoop Alarms-biblioteket (`hotloop-transmitter/alarms`, installert i CODESYS sitt bibliotekslager). Det trenger også én blokk fra det:

```iecst
// a global variable list, with the symbol attributes already in the library's block
VAR_GLOBAL
    {attribute 'symbol' := 'readwrite'}
    Alarms : HLAL.FB_HLAL_Alarms;
END_VAR

// PLC_PRG, once per cycle
GVL_HLAL.Alarms(bEnable := TRUE);
```

Legg den globale variabellisten til Symbol Configuration, som enhver variabel HotLoop leser. Blokken er en klient av alarmbehandleren. Den leser alarmbehandlerens egne grensesnitt, så ingen generert kode er involvert. Intet OPC UA-alarmkoblingsbibliotek trengs. Den kopierer alarmbehandlerens aktive alarmer til en tabell av vanlige variabler (`aAlarms`, 64 rader). Kjøretidens OPC UA-server eksporterer den tabellen som enhver annen.

HotLoop finner blokken ut fra det den inneholder: en variabel `aAlarms` og en variabel `udiAckRequest` i samme objekt. Den ser under applikasjonens globale variabellister og programmer. Et enhetsvalg navngir den når et prosjekt er så stort at søket ikke bør kjøre:

```json
{ "alarmSymbol": "GVL_HLAL.Alarms" }
```

## HotLoop lager en alarm for hver og sender kvitteringen din tilbake

Én gang i sekundet ber alarmsynkroniseringen hver CODESYS-enhet om tabellen sin. Driveren leser tabellen bare når PLS-en sier at den har endret seg (`udiChanges`). Så en stille PLS koster to variabler. For hver alarm lager HotLoop en egen alarm første gang den ses. Den har betingelsen `plc`, listes sammen med de andre, og settes på vent og varsles som alle. Den får navn fra alarmbehandlerens melding. Når prosjektet ikke gir noen, får den navn fra gruppen og alarmnummeret.

| PLS-ens alarmbehandler sier | HotLoop viser |
|---|---|
| Aktiv (2) | aktiv, ikke kvittert |
| Aktiv og kvittert (4) | aktiv, kvittert |
| Venter på bekreftelse (3), eller inaktiv og ikke kvittert (5) | tilbake til normal, venter på å bli kvittert, enten den ble kvittert mens den var aktiv eller ikke |
| ikke i tabellen | normal |

En kvittering i HotLoop skrives til kommandovariablene i blokken. Den kan komme fra alarmlisten, en varselknapp eller MCP-verktøyet. Blokken utfører den gjennom alarmbehandleren. Den kaller `SetAcknowledge` på alarmen, funnet med det interne nummeret. En bekreftelse eller kvittering gjort i PLS-en kommer som tilstanden over. En WebVisu-alarmtabell er ett sted det skjer. HotLoop registrerer den som kvittert av `plc`.

Kvitteringen er operatørens, så den går ikke gjennom Safe writes. Den krever retten til å kvittere alarmer. Den krever også at blokkens kommandovariabler er eksportert for lesing og skriving i Symbol Configuration. Kjøretiden avviser skrivingen ellers, og HotLoop logger hvorfor.

Alarmklassen avgjør hvilke tilstander som finnes. En klasse som ikke kvitterer noe, setter en alarm tilbake til normal i det øyeblikket tilstanden forsvinner. Det er standarden for en klasse laget for hånd. Det er ingenting å kvittere i PLS-en. En klasse med en kvitteringsmetode (`ACK_REP_ACK` i testing) gir tilstandene ovenfor.

## Tidsstempler i en hvilken som helst enhet kommer fram som riktig tid

Alarmbehandleren stempler med en CODESYS TIMESTAMP. Hjelpen sier at det er samme slags tall som systemtiden, og den oppgir ingen enhet. En 4.22-runtime stempler i steg på 100 nanosekunder siden 1601, som en Windows-filtid. HotLoop leser enheten fra tallets størrelse. Så sekunder, millisekunder, mikrosekunder og nanosekunder siden 1970 leses også.

## Det det har kjørt mot

En ekte CODESYS Control for Linux SL 4.22.0.0-kjøretid kjørte to digitale alarmer. De ligger i en klasse med metoden `ACK_REP_ACK`. HotLoop Alarms-biblioteket var installert slik en kunde har det. Den første alarmen gikk hele veien. HotLoop løftet den da variabelen utløste. En kvittering i HotLoop leste tilbake som aktiv og kvittert i tabellen til PLS-en. Etter tilbakestillingen viste HotLoop at den ventet på bekreftelse. En bekreftelse i HotLoop tømte tabellen til PLS-en mens HotLoop viste normal. Den andre alarmen gikk i motsatt rekkefølge.
