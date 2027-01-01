---
title: "Unified Namespace Software on Sparkplug B"
description: "Build unified namespace software on MQTT Sparkplug B: Relays publish from the machines, a broker is the hub, and the Gateway is the primary host."
sidebar:
  label: "Unified namespace"
---

A unified namespace is one place, usually an MQTT broker, where every machine publishes its data under a consistent name. Anything that needs a value reads it there and never goes to the device. HotLoop gives you each role from parts that already ship.

| Role | HotLoop part | What it does |
|---|---|---|
| Edge node | [Relay](/relay/overview/) | Polls the machines and publishes them as Sparkplug B, with a disk queue for outages. |
| Hub | [The embedded broker](/iot/broker/), or your own | Carries the namespace. |
| Primary host | [Gateway](/gateway/overview/) | Tracks births and deaths, keeps the history, raises alarms, and writes readings to your database. |

## Unified namespace software, fed by 19 native drivers

Stop leaving data in separate streams, because HotLoop writes them into one namespace you own. [Set up a free demo](https://hotloop.io/free-demo/).

## MQTT Sparkplug B primary host, done to the spec

HotLoop does the things the specification asks for and most integrations skip. It publishes a retained STATE birth with a matching will, so edge nodes see the host drop with no timeout. It tracks every node's sequence and asks a node to announce itself again when it skips or the host reconnects. It matches each death to the right birth, so a stale death certificate never takes down the current session.

[Set up a free demo and connect your first node.](https://hotloop.io/free-demo/)

## Unified namespace software from parts that ship today

Every machine's data lands in one place with a name and a state. HotLoop gives you every piece. Relays publish from the machine and an MQTT broker is the hub. The Gateway acts as the Sparkplug primary host and keeps the history and the alarms. Run the embedded broker, or point everything at Mosquitto, EMQX or any other broker. Install with Helm or Podman Quadlet.

[Build your unified namespace, step by step.](https://hotloop.io/unified-namespace/)

## Step 1: pick the broker that fits your plant

One plant with a handful of relays needs only the embedded broker, on by default at port 1883. Independent Sparkplug hosts, very high fan-out, bridging between sites or clustering call for Mosquitto, EMQX or another dedicated broker. Point the Gateway and the relays at it. [The broker page](/iot/broker/) draws the line.

## Step 2: put a Relay on each machine and name the namespace

[Install the relay](/relay/install/), set `edgePublish.broker`, an `edgePublish.group` for the plant, and a stable `edgePublish.node` per machine. The group and node names become the first part of every topic. Choose them the way you want the namespace to read.

Each relay polls with the Gateway's own drivers, including OPC UA, Modbus, EtherNet/IP, S7comm, MTConnect and HTTP. It forwards every value as a Sparkplug B edge node. The device files are in [Modbus to MQTT](/guides/modbus-to-mqtt/) and [OPC UA to MQTT](/guides/opc-ua-to-mqtt/).

## Step 3: make the Gateway the primary host and read the namespace

Add the broker as an MQTT device and read the namespace with `spb:` addresses.

```
spb:Plant|press-line-3||Node/Uptime       a node-level metric
spb:Plant|press-line-3|press-01|Zone1_Temp   a device metric
```

Its retained `STATE` birth carries a matching will, so edge nodes see the host drop with no timeout. It tracks each node's rolling sequence number and asks a node to rebirth when one goes missing. [The protocols page](/iot/protocols/#mqtt-and-sparkplug-b) has the details.

## Keep the namespace whole when the network drops

A relay queues readings to disk. When the broker returns, it replays them in order, each flagged `is_historical`, so the namespace backfills the gap. The queue holds up to 64 MiB by default.

## Add the next machine from the Gateway, with no visit to the box

A device file pushed from the Gateway applies live on a relay with no restart. Adding a device is a change at the Gateway, not a visit to the box. [Fleet management](/gateway/fleet/) covers registering relays and pushing files.

## Answers to the questions buyers ask first

### What is MQTT Sparkplug B?

Sparkplug B puts a structure on MQTT topics and payloads. Births announce what a node has and deaths announce that it went away. Sequence numbers let a host notice a gap and ask for a rebirth. HotLoop implements both sides.

### Does HotLoop work as a Sparkplug B primary host?

Yes. HotLoop acts as a full primary host application. It publishes a retained STATE birth with a matching will and tracks every node's sequence. It also requests rebirths and matches each death to the right birth.

### Is HotLoop unified namespace software?

Yes. The Relay is the Sparkplug B edge node and an MQTT broker is the hub. The Gateway is the primary host that keeps the history and the alarms.
