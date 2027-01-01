---
title: "Kjør Cascade på Podman eller k3s"
description: "Kjør Cascade med Podman Quadlet eller Helm på k3s, på SQLite eller Postgres, med helsesjekken som enhetene og chartets prober bruker."
---

Velg installasjonen som passer anlegget ditt: Podman Quadlet på én maskin, eller Helm-charten på k3s. På en Podman-vert har `deploy/quadlet` systemd-enheter. Én fil og ett volum er Cascade på SQLite. `deploy/quadlet/postgres` samler serveren, en worker og PostgreSQL på et eget nettverk. Begge starter ved oppstart, starter på nytt ved feil og kjører skrivebeskyttet, uten root og uten noen capabilities. README-filen går gjennom det steg for steg.

Slik henter du en versjon for hånd:

```sh
podman pull ghcr.io/hotloop-io/hotloop-cascade:1.9.7
```

Enhetene følger `:stable`, og Podmans timer for automatisk oppdatering flytter dem.

På k3s er `charts/hotloop-cascade` Helm-charten:

```sh
helm install cascade oci://ghcr.io/hotloop-io/charts/hotloop-cascade --version 1.9.7
```

Charten legger etikettene som EmberNET-dashbordet leser, på Service og på editor-podene. En Cascade installert fra butikken vises derfor under Running Apps med en LAUNCH-knapp. Sett `gui.appName`, `gui.port` og `gui.displayName` for å endre det den viser.

Det er én pod på SQLite med ett volum. Legg til `--set split=true` med PostgreSQL for å dele den i API-, webhook- og worker-podder som du skalerer hver for seg. Bruk `--set postgresql.enabled=true` for en database charten kjører, eller `externalDatabase.existingSecret` for din egen. Nøkkelen som forsegler lagret legitimasjon, lages ved første installasjon. Nøkkelen overlever releasen, for en nøkkel som forsvant ville latt all legitimasjon i en beholdt database stå igjen uten utvei. Ta sikkerhetskopi av den.

`hotloop-cascade healthcheck` spør den kjørende serverens eget helseendepunkt og avslutter med 0 eller 1. Både Quadlet-enhetene og chartets prober bruker endepunktene bak.
