---
title: "CODESYS-skjermimport"
description: "Eksporter en CODESYS-visualisering fra IDE-en og importer den som en HotLoop-skjerm på PLS-ens variabler, med elementer som ikke kunne plasseres først."
---

:::note[Dekker også det som kommer]
Denne siden tar også med noen ting som er nyere enn HotLoop core 4.33.1, den siste utgivelsen. Deler av dette finnes kanskje ikke i det du har installert. [Utgivelsesnotatene](/nb/releases/) viser hva som har flyttet seg.
:::

Operatørene dine kjenner allerede CODESYS-skjermbildet sitt, så det blir med. Eksporter det fra IDE-en og importer det i HotLoop. Det åpnes som et HotLoop-skjermbilde på variablene til samme PLS. Dette er veien bort fra WebVisu. PLS-en fortsetter å kjøre programmet sitt mens HotLoop leser det gjennom OPC UA-koblingen, og skjermbildet er HotLoops. HotLoop for CODESYS kjører Edge, så dette er også importen dens.

## Eksporter skjermbildet, importer filen og les hva den fant før noe lagres

Velg visualiseringen i prosjekttreet i CODESYS-IDE-en og bruk **Project, Export**. Det er den opprinnelige CODESYS-eksporten, en `.export`-fil. La **Export PLCopenXML** være, for den filen har ingen visualisering i seg. HotLoop sier fra hvis du velger den.

På Glass-skjermen velger du **Import**, velger `.export`-filen og velger **Read the file**. Den forteller deg:

* visualiseringen den fant (en fil med flere spør deg hvilken),
* hver tag skjermbildet leser som denne installasjonen ikke har. Variablene kommer som `plc/<GVL>.<variable>`, så tilordne enheten `plc` til HotLoop-enheten sin, så flytter hver tag seg på én gang. Du kan tilordne taggene én og én i stedet,
* **worth a look**: hvert element den ikke la på skjermbildet, med årsaken, før noe lagres.

Ingenting lagres før ingenting er i veien. Importen krever `dashboards.write`. En knapp eller et settpunkt på en tag som ikke er skrivbar, avvises, som i et bygg. Så skjermbildet har aldri en kontroll gaten ville avvist.

Gjennom API-et er det `POST /api/dashboards/import`. Send `codesys` (teksten i filen) i stedet for `file`, og `visualization` for å navngi én av flere:

```json
{"codesys": "<ExportFile>...", "visualization": "Overview", "dryRun": true,
 "remap": {"devices": {"plc": "line-3"}}}
```

Rapporten har de vanlige `problems`, `warnings` og `remapped`. Den legger til en `conversion` med `mapped` (hvert element og hva det ble til) og `unmapped` (hvert element og hvorfor ikke).

## Hvert element beholder plassen sin, og det meste av verktøykassen kommer over

| CODESYS-element | I HotLoop |
|---|---|
| Rektangel, avrundet rektangel, ellipse med tekst og en variabel (`Temperature: %2.1f C`) | en avlesning: variabelens tag, teksten foran som bildetekst, teksten bak som enhet, desimalene fra formatet |
| Det samme med tekst og uten variabel | en etikett |
| Lampe | en lampe, tent av variabelen og farget etter lampens egen farge (rødt er en feil, gult en advarsel, blått informasjon, alt annet en driftslampe). `NOT x` leser taggen motsatt vei |
| Måler, potensiometer | en avlesning av variabelen. En knapp som satte en verdi får også et settpunktkort med skalaen på skiven som grenser |
| Vippebryter, tippebryter, trykknapp | en lampe som viser tilstanden og et knappekort: på og av for en bryter, den ene verdien for et trykk |
| Polygon, polylinje og former uten tekst og uten variabel (rørene, tanken, rammene) | bildet bak symbolene, tegnet fra punktene og fargene deres |
| Gruppe | medlemmene, plassert fra gruppens hjørne |
| Et elements **Invisible**-variabel (`bInvisible`), eller gruppens | en `show`-regel på symbolet: det tegnes bare mens variabelen sier at elementet ville være synlig (`NOT x` snur det) |
| Et elements **Toggle color**-variabel | en `colors`-regel på symbolet: mens variabelen er på, males det i tonen nærmest elementets egen alarmfarge (rødt er `bad`, gult og oransje `warn`, blått `info`, grønt `ok`; et element uten egen alarmfarge er `bad`, siden CODESYS sin standard alarmramme er rød) |

Hvert element beholder pikselplassen sin. Siden er symbolkortet, tegnet som ett skalert bilde. Så skjermbildet beholder formen i alle størrelser og på en telefon.

## Det som ikke kommer over, står i importen, én linje hver

Ingenting faller stille bort. Importen lister hvert av disse med årsaken, så du vet nøyaktig hva du må plassere for hånd:

* **Elementer uten HotLoop-symbol** listes med årsaken, så du plasserer et HotLoop-kort for hvert. Det gjelder en kurve, en tabell, en glider, et bildeelement og resten av verktøykassen.
* **En variabel som er et uttrykk** (`Temp * 2`, `a AND b`, et array-element). HotLoop viser en tag, så legg til en tag for uttrykket og pek en avlesning på den.
* **En usynlig- eller fargeveksle-variabel på en form tegnet inn i bakgrunnsbildet** (et rør, en beholder, en ramme). Bildet er ett bilde, så formen blir stående tegnet og beholder fargen sin. Importen sier det med variabelen.
* **Enhver annen innstilling styrt av en PLS-verdi** listes. Det gjelder en fargevariabel for fyll, ramme eller tekst, en bevegelse, en blinking og en tekstliste. Symbolet tegnes som det var, og regelen rapporteres når variabelen er en enkel en.
* **En bezierkurve** tegnes som rette linjer mellom punktene sine. Et rotert element beholder plassen sin og tegnes urotert.
* **Sidestørrelsen**, som eksporten ikke har. Siden er like stor som det ytterste elementet, pluss en marg.
* **Tekst lengre enn 40 tegn** kuttes, og skiver kommer som tall.

Tekststilene, skriftene og fargene i CODESYS-stilen er HotLoops: Skjermbildet følger temaet til HotLoop.

## Slik leser den filen, så ingen skjerm importeres som komplett når den ikke er det

CODESYS dokumenterer at den opprinnelige eksporten finnes og er XML. Den dokumenterer ikke hva som står i filen. Leseren her følger det IDE-en selv skriver (CODESYS 3.5 SP22, Visualization 4.10). Hvert element lagrer innstillingene sine som en liste med nummererte medlemmer. Nummeret er CRC-32 av stien til medlemmet i beskrivelsen av elementet, for eksempel `m_StaticPosition.iX`.

Elementtrærne til IDE-en lister hver sti med id-en sin (`ITypeNode.CompletePath` og `CRCIdNumber`). Id-ene til to variabler kommer derfra: 2880254039 for usynlig-variabelen (`m_pStateVariables..State.bInvisible`) og 1999528970 for fargeveksle-variabelen (`m_pColorVariables..ToggleColor`). Den første er id-en der CODESYS-eksemplet Refrigerator lagrer `NOT Glob_Var.DoorOpen` for gruppen sin.

Leseren er kontrollert mot verdier lest fra IDE-ens egen eksport. CODESYS-eksemplet Refrigerator, dets Live_Visu, importeres med 23 av 27 elementer plassert. De 4 den rapporterer, er polygoner der gruppen skjules av dørvariabelen. De blir i bakgrunnsbildet, hver sagt i importen med årsaken. En innstilling som bærer en variabel og ikke leses, rapporteres som over, så et skjermbilde importeres aldri som komplett når det ikke er det.

## Sjekk avlesningene mot fabrikken og sett kontrollene der operatørene venter dem

Åpne skjermbildet og sjekk avlesningene mot fabrikken. Sett settpunkt- og knappekortene der operatørene dine venter dem. Et skjermbilde du bygde for hånd og et du importerte, er det samme herfra. Det eksporteres som en [skjermfil](/nb/iot/screen-file/) og versjoneres ved hver lagring. Det går til en annen installasjon på samme måte.

## Ta et TwinCAT .TcVIS-skjermbilde over på samme måte

En TwinCAT-`.TcVIS`-fil er den samme visualiseringen i objektarkiv-XML-en til IDE-en. Den har de samme elementtypene og de samme medlems-id-ene, så den går gjennom samme konverter. Den er kontrollert mot det ekte TwinCAT PackML-eksemplet (Beckhoff-USA-Community/PackML_PLC_Example, MIT), med de tre skjermbildene.

- Knapper: Hver enkel tilordning i inndatahandlingen til en knapp blir et knappekort som skriver den verdien til X. Eksempler er `X := 5`, `X := TRUE` og `X := E_PMLCommand.ePMLCommand_Start`. Bildeteksten kommer over som en etikett. En konfigurert Toggle-inngang blir til knappeparet på og av. Kode som er mer enn en tilordning (en betingelse, et kall, aritmetikk), rapporteres med teksten.
- Oppregninger: OMAC PackML-medlemmene (`E_PMLCommand`, `E_PMLUnitMode`) er kjent. Numrene kommer fra konfigurasjonen PackML_HMI_Example fra Beckhoff og deklarasjonen `E_PMLUnitMode` i SPT-Libraries. Enhver annen oppregning går i `enums` i importen (`{"E_Own.eOwn_Go": 7}`). Et medlem uten kjent nummer skrives med navnet sitt, og rapporten sier det.
- Uttrykk: Variabelen til en lampe og en usynlig-variabel kan sammenligne én tag med et tall, TRUE, FALSE eller et oppregningsmedlem. Operatorene er `=`, `<>`, `<`, `<=`, `>` og `>=`. De kan også bruke NOT, AND og OR, med parenteser. De blir en symbolregel. Se DASHBOARDS.md for `lit`-regelen til en lampe og `show`- og `colors`-reglene til et symbol, som kan kombinere regler med `all` og `any`. En sammenligning av to tagger, aritmetikk og kall rapporteres med den delen regelen ikke kan si.
- Rammer: En ramme viser en annen visualisering, så send de andre filene i prosjektet sammen med den første. I API-et er det `codesysRelated`. I dialogen velger du flere filer, og den første er skjermbildet. Visualiseringen til rammen plasseres i rammen. Hver inngang den tar, bindes til variabelen rammen fikk. Så `HMI` i V_Module blir `MAIN.VFFSDemo.Sealer.PackMLBaseModule_HMI`. En ramme der visualiseringen ikke er blant filene, rapporteres med navnet sitt.

PackML-settet (V_Main med V_Module og V_MachineModule) kartlegger 60 elementer, og ingen blir stående ukartlagt.
