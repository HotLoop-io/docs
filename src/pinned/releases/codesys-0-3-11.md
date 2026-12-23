---
title: "HotLoop for CODESYS 0.3.11 release notes"
description: "The OPC UA server, store and forward, the MQTT broker and backup are on. A SCADA, a Sparkplug host and a daily backup work the moment it is installed."
sidebar:
  label: "0.3.11"
---

## What changed

- The OPC UA server is on. A SCADA, an HMI or a historian reads HotLoop's tags, and the EmberNet dashboard reads the box's health. Sign-in is required, with no anonymous session.

- Store and forward is on. Give it a Sparkplug host and every reading is kept on disk while the host is away. It is sent in order when the host is back.

- The MQTT broker is on, ready for the logins you make in HotLoop.

- Backup is on: a snapshot every 24 hours on the chart's own volume, with the last 7 kept.

- Install it from hotloop.io/hotloop-codesys/ or from the EmberCORE App Store. An upgrade from 0.3.10 keeps your database.

Share what HotLoop reads with your SCADA, your Sparkplug host and a daily backup. There is nothing to set. 0.3.11 turns on the four parts a plant uses. Each one works the moment you install the chart.

It was installed on a real cluster beside a real CODESYS runtime. Every pod came up ready. A client signed in to the OPC UA server and read the tags. The broker refused a client with no login and let one with a login publish and receive. A backup was written, and store and forward kept its queue on disk while its host was away. An upgrade from 0.3.10 kept the database and started all four.
