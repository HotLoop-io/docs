---
reviewed: hotloop=4.33.1
title: "HotLoop Edge: edge HMI that runs through a WAN outage"
description: "Put an edge HMI at the machine with HotLoop Glass, an OPC UA server and Sparkplug B publishing, and keep every reading when the WAN drops."
sidebar:
  label: "Overview"
---

:::note[Edge ships in 4.18.10 and later]
Pull the image `ghcr.io/hotloop-io/hotloop-edge:{{hotloop}}`, built for amd64, arm64 and arm/v7, or the `hotloop-edge` chart from `https://hotloop.io/hotloop`. The image is about 68 MB on amd64 and 64 MB on arm, and both pull with no login. The Quadlet units are the `edge/` directory of [Podman Quadlet](/install/quadlet/), and [the install page](/edge/install/) walks through each path. The Gateway has published Sparkplug upstream from the edge since 4.5.0. Since 4.18.10, Edge does the same job in its own small image.
:::

A WAN outage should never blank the screen at your machine, and with Edge it doesn't. Edge is a box bolted next to a line. It reads the machine and runs your rules on the spot, so the line stays visible. When the link returns, it tells the rest of the plant what it saw. Every write goes through the same write gate as the rest of HotLoop.

It has everything [IoT](/iot/overview/) has, plus two things that matter at the edge.

## Put an edge HMI in front of the operator

You need a screen next to the machine, and you need it to keep working. HotLoop Glass is edge HMI in a browser, on any low-cost box beside the machine. It is panel PC HMI software with an HMI kiosk mode. You bind a screen to a physical display, and panel mode opens it full bleed. Run it beside Ignition Edge, or choose it as an Ignition Edge alternative on sites that need no license. [Install HotLoop Edge on your box](/edge/install/).

## Keep every reading when the WAN drops

- **[Sparkplug publishing and store-and-forward](/edge/edge-publish/).** Edge publishes everything it reads upstream as a Sparkplug B edge node. When the link dies, Edge buffers to disk and replays in order once the link returns. The historian upstream gets the outage backfilled and not a hole, as long as the outage fits the queue. The queue is 64 MiB by default, about 248,000 readings. That covers about 41 minutes at 100 readings a second, and about two minutes at 2,000. Past that, the oldest readings go first and every one is counted, and `edgePublish.queueMaxBytes` raises the limit. Readings sit in memory until the broker confirms them and go to disk when it stops. A test cuts the uplink under load, kills the process mid-outage and counts every reading. With the link up, a hard kill costs at most about one poll of readings.
- **[OPC UA server](/edge/opc-ua-server/).** The server is secured. A client writes a writable tag through Safe writes, with the same arming and audit as every other write. The SCADA you already own sees every tag with no new driver. Ignition 8.3.9 has read it end to end. It is on from the first start, on port 4840.

Local screens and logic keep running with the uplink down. A test boots the real binary against a link that swallows everything to prove it. A box that reboots during a WAN outage comes up with its screens and its alarms. Before 4.18.10 it crash-looped with no screens and no alarms until the WAN came back. HotLoop Glass is where the screens live, and it's in [IoT](/iot/dashboards/). A shared panel signs people in with a PIN or a badge, so every write names a person. It signs them out when it sits idle. Glass draws process symbols joined by pipes, with motor and valve faceplates beside them. Its high performance view is the ISA-101 grey page for operators.

## Use Edge at the machine and the Gateway across sites

Edge covers one box beside one line. Fleet management, multi-site roll-ups and scheduled reports belong to the [Gateway](/gateway/overview/). They are not part of the Edge binary.

## Choose the database that fits the box

Edge runs on SQLite, PostgreSQL or TimescaleDB from the same binary. The chart and the Quadlet units run TimescaleDB by default and keep 90 days of history unless you change it. In the chart that is `database.type`, and `HOTLOOP_DB_TYPE=sqlite` puts the box on a file with no database container. [The lineup](/products/) has the table.

## Install Edge and keep the line visible

[The Edge install page](/edge/install/) has Helm and Podman Quadlet, with the commands. Moving a site up a product keeps every device, tag, entity, automation, alarm, user and hour of history. [The lineup](/products/) has the steps. Install Edge now, and the next WAN outage finds your screens, alarms and history already running on the box.

Running it at a plant? [Using HotLoop in a business](/business/) covers licensing and how to reach us.
