---
title: "HotLoop for CODESYS 0.3.15 release notes"
description: "Your CODESYS runtime's scan times reach EmberCORE with no change to the profile."
sidebar:
  label: "0.3.15"
---

## What changed

- Provisioner 0.5.0 keeps every HLTX_Task variable the PLC has, beside the profile's own.

- EmberCORE lists the tasks as that runtime's scan times: current, average and longest cycle, and jitter.

- The chart still wraps HotLoop 4.28.0.

See how long each task of your CODESYS runtime takes to run. A program that calls HotLoop Transmitter's FB_HLTX_TaskInfo block now shows its scan times with no edit to the profile.

Nothing to add by hand. The provisioner finds the HLTX_Task variables the PLC exports and keeps them on the device, and EmberCORE shows them. It ran against a real CODESYS runtime beside HotLoop 4.28.0.

Install it from hotloop.io/hotloop-codesys/ or from the EmberCORE App Store.
