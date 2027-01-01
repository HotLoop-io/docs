---
title: "Install HotLoop Transmitter"
description: "Install the library into the CODESYS library repository, add it to a project, and fix any block error from the table."
---

You need CODESYS 3.5 SP22 or later and a runtime whose target has the SysSocket and SysTimeRtc components. The CODESYS Control runtimes for Linux SL have both. SysTimeRtc is new in 1.1.0, for the timestamp.

## Install in one pass with the CODESYS Installer

Since 1.1.0 the release also carries `HotLoopTransmitter-1.3.0.package`, which you find at https://hotloop.io/hotloop-transmitter/1.3.0/HotLoopTransmitter-1.3.0.package. Install it with the CODESYS Installer in the IDE: Tools, CODESYS Installer. Or skip the window and use its command line, `PackageManagerCLI.exe --profile="<your profile>" --install=<file>.package --targetProfiles="<your profile>"`. The Installer puts the library into that profile's library repository under the company HotLoop. Then go to step 3 below. The package is the same library as the `.library` file, in a ZIP the Installer reads, so both routes give the same library.

## Install from the library file, step by step

1. Download `HotLoopTransmitter-1.3.0.library` from https://hotloop.io/hotloop-transmitter/1.3.0/HotLoopTransmitter-1.3.0.library, and check it against `SHA256SUMS` in the same folder (`sha256sum -c SHA256SUMS`).
2. In the CODESYS IDE: Tools, Library Repository, Install, pick the file. It is now in the repository under the
   company HotLoop.
3. In your project, open the Library Manager of the application, Add Library, and pick HotLoop Transmitter.
   SysSocket, SysTimeRtc and their interface libraries come with it as dependencies and need nothing from you.
4. Declare a `HLTX.FB_HLTX_Publisher`, add your fields, call it every cycle (README has the example).
5. Download to the controller. The destination must be reachable from the controller's network; for multicast the
   network's switches must carry the group.

The `.compiled-library` file is the same library without its source. Install that one to keep the Structured Text hidden in the Library Manager. It is in the same folder, as `HotLoopTransmitter-1.3.0.compiled-library`.

Any UDP listener on the destination port shows what arrives. A small Go program works well, because it listens on a port or joins a multicast group. It prints each datagram as a line of JSON with its hex.

## Add HotLoop Alarms for a PLC's own alarms

Since 1.2.0 the same folder also holds `HotLoopAlarms-1.0.0.0.library` and `HotLoopAlarms-1.0.0.0.compiled-library`. They are the library for a PLC's own alarms. Install either one the same way as the Transmitter library and add it to the application's Library Manager. The project needs an Alarm Configuration, and HotLoop 4.23.6 and later reads the block.

## Fix a block error from the table

| `eError` | Meaning | Do |
|---|---|---|
| `NoFields` | no field was added | call an `Add` method before enabling |
| `BadInterval` | `tPublishingInterval` is under 1 ms | set it |
| `BadAddress` | `sDestination` is not a dotted IPv4 address | fix it |
| `SocketCreate`, `SocketOption` | the runtime refused a socket call; `diLastSocketResult` has its code | the block retries by itself after `tRetry` |
| `TooBig` | the fields do not fit in 1472 bytes | publish fewer, or use two publishers with different writer ids |
| `BadField` | a stored address was cleared | `Clear()` and add the fields again |
