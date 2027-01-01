---
title: "Løs en oppstartsnekt i Flow på én linje"
description: "Les hver oppstartsnekt Flow gir, hva den betyr og løsningen på én linje."
---

Utover vanlige konfigurasjonsfeil som en YAML-skrivefeil eller en dårlig port nekter Flow å starte av fem grunner. Hver nekt beskytter anlegget. Hver av dem skriver ut løsningen i stedet for en stakktrace. Den som stirrer på en CrashLoopBackOff, leser svaret i loggen.

| Avvisning | Løsning |
|---|---|
| Autentisering er slått av | Sett opp en bruker. Eller, hvis nettverket virkelig er isolert og du har bestemt deg for å ta ansvaret, sett `HOTLOOP_FLOW_INSECURE=true` i miljøet. `auth.enabled: false` i filen er ikke nok alene. (Til og med 2.0.4 gjorde variabelen ingenting, og du fikk denne avvisningen uansett. Rettet i 2.0.5.) |
| Autentisering er på uten brukere | Sett `auth.users`, eller `HOTLOOP_FLOW_ADMIN_USER` og `HOTLOOP_FLOW_ADMIN_PASSWORD_HASH`. |
| En `passwordHash` som ikke er bcrypt | Kjør `hotloop-flow hash-password`. Denne sjekken finnes for at et passord i klartekst aldri ved et uhell skal havne i en ConfigMap. |
| Ingen legitimasjonshemmelighet | Sett `HOTLOOP_FLOW_CREDENTIAL_SECRET`. Eller `HOTLOOP_FLOW_ALLOW_PLAINTEXT_CREDENTIALS=true` hvis denne instansen ikke holder noen hemmeligheter i det hele tatt. |
| `discovery` eller `exec` slått på med tom tillatelsesliste | List opp hva som er tillatt, eller slå funksjonen av. En tom tillatelsesliste lest tillatende er nøyaktig slik en smal egenskap blir til et shell. |

En dårlig node stopper aldri Flow fra å starte. En flyt med én ødelagt node kjører alle de andre nodene og logger feilen. Å kjøre 40 noder av 41 og si fra om det er bedre enn å ta ned en linje på grunn av én skrivefeil i én dialog. En exec-tillatelsesliste som nevner noe som ikke ligger i `PATH` ennå, advarer ved oppstart. Den løses opp igjen når en flyt bruker den, siden et montert volum kan bringe den inn etter oppstart.

Hvis flytfilen ikke lar seg tolke, prøver Flow sikkerhetskopiene fra den nyeste. Den beholder den ødelagte filen ved siden av som `.corrupt` og logger nøyaktig hvilken sikkerhetskopi den falt tilbake på. Lar ingen seg tolke, stopper den der. Den starter aldri tom og ser frisk ut mens alle flytene dine er borte. En utrulling skriver flytfilen *før* den stopper den gamle kjøretiden. Mislykkes lagringen, fortsetter de forrige flytene å kjøre. Den rekkefølgen er bevisst, og en test feiler hvis noen bytter den.
