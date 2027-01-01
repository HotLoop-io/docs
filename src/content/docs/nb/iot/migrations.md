---
title: "Migreringer legger bare til"
description: "Hvorfor en migrering aldri sletter, endrer navn på eller endrer type på noe, slik at en mislykket oppdatering kan rulles tilbake uten å miste en rad."
---

:::note[Dekker også det som kommer]
Denne siden tar også med noen ting som er nyere enn HotLoop core 4.33.1, den siste utgivelsen. Deler av dette finnes kanskje ikke i det du har installert. [Utgivelsesnotatene](/nb/releases/) viser hva som har flyttet seg.
:::

En dårlig oppdatering skal koste deg en tilbakerulling og ingenting annet, og det gjør den, fordi en migrering bare legger til. Den dropper, omdøper eller endrer aldri type på noe. Den strammer aldri inn en kolonne eller en constraint som forrige utgivelse skriver gjennom, og den sletter aldri data. Det er hele regelen, og en test får bygget til å feile når en migrering bryter den.

## Hvorfor forrige utgivelse alltid kan kjøre på det nye skjemaet

Hver boks følger `:stable`, og Podmans auto-update flytter den. Når en utgivelse migrerer databasen og så feiler helsesjekken, rulles oppdateringen tilbake. Forrige utgivelse starter da på skjemaet den nye etterlot. En migrering kan ikke rulles tilbake med oppdateringen. Så forrige utgivelse må fungere på det nye skjemaet. Den eneste måten å love det på er et nytt skjema som holder alt det gamle gjorde, i samme form. Det tar imot de samme skrivingene.

Legg til en kolonne, og den gamle utgivelsen ser aldri på den. Drop en, og den første spørringen til den gamle utgivelsen er en feil. Det skjer på en fabrikk, klokka tre om natten, uten noe å rulle tilbake til.

Helm-chartet har det samme problemet. `helm rollback` setter det gamle bildet tilbake, men lar databasen stå der den nye flyttet den.

## En endring som ser ut til å trenge en drop, gjøres ved å legge til

En migrering kan ikke droppe. En endring som ser ut til å trenge en drop, legger til det nye og lar det gamle stå.

- **Gi en kolonne nytt navn.** Legg til den nye kolonnen med en standardverdi, så leser den nye utgivelsen den nye og skriver begge. Den gamle kolonnen blir stående, ubrukt, for godt.
- **Endre en type.** Det samme: en ny kolonne av den nye typen, den nye utgivelsen skriver til begge, den gamle kolonnen blir stående.
- **En kolonne som nå må være NOT NULL.** Håndhev det i applikasjonen, for en constraint som virkelig trengs, går på en ny tabell.
- **Ta en tabell ut av bruk.** Slutt å bruke den, så blir den stående.
- **Rydde bort gamle data.** Applikasjonen gjør det mens den kjører (oppbevaring gjør dette allerede), ikke en migrering.

Døde kolonner koster noen få byte. En migrering som ikke kan angres ved siden av en utgivelse som kan, koster en fabrikk.

## Vernet: en applikasjon nekter et skjema den ikke kan stoles på

Å legge til er trygt for én utgivelse, ikke for alltid. En utgivelse er bare bevist på skjemaet rett etter seg. Så appen teller hvor langt foran databasen er.

`schema_migrations` registrerer, ved siden av hver migrering, hvilken utgivelse som brukte den (`app_version`). Ved oppstart, før den rører noe, sammenligner appen migreringene i databasen med de som er bygd inn i den:

| Databasen har | Hva som skjer |
|---|---|
| Ingenting denne utgivelsen ikke kjenner | Starter |
| Migreringer fra én nyere utgivelse | Starter, med en advarsel som nevner begge versjonene. Dette er en tilbakerullet oppdatering. Den migrerer ingenting, og den nyere utgivelsen finner skjemaet sitt på plass når den kommer tilbake |
| Migreringer fra to eller flere nyere utgivelser | Nekter å starte, og nevner denne utgivelsen, den nyeste migreringen den kjenner, den nyeste i databasen og utgivelsene som skrev dem |

Avvisningen lyder:

```
refusing to start: this database's schema is more than one release ahead of
HotLoop 4.18.10. 0022_x.sql is the newest migration this release knows, and the
database has 2 it does not (up to 0024_z.sql), written by 4.19.0 and 4.20.0.
Only the release right after this one is known to work on that schema. Start
HotLoop 4.20.0 or newer against this database (an update to :stable gets
there), or restore a backup taken by HotLoop 4.18.10 or earlier
```

På en boks som følger `:stable` fikser neste oppdatering det. Det er fordi `:stable` flytter seg til den nyeste utgivelsen, som kjenner hver migrering. Enheten står på "activating" til det skjer. Vi lar den stå der fordi en boks som er nede og sier hvorfor, er bedre enn en som er oppe og tar feil.

Vakten kjører enten starten migrerer eller ikke (`HOTLOOP_DB_MIGRATE`). Den kjører også ved en gjenoppretting, som åpner databasen på samme måte. En database fra før vakten har ingen `app_version`-kolonne. Den kan ikke holde en migrering som er nyere enn utgivelsen som leser den, så den starter. Kolonnen legges til ved første start av en utgivelse som har vakten.

## Før en utgivelse sendes ut, må forrige utgivelse kjøre på den nye databasen

Før en utgivelse sendes ut, starter vi forrige utgivelse på databasen den nye migrerte. Den må logge inn, lese enheter og tagger, skrive gjennom gaten og lese historikk. Klarer den ikke det, sendes ikke utgivelsen ut.
