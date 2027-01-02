// What gets synced, and where it lands. scripts/sync-docs.mjs reads this and nothing else.
//
// A page is one source file, or one or more README sections, from one product repo.
// `rules` are explicit rewrites for a sentence the house rules do not allow on this
// site. Every rule has to match, or the sync stops, so a source doc that changes
// under a rule is noticed instead of published wrong.

export const REPOS = {
  hotloop: {
    slug: 'HotLoop-io/hotloop',
    private: true,
    // Where the products shipped by this repo get their release notes.
    releaseName: 'HotLoop core',
  },
  flow: { slug: 'HotLoop-io/hotloop-flow', private: false, releaseName: 'HotLoop Flow' },
  cascade: { slug: 'HotLoop-io/hotloop-cascade', private: true, releaseName: 'HotLoop Cascade' },
};

// The eight sections of the site, in the order the product picker shows them.
export const PRODUCTS = [
  { id: 'iot', name: 'HotLoop IoT', repo: 'hotloop', tagline: 'The automation base, built in Go for OT.' },
  { id: 'edge', name: 'HotLoop Edge', repo: 'hotloop', tagline: 'IoT plus the machine layer.' },
  { id: 'gateway', name: 'HotLoop Gateway', repo: 'hotloop', tagline: 'Everything, for the whole site.' },
  { id: 'relay', name: 'HotLoop Relay', repo: 'hotloop', tagline: 'Poll, forward, survive.' },
  { id: 'flow', name: 'HotLoop Flow', repo: 'flow', tagline: 'Node-RED compatible flows on a Go runtime.' },
  { id: 'cascade', name: 'HotLoop Cascade', repo: 'cascade', tagline: 'The plant talking to everything else.' },
  // No repo here: HotLoop for CODESYS has no release of core to compare pages against, so its pages are all hand-written (src/pinned/codesys).
  { id: 'codesys', name: 'HotLoop for CODESYS', repo: null, tagline: 'Screens and alarms for a CODESYS PLC, beside the runtime.' },
  // Hand-written: the library's repo is private and its pages are plain files in src/content/docs/transmitter.
  { id: 'transmitter', name: 'HotLoop Transmitter', repo: null, tagline: 'OPC UA PubSub from inside the PLC.' },
];

// HotLoop for CODESYS, its own release line (HotLoop-io/hotloop-codesys). The chart is published at
// `chartRepo` (0.3.15 is the newest) and wraps HotLoop `needsCore`. The pages that name the
// version and the chart read these through {{codesys}}, {{codesysNeeds}} and {{codesysChartRepo}}, so the
// next chart is one edit here and a release note in src/pinned/releases.
export const CODESYS = {
  version: '0.3.15',
  needsCore: '4.28.0',
  chartRepo: 'https://hotloop.io/hotloop-codesys/',
};

const ws = (s) => new RegExp(s.trim().split(/\s+/).map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('\\s+'), 'g');

// The pages that say "Home Assistant" plainly (the 4.29.0 release note is the one that made the import bring its connections), because importing a Home Assistant backup is what they are about. Everywhere else it is never named.
export const NAMES_HOME_ASSISTANT = new Set(['iot/home-assistant-import', 'iot/home-pack', 'iot/api', 'releases/hotloop-4-29-0']);

// Wording the site never carries. Home Assistant is never named where a reader sees
// it, and nothing says Apache-2.0 or "free for everything" any more.
export const GLOBAL_RULES = [
  // HotLoop copy names no Raspberry Pi: it runs on any low-cost box next to a machine (Language Guide, section 10).
  [/like a 64-bit Raspberry Pi or/g, 'like a low-cost 64-bit box or'],
  [/A Raspberry Pi and every other arm box/g, 'A low-cost box and every other arm box'],
  [/carry the Raspberry Pi 5 results/g, 'carry the low-cost ARM board results'],
  // Safety net for anything a source repo says: the OS lines, the benchmark board, and the name alone.
  [/Raspberry Pi OS (Bookworm|Trixie)/g, 'Debian $1'],
  [/Raspberry Pi 5 Model B/g, 'low-cost ARM board'],
  [/a real Raspberry Pi\b/g, 'a real low-cost ARM board'],
  [/Raspberry Pi 5/g, 'low-cost ARM board'],
  [/Raspberry Pi/g, 'low-cost ARM box'],
  // A source that says "a Pi" in prose means a low-cost box (the Flow README opening and deploying guide did, until their own fix is in a release).
  [/\ba Pi\b/g, 'a low-cost box'],
  // The page renders the apostrophe curly, which the sales-voice gate counts as two words, so this sentence of the Cascade 1.9.6 note reads 21 words and fails the 20 word rule.
  [/so a fix to it reaches all three/g, 'so one fix reaches all three'],
  // The Core 4.34.2 note is one sentence of 33 words, over the gate's 20.
  [/moves the Flux tunnel that runs beside HotLoop to 2\.3\.13 in the Edge, IoT and core charts, so every install with a Flux sidecar gets the current tunneler on its next update\./g, 'moves the Flux tunnel in all three charts up to the 2.3.13 release. Every install with a Flux sidecar gets the current tunneler on its next update.'],
  // The Core 4.34.3 note opens on engineering words ("multi-arch build") and runs 29 words in one sentence, over the gate's 20.
  [/4\.34\.3 is the multi-arch build of 4\.34\.2: the same code, built for arm64 \(and arm\/v7 for Edge, IoT and the Relay\) as well as amd64\./g, '4.34.3 puts every Arm box on the same code as your x86 boxes. Gateway, Edge, IoT and Relay run on 64-bit Arm. Edge, IoT and Relay also run on 32-bit Arm.'],
  // The Core 4.34.6 note says the same thing as 4.34.3 in the same engineering words and 29 words in one sentence, over the gate's 20.
  [/4\.34\.6 is the multi-arch build of 4\.34\.5: the same code, built for arm64 \(and arm\/v7 for Edge, IoT and the Relay\) as well as amd64\./g, '4.34.6 puts every Arm box on the same code as your x86 boxes. Gateway, Edge, IoT and Relay run on 64-bit Arm. Edge, IoT and Relay also run on 32-bit Arm.'],
  // The Cascade 1.9.7 note joins two thoughts with a colon into one sentence of 29 words, over the gate's 20.
  [/what amd64 boxes already have: Cascade opens/g, 'what amd64 boxes already have. Cascade opens'],
  [/\bA Pi\b/g, 'A low-cost box'],
  [/\byour Pis\b/g, 'your low-cost boards'],
  [ws("the entity API is Home Assistant's shape, so that anything which already speaks it speaks this"),
    'the entity API uses the common entity, state and service shape, so that anything which already speaks it speaks this'],
  [ws('Home Assistant calls them scenes, and each is an entity, `scene.<id>`, too.'),
    'Each one is an entity, `scene.<id>`, too.'],
  [ws("Entity endpoints use Home Assistant's snake_case field names"), 'Entity endpoints use snake_case field names'],
  [ws('Home Assistant calls the idea a scene, and every recipe is an entity too, `scene.<id>`.'),
    'Every recipe is an entity too, `scene.<id>`.'],
  [ws('3.x deployed `homeassistant/home-assistant`. There is no migration path for its data because there is no shared data model: Home Assistant\'s recorder schema has nothing in common with a tag historian.'),
    '3.x was a different product. There is no migration path for its data, because it shares no data model with a tag historian.'],
  // EmberNet's own name for the ERP, never the upstream one. Sources still say ERPNext (a tagged release note cannot be edited), so the rule is here.
  [/\bERPNext\b/g, 'EmberOps'],
  // A product that has not shipped is not on the roadmap. These are global rules, so they do nothing once the
  // source repo has fixed the sentence itself, and scripts/forbidden.mjs fails the sync and the build if anything
  // of the kind survives.
  [ws("The prior art in the UT3 project (a CODESYS ST publisher and a Go receiver) was read for interoperability and shares no code with this."),
    'A CODESYS ST publisher and a Go receiver written elsewhere were read for interoperability and share no code with this.'],
  [/a customer's production program/g, 'a second, much larger program'],
  [ws("- [ ] A CODESYS publisher against it: HotLoop Transmitter, the CODESYS UADP publisher library, is TX's, and waits on this subscriber"),
    '- [ ] Against a CODESYS publisher'],
  [/\bEmberOPS\b/g, 'EmberOps'],
  // The free tier is home use only (Patrick 2026-12-06). A release tagged before the source fixed it still says home and lab, so the rule keeps a released page and main reading the same, and no page is marked as covering what is coming for a wording change.
  [/\bHome and lab use\b/g, 'Home use'],
  [/\bhome and lab use\b/g, 'home use'],
];

// Each entry: id (also the slug under the product), file or sections, title, description.
// `sections` names README headings. `intro` is everything before the first H2.
export const PAGES = [
  // ---- HotLoop IoT: the base every other HotLoop product carries ----
  { product: 'iot', group: 'The base', slug: 'iot/entities', repo: 'hotloop', file: 'docs/ENTITIES.md', title: 'Entities: ids that never change', linkLabel: 'Entities', label: 'Entities', description: 'Use the entity registry every automation, helper, script and screen is built on: ids that never change, domains, services and the API that reads them.' },
  { product: 'iot', group: 'The base', slug: 'iot/presence', repo: 'hotloop', file: 'docs/PRESENCE.md', title: 'Presence and the Household', description: 'Person and zone entities that follow each phone, zones with a radius, household roles, and rules like when Kim comes home.' },
  { product: 'iot', group: 'The base', slug: 'iot/equipment', repo: 'hotloop', file: 'docs/EQUIPMENT.md', title: 'Plant tree', description: 'One ISA-95 tree of enterprise, site, area, line, cell, unit and equipment, plus labels, so rules and agents talk about the pump and not register 40001.' },
  { product: 'iot', group: 'The base', slug: 'iot/helpers', repo: 'hotloop', file: 'docs/HELPERS.md', title: 'Helpers', description: "The values a plant's people own, like a batch target or which shift is on: toggles, numbers, selects, text, counters, timers and schedules." },
  { product: 'iot', group: 'The base', slug: 'iot/logbook', repo: 'hotloop', file: 'docs/LOGBOOK.md', title: 'Logbook', description: 'State changes, writes, alarms, rule runs and config changes on one timeline for the plant, an area, or an entity. What happened right before is one list.' },
  { product: 'iot', group: 'The base', slug: 'iot/sun', repo: 'hotloop', file: 'docs/SUN.md', title: 'The sun', description: 'Sunrise, sunset, dawn, dusk and the sun position worked out on the box from a latitude and longitude, with no weather service and no internet.' },
  { product: 'iot', group: 'The base', slug: 'iot/weather', repo: 'hotloop', file: 'docs/WEATHER.md', title: 'Weather', description: 'A roof weather station as one entity, with the dew point, heat index and wind chill worked out on the box, and no cloud service called.' },
  { product: 'iot', group: 'The base', slug: 'iot/energy', repo: 'hotloop', file: 'docs/ENERGY.md', title: 'Energy', description: 'Meters kept in 15 minute buckets, a tariff that prices each bucket when it is made, a demand charge, shifts, and the cost of a unit made.' },
  { product: 'iot', group: 'The base', slug: 'iot/languages', repo: 'hotloop', file: 'docs/I18N.md', title: 'Languages', description: 'The web UI in English and thirteen more languages, with Arabic laid out right to left, picked in the top bar or on the sign-in card.' },

  { product: 'iot', group: 'Automation', slug: 'iot/automations', repo: 'hotloop', file: 'docs/AUTOMATIONS.md', title: 'Automations: rules with ten trigger types', linkLabel: 'Automations', label: 'Automations', description: 'Write rules with ten trigger types, conditions and sequences, compiled when you save, with every write going through the write gate.' },
  { product: 'iot', group: 'Automation', slug: 'iot/blueprints', repo: 'hotloop', file: 'docs/BLUEPRINTS.md', title: 'Rule blueprints', description: 'Write a rule once with blanks and fill it in per pump. Each rule keeps the blueprint version it was made from, so one edit never changes forty rules.' },
  { product: 'iot', group: 'Automation', slug: 'iot/scripts', repo: 'hotloop', file: 'docs/SCRIPTS.md', title: 'Scripts', description: 'Write a cycle once, name it, and run it from a rule, a screen, MCP or its own entity. A dry run goes through the real write gate before anything moves.' },
  { product: 'iot', group: 'Automation', slug: 'iot/recipes', repo: 'hotloop', file: 'docs/RECIPES.md', title: 'Setpoint recipes', description: "A product grade's setpoints applied in one go: checked whole, refused whole, written in order and read back from the device." },

  { product: 'iot', group: 'Screens and alerts', slug: 'iot/dashboards', repo: 'hotloop', file: 'docs/DASHBOARDS.md', title: 'High Performance HMI and Web HMI', label: 'Glass', linkLabel: 'HotLoop Glass', description: 'High performance HMI and web HMI software in a browser. HotLoop Glass runs on a panel, a wall and a phone. Free, no license keys.' },
  { product: 'iot', group: 'Screens and alerts', slug: 'iot/screen-file', repo: 'hotloop', file: 'docs/SCREEN-FILE.md', title: 'Screen files', description: 'Export a Glass screen to a file and import it into another install, with every tag, device and script it names listed and a mapping for names that differ.' },
  { product: 'iot', group: 'Screens and alerts', slug: 'iot/codesys-screen-import', repo: 'hotloop', file: 'docs/CODESYS-SCREEN-IMPORT.md', title: 'CODESYS screen import', description: 'Export a CODESYS visualization from the IDE. Import it as a HotLoop screen on the PLC\'s variables. Parts that cannot be placed are listed first.' },
  { product: 'iot', group: 'Screens and alerts', slug: 'iot/home-pack', repo: 'hotloop', file: 'docs/HOME-PACK.md', title: 'The home pack', description: 'One call builds a Home screen and a screen for each room from your entities and areas. Run it again and your edits stay.' },
  { product: 'iot', group: 'Screens and alerts', slug: 'iot/perspective-import', repo: 'hotloop', file: 'docs/PERSPECTIVE-IMPORT.md', title: 'Perspective import', description: 'Hand HotLoop an Ignition Perspective project. Every view becomes a Glass screen with its layout, bindings, buttons, faceplates and role checks.' },
  { product: 'iot', group: 'Screens and alerts', slug: 'iot/codesys-alarms', repo: 'hotloop', file: 'docs/CODESYS-ALARMS.md', title: 'CODESYS PLC alarms', description: 'See a CODESYS PLC\'s own alarms in HotLoop\'s alarm list. Acknowledge one in HotLoop and the PLC\'s alarm manager gets it.' },
  { product: 'iot', group: 'Screens and alerts', slug: 'iot/notifications', repo: 'hotloop', file: 'docs/NOTIFY.md', title: 'Alarm notifications', description: 'Send alarms to ntfy, Gotify, Discord, webhooks and email, and acknowledge them from your phone with a signed, single-use link.' },
  { product: 'iot', group: 'Screens and alerts', slug: 'iot/mcp', repo: 'hotloop', file: 'docs/MCP.md', title: 'Agent access', description: 'Let an agent read the whole plant and touch only what you armed, through the write gate, with a stated reason logged next to every write.' },

  { product: 'iot', group: 'Devices and data', slug: 'iot/protocols', repo: 'hotloop', file: 'docs/PROTOCOLS.md', title: 'Native Drivers for a PLC Gateway', linkLabel: 'Native drivers', description: 'A PLC gateway with twenty-one native drivers: OPC UA gateway, Modbus TCP gateway, MQTT Sparkplug B, EtherNet/IP gateway, S7comm, MTConnect and HTTP.' },
  { product: 'iot', group: 'Devices and data', slug: 'iot/serial-protocols', repo: 'hotloop', file: 'docs/SERIAL-PROTOCOLS.md', title: 'Serial and text protocol devices', description: 'Bring AV receivers, projectors, displays, matrix switchers, lighting and pool gear online with one driver. Write, test and share definitions yourself.' },
  { product: 'iot', group: 'Devices and data', slug: 'iot/firmata', repo: 'hotloop', file: 'docs/FIRMATA.md', title: 'Arduino I/O', description: 'Plug in an Arduino and its pins become tags. Read a switch, drive a relay, dim an LED, turn a servo or read I2C, over USB or TCP.' },
  { product: 'iot', group: 'Devices and data', slug: 'iot/onvif', repo: 'hotloop', file: 'docs/ONVIF.md', title: 'ONVIF cameras', description: 'Add any ONVIF camera, encoder or NVR with its address and login. Get streams, snapshots, pan tilt zoom, and motion and tamper events as tags.' },
  { product: 'iot', group: 'Devices and data', slug: 'iot/shelly', repo: 'hotloop', file: 'docs/SHELLY.md', title: 'Shelly devices', description: 'Add a Shelly of any generation by address. Every switch, light, shutter, input, meter and sensor becomes a tag, with no cloud in the way.' },
  { product: 'iot', group: 'Devices and data', slug: 'iot/broker', repo: 'hotloop', file: 'docs/BROKER.md', title: 'The embedded MQTT broker', description: 'A broker in the same process, so one small box can be the whole install, with its listeners, accounts and the settings that turn it on.' },
  { product: 'iot', group: 'Devices and data', slug: 'iot/mqtt-discovery', repo: 'hotloop', file: 'docs/DISCOVERY.md', title: 'MQTT discovery', description: 'Point ESPHome, Zigbee2MQTT, Tasmota or a Shelly at the broker and it shows up, read-only until an admin accepts it and arms each point.' },
  { product: 'iot', group: 'Devices and data', slug: 'iot/network-discovery', repo: 'hotloop', file: 'docs/NETWORK-DISCOVERY.md', title: 'Network discovery', description: 'HotLoop listens with mDNS, SSDP and DHCP and shows what is on the plant network, and sends nothing unless you list a network to probe.' },
  { product: 'iot', group: 'Devices and data', slug: 'iot/unifi', repo: 'hotloop', file: 'docs/UNIFI.md', title: 'UniFi Network', description: 'Read switches, ports, PoE, WAN failover and clients from a UniFi console as ordinary tags. Get screens and events. Commands stay off until armed.' },
  { product: 'iot', group: 'Devices and data', slug: 'iot/integrations', repo: 'hotloop', file: 'docs/INTEGRATIONS.md', title: 'Guided integrations', description: 'Point HotLoop at a device by address, look at the real thing, and keep the points you want. SNMP, BACnet/IP, and OPC UA, read-only, nothing armed.' },
  { product: 'iot', group: 'Devices and data', slug: 'iot/home-assistant-import', repo: 'hotloop', file: 'docs/HA-IMPORT.md', title: 'Import a Home Assistant backup', description: 'Upload the backup, read the plan, confirm. Automations, scripts and scenes arrive as HotLoop rules and scripts, and every device matches an entity.' },
  { product: 'iot', group: 'Devices and data', slug: 'iot/historian-targets', repo: 'hotloop', file: 'docs/HISTORIAN-TARGETS.md', title: 'Historian targets', description: "Write every reading HotLoop keeps out to the plant's own PostgreSQL, TimescaleDB, SQL Server, InfluxDB or MySQL and MariaDB as well." },

  { product: 'iot', group: 'Operate', slug: 'iot/authentication', repo: 'hotloop', file: 'docs/AUTH.md', title: 'Authentication: logins, roles and users', linkLabel: 'Authentication and users', label: 'Authentication and users', description: 'Set up logins, roles, tokens and the users screen, and see what a deployment behind a trusted proxy must say to skip them.' },
  { product: 'iot', group: 'Operate', slug: 'iot/backup', repo: 'hotloop', file: 'docs/BACKUP.md', title: 'Backups and restore', description: 'Take logical snapshots of the database, restore them with a guard against a newer schema, and back up the device password key apart from them.' },
  { product: 'iot', group: 'Operate', slug: 'iot/migrations', repo: 'hotloop', file: 'docs/MIGRATIONS.md', title: 'Migrations only add', description: 'Why a migration never drops, renames or retypes anything, so a bad update can roll back to the last release without losing a row.' },
  { product: 'iot', group: 'Operate', slug: 'iot/api', repo: 'hotloop', file: 'docs/API.md', title: 'The HTTP API', description: 'Every call HotLoop answers over HTTP, what it needs, what it takes and what it gives back. The web UI uses nothing else.' },

  // ---- HotLoop Edge: what it adds on top of IoT ----
  { product: 'edge', group: 'What Edge adds', slug: 'edge/edge-publish', repo: 'hotloop', file: 'docs/EDGE-PUBLISH.md', title: 'Sparkplug publishing and store-and-forward', description: 'Publish everything a box reads to a central Gateway as a Sparkplug B edge node, buffer to disk when the link drops, and replay in order.' },
  { product: 'edge', group: 'What Edge adds', slug: 'edge/opc-ua-server', repo: 'hotloop', file: 'docs/OPCUA-SERVER.md', title: 'OPC UA server', description: 'Publish configured devices and tags as an OPC UA address space, so the SCADA you already own sees every tag and writes a writable tag through Safe writes.' },

  // ---- HotLoop Gateway: what it adds on top of Edge ----
  { product: 'gateway', group: 'What the Gateway adds', slug: 'gateway/fleet', repo: 'hotloop', file: 'docs/FLEET.md', title: 'Fleet management', description: 'Track every Relay from its Sparkplug births and deaths, and send rebirth, restart or a new device file without driving out to the box.' },
  { product: 'gateway', group: 'What the Gateway adds', slug: 'gateway/reports', repo: 'hotloop', file: 'docs/REPORTS.md', title: 'Scheduled reports', description: 'Historian numbers on a schedule as CSV or HTML, stored and emailed, where only good readings count and every row says how many were thrown out.' },

  // ---- HotLoop Relay ----
  { product: 'relay', group: 'Reference', slug: 'relay/reference', repo: 'hotloop', file: 'docs/RELAY.md', title: 'Relay reference', description: 'The headless poll-and-forward Sparkplug B node: what it does, every setting, the disk-backed queue, fleet config and how it is deployed.' },

  // ---- shared pages: install, Podman Quadlet, k3s and Helm, auto-update, the lineup ----
  { product: 'shared', group: 'Install', slug: 'install/helm', repo: 'hotloop', file: 'docs/DEPLOYMENT.md', title: 'k3s and Helm', description: 'Deploy any HotLoop chart on k3s or any Kubernetes: the values worth setting, the database choice, upgrades, rollbacks and what a good install looks like.' },
  { product: 'shared', group: 'Install', slug: 'install/quadlet', repo: 'hotloop', file: 'deploy/quadlet/README.md', stopAt: 'Updates', title: 'Podman Quadlet', description: 'Run HotLoop as real systemd services on a low-cost box or small industrial PC with Podman Quadlet, with no Docker, no Compose and no cluster.' },
  { product: 'shared', group: 'Install', slug: 'install/auto-update', repo: 'hotloop', file: 'deploy/quadlet/README.md', sections: ['Updates'], title: 'Safe updates', description: 'Every box follows the stable tag and Podman moves it. What an update does, what a rollback cannot undo, and how to hold updates until you say.' },
  { product: 'shared', group: 'Lineup', slug: 'products', repo: 'hotloop', file: 'docs/PRODUCTS.md', title: 'HotLoop products: eight on five release lines', description: 'Eight products on five release lines, what each core product has, which database each runs, how to install them and how to move a site up.' },
  { product: 'shared', group: 'Lineup', slug: 'roadmap', repo: 'hotloop', file: 'docs/ROADMAP.md', title: 'HotLoop roadmap', description: "What HotLoop core ships today and what it does next: drivers, Glass screens, Edge, Fleet management, and OPC UA PubSub." },

  // ---- HotLoop Flow ----
  { product: 'flow', group: 'Start here', slug: 'flow/overview', repo: 'flow', file: 'README.md', intro: true, sections: ['?Node-RED alternatives and LabVIEW alternatives', 'The numbers'], title: 'HotLoop Flow: wire it, review it like code', description: 'Run a visual flow engine for the plant floor in one Go binary. Every queue has a ceiling, deploys are reviewable, and Node-RED flows load unchanged.' },
  { product: 'flow', group: 'Start here', slug: 'flow/editor', repo: 'flow', file: 'README.md', sections: ['What it looks like'], title: 'The Flow editor', description: 'The Flow editor in light and dark: the canvas with the debug dock and runtime table, the review before a deploy, a traced message, and the sign-in screens.' },
  { product: 'flow', group: 'Start here', slug: 'flow/quick-start', repo: 'flow', file: 'README.md', sections: ['Quick start'], title: 'Quick start: run Flow on port 1880', description: 'Build or run HotLoop Flow, set the admin account and credential secret it needs, and open the editor on port 1880.' },
  { product: 'flow', group: 'Start here', slug: 'flow/migrating-from-node-red', repo: 'flow', file: 'README.md', sections: ['Flow import'], title: 'Flow import', description: 'Import a Node-RED flows.json unchanged, see what it maps to node by node, and what Flow refuses to run and why.' },
  { product: 'flow', group: 'How it runs', slug: 'flow/back-pressure', repo: 'flow', file: 'README.md', sections: ['Back-pressure, visibly'], title: 'Queue ceilings that stop OOM kills', description: 'Put a ceiling on every queue, pick what happens at the ceiling, and see every message that did not fit on a graph before it becomes an OOM kill.' },
  { product: 'flow', group: 'How it runs', slug: 'flow/store-and-forward', repo: 'flow', file: 'README.md', sections: ['Store and forward'], title: 'Store and forward: keep every reading', description: 'Mark a wire durable and messages go to disk, in order, when the node behind it stops answering. They survive a kill -9 and arrive when it returns.' },
  { product: 'flow', group: 'How it runs', slug: 'flow/durable-state', repo: 'flow', file: 'docs/durable/README.md', title: 'Durable state, measured', description: 'Context that survives a restart and durable wires that only touch the disk when the target stops answering, with the numbers behind both.' },
  { product: 'flow', group: 'How it runs', slug: 'flow/subflows', repo: 'flow', file: 'README.md', sections: ['Subflows'], title: 'Subflows: build a node once, reuse it', description: 'Wrap a set of nodes into one reusable node with its own properties, and see what a subflow shares with the flow around it.' },
  { product: 'flow', group: 'Review and test', slug: 'flow/deploys', repo: 'flow', file: 'README.md', sections: ['Every deploy is a record'], title: 'Every deploy is a record', description: 'Who, when, why and the exact bytes of every deploy, diffed node by node in the API, the CLI and git, with a rollback that keeps credentials.' },
  { product: 'flow', group: 'Review and test', slug: 'flow/tests', repo: 'flow', file: 'README.md', sections: ['Tests next to the flows'], title: 'Tests next to the flows', description: 'Write a test file beside a flow, run it on a fake clock, gate the deploy on it, and nothing leaves the test.' },
  { product: 'flow', group: 'Review and test', slug: 'flow/tracing', repo: 'flow', file: 'README.md', sections: ['Message trace'], title: 'Message trace', description: 'Click a debug message and see where it went, replay it into a draft, turn a trace into a test, and send spans to OpenTelemetry.' },
  { product: 'flow', group: 'Nodes', slug: 'flow/palette', repo: 'flow', file: 'README.md', sections: ['The palette'], title: 'The palette', description: 'Every node type Flow ships, labeled full, partial, divergent or Flow-only, with the difference from Node-RED written down.' },
  { product: 'flow', group: 'Nodes', slug: 'flow/plant-floor', repo: 'flow', file: 'README.md', sections: ['The plant floor'], title: 'The plant floor', description: 'Modbus TCP, OPC UA, Sparkplug B and the other nodes that talk to PLCs and brokers, and what each has been run against.' },
  { product: 'flow', group: 'Nodes', slug: 'flow/sandboxes', repo: 'flow', file: 'README.md', sections: ['Two sandboxes, and only one of them runs flows yet'], title: 'Two sandboxes', description: 'How the Function node and the WebAssembly sandbox are fenced, what each can touch, and how a plugin runs in the second one.' },
  { product: 'flow', group: 'Nodes', slug: 'flow/flowlab', repo: 'flow', file: 'docs/diagrams.md', title: 'FlowLab', description: 'Run a tab as a diagram for test benches and data loggers. Nodes run when inputs are ready, with loops, error wires, a serial port, panels, and a debugger.' },
  { product: 'flow', group: 'Nodes', slug: 'flow/plugins', repo: 'flow', file: 'docs/plugins.md', title: 'Plugins without npm', description: 'A plugin is a signed WebAssembly module with a memory ceiling, a timeout and a descriptor, and it gets no host access unless you grant it.' },
  { product: 'flow', group: 'Nodes', slug: 'flow/typed-wires', repo: 'flow', file: 'README.md', sections: ['Typed wires'], title: 'Typed wires', description: 'Put a JSON Schema on the json node and check messages on a wire, so a wrong shape lands at a Catch node and names every bad field.' },
  { product: 'flow', group: 'Run it', slug: 'flow/mcp', repo: 'flow', file: 'README.md', sections: ['MCP, in both directions'], title: 'MCP, in both directions', description: 'An agent can call a flow as a tool, and a flow can call a tool on any MCP server, with three nodes and one config node.' },
  { product: 'flow', group: 'Nodes', slug: 'flow/compatibility', repo: 'flow', file: 'docs/compatibility.md', title: 'Node-RED compatibility', description: 'Every deliberate divergence from Node-RED, node by node, with the reason, so an imported flow gets the answer it got before.' },
  { product: 'flow', group: 'Run it', slug: 'flow/security', repo: 'flow', file: 'README.md', sections: ['Security posture'], title: 'Security posture', description: 'No login is a startup error, exec ships off, file nodes are fenced, and credentials are encrypted. What Flow refuses and how to opt out.' },
  { product: 'flow', group: 'Run it', slug: 'flow/write-gate', repo: 'flow', file: 'README.md', sections: ['The write gate'], title: 'Every Modbus write leaves a record', description: 'Every Modbus write a flow makes passes the write gate: a master switch, a writable flag, a range check and an audit row before the value is sent.' },
  { product: 'flow', group: 'Run it', slug: 'flow/configuration', repo: 'flow', file: 'README.md', sections: ['Configuration'], title: 'Configuration', description: 'Every setting Flow reads, its default, its environment override and what a bad value does at startup.' },
  { product: 'flow', group: 'Run it', slug: 'flow/admin-api', repo: 'flow', file: 'README.md', sections: ['The admin API'], title: 'The admin API', description: 'The HTTP and websocket calls the editor and the command line use, what each needs and what it returns.' },
  { product: 'flow', group: 'Run it', slug: 'flow/metrics', repo: 'flow', file: 'README.md', sections: ['Metrics'], title: 'Metrics', description: 'The Prometheus metrics Flow exposes per node, so a backed-up wire or a full inbox shows up on a graph before it shows up as an outage.' },
  { product: 'flow', group: 'Run it', slug: 'flow/stations', repo: 'flow', file: 'docs/stations.md', title: 'Pushing to a tenant\'s stations', description: 'One flow file and its FlowLab diagrams onto every Flow install a tenant runs, one at a time, checked after each, with a failed one put back.' },
  { product: 'flow', group: 'Run it', slug: 'flow/failover', repo: 'flow', file: 'docs/failover.md', title: 'A warm standby with a lease', description: 'Two Flow installs share one job: a lease in PostgreSQL and a fence on every write to equipment, so only one of them writes at a time.' },
  { product: 'flow', group: 'Run it', slug: 'flow/deploying', repo: 'flow', file: 'docs/deploying.md', title: 'Deploying Flow', description: 'Flow on Kubernetes with Helm, on a box with Podman and Quadlet, or with a plain podman run, plus backups and the one secret you must never lose.' },
  { product: 'flow', group: 'Run it', slug: 'flow/troubleshooting', repo: 'flow', file: 'README.md', sections: ['When it refuses to start'], title: 'Fix a Flow startup refusal in one line', description: 'Read each startup refusal Flow gives, what it means and the one-line fix.' },
  { product: 'flow', group: 'Project', slug: 'flow/where-it-stands', repo: 'flow', file: 'README.md', sections: ['Where it stands'], title: 'Where Flow stands', description: "What Flow runs against on real equipment, and where it came from before it was HotLoop Flow." },
  { product: 'flow', group: 'Project', slug: 'flow/benchmarks', repo: 'flow', file: 'docs/bench/README.md', title: 'Benchmarks', description: 'See Flow\'s measured start time, memory, throughput and latency on a desktop and a low-cost box. Learn what the numbers mean, and rerun them.' },
  { product: 'flow', group: 'Project', slug: 'flow/building', repo: 'flow', file: 'README.md', sections: ['Building'], title: 'Building Flow', description: 'Build the Flow binary from source: one static binary with the editor inside it, no C library underneath.' },
  { product: 'flow', group: 'Project', slug: 'flow/roadmap', repo: 'flow', file: 'docs/ROADMAP.md', title: 'Flow roadmap', description: "What Flow ships today, from history and rollback to warm standby and FlowLab, and what it does next." },

  // ---- HotLoop Cascade ----
  { product: 'cascade', group: 'Start here', slug: 'cascade/overview', repo: 'cascade', file: 'README.md', intro: true, sections: ['What Cascade keeps safe and open'], title: 'HotLoop Cascade: jobs that survive a reboot', description: 'Get the plant talking to everything else with workflows checkpointed so a retry is a database row, in one static Go binary.' },
  { product: 'cascade', group: 'Start here', slug: 'cascade/status', repo: 'cascade', file: 'README.md', sections: ['Where it stands'], title: 'Where Cascade stands', description: "Cascade is released: what is in it, and where the image and chart live." },
  { product: 'cascade', group: 'Use it', slug: 'cascade/editor', repo: 'cascade', file: 'README.md', sections: ['The editor'], title: 'The editor', description: 'The editor is in the Cascade binary. It has folders, a canvas with run to here, step-by-step runs, credentials, projects, users, audit, and settings.' },
  { product: 'cascade', group: 'Use it', slug: 'cascade/running', repo: 'cascade', file: 'README.md', sections: ['Running it'], title: 'Run Cascade on Podman or k3s', description: 'Run Cascade with Podman Quadlet or Helm on k3s, on SQLite or Postgres, with the health check the units and the chart probes use.' },
  { product: 'cascade', group: 'Use it', slug: 'cascade/approvals', repo: 'cascade', file: 'README.md', sections: ['Asking a person'], title: 'Ask a person to approve from their phone', description: 'Stop a run to ask someone on their phone, and keep who said yes, with approvals in every language and a record in the editor, the API and the audit log.' },
  { product: 'cascade', group: 'Use it', slug: 'cascade/ai', repo: 'cascade', file: 'docs/AI.md', title: 'AI steps', description: 'Ask a model you run or have a key for, or let an agent use your other workflows as its tools, with nothing sent anywhere the credential does not name.' },
  { product: 'cascade', group: 'Use it', slug: 'cascade/connectors', repo: 'cascade', file: 'docs/CONNECTORS.md', title: 'Connector SDK', description: 'Describe a web API in one file and every call becomes a step: the published spec, the tools to write and try one, and an index to share them.' },
  { product: 'cascade', group: 'Governance', slug: 'cascade/git', repo: 'cascade', file: 'docs/GIT.md', title: 'Git, environments and protected instances', description: 'Keep a project\'s workflows in a Git repository, name an instance development or production, and make production change only by pulling.' },
  { product: 'cascade', group: 'Use it', slug: 'cascade/importing', repo: 'cascade', file: 'README.md', sections: ['Bringing a workflow in'], title: 'Bring a workflow in and see what needs you', description: 'Import an existing workflow into Cascade and read the report of what maps across and what arrives switched off.' },
  { product: 'cascade', group: 'Use it', slug: 'cascade/observability', repo: 'cascade', file: 'README.md', sections: ['Watching it'], title: 'Spot a stuck job before anyone complains', description: 'Read health, readiness, Prometheus metrics and traces for every run and step, so a stuck job shows up on a graph and not in a complaint.' },
  { product: 'cascade', group: 'Use it', slug: 'cascade/mcp', repo: 'cascade', file: 'docs/MCP.md', title: 'The MCP server', description: 'Cascade has an MCP server that reads and writes: 106 tools, each an API route run through its own handler, with its permission, a reason and an audit row.' },
  { product: 'cascade', group: 'Use it', slug: 'cascade/file-steps', repo: 'cascade', file: 'README.md', sections: ['The file steps'], title: 'Read, write and move files in one folder', description: 'Read, write, list and move files, build CSV or Excel, and read a PDF, all inside one directory you choose and on by default.' },
  { product: 'cascade', group: 'Identity', slug: 'cascade/identity', repo: 'cascade', file: 'docs/IDENTITY.md', title: 'Identity and access', description: 'Custom roles, sign-in with LDAP, Active Directory and SAML, and SCIM provisioning, all in every Cascade with no paid tier.' },
  { product: 'cascade', group: 'Governance', slug: 'cascade/governance', repo: 'cascade', file: 'docs/GOVERNANCE.md', title: 'Governing a Cascade instance', description: 'Variables, folders, annotated runs, redaction, insights, outside secrets and log streaming, for a plant with a growing pile of workflows.' },
  { product: 'cascade', group: 'Install', slug: 'cascade/quadlet', repo: 'cascade', file: 'deploy/quadlet/README.md', title: 'Cascade with Podman Quadlet', description: 'Run Cascade as systemd services with Podman Quadlet, on SQLite or with Postgres and a separate worker, with an update window you control.' },
  { product: 'cascade', group: 'Install', slug: 'cascade/building', repo: 'cascade', file: 'README.md', sections: ['Building'], title: 'Building Cascade', description: 'Build the Cascade binary and image, and choose the database Cascade runs on.' },
  { product: 'cascade', group: 'Project', slug: 'cascade/roadmap', repo: 'cascade', file: 'docs/ROADMAP.md', title: 'Cascade roadmap', description: "What Cascade ships today, from identity and approvals to Git and AI steps, and what it does next." },
];

// Release notes are every file in docs/releases, found on the ref, not listed here.
export const RELEASE_NOTES = [
  // 4.34.7 was tagged and never published, so it is not a release and gets no page.
  // 4.31.0 and 4.31.1 failed or were cancelled, 4.32.9 was never tagged, and Flow 2.18.6 has a tag and no release: none of them is a release, so none gets a page.
  // 4.19.6 and 4.19.7 were tagged and never published (4.19.8's notes say why and carry both), so they get no page. A note for a release that does not exist is a claim that it does.
  { repo: 'hotloop', dir: 'docs/releases', slugPrefix: 'releases/hotloop-', label: 'HotLoop core', skip: ['4.19.6', '4.19.7', '4.26.0', '4.26.1', '4.26.2', '4.26.4', '4.31.0', '4.31.1', '4.32.9', '4.32.11', '4.32.12', '4.32.13', '4.32.26', '4.34.7'] },
  // Flow 2.21.0 was never published: its image build hung in the arm64 pass and was cancelled, so 2.22.0 follows 2.20.1.
  { repo: 'flow', dir: 'docs/releases', slugPrefix: 'releases/flow-', label: 'HotLoop Flow', skip: ['2.18.6', '2.21.0'] },
  // 0.1.0 was tagged and never published anything, so it gets no page. A note for a release that does not exist is a claim that it does.
  { repo: 'cascade', dir: 'docs/release-notes', slugPrefix: 'releases/cascade-', label: 'HotLoop Cascade', skip: ['0.1.0', '1.6.0-rc.2'] },
];

// README sections that are deliberately not on the site, so a new section nobody
// mapped is an error and not a silent omission.
export const SKIPPED_SECTIONS = {
  flow: {
    'README.md': [
      'Deploying', // a pointer, and the real thing is docs/deploying.md
      'Layout', 'Adding a node', // contributor notes
      'The rest of HotLoop', // the lineup lives here already, and the license wording lives on the License page
      'Licence', // the License page renders the canonical text
      'License', // the same section since the spelling fix
      'Notes From the Guy Who Wrote It', // the author's note lives on hotloop.io, and the docs pages stay product reference
    ],
  },
  cascade: {
    // MCP, AI steps, Git and Connectors are their own pages, from docs/MCP.md, AI.md, GIT.md and CONNECTORS.md
    'README.md': ['License', 'Notes From the Guy Who Wrote It', 'MCP', 'AI steps', 'Git, environments and protected instances', 'Connectors as files'],
  },
};

// Rewrites for a page that is generated without a manifest entry of its own, keyed by slug.
export const SLUG_RULES = {
  // The 0.1.1 notes were true when written. The registry has been public since 0.1.2, so say both.
  'releases/cascade-0-1-1': [
    [ws('The registry is private. `podman login ghcr.io` as root once, or the pull fails and the box stays on what it has.'), 'The registry was private for this release, so it wanted a `podman login ghcr.io` as root first. The image and chart are public from 0.1.2 on and pull with no login.'],
  ],
  // The write gate paragraphs in the Flow README run past 20 words a sentence, which the Language Guide caps. Same facts, shorter sentences.
  'flow/write-gate': [
    // Flow main writes the S7 sentence, and v2.23.2 (the committed pin) says Modbus only, so the rule takes both and says only what the source says.
    [/Every\s+Modbus(\s+and\s+Siemens\s+S7)?\s+write\s+a\s+flow\s+makes\s+goes\s+through\s+the\s+same\s+write\s+gate\s+HotLoop\s+Gateway\s+uses,\s+so\s+a\s+value\s+never\s+reaches\s+your\s+equipment\s+without\s+a\s+record\.\s+The\s+gate\s+checks\s+the\s+master\s+switch,\s+then\s+the\s+target's\s+writable\s+flag\s+and\s+range,\s+writes\s+an\s+audit\s+row\s+before\s+the\s+value\s+is\s+sent\s+and\s+completes\s+it\s+after,\s+and\s+records\s+a\s+refusal\s+as\s+a\s+refusal\.\s+A\s+write\s+request\s+is\s+one\s+audit\s+row,\s+whatever\s+number\s+of\s+registers\s+it\s+carries,\s+and\s+the\s+row\s+names\s+the\s+device(\s+\(the\s+unit\s+for\s+Modbus,\s+the\s+rack\s+and\s+slot\s+for\s+S7\)|\s+and\s+unit),\s+the\s+target\s+\(such\s+as\s+`holding:100:float32`(\s+or\s+`DB2\.DBW50`)?\),\s+the\s+value\s+or\s+list,\s+and\s+the\s+flow\s+and\s+node\s+that\s+asked\./g,
      (m, s7, dev, db2) => `Every Modbus${s7 ? ' and Siemens S7' : ''} write a flow makes goes through the write gate HotLoop Gateway uses. No value reaches your equipment without a record. The gate checks the master switch, then the target's writable flag and range. It writes an audit row before the value is sent, completes it after, and records a refusal as a refusal. A write request is one audit row, whatever number of registers it carries. The row names the device${dev.includes('rack') ? ': the unit for Modbus, the rack and slot for S7' : ' and unit'}. It names the target, such as \`holding:100:float32\`${db2 ? ' or \`DB2.DBW50\`' : ''}, and the value or list. It also names the flow and node that asked.`],
    [ws("The state database holds the two tables: `write_tag` (set `writable` to 0 to switch a target off, or set `has_range`, `min_value` and `max_value` to refuse a number outside its limits) and `write_audit`."),
      "The state database holds two tables: `write_tag`, which keeps each target's switch and limits, and `write_audit`. In `write_tag`, set `writable` to 0 to switch a target off. Set `has_range`, `min_value` and `max_value` to refuse a number outside its limits."],
  ],
  // The 2.22.0 notes are tagged and cannot change, and four of their sentences run past 20 words, which the Language Guide caps. Same facts, shorter sentences.
  'releases/flow-2-22-0': [
    [ws('puts every Modbus write a flow makes through the same write gate HotLoop Gateway uses, so a value never reaches your equipment without a record, a range check and an off switch.'), 'puts every Modbus write a flow makes through the write gate HotLoop Gateway uses. A value never reaches your equipment without a record, a range check and an off switch.'],
    [ws("Every Modbus write goes through the gate: the master switch first, then the target's writable flag and range, then an audit row opened before the value is sent and completed after."), "Every Modbus write goes through the gate. The master switch checks first, then the target's writable flag and range. An audit row opens before the value is sent and completes after."],
    [ws('The row names the device and unit, the target (such as `holding:100:float32`), the value or list, and the flow and node that asked.'), 'The row names the device and unit, the target (such as `holding:100:float32`) and the value or list. It also names the flow and node that asked.'],
    [ws('so a flow that wrote yesterday writes today.'), 'so a flow that wrote yesterday still writes.'],
    [ws('The first start adds two tables, `write_tag` and `write_audit`, to your state database, and nothing else in your data changes.'), 'The first start adds two tables to your state database, `write_tag` and `write_audit`. Nothing else in your data changes.'],
  ],
  // The only Apache text left is about the ported Node-RED files, which keep their own headers. The sync refuses the word on purpose, so say it without naming the license.
  'releases/flow-2-2-0': [
    [ws('The ported Node-RED files keep their Apache-2.0 headers and credits, so the Apache text now ships in `LICENSES/Apache-2.0.txt` next to `NOTICE`,'), 'The ported Node-RED files keep their original license headers and credits, so their license text now ships in `LICENSES/` next to `NOTICE`,'],
  ],
};

Object.assign(SLUG_RULES, {
  // The 4.34.5 note runs sentences of 22 to 31 words, over the Language Guide's 20. Same facts, shorter sentences, and the buyer's payoff first.
  'releases/hotloop-4-34-5': [
    [/A plant screen that asks while HotLoop starts now reads[\s\S]*?There are no new migrations\./,
      'After a power cut, your plant screen reads "HotLoop is starting" and shows what it waits on. A browser error used to sit there for minutes. The page becomes the real screen the moment HotLoop answers, and after two minutes it names the slow step. It speaks all 14 languages of the UI.\n\n'
      + 'Your logbook stays light on a big box. The live feed reads only the lines written since its last look, and it waits when a look runs long. Every month of the logbook has an index on its time. On a month of 39 million lines, the look fell from 4 seconds to 12 milliseconds. A device that drops every few seconds no longer writes a line for each flip between unknown and unavailable. So your logbook holds what happened on the plant.\n\n'
      + 'Three screen files ship ready to import: an operator line, a maintenance machine and per-container usage. A plant starts from a working layout and changes it.\n\n'
      + 'A historian database that takes the connection and stops answering now reads Down after the write timeout. The target says why and tries again on a fresh connection. It used to sit on Starting with no word. Readings wait in its queue and go out the moment the database answers.\n\n'
      + 'Upgrade in one command with `helm upgrade`, and every setting and reading carries over. There are no new migrations.'],
  ],
});

Object.assign(SLUG_RULES, {
  // Sentry's 2026-12-05 run: plcopen.org moved the information model PDF off /system/files, and the examples use role inboxes, not a person's name.
  'iot/protocols': [
    [/https:\/\/plcopen\.org\/system\/files\/downloads\/plcopen_opc_ua_information_model_for_iec61131-3_version1\.02\.pdf/g, 'https://www.plcopen.org/download_file/view/16bedd4c-ff89-4abd-917a-18f419a7a29e/'],
  ],
  'cascade/identity': [
    [ws('`alice` and `alice@plant.example` both work'), '`helpdesk` and `helpdesk@plant.example` both work'],
  ],
  'cascade/mcp': [
    [ws('line 4 agent (ops@plant.example)'), 'line 4 agent (service@plant.example)'],
  ],
  'flow/deploys': [
    [ws('dana deploys, the commit is from dana@plant.example'), 'service deploys, the commit is from service@plant.example'],
  ],
  'gateway/reports': [
    [ws('Ops <ops@example.com>'), 'Support <support@example.com>'],
    [/ops@example\.com/g, 'support@example.com'],
  ],
  // The sync refuses the license name on purpose. This sentence credits a library the Kafka target links, so it says permissive and keeps the credit.
  'iot/historian-targets': [
    [/package (?:is )?on \[gokrb5\]\(https:\/\/github\.com\/jcmturner\/gokrb5\) \(Apache-2\.0\)/g, 'package is on [gokrb5](https://github.com/jcmturner/gokrb5) (permissively licensed)'],
  ],
  'iot/mcp': [
    [/mcp:pat@example\.com/g, 'mcp:support@example.com'],
  ],
  'iot/api': [
    [/ana@plant\.test/g, 'support@plant.test'],
    [/shift-lead@example\.com/g, 'dispatch@example.com'],
  ],
  // Core's source now carries the measured queue figures itself, so the old rewrites are gone. It still ends the paragraph on the estimate the 4.18.10 notes quoted, which is a past figure told for its own sake, so that sentence comes off.
  'edge/edge-publish': [
  ],
  'flow/durable-state': [
    [/A\s+historian\s+going\s+down\s+for\s+an\s+hour\s+shouldn't\s+cost\s+you\s+an\s+hour\s+of\s+readings(?:\.\s+A|,\s+and\s+a)\s+counter\s+in\s+a\s+flow/g, "A historian going down for an hour shouldn't cost you an hour of readings, as long as the outage fits the disk quota (256 MiB by default: about an hour at 100 readings a second for a 120-byte reading, measured on 2.13.1). A counter in a flow"],
  ],
  // The queue behind "backfilled, not a hole" is bounded, and the overview sentence did not say so. Say how long the default holds at a stated rate.
  // The sync refuses the license name on purpose. These sentences are about libraries Flow links, not about a HotLoop product, so they say permissive and keep the facts.
  'flow/plugins': [
    [/both\s+MIT\s+or\s+Apache-2\.0(?:\.\s+They\s+compile|,\s+compiled)\s+into/g, 'both permissively licensed. They compile into'],
  ],
  'flow/mcp': [
    [ws('Apache-2.0 with some files still MIT while the project finishes relicensing'), 'permissively licensed, with some files still MIT while the project finishes relicensing'],
  ],
  'flow/typed-wires': [
    [ws('(Apache-2.0, pure Go)'), '(permissively licensed, pure Go)'],
  ],
  'releases/flow-2-3-0': [
    [ws('v6 (Apache-2.0)'), 'v6 (permissively licensed)'],
  ],
  'products': [
    [ws('HotLoop core is four products, one codebase, one tag. Every core release ships all four in lockstep,'),
      'HotLoop is eight products for the plant floor: four that grow with a site (IoT, Edge, Gateway, and Relay), plus Flow for wiring, Cascade for workflows, HotLoop for CODESYS for the PLC\'s own screen, and Transmitter for putting a PLC\'s values on the wire.\n\nThey ship on five release lines. **HotLoop core** is IoT, Edge, Gateway, and Relay: four products, one codebase, one tag. Every core release ships all four in lockstep,'],
    [ws("PLC on your bench. Features split them. Protocols don't."),
      "PLC on your bench. Features split them. Protocols don't.\n\n**Flow**, **Cascade**, **HotLoop for CODESYS**, and **Transmitter** are their own lines with their own versions, so a Flow release never moves the core, and the other way around. Everything below the table is about the core. Here is where each of the eight starts:\n\n"
      + '| Product | Release line | Docs | Install | Release notes | Roadmap |\n|---|---|---|---|---|---|\n'
      + [['IoT', 'HotLoop core', 'iot/overview', 'iot/install', 'releases/#hotloop-core', 'roadmap'],
         ['Edge', 'HotLoop core', 'edge/overview', 'edge/install', 'releases/#hotloop-core', 'roadmap'],
         ['Gateway', 'HotLoop core', 'gateway/overview', 'gateway/install', 'releases/#hotloop-core', 'roadmap'],
         ['Relay', 'HotLoop core', 'relay/overview', 'relay/install', 'releases/#hotloop-core', 'roadmap'],
         ['Flow', 'Flow', 'flow/overview', 'flow/install', 'releases/#hotloop-flow', 'flow/roadmap'],
         ['Cascade', 'Cascade', 'cascade/overview', 'cascade/running', 'releases/#hotloop-cascade', 'cascade/roadmap'],
         ['for CODESYS', 'HotLoop for CODESYS', 'codesys/overview', 'codesys/install', `releases/codesys-${CODESYS.version.replace(/\./g, '-')}`, 'codesys/roadmap'],
         ['Transmitter', 'Transmitter', 'transmitter/overview', 'transmitter/install', 'releases/transmitter-1-4-0', 'transmitter/roadmap']]
        .map(([n, l, d, i, r, m]) => `| **HotLoop ${n}** | ${l} | <a href="/${d}/">Docs</a> | <a href="/${i}/">Install</a> | <a href="/${r}${r.includes('#') ? '' : '/'}">Notes</a> | <a href="/${m}/">Roadmap</a> |`).join('\n')
      + '\n\nThe table that follows compares the four core products.'],
  ],
  'cascade/overview': [
  ],
});
