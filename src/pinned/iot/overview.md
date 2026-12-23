---
reviewed: hotloop=4.27.1
title: "HotLoop IoT overview"
description: "HotLoop IoT is the automation base. It has entities, automations, Glass screens, alarms, MQTT discovery, and native drivers. It runs on SQLite or Postgres."
sidebar:
  label: "Overview"
---

:::note[IoT is out, first released in 4.18.10]
The image is `ghcr.io/hotloop-io/hotloop-iot:{{hotloop}}` built for amd64, arm64 and arm/v7, about 31 MB on amd64 and 29 MB on a low-cost box, and the chart is `hotloop-iot` from `https://hotloop.io/hotloop`. Both pull with no login. The Quadlet units are the `iot/` directory of [Podman Quadlet](/install/quadlet/). [Install it](/iot/install/). The pages in this section say what each feature has been run against, and where a page follows `main` and not the release, it says that too.
:::

IoT is the base Edge and the Gateway are built on. If the machine in front of you is a low-cost ARM board, a NUC in a closet, a rack of smart plugs and sensors, or one PLC on a bench, this is the one. It is the smallest image of the three full products, and it still carries everything that makes HotLoop useful: the entities, the rules, the alarms, and the one write gate that nothing gets around.

A bigger product never takes anything away from it. [Edge](/edge/overview/) is IoT plus the machine layer. The [Gateway](/gateway/overview/) is Edge plus the site layer. Everything on these pages is in both of them.

## What IoT has

- **Entities and the plant tree.** Every tag gets an entity with an id that never changes, hung on one ISA-95 tree. [Entities](/iot/entities/), [the plant tree](/iot/equipment/).
- **Automations, rule blueprints, scripts, and setpoint recipes.** Rules compiled when you save, and named sequences, and setpoint sets that go through the write gate. [Automations](/iot/automations/), [rule blueprints](/iot/blueprints/), [scripts](/iot/scripts/), [setpoint recipes](/iot/recipes/).
- **Helpers, the logbook, and the sun.** The values your people own, one timeline of everything that happened, and sunrise worked out on the box. [Helpers](/iot/helpers/), [logbook](/iot/logbook/), [the sun](/iot/sun/).
- **Glass, notifications, and agent access.** HotLoop Glass screens built per role, alarms that page a phone, and an agent that can read the plant and touch only what you armed. [HotLoop Glass](/iot/dashboards/), [notifications](/iot/notifications/), [agent access](/iot/mcp/).
- **Every native driver (a CODESYS runtime by symbol name, and OPC UA PubSub over UADP included), MQTT with discovery, and an embedded broker.** [Native drivers](/iot/protocols/), [the broker](/iot/broker/), [MQTT discovery](/iot/mqtt-discovery/), [network discovery](/iot/network-discovery/).
- **Devices that plug straight in, and imports from what you run today.** Serial and text devices, Arduino boards, ONVIF cameras and Shelly devices become tags with no cloud in between. A Home Assistant backup and an Ignition Perspective project come across as rules, scripts and Glass screens, and a CODESYS PLC's own alarms land in the alarm list. [Serial and text devices](/iot/serial-protocols/), [Arduino](/iot/firmata/), [ONVIF cameras](/iot/onvif/), [Shelly](/iot/shelly/), [the home pack](/iot/home-pack/), [Home Assistant import](/iot/home-assistant-import/), [Perspective import](/iot/perspective-import/), [CODESYS alarms](/iot/codesys-alarms/).
- **UniFi, read-only until you arm a command,** and **history written out to your own database, or to a Kafka broker.** UniFi reads the network, and the few points that are commands (a locate LED, a restart, a PoE power cycle, a wireless network on or off, a client block) do nothing until somebody marks that tag writable. [UniFi](/iot/unifi/), [historian targets](/iot/historian-targets/).
- **Weather, energy, screens that travel, and thirteen more languages.** A roof station is one entity. A meter is a tag read as energy used, kept in 15 minute buckets with a tariff and a demand charge. A Glass screen exports to a file and imports into another install, and a CODESYS visualization imports as a screen. The web UI speaks English and thirteen more languages. [Energy](/iot/energy/), [weather](/iot/weather/), [screen files](/iot/screen-file/), [CODESYS screen import](/iot/codesys-screen-import/), [languages](/iot/languages/).
- **Users, backups, and migrations that only add.** [Authentication](/iot/authentication/), [backups](/iot/backup/), [migrations](/iot/migrations/), and [the HTTP API](/iot/api/).

[The write gate](/gateway/write-gate/) is the one page to read before a real plant sees any of this. It applies to every product.

## What it doesn't have

No OPC UA server, no Sparkplug publishing with store and forward, no fleet, no multi-site, no scheduled reports. Those aren't switched off in IoT, they aren't in the binary, so no environment variable and no bad day can turn them on. The API keeps every route anyway, and a route for something IoT doesn't have answers `404` and names the product that does.

## Databases

SQLite or PostgreSQL. The chart and the Quadlet units run PostgreSQL 17 by default, with 30 days of history kept, and `HOTLOOP_DB_TYPE=sqlite` puts the whole thing on a file with no database container at all. In the chart that is `database.type`, and asking the IoT chart for `timescaledb` fails the install. Moving to another database is a backup and a restore. [The lineup](/products/) has the table, and [Backups](/iot/backup/) has the restore.

## Installing it

Helm or Podman Quadlet, the same two ways as the rest of the lineup, and [the IoT install page](/iot/install/) has the commands for both. The boxes follow `:stable` and update themselves, and [that page](/install/auto-update/) says what happens when an update can't start.

Running it at a plant? [Using HotLoop in a business](/business/) covers licensing and how to reach us.
