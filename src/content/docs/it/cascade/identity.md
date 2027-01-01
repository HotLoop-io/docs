---
title: "Identità e accesso"
description: "Ruoli personalizzati, accesso con LDAP, Active Directory e SAML, e provisioning SCIM, tutto incluso in ogni Cascade senza alcun piano a pagamento."
---

Chi entra, e che cosa può fare una volta dentro. Cascade offre tutto questo a tutti. Niente di quanto segue è a pagamento e dietro non c'è alcun controllo di licenza.

Ogni endpoint qui sotto è nel documento OpenAPI in `/api/v1/openapi.json`, e per ognuno esiste un test che lo chiama.

## Ruoli personalizzati

Nell'editor: Impostazioni, Ruoli. Tutti possono leggere i ruoli. Un proprietario o un amministratore crea, modifica ed elimina quelli personalizzati e li assegna alle persone di un progetto dalla stessa schermata.

Un progetto ha quattro ruoli integrati: admin, editor, operator e viewer. Vivono nel codice e non cambiano mai. Quando nessuno ha la misura giusta, si crea un ruolo personalizzato: un nome e un elenco di autorizzazioni del progetto.

Il motivo più comune è un responsabile di linea che può avviare i workflow della sua linea e leggerne le esecuzioni, ma non modifica nulla:

```sh
curl -X POST $CASCADE/api/v1/roles -H "Authorization: Bearer $KEY" \
  -d '{"name":"line-lead","description":"runs the line","permissions":["project.read","workflow.read","workflow.execute","execution.read"]}'
```

Poi si mette una persona in un progetto con quel ruolo, con la stessa chiamata usata per un ruolo integrato:

```sh
curl -X PUT $CASCADE/api/v1/projects/$PROJECT/members/$USER -d '{"role":"line-lead"}'
```

Da sapere:

- `GET /api/v1/permissions` elenca ogni permesso che un ruolo può avere. `GET /api/v1/roles` elenca i quattro ruoli integrati e quelli personalizzati con ciò che ciascuno può fare. Chiunque abbia effettuato l'accesso può leggere entrambi, perché un amministratore di progetto ne ha bisogno per scegliere un ruolo.
- Creare, modificare ed eliminare un ruolo personalizzato spetta a un proprietario o amministratore dell'istanza, con il permesso `role.manage`. Un amministratore di progetto può assegnare un ruolo alle persone del suo progetto, ma non può scriverne uno nuovo, così nessuno si concede più di quanto ha ricevuto.
- Un ruolo contiene solo autorizzazioni di progetto. Non può contenere `user.manage`, `audit.read` né altre autorizzazioni dell'istanza, e chiederne una dà un 400.
- Un nome è fatto da 2 a 40 lettere minuscole, cifre e trattini, e inizia con una lettera. Non si può cambiare dopo, perché membri e account di servizio detengono un ruolo tramite il suo nome. I quattro nomi integrati sono già presi.
- Cambiare le autorizzazioni di un ruolo raggiunge tutti quelli che lo hanno alla richiesta successiva. Nulla è in cache, quindi non c'è alcuna finestra in cui un'autorizzazione revocata funzioni ancora.
- Una chiave di account di servizio può avere un ruolo personalizzato come ruolo di progetto. Gli ambiti di una chiave API continuano a ridurlo.
- Eliminare un ruolo che qualcuno possiede viene rifiutato con un 409, che indica quanti membri e quante chiavi di account di servizio lo hanno. Prima si spostano.
- Le modifiche ai ruoli sono nel registro di controllo come `role.created`, `role.updated` (con le autorizzazioni prima e dopo) e `role.deleted`.

## LDAP e Active Directory

Le persone accedono con il nome e la password che hanno già in stabilimento, da OpenLDAP, 389 Directory Server, FreeIPA o Active Directory. Convive con gli account locali e con OIDC, e resta disattivato finché non imposti `HOTLOOP_CASCADE_LDAP_URL`.

Ecco come va un accesso:

1. Un account di servizio (o una ricerca anonima, se la directory lo consente) trova la persona con il filtro utente.
2. Cerca i gruppi di cui fa parte.
3. È la directory stessa a verificare la password, eseguendo il bind come la persona. Cascade non salva mai quella password e non vede mai un hash di essa. L'account creato qui non ha una password propria, quindi `/login` non accetta mai la password della directory come se fosse locale.
4. L'account viene creato al primo accesso, a meno che tu non lo disattivi. Il suo ruolo segue poi i suoi gruppi a ogni accesso.

Quando è attivo, la pagina di accesso mostra un secondo modulo. La stessa cosa è una sola chiamata, `POST /auth/ldap/login` con `{"username": "...", "password": "..."}`. Un nome sbagliato e una password sbagliata ricevono la stessa risposta. Una password vuota non raggiunge mai la directory, perché la maggior parte delle directory risponde a un bind con password vuota come a un successo.

### Impostazioni

Sono tutte variabili d'ambiente. Con il chart Helm vanno in `env`, e la password del bind in `extraEnv` da un secret.

| Variabile | Che cosa fa |
|---|---|
| `HOTLOOP_CASCADE_LDAP_URL` | `ldap://host:389` oppure `ldaps://host:636`. Lo attiva. |
| `HOTLOOP_CASCADE_LDAP_FLAVOR` | `ldap` (predefinito) oppure `ad`. Sceglie solo i valori predefiniti qui sotto. |
| `HOTLOOP_CASCADE_LDAP_START_TLS` | `true` porta una connessione `ldap://` su canale cifrato prima di inviare qualsiasi cosa. |
| `HOTLOOP_CASCADE_LDAP_CA_FILE` | File PEM delle autorità di cui fidarsi per il certificato della directory. Vuoto significa quelle del sistema. |
| `HOTLOOP_CASCADE_LDAP_TLS_SERVER_NAME` | Il nome per cui il certificato deve essere emesso, quando non è l'host dell'URL. |
| `HOTLOOP_CASCADE_LDAP_BIND_DN` | L'account di servizio che cerca le persone. Vuoto è una ricerca anonima. |
| `HOTLOOP_CASCADE_LDAP_BIND_PASSWORD` oppure `_FILE` | La sua password, o un file che la contiene. Non entrambi. Un DN senza password viene rifiutato, perché sarebbe un bind anonimo. |
| `HOTLOOP_CASCADE_LDAP_USER_BASE` | Obbligatorio. Il DN sotto cui si cercano le persone. |
| `HOTLOOP_CASCADE_LDAP_USER_FILTER` | Trova una persona. `{username}` è ciò che ha digitato, con l'escape. |
| `HOTLOOP_CASCADE_LDAP_GROUP_BASE` | Il DN sotto cui si cercano i gruppi. Vuoto significa nessuna ricerca dei gruppi. |
| `HOTLOOP_CASCADE_LDAP_GROUP_FILTER` | Trova i gruppi di cui fa parte una persona. `{dn}` è il suo DN, `{username}` ciò che ha digitato. |
| `HOTLOOP_CASCADE_LDAP_ID_ATTR`, `_EMAIL_ATTR`, `_NAME_ATTR` | Gli attributi per l'id stabile, l'email e il nome visualizzato. |
| `HOTLOOP_CASCADE_LDAP_ROLES` | Coppie `group=role`, separate da virgole: `supervisors=admin, operators=member`. Un gruppo si indica con il suo `cn` o con il DN completo. Vince il ruolo più potente tra i gruppi di una persona. |
| `HOTLOOP_CASCADE_LDAP_DEFAULT_ROLE` | `member`, `admin` oppure `none`. Con una mappatura dei ruoli il predefinito è `none`, quindi chi non è in nessun gruppo mappato viene respinto. |
| `HOTLOOP_CASCADE_LDAP_JIT` | `false` crea gli account solo a mano. Predefinito `true`. |
| `HOTLOOP_CASCADE_LDAP_NAME` | Come lo chiama il pulsante di accesso. |

I valori predefiniti di `ldap` sono il filtro utente `(&(objectClass=inetOrgPerson)(uid={username}))`, il filtro gruppo `(&(|(objectClass=groupOfNames)(objectClass=groupOfUniqueNames)(objectClass=group))(member={dn}))`, l'id `entryUUID`, l'email `mail` e il nome `cn`.

I valori predefiniti di `ad` trovano un utente tramite `sAMAccountName` o tramite il nome principale utente, quindi `helpdesk` e `helpdesk@plant.example` funzionano entrambi. Un account disabilitato resta fuori dalla ricerca. I gruppi usano la regola di appartenenza annidata (`member:1.2.840.113556.1.4.1941:={dn}`). Chi sta in un gruppo contenuto in un gruppo mappato riceve anch'esso il ruolo. L'id è `objectGUID`, scritto come GUID, l'email `mail` e il nome `displayName`.

### Da sapere

- **Active Directory richiede la cifratura.** Rifiuta un bind semplice su una connessione non cifrata, quindi usa `ldaps://`, oppure `ldap://` con `START_TLS=true`. Cascade verifica il certificato rispetto al file della CA (o alle radici di sistema) e al nome del server, e nessuna impostazione salta il controllo. Una directory che firma da sé il proprio certificato ha bisogno della sua CA in `CA_FILE`.
- **L'account è legato all'id della directory, non al nome.** Rinomina qualcuno nella directory, o spostalo in un'altra unità organizzativa, e qui resta lo stesso account. A chi non ha `mail` non si può creare un account (lo dice l'accesso).
- **La directory è l'autorità per l'indirizzo.** Un account già presente qui con la stessa email viene collegato alla voce della directory la prima volta che quella persona accede. Non serve alcuna verifica aggiuntiva, come per un indirizzo OIDC verificato. Non puntarlo a una directory che non gestisci.
- **Il primo account di un'istanza ne è il proprietario**, comunque venga creato. Si crea prima il proprietario con la configurazione iniziale.
- **Un secondo fattore configurato qui conta ancora.** Una password della directory è un solo fattore. A chi ha un'app di autenticazione o una passkey sul proprio account viene chiesto dopo l'accesso. L'obbligo di MFA a livello di istanza si applica come a tutti.
- **Anche qui le password sbagliate bloccano l'account.** Cinque di fila su un account legato alla directory lo bloccano per un minuto, raddoppiando, come per uno locale. Succede prima che debba intervenire il blocco proprio della directory. Una persona che la directory non conosce, una password sbagliata e un account bloccato finiscono tutti nel registro di audit come `auth.login_failed` o `auth.login_refused`. Una persona che la directory ha lasciato passare e che Cascade ha respinto (nessun gruppo, nessuna email, JIT disattivato) è `auth.sso_refused`.
- **Una directory che non risponde è un errore del server, non una password sbagliata.** L'accesso dice che la directory non ha risposto, e il log contiene il dettaglio.
- Ogni chiamata alla directory è limitata a quindici secondi. Solo una persona può corrispondere al filtro utente, e due corrispondenze sono un rifiuto che nomina il problema, non la scelta della prima.

## SAML

Single sign-on con qualsiasi identity provider SAML 2.0. Cascade è il service provider. Convive con gli account locali, OIDC e LDAP, ed è spento finché non si indicano i metadati del provider.

I passaggi:

1. Cascade pubblica i propri metadati in `/auth/saml/metadata`. Si danno al provider, oppure si inseriscono i due valori che contengono: l'entity id e l'assertion consumer service, `<public url>/auth/saml/acs`, binding HTTP-POST.
2. Si imposta `HOTLOOP_CASCADE_SAML_IDP_METADATA_URL` con l'indirizzo dei metadati del provider (qualcosa come `https://sso.plant.example/saml/metadata`), oppure `HOTLOOP_CASCADE_SAML_IDP_METADATA_FILE` con lo stesso documento salvato su disco.
3. La pagina di accesso mostra un pulsante "Accedi con". Porta a `/auth/saml/start`.

Al ritorno controlla cinque cose: la firma della risposta rispetto al certificato del provider nei suoi metadati, il destinatario, la finestra temporale, che risponda a una richiesta avviata da questo browser e che l'accesso sia stato avviato in questo browser. Una risposta che nessuno ha chiesto (un accesso avviato dal provider) viene rifiutata. Lo stato di ogni accesso vale una sola volta, quindi una risposta catturata non può essere riproposta.

| Variabile | Che cosa fa |
|---|---|
| `HOTLOOP_CASCADE_SAML_IDP_METADATA_URL` oppure `_FILE` | I metadati del provider. Uno dei due attiva SAML; non entrambi. |
| `HOTLOOP_CASCADE_SAML_ENTITY_ID` | Come questa istanza si presenta al provider. Predefinito: il suo URL dei metadati. |
| `HOTLOOP_CASCADE_SAML_KEY_FILE` e `_CERT_FILE` | La coppia di chiavi di questa istanza, PEM, RSA o EC. Entrambe o nessuna. Predefinito: una coppia creata al primo avvio come `saml-sp.key` e `saml-sp.crt` nella directory dei dati, e conservata. |
| `HOTLOOP_CASCADE_SAML_SIGN_REQUESTS` | `true` firma ogni richiesta che Cascade invia. Il provider deve conoscere il certificato. Predefinito `false`. |
| `HOTLOOP_CASCADE_SAML_NAMEID_FORMAT` | Con che cosa Cascade chiede al provider di identificare le persone: `persistent` (predefinito), `email` oppure `unspecified`. |
| `HOTLOOP_CASCADE_SAML_SUBJECT_ATTR` | Un attributo che identifica la persona al posto del NameID. |
| `HOTLOOP_CASCADE_SAML_EMAIL_ATTR`, `_NAME_ATTR`, `_GROUPS_ATTR` | Quali attributi contengono l'email, il nome visualizzato e i gruppi. |
| `HOTLOOP_CASCADE_SAML_ROLES`, `_DEFAULT_ROLE`, `_JIT`, `_NAME` | Come per LDAP: le coppie gruppo-ruolo, il ruolo per chi non è in nessuno, se l'account viene creato al primo accesso e il nome del pulsante. |

Senza le impostazioni degli attributi, Cascade cerca i nomi comuni. L'email è `email`, `mail`, `emailAddress`, l'object id LDAP `urn:oid:0.9.2342.19200300.100.1.3` o l'URI di claim `.../claims/emailaddress`. Ripiega sul NameID quando è un indirizzo. Il nome è `displayName`, `name`, oppure nome e cognome. I gruppi sono `groups`, `group`, `memberOf`, l'URI `.../claims/Group` e il claim dei gruppi di Microsoft.

Da sapere:

- **Chiedi un id persistente.** Un account è legato al NameID, e uno transitorio cambia a ogni accesso. Cascade ne chiede uno persistente. Rifiuta uno transitorio con un messaggio che lo spiega, così non crea mai un nuovo account a ogni accesso. Se il tuo provider può inviare solo un id transitorio, indica in `SUBJECT_ATTR` un attributo stabile.
- **Il provider è l'autorità per l'indirizzo.** Come con LDAP, il primo accesso SAML collega un account esistente con la stessa email.
- **Dietro un proxy, imposta `HOTLOOP_CASCADE_PUBLIC_URL` sull'indirizzo che usano le persone.** Il provider invia il suo POST all'URL del consumer delle asserzioni costruito da quell'indirizzo.
- **Usa HTTPS.** Il provider risponde con un POST da un altro sito, quindi il cookie che lega un accesso al suo browser viaggia tra siti diversi. I browser lo permettono solo su una connessione sicura.
- **Con più di un pod** serve la stessa coppia di chiavi su tutti. Mettila in un secret e indicala con `KEY_FILE` e `CERT_FILE`, altrimenti ogni pod ne crea una sua.
- Un secondo fattore configurato qui conta ancora dopo un accesso SAML. L'autenticazione a più fattori del provider non lo sostituisce mai.
- Il single logout non è supportato. Uscire termina la sessione qui.

## La dashboard EmberNET

Apri Cascade dalla dashboard EmberNET e sei già dentro. La dashboard garantisce per te a ogni richiesta, e Cascade verifica la prova. Convive con gli account locali, OIDC, LDAP e SAML. Resta disattivata finché non dai a Cascade la chiave pubblica della dashboard.

La dashboard firma un token di breve durata con una chiave che solo lei possiede e lo invia nell'header `X-Embernet-Assertion`. Cascade verifica la firma con la metà pubblica, quindi nessun altro pod del cluster può falsificarlo. Il token indica te, il tuo tenant, l'unica app per cui è stato creato e il tuo ruolo nella dashboard. Cascade rifiuta un token per un'altra app o un altro tenant, uno scaduto e uno firmato da una chiave diversa. HotLoop Gateway e Flow eseguono lo stesso controllo con lo stesso codice.

| Variabile | Cosa fa |
|---|---|
| `HOTLOOP_CASCADE_DASHBOARD_PUBLIC_KEY_FILE` | La chiave pubblica della dashboard, PEM, ECDSA P-256. Impostarla attiva l'accesso dalla dashboard. |
| `HOTLOOP_CASCADE_DASHBOARD_AUDIENCE` | `<tenant>/<release>`, l'app per cui la dashboard firma il token. Obbligatoria. |
| `HOTLOOP_CASCADE_DASHBOARD_ISSUER`, `_HEADER` | L'emittente e l'header che usa la dashboard. I valori predefiniti sono `embernet-dashboard` e `X-Embernet-Assertion`. |
| `HOTLOOP_CASCADE_DASHBOARD_ROLES`, `_DEFAULT_ROLE`, `_JIT`, `_NAME` | Come per LDAP: le coppie ruolo della dashboard e ruolo Cascade, il ruolo per chi non rientra in nessuna, se un account viene creato al primo accesso e il nome. |
| `HOTLOOP_CASCADE_DASHBOARD_TRUST_MFA` | `true` conta l'accesso della dashboard come secondo fattore, perché la dashboard ne ha già chiesto uno. Predefinito `true`. |

Da sapere:

- **Il tuo ruolo nella dashboard ti segue.** Cambia un ruolo nella dashboard e il tuo ruolo in Cascade cambia alla richiesta successiva. Un account viene creato la prima volta che apri Cascade. Il primo account di un'istanza vuota è il proprietario.
- **La pagina si apre nel frame della dashboard.** Con l'accesso dalla dashboard attivo, le pagine di Cascade accettano un frame, e il resto della content policy resta com'è.
- **Tutto il resto resta qui.** SAML, LDAP, SCIM e il registro di audit funzionano allo stesso modo. Ogni accesso dalla dashboard è nel registro di audit come `auth.login` con il metodo `sso`.

## SCIM

Nell'editor, Impostazioni, Accesso e SCIM mostra se SCIM è attivo, l'URL di base da dare al provider e i token. Un pulsante ne crea uno (mostrato una sola volta) e un altro ne revoca uno. LDAP, SAML e OpenID Connect si impostano nell'ambiente dell'istanza all'avvio. La stessa schermata mostra quali sono attivi e dove punta un provider (gli URL dei metadati SAML e dell'ACS), e lascia la modifica all'ambiente.

SCIM è il modo in cui un identity provider mantiene gli account allineati alla sua directory. Crea una persona quando arriva, la modifica quando cambia ruolo, la disattiva quando se ne va e mantiene i gruppi. Cascade è il server SCIM (RFC 7643 e 7644, versione 2.0) e il provider è il client. È costruito secondo ciò che dicono le RFC e ciò che inviano i comuni identity provider. Ogni release viene provata con scim2-tester, un client SCIM di un altro team che esegue tutti i controlli che ha. È disattivato finché non imposti `HOTLOOP_CASCADE_SCIM=true`.

Come configurarlo:

1. Si attiva con `HOTLOOP_CASCADE_SCIM=true` e si riavvia.
2. Crea un token per il provider, come proprietario o amministratore dell'istanza: `POST /api/v1/scim-tokens` con `{"name": "plant directory"}`. Il `secret` nella risposta (inizia con `hlcs_`) viene mostrato una sola volta, quindi mettilo subito nel provider. `GET /api/v1/scim-tokens` li elenca con la data dell'ultimo utilizzo di ciascuno, e `DELETE /api/v1/scim-tokens/{token}` ne revoca uno. Per creare un token serve una persona con l'accesso effettuato. Una chiave API non può crearne uno, così una chiave trapelata non può generarne altri.
3. Si dà al provider l'URL di base, `<public url>/scim/v2`, e il token come bearer token.

Ogni chiamata richiede il token, e ogni risposta è `application/scim+json`. Le chiamate finiscono nel registro di audit con il nome del token come attore, quindi `user.created`, `user.disabled` e gli altri indicano quale provider li ha eseguiti. Gli eventi SCIM sono `scim.user_deleted`, `scim.group_created`, `scim.group_updated` e `scim.group_deleted`.

### Che cosa offre

`/ServiceProviderConfig`, `/ResourceTypes` e `/Schemas` dicono cosa è supportato, e solo ciò che è vero. Cioè filtri e PATCH, senza operazioni bulk, senza ordinamento, senza ETag e senza cambi di password.

| Risorsa | Chiamate |
|---|---|
| `/Users` | `GET` (elenco, con `filter`, `startIndex`, `count`, `attributes`, `excludedAttributes`), `POST`, `GET /{id}`, `PUT /{id}`, `PATCH /{id}`, `DELETE /{id}` |
| `/Groups` | lo stesso |
| `/.search`, `/Users/.search`, `/Groups/.search` | `POST` con la query nel corpo |

- **Un utente** è `userName`, `externalId`, `name` (`formatted`, `givenName`, `familyName`), `displayName`, `emails` e `active`. L'email dell'account è quella primaria, altrimenti quella di lavoro, altrimenti la prima, altrimenti `userName` quando è un indirizzo. Tutto ciò che non ha un indirizzo è un 400. Ciò che il provider invia viene restituito così com'è stato inviato: un nome che non ha inviato non viene inventato. `groups` torna in sola lettura.
- **Un gruppo** è `displayName`, `externalId` e `members`, ogni membro l'id di un utente. Un membro che non è un utente è un 400.
- **I filtri** usano la sintassi completa, cioè `eq ne co sw ew gt ge lt le pr`, `and`, `or`, `not`, le parentesi e `attr[filter]`. Il confronto ignora maiuscole e minuscole tranne per `id` e `externalId`. Un filtro errato è un 400 con `scimType: invalidFilter`.
- **PATCH** accetta `add`, `replace` e `remove` con o senza percorso, in qualsiasi capitalizzazione. Legge percorsi di valore come `emails[type eq "work"].value` e `members[value eq "id"]`, e un booleano come `true` o come la stringa `"False"` che alcuni provider inviano. Cambia esattamente ciò che cambia un PUT.
- **Gli elenchi** seguono l'ordine di creazione degli account, 100 per pagina salvo che `count` dica altro, 200 al massimo.

### Che cosa non farà

- **Lascia in pace il proprietario.** Il proprietario dell'istanza non è nell'elenco e non può essere letto, modificato con PATCH, eliminato o inserito in un gruppo. Un'email che appartiene al proprietario è un conflitto.
- **Conserva ogni account.** `DELETE` disattiva la persona, il che chiude le sue sessioni, la toglie dai suoi gruppi e la nasconde a SCIM. Tutto ciò che ha creato e ogni riga di audit restano. Se il provider la ricrea con lo stesso indirizzo, torna lo stesso account, attivato. `active: false` fa la disattivazione senza nasconderla.
- **Un account SCIM non ha una password.** Accede tramite OIDC, SAML o LDAP, che si collegano a esso tramite l'indirizzo.
- **Non tocca i progetti.** SCIM lavora con gli account e con i ruoli dell'istanza. Chi è in quale progetto si decide ancora qui.

### Ruoli dai gruppi

Per impostazione predefinita un nuovo account è un membro e SCIM non cambia mai il ruolo di nessuno. Perché decidano i gruppi, si associano i nomi dei gruppi ai ruoli:

```
HOTLOOP_CASCADE_SCIM_ROLES="Plant Admins=admin, Plant Members=member"
HOTLOOP_CASCADE_SCIM_DEFAULT_ROLE=member
```

Il ruolo di una persona segue poi i suoi gruppi a ogni cambio di appartenenza. Vince il ruolo mappato più potente, e chi non è in nessuno riceve quello predefinito. Si possono mappare solo `admin` e `member`, perché un provider non crea mai un proprietario. Usa una sola fonte di ruoli. Se anche OIDC o SAML mappano gruppi a ruoli, vince chi ha cambiato per ultimo il ruolo di una persona, quindi i due si contendono il risultato.

Il provider ha bisogno degli stessi nomi di gruppo e deve inviare i gruppi con i loro membri, come fa ogni provider che supporta i gruppi SCIM.
