---
title: "Oppgrader HotLoop Gateway til {{hotloop}}"
description: "Oppgrader HotLoop Gateway fra en hvilken som helst versjon. Åtte veier dekker en enkel helm upgrade, nye migreringer og flyttingen til PostgreSQL 17."
sidebar:
  label: "Oppgradering"
---

Åtte veier til {{hotloop}}, og de har ingenting til felles. Fra 4.25.7 er det en vanlig `helm upgrade`. Den legger til fire migreringer og et opptaksvolum. Volumet gjør ingenting før et kamera er satt til å ta opp. Fra 4.24.7 er det en vanlig `helm upgrade` som legger til to migreringer og slår på X.509-pålogging for OPC UA-serveren. Fra 4.22.1 er det en vanlig `helm upgrade` som legger til fem tabeller og kolonner og monterer verten skrivebeskyttet for helsetilstanden til boksen, så sjekk Pod Security-profilen din. Fra 4.18.11 er det en vanlig `helm upgrade`, men to ting endrer hva et anlegg i drift gjør, så les dem først. Fra 4.18.10 endres databasemotoren under deg, og det vil du vite før det skjer. Fra 4.17.0 er det en vanlig `helm upgrade`, med et par standardverdier som har flyttet seg. Fra 4.16.0 går du først via 4.17.0, og etterpå er en ny Secret like mye en del av anleggets data som databasen. Fra 4.3.1 er det et omdøpt chart som en vanlig `helm upgrade` ikke kan røre, og du går via 4.16.0 og 4.17.0 på veien. Utgivelsesnotatene dekker ett hopp om gangen, og ingen av dem dekker å hoppe over en utgivelse, så denne siden lover ikke at det fungerer. Finn veien som er din, og les hele den før du rører et anlegg i drift.

:::caution[Fra 4.20.2 eller eldre: en OPC UA-klient på Basic256 slutter å koble til]
4.21.0 slo av `Basic128Rsa15` og `Basic256` som standard, både ved oppgraderinger og nye installasjoner. Serveren lister dem ikke lenger og avviser en klient som ber om en ved navn. Sjekk om noen av OPC UA-klientene dine (tilkoblingen i Ignition viser det) ikke snakker noe nyere enn `Basic256`, og flytt den til `Basic256Sha256`. Hvis den ikke kan flyttes, setter `HOTLOOP_OPCUA_SERVER_ALLOW_DEPRECATED_POLICIES=true` (chart `opcuaServer.allowDeprecatedPolicies: true`) de to tilbake, og serveren sier fra om det ved oppstart. 4.21.0 legger også til migrering 0027, en ny tabell, så oppgraderingen er ellers en vanlig `helm upgrade`. Utgivelsessjekken startet 4.20.2 på det migrerte skjemaet og det kjørte, så tabellen er ikke en grunn til at en tilbakerulling er utrygg.
:::

:::note[Eldre charts hentes med URL]
Indeksen i chart-lageret beholder Gatewayens charts tilbake til 4.16.0, så `hotloop/hotloop --version 4.17.0` løses, og arkivene serveres også med URL. Kommandoene under for 4.16.0 og 4.17.0 navngir charten med URL-en, som `https://hotloop.io/hotloop/hotloop-4.17.0.tgz`, og det virker begge veier. IoT og Edge begynner på 4.18.10.
:::

## Oppgradere fra 4.25.7

En vanlig `helm upgrade`, og ingenting som allerede er på boksen, endres. Fire migreringer kjører ved første oppstart, og hver av dem legger bare til. Det er `0033_protocol_definitions` og `0034_energy_role`. Det er også `0035_camera_recording` og `0036_net_finds_adapters`. Ingen ny Secret og ingen endret standardverdi.

- **Chartene legger til et opptaksvolum.** `recordings.persistence` er 50Gi som standard. Det gjør ingenting før et kamera er satt til å ta opp.

## Oppgradere fra 4.24.7

En vanlig `helm upgrade`, og ingenting som allerede ligger på boksen, endres. To migreringer kjører ved første oppstart, og hver av dem legger bare til: `0031_unifi_known_home` og `0032_security_levels`. En tilbakegang til 4.24.7 kjører på det nye skjemaet, og den ble testet slik.

- **X.509-pålogging på OPC UA-serveren er på.** `opcuaServer.allowX509` er `true` i chartene, og et sertifikat logger bare inn som den brukeren en administrator har knyttet det til.
- **Broker-Servicen publiserer 1883 og 8883 med navn.** Uansett hvilken port poden lytter på, kaller hver klient i klyngen fortsatt `<release>-broker:1883`, så en pod på nodens nettverk ved siden av nodens egen broker fungerer uten endring fra din side.

## Oppgradering fra 4.22.1

En vanlig `helm upgrade`, og ingenting som allerede ligger på boksen, endres. Fem migreringer kjører ved første oppstart, og hver av dem legger bare til: `0028_unifi_port_cycles`, `0029_energy`, `0030_energy_demand`, `0031_unifi_known_home` og `0032_security_levels`. De to standardverdiene i [Oppgradere fra 4.24.7](#oppgradere-fra-4247) gjelder her også. En sikkerhetskopi tatt på 4.22.1 kan gjenopprettes her, og en tatt her kan ikke gjenopprettes på en eldre utgave, så ta en sikkerhetskopi først hvis du kan komme til å gå tilbake.

- **Charten monterer nå verten skrivebeskyttet for helsetilstanden til boksen.** Gateway- og Edge-chartene monterer vertens rot og `/proc` slik at EmberNet-dashbordet kan lese diskens, prosessorens og minnets tilstand på boksen. Ingen rettigheter legges til. En klynge med Pod Security-profilen restricted avviser en hostPath, så sett `opcuaServer.dashboard.boxHealth.enabled: false` der før du oppgraderer. [Installer Gateway](/nb/gateway/install/#boksens-helse-og-vertsmonteringen) har verdiene.
- **Ferdige funksjoner er nå slått på som standard.** Overalt der en chart har funksjonen, er `broker.enabled`, `opcuaServer.enabled`, `reports.enabled`, `backup.enabled` (daglig, `backup.interval: 24h`), `notify.enabled` med alle alarmkanaler, `edgePublish.enabled`, `monitoring.serviceMonitor.enabled` (bare gjengitt der CRD-ene til Prometheus-operatoren er installert) og `ingress.enabled` true. Ingress har ikke noe vertsnavn, så den svarer på enhver vert ingress-klassen din betjener: sett `ingress.hosts[0].host` for å feste den til ett navn. En alarmkanal eller Edge-utgiveren uten mål venter og sier fra, og en administrator gir den et mål under Innstillinger, "Hvor alarmer og målinger går". En verdi din egen fil setter, gjelder fortsatt, og hver som settes til `false` gjengir ingen lytter, Service, volum eller Ingress.
- **Én ny pålogging som kan lese og ingenting annet.** Charten oppretter `embernet-dashboard-read` og dens Secret `<release>-opcua-dashboard` ved første installasjon av denne versjonen og roterer den aldri.
- **UniFi-kommandoer finnes og er slått av.** Fem typer punkter kan styre en konsoll, og hver forblir skrivebeskyttet til en person aktiverer det taggen. Konsollkontoen må være lokal administrator for at de skal virke.
- **Quadlet-oppgraderingsenheten hopper over seg selv.** `hotloop-db-upgrade` kjører bare når volumet fortsatt har PostgreSQL 16-data, så på en boks som allerede er på 17 vises den som inaktiv, ikke som feilet. Ta de nye enhetsfilene fra `deploy/quadlet/`.
- **Chartene beholder Secret-en med påloggingsopplysninger ved avinstallering,** som databasens volum. For å starte på nytt, slett Secret-en for hånd sammen med volumet.

## Oppgradering fra 4.18.11

Hvorfor bry seg: agenter over MCP kan nå skrive, en verdi du skriver til en skalert tagg havner i registeret slik du mente, en CODESYS-runtime leses med navnene programmereren ga variablene, HotLoop kan sende målinger og systemloggen til en Kafka-megler, OPC UA PubSub over UADP virker begge veier, og en installasjon fra butikken logger deg inn som deg selv. [Utgivelsesnotatene for 4.19.4](/nb/releases/hotloop-4-19-4/) har hele listen, [4.19.5](/nb/releases/hotloop-4-19-5/) er flerarkitektur-bygget av den, og [4.19.8](/nb/releases/hotloop-4-19-8/) legger til en rettelse i Loggboken og taggvelgere som søker i hele anlegget. 4.19.0 til 4.19.3, 4.19.6 og 4.19.7 ble merket og aldri publisert, så ingen av dem finnes som utgangspunkt.

```bash
helm repo update
helm upgrade hotloop hotloop/hotloop --version {{hotloop}} \
  --namespace hotloop --reset-then-reuse-values
```

Det samme gjelder `hotloop-edge`, `hotloop-iot` og `hotloop-edge-relay`. Databasen er allerede PostgreSQL 17 fra 4.18.11, og ingenting her endrer den, så `helm rollback` til 4.18.11 går fint.

- **Agenter kan skrive.** `allowMcpWrites` er slått på som standard i koden og i alle tre chartene. En utrulling som har `allowWrites` på og aldri har satt `allowMcpWrites`, får agentskriving ved denne oppgraderingen, gjennom samme port som skjermen. En utrulling som har lagret `allowMcpWrites: false`, forblir av. Hvis du vil ha agenter skrivebeskyttet, sett den til `false` før du oppgraderer.
- **MCP-endepunktet har alltid et token.** En frittstående binærfil eller en Quadlet-enhet som aldri har satt ett, lager sitt eget ved første oppstart og beholder det i databasen sin. `hotloop mcp-token` skriver det ut, og en agent som peker på `/mcp` uten token slutter å virke til du gir den det.
- **Skalerte tagger.** Skriv 55.5 til en tagg skalert med 0.1, og 555 havner i registeret, der 55 før gjorde det. Hvis noen skrev rå tellinger for å omgå det, sender det nå ti ganger for mye. Se på hver tagg med skala eller forskyvning som noen skriver for hånd, fra en automatisering eller en oppskrift, og endre de tallene til ingeniørverdier i samme steg som oppgraderingen.
- **Tider er `Z`.** Hver tid API-et skriver er UTC. Et skript som leste din lokale forskyvning, får nå `Z`.
- **Én migrering,** `0026`, legger til en kolonne `options` på historian-målene, tom for hvert mål som finnes.

## Oppgradering fra 4.18.10

Hvorfor bry seg: databasen er PostgreSQL 17 nå, og boksen flytter seg selv. Du får også [integrasjoner](/nb/iot/integrations/) med SNMP og BACnet/IP, kioskpålogging, alarmeskalering og et grensesnitt som installeres på en telefon. [Utgivelsesnotatene for 4.18.11](/nb/releases/hotloop-4-18-11/) har listen. Det som følger er delen som biter.

PostgreSQL åpner ikke datamappen til en annen hovedversjon, så et rent bildebytte ville latt hver eksisterende boks stå med en database som ikke kan starte. HotLoop ber deg ikke dumpe og laste på nytt. Første oppstart etter oppgraderingen kjører et skript før databasen, og skriptet gjør flyttingen.

```bash
helm repo update hotloop
helm upgrade <release> hotloop/hotloop --version {{hotloop}} --reset-then-reuse-values
```

Det samme gjelder `hotloop-edge` og `hotloop-iot`. Ta en sikkerhetskopi på 4.18.10 først og kopier den av boksen. HotLoops egen sikkerhetskopi lages av appen som kjører, gjennom databasen som kjører, så den kan ikke tas i steget som kjører før databasen starter.

### Hva som skjer ved første oppstart fra 4.18.10

- **Database-poden står i `Init`, og appen venter på den.** I charten er det to init-containere i database-poden: det gamle bildet leverer fra seg PostgreSQL 16-installasjonen sin og det nye bildet kjører `pg_upgrade`, i kopimodus, inn i en ny mappe ved siden av den gamle. Det starter den nye serveren én gang for å bevise at den åpner, og bytter først da navnene. Hvor lang tid det tar avhenger av dataene dine, så se på loggen første gang på en stor: `kubectl logs <release>-postgresql-0 -c pg-upgrade`. På Quadlet er det `hotloop-db-upgrade.container`, en oneshot-enhet som database-enheten krever: `journalctl -u hotloop-db-upgrade`.
- **Det trenger omtrent like mye ledig plass som dataene dine tar, og sjekker før det starter.** Hvis det ikke er plass, stopper det med 16-dataene nøyaktig som de var og databasen ikke startet. Frigjør disk og start den igjen.
- **`pgdata.pg16` blir liggende på volumet, og det er opp til deg å slette den.** Den gamle mappen får nytt navn og blir stående. Den er hele PostgreSQL 16-databasen slik den var ved oppgraderingen, altså sikkerhetskopien din og veien tilbake, og den er like stor som databasen. Når boksen har kjørt på 17 så lenge du vil:

  ```bash
  # chart
  kubectl -n hotloop exec hotloop-postgresql-0 -c postgresql -- rm -rf /var/lib/postgresql/data/pgdata.pg16
  # Quadlet
  sudo rm -rf "$(sudo podman volume inspect hotloop-db --format '{{.Mountpoint}}')/pgdata.pg16"
  ```

- **En feil lar deg stå der du var.** Hvis noe feiler før byttet, er 16-dataene urørt og databasen starter ikke på en halvbygd mappe. I charten blir poden stående i `Init:Error`. På Quadlet feiler oppgraderingsenheten og database-enheten bak den starter aldri. Rett det loggen sier og start igjen.
- **`helm rollback` til 4.18.10 starter ikke databasen sin.** Dette er forbeholdet. En tilbakerulling setter database-bildet tilbake til PostgreSQL 16, og 16 åpner ikke en 17-mappe. Ingenting går tapt og ingenting er halvt endret, databasen bare starter ikke. For å få den tilbake trengs byttet under [Gå tilbake](/nb/install/helm/#gå-tilbake) på siden om k3s og Helm: stopp databasen, flytt `pgdata` til `pgdata.pg17` og `pgdata.pg16` til `pgdata`. **Det forkaster hver skriving gjort på 17 siden oppgraderingen,** fordi `pgdata.pg16` er databasen slik den var i det øyeblikket. Gå fremover når du kan. Byttet tilbake virker én gang, og neste oppgradering nekter å kjøre mens en `pgdata.pg16` er i veien. Det er dokumentert, ikke kjørt av en test.
- **Quadlet-bokser rammes ikke av det.** Podmans automatiske oppdatering ruller bare appen tilbake, aldri databasen, og 4.18.10-appen leser en PostgreSQL 17-database fint, fordi migreringer bare legger til. En Quadlet-boks som ruller en oppdatering tilbake, fortsetter å kjøre.
- **Én ny migrering, `0025_kiosk_pin`.** Den legger bare til kolonner, hver med en standardverdi, så 4.18.10 kjører på skjemaet den etterlater.
- **En utestengelse er på nå, for hver installasjon.** Ti gale passord eller PIN-koder på rad stenger akkurat den kontoen ute i 5 minutter, og en administrator kan låse den opp. Et skript som prøver et galt passord mer enn ti ganger, begynner å få `429`. `HOTLOOP_AUTH_LOCKOUT_ATTEMPTS=0` slår den av.
- **Å slå av oppgraderingen.** `database.postgresql.upgrade.enabled: false` fjerner init-containerne, og et volum som fortsatt er på 16 hindrer da databasen i å starte. La den stå på. Med den på henter en ny installasjon likevel PostgreSQL 16-bildet én gang per node, fordi bildet til en init-container hentes før den kjører.

### Quadlet og Edge Relay

Kopier de nye `hotloop-db.container`, `hotloop-db-upgrade.container` og `hotloop-db-upgrade.sh` fra produktets mappe i `deploy/quadlet/` til enhetsmappen, kjør `systemctl daemon-reload` og start `hotloop-db.service` på nytt. Database-enheten krever oppgraderingsenheten, så en boks som bare fikk den nye database-enheten starter ikke på 16-data, og sier hvorfor. Edge Relay har ingen database og ingenting å gjøre. Den kommer ut som {{hotloop}} fordi hvert produkt kommer ut i takt.

### API-endringer fra 4.18.10

- **Nye ruter:** `GET` og `PUT /api/notify/escalation`, `GET /manifest.webmanifest` og `GET /sw.js` (uten økt, fordi en telefon ber om dem før noen har logget inn), `GET /api/integrations` med `POST /api/integrations/{id}/probe` og `/setup`, `POST /api/auth/kiosk`, `POST /api/auth/activity`, `PUT` og `DELETE /api/users/{username}/pin`, og `DELETE /api/users/{username}/lockout`.
- **En ny tillatelse, `notify.escalation`,** bare for administratorer. Leser- og operatørrollene fikk den ikke.
- **To nye protokoller,** `snmp` og `bacnet`, i `GET /api/protocols`. Alarmsporet har to nye hendelsestyper, `escalated` og `escalation-ended`, og et skript som forutsetter den gamle listen vil møte dem.
- **Tider kommer tilbake i UTC,** hver eneste historikken gir. Et skript som sammenlignet strengene ser forskyvningen bli `Z`. Et som sammenligner tidspunkter, ser ingenting.

## Oppgradering fra 4.17.0

Hvorfor bry seg: Gateway er ikke lenger det eneste bildet. IoT og Edge er nye, databasen er en innstilling, enheter som melder seg over MQTT dukker opp av seg selv, historikken kan skrives til anleggets egen database, og en boks som følger `:stable` ruller en dårlig oppdatering tilbake av seg selv. Det siste virker bare fordi migreringer bare legger til. [Utgivelsesnotatene for 4.18.10](/nb/releases/hotloop-4-18-10/) har listen.

Det er en vanlig `helm upgrade`. Vi gjengav Gateway-chartene for 4.17.0 og {{hotloop}} side om side med de samme verdiene: de samme åtte objektene, de samme selektorene, de samme volume claims.

```bash
helm repo update hotloop
helm upgrade <release> hotloop/hotloop --version {{hotloop}} --reset-then-reuse-values
```

`--reset-then-reuse-values`, eller verdifilen din med `-f`. Bare `--reuse-values` gjengir tilfeldigvis denne gangen, men det spiller av verdiene fra 4.17.0 og dropper hver standardverdi denne utgivelsen la til, og slik havner du på den gamle køgrensen under uten å mene det.

### Hva som skjer ved første oppstart fra 4.17.0

- **Migreringene 0016 til 0025 kjører:** `0016_mqtt_discovery`, `0017_broker_logins`, `0018_mqtt_sources`, `0019_historian_targets`, `0020_net_finds`, `0021_mqtt_source_dialects`, `0022_mqtt_source_shelly`, `0023_dashboards` (tabellen dashbordene du bygger lagres i) og `0024_tag_no_data` (en kolonne `no_data` på tagger, tom for hver tagg som finnes, som er det de taggene allerede gjorde) og `0025_kiosk_pin` (kolonner for en PIN-hash, en økts hvilegrense og utestengelsestellerne). Alle additive. `pg_dump` først, som alltid.
- **`edgePublish.queueMaxBytes` er som standard 64 MiB, ikke ubegrenset.** Det betyr bare noe hvis du publiserer oppover over Sparkplug. Over grensen droppes de eldste målingene og telles. En ubegrenset kø fyller volumet i et langt nok avbrudd, som er verre, men det er en endret standardverdi. 64 MiB er omtrent 248,000 målinger, omtrent to minutter ved 2,000 målinger i sekundet, så dimensjoner den etter din egen rate (omtrent 240 byte per måling), eller sett den til `0` for den gamle oppførselen. HotLoop advarer ved oppstart når du gjør det. En utgivelse oppgradert med `--reuse-values` beholder det den hadde.
- **Megler-pålogginger.** Pålogginger fra `HOTLOOP_BROKER_USERS` kan fortsatt alt, som før, fordi ingen bør oppgradere inn i et anlegg der Sparkplug-trafikken preller av mot regler de aldri skrev. Pålogginger du lager i Innstillinger, MQTT, bærer emneregler fra en profil. En megler uten `HOTLOOP_BROKER_USERS` starter nå, og bare HotLoop og påloggingene laget i den slipper inn.
- **Databasen flyttes fra PostgreSQL 16 til 17 ved denne første oppstarten,** av seg selv, og trenger ledig disk. [Avsnittet om 4.18.10](#oppgradering-fra-41810) sier hvordan det går, og det er delen å lese først.
- **Å gå tilbake til 4.17.0 er nå et databasebytte, ikke en `helm rollback`.** Skjemaet har bare vokst og 4.17.0 kjører på det, men 4.17.0 sin database er PostgreSQL 16 og åpner ikke 17-mappen oppgraderingen etterlot; byttet tilbake står i avsnittet om 4.18.10. Ta en sikkerhetskopi før du oppgraderer likevel. Herfra teller appen også hvor langt foran databasen er, og nekter å starte, med navn på begge versjonene, når databasen er to utgivelser foran.
- **Vil du ha et annet produkt?** Fra IoT til Edge til Gateway beholder du hver enhet, tagg, entitet, automatisering, alarm, bruker og time med historikk. Ta en sikkerhetskopi, så `helm upgrade hotloop hotloop/hotloop-edge` på samme utgivelse. [Produktoversikten](/nb/products/) har hvordan. Å gå ned et produkt er ikke et grep å gjøre på en boks du bryr deg om.

### Edge Relay og Quadlet

Oppgrader også relé-chartet med `--reset-then-reuse-values`. Quadlet-brukere tar den nye `edge-relay.container`: den følger `:stable` i stedet for å feste 4.17.0, og den har helsesjekken og `--sdnotify=healthy` som gjør at en dårlig oppdatering rulles tilbake. Uten de to rapporteres en død oppdatering som en suksess. En enhetsfil sendt fra Gateway brukes nå live, uten omstart, der den på 4.17.0 ventet på en. [Installasjonssiden for Edge Relay](/nb/edge-relay/install/) har hele enheten.

Gateway har nå Quadlet-enheter, som 4.17.0 ikke hadde. De ligger i mappen `gateway/` i [Podman Quadlet](/nb/install/quadlet/), og [installasjonssiden for Gateway](/nb/gateway/install/#podman-quadlet) har stegene.

### API-endringer fra 4.17.0

- **Nye ruter:** `/api/discovery` og handlingene `accept`, `ignore`, `unignore` og `review`, `/api/network-discovery` og dens `probe`, `accept`, `ignore` og `unignore`, `/api/mqtt/brokers`, `/api/broker/logins`, `/api/historian/targets`, `GET /api/entities/{entity_id}/image` og `POST /api/fleet/{id}/update`, som godkjenner bildeoppdateringen et relé holder tilbake. Ingenting ble fjernet.
- **`GET /api/status` sier `product` og `features`,** og bildets digest. Et skript spør i stedet for å sondere. En rute for en funksjon produktet ikke har, svarer `404` med `{"error":...,"product":...,"feature":...}`.
- **Ny tillatelse:** `fleet.update`, bare administrator. Operatørrollen endret seg ikke.

## Oppgradering fra 4.16.0

Dette er hoppet til 4.17.0, og fra 4.17.0 går du videre til {{hotloop}} med [avsnittet over](#oppgradering-fra-4170). Alt under ble bevist mot 4.17.0.

Hvorfor bry seg: 4.16.0 har feil et anlegg i drift kan snuble i, og 4.17.0 rettet dem. Kommandolinjen kan svelge en Set, så en operatør ser linjen lukkes, tror settpunktet gikk ut, og ingenting ble skrevet. Å lagre en regel i editoren, selv bare for å gi den nytt navn, setter i stillhet kjørebudsjettet tilbake til fem minutter. En enhetsfil sendt til et Edge Relay kommer aldri frem, mens Gateway sier `config pushed`. Og en utrulling fra EmberNet App Store mister tenanten sin. På toppen av rettelsene får du [oppskrifter](/nb/iot/recipes/), [skript](/nb/iot/scripts/), [blueprints](/nb/iot/blueprints/), [hjelpere](/nb/iot/helpers/), [loggboken](/nb/iot/logbook/), de nye [automatiserings](/nb/iot/automations/)-stegene, skrivebeskyttet [UniFi](/nb/iot/unifi/), og [MCP](/nb/iot/mcp/) som går fra 16 verktøy til 25.

Det er en vanlig `helm upgrade`. Vi gjengav begge chartene i begge versjonene: hver selektor og hver volume claim er identisk, og det eneste nye objektet er Secret-en til nøkkelen.

```bash
helm upgrade <release> https://hotloop.io/hotloop/hotloop-4.17.0.tgz --reset-then-reuse-values
```

`--reset-then-reuse-values`, eller verdifilen din med `-f`. **Ikke `--reuse-values`.** Det spiller av verdiene fra 4.16.0 og dropper hver standardverdi denne charten la til, og gjengivelsen dør på den første den trenger (`nil pointer evaluating interface {}.enabled`, fra `secretKey`). Ingenting endres på klyngen når det skjer, så bare kjør den på nytt på riktig måte.

### Hva som skjer ved første oppstart

Vi sjekket dette ved å kjøre det utgitte 4.16.0-bildet på en database, så 4.17.0 på den samme.

- **Migreringene 0009 til 0015 kjører:** `0009_helpers`, `0010_logbook`, `0011_scripts`, `0012_tag_device_class`, `0013_recipes`, `0014_blueprints` og `0015_unifi`. Alle additive. På et tomt anlegg tok de en femtedels sekund. På ditt tar de så lang tid som databasen din tar. `pg_dump` først, som alltid.
- **Enhetspassordene dine blir kryptert.** Charten lager `<release>-secret-key` ved denne oppgraderingen (den fantes ikke i 4.16.0), og Gateway forsegler hver lagrede påloggingsopplysning ved den oppstarten og sier fra i loggen: `encrypted stored device credentials devices=N`. Enhetene fortsetter å koble til, og ingen må skrive noe inn på nytt.
- **Fra da av er den nøkkelen en del av dataene dine.** Start Gateway uten den, og hver enhet med et forseglet passord blir stående nede og prøve på nytt, med en feil som navngir nøkkelen den trenger. En sikkerhetskopi tatt etter oppgraderingen gjenopprettes bare der nøkkelen er montert, og `--restore-from` avviser den ved navn hvor som helst ellers. Hvis nøkkelen er borte for godt, henter `--restore-keep-unreadable-credentials` tilbake alt annet og lar disse enhetene stå nede til noen skriver passordene inn på nytt. En sikkerhetskopi fra 4.16.0 gjenopprettes hvor som helst, og påloggingsopplysningene forsegles så snart gjenopprettingen er ferdig.
- **Å gå tilbake til 4.16.0** på samme database starter (vi prøvde), men 4.16.0 vet ingenting om forsegling. Den gir hver enhet den forseglede teksten som passord, så alt som sjekker et passord avviser det. Hvis du må tilbake, gjenopprett `pg_dump`-en du tok før oppgraderingen. Det er hele grunnen til at du tok den.
- **Gjengir du charten i stedet for å installere den?** Nøkkelen genereres av en `lookup` som bare en ekte `helm install` eller `helm upgrade` kan gjøre. Alt som kjører `helm template` og bruker resultatet, får en ny nøkkel ved hver gjengivelse, og neste synkronisering låser ute hvert forseglede passord. Lag din egen nøkkel med `hotloop gen-secret-key`, legg den i en Secret du styrer selv, og sett `secretKey.existingSecret`. Helm, Fleet og EmberNet App Store installerer på ekte og trenger ikke dette.

Så den nye jobben etter denne oppgraderingen: sikkerhetskopier `<release>-secret-key` slik du sikkerhetskopierer klyngens øvrige secrets, og oppbevar den et annet sted enn ved siden av sikkerhetskopiene dine. En nøkkel som ligger ved siden av sikkerhetskopiene den beskytter, beskytter ingenting. [Installer](/nb/gateway/install/#ta-sikkerhetskopi-av-nøkkelen-før-du-trenger-den) har resten av det nøkkelen dekker.

### Edge Relay

Releet er også 4.17.0, utgitt fra samme tagg. Oppgrader charten til 4.17.0, med samme slags URL, `https://hotloop.io/hotloop/hotloop-edge-relay-4.17.0.tgz`, og med samme flaggregel: `--reset-then-reuse-values` eller verdifilen din. `--reuse-values` på releet feiler ikke engang. Det dropper den nye standardverdien `pushedDevicesFile` i charten, gjengir variabelen tom, og en push dør rett tilbake på det skrivebeskyttede monteringspunktet. Så vet du fire ting.

- **En sendt enhetsfil ligger i `/data/pushed-devices.json`** (`HOTLOOP_EDGE_RELAY_PUSHED_FILE`, chartens `pushedDevicesFile`), på releets volum. Den går foran chartens `devices` så lenge den finnes, gjennom omstarter, ny planlegging og en `helm upgrade` som endrer `devices`. Releet logger hvilken fil det startet fra. For å gå tilbake til den lokale filen, `DELETE /api/fleet/{id}/config` på Gateway (`fleet.config`) mens releet er tilkoblet, og start det så på nytt. Den omstarten er 4.17.0 sin. Fra 4.18.10 bytter et tilkoblet relé tilbake på stedet.
- **En gammel push kan komme tilbake.** En push du gjorde til et 4.16.0-relé kom aldri frem, men megleren holder den fortsatt, retained, og et 4.17.0-relé plukker den opp ved første oppstart og kjører den. Hvis den er gammel, fjern den med samme `DELETE` rett etter oppgraderingen og start releet på nytt. Fra 4.18.10 virker fjerningen live og omstarten trengs ikke.
- **Quadlet: ta den nye `edge-relay.container`.** Enheten til 4.17.0 festet 4.17.0 og satte `HOTLOOP_EDGE_RELAY_PUSHED_FILE`, og den nåværende setter den også, men følger `:stable`. Uten den linjen feiler en push fortsatt på den skrivebeskyttede roten. [Installasjonssiden for Edge Relay](/nb/edge-relay/install/#quadlet) har hele enheten.
- **`persistence.enabled=false` starter nå,** på en emptyDir begrenset til `persistence.size`. Vit hva det koster før du velger det: hver gang poden byttes ut, mister du videresendingskøen, enhver sendt enhetsfil og OPC UA-klientsertifikatet. Alt du bryr deg om får en PVC, som er standard.

### Hva et skript mot API-et vil merke

- **En tid som ikke har skjedd, utelates.** Ikke `null`, utelatt. 4.16.0 sendte `0001-01-01T00:00:00Z` for `lastRun` på en regel eller et skript som aldri har kjørt, `lastPoll` og `lastGood` på en enhet aldri pollet, `clearedAt`, `ackedAt` og `shelvedUntil` på en stående alarm, `raisedAt` på en aldri utløst, de samme feltene på `alarm`-hendelsen i direktestrømmen, og noen til. Slik sa en regel som aldri hadde kjørt "Sist kjørt for 739887 d siden". Hvis koden din tester på år én, test heller at feltet finnes.
- **Operatører får nye tillatelser i det øyeblikket du oppgraderer:** `helpers.write`, `scripts.run`, `recipes.apply` og `blueprints.apply`. Så operatørene dine kan sette hjelpere, kjøre skript, bruke oppskrifter og lage regler fra blueprints med en gang. Å skrive skript, oppskrifter og blueprints (`scripts.write`, `recipes.write`, `blueprints.write`) er administrator. Alle leser dem. En oppskrift kan også navngi sin egen `recipes.apply.<name>`.
- **Nye ruter:** `/api/helpers`, `/api/logbook`, `/api/scripts`, `/api/recipes`, `/api/blueprints`, `POST /api/automations/{id}/blueprint-upgrade`, UniFi-rutene (`/api/devices/{id}/network` og `/api/unifi/{id}/...`) og `DELETE /api/fleet/{id}/config`.
- **Tagger bærer `deviceClass`**, og den går videre til entitetene deres.
- **Regler bærer `blueprintId`, `blueprintVersion` og `blueprintInputs`.** En regel skrevet for hånd har ingen. Å lagre en regel erstatter den fortsatt hele, og en body kan ikke flytte en regel til en annen blueprint eller versjon.

## Oppgradering fra 4.3.1

4.3.1 ble publisert i august, og ingenting etter den ble det før 4.16.0. Alt fra 4.4.0 til 4.15.3 ble slått sammen og aldri publisert, så når du forlater 4.3.1 tar du alt i ett hopp, under nytt navn, nytt bilde, ny chart og ny lisens. Dette avsnittet tar deg til 4.16.0, utgivelsen denne fremgangsmåten ble bevist mot. Derfra er [Oppgradering fra 4.16.0](#oppgradering-fra-4160) over den vanlige oppgraderingen til 4.17.0, og [Oppgradering fra 4.17.0](#oppgradering-fra-4170) er den neste. Les alle tre før du rører et anlegg i drift. De er korte, og kortere enn å forklare anleggssjefen hvorfor historikken er tom.

### Nytt navn på alt

| Hva | 4.3.1 | 4.16.0 og senere |
|---|---|---|
| Bilde | `ghcr.io/embernet-ai/industrial-iot` | `ghcr.io/hotloop-io/hotloop` |
| Chart-lager | den gamle adressen, nå en 404 | `https://hotloop.io/hotloop` |
| Chart | `industrial-iot` | `hotloop` |
| Miljøvariabler | `IIOT_*` | `HOTLOOP_*` (siden 4.9.0) |

### Det er ikke en vanlig helm upgrade

Chartens navn er bakt inn i selektorene til Deployment og StatefulSet, og Kubernetes nekter blankt å endre en selektor på stedet. Pek den gamle utgivelsen på den nye charten, og den bare feiler. Behold utgivelsesnavnet og namespace, og:

1. Ta en `pg_dump` av databasen. Belte og seler. Du blir glad du gjorde det.
2. Slett den gamle Deployment (`<release>`) og StatefulSet (`<release>-postgresql`). Databasevolumet er sin egen claim, og blir stående.
3. Legg til lageret og oppgrader med verdifilen du kjørte 4.3.1 med:

   ```bash
   helm upgrade <release> https://hotloop.io/hotloop/hotloop-4.16.0.tgz \
     -n <namespace> -f your-4.3.1-values.yaml
   ```

   Det er 4.16.0-charten med URL, som virker før lageret er lagt til. Når du er på 4.16.0, legg til lageret (`helm repo add hotloop https://hotloop.io/hotloop`) for hoppene etter det.

   Ingenting i den filen ble fjernet fra charten. Gi hver `IIOT_` i `extraEnv` nytt navn til `HOTLOOP_`, og fjern en overstyring av `image.repository` hvis du hadde en. Ikke bruk `--reuse-values`. Den hopper over hver standardverdi denne charten har lagt til siden 4.3.1, som er mer enn halvparten av nøklene, og du ville kjørt en chart som for det meste er hull.

Navnene, databasepassordet i Secret-en og volume claim gjengis identisk med 4.3.1, så den nye database-poden monterer de gamle dataene. Gateway migrerer skjemaet fremover ved oppstart, og oppdaterer TimescaleDB fra 2.29.1 til 2.30.1 på samme tid.

Vi sjekket det ved å gjengi begge chartene side om side. Steg 1 er veien din tilbake: hvis oppgraderingen overrasker deg, har du en dump fra fem minutter siden, og vi vil høre om det på [info@hotloop.ai](mailto:info@hotloop.ai).

### Hva som oppfører seg annerledes

- **Det er en pålogging.** Før 4.4.0 var det ingen i det hele tatt. Charten oppretter en `admin`-konto ved første installasjon; [Installer](/nb/gateway/install/#logg-inn) har kommandoen som leser passordet tilbake.
- **Skriving er slått av som standard**, agenter inkludert, siden 4.4.0. Hvis verdifilen din fra 4.3.1 aldri satte `safety.allowWrites`, avvises hver skriving operatørene og reglene dine pleide å gjøre etter oppgraderingen til du setter den. Det er bevisst, og det er stikkordet ditt til å gå gjennom hva som er aktivert før du slår det på igjen.
- **En tidssone som ikke lar seg laste, stopper oppstarten.** `HOTLOOP_TIMEZONE` eller `TZ` satt til noe tull pleide å kjøre på UTC uten et ord, noe som i stillhet forskyver hver rapport, tidsplan og skiftbytte med timer.
- **Enhetspåloggingsopplysninger leses tilbake som `[redacted]`** for hver rolle, administrator inkludert (4.15.1). Å lagre en enhet med plassholderen beholder det lagrede passordet.
- **Pollingsinnstillingene er `HOTLOOP_POLL_INTERVAL`, `HOTLOOP_MIN_POLL_INTERVAL` og `HOTLOOP_POLL_TIMEOUT`.** Den gamle Innstillinger-skjermen ba deg sette `HOTLOOP_POLL_INTERVAL_MS`, `HOTLOOP_MIN_POLL_INTERVAL_MS` og `HOTLOOP_TIMEOUT_MS`, som ingenting noen gang leste. Hvis du satte dem, gjorde de ingenting. Gi dem nytt navn.
- **OPC UA-tagger du importerte, beholder typen de ble importert med.** Discover tags kalte hver node en float. Den leser nå hver nodes virkelige type, men tagger importert før beholder `float`, og HotLoops egen OPC UA-server publiserer en tagg med den deklarerte typen, så en teksttagg kommer til Ignition som `Bad_TypeMismatch`. Deklarer teksttaggene dine som `string`.
- **Edge publish har nå en verdiblokk.** Hvis du satte den gjennom `extraEnv`, flytt den til `edgePublish:` og fjern variablene, ellers er de satt to ganger.
- **OPC UA-serveren oppgir `HotLoop`** som produsent, der tidligere versjoner brukte et annet produsentnavn. Hvis en klient eller et inventarskript matcher på den strengen, endre det før det slutter å matche.
- **Lisensen.** Vilkårene endret seg etter 4.3.1. De gjeldende står på [lisenssiden]({{LICENSE_URL}}).

### API-endringer fra 4.3.1

Hvis du har et skript eller en integrasjon mot API-et, er dette listen. Alt annet er tillegg. Endringene fra 4.16.0 til 4.17.0 [over](#hva-et-skript-mot-api-et-vil-merke) kommer på toppen, og det gjør også de fra 4.17.0 til {{hotloop}} [over dem](#api-endringer-fra-4170).

- **Tomme lister er `[]`, aldri `null`,** i hvert svar og hver strømhendelse, på alle dyp. `GET /api/runs`, automatiseringer, en enhets tagger, skriverevisjonen, brukere, alarmhendelser, sparklines og et tomt historikkvindu svarte før `null`. En `null` du fortsatt ser er aldri en liste; det er et dokumentert felt som kan være null, som `equipment_id` på en entitet.
- **Bøtter i `/api/history` uten en god måling er `null`,** og tegnes som hull, og dårlige målinger holdes utenfor trendgjennomsnitt. En trend og en rapport over samme time sier nå det samme.
- **En feil API-et ikke kan plassere er en 500** med en referanse til serverloggen, ikke en 400. En enhet som feiler på en skriving eller en browse er en 502. [Skriveporten](/nb/gateway/write-gate/#hva-hver-avvisning-svarer) har hver status en skriving kan få.
- **`alarm.turn_on`, og enhver annen tjeneste en alarmentitet ikke tar imot, er en 400** ("unknown service"). Den pleide å svare suksess og gjøre ingenting, som er det verst tenkelige svaret.
- **Å oppheve utsettelsen av en alarm som ikke er utsatt er en 409.** Det pleide å sette alarmen til normal uansett hva den holdt på med, noe som kunne fjerne en gått-tilbake, ukvittert alarm fra listen, nettopp den alarmen ISA-18.2 finnes for å holde på den.
- **Tagg-JSON har alltid `minValue`, `maxValue` og `hasRange`,** og `hasRange` alene sier om det finnes et område. Et område som startet på 0 så før ut som ingen minimumsverdi.
- **Nytt: `?dry_run=true` på `POST /api/services/{domain}/{service}`.** Den kjører portens sjekker, skriver ingenting, reviderer ingenting og svarer med avslaget det ekte kallet ville gitt. `dry_run` tar `true` eller `false` og ingenting annet; `yes` er en 400, fordi en gjetning feil vei gjør et spørsmål til en kommando.
- **`GET /api/settings`** navngir i `envVar` variabelen en verdi faktisk kom fra, reserveverdier inkludert, og en variabel satt til en tom streng regnes som ikke satt.

[Utgivelsesnotatene](https://hotloop.io/releases/core/) har resten av det som endret seg, versjon for versjon tilbake til 4.4.0. Når du er oppe på 4.16.0 og historikken fortsatt er full, gå til [Oppgradering fra 4.16.0](#oppgradering-fra-4160), og så [Oppgradering fra 4.17.0](#oppgradering-fra-4170).
