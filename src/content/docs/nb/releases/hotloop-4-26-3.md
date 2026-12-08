---
title: "Utgivelsesnotater: HotLoop core 4.26.3"
description: "Hva HotLoop core 4.26.3 gir deg, hva som endrer seg ved oppgradering og hva du bør lese før du rører et anlegg i drift."
sidebar:
  label: "4.26.3"
---

4.26.3 inneholder 4.26.2, 4.26.1 og 4.26.0 og alt de har med seg. Ingen av de tre nådde `:stable`. Den retter også testoppsettet som stoppet 4.26.2 før den ble publisert.

## Hva som er endret

- **Funksjonene for energi, kameraer, radio, protokoller og historian** fra 4.26.0 til 4.26.2 kommer her. Du får importen av smarthjem-sikkerhetskopier og hjempakken, energimålere og kameraopptak. Du får veiviseren for Matter, Thread, Zigbee og Z-Wave. Du får det signerte protokollbiblioteket med Draft with AI og oppdagelse av serielle adaptere. Du får AWS IoT Core over gjensidig TLS og historianene for Event Hubs, Fabric og S3.

## Oppgradere fra 4.25.7

En vanlig `helm upgrade`. Migreringene `0033` til `0036` legger bare til. Ingen ny secret, ingen endret standardverdi.
