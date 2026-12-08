---
title: "Utgivelsesnotater: HotLoop core 4.26.3"
description: "Hva HotLoop core 4.26.3 gir deg, hva som endrer seg ved oppgradering og hva du bør lese før du rører et anlegg i drift."
sidebar:
  label: "4.26.3"
---

4.26.3 inneholder 4.26.2, 4.26.1 og 4.26.0 og alt de har med seg, fordi ingen av de tre nådde `:stable`, og retter testoppsettet som stoppet 4.26.2 før den ble publisert.

## Hva som er endret

- **Funksjonene for energi, kameraer, radio, protokoller og historian** fra 4.26.0, 4.26.1 og 4.26.2 kommer her: importen av smarthjem-sikkerhetskopier og hjempakken, energimålere, kameraopptak, veiviseren for Matter, Thread, Zigbee og Z-Wave, det signerte protokollbiblioteket med Draft with AI, oppdagelse av serielle adaptere, AWS IoT Core over gjensidig TLS og historianene for Event Hubs, Fabric og S3.

## Oppgradere fra 4.25.7

En vanlig `helm upgrade`. Migreringene `0033` til `0036` legger bare til. Ingen ny secret, ingen endret standardverdi.
