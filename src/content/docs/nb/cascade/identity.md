---
title: "Identitet og tilgang"
description: "Egne roller, innlogging med LDAP, Active Directory og SAML, og SCIM-klargjøring, alt med i hver Cascade uten noe betalt nivå."
---

Hvem som slipper inn, og hva de kan gjøre når de er inne. Cascade leverer alt dette til alle. Ingenting her er et betalt nivå, og det ligger ingen lisenssjekk bak.

Hvert endepunkt nedenfor står i OpenAPI-dokumentet på `/api/v1/openapi.json`, og hvert av dem har en test som kaller det.

## Egne roller

I editoren: Innstillinger, Roller. Alle kan lese rollene. En eier eller administrator lager, endrer og sletter egendefinerte roller, og gir dem til folk i et prosjekt fra samme skjerm.

Et prosjekt har fire innebygde roller: admin, editor, operator og viewer. De ligger i koden og endrer seg aldri. Når ingen av dem passer, lager du en egen rolle: et navn og en liste med prosjekttillatelser.

Den vanlige grunnen er en linjeleder som kan starte arbeidsflytene på linjen og lese kjøringene deres, men ikke redigerer noe:

```sh
curl -X POST $CASCADE/api/v1/roles -H "Authorization: Bearer $KEY" \
  -d '{"name":"line-lead","description":"runs the line","permissions":["project.read","workflow.read","workflow.execute","execution.read"]}'
```

Legg deretter noen inn i et prosjekt med den rollen, med samme kall som for en innebygd rolle:

```sh
curl -X PUT $CASCADE/api/v1/projects/$PROJECT/members/$USER -d '{"role":"line-lead"}'
```

Dette bør du vite:

- `GET /api/v1/permissions` lister hver tillatelse en rolle kan ha. `GET /api/v1/roles` lister de fire innebygde rollene og de egendefinerte med det hver av dem kan. Alle som er logget inn, kan lese begge, fordi en prosjektadministrator trenger dem for å velge en rolle.
- Å lage, endre og slette en egendefinert rolle er en jobb for en eier eller administrator av instansen, med tillatelsen `role.manage`. En prosjektadministrator kan gi en rolle til folk i prosjektet sitt, men kan ikke skrive en ny, så ingen gir seg selv mer enn de fikk.
- En rolle har bare prosjekttillatelser. Den kan ikke ha `user.manage`, `audit.read` eller noen annen instanstillatelse, og å be om en gir en 400.
- Et navn er 2 til 40 små bokstaver, sifre og bindestreker, og begynner med en bokstav. Det kan ikke endres etterpå, fordi medlemmer og tjenestekontoer har en rolle via navnet. De fire innebygde navnene er tatt.
- Når tillatelsene til en rolle endres, gjelder det alle som har den ved neste forespørsel. Ingenting er bufret, så det finnes ikke noe vindu der en fjernet tillatelse fortsatt virker.
- En tjenestekontonøkkel kan ha en egendefinert rolle som prosjektrolle. Omfangene til en API-nøkkel skjærer den fortsatt ned.
- Å slette en rolle som noen har, avvises med 409, som sier hvor mange medlemmer og tjenestekontonøkler som har den. Flytt dem først.
- Rolleendringer står i revisjonsloggen som `role.created`, `role.updated` (med tillatelsene før og etter) og `role.deleted`.

## LDAP og Active Directory

Folk logger inn med navnet og passordet de allerede har på anlegget, fra OpenLDAP, 389 Directory Server, FreeIPA eller Active Directory. Det står ved siden av de lokale kontoene og OIDC, og er av til du setter `HOTLOOP_CASCADE_LDAP_URL`.

Slik går en innlogging:

1. En tjenestekonto (eller et anonymt søk, hvis katalogen din tillater det) finner personen med brukerfilteret.
2. Den slår opp gruppene personen er med i.
3. Katalogen selv sjekker passordet ved å binde seg som personen. Cascade lagrer aldri det passordet og ser aldri en hash av det. Kontoen som lages her, har ikke noe eget passord, så `/login` godtar aldri katalogpassordet som et lokalt passord.
4. Kontoen lages ved første innlogging, med mindre du slår det av. Rollen deres følger deretter gruppene ved hver innlogging.

Når det er på, viser innloggingssiden et andre skjema. Det samme er ett kall, `POST /auth/ldap/login` med `{"username": "...", "password": "..."}`. Feil navn og feil passord får samme svar. Et tomt passord når aldri katalogen, fordi de fleste kataloger svarer på en binding med tomt passord som en suksess.

### Innstillinger

Alle er miljøvariabler. Med Helm-charten legger du dem i `env`, og bindepassordet i `extraEnv` fra en hemmelighet.

| Variabel | Hva den gjør |
|---|---|
| `HOTLOOP_CASCADE_LDAP_URL` | `ldap://host:389` eller `ldaps://host:636`. Slår det på. |
| `HOTLOOP_CASCADE_LDAP_FLAVOR` | `ldap` (standard) eller `ad`. Den velger bare standardverdiene nedenfor. |
| `HOTLOOP_CASCADE_LDAP_START_TLS` | `true` oppgraderer en `ldap://`-forbindelse til kryptert før noe sendes. |
| `HOTLOOP_CASCADE_LDAP_CA_FILE` | PEM-fil med utstederne som skal stoles på for katalogens sertifikat. Tom betyr systemets. |
| `HOTLOOP_CASCADE_LDAP_TLS_SERVER_NAME` | Navnet sertifikatet må gjelde for, når det ikke er verten i URL-en. |
| `HOTLOOP_CASCADE_LDAP_BIND_DN` | Tjenestekontoen som slår opp folk. Tom er et anonymt søk. |
| `HOTLOOP_CASCADE_LDAP_BIND_PASSWORD` eller `_FILE` | Passordet, eller en fil som inneholder det. Ikke begge. En DN uten passord avvises, siden det ville vært en anonym binding. |
| `HOTLOOP_CASCADE_LDAP_USER_BASE` | Påkrevd. DN-en folk søkes etter under. |
| `HOTLOOP_CASCADE_LDAP_USER_FILTER` | Finner én person. `{username}` er det de skrev, med escape. |
| `HOTLOOP_CASCADE_LDAP_GROUP_BASE` | DN-en grupper søkes etter under. Tom betyr ingen gruppeoppslag. |
| `HOTLOOP_CASCADE_LDAP_GROUP_FILTER` | Finner gruppene en person er med i. `{dn}` er DN-en deres, `{username}` det de skrev. |
| `HOTLOOP_CASCADE_LDAP_ID_ATTR`, `_EMAIL_ATTR`, `_NAME_ATTR` | Attributtene for den stabile id-en, e-posten og visningsnavnet. |
| `HOTLOOP_CASCADE_LDAP_ROLES` | Par av typen `group=role`, atskilt med komma: `supervisors=admin, operators=member`. En gruppe oppgis med `cn` eller med full DN. Den mektigste rollen blant gruppene til en person vinner. |
| `HOTLOOP_CASCADE_LDAP_DEFAULT_ROLE` | `member`, `admin` eller `none`. Med en rollekobling er standarden `none`, så den som ikke er i noen koblet gruppe, vises bort. |
| `HOTLOOP_CASCADE_LDAP_JIT` | `false` lager bare kontoer for hånd. Standard er `true`. |
| `HOTLOOP_CASCADE_LDAP_NAME` | Hva innloggingsknappen kaller det. |

Standardene for `ldap` er brukerfilteret `(&(objectClass=inetOrgPerson)(uid={username}))`, gruppefilteret `(&(|(objectClass=groupOfNames)(objectClass=groupOfUniqueNames)(objectClass=group))(member={dn}))`, id `entryUUID`, e-post `mail` og navn `cn`.

Standardene for `ad` finner en bruker på `sAMAccountName` eller på brukerens prinsipalnavn, så både `helpdesk` og `helpdesk@plant.example` fungerer. En deaktivert konto blir utelatt fra søket. Grupper bruker regelen for nestet medlemskap (`member:1.2.840.113556.1.4.1941:={dn}`). Den som er med i en gruppe som ligger inne i en tilordnet gruppe, får også rollen. Id-en er `objectGUID`, skrevet som en GUID, e-post `mail` og navn `displayName`.

### Dette bør du vite

- **Active Directory krever kryptering.** Det avviser en enkel binding på en ukryptert tilkobling, så bruk `ldaps://`, eller `ldap://` med `START_TLS=true`. Cascade sjekker sertifikatet mot CA-filen (eller systemets rotsertifikater) og mot servernavnet, og ingen innstilling hopper over sjekken. En katalog som signerer sitt eget sertifikat, trenger CA-en sin i `CA_FILE`.
- **Kontoen er knyttet til katalogens id, ikke navnet.** Gi noen nytt navn i katalogen, eller flytt dem til en annen OU, og de er fortsatt samme konto her. Den som ikke har `mail`, kan ikke få konto (innloggingen sier fra).
- **Katalogen er autoriteten for adressen.** En konto som allerede finnes her med samme e-post, kobles til katalogoppføringen første gang personen logger inn. Ingen ekstra verifisering trengs, på samme måte som for en verifisert OIDC-adresse. Ikke pek dette mot en katalog du ikke drifter selv.
- **Den første kontoen en instans får, er eieren**, uansett hvordan den lages. Lag eieren først med oppsettet.
- **En andre faktor satt opp her teller fortsatt.** Et katalogpassord er én faktor. Den som har en autentiseringsapp eller en passkey på kontoen sin, blir bedt om den etter innlogging. Krav om MFA for hele instansen gjelder som for alle andre.
- **Feil passord låser også kontoen her.** Fem på rad på en konto knyttet til katalogen låser den i ett minutt, og tiden dobles, akkurat som for en lokal konto. Det skjer før katalogens egen låsing må slå inn. En person katalogen ikke kjenner, et feil passord og en låst konto havner alle i revisjonsloggen som `auth.login_failed` eller `auth.login_refused`. En person katalogen slapp gjennom og som Cascade avviste (ingen gruppe, ingen e-post, JIT av), er `auth.sso_refused`.
- **En katalog som er nede, er en serverfeil, ikke et feil passord.** Innloggingen sier at katalogen ikke svarte, og loggen har detaljene.
- Hvert kall til katalogen er begrenset til femten sekunder. Bare én person kan treffe brukerfilteret, og to treff er en avvisning som navngir problemet, ikke et valg av den første.

## SAML

Single sign-on gjennom en hvilken som helst SAML 2.0-identitetsleverandør. Cascade er tjenesteleverandøren. Det fungerer ved siden av lokale kontoer, OIDC og LDAP, og er av til du oppgir leverandørens metadata.

Trinnene:

1. Cascade publiserer sine egne metadata på `/auth/saml/metadata`. Gi dem til leverandøren, eller skriv inn de to verdiene de inneholder: entity-id-en og assertion consumer service, `<public url>/auth/saml/acs`, HTTP-POST-binding.
2. Sett `HOTLOOP_CASCADE_SAML_IDP_METADATA_URL` til leverandørens metadataadresse (noe som `https://sso.plant.example/saml/metadata`), eller `HOTLOOP_CASCADE_SAML_IDP_METADATA_FILE` til det samme dokumentet lagret på disk.
3. Innloggingssiden viser en «Logg inn med»-knapp. Den går til `/auth/saml/start`.

Den sjekker fem ting på vei tilbake: signaturen på svaret mot leverandørens sertifikat i metadataene, målgruppen, tidsvinduet, at det svarer på en forespørsel denne nettleseren startet, og at innloggingen ble startet i denne nettleseren. Et svar ingen har bedt om (en innlogging startet hos leverandøren) blir avvist. Tilstanden til hver innlogging virker bare én gang, så et fanget svar kan ikke spilles av igjen.

| Variabel | Hva den gjør |
|---|---|
| `HOTLOOP_CASCADE_SAML_IDP_METADATA_URL` eller `_FILE` | Leverandørens metadata. En av dem slår på SAML; ikke begge. |
| `HOTLOOP_CASCADE_SAML_ENTITY_ID` | Hvordan denne instansen oppgir seg selv overfor leverandøren. Standard: metadata-URL-en. |
| `HOTLOOP_CASCADE_SAML_KEY_FILE` og `_CERT_FILE` | Nøkkelparet til denne instansen, PEM, RSA eller EC. Begge eller ingen. Standard: et par som lages ved første oppstart som `saml-sp.key` og `saml-sp.crt` i datakatalogen, og beholdes. |
| `HOTLOOP_CASCADE_SAML_SIGN_REQUESTS` | `true` signerer hver forespørsel Cascade sender. Leverandøren må få vite sertifikatet. Standard `false`. |
| `HOTLOOP_CASCADE_SAML_NAMEID_FORMAT` | Hva Cascade ber leverandøren identifisere folk med: `persistent` (standard), `email` eller `unspecified`. |
| `HOTLOOP_CASCADE_SAML_SUBJECT_ATTR` | Et attributt som identifiserer personen i stedet for NameID. |
| `HOTLOOP_CASCADE_SAML_EMAIL_ATTR`, `_NAME_ATTR`, `_GROUPS_ATTR` | Hvilke attributter som inneholder e-posten, visningsnavnet og gruppene. |
| `HOTLOOP_CASCADE_SAML_ROLES`, `_DEFAULT_ROLE`, `_JIT`, `_NAME` | Det samme som for LDAP: gruppe-til-rolle-parene, rollen for alle som ikke er i noen, om en konto lages ved første innlogging, og knappens navn. |

Uten attributtinnstillingene leter Cascade etter de vanlige navnene. E-posten er `email`, `mail`, `emailAddress`, LDAP-objekt-id-en `urn:oid:0.9.2342.19200300.100.1.3` eller claim-URI-en `.../claims/emailaddress`. Den faller tilbake til NameID når det er en adresse. Navnet er `displayName`, `name`, eller for- og etternavn. Grupper er `groups`, `group`, `memberOf`, URI-en `.../claims/Group` og Microsofts gruppe-claim.

Dette bør du vite:

- **Be om en vedvarende id.** En konto er knyttet til NameID, og en forbigående endrer seg ved hver innlogging. Cascade ber om en vedvarende. Den avviser en forbigående med en melding som sier det, så den lager aldri en ny konto ved hver innlogging. Kan leverandøren din bare sende en forbigående id, så pek ut et attributt som er stabilt i `SUBJECT_ATTR`.
- **Leverandøren er autoriteten for adressen.** Som med LDAP kobler den første SAML-innloggingen en eksisterende konto med samme e-post.
- **Bak en proxy setter du `HOTLOOP_CASCADE_PUBLIC_URL` til adressen folk bruker.** Leverandøren sender POST til assertion consumer-URL-en som bygges fra den adressen.
- **Bruk HTTPS.** Leverandøren svarer med en POST fra et annet nettsted, så informasjonskapselen som knytter en innlogging til nettleseren, går på tvers av nettsteder. Nettlesere tillater det bare på en sikker tilkobling.
- **Med mer enn én pod** trengs det samme nøkkelparet på alle. Legg det i en secret og pek på det med `KEY_FILE` og `CERT_FILE`, ellers lager hver pod sitt eget.
- En andre faktor satt opp her teller fortsatt etter en SAML-innlogging. Leverandørens egen flerfaktorautentisering erstatter den aldri.
- Single logout støttes ikke. Å logge ut avslutter økten her.

## EmberNET-dashbordet

Åpne Cascade fra EmberNET-dashbordet, så er du allerede logget inn. Dashbordet står god for deg ved hver forespørsel, og Cascade sjekker beviset. Det står ved siden av lokale kontoer, OIDC, LDAP og SAML. Det er av til du gir Cascade den offentlige nøkkelen til dashbordet.

Dashbordet signerer et kortvarig token med en nøkkel bare det selv har, og sender det i headeren `X-Embernet-Assertion`. Cascade sjekker signaturen med den offentlige halvdelen, så ingen andre pods i klyngen kan forfalske det. Tokenet navngir deg, tenanten din, den ene appen det ble laget for og dashbordrollen din. Cascade avviser et token for en annen app eller tenant, et utløpt et og et signert med en annen nøkkel. HotLoop Gateway og Flow gjør den samme sjekken med den samme koden.

| Variabel | Hva den gjør |
|---|---|
| `HOTLOOP_CASCADE_DASHBOARD_PUBLIC_KEY_FILE` | Den offentlige nøkkelen til dashbordet, PEM, ECDSA P-256. Å sette den slår på innlogging fra dashbordet. |
| `HOTLOOP_CASCADE_DASHBOARD_AUDIENCE` | `<tenant>/<release>`, appen dashbordet signerer tokenet for. Påkrevd. |
| `HOTLOOP_CASCADE_DASHBOARD_ISSUER`, `_HEADER` | Utstederen og headeren dashbordet bruker. Standardene er `embernet-dashboard` og `X-Embernet-Assertion`. |
| `HOTLOOP_CASCADE_DASHBOARD_ROLES`, `_DEFAULT_ROLE`, `_JIT`, `_NAME` | Det samme som for LDAP: par av dashbordrolle og Cascade-rolle, rollen for alle som ikke er i noen, om en konto lages ved første innlogging, og navnet. |
| `HOTLOOP_CASCADE_DASHBOARD_TRUST_MFA` | `true` teller dashbordets egen innlogging som andre faktor, fordi dashbordet allerede har bedt om en. Standard er `true`. |

Det er greit å vite:

- **Dashbordrollen din følger deg.** Endre en rolle i dashbordet, så endres Cascade-rollen din ved neste forespørsel. En konto lages første gang du åpner Cascade. Den første kontoen på en tom instans er eieren.
- **Siden åpnes i dashbordets ramme.** Med dashbordinnlogging på godtar sidene i Cascade en ramme, og resten av innholdspolicyen er som den er.
- **Alt annet blir her.** SAML, LDAP, SCIM og revisjonsloggen fungerer likt. Hver dashbordinnlogging står i revisjonsloggen som `auth.login` med metoden `sso`.

## SCIM

I editoren viser Innstillinger, Innlogging og SCIM om SCIM er på, basis-URL-en du gir leverandøren, og tokenene. En knapp lager ett (vises én gang) og en annen trekker ett tilbake. LDAP, SAML og OpenID Connect settes i instansens miljø når den starter. Den samme skjermen viser hvilke som er på og hvor en leverandør peker (SAML-metadata- og ACS-URL-ene), og overlater endringen til miljøet.

SCIM er måten en identitetsleverandør holder kontoer i takt med katalogen sin. Den oppretter en person når de begynner, endrer dem når de flytter, slår dem av når de slutter og holder orden på grupper. Cascade er SCIM-serveren (RFC 7643 og 7644, versjon 2.0), og leverandøren er klienten. Den er bygget etter det RFC-ene sier og det de vanlige identitetsleverandørene sender. Hver utgivelse prøves mot scim2-tester, en SCIM-klient fra et annet team som kjører alle kontrollene den har. Den er av til du setter `HOTLOOP_CASCADE_SCIM=true`.

Slik setter du det opp:

1. Slå det på med `HOTLOOP_CASCADE_SCIM=true` og start på nytt.
2. Lag et token til leverandøren, som eier eller administrator av instansen: `POST /api/v1/scim-tokens` med `{"name": "plant directory"}`. `secret` i svaret (det begynner med `hlcs_`) vises bare én gang, så legg det inn hos leverandøren med en gang. `GET /api/v1/scim-tokens` lister dem med tidspunktet hvert ble brukt sist, og `DELETE /api/v1/scim-tokens/{token}` trekker ett tilbake. En person må være logget inn for å lage et token. En API-nøkkel kan ikke lage ett, så en lekket nøkkel kan ikke lage flere.
3. Gi leverandøren basis-URL-en, `<public url>/scim/v2`, og tokenet som bearer-token.

Hvert kall trenger tokenet, og hvert svar er `application/scim+json`. Kallene står i revisjonsloggen med navnet på tokenet som aktør, så `user.created`, `user.disabled` og resten sier hvilken leverandør som gjorde det. SCIM-hendelsene er `scim.user_deleted`, `scim.group_created`, `scim.group_updated` og `scim.group_deleted`.

### Hva det tilbyr

`/ServiceProviderConfig`, `/ResourceTypes` og `/Schemas` sier hva som støttes, og bare det som er sant. Det er filtrering og PATCH, uten bulk, uten sortering, uten ETags og uten passordendringer.

| Ressurs | Kall |
|---|---|
| `/Users` | `GET` (liste, med `filter`, `startIndex`, `count`, `attributes`, `excludedAttributes`), `POST`, `GET /{id}`, `PUT /{id}`, `PATCH /{id}`, `DELETE /{id}` |
| `/Groups` | det samme |
| `/.search`, `/Users/.search`, `/Groups/.search` | `POST` med spørringen i body |

- **En bruker** er `userName`, `externalId`, `name` (`formatted`, `givenName`, `familyName`), `displayName`, `emails` og `active`. E-posten på kontoen er den primære, ellers jobbadressen, ellers den første, ellers `userName` når det er en adresse. Alt uten adresse er en 400. Det leverandøren sender, returneres slik den sendte det: et navn den ikke sendte, blir ikke funnet på. `groups` kommer tilbake skrivebeskyttet.
- **En gruppe** er `displayName`, `externalId` og `members`, hvert medlem id-en til en bruker. Et medlem som ikke er en bruker, er en 400.
- **Filtre** bruker hele syntaksen, som er `eq ne co sw ew gt ge lt le pr`, `and`, `or`, `not`, parenteser og `attr[filter]`. Sammenligningen ignorerer store og små bokstaver, bortsett fra for `id` og `externalId`. Et ugyldig filter er en 400 med `scimType: invalidFilter`.
- **PATCH** tar `add`, `replace` og `remove` med eller uten sti, med hvilken som helst bruk av store og små bokstaver. Den leser verdistier som `emails[type eq "work"].value` og `members[value eq "id"]`, og en boolsk verdi som `true` eller som strengen `"False"` som noen leverandører sender. Den endrer nøyaktig det en PUT endrer.
- **Lister** står i den rekkefølgen kontoene ble laget, 100 per side med mindre `count` sier noe annet, 200 som mest.

### Hva det ikke gjør

- **Den lar eieren være i fred.** Eieren av instansen står ikke i listen og kan ikke hentes, PATCH-es, slettes eller legges i en gruppe. En e-post som tilhører eieren, er en konflikt.
- **Den beholder alle kontoer.** `DELETE` slår av personen, noe som avslutter øktene, tar dem ut av gruppene og skjuler dem for SCIM. Alt de har laget, og hver revisjonsrad blir stående. Hvis leverandøren oppretter dem igjen med samme adresse, kommer den samme kontoen tilbake, påslått. `active: false` slår av uten å skjule dem.
- **En SCIM-konto har ikke noe passord.** Den logger inn via OIDC, SAML eller LDAP, som kobles til den via adressen.
- **Det rører ikke prosjekter.** SCIM jobber med kontoer og instansroller. Hvem som er i hvilket prosjekt, avgjøres fortsatt her.

### Roller fra grupper

Som standard er en ny konto et medlem, og SCIM endrer aldri noens rolle. For at gruppene skal avgjøre, kobler du gruppenavn til roller:

```
HOTLOOP_CASCADE_SCIM_ROLES="Plant Admins=admin, Plant Members=member"
HOTLOOP_CASCADE_SCIM_DEFAULT_ROLE=member
```

Rollen til en person følger deretter gruppene hver gang et medlemskap endres. Den kraftigste tilordnede rollen vinner, og den som ikke er i noen, får standardrollen. Bare `admin` og `member` kan tilordnes, fordi en leverandør aldri lager en eier. Bruk én kilde til roller. Hvis OIDC eller SAML også tilordner grupper til roller, vinner den som sist endret rollen til en person, så de to konkurrerer.

Leverandøren trenger de samme gruppenavnene og må sende gruppene med medlemmene, slik alle leverandører som støtter SCIM-grupper gjør.
