---
title: "HotLoop Transmitter 1.4.0"
description: "See how long every task of every CODESYS runtime takes to run, from one block in the program. Current, average, longest and jitter, on screen in EmberCORE."
---

## What's new

- FB_HLTX_TaskInfo reads a task's own statistics into plain variables, the numbers the CODESYS task monitor shows.

- Name the instance `HLTX_Task<name>` and HotLoop for CODESYS keeps it with no change to its profile.

- EmberCORE lists each task under its runtime's scan times: current, average and longest cycle, and jitter.

- A project on 1.3.0 behaves as before. The block is only there when you declare it.

You can now see how long each task of each CODESYS runtime takes to run, with no trace session. One block puts the runtime's own task statistics in plain variables, and HotLoop and EmberCORE read them. A project on 1.3.0 sends the same bytes as before.

Install the new `.library`, or open the `.package` with the CODESYS Installer. Change the library version in your project's Library Manager to 1.4.0.0 and compile. HotLoop Alarms 1.0.0.0 comes with it unchanged.

Download the Transmitter `.library`, `.compiled-library` or `.package`. Add the HotLoop Alarms `.library` or `.compiled-library`. Both are at [hotloop.io/hotloop-transmitter/1.4.0/](https://hotloop.io/hotloop-transmitter/1.4.0/HotLoopTransmitter-1.4.0.library). Check the files against `SHA256SUMS` in the same folder. The [install page](https://hotloop.io/docs/transmitter/install/) has the rest.
