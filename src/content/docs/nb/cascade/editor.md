---
title: "Cascade-editoren"
description: "Editoren er bygget inn i Cascade-binærfilen: mapper, lerret med kjør hit, kjøringer tegnet trinn for trinn, legitimasjon, prosjekter, brukere og revisjon."
---

Editoren er bakt inn i binærfilen, så det er ingenting annet å kjøre, og den henter ingenting fra noe sted. Åpne adressen serveren lytter på og logg inn. Det er en Astro-app med Svelte-øyer, bygget til statiske filer når imaget bygges. Den bruker de samme fargene og den samme skriften som alle andre HotLoop-skjermer, og følger systemet ditt, lyst eller mørkt, til du velger.

![Arbeidsflyter, i mapper](/synced/cascade/docs/screenshots/workflows.png)

Workflows bor i prosjekter. Et prosjekts workflows ligger i mapper som nøstes så dypt som anlegget ditt, fra område til linje til celle. En workflow flyttes mellom mapper fra sin egen rad.

![Lerretet, et trinn valgt og innstillingene ved siden av](/synced/cascade/docs/screenshots/editor.png)
![Det samme, i mørk modus](/synced/cascade/docs/screenshots/editor-dark.png)

Lerretet er der det alltid har vært. Dra fra en utgang til en inngang, flytt et steg, trykk `Ctrl+S` for å lagre og trykk `Delete` for å ta bort et steg. Run to here kjører det som er på skjermen, ulagret, fram til steget du valgte. Den viser hva steget ga ut som en tabell, som felt eller som JSON. Du kan feste den utgangen så steget slutter å kjøre mens du bygger de neste. Hvert felt tar et uttrykk og viser hva det blir med siste testkjøring. En lagring oppå en annens blir varslet, ikke fulgt.

![En mislykket kjøring, tegnet slik den gikk](/synced/cascade/docs/screenshots/run.png)

En kjøring tegnes med hvordan hvert steg gikk. Prøv den på nytt fra steget som feilet, fra et hvilket som helst steg, eller feilsøk den i editoren mot endringer. Stegene før det du kjører på nytt beholder det de gjorde, så en skriving som allerede har skjedd skjer ikke to ganger. En person kan etterpå legge igjen tommel opp eller ned, et notat og tagger på en kjøring. Kjøringslisten finner kjøringer ut fra dem.

![Kjøringer, med det folk har sagt om dem](/synced/cascade/docs/screenshots/executions.png)
![Innsikt for de siste sju dagene](/synced/cascade/docs/screenshots/insights.png)
![Roller](/synced/cascade/docs/screenshots/roles.png)
![Sladdingspolicyer](/synced/cascade/docs/screenshots/redaction.png)

Resten av styringsarbeidet ligger under Settings. Det omfatter roller og hvem som har dem, maskeringspolicyer (en workflow velger en i sine innstillinger, fra editoren), eksterne hemmelighetsleverandører, loggstrømming, og pålogging og SCIM. En eier eller administrator endrer dem. Alle andre leser det de har lov til og blir aldri tilbudt en knapp serveren ville avvist, og serveren avviser den likevel.

Fire skjermer ligger ved siden av workflowene. Legitimasjon lages, åpnes, endres, deles med andre prosjekter og slettes i sitt eget prosjekt. Et hemmelig felt skrives inn én gang, og skjermen sier bare at det er satt. Projects holder hvem som er med i hvert og som hva, og tjenestekontonøklene en varig integrasjon logger inn med. Kontoen din (adressen i toppfeltet) lager og tilbakekaller API-nøklene dine, som REST API-et og MCP-serveren logger inn med. Den endrer også passordet ditt. For eiere og administratorer har Settings de generelle innstillingene (andre faktor, feil-workflowen). Users lager personer, slår dem av og lar en eier slette en, hvis pålogginger og nøkler går mens workflowene blir. Revisjonsloggen leses, filtreres og sjekkes for manipulering der. Påloggingen er den samme editoren, på `/login`, og beholder enkel pålogging, katalogpålogging, passkeys og gjenopprettingskoder.

![Legitimasjon, der hemmeligheten aldri vises](/synced/cascade/docs/screenshots/credentials.png)
![Prosjekter, og hvem som er med i ett](/synced/cascade/docs/screenshots/projects.png)
![Revisjonsloggen, og sjekken av at den er intakt](/synced/cascade/docs/screenshots/audit.png)
![Kontoen din og API-nøklene dens](/synced/cascade/docs/screenshots/account.png)

For deg betyr dette at alt Cascade kan gjøre, kan du gjøre fra denne skjermen, på en anleggsmaskin uten internett, uten en linje curl.

Editoren snakker språket til den som står foran den. Velgeren i toppfeltet (og på påloggingssiden) lister hvert språk med sitt eget navn. Den husker valget i den nettleseren og starter på nettleserens språk første gang. Steg-titler og hjelpen deres, legitimasjonstyper, knappene, avvisningene serveren sender, datoer, tall og varigheter kommer alle på språket du valgte. Arabisk går fra høyre mot venstre, mens workflow-lerretet fortsatt tegnes fra venstre mot høyre, som for alle andre. Et språk tilbys bare når hvert ord i det er på plass. `web/src/i18n/check.mjs` feiler bygget når en linje, en plassholder eller en flertallsform mangler, og `web/scripts/i18n-scan.mjs` feiler det på tekst skrevet rett inn i en skjerm. Ordene bor i `web/src/i18n/locales/<language>/`. En Go-test sjekker hver steg-type eller avvisning serveren får, mot dem. En kjørings egen utdata, og alt et program et steg kalte sa, vises slik det ble registrert.

For deg betyr dette at operatørene dine leser skjermen på sitt eget språk, og at en ny skjerm ikke kan slippes med en linje engelsk ingen har oversatt.
