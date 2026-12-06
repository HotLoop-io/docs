---
title: "Alarmer fra en CODESYS-PLS"
description: "Se en CODESYS-PLS sine egne alarmer i alarmlisten til HotLoop. Kvitter en i HotLoop, så får alarmbehandleren i PLS-en beskjed."
---

Et CODESYS-prosjekt kan ha en alarmkonfigurasjon: alarmgrupper og alarmklasser, og alarmer som overvåker en variabel. PLS-ens alarmbehandler holder de aktive alarmene. Den holder de som venter på å bli kvittert. Den holder de som ble kvittert mens betingelsen fortsatt gjelder. HotLoop viser dem i alarmlisten sin. En kvittering gjort i HotLoop går tilbake til PLS-ens alarmbehandler. Ingenting må slås på. En CODESYS-enhet leser PLS-ens alarmer fra den er tilkoblet. En PLS som ikke har noen å gi blir latt i fred.

## Hva PLS-en trenger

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

Legg den globale variabellisten til i symbolkonfigurasjonen, som enhver variabel HotLoop leser. Blokken er en klient av alarmbehandleren. Den leser alarmbehandlerens egne grensesnitt, så ingen generert kode er involvert. Intet OPC UA-alarmkoblingsbibliotek trengs. Den kopierer alarmbehandlerens aktive alarmer inn i en tabell med vanlige variabler (`aAlarms`, 64 rader). OPC UA-serveren i kjøretiden eksporterer den tabellen som alle andre.

HotLoop finner blokken på det den inneholder: en variabel `aAlarms` og en variabel `udiAckRequest` i samme objekt. Den ser under applikasjonens globale variabellister og programmer. Et enhetsalternativ navngir den når et prosjekt er så stort at søket ikke bør kjøre:

```json
{ "alarmSymbol": "GVL_HLAL.Alarms" }
```

## Hva HotLoop gjør med dem

Én gang i sekundet ber alarmsynkroniseringen hver CODESYS-enhet om tabellen sin. Driveren leser tabellen bare når PLS-en sier at den har endret seg (`udiChanges`). Så en rolig PLS koster to variabler. For hver alarm lager HotLoop en egen alarm første gang den ses. Den har betingelsen `plc`, listes sammen med de andre og kan utsettes og varsles som alle andre. Den navngis etter alarmbehandlerens melding. Når prosjektet ikke gir noen, navngis den etter gruppen og alarmnummeret.

| PLS-ens alarmbehandler sier | HotLoop viser |
|---|---|
| Aktiv (2) | aktiv, ikke kvittert |
| Aktiv og kvittert (4) | aktiv, kvittert |
| Venter på bekreftelse (3), eller inaktiv og ikke kvittert (5) | tilbake til normal, venter på å bli kvittert, enten den ble kvittert mens den var aktiv eller ikke |
| ikke i tabellen | normal |

En kvittering gjort i HotLoop skrives til blokkens kommandovariabler. Det gjelder alarmlisten, en varslingsknapp og MCP-verktøyet. Blokken utfører den gjennom alarmbehandleren: `SetAcknowledge` på alarmen, funnet via det interne nummeret. En kvittering eller bekreftelse gjort i PLS-en (en WebVisu-alarmtabell) kommer motsatt vei. Den kommer som tilstanden over, og HotLoop registrerer den som kvittert av `plc`.

Kvitteringen er operatørens, så den går ikke gjennom Safe writes. Den krever retten til å kvittere alarmer. Den krever også at blokkens kommandovariabler er eksportert for lesing og skriving i symbolkonfigurasjonen. Kjøretiden avviser skrivingen ellers, og HotLoop logger hvorfor.

Alarmklassen avgjør hvilke tilstander som finnes. En klasse som ikke kvitterer noe setter en alarm tilbake til normal i det betingelsen forsvinner. Det er standarden for en klasse laget for hånd. Det er ingenting å kvittere i PLS-en. En klasse med en kvitteringsmetode (`ACK_REP_ACK` i testing) gir tilstandene over.

## Tidspunkter

Alarmbehandleren tidsstempler med en CODESYS TIMESTAMP. Ifølge hjelpen er det samme type tall som systemtiden, og den oppgir ingen enhet. En 4.22-kjøretid stempler i trinn på 100 nanosekunder siden 1601, som en Windows-filtid. HotLoop leser enheten fra tallets størrelse. Så sekunder, millisekunder, mikrosekunder og nanosekunder siden 1970 leses også.

## Det det har kjørt mot

En ekte kjøretid CODESYS Control for Linux SL 4.22.0.0 med en alarmkonfigurasjon av to digitale alarmer. Den har en alarmklasse med metoden `ACK_REP_ACK`. HotLoop Alarms-biblioteket er installert slik en kunde har det. Den første alarmen gikk hele veien. HotLoop hevet den da variabelen utløste. En kvittering i HotLoop ble lest tilbake som aktiv og kvittert i PLS-ens tabell. Etter tilbakestillingen viste HotLoop den som ventende på bekreftelsen. En bekreftelse i HotLoop tømte PLS-ens tabell, og HotLoop viste normal. Den andre alarmen gikk i motsatt rekkefølge.
