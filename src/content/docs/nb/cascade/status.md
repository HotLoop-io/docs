---
title: "Hvor Cascade står"
description: "Cascade er utgitt: hva som er i det, og hvor imaget og chartet ligger."
---

Cascade 1.9.7 er utgivelsen som kommer i dag, for amd64 og arm64, og 1.9.6, 1.9.5, 1.9.4, 1.9.2, 1.8.2, 1.8.1, 1.8.0, 1.7.3, 1.7.1, 1.6.3, 1.6.2, 1.6.1, 1.6.0, 1.5.1, 1.5.0, 1.4.2, 1.4.1, 1.4.0, 1.3.1, 1.3.0, 1.2.1, 1.2.0, 1.1.1, 1.1.0, 1.0.2, 1.0.1 og 1.0.0 er de tjuesju før den. Dette er hva hvert steg la til.

- **1.0.0** er den første med identitets- og styringsarbeidet, hver del prøvd mot den ekte serveren den snakker med: SAML, LDAP og Active Directory, SCIM, egne roller, eksterne hemmeligheter, loggstrømming, variabler, mapper, innsikt, kjøringsmerknader, maskeringspolicyer, og S3- og Azure-blobblagre. Den har også en ny editor, så hver av dem har en skjerm.
- **1.0.1** holder deg innlogget gjennom et kort databaseavbrudd. Cascade sier at du skal prøve igjen og beholder økten.
- **1.0.2** lar en workflow signere og verifisere med en HMAC-nøkkel lagret som legitimasjon. Den lar også et offentlig skjema på et annet nettsted kalle en webhook fra nettleseren.
- **1.1.0** legger til MCP-serveren og skjermene editoren manglet: legitimasjon, prosjekter, brukere, revisjonsloggen, innstillinger og kontoen din. Påloggingen er nå editorens egen side.
- **1.2.0** gir MCP-serveren de fire siste verktøyene sine.
- **1.3.0** setter editoren på engelsk og tretten andre språk.
- **1.4.0** venter på databasen ved start, beholder ferdige kjøringer så lenge du sier og rydder filene deres. Den kan sette tak på hvor ofte én API-nøkkel kaller, og den tar sikkerhetskopi og gjenoppretter.
- **1.4.2** gir påloggingssiden et ryddigere utseende.
- **1.5.0** lar en eier slette en person, fra Users, API-et og MCP-serveren.
- **1.6.0** legger til godkjenninger du svarer på fra en telefon, KI-steg med din egen modell, Git-kildekontroll med beskyttede instanser, og koblinger som er filer.
- **1.6.2** navngir Credential vault og Safe writes på hver skjerm og på hvert språk.
- **1.7.1** gjør Cascade til en MCP-klient. Et agentsteg kan kalle verktøyene til MCP-serverne du legger til, og ett steg kaller ett enkelt verktøy.
- **1.8.0** gir editoren et ekte tastatur. Ctrl+K går hvor som helst, ? lister hver tast på ditt språk, og Escape lukker det som ligger øverst. Steg kopieres, limes inn, dupliseres, angres, gjøres om og flyttes fra tastene.
- **1.8.1** får MCP-klienten til å tilby ML-KEM-1024 som sin ene post-kvanteutveksling.
- **1.9.2** fullfører privat KI. En agent svarer mens modellen fortsatt skriver, og evalueringer scorer en workflow før en endring går live. Du søker i dine egne dokumenter med et tillatelsesfilter og beholder samtaleminnet. En visjonsmodell tar bilder og filer. Modellbruk og budsjetter, en reservemodell og en GPU som starter og stopper med arbeidet er alle med. En pålogging under et databaseavbrudd svarer prøv igjen om et øyeblikk.
- **1.9.5** får imaget til å holde dataene sine i `/data`, så et volum montert der bare fungerer. En installasjon med databasen i den gamle mappen leser den fortsatt.
- **1.9.6** åpner Cascade inne i EmberNET-dashbordet med deg allerede innlogget.

Hver av 1.1.1, 1.2.1, 1.3.1, 1.5.1, 1.6.1, 1.6.3, 1.7.3, 1.8.2, 1.9.4 og 1.9.7 legger arm64-imaget til utgivelsen rett før den i denne listen. Ingenting migreres mellom 1.0.0 og 1.5.1. 1.6.0 legger til tre tabeller, 1.7.1 ingen, 1.8.0 legger ikke til noen tabeller, og 1.9.2 legger til ni.

Hva Cascade gjør videre står i <a href="/nb/cascade/roadmap/">veikartet</a>.

Repoet er privat. Imaget og chartet er offentlige og hentes uten innlogging. Imaget er `ghcr.io/hotloop-io/hotloop-cascade`, med taggene `1.9.7`, `1.8`, `1`, `latest` og `stable`, for amd64 og arm64.
