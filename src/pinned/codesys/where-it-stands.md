---
title: "HotLoop for CODESYS: proven on a real runtime"
description: "See what HotLoop for CODESYS has been run against, from a live CODESYS runtime on a k3s node to bare metal, and what is published."
sidebar:
  label: "Where it stands"
---

Before you put HotLoop beside a PLC, you want to know what it has really been run against. This page lists what is published and what has been proven.

## What is published, and where to pull it

- **The chart.** `hotloop-codesys` {{codesys}} is in the index at `{{codesysChartRepo}}`, published on 2026-12-20, with every earlier version still there beside it. It wraps HotLoop {{codesysNeeds}}. [The release notes](/releases/codesys-0-3-5/) say what each chart changed, so you know what moved before you install {{codesys}}.
- **The provisioner image.** `ghcr.io/hotloop-io/hotloop-provision` at 0.3.3 pulls with no login for amd64 and arm64, and the chart runs it.
- **The App Store listing.** The EmberCORE App Store lists it, and EmberNET installs it onto your tenant.

## What it has been run against: a real runtime on a k3s node

The test setup is the chart on a k3s node with Store-shaped values. The same node runs a real CODESYS Control for Linux SL 4.22.0.0 runtime with a demo program, plus a HotLoop Edge image. It delivered all of this:

- The device, its tags (none writable), its alarm and its screen appeared with no hand step.
- Every value read good and moved.
- The pods came back after a pod delete.
- Through a runtime restart the install read bad with the reason "the PLC's runtime is not answering". It came back by itself about 88 seconds later.
- A signed sign-in from the dashboard signed a person in as an operator or an admin. A wrong app, a wrong tenant, an expired one, a wrong issuer and a tampered one were each refused.
- The published chart renders from the live index with Helm.

HotLoop core's CODESYS driver, the connector under it, is verified live against a CODESYS Control for Linux SL 4.22.0.0 runtime for reads and writes. All of it has also run on bare metal (2026-11-17).

## One profile makes one screen and any number of devices

A profile makes one screen. It makes one device from `device`, or several of any protocol from `devices`. [The roadmap](/codesys/roadmap/) says what comes next.
