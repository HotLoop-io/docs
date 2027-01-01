---
title: "Ta inn en arbeidsflyt og se hva som gjenstår"
description: "Importer en eksisterende arbeidsflyt til Cascade og les rapporten om hva som kommer med og hva som kommer avslått."
---

Ta med arbeidsflytene du allerede har bygget inn i Cascade, med en rapport over hva som kom med og hva som trenger deg.

Kjør dette for å konvertere en arbeidsflyt eksportert som JSON fra et annet verktøy:

```sh
hotloop-cascade workflows convert export.json -o workflow.yaml --report report.json
```

Den tar med det den er sikker på: stegene den kjenner og feltlesingene i innstillingene deres. Alt annet kommer avslått, og de opprinnelige innstillingene ligger i notatene. Rapporten lister hvert tilfelle og hvorfor. Den gjør aldri et JavaScript-uttrykk om til en gjetning om hva det mente. Den tar aldri med legitimasjon, for en eksport har ingen, så rapporten sier hvilken plass som trenger hvilken. Deretter legger `workflows import workflow.yaml` den inn.
