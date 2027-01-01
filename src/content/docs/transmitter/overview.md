---
title: "HotLoop Transmitter"
description: "Put PLC values on the network as OPC UA PubSub (UADP) from one CODESYS library in Structured Text. No other library, no configurator."
---

HotLoop Transmitter puts PLC values on the network as OPC UA PubSub, per Part 14. It is a library you drop into the CODESYS project. It is a transmitter in the instrument-loop sense: it puts the process value on the wire for anything to read.

It is written in Structured Text over `SysSocket` UDP. It needs no other library, no extra license and no configurator. You add the library and call one function block once per cycle. A UADP NetworkMessage then goes out every publishing interval, to a unicast address or a multicast group.

A few lines of Structured Text let a CODESYS PLC feed every OPC UA PubSub subscriber, HotLoop included. Every message carries a timestamp from the PLC's clock, and `bTimestamp` switches it off.

## It runs inside your PLC's own scan, in Structured Text

The library runs inside the PLC's own scan, in the IEC 61131-3 runtime, and the project references it. A CODESYS runtime runs Structured Text, so that is what the library is written in. The tests and tools around it (the capture tool, the verifier) are Go.

## Publish your first values in two steps

1. Install `HotLoopTransmitter-1.3.0.library` from Tools, Library Repository, Install, or install `HotLoopTransmitter-1.3.0.package` with the CODESYS Installer. Then add it to the project's Library Manager. The [install page](/transmitter/install/) has the downloads and the details.
2. Declare a publisher, add the variables you want to publish once at start, and call it every cycle:

```iecst
PROGRAM PLC_PRG
VAR
    pub : HLTX.FB_HLTX_Publisher;
    bInit : BOOL;
END_VAR

IF NOT bInit THEN
    bInit := TRUE;
    pub.sDestination := '239.0.0.22';        // a unicast host or a multicast group
    pub.uiPort := 4840;
    pub.uiPublisherId := 1;
    pub.uiWriterGroupId := 1;
    pub.uiDataSetWriterId := 1;
    pub.tPublishingInterval := T#100MS;
    pub.AddReal(ADR(GVL.rTemperature));
    pub.AddBool(ADR(GVL.bRunning));
    pub.AddArray(ADR(GVL.aValues), HLTX.E_HLTX_Type.REAL_T, 250);
END_IF
pub.bEnable := TRUE;
pub();
```

The [API page](/transmitter/api/) lists every input, output and method. The [wire format page](/transmitter/wire-format/) is the packet, byte by byte, with the sections of the spec that define each byte.

## Your scan keeps its time

* It never blocks. The socket is non-blocking and the message is built in a fixed buffer.
* A call costs one message build, paid only on sending cycles. On a 20 ms task with two publishers and timestamps on, it adds about 9.6 us per cycle on average. The cycles that send add 10 to 100 us, and the longest cycle in the run was 81 us. A busy host has stretched a single send to milliseconds. The [timing page](/transmitter/timing/) has the measured numbers and their limits.
* A socket error, a bad address or an oversized field list never faults the application. The block reports an `eState` and an `eError`, counts the failure, and the program keeps scanning.
* Every message fits one packet, at most 1472 bytes, so nothing fragments. A field list that does not fit puts the block in `ConfigError` and sends nothing.

## Proof: it ran on CODESYS Control for Linux and on bare metal

It ran on CODESYS Control for Linux SL 4.22.0.0 and on bare metal (2026-11-17). The [timing page](/transmitter/timing/) and the [proof page](/transmitter/proof/) show what was run and what was read back.

Running it at a plant? [Using HotLoop in a business](/business/) covers licensing and how to reach us.

## License

The HotLoop Source License Agreement 1.0, the same as every HotLoop product. Under the HotLoop Source License Agreement 1.0, it is free to use and source available. Each version converts to AGPL-3.0 or later four years after its release. Its section 5 lets you build the library into your own PLC projects and deliver or sell the compiled result, never the library itself. The [license page](https://hotloop.io/license/) has the text.
