---
title: "Oppgrader HotLoop Gateway til {{hotloop}}"
description: "Oppgrader HotLoop Gateway og behold dataene dine. Fem veier dekker en vanlig helm upgrade, tillagte migrasjoner og flyttingen til PostgreSQL 17."
sidebar:
  label: "Oppgradering"
---

Dataene dine overlever hver vei til {{hotloop}}, og de fem veiene er ulike, så finn din først:

- **Fra 4.25.7** er det en vanlig `helm upgrade` som legger til fire migrasjoner og et opptaksvolum. Volumet står urørt til et kamera settes til å ta opp.
- **Fra 4.24.7** er det en vanlig `helm upgrade` med to migrasjoner og X.509-innlogging på for OPC UA-serveren.
- **Fra 4.22.1** er det en vanlig `helm upgrade` med fem nye tabeller og kolonner og en skrivebeskyttet vertsmontering for boksens helse. Sjekk Pod Security-profilen din.
- **Fra 4.18.11** er det en vanlig `helm upgrade`. To endringer påvirker hva et anlegg i drift gjør, så les dem først.
- **Fra 4.18.10** flytter databasemotoren seg til PostgreSQL 17 under deg, så vit det før det skjer.

Utgivelsesnotatene dekker ett sprang om gangen, og ingen av dem dekker et hopp over en utgivelse. Denne siden dekker veiene over, så finn din og les hele før du rører et anlegg i drift.

:::caution[Kommer du fra 4.20.2 eller eldre: flytt alle OPC UA-klienter på Basic256 til Basic256Sha256]
4.21.0 slo av `Basic128Rsa15` og `Basic256` som standard, både ved oppgraderinger og nye installasjoner. Serveren lister dem ikke lenger og avviser en klient som ber om en ved navn. Sjekk om noen av OPC UA-klientene dine (tilkoblingen i Ignition viser det) ikke snakker noe nyere enn `Basic256`, og flytt den til `Basic256Sha256`. En klient som ikke kan flyttes fungerer igjen med `HOTLOOP_OPCUA_SERVER_ALLOW_DEPRECATED_POLICIES=true` (chart `opcuaServer.allowDeprecatedPolicies: true`), og serveren sier fra om det ved oppstart. 4.21.0 legger også til migrasjon 0027, en ny tabell, så oppgraderingen er ellers en vanlig `helm upgrade`. Utgivelsessjekken startet 4.20.2 på det migrerte skjemaet og den kjørte, så en tilbakerulling er fortsatt trygg.
:::

:::note[Eldre charts hentes med URL]
Indeksen til chart-repositoriet beholder Gateways charts tilbake til 4.18.10, så `hotloop/hotloop --version 4.18.10` blir løst. IoT og Edge starter ved 4.18.10.
:::

## Oppgradere fra 4.25.7

En vanlig `helm upgrade` endrer ingenting av det som allerede ligger på boksen. Fire migrasjoner kjører ved første oppstart, og hver bare legger til: `0033_protocol_definitions`, `0034_energy_role`, `0035_camera_recording` og `0036_net_finds_adapters`. Oppgraderingen legger til ingen ny Secret og endrer ingen standard.

- **Chartene legger til et opptaksvolum.** `recordings.persistence` er 50Gi som standard. Det gjør ingenting før et kamera er satt til å ta opp.

## Oppgradere fra 4.24.7

En vanlig `helm upgrade`, og ingenting som allerede ligger på boksen, endres. To migreringer kjører ved første oppstart, og hver av dem legger bare til: `0031_unifi_known_home` og `0032_security_levels`. En tilbakegang til 4.24.7 kjører på det nye skjemaet, og den ble testet slik.

- **X.509-pålogging på OPC UA-serveren er på.** `opcuaServer.allowX509` er `true` i chartene, og et sertifikat logger bare inn som den brukeren en administrator har knyttet det til.
- **Broker-Servicen publiserer 1883 og 8883 med navn.** Uansett hvilken port poden lytter på, kaller hver klient i klyngen fortsatt `<release>-broker:1883`, så en pod på nodens nettverk ved siden av nodens egen broker fungerer uten endring fra din side.

## Oppgradering fra 4.22.1

En vanlig `helm upgrade`, og ingenting av det som allerede ligger på boksen endres. Fem migrasjoner kjører ved første oppstart, og hver bare legger til: `0028_unifi_port_cycles`, `0029_energy`, `0030_energy_demand`, `0031_unifi_known_home` og `0032_security_levels`. De to standardene i [Oppgradering fra 4.24.7](#oppgradere-fra-4247) gjelder også her. En sikkerhetskopi tatt på 4.22.1 gjenopprettes her. En sikkerhetskopi tatt her gjenopprettes ikke på en eldre utgivelse, så ta en på den nåværende utgivelsen din før du oppgraderer.

- **Charten monterer nå verten skrivebeskyttet for helsetilstanden til boksen.** Gateway- og Edge-chartene monterer vertens rot og `/proc` slik at EmberNET-dashbordet kan lese diskens, prosessorens og minnets tilstand på boksen. Ingen rettigheter legges til. En klynge med Pod Security-profilen restricted avviser en hostPath, så sett `opcuaServer.dashboard.boxHealth.enabled: false` der før du oppgraderer. [Installer Gateway](/nb/gateway/install/#boksens-helse-og-vertsmonteringen) har verdiene.
- **Ferdige funksjoner er nå slått på som standard.** Overalt der en chart har funksjonen, er `broker.enabled`, `opcuaServer.enabled`, `reports.enabled`, `backup.enabled` (daglig, `backup.interval: 24h`), `notify.enabled` med alle alarmkanaler, `edgePublish.enabled`, `monitoring.serviceMonitor.enabled` (bare gjengitt der CRD-ene til Prometheus-operatoren er installert) og `ingress.enabled` true. Ingress har ikke noe vertsnavn, så den svarer på enhver vert ingress-klassen din betjener: sett `ingress.hosts[0].host` for å feste den til ett navn. En alarmkanal eller Edge-utgiveren uten mål venter og sier fra, og en administrator gir den et mål under Innstillinger, "Hvor alarmer og målinger går". En verdi din egen fil setter, gjelder fortsatt, og hver som settes til `false` gjengir ingen lytter, Service, volum eller Ingress.
- **Én ny pålogging som kan lese og ingenting annet.** Charten oppretter `embernet-dashboard-read` og dens Secret `<release>-opcua-dashboard` ved første installasjon av denne versjonen og roterer den aldri.
- **UniFi-kommandoer er klare og starter skrivebeskyttet.** Fem slags punkter kan styre en konsoll, og hver forblir skrivebeskyttet til en person armerer den taggen. Konsollkontoen må være en lokal Administrator for at de skal fungere.
- **Quadlet-oppgraderingsenheten hopper over seg selv.** `hotloop-db-upgrade` kjører bare når volumet fortsatt har PostgreSQL 16-data, så på en boks som allerede er på 17 vises den som inaktiv, ikke som feilet. Ta de nye enhetsfilene fra `deploy/quadlet/`.
- **Chartene beholder Secret-en med påloggingsopplysninger ved avinstallering,** som databasens volum. For å starte på nytt, slett Secret-en for hånd sammen med volumet.

## Oppgradering fra 4.18.11

Det du får: agenter over MCP kan skrive nå, og en verdi du skriver til en skalert tag havner i registeret slik du mente. En CODESYS-runtime leses med navnene programmereren ga variablene. HotLoop kan også sende målinger og systemloggen til en Kafka-megler. OPC UA PubSub over UADP fungerer i begge retninger, og en Store-installasjon logger deg inn som deg selv. [Utgivelsesnotatene for 4.19.4](/nb/releases/hotloop-4-19-4/) har hele listen, [4.19.5](/nb/releases/hotloop-4-19-5/) er multi-arch-bygget av den, og [4.19.8](/nb/releases/hotloop-4-19-8/) legger til en Logbook-rettelse og tag-velgere som søker i hele anlegget. 4.19.0 til 4.19.3, 4.19.6 og 4.19.7 ble tagget og aldri publisert, så ingen av dem finnes å oppgradere fra.

```bash
helm repo update
helm upgrade hotloop hotloop/hotloop --version {{hotloop}} \
  --namespace hotloop --reset-then-reuse-values
```

Det samme gjelder `hotloop-edge`, `hotloop-iot` og `hotloop-relay`. Databasen er allerede PostgreSQL 17 fra 4.18.11 og ingenting her endrer den, så en `helm rollback` til 4.18.11 fungerer.

- **Agenter kan skrive.** `allowMcpWrites` er slått på som standard i koden og i alle tre chartene. En utrulling som har `allowWrites` på og aldri har satt `allowMcpWrites`, får agentskriving ved denne oppgraderingen, gjennom samme port som skjermen. En utrulling som har lagret `allowMcpWrites: false`, forblir av. Hvis du vil ha agenter skrivebeskyttet, sett den til `false` før du oppgraderer.
- **MCP-endepunktet har alltid et token.** En frittstående binærfil eller en Quadlet-enhet som aldri har satt ett, lager sitt eget ved første oppstart og beholder det i databasen sin. `hotloop mcp-token` skriver det ut, og en agent som peker på `/mcp` uten token slutter å virke til du gir den det.
- **Skalerte tagger.** Skriv 55.5 til en tagg skalert med 0.1, og 555 havner i registeret, der 55 før gjorde det. Hvis noen skrev rå tellinger for å omgå det, sender det nå ti ganger for mye. Se på hver tagg med skala eller forskyvning som noen skriver for hånd, fra en automatisering eller en oppskrift, og endre de tallene til ingeniørverdier i samme steg som oppgraderingen.
- **Tider er `Z`.** Hver tid API-et skriver er UTC. Et skript som leste din lokale forskyvning, får nå `Z`.
- **Én migrering,** `0026`, legger til en kolonne `options` på historian-målene, tom for hvert mål som finnes.

## Oppgradering fra 4.18.10

Det du får: databasen er PostgreSQL 17 nå, og boksen flytter seg selv. Du får også [integrasjoner](/nb/iot/integrations/) med SNMP og BACnet/IP, kioskinnlogging, alarmeskalering og et grensesnitt som installeres på en telefon. [Utgivelsesnotatene for 4.18.11](/nb/releases/hotloop-4-18-11/) har listen. Det som følger er delen du bør lese før du oppgraderer.

PostgreSQL åpner bare datamappen til sin egen hovedversjon, så et bart image-bytte ville latt hver eksisterende boks stå med en database som ikke kan starte. HotLoop sparer deg for dumpen og innlastingen: Første oppstart etter oppgraderingen kjører et skript før databasen, og skriptet gjør flyttingen.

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
- **En `helm rollback` til 4.18.10 lar databasen stå stoppet.** En tilbakerulling setter databaseimaget tilbake til PostgreSQL 16, og 16 vil ikke åpne en 17-mappe. Ingenting går tapt og ingenting er halvveis endret, databasen starter bare ikke. Å få den tilbake betyr byttet under [Gå tilbake](/nb/install/helm/#gå-tilbake) på k3s- og Helm-siden: stopp databasen, flytt `pgdata` til `pgdata.pg17` og `pgdata.pg16` til `pgdata`. **Det kaster hver skriving gjort på 17 siden oppgraderingen,** fordi `pgdata.pg16` er databasen slik den var i det øyeblikket. Rull fremover når du kan. Byttet tilbake virker én gang, og neste oppgradering nekter å kjøre så lenge en `pgdata.pg16` er i veien. Det er dokumentert, ikke kjørt av en test.
- **Quadlet-bokser ruller tilbake rent.** Podmans automatiske oppdatering ruller bare tilbake appen, aldri databasen, og 4.18.10-appen leser en PostgreSQL 17-database fint, fordi migrasjoner bare legger til. En Quadlet-boks som ruller en oppdatering tilbake fortsetter å kjøre.
- **Én ny migrering, `0025_kiosk_pin`.** Den legger bare til kolonner, hver med en standardverdi, så 4.18.10 kjører på skjemaet den etterlater.
- **En utestengelse er på nå, for hver installasjon.** Ti gale passord eller PIN-koder på rad stenger akkurat den kontoen ute i 5 minutter, og en administrator kan låse den opp. Et skript som prøver et galt passord mer enn ti ganger, begynner å få `429`. `HOTLOOP_AUTH_LOCKOUT_ATTEMPTS=0` slår den av.
- **Å slå av oppgraderingen.** `database.postgresql.upgrade.enabled: false` fjerner init-containerne, og et volum som fortsatt er på 16 hindrer da databasen i å starte. La den stå på. Med den på henter en ny installasjon likevel PostgreSQL 16-bildet én gang per node, fordi bildet til en init-container hentes før den kjører.

### Quadlet og Relay

Kopier de nye `hotloop-db.container`, `hotloop-db-upgrade.container` og `hotloop-db-upgrade.sh` fra produktets mappe i `deploy/quadlet/` til enhetsmappen, kjør `systemctl daemon-reload` og start `hotloop-db.service` på nytt. Databaseenheten krever oppgraderingsenheten, så en boks som bare fikk den nye databaseenheten ikke starter på 16-data, og sier hvorfor. Relay har ingen database, så det trenger ikke noe steg. Det kommer i {{hotloop}} fordi hvert produkt kommer i takt.

### API-endringer fra 4.18.10

- **Nye ruter:** `GET` og `PUT /api/notify/escalation`, `GET /manifest.webmanifest` og `GET /sw.js` (uten økt, fordi en telefon ber om dem før noen har logget inn), `GET /api/integrations` med `POST /api/integrations/{id}/probe` og `/setup`, `POST /api/auth/kiosk`, `POST /api/auth/activity`, `PUT` og `DELETE /api/users/{username}/pin`, og `DELETE /api/users/{username}/lockout`.
- **En ny tillatelse, `notify.escalation`,** bare for administratorer. Leser- og operatørrollene fikk den ikke.
- **To nye protokoller,** `snmp` og `bacnet`, i `GET /api/protocols`. Alarmsporet har to nye hendelsestyper, `escalated` og `escalation-ended`, og et skript som forutsetter den gamle listen vil møte dem.
- **Tider kommer tilbake i UTC,** hver eneste historikken gir. Et skript som sammenlignet strengene ser forskyvningen bli `Z`. Et som sammenligner tidspunkter, ser ingenting.

## Oppgradering fra 4.17.0

Charts eldre enn 4.18.10 publiseres ikke lenger, så oppgraderingsveien starter ved 4.18.10. Følg avsnittet for 4.18.10.

## Oppgradering fra 4.16.0

Charts eldre enn 4.18.10 publiseres ikke lenger, så oppgraderingsveien starter ved 4.18.10. Følg avsnittet for 4.18.10.

## Oppgradering fra 4.3.1

Charts eldre enn 4.18.10 publiseres ikke lenger, så oppgraderingsveien starter ved 4.18.10. Følg avsnittet for 4.18.10.
