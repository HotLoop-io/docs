---
title: "Identität und Zugriff"
description: "Eigene Rollen, Anmeldung mit LDAP, Active Directory und SAML sowie SCIM-Provisionierung, alles in jedem Cascade enthalten, ohne kostenpflichtige Stufe."
---

Wer hineinkommt und was er danach tun darf. Cascade liefert all das an alle aus. Nichts davon ist kostenpflichtig, und dahinter steckt keine Lizenzprüfung.

Jeder Endpoint unten steht im OpenAPI-Dokument unter `/api/v1/openapi.json`, und zu jedem gibt es einen Test, der ihn aufruft.

## Eigene Rollen

Im Editor: Einstellungen, Rollen. Jeder kann die Rollen lesen. Ein Eigentümer oder Administrator erstellt, ändert und löscht eigene Rollen und weist sie Personen eines Projekts über dieselbe Ansicht zu.

Ein Projekt hat vier eingebaute Rollen: admin, editor, operator und viewer. Sie stecken im Code und ändern sich nie. Wenn keine davon passt, legen Sie eine eigene Rolle an: ein Name und eine Liste von Projektberechtigungen.

Der übliche Grund ist ein Linienleiter, der die Workflows seiner Linie starten und deren Läufe lesen, aber nichts bearbeiten darf:

```sh
curl -X POST $CASCADE/api/v1/roles -H "Authorization: Bearer $KEY" \
  -d '{"name":"line-lead","description":"runs the line","permissions":["project.read","workflow.read","workflow.execute","execution.read"]}'
```

Dann nehmen Sie jemanden mit dieser Rolle in ein Projekt auf, mit demselben Aufruf wie bei einer eingebauten Rolle:

```sh
curl -X PUT $CASCADE/api/v1/projects/$PROJECT/members/$USER -d '{"role":"line-lead"}'
```

Das sollten Sie wissen:

- `GET /api/v1/permissions` listet jede Berechtigung auf, die eine Rolle tragen kann. `GET /api/v1/roles` listet die vier eingebauten und die eigenen Rollen mit dem auf, was jede darf. Jeder Angemeldete kann beides lesen, weil ein Projektadministrator sie braucht, um eine Rolle auszuwählen.
- Eigene Rollen zu erstellen, zu ändern und zu löschen ist Sache eines Instanz-Eigentümers oder -Administrators, mit der Berechtigung `role.manage`. Ein Projektadministrator kann Personen in seinem Projekt eine Rolle zuweisen, aber keine neue schreiben, damit sich niemand mehr gibt, als er bekommen hat.
- Eine Rolle trägt nur Projektberechtigungen. Sie kann weder `user.manage` noch `audit.read` noch eine andere Instanzberechtigung tragen, und eine solche anzufordern ergibt einen 400.
- Ein Name besteht aus 2 bis 40 Kleinbuchstaben, Ziffern und Bindestrichen und beginnt mit einem Buchstaben. Er lässt sich später nicht ändern, weil Mitglieder und Servicekonten eine Rolle über ihren Namen halten. Die vier eingebauten Namen sind vergeben.
- Eine Änderung der Berechtigungen einer Rolle erreicht alle, die sie halten, bei ihrer nächsten Anfrage. Nichts wird zwischengespeichert, daher gibt es kein Zeitfenster, in dem eine entzogene Berechtigung noch funktioniert.
- Ein Dienstkonto-Schlüssel kann eine eigene Rolle als Projektrolle tragen. Die Scopes eines API-Schlüssels schränken sie weiterhin ein.
- Das Löschen einer Rolle, die jemand hält, wird mit 409 abgelehnt, mit der Zahl der Mitglieder und Servicekonto-Schlüssel, die sie halten. Verschieben Sie diese zuerst.
- Rollenänderungen stehen im Audit-Protokoll als `role.created`, `role.updated` (mit den Berechtigungen vorher und nachher) und `role.deleted`.

## LDAP und Active Directory

Ihre Leute melden sich mit dem Namen und dem Passwort an, die sie im Werk schon haben, aus OpenLDAP, 389 Directory Server, FreeIPA oder Active Directory. Es läuft neben den lokalen Konten und neben OIDC und bleibt aus, bis Sie `HOTLOOP_CASCADE_LDAP_URL` setzen.

So läuft eine Anmeldung ab:

1. Ein Servicekonto (oder eine anonyme Suche, wenn Ihr Verzeichnis sie erlaubt) findet die Person mit dem Benutzerfilter.
2. Es schlägt die Gruppen nach, in denen sie ist.
3. Das Verzeichnis selbst prüft das Passwort, indem es sich als die Person bindet. Cascade speichert dieses Passwort nie und sieht nie einen Hash davon. Das hier angelegte Konto hat kein eigenes Passwort, darum akzeptiert `/login` das Verzeichnispasswort nie als lokales Passwort.
4. Das Konto wird bei der ersten Anmeldung angelegt, sofern Sie das nicht abschalten. Die Rolle folgt danach bei jeder Anmeldung den Gruppen.

Ist es eingeschaltet, zeigt die Anmeldeseite ein zweites Formular. Dasselbe ist ein einziger Aufruf, `POST /auth/ldap/login` mit `{"username": "...", "password": "..."}`. Ein falscher Name und ein falsches Passwort bekommen dieselbe Antwort. Ein leeres Passwort erreicht das Verzeichnis nie, denn die meisten Verzeichnisse beantworten einen Bind mit leerem Passwort als Erfolg.

### Einstellungen

Alle sind Umgebungsvariablen. Beim Helm-Chart gehören sie in `env`, das Bind-Passwort in `extraEnv` aus einem Secret.

| Variable | Was sie bewirkt |
|---|---|
| `HOTLOOP_CASCADE_LDAP_URL` | `ldap://host:389` oder `ldaps://host:636`. Schaltet es ein. |
| `HOTLOOP_CASCADE_LDAP_FLAVOR` | `ldap` (Standard) oder `ad`. Wählt nur die Standardwerte unten. |
| `HOTLOOP_CASCADE_LDAP_START_TLS` | `true` stuft eine `ldap://`-Verbindung auf Verschlüsselung hoch, bevor etwas gesendet wird. |
| `HOTLOOP_CASCADE_LDAP_CA_FILE` | PEM-Datei der Stellen, denen für das Zertifikat des Verzeichnisses vertraut wird. Leer heißt die des Systems. |
| `HOTLOOP_CASCADE_LDAP_TLS_SERVER_NAME` | Der Name, auf den das Zertifikat ausgestellt sein muss, wenn er nicht der Host in der URL ist. |
| `HOTLOOP_CASCADE_LDAP_BIND_DN` | Das Servicekonto, das Personen nachschlägt. Leer ist eine anonyme Suche. |
| `HOTLOOP_CASCADE_LDAP_BIND_PASSWORD` oder `_FILE` | Sein Passwort oder eine Datei, die es enthält. Nicht beides. Ein DN ohne Passwort wird abgelehnt, da es ein anonymer Bind wäre. |
| `HOTLOOP_CASCADE_LDAP_USER_BASE` | Pflicht. Der DN, unter dem Personen gesucht werden. |
| `HOTLOOP_CASCADE_LDAP_USER_FILTER` | Findet eine Person. `{username}` ist, was sie eingegeben hat, maskiert. |
| `HOTLOOP_CASCADE_LDAP_GROUP_BASE` | Der DN, unter dem Gruppen gesucht werden. Leer heißt keine Gruppensuche. |
| `HOTLOOP_CASCADE_LDAP_GROUP_FILTER` | Findet die Gruppen einer Person. `{dn}` ist ihr DN, `{username}` das, was sie eingegeben hat. |
| `HOTLOOP_CASCADE_LDAP_ID_ATTR`, `_EMAIL_ATTR`, `_NAME_ATTR` | Die Attribute für die stabile ID, die E-Mail und den Anzeigenamen. |
| `HOTLOOP_CASCADE_LDAP_ROLES` | Paare `group=role`, durch Kommas getrennt: `supervisors=admin, operators=member`. Eine Gruppe wird über ihr `cn` oder ihren vollständigen DN benannt. Die mächtigste Rolle unter den Gruppen einer Person gewinnt. |
| `HOTLOOP_CASCADE_LDAP_DEFAULT_ROLE` | `member`, `admin` oder `none`. Mit einer Rollenzuordnung ist der Standard `none`, wer also in keiner zugeordneten Gruppe ist, wird abgewiesen. |
| `HOTLOOP_CASCADE_LDAP_JIT` | `false` legt Konten nur von Hand an. Standard `true`. |
| `HOTLOOP_CASCADE_LDAP_NAME` | Wie die Anmeldeschaltfläche es nennt. |

Die Standardwerte für `ldap` sind der Benutzerfilter `(&(objectClass=inetOrgPerson)(uid={username}))`, der Gruppenfilter `(&(|(objectClass=groupOfNames)(objectClass=groupOfUniqueNames)(objectClass=group))(member={dn}))`, die ID `entryUUID`, die E-Mail `mail` und der Name `cn`.

Die Standardwerte für `ad` finden einen Benutzer über `sAMAccountName` oder über den Benutzerprinzipalnamen, sodass `helpdesk` und `helpdesk@plant.example` beide funktionieren. Ein deaktiviertes Konto bleibt aus der Suche draußen. Gruppen nutzen die Regel für verschachtelte Mitgliedschaft (`member:1.2.840.113556.1.4.1941:={dn}`). Wer in einer Gruppe steckt, die in einer zugeordneten Gruppe liegt, bekommt die Rolle ebenfalls. Die ID ist `objectGUID`, als GUID geschrieben, die E-Mail `mail` und der Name `displayName`.

### Das sollten Sie wissen

- **Active Directory verlangt Verschlüsselung.** Es lehnt einen einfachen Bind auf einer unverschlüsselten Verbindung ab, verwenden Sie also `ldaps://` oder `ldap://` mit `START_TLS=true`. Cascade prüft das Zertifikat gegen die CA-Datei (oder die Systemstammzertifikate) und gegen den Servernamen, und keine Einstellung überspringt diese Prüfung. Ein Verzeichnis, das sein Zertifikat selbst signiert, braucht seine CA in `CA_FILE`.
- **Das Konto hängt an der ID des Verzeichnisses, nicht am Namen.** Benennen Sie jemanden im Verzeichnis um oder verschieben Sie ihn in eine andere OU, bleibt er hier dasselbe Konto. Wer kein `mail` hat, bekommt kein Konto (die Anmeldung sagt es).
- **Das Verzeichnis ist die maßgebliche Quelle für die Adresse.** Ein hier schon vorhandenes Konto mit derselben E-Mail wird bei der ersten Anmeldung dieser Person mit dem Verzeichniseintrag verknüpft. Eine zusätzliche Verifizierung ist nicht nötig, genau wie bei einer verifizierten OIDC-Adresse. Zeigen Sie das nicht auf ein Verzeichnis, das Sie nicht selbst betreiben.
- **Das erste Konto einer Instanz ist ihr Eigentümer**, wie auch immer es angelegt wird. Legen Sie den Eigentümer zuerst mit der Einrichtung an.
- **Ein hier eingerichteter zweiter Faktor zählt weiterhin.** Ein Verzeichnispasswort ist ein Faktor. Wer eine Authenticator-App oder einen Passkey am Konto hat, wird nach der Anmeldung danach gefragt. Die instanzweite MFA-Pflicht gilt wie für alle.
- **Falsche Passwörter sperren das Konto auch hier.** Fünf in Folge auf einem mit dem Verzeichnis verknüpften Konto sperren es für eine Minute, mit Verdopplung, genau wie bei einem lokalen. Das geschieht, bevor die eigene Sperre des Verzeichnisses greifen muss. Eine dem Verzeichnis unbekannte Person, ein falsches Passwort und ein gesperrtes Konto stehen alle im Audit-Log als `auth.login_failed` oder `auth.login_refused`. Eine Person, die das Verzeichnis durchgelassen hat und die Cascade abgewiesen hat (keine Gruppe, keine E-Mail, JIT aus), ist `auth.sso_refused`.
- **Ein ausgefallenes Verzeichnis ist ein Serverfehler, kein falsches Passwort.** Die Anmeldung meldet, dass das Verzeichnis nicht geantwortet hat, und das Log enthält die Details.
- Jeder Aufruf des Verzeichnisses ist auf fünfzehn Sekunden begrenzt. Nur eine Person darf auf den Benutzerfilter passen, und zwei Treffer sind eine Ablehnung, die das Problem benennt, keine Auswahl des ersten.

## SAML

Single Sign-on über jeden SAML-2.0-Identity-Provider. Cascade ist der Service Provider. Es steht neben lokalen Konten, OIDC und LDAP und ist aus, bis Sie die Metadaten des Providers nennen.

Die Schritte:

1. Cascade veröffentlicht seine eigenen Metadaten unter `/auth/saml/metadata`. Geben Sie sie dem Provider, oder tragen Sie die beiden Werte ein, die sie enthalten: die Entity-ID und den Assertion Consumer Service, `<public url>/auth/saml/acs`, HTTP-POST-Binding.
2. Setzen Sie `HOTLOOP_CASCADE_SAML_IDP_METADATA_URL` auf die Metadatenadresse des Providers (etwa `https://sso.plant.example/saml/metadata`) oder `HOTLOOP_CASCADE_SAML_IDP_METADATA_FILE` auf dasselbe auf Platte gespeicherte Dokument.
3. Die Anmeldeseite zeigt eine Schaltfläche „Anmelden mit“. Sie führt zu `/auth/saml/start`.

Es prüft auf dem Rückweg fünf Dinge: die Signatur der Antwort gegen das Zertifikat des Anbieters in seinen Metadaten, die Zielgruppe, das Zeitfenster, dass sie eine von diesem Browser gestartete Anfrage beantwortet und dass die Anmeldung in diesem Browser gestartet wurde. Eine Antwort, die niemand angefordert hat (eine beim Anbieter gestartete Anmeldung), wird abgelehnt. Der Zustand jeder Anmeldung gilt nur einmal, sodass eine abgefangene Antwort nicht erneut abgespielt werden kann.

| Variable | Was sie bewirkt |
|---|---|
| `HOTLOOP_CASCADE_SAML_IDP_METADATA_URL` oder `_FILE` | Die Metadaten des Providers. Eine von beiden schaltet SAML ein; nicht beide. |
| `HOTLOOP_CASCADE_SAML_ENTITY_ID` | Wie sich diese Instanz gegenüber dem Provider benennt. Standard: ihre Metadaten-URL. |
| `HOTLOOP_CASCADE_SAML_KEY_FILE` und `_CERT_FILE` | Das Schlüsselpaar dieser Instanz, PEM, RSA oder EC. Beide oder keines. Standard: ein beim ersten Start erzeugtes Paar als `saml-sp.key` und `saml-sp.crt` im Datenverzeichnis, das erhalten bleibt. |
| `HOTLOOP_CASCADE_SAML_SIGN_REQUESTS` | `true` signiert jede Anfrage, die Cascade sendet. Dem Provider muss das Zertifikat mitgeteilt werden. Standard `false`. |
| `HOTLOOP_CASCADE_SAML_NAMEID_FORMAT` | Womit Cascade den Provider bittet, Personen zu identifizieren: `persistent` (Standard), `email` oder `unspecified`. |
| `HOTLOOP_CASCADE_SAML_SUBJECT_ATTR` | Ein Attribut, das die Person statt der NameID identifiziert. |
| `HOTLOOP_CASCADE_SAML_EMAIL_ATTR`, `_NAME_ATTR`, `_GROUPS_ATTR` | Welche Attribute E-Mail, Anzeigenamen und Gruppen enthalten. |
| `HOTLOOP_CASCADE_SAML_ROLES`, `_DEFAULT_ROLE`, `_JIT`, `_NAME` | Dasselbe wie bei LDAP: die Paare Gruppe zu Rolle, die Rolle für alle in keiner, ob bei der ersten Anmeldung ein Konto angelegt wird, und der Name der Schaltfläche. |

Ohne die Attributeinstellungen sucht Cascade nach den gängigen Namen. Die E-Mail ist `email`, `mail`, `emailAddress`, die LDAP-Objekt-ID `urn:oid:0.9.2342.19200300.100.1.3` oder die Claim-URI `.../claims/emailaddress`. Es fällt auf die NameID zurück, wenn sie eine Adresse ist. Der Name ist `displayName`, `name` oder Vor- und Nachname. Gruppen sind `groups`, `group`, `memberOf`, die URI `.../claims/Group` und der Microsoft-Gruppen-Claim.

Das sollten Sie wissen:

- **Fordern Sie eine persistente ID an.** Ein Konto hängt an der NameID, und eine transiente ändert sich bei jeder Anmeldung. Cascade fordert eine persistente an. Eine transiente lehnt es mit einer entsprechenden Meldung ab, sodass es nie bei jeder Anmeldung ein neues Konto anlegt. Kann Ihr Anbieter nur eine transiente ID senden, nennen Sie in `SUBJECT_ATTR` ein Attribut, das stabil ist.
- **Der Anbieter ist die maßgebliche Quelle für die Adresse.** Wie bei LDAP verknüpft die erste SAML-Anmeldung ein vorhandenes Konto mit derselben E-Mail.
- **Setzen Sie hinter einem Proxy `HOTLOOP_CASCADE_PUBLIC_URL` auf die Adresse, die Ihre Leute nutzen.** Der Anbieter sendet per POST an die Assertion-Consumer-URL, die aus dieser Adresse gebildet wird.
- **Nutzen Sie HTTPS.** Der Anbieter antwortet mit einem POST von einer anderen Website, das Cookie, das eine Anmeldung an ihren Browser bindet, wandert also über Websites hinweg. Browser erlauben das nur über eine sichere Verbindung.
- **Bei mehr als einem Pod** braucht jeder dasselbe Schlüsselpaar. Legen Sie es in ein Secret und benennen Sie es mit `KEY_FILE` und `CERT_FILE`, sonst erzeugt jeder Pod sein eigenes.
- Ein hier eingerichteter zweiter Faktor zählt nach einer SAML-Anmeldung weiterhin. Die Multi-Faktor-Authentifizierung des Anbieters ersetzt ihn nie.
- Single Logout wird nicht unterstützt. Das Abmelden beendet die Sitzung hier.

## Das EmberNET-Dashboard

Öffnen Sie Cascade aus dem EmberNET-Dashboard, und Sie sind schon angemeldet. Das Dashboard bürgt bei jeder Anfrage für Sie, und Cascade prüft den Nachweis. Es läuft neben lokalen Konten, OIDC, LDAP und SAML. Es bleibt aus, bis Sie Cascade den öffentlichen Schlüssel des Dashboards geben.

Das Dashboard signiert ein kurzlebiges Token mit einem Schlüssel, den nur es besitzt, und sendet es im Header `X-Embernet-Assertion`. Cascade prüft die Signatur mit der öffentlichen Hälfte, sodass kein anderer Pod im Cluster es fälschen kann. Das Token nennt Sie, Ihren Tenant, die eine App, für die es ausgestellt wurde, und Ihre Dashboard-Rolle. Cascade weist ein Token für eine andere App oder einen anderen Tenant zurück, ein abgelaufenes und eines, das mit einem anderen Schlüssel signiert wurde. HotLoop Gateway und Flow führen dieselbe Prüfung mit demselben Code aus.

| Variable | Was sie bewirkt |
|---|---|
| `HOTLOOP_CASCADE_DASHBOARD_PUBLIC_KEY_FILE` | Der öffentliche Schlüssel des Dashboards, PEM, ECDSA P-256. Wird er gesetzt, ist die Anmeldung über das Dashboard eingeschaltet. |
| `HOTLOOP_CASCADE_DASHBOARD_AUDIENCE` | `<tenant>/<release>`, die App, für die das Dashboard das Token signiert. Erforderlich. |
| `HOTLOOP_CASCADE_DASHBOARD_ISSUER`, `_HEADER` | Aussteller und Header, die das Dashboard verwendet. Die Standardwerte sind `embernet-dashboard` und `X-Embernet-Assertion`. |
| `HOTLOOP_CASCADE_DASHBOARD_ROLES`, `_DEFAULT_ROLE`, `_JIT`, `_NAME` | Dasselbe wie bei LDAP: Paare aus Dashboard-Rolle und Cascade-Rolle, die Rolle für alle, die in keiner sind, ob beim ersten Login ein Konto angelegt wird, und der Name. |
| `HOTLOOP_CASCADE_DASHBOARD_TRUST_MFA` | `true` zählt die Anmeldung über das Dashboard als zweiten Faktor, weil das Dashboard schon einen verlangt hat. Standard ist `true`. |

Wissenswert:

- **Ihre Dashboard-Rolle folgt Ihnen.** Ändern Sie eine Rolle im Dashboard, ändert sich Ihre Cascade-Rolle bei Ihrer nächsten Anfrage. Ein Konto wird angelegt, wenn Sie Cascade zum ersten Mal öffnen. Das erste Konto einer leeren Instanz ist der Eigentümer.
- **Die Seite öffnet sich im Frame des Dashboards.** Bei eingeschalteter Dashboard-Anmeldung akzeptieren die Seiten von Cascade einen Frame, und der Rest der Content-Policy bleibt, wie er ist.
- **Alles andere bleibt hier.** SAML, LDAP, SCIM und das Audit-Log funktionieren genauso. Jede Dashboard-Anmeldung steht im Audit-Log als `auth.login` mit der Methode `sso`.

## SCIM

Im Editor zeigt Einstellungen, Anmeldung und SCIM, ob SCIM eingeschaltet ist, welche Basis-URL Sie dem Anbieter geben, und die Tokens. Eine Schaltfläche erzeugt eines (es wird einmal angezeigt), eine andere widerruft eines. LDAP, SAML und OpenID Connect werden beim Start in der Umgebung der Instanz gesetzt. Dieselbe Ansicht zeigt, welche aktiv sind und wohin ein Anbieter zeigt (die SAML-Metadaten- und ACS-URLs), und überlässt das Ändern der Umgebung.

SCIM ist der Weg, auf dem ein Identitätsanbieter Konten mit seinem Verzeichnis abgleicht. Es legt eine Person an, wenn sie dazukommt, ändert sie, wenn sie wechselt, schaltet sie ab, wenn sie geht, und pflegt Gruppen. Cascade ist der SCIM-Server (RFC 7643 und 7644, Version 2.0), und der Anbieter ist der Client. Es ist nach dem gebaut, was die RFCs sagen und was die gängigen Identitätsanbieter senden. Jede Version wird mit scim2-tester geprüft, einem SCIM-Client eines anderen Teams, der jede Prüfung ausführt, die er hat. Es ist aus, bis Sie `HOTLOOP_CASCADE_SCIM=true` setzen.

So richten Sie es ein:

1. Schalten Sie es mit `HOTLOOP_CASCADE_SCIM=true` ein und starten Sie neu.
2. Erstellen Sie ein Token für den Anbieter, als Instanz-Eigentümer oder -Administrator: `POST /api/v1/scim-tokens` mit `{"name": "plant directory"}`. Das `secret` in der Antwort (es beginnt mit `hlcs_`) wird nur einmal angezeigt, tragen Sie es also sofort beim Anbieter ein. `GET /api/v1/scim-tokens` listet die Tokens mit dem Zeitpunkt der letzten Nutzung auf, und `DELETE /api/v1/scim-tokens/{token}` widerruft eines. Zum Erstellen eines Tokens muss eine Person angemeldet sein. Ein API-Schlüssel kann keines erstellen, sodass ein durchgesickerter Schlüssel keine weiteren erzeugen kann.
3. Geben Sie dem Provider die Basis-URL, `<public url>/scim/v2`, und das Token als Bearer-Token.

Jeder Aufruf braucht das Token, und jede Antwort ist `application/scim+json`. Die Aufrufe stehen im Audit-Log mit dem Namen des Tokens als Akteur, sodass `user.created`, `user.disabled` und die übrigen zeigen, welcher Anbieter es war. Die SCIM-Ereignisse sind `scim.user_deleted`, `scim.group_created`, `scim.group_updated` und `scim.group_deleted`.

### Was es bietet

`/ServiceProviderConfig`, `/ResourceTypes` und `/Schemas` nennen, was unterstützt wird, und nur das, was stimmt. Das sind Filter und PATCH, ohne Bulk, ohne Sortierung, ohne ETags und ohne Passwortänderungen.

| Ressource | Aufrufe |
|---|---|
| `/Users` | `GET` (Liste, mit `filter`, `startIndex`, `count`, `attributes`, `excludedAttributes`), `POST`, `GET /{id}`, `PUT /{id}`, `PATCH /{id}`, `DELETE /{id}` |
| `/Groups` | dasselbe |
| `/.search`, `/Users/.search`, `/Groups/.search` | `POST` mit der Abfrage im Body |

- **Ein Benutzer** besteht aus `userName`, `externalId`, `name` (`formatted`, `givenName`, `familyName`), `displayName`, `emails` und `active`. Die E-Mail des Kontos ist die primäre, sonst die geschäftliche, sonst die erste, sonst `userName`, wenn das eine Adresse ist. Alles ohne Adresse ergibt einen 400. Was der Anbieter sendet, kommt so zurück, wie er es gesendet hat: Ein nicht gesendeter Name wird nicht erfunden. `groups` kommt schreibgeschützt zurück.
- **Eine Gruppe** besteht aus `displayName`, `externalId` und `members`, jedes Mitglied die ID eines Benutzers. Ein Mitglied, das kein Benutzer ist, ist ein 400.
- **Filter** verwenden die volle Syntax, also `eq ne co sw ew gt ge lt le pr`, `and`, `or`, `not`, Klammern und `attr[filter]`. Der Abgleich ignoriert die Groß- und Kleinschreibung, außer bei `id` und `externalId`. Ein fehlerhafter Filter ergibt einen 400 mit `scimType: invalidFilter`.
- **PATCH** nimmt `add`, `replace` und `remove` mit oder ohne Pfad und in beliebiger Groß- und Kleinschreibung. Es liest Wertpfade wie `emails[type eq "work"].value` und `members[value eq "id"]` und einen Boolean als `true` oder als die Zeichenkette `"False"`, die manche Anbieter senden. Es ändert genau das, was ein PUT ändert.
- **Listen** stehen in der Reihenfolge, in der die Konten angelegt wurden, 100 pro Seite, sofern `count` nichts anderes sagt, höchstens 200.

### Was es nicht tut

- **Es lässt den Eigentümer in Ruhe.** Der Instanz-Eigentümer steht nicht in der Liste und kann weder abgerufen, per PATCH geändert, gelöscht noch in eine Gruppe gesteckt werden. Eine E-Mail, die dem Eigentümer gehört, ist ein Konflikt.
- **Es behält jedes Konto.** `DELETE` schaltet die Person ab, was ihre Sitzungen beendet, sie aus ihren Gruppen nimmt und vor SCIM verbirgt. Alles, was sie erstellt hat, und jede Audit-Zeile bleiben erhalten. Legt der Anbieter sie mit derselben Adresse neu an, kommt dasselbe Konto zurück, eingeschaltet. `active: false` schaltet ab, ohne sie zu verbergen.
- **Ein SCIM-Konto hat kein Passwort.** Es meldet sich über OIDC, SAML oder LDAP an, die per Adresse damit verknüpft werden.
- **Es rührt keine Projekte an.** SCIM arbeitet mit Konten und Instanzrollen. Wer in welchem Projekt ist, wird weiterhin hier entschieden.

### Rollen aus Gruppen

Standardmäßig ist ein neues Konto ein Mitglied, und SCIM ändert nie die Rolle von jemandem. Damit Gruppen entscheiden, ordnen Sie Gruppennamen Rollen zu:

```
HOTLOOP_CASCADE_SCIM_ROLES="Plant Admins=admin, Plant Members=member"
HOTLOOP_CASCADE_SCIM_DEFAULT_ROLE=member
```

Die Rolle einer Person folgt dann bei jeder Änderung einer Mitgliedschaft ihren Gruppen. Die mächtigste zugeordnete Rolle gewinnt, und wer in keiner ist, bekommt die Standardrolle. Nur `admin` und `member` lassen sich zuordnen, weil ein Anbieter nie einen Eigentümer anlegt. Nutzen Sie eine einzige Rollenquelle. Ordnen auch OIDC oder SAML Gruppen Rollen zu, gewinnt, wer die Rolle einer Person zuletzt geändert hat, die beiden konkurrieren also.

Der Anbieter braucht dieselben Gruppennamen und muss Gruppen mit ihren Mitgliedern übertragen, wie es jeder Anbieter kann, der SCIM-Gruppen unterstützt.
