---
title: "HotLoop for CODESYS roadmap: shipped and next"
description: "See what HotLoop for CODESYS ships today, from the chart and provisioner to bare metal runs, and what comes next."
sidebar:
  label: "Roadmap"
---

Here is what HotLoop for CODESYS ships today and what comes next, so you can plan your install. [Where it stands](/codesys/where-it-stands/) has the proof.

## Shipped today: what you can install now

- A chart around HotLoop Edge with defaults for a runtime on a node: SQLite, one replica, tolerations that keep both pods through a lost control plane.
- A provisioner that applies a profile and keeps it right, with a revision that protects what a person changed.
- A profile that carries a list of devices of any protocol HotLoop speaks, so a listener comes back configured with no PLC needed.
- The device, tags, alarm, and screen made with no hand step, against a CODESYS Control for Linux SL 4.22.0.0 runtime in a container.
- Recovery from a runtime restart with no hands, about 88 seconds.
- A signed sign-in from the EmberCORE dashboard, with the refusals.
- HotLoop {{codesysNeeds}}, the release the chart wraps.
- The chart published at `{{codesysChartRepo}}`, {{codesys}} the newest.
- The provisioner image public, so it pulls with no login, 0.3.3.
- A multi-arch provisioner image, amd64 and arm64, from 0.3.3 and chart 0.3.8.
- Two OPC UA PubSub listeners on one UDP port, with HotLoop 4.22.0 and chart 0.3.7.
- [Release notes](/releases/codesys-0-3-10/) for every chart, 0.3.0 to 0.3.10.
- Run on bare metal (2026-11-17), including an install from the real App Store page as staff do it, k3s v1.35.7, a node that really loses its link to the control plane with the pods kept, a download from the CODESYS IDE while the runtime stays up, a runtime on the host's own network beside the HotLoop pod on one node, and a runtime with user management on and a certificate-secured OPC UA endpoint.

## Next: more than one screen per profile

- **Several screens in one profile.** A profile will carry several screens, each made with no hand step.
