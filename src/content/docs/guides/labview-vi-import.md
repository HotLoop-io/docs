---
title: "LabVIEW Alternatives: Import Your VIs"
description: "LabVIEW alternatives that read your VIs: draw the diagram, run the bench and open the panel on a phone. HotLoop FlowLab is free to start."
sidebar:
  label: "LabVIEW VI import"
---

You have LabVIEW programs and FlowLab runs the same kind of test bench. Import the VI and FlowLab opens it, tells you what is in it, and tells you what it could not take, so you start from the VI's own wiring and not from a blank page.

## The same job, on a plant you own

You want LabVIEW's job on the plant floor. HotLoop is compatible with LabVIEW and does the same job: connect the machine, keep the history, and put a screen in the browser. [Try HotLoop free](/iot/install/).

## LabVIEW alternatives that think in data flow

In a FlowLab diagram each node runs once, when every wired input has a value, and two nodes with no wire between them run at the same time. That is how a bench thinks: read a device, parse it, decide whether it is steady, show it, write it down. While and for loops carry a value from one pass to the next, an error travels on a wire of its own, and a run bar gives you highlight execution, probes, breakpoints and step. FlowLab has 37 node types of its own.

[Open FlowLab in the docs.](/flow/flowlab/)

## Bring your LabVIEW VIs

Import a .vi and FlowLab opens it as a diagram tab with the VI's own wires: the constants with their values, each front panel terminal as a control or an indicator, calls of other VIs by name, loops, and case structures with their bodies. We ran all 425 VIs of NI's open source icon editor through the reader, and the wire count matched the independent reference reader on every one. A primitive arrives as a named node wired where it was. Swap it for the FlowLab node that does the same job and the diagram runs. The import dialog lists what came across before anything is added.

[Import a LabVIEW VI, step by step.](/guides/labview-vi-import/)

## Import a VI

In the Flow editor, choose **Import** and pick the `.vi` file. The dialog lists what did not come across, and nothing is added until you press **Import**. Reading a VI saves and deploys nothing.

Over the admin API it is `POST /flows/import-vi` with the file's name and the VI as base64, and an agent has it as the `import_vi` tool.

## What comes across

- The VI's description and the version of LabVIEW that saved it.
- The names on the front panel, in the order the file holds them.
- The block diagram, as a FlowLab diagram tab with the VI's own wires: constants with their values read by type, each front panel terminal as a control or an indicator, calls of other VIs by name, loops and case structures, and the diagram inside each structure as a tab of its own.
- Free labels and comments on the diagram.

The result arrives as flows, with a comment on the first that says all of this, so an imported VI is never mistaken for a diagram you drew.

## What you finish by hand

LabVIEW numbers its primitives, and the table of what each number does belongs to LabVIEW and is not in the file. A primitive arrives as a named LabVIEW node, wired where it was, and a diagram that holds one does not run until you replace it with the FlowLab node that does the same job. The error list names each one. A diagram that ran with a guess in that place would give numbers that are wrong while they look right, and on a test bench that is the worst answer.

The dialog also says, every time, that these are not read: the settings inside nodes, the front panel controls' defaults, ranges, and formats, the front panel layout, and the contents of the VIs it calls. Each called VI is another file, so import it too.

## What it has been run against

The reader was run over all 425 VIs of the MIT-licensed NI icon editor, saved by LabVIEW. The number of wires it reads equals the number of signals the independent pylabview reader finds in the same file on every one, with no wire missing a source or an owner and no VI refused. [FlowLab](/flow/flowlab/) has the rest of the diagram model, and the [Flow quick start](/flow/quick-start/) gets you a runtime to import into.

## Questions

### What are the best LabVIEW alternatives for a test bench?

If you want to keep your VIs and draw data flow in a browser, HotLoop FlowLab. It imports a .vi, runs on Linux, and writes a TDMS log you open in NI's own tools.

### Can FlowLab open a LabVIEW VI?

Yes. Choose the .vi in the Flow editor Import dialog. FlowLab reads the front panel names and the block diagram, with constants, terminals, calls of other VIs, loops, case structures and the wires between them, and lists what came across before anything is added.

### Is there a free LabVIEW alternative for Linux?

Yes. FlowLab runs on Linux and opens in a browser. Home and lab use of HotLoop is free, and so is use by schools, nonprofits and government bodies. Business use goes through EmberNet, where it is free as well.
