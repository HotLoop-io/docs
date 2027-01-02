---
reviewed: hotloop=4.33.1
title: "PLC Gateway, PLC Historian and MQTT Historian"
description: "Keep every reading with a PLC historian and MQTT historian in one box, plus ISA-18.2 alarm management and a PLC gateway with twenty-one native drivers."
sidebar:
  label: "Overview"
---

:::note[{{hotloop}} is out]
Four products come from one tag: [IoT](/iot/overview/), [Edge](/edge/overview/), the Gateway and the [Relay](/relay/overview/), each with its own image and chart. All four are built for amd64 and arm64 in {{hotloop}}. The three small ones are built for arm/v7 too. The Gateway keeps `ghcr.io/hotloop-io/hotloop:{{hotloop}}` and the chart `hotloop` from `https://hotloop.io/hotloop`, and both pull with no login. [Install the Gateway](/gateway/install/).

Upgrading keeps your data, and the path depends on where you start. From 4.18.11 it is a `helm upgrade`, and agents can write after it, so read the two things that change. From 4.17.0 it is a plain `helm upgrade`. Skip `--reuse-values`, because a couple of defaults moved. From 4.16.0 or 4.3.1 you go through 4.17.0 first. [Read the upgrade page first](/gateway/upgrading/), and you find out here what a stuck rollout would otherwise tell you.
:::

A historian, an alarm server, a rules engine and a pile of glue are four systems on four schedules. You spend your nights finding out which one stopped. HotLoop Gateway replaces them with one chart. It polls PLCs and servers in their own protocols and keeps every reading and its quality in a historian. It raises ISA-18.2 alarms that page a phone, runs automations against all of it, and hands the whole plant to agents over MCP. A site runs the Gateway and its database, and nothing else.

The Gateway can also command equipment, so every value headed for a device goes through [one write gate](/gateway/write-gate/). Every tag is read-only until somebody arms it. A value outside its range is refused instead of clamped. Every attempt is audited before it touches the wire, refusals included.

It is written in Go from scratch, as one static binary on a distroless base with no sidecar and no interpreter. It runs as a non-root user with every capability dropped, on a read-only root filesystem.

## Keep PLC history next to the machine with industrial historian software

History belongs next to the PLC, so the industrial historian software inside the Gateway stores every reading with its quality. You need no license key and no separate server, and the quality flag tells you which values to trust. [Install HotLoop free and start recording](/iot/install/).

## Record every MQTT topic and every alarm event in the same box

The MQTT historian stores every topic. ISA-18.2 alarm management keeps every event in the record, so alarm management stops living in a spreadsheet. The industrial alarm management software that keeps that record is part of the same box. [Download HotLoop](/iot/install/) and start recording.

## Start with the page that matches your job

These pages hold in {{hotloop}} and in every release back to 4.16.0:

- [Install](/gateway/install/) covers Helm from the published chart or Podman Quadlet on a box. It also covers the key to back up and the few values to set before a real plant sees it.
- [Upgrading](/gateway/upgrading/) is the procedure that keeps your data from 4.17.0, 4.16.0 or 4.3.1. It lists every API change a script will trip over.
- [The write gate](/gateway/write-gate/) lists every check between a request and a machine, in the order the code runs them, and what each refusal answers.
- [Native drivers](/iot/protocols/) lists all twenty-one, and the eight more protocols that come in through gateway mode.
- [Automations](/iot/automations/) covers triggers, conditions and actions. It also says why a rule is compiled when you save it and not when it fires at 3 AM.
- [Agent access](/iot/mcp/) is the Gateway as an MCP server and client, and how one Gateway reads every site.

New in 4.19.4, and not in 4.18.11:

- Agents write through the same gate as the screen (MCP is on in every product, and the endpoint always has a token).
- A value written to a scaled tag lands in the register the way you meant it.
- A CODESYS runtime is read by the names in its Symbol Configuration.
- A Kafka event stream joins the historian targets.
- OPC UA PubSub over UADP subscribes and publishes, and `hostNetwork` is a chart setting.

4.19.5 is its multi-arch build. 4.19.8 adds a Logbook fix and tag pickers that search the whole plant. [The release notes](/releases/hotloop-4-19-4/) say what each one buys you, and what it costs.

New in 4.18.11, and not in 4.18.10: the database is PostgreSQL 17 with an upgrade that runs itself. SNMP and BACnet/IP come through one integrations flow. You also get kiosk sign-in with a lockout, alarm escalation, and a UI that installs on a phone. [The release notes](/releases/hotloop-4-18-11/) say what each one buys you, and what it costs.

New in 4.18.10, and not in 4.17.0: the four-product lineup and a choice of database. You also get MQTT, network discovery, historian targets, and boxes that update themselves. [The release notes](/releases/hotloop-4-18-10/) say what each one buys you.

New in 4.17.0, and not in 4.16.0:

- [Recipes](/iot/recipes/), [Scripts](/iot/scripts/), [Blueprints](/iot/blueprints/), [Helpers](/iot/helpers/), [Logbook](/iot/logbook/) and [UniFi Network](/iot/unifi/). [The release notes](/releases/hotloop-4-17-0/) say what each one buys you.

## Every reading, alarm and entity keeps its meaning

**Historian.** The Gateway uses TimescaleDB by default (on PostgreSQL 17 since 4.18.11), and plain PostgreSQL or a SQLite file work too, because [the database is a setting](/releases/hotloop-4-18-10/). The history table is a hypertable when the extension is there and natively range-partitioned when it isn't, so plain PostgreSQL works instead of failing. Set a deadband per tag. A sensor jittering in its last bit otherwise writes a row every scan, and a thousand tags polled every second is about 86 million rows a day.

**Alarms.** The Gateway follows ISA-18.2, including the state most homegrown systems miss: `rtn-unack`, an alarm that cleared on its own before anybody saw it. Acknowledged and returned-to-normal are separate axes. The transient trip at 03:00 is still on the list when the morning shift walks in, instead of vanishing unseen. Asymmetric deadbands and on and off delays keep a borderline value from chattering the list into noise nobody reads. Shelving tops out at 24 hours, because a shelve with no end is a suppression nobody wrote down.

**Quality.** Every reading carries good, uncertain or bad, and bad means the value is not known, never zero. Alarms hold their state on a bad reading instead of evaluating it, so a dead instrument shows up as a dead instrument and not as a process upset. Trends and reports aggregate good readings only and count what they left out. A period with nothing good gets no value at all. Zero is a reading (a closed valve, a flow of nothing), and nobody took this one.

**Entities.** You work with the infeed pump, not register 40001. Every tag gets an entity for free. A motor, valve or PID loop is one entity built from the tags it really is, and all of it hangs on one ISA-95 plant tree. Rules, screens and agents read like the plant instead of like a register map. A motor is running when its running contact says so, never because we told it to start.

**Paging.** The Gateway pages through ntfy, Gotify, Discord, webhook and email. Press Acknowledge on your phone and the alarm is acknowledged in the Gateway, through a link that is signed, expires and works once. The Discord bot has been tested against a stand-in that enforces Discord's documented protocol.

## Run the plant from screens that tell the truth

**Board** is the screen that gets left on a wall. Pinned tags are gauges with their alarm limits drawn where they really fall on the arc, and the last minute of history underneath. The layout is stored with the plant and not in a browser, so the panel PC on the floor and the laptop in the office show the same board.

**Entities** is the plant the way people talk about it, each thing under its place on the tree. Quality is drawn before the value. A bad reading shows its last good value greyed and hatched, so nothing you can't believe ever looks like something you can. An operator who trusts a stale number is how a tank gets overfilled. **Plant** is the tree editor.

**Overview, Devices, Tags, Trends, Alarms, Automations, and Protocols** are the working screens. 4.17.0 adds four: **Logbook** is the timeline, **Scripts** runs named sequences with a form for their fields, **Setpoint recipes** applies a set of setpoints and shows exactly what went out (a value that didn't read back shows amber, never green), and **Rule blueprints** turns a rule with blanks into a real rule, with **Check first** showing what it would do before it exists. Since 4.18.10, **Devices** also lists what discovery found, read-only until an admin accepts it. **Sites** reads across plants, and a site that doesn't answer is shown as unreachable, with the reason, and left out of the roll-up. Counting a plant you can't reach as zero alarms is how a head office decides everything's fine on the worst night of the year.

**Settings** shows what the Gateway is actually running with: every setting, its effective value, and whether it came from the database, an environment variable or the default. When it does something you didn't expect, this is where you find out why. The safety switches are read-only there, because the master control over whether this process can command equipment sits outside the browser session that issues the writes.

## Start small and grow to the Gateway without rework

HotLoop is one codebase shipped as four products, all released together from one tag: IoT, Edge, the Gateway and the Relay. The Gateway is the top of the line. It has everything in IoT and Edge, plus fleet management, multi-site roll-ups and scheduled reports. Features split the products, but protocols never will. Every product speaks every protocol we have, so nobody buys up a tier to read the PLC on their bench. Install the Gateway, and one chart replaces the historian, the alarm server, the rules engine and the glue. [The lineup](/products/) has what each one carries.

All four are installable today, all {{hotloop}}. The Relay is its own image and chart, about 20 MB against the Gateway's 70, with no database and no UI. The Gateway's Fleet management tracks and commands every registered Relay over the API and MCP (`/api/fleet`).

Running it at a plant? [Using HotLoop in a business](/business/) covers licensing and how to reach us.

## See what each release brought you

Each release has its own notes, and the notes hold the detail in one place.

- [4.25.0](/releases/hotloop-4-25-0/): an Ignition Perspective project comes across as Glass that runs the line, security levels decide who can make which equipment write, the OPC UA server takes writes through Safe writes, a backup restores on a running Gateway, and OPC UA PubSub keys rotate on their own. This build is amd64 only, and 4.25.1 is the one small bump that builds the arm images.
- [4.24.6](/releases/hotloop-4-24-6/): every feature has one name in the menu, the screens and the help text, in all fourteen languages. This build is amd64 only, and 4.24.7 is the one small bump that builds the arm images.
- [4.24.0](/releases/hotloop-4-24-0/): screens are P&IDs, with tanks, pumps and valves joined by pipes that route themselves in right angles, carry a medium and re-route when a symbol moves, a CODESYS PLC's own alarms show in the alarm list and an acknowledge goes back to the PLC, a script run always ends, and a box's data volume always reads. This build is amd64 only, and the next version is the one small bump that builds the arm images.
- [4.23.6](/releases/hotloop-4-23-6/): UniFi Protect, Access and PDU outlets, a Shelly device, OPC UA PubSub security and metadata, a silent Modbus device that reads bad on every point, and the finished features on from the first start, with the alarm channels and the edge publisher waiting for a destination under Settings. It carries 4.23.4's and 4.23.5's changes too, because neither was published. This build is amd64 only, and the next version is the one small bump that builds the arm images.
- [4.23.3](/releases/hotloop-4-23-3/): any symbol on any screen can be shown and painted by a rule on a tag, and a WebVisu screen keeps its hiding and its alarm colors when it comes over. This build is amd64 only.
- [4.23.2](/releases/hotloop-4-23-2/): a CODESYS visualization imports as a screen, the box reports its own health to the EmberNET dashboard behind a login that can read and nothing else, and an energy meter can carry a demand charge. This build is amd64 only, and the next version is the one small bump that builds the arm images.
- [4.23.1](/releases/hotloop-4-23-1/): weather stations and energy meters, the web UI in thirteen more languages, dashboards that export to a file and import into another install, and the first commands to a UniFi console. 4.23.0 was tagged and never published, so this release carries what its notes list. This build is amd64 only.
- [4.22.1](/releases/hotloop-4-22-1/): the multi-arch build of 4.22.0, with no change to the product.
- [4.22.0](/releases/hotloop-4-22-0/): a panel page fills its screen edge to edge at any size, the Alarms screen imports a CODESYS Export Alarms file, and OPC UA PubSub devices on one address and port share one socket. This build is amd64 only, and 4.22.1 is the one small bump that builds the arm images.
- [4.21.1](/releases/hotloop-4-21-1/): the multi-arch build of 4.21.0, with no change to the product.
- [4.21.0](/releases/hotloop-4-21-0/): a client can sign in to the OPC UA server with an X.509 certificate an admin attached to a user (off until `HOTLOOP_OPCUA_SERVER_ALLOW_X509=true`), OPC UA passwords of 65 to 72 bytes sign in, and the deprecated security policies `Basic128Rsa15` and `Basic256` are off by default, on upgrades too (`HOTLOOP_OPCUA_SERVER_ALLOW_DEPRECATED_POLICIES=true` brings them back for a legacy client). The CODESYS alarm import reads an Outside range alarm as a lo and a hi. One migration, 0027, which only adds a table.
- [4.20.2](/releases/hotloop-4-20-2/): an EtherNet/IP device with two or more tags in a batch no longer panics its poll, and `version` prints the version with no configuration. The first core release under the EmberNET Source License 1.0.
- [4.20.1](/releases/hotloop-4-20-1/): the multi-arch build of 4.20.0, with no change to the product.
- [4.20.0](/releases/hotloop-4-20-0/): the new web UI is the page at `/` and the old one is gone, with the same screens and controls, HotLoop's colors, the screens grouped Operate, Plant, Build and System, and a bar of five on a phone. MCP can change everything it can read: 128 tools, sixty-four that change configuration and thirty-seven for the administrator's own functions, each one route of the API run through its own handler with that route's permission, a required reason and the agent in the audit line, behind `allowMcpWrites`. This build is amd64 only, and the next release builds the arm images.
- [4.19.11](/releases/hotloop-4-19-11/): the setpoint and symbol page dashboard cards, a write to a CODESYS or OPC UA tag read back from the PLC, a CODESYS device read once a second, alarms imported from a CODESYS project, the UniFi screens drawing a trace before the number beside it, and a Kafka or Redpanda target that says why a broker refuses writes. This build is amd64 only, and the next release is the one small bump that builds the arm images.
- [4.19.10](/releases/hotloop-4-19-10/): the multi-arch build of 4.19.8, with no change to the product. There is no 4.19.9.
- [4.19.8](/releases/hotloop-4-19-8/): the Logbook's Older entries button keeps its page, and every tag picker searches the whole plant. It carries 4.19.6's and 4.19.7's changes too, because neither was published.
- [4.19.5](/releases/hotloop-4-19-5/): the multi-arch build of 4.19.4, with nothing else in it.
- [4.19.4](/releases/hotloop-4-19-4/): agent writes and a token on every MCP endpoint, scaled writes that land right, CODESYS by symbol name, a Kafka event stream, OPC UA PubSub over UADP, and `hostNetwork`. There is no 4.19.0 to 4.19.3, and the notes say why.
- [4.18.11](/releases/hotloop-4-18-11/): PostgreSQL 17 with an upgrade that runs itself (read this one before you upgrade a running plant), SNMP and BACnet/IP through one integrations flow, kiosk sign-in with a lockout, alarm escalation, and a UI that installs on a phone.
- [4.18.10](/releases/hotloop-4-18-10/): the four-product lineup, a choice of database, MQTT and network discovery, historian targets, and boxes that update themselves. There is no 4.18.0 to 4.18.9, and the notes say why.
- [4.17.0](/releases/hotloop-4-17-0/): recipes, scripts, blueprints, helpers, the logbook, and UniFi Network, read-only.

## Use the Gateway free under the HotLoop Source License

HotLoop Gateway is under the HotLoop Source License Agreement 1.0, like every HotLoop product. Under the HotLoop Source License Agreement 1.0, it is free to use and source available. Each version converts to AGPL-3.0 or later four years after its release. Home use is free, and so is use by schools, nonprofits and government bodies for their own operations. There are no license keys and nothing unlocks at runtime. [The License page](/license/) has the text, and [Using HotLoop in a business](/business/) covers both ways to run it at work.
