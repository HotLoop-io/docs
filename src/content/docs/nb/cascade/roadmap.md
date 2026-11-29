---
title: "Veikart for Cascade"
description: "Hva Cascade tilbyr i dag, fra identitet og godkjenninger til Git og KI-trinn, og hva det gjør videre."
---

Cascade er arbeidsflytautomatisering for anlegget, i én binærfil. Alt her er gratis, uten betalt nivå og uten noen lisenssjekk i koden. Alt under Klart i dag er i Cascade i dag. Neste er hva hvert punkt kommer til å gjøre når det kommer.

## Klart i dag

- **Motoren.** Varige kjøringer, en Postgres-kø og workere, uttrykk, et Code-trinn i sitt eget bur, et legitimasjonshvelv med OAuth2, webhooks, tidsplaner og MQTT-utløsere.
- **Identitet og styring.** Brukere med påkrevd MFA, OIDC, SAML, LDAP og Active Directory, SCIM, egne roller, prosjekter og RBAC, revisjon, versjonshistorikk, eksterne hemmeligheter, loggstrømming, variabler, mapper, innsikt og regler for sladding av kjøringer.
- **Editoren på 14 språk.** Engelsk, spansk, fransk, italiensk, tysk, norsk bokmål, bulgarsk, gresk, koreansk, japansk, vietnamesisk, hindi, forenklet kinesisk og arabisk, med arabisk skrevet fra høyre mot venstre. Datoer, tall og varigheter følger språket.
- **En MCP-server.** En agent styrer Cascade utenfra, med verktøy for editorens skjermbilder og for å slette en person.
- **Skjemaer med menneskelig godkjenning.** Et Ask for approval-trinn stopper en kjøring og spør en person på telefonen, og fortsetter så fra Godkjent eller Avvist med hvem som svarte, når og hva de sa.
- **Git, miljøer og beskyttede instanser.** Et prosjekts arbeidsflyter bor i et Git-repositorium, én fil hver. Push og pull fra et skjermbilde, API-et eller MCP, og en beskyttet instans får arbeidsflytene sine bare fra Git.
- **Koblinger som filer.** Beskriv et hvilket som helst web-API i én fil, og hvert kall blir et trinn, med verktøyene for å skrive, prøve, publisere og installere en.
- **KI-trinn.** Ask a model og Run an agent, på din egen modell, lokal eller driftet med din nøkkel.
- **Skalering.** En webhook-rolle, en samtidighetsgrense per arbeidsflyt og mange hovedinstanser mot én database som utløser hvert planlagt tidspunkt nøyaktig én gang.
- **En ny editor.** Skrevet på nytt i Astro med Svelte-øyer, innebygd i den ene binærfilen, i HotLoops farger og systemets lyse eller mørke modus.

## Neste

- **En arbeidsflytbygger på din egen modell.** Beskriv en arbeidsflyt med vanlige ord og la din egen modell bygge den, uten noe som er driftet for deg.
