---
title: "Alarmer fra en CODESYS-PLS"
description: "Se en CODESYS-PLS sine egne alarmer i alarmlisten til HotLoop. Kvitter en i HotLoop, så får alarmbehandleren i PLS-en beskjed."
---

:::note[Dekker også det som kommer]
Denne siden tar også med noen ting som er nyere enn HotLoop core 4.33.1, den siste utgivelsen. Deler av dette finnes kanskje ikke i det du har installert. [Utgivelsesnotatene](/nb/releases/) viser hva som har flyttet seg.
:::

CODESYS-PLS-en din vet allerede hvilke alarmer som er aktive og hvilke som venter på kvittering. HotLoop legger dem i alarmlisten sin ved siden av alle andre alarmer, så operatørene jobber fra én liste. En kvittering i HotLoop går tilbake til alarmbehandleren i PLS-en. En CODESYS-enhet leser alarmene til PLS-en fra det øyeblikket den er koblet til, så du trenger ikke slå på noe. En PLS uten alarmer blir latt i fred.

Et CODESYS-prosjekt kan ha en alarmkonfigurasjon: grupper, klasser og alarmer som overvåker en variabel. Alarmbehandleren holder aktive alarmer, alarmer som venter på kvittering, og alarmer som er kvittert mens betingelsen holder.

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

Legg den globale variabellisten til i Symbol Configuration, som alle variabler HotLoop leser. Blokken er en klient av alarmbehandleren og leser alarmbehandlerens egne grensesnitt. Ingen generert kode er involvert, og det trengs ikke noe OPC UA-bibliotek for alarmkoblinger. Den kopierer de aktive alarmene til en tabell med vanlige variabler (`aAlarms`, 64 rader). OPC UA-serveren i kjøretiden eksporterer den tabellen som alle andre.

HotLoop finner blokken på det den inneholder, en variabel `aAlarms` og en variabel `udiAckRequest` i ett objekt. Den ser under de globale variabellistene og programmene i applikasjonen. I et stort prosjekt kan du navngi blokken i et enhetsalternativ, så søket ikke kjører:

```json
{ "alarmSymbol": "GVL_HLAL.Alarms" }
```

## HotLoop lager en alarm for hver og sender kvitteringen din tilbake

Én gang i sekundet ber alarmsynkroniseringen hver CODESYS-enhet om tabellen sin. Driveren leser den bare når PLS-en melder en endring (`udiChanges`). Så en rolig PLS koster to variabler. HotLoop lager en egen alarm første gang den ser hver enkelt. Den har betingelsen `plc`, står i listen sammen med de andre, og settes på vent og varsles som enhver. Navnet kommer fra meldingen til alarmbehandleren. Når prosjektet ikke gir noen, kommer navnet fra gruppen og alarmnummeret.

| PLS-ens alarmbehandler sier | HotLoop viser |
|---|---|
| Aktiv (2) | aktiv, ikke kvittert |
| Aktiv og kvittert (4) | aktiv, kvittert |
| Venter på bekreftelse (3), eller inaktiv og ikke kvittert (5) | tilbake til normal, venter på å bli kvittert, enten den ble kvittert mens den var aktiv eller ikke |
| ikke i tabellen | normal |

En kvittering i HotLoop skrives til kommandovariablene i blokken. Den kan komme fra alarmlisten, en varselknapp eller MCP-verktøyet. Blokken utfører den gjennom alarmbehandleren. Den kaller `SetAcknowledge` på alarmen, funnet med det interne nummeret. En bekreftelse eller kvittering gjort i PLS-en kommer som tilstanden over. En WebVisu-alarmtabell er ett sted det skjer. HotLoop registrerer den som kvittert av `plc`.

Kvitteringen er operatørens, så den går ikke gjennom Safe writes. Den krever rett til å kvittere alarmer, og at kommandovariablene i blokken er eksportert for lesing og skriving i Symbol Configuration. Ellers avviser kjøretiden skrivingen, og HotLoop logger hvorfor.

Alarmklassen avgjør hvilke tilstander som finnes. En klasse som ikke kvitterer noe, setter en alarm tilbake til normal i det øyeblikket betingelsen går bort. Det er standarden for en klasse laget for hånd, så PLS-en har ingenting å kvittere. En klasse med en kvitteringsmetode (`ACK_REP_ACK`) gir tilstandene over.

## Tidsstempler i en hvilken som helst enhet kommer fram som riktig tid

Alarmbehandleren stempler med en CODESYS-TIMESTAMP, og hjelpen gir ingen enhet. Det er samme slags tall som systemtiden. En 4.22-kjøretid stempler i steg på 100 nanosekunder siden 1601, slik en Windows-filtid gjør. HotLoop leser enheten fra størrelsen på tallet. Så sekunder, millisekunder, mikrosekunder og nanosekunder siden 1970 leses også.

## Det det har kjørt mot

En ekte CODESYS Control for Linux SL 4.22.0.0-kjøretid kjørte to digitale alarmer i en klasse med metoden `ACK_REP_ACK`. HotLoop Alarms-biblioteket var installert slik en kunde har det. Den første alarmen gikk hele veien. HotLoop løftet den da variabelen utløste, og en kvittering i HotLoop leste tilbake som aktiv og kvittert i tabellen til PLS-en. Etter tilbakestillingen viste HotLoop at den ventet på bekreftelse. En bekreftelse i HotLoop tømte tabellen til PLS-en mens HotLoop viste normal. Den andre alarmen gikk i motsatt rekkefølge.
