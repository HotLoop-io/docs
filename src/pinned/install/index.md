---
title: "Install HotLoop and read your PLC today"
description: "Install any HotLoop product with Helm on k3s or with Podman Quadlet on a box, and let every box follow the stable tag and update itself."
sidebar:
  label: "Install"
---

You want HotLoop reading your equipment without a long setup, and two real install paths get you there. Use Helm on k3s or any Kubernetes, or use Podman with Quadlet on a box that isn't in a cluster. Both keep running after the shell that started them is gone. A plain `podman run` is a quick way to kick the tires, and Flow's page says so, but it isn't an install.

## Pick the install path that fits your box

| You have | Use | Page |
|---|---|---|
| A k3s or Kubernetes cluster | Helm | [k3s and Helm](/install/helm/) |
| A low-cost box, a NUC or a small industrial PC, no cluster | Podman Quadlet | [Podman Quadlet](/install/quadlet/) |
| Either, and you want to know how updates behave | | [Safe updates](/install/auto-update/) |

## Install any of eight products today

| Product | Latest release | Helm | Quadlet | Start here |
|---|---|---|---|---|
| [HotLoop IoT](/iot/overview/) | {{hotloop}} | Yes | Yes | [Install IoT](/iot/install/) |
| [HotLoop Edge](/edge/overview/) | {{hotloop}} | Yes | Yes | [Install Edge](/edge/install/) |
| [HotLoop Gateway](/gateway/overview/) | {{hotloop}} | Yes | Yes | [Install the Gateway](/gateway/install/) |
| [HotLoop Relay](/relay/overview/) | {{hotloop}} | Yes | Yes | [Install the Relay](/relay/install/) |
| [HotLoop Flow](/flow/overview/) | {{flow}} | Yes | Yes | [Install Flow](/flow/install/) |
| [HotLoop Cascade](/cascade/overview/) | {{cascade}} | Yes, no login needed | Yes, no login needed, see [Cascade with Podman Quadlet](/cascade/quadlet/) | [Running Cascade](/cascade/running/) |
| [HotLoop for CODESYS](/codesys/overview/) | {{codesys}} | Yes, or the EmberCORE App Store | No | [Install HotLoop for CODESYS](/codesys/install/) |
| [HotLoop Transmitter](/transmitter/overview/) | 1.3.0 | No, it is a CODESYS library | No, it is a CODESYS library | [Install Transmitter](/transmitter/install/) |

HotLoop IoT, Edge, Gateway and Relay come out of one tag in lockstep, so they share a version number. Flow, Cascade, HotLoop for CODESYS and Transmitter each have their own. The IoT, Edge and Gateway Quadlet units need Podman 5.0 or newer, and the Relay's unit was run on Podman 4.9.3. Debian Bookworm ships Podman 4.3, which has no Quadlet, so put a low-cost box on Trixie or newer.

## Install from the EmberNET App Store in 1 minute 7 seconds

On EmberNET, the App Store is the install. It runs the same Helm chart for you on the node you pick, so you skip the chart, the values file and the command line. We timed it on a real node: 1 minute 7 seconds from opening the App Store to live readings on the board.

<figure>
<video controls preload="none" playsinline width="1920" height="1080" poster="/embernet-install/poster.webp" aria-label="Installing HotLoop Gateway from the EmberNET App Store, start to live data in 1 minute 7 seconds" style="width:100%;height:auto;aspect-ratio:16/9">
<source src="/embernet-install/install-hotloop-on-embernet.mp4" type="video/mp4" />
<source src="/embernet-install/install-hotloop-on-embernet.webm" type="video/webm" />
Your browser cannot play this video. <a href="/embernet-install/install-hotloop-on-embernet.mp4">Download it</a>.
</video>
<figcaption>One take, real time. The clock runs from the moment the App Store opens until HotLoop is reading data, and the wait for the install is shown at four times speed.</figcaption>
</figure>

1. In EmberCORE, open the **App Store**.

   ![The EmberCORE App Store catalog with its Category, Publisher, and Sort filters](/embernet-install/hotloop-install-01-app-store.webp)

2. Pick the **HotLoop** category, then press **Deploy** on HotLoop Gateway. Each HotLoop product has its own card in this category.

   ![The App Store filtered to the HotLoop category, showing the HotLoop Cascade, Edge, Relay, Flow, Gateway, and IoT cards](/embernet-install/hotloop-install-02-hotloop-apps.webp)

3. Choose the node and press **Deploy** again.

   ![The Deploy HotLoop Gateway dialog with a node chosen](/embernet-install/hotloop-install-03-choose-node.webp)

4. EmberCORE confirms the install, and HotLoop Gateway appears under **Running apps** with its version and its Flux address.

   ![The EmberCORE message that HotLoop Gateway is being installed on the node](/embernet-install/hotloop-install-04-installing.webp)

   ![Running apps with HotLoop Gateway running, its version, its Flux address online, and the Launch, Open, Pod shell, Device shell, and Remove buttons](/embernet-install/hotloop-install-05-running.webp)

5. Press **Launch**. EmberCORE signs you in, and HotLoop opens with the box's own health already reading, so the first thing you see is live data.

   ![HotLoop Gateway open inside EmberCORE and signed in, showing one device with 4 of 4 tags reporting and no alarms, with Glass in the menu](/embernet-install/hotloop-install-06-hotloop-signed-in.webp)

6. Pin the tags you care about, and they become live gauges on the board.

   ![The Pin a tag to the board dialog listing the node's CPU, memory, and disk tags](/embernet-install/hotloop-install-07-pin-a-tag.webp)

   ![The HotLoop board with live gauges for CPU, memory, and disk utilization on the node, with Glass in the menu](/embernet-install/hotloop-install-08-board-live.webp)

The EmberNET docs walk the same install with a page for each app: [HotLoop Gateway on EmberNET](https://embernet.ai/docs/app-store/hotloop).

## Protect your data before a real plant depends on it

- Read [the write gate](/gateway/write-gate/). It is the same in every product, and it is why nothing moves a machine you didn't arm.
- On a low-cost box, put the database on a USB SSD and not the SD card. History writes all day, every day, and SD cards wear out from exactly that.
- Back up the device password key. It lives outside the database and outside a backup, so it is part of your data. [Backups](/iot/backup/) says how.
- Take a backup before you move a site up a product or upgrade across a release, and copy it off the box.
