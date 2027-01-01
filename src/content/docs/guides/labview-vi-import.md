---
title: "LabVIEW Alternatives: Import Your VIs"
description: "LabVIEW alternatives that read your VIs: import the VI, run the bench on the diagram and open the panel on a phone. HotLoop FlowLab is free to start."
sidebar:
  label: "LabVIEW VI import"
---

You have LabVIEW programs, and FlowLab runs the same kind of test bench. Import a VI and FlowLab opens it and lists what is in it and what still needs your hand. You start from the VI's own wiring, never from a blank page.

## Do LabVIEW's job on a plant you own

You want LabVIEW's job on the plant floor. HotLoop is compatible with LabVIEW and does the same job. It connects the machine, keeps the history and puts a screen in the browser. [Set up a free demo](https://hotloop.io/free-demo/).

## LabVIEW alternatives that think in data flow

In a FlowLab diagram each node runs once, when every wired input has a value. Two nodes with no wire between them run at the same time. That is how a bench thinks: read a device, parse it, check it is steady, show it, write it down.

While and for loops carry a value from one pass to the next. An error travels on a wire of its own. A run bar gives you highlight execution, probes, breakpoints and step. FlowLab has 37 node types of its own.

[Open FlowLab in the docs.](/flow/flowlab/)

## Bring your LabVIEW VIs in and keep their wiring

Import a .vi and FlowLab opens it as a diagram tab with the VI's own wires. You get the constants with their values and each front panel terminal as a control or an indicator. Calls of other VIs arrive by name, and loops and case structures arrive with their bodies.

All 425 VIs of NI's MIT-licensed icon editor went through the reader. The wire count matched the independent reference reader on every one. A primitive arrives as a named node wired where it was. Swap it for the FlowLab node that does the same job and the diagram runs. The import dialog lists what came across before anything is added.

[Import a LabVIEW VI, step by step.](/guides/labview-vi-import/)

## Import a VI from the Flow editor or the admin API

In the Flow editor, choose **Import** and pick the `.vi` file. The dialog lists every gap, and nothing is added until you press **Import**. Reading a VI saves and deploys nothing.

Over the admin API, call `POST /flows/import-vi` with the file's name and the VI as base64. An agent calls the `import_vi` tool.

## See exactly what comes across

- The VI's description and the version of LabVIEW that saved it.
- The names on the front panel, in the order the file holds them.
- The block diagram, as a FlowLab diagram tab with the VI's own wires.
- Constants with their values read by type, and each front panel terminal as a control or an indicator.
- Calls of other VIs by name, loops and case structures, and each structure's diagram as a tab of its own.
- Free labels and comments on the diagram.

The result arrives as flows. A comment on the first says all of this, so an imported VI never passes for a diagram you drew.

## What you finish by hand

LabVIEW numbers its primitives, and the table of what each number does stays inside LabVIEW. A primitive arrives as a named LabVIEW node, wired where it was. Replace it with the FlowLab node that does the same job and the diagram runs. The error list names each one.

FlowLab never guesses in its place. A guess gives numbers that look right and are wrong, the worst answer on a test bench.

Every time, the dialog lists what the reader leaves alone:

- the settings inside nodes,
- the front panel controls' defaults, ranges and formats,
- the front panel layout,
- the contents of the VIs it calls.

Each called VI is its own file, so import it too.

## Proof: the reader ran over 425 real VIs

The reader ran over all 425 VIs of the MIT-licensed NI icon editor, saved by LabVIEW. On every one, its wire count equals the number of signals the independent pylabview reader finds in the same file. No wire lacks a source or an owner, and no VI is refused. [FlowLab](/flow/flowlab/) has the rest of the diagram model. The [Flow quick start](/flow/quick-start/) gets you a runtime to import into.

## Answers to the questions test engineers ask first

### What are the best LabVIEW alternatives for a test bench?

HotLoop FlowLab keeps your VIs and draws data flow in a browser. It imports a .vi, runs on Linux, and writes a TDMS log you open in NI's own tools.

### Can FlowLab open a LabVIEW VI?

Yes. Choose the .vi in the Flow editor Import dialog. FlowLab reads the front panel names and the block diagram. That covers constants, terminals, calls of other VIs, loops, case structures and the wires between them. It lists what came across before anything is added.

### Is there a free LabVIEW alternative for Linux?

Yes. FlowLab runs on Linux and opens in a browser. Home use of HotLoop is free, and so is use by schools, nonprofits and government bodies. Business use goes through EmberNET, where it is free as well.
