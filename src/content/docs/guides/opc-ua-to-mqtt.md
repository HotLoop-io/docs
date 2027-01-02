---
title: "OPC UA Gateway to MQTT as Sparkplug B"
description: "Turn an OPC UA server into MQTT Sparkplug B and serve it back as OPC UA, with a gateway that subscribes and never polls. Free, no license keys."
sidebar:
  label: "OPC UA to MQTT"
---

Your machine runs an OPC UA server, and the rest of the plant wants those values on MQTT. HotLoop subscribes to the server, republishes every value as Sparkplug B, and serves it back as OPC UA.

Twenty-one native drivers put OPC UA, Modbus and Sparkplug B in one namespace you own. It is free, with no license keys. [Set up a free demo](https://hotloop.io/free-demo/) on your own OPC UA server.

## Keep OPC UA PubSub in the same stream as the rest of the plant

OPC UA PubSub joins the same stream as every other driver, so one namespace carries the whole plant. [Set up a free demo](https://hotloop.io/free-demo/).

## Point the Relay at the server and read your first node

Name the server and the node ids in one device file, and the Relay reads them.

```json
{
  "devices": [
    {
      "id": "press-01",
      "name": "Press 1",
      "protocol": "opcua",
      "address": "opc.tcp://press-01.local:4840",
      "enabled": true,
      "pollIntervalMs": 1000
    }
  ],
  "tags": [
    {
      "deviceId": "press-01",
      "name": "Zone1_Temp",
      "address": "ns=2;s=Zone1.Temp",
      "dataType": "float",
      "enabled": true
    }
  ]
}
```

[Install the relay](/relay/install/) with Helm or Podman Quadlet and name your broker and group. The tags then appear as a Sparkplug B edge node.

## Let the server push every change instead of polling every scan

The OPC UA driver asks the server to send a value when it changes. The server sets a rate it can sustain, so no scan repeats the same question.

A server that refuses a subscription gets batched reads, and the device keeps running. If a subscription delivers nothing, the driver reads until the device reconnects. A lost first publish never leaves a setpoint reading bad.

## Connect to a secured server with a user name and password

The driver ran against Ignition 8.3.9 both ways, with a user name and password over a secured channel. A secured server's certificate and trust store live in the relay's data volume and survive the pod moving. [The protocols page](/iot/protocols/#opc-ua) lists everything else it ran against.

## Serve the values back to your SCADA as OPC UA

HotLoop Edge and the Gateway run an [OPC UA server](/edge/opc-ua-server/) of their own. A SCADA reads what they collect, even from devices that never spoke OPC UA. Use the Gateway as the one OPC UA endpoint for a whole line.

## Keep going with Modbus, a unified namespace and store-and-forward

- [Modbus to MQTT](/guides/modbus-to-mqtt/), for devices that speak Modbus.
- [A unified namespace on Sparkplug B](/guides/unified-namespace/).
- [Edge publish and store-and-forward](/edge/edge-publish/).
