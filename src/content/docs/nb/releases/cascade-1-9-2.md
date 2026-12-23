---
title: "Utgivelsesnotater: HotLoop Cascade 1.9.2"
description: "Hva HotLoop Cascade 1.9.2 inneholder, hva som endres ved oppgradering og hva du bør lese før du rører et anlegg i drift."
sidebar:
  label: "1.9.2"
---

## Hva dette er

1.9.2 fullfører privat KI for anlegget. En kundes Cascade-instans søker i sine egne dokumenter, husker en samtale og leser en tegning. Den svarer mens modellen fortsatt skriver, og den beviser at en endring virker før den går live. Alt kjører på en modell kunden eier, og hvert kall telles, budsjetteres og føres.

## Svar mens modellen fortsatt skriver

En chat-boble eller et talesvar som venter på det siste ordet, mister den som venter. Slå på **Stream** på en agent, så sender den hvert stykke tekst etter hvert som det skrives. Hvert verktøy som starter eller slutter, og hver godkjenning den trenger, går ut også. En webhook som svarer med `stream`, holder forespørselen åpen og sender dem videre som server-sent events, så de første ordene kommer i det første sekundet.

I en delt installasjon holder webhook-podene på innringerne mens workerne kjører rundene, så en live chat aldri står bak en køet massekjøring. Kjøringen lagres fortsatt etter hver ferdige runde. En omstart fortsetter fra den siste, og en innringer som legger på, etterlater en ferdig kjøring med en komplett oppføring.

## Vit at en endring virker før den går live

Et nytt prompt, en ny modell eller et nytt verktøy endrer hva en workflow svarer, og en eval forteller deg hvor mye. Ha et datasett ved siden av workflowen med en linje for hvert tilfelle: inndata, og hva et godt svar inneholder. **Evals: test a workflow** kjører workflowen én gang for hvert tilfelle og gir poeng til hvert svar. Kontrollene dekker eksakt treff, inneholder, et regulært uttrykk og et JSON Schema. De dekker også verktøykallene en agent gjorde, i rekkefølge, og en modells karakter mot rubrikken din.

Hver versjon viser poengsummen sin. Du kan gi poeng til en endring før du lagrer den, og datasett reiser i Git ved siden av workflowene sine. På en beskyttet instans holder en Git pull en endret workflow tilbake til eval-en når prosjektets poengsum.

## Søk i dine egne dokumenter med tilgangsfilteret på

Gjør manualer, prosedyrer og saker om til avsnitt med **Cut text into passages**. Legg til vektorer med **AI: turn text into vectors** og behold dem i din egen PostgreSQL med **AI: store passages and vectors**. Spør så med **AI: find passages for a question**. Hvert søk bærer med seg den som spør sine tilgangsgrupper, så en person bare ser avsnittene hen kan åpne. En reranker setter det beste avsnittet først. Skanninger og Office-filer konverteres til Markdown gjennom en docling-server du driver selv.

## Husk, se og hold deg innenfor budsjettet

En chat eller en agent med en samtalenøkkel fortsetter der den siste meldingen slapp. Utover rundene du velger foldes de eldste sammen til et sammendrag. Legg ved en tegning, et etikettbilde eller en PDF, så leser en visjonsmodell det.

Hvert kall er en rad med tokens og pris. Et prosjekts døgn- eller månedsbudsjett utløser en varsling ved den myke grensen. Ved den harde grensen stopper det kjøringen, eller parkerer den til perioden nullstilles. Når modellens server er nede eller varmer opp, svarer en reservelegitimasjon i stedet. **GPU: start, stop or wait for a deployment** henter opp en leid GPU for en kjøring og slår den av når ingen trenger den.

En chat eller en agent som må vente, venter i databasen og holder ingen worker. Det gjelder en samtale en annen kjøring holder og et budsjett som må nullstilles. En agent kan også be en person godkjenne et kall før en av dine egne workflows sender, betaler eller skriver.

## Folk forblir pålogget gjennom et databaseglipp

Når databasen glipper, svarer en pålogging "prøv igjen om et øyeblikk" med en 503 og en Retry-After, det samme svaret hver pålogget forespørsel allerede får. En nettleser eller en lastbalanserer venter og prøver igjen, en pålogget person forblir pålogget, og et feil passord er fortsatt en 401. Editoren sier det på ditt språk.

## Én profil for hver kunde

Hver kundeinstans får sitt eget namespace, sin egen database, sin egen nøkkel og sin pålogging gjennom Vord. En nettverkspolicy lar den bare nå den kundens modell og systemer. `docs/CUSTOMER-INSTANCE.md` har values-filen.

## Oppgradere, og gå tilbake

1.9.2 legger til tabeller for samtaler, modellbruk og budsjetter, GPU-leier, eval-datasett, kjøringer og porter, og hendelsene i en strømmende kjøring. Kjør `helm upgrade` til 1.9.2, eller la `:stable` rulle Quadlet-enhetene, så kjører migreringene én gang ved oppstart. Migreringer går bare fremover, så å gå tilbake til 1.8.2 krever databasens sikkerhetskopi du tok før oppgraderingen.
