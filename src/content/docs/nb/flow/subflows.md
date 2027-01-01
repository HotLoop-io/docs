---
title: "Subflyter: bygg en node, bruk den igjen"
description: "Pakk inn et sett noder i én gjenbrukbar node med egne egenskaper, og se hva en subflyt deler med flyten rundt seg."
---

Pakk inn et sett noder én gang og bruk dem igjen overalt, med hver instans satt opp for seg. Hver instans får sin egen kopi av malens noder, sin egen flytkontekst og sine egne løste egenskaper. Den samme malen viser `4.2 bar` i én instans og `4.2 kPa` i neste. Det er bekreftet fra ende til annen gjennom en ekte utrulling, ikke påstått i en enhetstest.

Ekspansjonen lager en **egen graf** i stedet for å skrive om de parsede flytene. Den ene designbeslutningen lar flytfilen være urørt, så rundturen som er identisk byte for byte, holder fortsatt. Den utvidede grafen er en vanlig graf. Planleggeren, Catch-rutingen, målingene og statushendelsene fungerer inne i en subflyt uten spesialtilfeller.

Nesting fungerer. En feil ingen fanger inne i en subflyt, går ut til Catch-noden på den kallende fanen. Ingen feil forsvinner. En konfigurasjonsnode som er deklarert i en mal, **deles** av alle instanser i stedet for å bli kopiert. En MQTT-megler i en subflyt betyr at forfatteren vil ha én tilkobling. Å kopiere den ville åpnet én tilkobling per instans mot noe som nesten helt sikkert teller dem.
