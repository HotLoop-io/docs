---
title: "HotLoop for CODESYS 0.3.13 release notes"
description: "The chart wraps HotLoop 4.27.1. The camera recordings volume binds on the node's own storage. The images carry amd64, arm64 and arm/v7."
sidebar:
  label: "0.3.13"
---

## What changed

- The chart wraps HotLoop 4.27.1, three minors past 0.3.12.

- Five volumes bind on local-path with nothing to set: the database, the OPC UA certificate, the forward queue, the backups and the camera recordings.

- HotLoop's image carries amd64, arm64 and arm/v7.

HotLoop 4.27.1 comes to your CODESYS node with its camera recordings. They bind on the node's own storage like the other four volumes, so nothing waits on a storage class nobody set.

0.3.13 was installed on a real cluster beside a real CODESYS runtime on the node's network. The provisioner made the device, its alarm and its screen with no hand step. The PLC's variables read good, and both pods and the runtime came back by themselves after a delete.

Install it from hotloop.io/hotloop-codesys/ or from the EmberCORE App Store.
