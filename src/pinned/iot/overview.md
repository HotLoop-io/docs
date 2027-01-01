---
reviewed: hotloop=4.33.1
title: "HotLoop IoT: the automation base for one box"
description: "Run entities, automations, Glass screens, alarms, MQTT discovery and native drivers on one box. HotLoop IoT runs on SQLite or Postgres."
sidebar:
  label: "Overview"
---

:::note[IoT is out, first released in 4.18.10]
The image is `ghcr.io/hotloop-io/hotloop-iot:{{hotloop}}`. It is built for amd64, arm64 and arm/v7, about 63 MB on amd64 and 58 MB on a low-cost box. The chart is `hotloop-iot` from `https://hotloop.io/hotloop`. Both pull with no login. The Quadlet units are the `iot/` directory of [Podman Quadlet](/install/quadlet/). [Install it](/iot/install/). The pages in this section say what each feature has been run against. Where a page follows `main` and not the release, it says that too.
:::

You want every reading kept, every alarm raised and nothing moved by accident, on a small box. IoT is the base Edge and the Gateway are built on. It carries the entities, the rules, the alarms, and the one write gate nothing gets around. It is the smallest image of the three full products. Pick IoT for a low-cost ARM board, a NUC in a closet, smart plugs and sensors, or one PLC.

[Edge](/edge/overview/) is IoT plus the machine layer, and the [Gateway](/gateway/overview/) is Edge plus the site layer. A bigger product never takes anything away from IoT, so everything on these pages is in both.

## Everything you get in IoT

- **Entities and the plant tree.** Every tag gets an entity with an id that never changes, hung on one ISA-95 tree. [Entities](/iot/entities/), [the plant tree](/iot/equipment/).
- **Automations, rule blueprints, scripts, and setpoint recipes.** Rules compiled when you save, and named sequences, and setpoint sets that go through the write gate. [Automations](/iot/automations/), [rule blueprints](/iot/blueprints/), [scripts](/iot/scripts/), [setpoint recipes](/iot/recipes/).
- **Helpers, the logbook, and the sun.** The values your people own, one timeline of everything that happened, and sunrise worked out on the box. [Helpers](/iot/helpers/), [logbook](/iot/logbook/), [the sun](/iot/sun/).
- **Glass, notifications, and agent access.** Glass screens are built per role and alarms page a phone. An agent reads the plant and touches only what you armed. [HotLoop Glass](/iot/dashboards/), [notifications](/iot/notifications/), [agent access](/iot/mcp/).
- **Every native driver (a CODESYS runtime by symbol name, and OPC UA PubSub over UADP included), MQTT with discovery, and an embedded broker.** [Native drivers](/iot/protocols/), [the broker](/iot/broker/), [MQTT discovery](/iot/mqtt-discovery/), [network discovery](/iot/network-discovery/).
- **Devices that plug straight in, and imports from what you run today.** Serial and text devices, Arduino boards, ONVIF cameras and Shelly devices become tags with no cloud in between. A Home Assistant backup and an Ignition Perspective project come across as rules, scripts and Glass screens. A CODESYS PLC's own alarms land in the alarm list. [Serial and text devices](/iot/serial-protocols/), [Arduino](/iot/firmata/), [ONVIF cameras](/iot/onvif/), [Shelly](/iot/shelly/), [the home pack](/iot/home-pack/), [Home Assistant import](/iot/home-assistant-import/), [Perspective import](/iot/perspective-import/), [CODESYS alarms](/iot/codesys-alarms/).
- **UniFi, read-only until you arm a command,** and **history written to your own database or a Kafka broker.** UniFi reads the network. The few points that are commands (a locate LED, a restart, a PoE power cycle, a wireless network on or off, a client block) do nothing until somebody marks that tag writable. [UniFi](/iot/unifi/), [historian targets](/iot/historian-targets/).
- **Weather, energy, screens that travel, and thirteen more languages.** A roof station is one entity. A meter is a tag read as energy used, kept in 15 minute buckets with a tariff and a demand charge. A Glass screen exports to a file and imports into another install. A CODESYS visualization imports as a screen. The web UI speaks English and thirteen more languages. [Energy](/iot/energy/), [weather](/iot/weather/), [screen files](/iot/screen-file/), [CODESYS screen import](/iot/codesys-screen-import/), [languages](/iot/languages/).
- **Users, backups, and migrations that only add.** [Authentication](/iot/authentication/), [backups](/iot/backup/), [migrations](/iot/migrations/), and [the HTTP API](/iot/api/).

[The write gate](/gateway/write-gate/) is the one page to read before a real plant sees any of this. It applies to every product.

## IoT stays small: the machine and site layers live in Edge and the Gateway

Edge and the Gateway carry the OPC UA server and Sparkplug publishing with store and forward. They also carry fleet, multi-site and scheduled reports. None of it is switched off in IoT, because none of it is in the binary. No environment variable and no bad day can turn it on. The API keeps every route anyway, and a route for something IoT doesn't have answers `404` and names the product that does.

## Pick SQLite or PostgreSQL for your box

IoT runs on SQLite or PostgreSQL. The chart and the Quadlet units run PostgreSQL 17 by default, with 30 days of history kept. `HOTLOOP_DB_TYPE=sqlite` puts the whole thing on a file with no database container at all. In the chart that is `database.type`, and asking the IoT chart for `timescaledb` fails the install. Moving to another database is a backup and a restore. [The lineup](/products/) has the table, and [Backups](/iot/backup/) has the restore.

## Install it with Helm or Podman Quadlet

The two ways are the same as the rest of the lineup. [The IoT install page](/iot/install/) has the commands for both. The boxes follow `:stable` and update themselves, and [that page](/install/auto-update/) says what happens when an update does not start.

[Set up a free demo](https://hotloop.io/free-demo/) and read your first device the same hour.

Running it at a plant? [Using HotLoop in a business](/business/) covers licensing and how to reach us.
