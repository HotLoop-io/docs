---
title: "Convert CODESYS WebVisu to HTML5 in HotLoop"
description: "Convert CODESYS WebVisu to HTML5 in HotLoop: export the visualization from the IDE and import it as a Glass screen on the same PLC variables."
sidebar:
  label: "WebVisu to HotLoop"
---

Your operators already have a CODESYS screen. Convert CODESYS WebVisu to HTML5 and run the screen in HotLoop, outside the runtime, on the same PLC variables. It opens in any browser.

## Before you start: let HotLoop read the PLC

[HotLoop for CODESYS](/codesys/overview/) reads the PLC through the runtime's own OPC UA server, with nothing installed in CODESYS. The PLC publishes the variables with a Symbol Configuration in the IDE. The screen reads them by the names the programmer gave them.

## 1. Export from the IDE

Select the visualization in the project tree and use **Project, Export**, which writes a `.export` file. **Export PLCopenXML** holds no visualization, and HotLoop tells you so if you pick it. A TwinCAT `.TcVIS` file goes through the same converter.

## 2. Read the file and see what arrives before anything is saved

On the Glass screen choose **Import**, pick the `.export` file, and press **Read the file**. Before anything is saved it tells you:

- the visualization it found, and asks which if the file holds several,
- every tag the screen reads that this install still needs,
- **worth a look**: every element it left off the screen, with the reason.

## 3. Map the PLC variables to your tags in one move

Map the device `plc` to the HotLoop device your PLC is on and every tag moves. You can also map them one by one. The variables arrive as `plc/<GVL>.<variable>`.

## 4. Import when nothing is in the way

Nothing is saved until nothing is in the way. A button or setpoint on a tag not marked writable is refused, the same as a build. The screen never has a control the write gate would turn down.

## What you get: the whole screen, in its pixel place

Readouts, labels, lamps, switches, buttons, meters, and the pipes and vessels behind them come across. Each element sits in its pixel place, and the screen is drawn as one scaled picture. It holds its shape on a wall panel and on a phone. Invisible and toggle color variables become rules on the symbols. [CODESYS screen import](/iot/codesys-screen-import/) has the full table and the list of what does not come across. The import says each one in a line and never drops one quietly.

## Then open the screen and make it yours

Open the screen. Check the readouts against the plant, then put the setpoint and button cards where your operators expect them. From here an imported screen and a hand-built one are the same. Each exports as a [screen file](/iot/screen-file/) and versions with every save. Each goes to another install the same way.
