---
title: "Node-RED Alternatives That Run Your Flows"
description: "Node-RED alternatives that run your flows.json: HotLoop Flow adds a ceiling on every queue, deploy records, tracing and ready Glass screens."
sidebar:
  label: "Node-RED to Flow"
---

You built it in Node-RED and it works. Run the same flows.json in HotLoop Flow. You see at your desk what needs your hand, before a line finds it for you.

## A Node-RED alternative you can ship

Node-RED sprawl is costing you. HotLoop takes the same connections into a system you own, with 21 native drivers and HotLoop Glass screens. [Set up a free demo](https://hotloop.io/free-demo/).

## Node-RED HMI you can ship

You built the flows, and now you need a Node-RED HMI that holds up in production. HotLoop Glass is that HMI. [Set up a free demo](https://hotloop.io/free-demo/).

## Node-RED alternatives that keep your flows

Flow reads Node-RED's v1 flows.json, the flat JSON array behind every Node-RED export and flow library entry. Point it at your file and it runs. A node type unknown to this build survives a load and save with every property intact. You can run a flow here and hand it back to Node-RED afterward.

We ran Node-RED's own 62 recorded example flows through both runtimes. Flow gives what Node-RED gives on all 62. Flow lists every node it will skip before you deploy, so every surprise happens at your desk.

[Read the migration guide.](/flow/migrating-from-node-red/)

## Node-RED HMI that arrives ready

A Node-RED HMI means building the screen yourself. Glass cards arrive ready: gauges, trends, write buttons and alarm lists. One layout folds from a panel PC to a phone. Every write a button makes meets Safe writes, so the screen never commands a machine by itself.

[See how Glass works.](https://hotloop.io/features/#glass)

## 1. Take the flows file

Flow reads Node-RED's v1 `flows.json`, the flat JSON array behind every Node-RED export and flow library entry. It loads and saves byte for byte, so the file in git stays the same when a pod restarts. A one-property change is a one-line diff.

## 2. Run the import report

```bash
hotloop-flow import flows.json
```

The report lists every node type in the file, including the ones inside subflows. It splits them into supported, partially supported with the gap spelled out, and not supported. A node that points at a missing or wrong-kind config node is named with the id it looked for.

## 3. Read the gaps against the compatibility matrix

Every node says how it compares with Node-RED: full, partial, divergent or Flow only. A test fails the build if a node claims partial compatibility without listing what is missing. The whole matrix is [Node-RED compatibility](/flow/compatibility/).

The divergences are deliberate. Every recipient on a fan-out gets its own copy. The `exec` node runs from an allowlist with no shell, and the file nodes are scoped. Every queue has a ceiling, as [Back-pressure, visibly](/flow/back-pressure/) explains.

## 4. Keep the community nodes a plant leans on

Flow runs the Node-RED Modbus, dashboard (drawn as HotLoop Glass), PostgreSQL and e-mail types natively in Go. Each keeps its own type name, and a flow that uses them loads and runs unchanged.

Other community nodes need Node.js because they are npm packages. Each one fails by itself with its type named, and the rest of the flow starts. For what you write yourself, [signed WebAssembly plugins](/flow/plugins/) take the place of an npm package.

## 5. Bring your credentials and set the admin account

Node-RED's `flows_cred.json` imports read-only. Anything read that way is re-encrypted under authenticated encryption the next time you save. Set the admin account and the credential secret Flow needs before first start, as the [quick start](/flow/quick-start/) shows.

## 6. Check the schedules, JSONata and Link Call, then deploy

- **Schedules.** Inject on a crontab fires on the same minute Node-RED's would. It was checked against 22,620 firings across six time zones, either side of real clock changes.
- **JSONata.** Flow's own engine passes 1,673 of the 1,686 published test cases. The 13 misses are pinned in a test with the reason for each. `$moment` tells you what to use instead of failing quietly.
- **Link Call.** It works, with Link Out's return mode.

Then deploy. The deploy shows the change on the canvas and in words. It asks for a note and keeps a record you can diff and roll back. [Bring your Node-RED flows](/flow/migrating-from-node-red/) has the long form of every step. [Install HotLoop Flow](/flow/install/) gets a runtime running.

## Answers to the questions buyers ask first

### What is the best Node-RED alternative for industrial automation?

HotLoop Flow keeps your flows. It runs the same flows.json. It adds a ceiling on every queue, a record of every deploy, tracing, replay and a sealed Function node.

### Can I import my Node-RED flows into HotLoop Flow?

Yes. Flow reads the flat flows.json that every Node-RED export is written in and runs it. A file loads and saves byte for byte, so a one-property change stays a one-line diff in git.

### Is there a Node-RED HMI that works out of the box?

Yes. HotLoop Glass gives you gauges, trends, write buttons and alarm lists as ready cards, so you skip building the screen. Every write goes through Safe writes.
