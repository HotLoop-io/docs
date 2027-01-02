---
reviewed: hotloop=4.34.9
title: "HotLoop Relay: backfill uplink outages"
description: "Poll your machines from a small box, forward every reading over Sparkplug B, and queue to disk when the uplink drops, with no database to run."
sidebar:
  label: "Overview"
---

An uplink that drops at 3 AM should never leave a hole in your history. HotLoop Relay is the headless node that backfills it. It sits on a low-cost box or a small industrial PC next to the machines. It polls them with the Gateway's own drivers. Then it forwards every reading over Sparkplug B to a Gateway that has a real database. When the uplink dies, the Relay queues to disk and replays when the link returns. The historian upstream gets the outage backfilled, as long as the outage fits the queue. The queue is capped at 64 MiB by default. A Relay links no database, no web server, no automation engine and no entity registry. A test checks the binary's dependencies.

The current release is {{hotloop}}. The image is `ghcr.io/hotloop-io/hotloop-relay:{{hotloop}}`, built for amd64, arm64 and arm/v7, about 20 MB and pulled with no login. A low-cost 32-bit ARM box or a 32-bit Debian install is where a Relay ends up. The chart is `hotloop-relay` from `https://hotloop.io/hotloop`. 4.16.0 was the first release that published it, and arm/v7 came with 4.18.10.

The Relay shares a version number with the Gateway. A release refuses to go out unless both charts carry the tag's version. The Quadlet unit must follow `:stable` too. So the Relay gets a new version every release, whether its code changed or not. You ask about one version number, and a Relay chart can never point at an image nobody pushed. [Install HotLoop Relay](/relay/install/).

Upgrading a Relay? [Upgrading from 4.18.10](/gateway/upgrading/#quadlet-and-the-relay) has the Relay's part.

## A Relay links only what it needs to poll and forward

The Relay is its own binary, and it is not a smaller Gateway with the options turned off. It never links the database, the web UI and its auth, the automation engine, the entity registry or MCP. The Relay carries only what it needs. Every build is checked, so none of those packages slips in through a shared one. No Relay mode hides in the Gateway. A mode is a switch, and one bad environment variable on an unwatched box can flip a switch. A package that was never linked cannot be flipped on.

Writes, screens and agent answers all need a signed-in person to pin the action on. A Relay has no users, so it reads and forwards, and that is the whole job.

Configuration comes from one JSON file on the box, which holds the devices and tags. The Gateway can also push a device file over the broker connection the Relay already dials out on. That push applies live. The Relay never listens for a new config from the network.

## Poll, forward and survive from one small box

- **Polls** with the Gateway's own engine. That means the same workers and the same reconnect and back-off. It also means all twenty-one Gateway drivers, from OPC UA and Modbus to BACnet/IP, CODESYS, SNMP and the UniFi family. Since 4.18.10 it also listens to MQTT brokers you name in the device file. It reads what announces itself there (ESPHome, Zigbee2MQTT, Tasmota, Shelly). Nothing it discovers can be armed, because a Relay has no write path at all. Since 4.17.0 it polls a UniFi console too, read-only. It reads the tags its device file declares and only the per-network client counts, with no OT watch. A driver bug fixed in the Gateway is fixed here.
- **Forwards** as a Sparkplug B edge node. Births, sequence numbers and deaths follow the spec, so a reconnect announces the node exactly once.
- **Survives the link dying.** Readings queue to a single file on disk. When the broker comes back, the queue drains before any live reading goes out, oldest first. Each replayed reading carries `is_historical`, so the host upstream never mistakes a replay for the tag's current value. Delivery is at least once, so whatever consumes it tolerates a duplicate after a crash mid-replay.
- **Sizes its queue to your outage.** The default cap is 64 MiB, about 248,000 readings, which is about two minutes at 2,000 readings a second. Size it from your own rate. A reading takes about 240 bytes with short tag names, measured on the same queue in Edge 4.21.1. Past the cap the oldest readings are dropped and counted. Set it to `0` for no cap, and a long enough outage fills the volume. [Install](/relay/install/) says how to set it.
- **Answers two read-only endpoints** on port 8081, so monitoring sees the box without a login. `/healthz` says the process is up. `/status` gives device counts by connection state, tag count, queue depth and compiled-in protocols. It also gives the broker connection, version, image digest and update mode. It says which device file is running and which was refused. They return no tag values, no addresses and no config. Both are unauthenticated. There is no user database to hang a login on, and one shared token adds no real protection. Keep them behind the same perimeter as the box.
- **Takes orders from a Gateway.** Register a Relay with the Gateway's Fleet management, over the API or MCP. The Gateway tracks it from its births and deaths. It can send a rebirth, a restart, a new device file, or the approval for an update it is holding. A pushed device file applies live with no restart. A restart is its own command. It drops the Relay's broker session and every device session it holds. A box that runs for months should not do that to take a config change.

## Who gets to command it

The Gateway checks permissions at its API. `fleet.rebirth` covers a rebirth. `fleet.restart`, `fleet.update` and `fleet.config` cover a restart, an update approval and a push. All of them are admin only. The commands then travel over the broker. Anyone who can publish to the Relay's Sparkplug NCMD topic can do exactly what the Gateway does. The same goes for anyone who can publish to `hotloop/edge-relay-config/#`.

So lock the broker down. Its ACL lets only the Gateway's own credentials publish NCMD and the config topic. Put TLS on the broker before you push a device file with passwords in it. A push is published retained, so anyone who can subscribe to that topic can read every credential in the file.

## Proven against real brokers and real devices

The Relay has been run end to end against a real Mosquitto broker. A reading went through the whole binary and reached a plain MQTT subscriber as a correctly valued Sparkplug B NDATA. Fleet commands and config push have run against a real broker, including a push retained before the Relay even started.

The live apply has been run against real Modbus TCP and OPC UA devices. One push adds a device, removes one, changes another and leaves a fourth alone. The device that did not change sees no NDEATH and no dropped session. A change applied while the broker is cut off drains the whole queue afterwards, even with readings piling up.

Updates have been run too. That covers the Quadlet unit's rollback and the opt-in hold. A real update was held while the Relay ran untouched, and then taken on approval. On Podman 4.9 the unit sets `--sdnotify=healthy` itself, so a dead update never reports as a success.

This binary has been run on bare metal (2026-11-17). Its OPC UA, Modbus, EtherNet/IP and S7comm drivers are the same code the Gateway runs.

Install HotLoop Relay and your next uplink outage leaves a backfilled record, not a hole. [Install it on a box beside your machines](/relay/install/). Running it at a plant? [Using HotLoop in a business](/business/) covers licensing and how to reach us.

## Use the Relay free under the HotLoop Source License

The Relay is under the HotLoop Source License Agreement 1.0, like every HotLoop product. Under the HotLoop Source License Agreement 1.0, it is free to use and source available. Each version converts to AGPL-3.0 or later four years after its release. Home use is free, and so is use by schools, nonprofits and government bodies for their own operations. [The License page](/license/) has the text.
