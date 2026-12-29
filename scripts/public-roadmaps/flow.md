Flow wires the plant and lets you review it like code. Every deploy is diffed, tested, and one click from rollback. When something goes sideways at 3 AM you see exactly which path a message took and what it looked like at every hop. It runs in one static binary small enough for a cheap box, and it reads your existing `flows.json` unchanged.

Everything under Shipped is in Flow today. Next is what each item will do when it lands.

## Shipped

- **History, diff, and rollback.** Every deploy is a record you can compare and put back, with MFA and an audit log from the first release.
- **Flow tests next to the flows.** A flow ships with the tests that prove it, and every deploy runs them.
- **Message trace and replay.** Click a debug message, see where it went and what it looked like at every hop, and replay it into a draft.
- **Durable state.** Durable wires that survive a kill, a context store in SQLite with no cgo, and numbers measured on a real low-cost ARM board 5: memory, start time, and sustained throughput.
- **The plant floor.** Instrument sessions over raw sockets and serial, analysis nodes, sub-diagrams, replay of a finished run, a durable `postgres out`, and station push, which sends one flow file to every Flow install a tenant runs in EmberNet.
- **Plugins without npm.** Signed plugins load only when signed.
- **Typed wires and agent access.** Flows as agent tools, with MCP in both directions.
- **The editor, rewritten.** A new editor in Astro, and FlowLab for diagrams, test benches, and data loggers.
- **Warm standby.** Active and standby on a lease with a fencing number, so a standby holds its writes until it takes over and equipment never hears from two writers.
- **Existing flows, unchanged.** A `flows.json` loads and saves byte for byte.

## Next

- **Numbers for smaller low-cost ARM boards.** Memory, start time, throughput, and SD card writes per hour, published beside the board results.
- **NI data acquisition.** The data acquisition client run against NI's own server and a device.
- **A day on a low-cost box.** A day-long run on a low-cost box, published with its numbers.
