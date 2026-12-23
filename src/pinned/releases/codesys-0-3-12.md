---
title: "HotLoop for CODESYS 0.3.12 release notes"
description: "The chart wraps HotLoop 4.24.7. HotLoop runs on the node's own network. OPC UA is on 4840 with nothing to set."
sidebar:
  label: "0.3.12"
---

## What changed

- The chart wraps HotLoop 4.24.7 with one name for every feature, and the OPC UA Service listens on 4840.

- HotLoop runs on the node's own network by default. It hears an OPC UA PubSub publisher's multicast on the node's cards.

- The OPC UA server listens on 4850 and the Service publishes 4840. The runtime keeps its own 4840 on the node.

- The Gotify and Discord channels are on, and the pod no longer waits on a secret nobody made.

Your runtime keeps its own 4840 on the node. Your clients read the PLC's variables through HotLoop's Service on 4840. HotLoop hears your publisher's multicast on the node's own cards.

0.3.12 was installed on a real cluster beside a real CODESYS runtime on the node's network. The provisioner made the device, its alarm and its screen with no hand step. A client read the PLC's variables through the Service on 4840. The broker, backup and store and forward ran with no restarts. The runtime's own OPC UA server answered on the node's 4840 the whole time.

Install it from hotloop.io/hotloop-codesys/ or from the EmberCORE App Store. Already running a broker on 1883? Also set `hotloop-edge.broker.port` to a free port.
