---
reviewed: hotloop=4.26.5
title: "Edge HMI: HotLoop Edge Overview"
description: "Edge HMI with HotLoop Glass at the machine: IoT plus an OPC UA server, Sparkplug B publishing, and store-and-forward that rides out the uplink."
sidebar:
  label: "Overview"
---

:::note[Edge is out, first released in 4.18.10]
The image is `ghcr.io/hotloop-io/hotloop-edge:{{hotloop}}` built for amd64, arm64 and arm/v7, about 37 MB on amd64 and 34 MB on arm, and the chart is `hotloop-edge` from `https://hotloop.io/hotloop`. Both pull with no login. The Quadlet units are the `edge/` directory of [Podman Quadlet](/install/quadlet/). [Install it](/edge/install/). Before 4.18.10 the Gateway could run at the edge and publish Sparkplug upstream, and it has since 4.5.0, but it was the whole Gateway to do it.
:::

Edge is a box bolted next to a line. It reads the machine, runs the rules on the machine, keeps working when the WAN goes down, and tells the rest of the plant what it saw. It runs on the same write gate as everything else.

It has everything [IoT](/iot/overview/) has, and two things on top.

## Edge HMI, right at the machine

You need a screen next to the machine. HotLoop Glass is edge HMI in a browser, on any low-cost box next to a machine. It is panel PC HMI software with an HMI kiosk mode: bind a screen to a physical display and panel mode opens it full bleed. Run it beside Ignition Edge, or choose it as an Ignition Edge alternative on the sites that need no license. [Try HotLoop free](/edge/install/).

## What Edge adds

- **[Sparkplug publishing and store-and-forward](/edge/edge-publish/).** It publishes everything it reads upstream as a Sparkplug B edge node. When the link dies it buffers to disk and replays in order when the link comes back, so the historian upstream gets the outage backfilled and not a hole, as long as the outage fits the queue. The queue is 64 MiB by default, about 248,000 readings: about 41 minutes at 100 readings a second, about two minutes at 2,000. Past it the oldest readings go first, every one counted, and `edgePublish.queueMaxBytes` raises it. Readings go to memory while the broker confirms them and to disk only when it stops, and a test cuts the uplink under load, kills the process mid-outage and counts every reading. A hard kill with the link up can still cost about one poll of readings, and the page says so, with the numbers.
- **[OPC UA server](/edge/opc-ua-server/).** Secured, and a client writes a writable tag through Safe writes, with the same arming and audit as every other write. The SCADA you already own sees every tag with no new driver, and Ignition 8.3.9 has read it end to end. It is on from the first start, on port 4840.

The local screens and logic keep running with the uplink down, and a test boots the real binary against a link that swallows everything to prove it. A box that reboots during a WAN outage comes up with its screens and its alarms, where before 4.18.10 it crash-looped with no screens and no alarms until the WAN came back. HotLoop Glass is where the screens live, and it's in [IoT](/iot/dashboards/). A shared panel signs people in with a PIN or a badge, so every write names a person, and it signs them out when it sits idle. Glass draws process symbols joined by pipes, with motor and valve faceplates beside them, and its high performance view is the ISA-101 grey page for operators.

## What it doesn't have

No fleet, no multi-site, and no scheduled reports. Those are the [Gateway's](/gateway/overview/), and they aren't in the Edge binary.

## Databases

SQLite, PostgreSQL, or TimescaleDB, from the same binary. The chart and the Quadlet units run TimescaleDB by default, and 90 days of history is kept unless you change it. In the chart that is `database.type`, and `HOTLOOP_DB_TYPE=sqlite` puts the box on a file with no database container. [The lineup](/products/) has the table.

## Installing it

[The Edge install page](/edge/install/) has Helm and Podman Quadlet, with the commands. Moving a site from IoT to Edge to the Gateway keeps every device, tag, entity, automation, alarm, user, and hour of history, and [the lineup](/products/) has the how.

Running it at a plant? [Using HotLoop in a business](/business/) covers licensing and how to reach us.
