HotLoop core is IoT, Edge, Gateway, and Edge Relay: one codebase, one version, one release for all four. Everything under Shipped is in the box today. Next is what each item will do when it lands.

The other lines keep their own roadmaps: <a href="/flow/roadmap/">Flow</a>, <a href="/cascade/roadmap/">Cascade</a>, <a href="/codesys/roadmap/">HotLoop for CODESYS</a>, and <a href="/transmitter/roadmap/">Transmitter</a>. The <a href="/products/">lineup</a> has all eight side by side.

## Shipped

- **Nineteen native drivers in one program.** OPC UA, Modbus TCP/RTU, MQTT and Sparkplug B, EtherNet/IP, S7comm, MTConnect, HTTP and REST, UniFi Network, SNMP, BACnet/IP, CODESYS, OPC UA PubSub, Shelly, Firmata, ONVIF, UniFi Protect, UniFi Access, text and serial protocols, and Box health. No plugin to install and no driver pack to buy.
- **A plant tree with an entity for every tag.** One ISA-95 tree, ids that never change, and motors, valves, and PID loops built from the tags they really are, so rules, screens, and agents read like the plant.
- **Helpers, scripts, setpoint recipes, rule blueprints, and the logbook.** Rules compiled when you save, named sequences, a grade change applied as one checked step and read back, one timeline of everything that happened, and the sun worked out on the box.
- **Glass screens for panel, wall, and phone.** Screens per role, process symbols joined by pipes, the high performance view, PIN or badge sign-in on shared panels, CODESYS screens imported as Glass screens, and screen files that move between installs.
- **Guided integrations and discovery.** ESPHome, Zigbee2MQTT, Tasmota, and Shelly devices on MQTT, and devices that announce themselves over mDNS, SSDP, and DHCP. Everything arrives read-only until you arm it.
- **Energy, weather, and alarm paging.** Meters read as energy with tariffs and demand charges, a roof station as one entity, and ISA-18.2 alarms that page a phone.
- **UniFi, read and command.** Network, Protect, Access, and power. Clients keyed by MAC, an OT watch that alarms on anything new, port power cycles with a cooldown and protected uplinks, and a self-healing blueprint that cycles a silent device's port once and then alarms.
- **Historian targets.** History written to your own database or out as a Kafka event stream.
- **OPC UA PubSub.** Subscribe and publish over UADP, with signed and encrypted messages, and across a multicast router.
- **Ignition interoperability.** OPC UA read in both directions with Ignition 8.3.9 over a secured channel.
- **Edge.** An OPC UA server for the SCADA you already own, and Sparkplug publishing with store and forward that keeps the plant running with the uplink down.
- **Edge Relay and Fleet management.** A small forwarder with no database and no screen, and a Gateway that tracks and commands every registered relay.
- **Agent access.** More than 170 tools for an agent to read the plant and touch only what you armed, through Safe writes.
- **Safe updates and Safe writes.** Boxes follow `:stable` and roll themselves back when an update cannot start, and every write passes one gate with an audit trail.

## Next

- **Rotating keys for OPC UA PubSub.** A Security Key Service, so signed and encrypted PubSub keys rotate instead of staying static.
- **PubSub with Siemens and Beckhoff.** Array and structure fields in what HotLoop publishes, discovery requests sent and answered, and runs against Siemens and Beckhoff publishers.
- **Switches on the settings screen.** Turn the OPC UA server, store and forward, the MQTT broker, and backups on or off from Settings, see whether each one is running, and keep the choice through every restart and upgrade, in all 14 languages.
- **OPC UA against more servers.** KEPServerEX, WinCC, Siemens, and Beckhoff, with each run published.
- **Reports everywhere you read them.** Delivery through real mail providers, into Excel and Google Sheets, and on a phone's browser.
