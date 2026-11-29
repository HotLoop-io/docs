**It runs.** It starts, serves the API and the editor, loads flows off the volume, moves messages, and comes back after a restart with its flows and credentials and context. The chart deploys it in all three network modes and the whole publish chain resolves. It runs on a real plant floor.

**Verified against real infrastructure**: Mosquitto, InfluxDB and PostgreSQL. The InfluxDB tag value came back out of a real database as `press 01,west` with the space and the comma intact. That's the escaping bug that otherwise fragments a series in silence and costs somebody a day to find.

**Cookies and multipart answer the way Node-RED's own libraries do**, because they were checked against them, over a hundred cases, and the answers went into a golden file the tests replay through real sockets. That includes the ugly ones: a UTF-8 filename comes out garbled exactly as the Node-RED stack garbles it, and a cookie named `value` loses its value in `msg.responseCookies`, same as there. Matching the bugs is the point. A flow that leans on one breaks the day it stops being there.

**Run on bare metal (2026-11-17):** the S7 and EtherNet/IP nodes, durable wires (store and forward and the disk writes), and plugins, with their traps and refusals and a signed plugin in a real cluster.

What Flow does next is in <a href="/flow/roadmap/">the roadmap</a>.

## Before it was HotLoop Flow

It was Emberwire, and `v0.1.0` is still where it was, at `ghcr.io/embernet-ai/emberwire:0.1.0`. `2.0.0` was the first release under this name and starts clean: the `EMBERWIRE_*` variables, the two `emberwire-` database node types, a WASM module built against the old exports, and the 0.1.0 credentials file are redone for 2.x. Since 2.0.1 an old credentials file gets a clear message that names the file, says Emberwire wrote it, and tells you to enter the credentials again.
