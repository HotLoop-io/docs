---
title: "Loggbok"
description: "Tilstandsendringer, skriving, alarmer, regelkjøringer og konfigurasjonsendringer på én tidslinje, for anlegget, ett område eller én entitet."
---

Når noe går galt, er det første spørsmålet «hva skjedde rett før?» Svaret lå tidligere på fem steder:

* Skriverevisjonen.
* Alarmhistorikken.
* Automatiseringskjøringene.
* Systemloggen.
* Ingens hukommelse om hva utstyret gjorde.

Loggboken samler de fem i én liste, så du leser én tidslinje over anlegget, nyeste først:

* Pumpen gikk på.
* Noen skrev 180 til settpunktet for sone 1.
* Høytemperaturalarmen ble utløst og kvittert.
* Nedkjølingsautomatiseringen kjørte.
* En enhet ble omkonfigurert.

Les den for hele anlegget, ett sted på utstyrstreet med alt under, eller én entity. Du får den på fire måter:

* Loggbok-fanen.
* En del av hver entitys skuff.
* `GET /api/logbook` (se [HTTP API-et](/nb/iot/api/#loggbok)).
* MCP-verktøyet `get_logbook` (se [Agent access](/nb/iot/mcp/)).

## Én liste erstatter de fem stedene du pleide å sjekke

| Type | Fra | Hva en linje sier |
|---|---|---|
| `state` | `entity_state_log` | tilstanden til en entitet endret seg: `changed to on (was off)` |
| `write` | `write_audit` | en skriving til en tag, utført, avvist eller mislykket, av hvem og gjennom hvilken dør |
| `alarm` | `alarm_events` | en alarm utløst, kvittert, ryddet, utsatt, med notatet som ble gitt |
| `automation` | `automation_runs` | en regel kjørte, hvordan den endte, hva som startet den |
| `event` | `events` | konfigurasjonsendringer, sammendrag av tjenestekall og begrunnelsene som ble gitt for skriving, og det en UniFi-konsoll rapporterer i øyeblikket det skjer, lagt under svitsjen eller aksesspunktet det gjelder (en svitsj som mister kontakten, er en advarsel) |
| `script` | `script_runs` | et [skript](/nb/iot/scripts/) kjørte, hvordan det endte, hvem som startet det og hva som kalte det |
| `recipe` | `recipe_applications` | en [oppskrift](/nb/iot/recipes/) ble brukt eller avvist: hvilken versjon, av hvem, hvor mange mål som fikk verdien og ble lest tilbake |

Bare `state` er ny. De andre typene leses der de allerede ligger, ved spørring, og slås sammen. Ingenting skrives to ganger, så ingenting kan være uenig med sporet det kom fra. Hvert spor beholder sin egen oppbevaringstid (nedenfor).

Loggboken tar to ting fra systemloggen:

* Kategorien `config`.
* Kategorien `write` sine egne linjer. Det er sammendraget av et tjenestekall, et alarmtjenestekall og begrunnelsen som ble oppgitt for en skriving.

Den utelater linjene som sier at en trygg skriving ble skrevet eller avvist. Skriverevisjonen har dem allerede, så hver skriving ville ellers vist seg to ganger.

### Det som holdes utenfor, så linjene du vil ha, er lette å finne

**Numeriske avlesninger.** En sensor, et tall, en sløyfe eller en PLS-teller endrer seg ved hver polling, og historian har allerede hver avlesning. Å logge dem igjen ville begravd linjene noen vil ha under en million om dagen, så bruk trend i stedet.

**Knapper.** En knapps tilstand er tidspunktet for siste trykk, og hvert trykk er allerede en skriving i revisjonen. En knapp nullstilles også til ukjent ved hver omstart, og det ville vært en linje per knapp per omstart som ikke sier noe.

**Alarm-entities' tilstander.** Alarmens egen historikk står i loggboken som `alarm`-linjer. De bærer mer: verdien, notatet og hvem som kvitterte.

Alt annet registreres: binærsensorer, brytere, tekst, valg, motorer, ventiler, helpers og skript etter hvert som de kommer.

**Helpers loggføres av den som endret dem.** En helpers endring skrives til loggboken i samme transaksjon som verdien. Prosessen som gjorde endringen, skriver den, med hvem som gjorde det, hvorfra og under hvilken kall-id. Den har aldri hastighetsbegrensning. Opptakeren lar helpers være i fred av to grunner:

* Den kjører bare i Gateway, så en agents endring gjennom `--mcp-stdio` ville gått glipp av.
* Hver prosess som holder helperen, ser endringen, så hver ville loggført den.

Tidsplanen er unntaket, fordi ingen setter den og klokka flytter den. Opptakeren logger den som enhver annen entity.

## En sprettende kontakt blir én linje, ikke trettiseks tusen i timen

En kontakt som spretter med 10 Hz, er ett faktum: den skranglet, så mange ganger. Det er ikke trettiseks tusen linjer i timen. Hver entity får ti endringer rett gjennom, så én hvert andre sekund. En endring utover det loggføres ikke, og telles på entityens neste linje i stedet:

```
changed to closed (was open); 14 changes before this not logged, it was changing faster than the logbook records
```

Tellingen er nøyaktig, fordi linjene pluss tellingene deres er hver endring entityen gjorde. Når skranglingen stopper, loggføres entityens endelige tilstand alltid innen to sekunder. Loggboken ender aldri på en tilstand utstyret har forlatt. `/api/diagnostics` viser antallet undertrykt siden start som `suppressed` under `logbook`.

## En omstart beholder `last_changed`, så ingenting ser ut som det nettopp endret seg

En entitys tilstand beregnes fra de levende taggene og lagres aldri. Før loggboken fikk hver omstart hver entity til å se ut som den nettopp hadde endret seg. Loggboken beholder nå hver sporet entitys nyeste tilstand og når den sist endret seg (`entity_last_state`). Entity-motoren leser den når den starter. En entity der tilstanden kommer tilbake lik, beholder sin `last_changed`.

En omstart ser slik ut innenfra. En enhet er ikke koblet til ennå, så entities går til unavailable, så unknown, og så viser de avlesningen. Disse stegene er denne prosessen som tar seg inn, ikke anlegget som endrer seg, så loggboken venter gjennom dem. En tilstand som faktisk endret seg mens Gateway var nede, får en ny `last_changed`. Den får også en linje som sier hva den var før.

Av samme grunn holder loggboken tilbake en endring til unavailable eller unknown. Den holder den tilbake det første minuttet etter en oppstart. En enhet som fortsatt er nede etter det, loggføres da, på tidspunktet den først ble sett nede.

## Avgrens listen etter sted, entity, person, type eller tid

* **Hvor:** en node på utstyrstreet og alt under den. HotLoop gjør et sted om til alle navn sporene kjenner det under:
  * Entities der, etter sin egen plassering, ellers enhetens, samme regel som Entities-skjermen bruker.
  * Enhetene der og hver tag på dem.
  * Alarmene på de taggene.
  * Automatiseringene med en trigger på noe av det.
  * Selve noden, for konfigurasjonsendringene.
  * En automatiseringskjøring hører også til et sted hvis den skrev der mens den kjørte, uansett hva som utløste den.
* **UniFi-hendelser:** en UniFi-konsolls hendelser finnes via nettverket, ikke via noe en person plasserte på treet. De tilhører svitsjen en koblet enhet henger på, og hver svitsj mellom den og gatewayen. En svitsj som faller ut, vises derfor under hver linje den mater. En konsoll plassert på treet finner hendelsene om alt den adopterte. Se [UniFi Network](/nb/iot/unifi/#hendelser).
* **Entity:** det samme, for én entity. Den finner:
  * Tilstandsendringene.
  * Skrivinger til den og taggene.
  * Alarmene.
  * Reglene den trigger, eller som skrev til den.
  * Konfigurasjonsendringer på den eller taggene.
  * En entity som siden er slettet, finnes fortsatt under navnet den hadde.
* **Hvem:** en del av aktøren, uten hensyn til store og små bokstaver. Eksempler:
  * `alice`.
  * `automation:cooldown`, som er regelens kjøringer og hver skriving den gjorde.
  * `mcp:`, som er alt en hvilken som helst agent gjorde.
  * En tilstandsendring utstyret gjorde på egen hånd, har ingen aktør.
* **Typer:** hvilke som helst av typene i tabellen ovenfor.
* **Når:** `from` og `to`.

Sideinndeling bruker en markør: tidspunkt, type og id for siste linje. En side forskyves aldri av linjer lagt til siden den forrige.

Skjermen oppdateres live. Mens noen ser på, sjekker den levende strømmen sporene én gang i sekundet. Den sender en `logbook`-hendelse som nevner typene som har noe nytt. Skjermen ber da om siden sin på nytt. Strømmen følger tabellene og ikke denne prosessen. En skriving en agent gjør gjennom `--mcp-stdio`, dukker derfor opp likevel, fra en annen prosess.

## Sett hvor lenge loggboken beholder linjer: 90 dager som standard

`entity_state_log` er partisjonert per måned, i begge historikkmodusene. Det er en vanlig PostgreSQL-partisjonert tabell enten `tag_history` er en hypertabell eller ikke. En måned slettes hel når hver linje i den er eldre enn `HOTLOOP_LOGBOOK_RETENTION_DAYS`. Standarden er **90**. Å slippe en måned går øyeblikkelig, mens å slette radene én og én ikke gjør det. Det er derfor tabellen er partisjonert. Så en linje beholdes mellom 90 dager og 90 dager pluss en måned. `0` beholder alt, og Gateway sier det ved oppstart, fordi tabellen da vokser til volumet er fullt.

Loggbokens eget vedlikehold gjør dette, én gang ved start og daglig etter det. Det lager forrige måneds partisjon og de neste tre månedenes på forhånd. En linje har derfor alltid et sted å havne. En linje for en måned uten partisjon havner i standardpartisjonen. Vedlikeholdet flytter de linjene inn i måneden sin når det lager den partisjonen. Det skjer etter en gjenoppretting (se [Backups and restore](/nb/iot/backup/)). Det sletter dem når de er forbi oppbevaringstiden.

De andre sporene beholder det de alltid har beholdt:

| Spor | Beholdt |
|---|---|
| `write_audit` | alt, til noen trimmer det |
| `alarm_events` | alt, til noen trimmer det |
| `automation_runs` | de 500 nyeste kjøringene av hver automatisering |
| `events` | de 100 000 nyeste linjene |

På et travelt anlegg går skrivinger og alarmer lenger tilbake enn tilstandsendringer. Automatiseringskjøringer og konfigurasjonsendringer går ikke så langt tilbake. Loggboken viser det sporene har.

## Én prosess registrerer, så ingen endring loggføres to ganger

Gateway registrerer. En agents helper kan kjøre ved siden av som en andre prosess startet med `--mcp-stdio`. Den prosessen leser loggboken og baselinen, så det den sier om `last_changed`, stemmer med Gateways. Den skriver ingenting og vedlikeholder ingenting, fordi to opptakere ville loggført hver endring to ganger.

Opptakeren er en hook på entity-motoren som bare setter i kø. Én gang i sekundet tar en arbeider det som står i køen:

* Den gjør køen om til linjer og bruker hastighetsbegrensningen.
* Den skriver dem med én `COPY` og én upsert av de nyeste tilstandene, i én transaksjon.

Køen rommer 50,000 endringer, og utover det droppes de eldste og telles. En database som er nede, beholder linjene i kø opp til samme grense. De går inn når den kommer tilbake.

`/api/diagnostics` viser alt under `logbook`:

```json
{"recording":true,"retentionDays":90,"queued":0,"dropped":0,"written":212,"suppressed":36,"writeErrors":0}
```

Les tallene slik:

* `dropped` over null betyr at endringer mangler i loggboken.
* En `queued` som stadig vokser, betyr at databasen ikke henger med.
* `lastError` sier hvorfor den siste skrivingen feilet.

## Begge loggboktabellene havner i hver sikkerhetskopi

`entity_last_state` kommer etter entity-tabellene, og `entity_state_log` kommer rett før `tag_history`. Se [Backups and restore](/nb/iot/backup/).
