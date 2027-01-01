---
title: "HotLoop for CODESYS: screens beside your PLC"
description: "Give your CODESYS PLC screens, alarms and history beside the runtime, read over its own OPC UA server, with nothing installed in CODESYS."
sidebar:
  label: "Overview"
---

Your operators need a screen, and the PLC needs no download to give them one. HotLoop for CODESYS is HotLoop running on the same node as a CODESYS runtime. It reads the PLC's variables through the runtime's own OPC UA server. It puts them on screens for a panel PC, a phone or a wall. It raises alarms on them and keeps the history. Nothing is installed in CODESYS and nothing writes to the PLC. It is the screen you would otherwise build in CODESYS WebVisu, drawn outside the runtime. Operators get a screen with no download to the PLC, and the PLC gets a second set of eyes. Those eyes depend on nothing else on the node.

It is one of the eight HotLoop products, with its own release line. The newest chart is {{codesys}}, published on 2026-12-20. Under it sits HotLoop Edge, so everything on the [Edge pages](/edge/overview/) is true here too.

![The Line 2 Glass screen: four value cards, a gauge, a fifteen minute trend, and an alarm list](/codesys/screen.png)
![The same, in dark](/codesys/screen-dark.png)

These screens come from a real run: HotLoop's default interface reading a CODESYS Control for Linux SL 4.22.0.0 runtime. The PLC program is HotLoop's demo, so the numbers are the demo's. The [profile](/codesys/profile/) supplies the labels (Line 2, Mixer temperature, Riverside Bottling).

## Three parts give you a working screen

| Part | What it is | Where it lives |
|---|---|---|
| The chart, `hotloop-codesys` | A wrapper around `hotloop-edge` with defaults for a runtime on a node: SQLite, one replica, and every HotLoop Edge feature switched on. Every HotLoop chart fix reaches it. | `{{codesysChartRepo}}` |
| The provisioner | One static Go binary that applies a profile to HotLoop and keeps it right. It holds no profile. | `ghcr.io/hotloop-io/hotloop-provision` |
| A profile | One JSON file: the device, the variables to keep, the alarms, and one screen. The one input you give. | A Secret in the install's namespace, [described here](/codesys/profile/) |

## Read every variable by the name your programmer gave it

CODESYS documents one way for a third party to read a controller's variables, and that is the runtime's own OPC UA server. The PLC publishes what you want seen with a Symbol Configuration in the IDE. HotLoop reads those variables by the names the programmer gave them, like `Application.GVL_Line.rTemp`, and not by a node id. The Symbol Configuration is the only change to the PLC project. The CODESYS Gateway's channel protocol is not documented for third parties, so HotLoop uses OPC UA.

HotLoop core's CODESYS connector does the reading. It is the OPC UA driver plus what a CODESYS PLC needs on top. It discovers what the application exports and the types it has, and it walks arrays and structures into one point per field. It reconnects with no hands after a restart or a download, and it cuts every request to the limits the runtime publishes. The [protocols page](/iot/protocols/) carries the connector's reference from HotLoop 4.19.4 on, and it says what the connector was verified against and what it was not.

## The provisioner keeps your screens right by itself

Once HotLoop and the node's own runtime both answer, the provisioner sets up the profile's device, variables, alarms and screen, and then it looks again every five minutes. A variable the PLC has gained since is added, and one the PLC no longer has reads bad with the server's reason. The screen and the alarms are made when missing. They are replaced only when the profile's `revision` is higher than the one that made them, so a change a person made survives until a newer profile ships.

## Read-only by design, with nothing added to the runtime

- **Your PLC stays read-only.** Every tag the provisioner sets up is read-only, and the profile marks none writable. When a person arms a tag later, the [write gate](/gateway/write-gate/) and the PLC's own symbol rights both get a say.
- **The runtime stays untouched.** HotLoop adds no library, no task and no agent.
- **Your node stays light.** HotLoop uses SQLite on the node's own storage with one replica, so there is no database pod.
- **Your screens survive a lost link.** Both pods tolerate an unreachable or not-ready node with no time limit, and the tolerations are in the chart. [Where it stands](/codesys/where-it-stands/) says what has been run on a real node.

## Put screens beside your PLC today

HotLoop sits beside the runtime, reads it through its own OPC UA server, and changes nothing in your PLC project but the Symbol Configuration. [Install HotLoop for CODESYS](/codesys/install/), read what a [profile](/codesys/profile/) holds, or see [where it stands](/codesys/where-it-stands/) and the [roadmap](/codesys/roadmap/). Running it at a plant? [Using HotLoop in a business](/business/) covers licensing and how to reach us.
