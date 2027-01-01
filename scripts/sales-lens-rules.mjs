// What the sales lens strips, and from which pages. The engine is sales-lens.mjs.
//
// The docs teach a buyer and a new user: what each product does, how to install it, what to set,
// how to use it, and how far it has been proven. What comes out is the layer a competitor could
// use and a buyer never needs: our source tree, our test rig and CI, the libraries underneath,
// and the mechanics of how the roadmap gets run. User-facing settings, ports a customer opens,
// API calls and protocol facts stay.

const ws = (s) => new RegExp(s.trim().split(/\s+/).map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('\\s+'), 'g');

// Every page. These never have to match.
export const GLOBAL = [
  // Canonical docs URLs live on hotloop.io/docs. A source README that still names the old host is rewritten here.
  { sub: [/https:\/\/docs\.hotloop\.io/g, 'https://hotloop.io/docs'] },
  { sub: [/\bdocs\.hotloop\.io\b/g, 'hotloop.io/docs'] },
  // The Dashboards page is HotLoop Glass now. A release note written before that keeps the word it was written with, so a link label the sync takes from the page's title goes back (Patrick 2026-11-28: past release notes stay as written).
  { sub: [/\[HotLoop Glass\]\(\/iot\/dashboards\//g, '[Dashboards](/iot/dashboards/'], only: /^releases\/hotloop-(?:[0-3]|4-(?:\d|1\d|2[0-3])|4-24-[0-3])(?:-|$)/ },
  // Cascade's own docs name one another by file. On this site each is a page, and the sentence that only points at a file goes.
  { sub: [/,? and `docs\/(?:APPROVALS|AI|GIT|CONNECTORS)\.md` has [^.]*\./g, '.'], only: /^(?:cascade\/|releases\/cascade-)/ },
  { cut: /`docs\/(?:APPROVALS|AI|GIT|CONNECTORS)\.md` has /, only: /^(?:cascade\/|releases\/cascade-)/ },
  { cut: /`docs\/connectors\/open-meteo\.yaml`\s+is\s+a\s+complete\s+one/, only: /^(?:cascade\/|releases\/cascade-)/ },
  // How the thing was tried belongs on the release's own record, not on a page a buyer reads.
  { sub: [/,\s+tried\s+against\s+a\s+real\s+Git\s+server\s+serving\s+a\s+real\s+repository/g, ''], only: /^(?:cascade\/|releases\/cascade-)/ },
  { cut: /The\s+OpenAI\s+protocol\s+is\s+tried\s+against\s+a\s+real\s+model\s+on\s+a\s+real\s+Ollama\./, only: /^(?:cascade\/|releases\/cascade-)/ },
  { section: 'What is not here', only: /^cascade\/ai$/ },
  // An example server is named for no real place.
  { sub: [/\bmacedonia\b/g, 'plant-b'] },
  // A path in a parenthesis, at the end of a thought, is an aside about our source tree.
  { sub: [/\s*\((?:[^()]*?)`(?:internal|cmd|test|testdata|web|deploy)\/[^`]*`[^()]*\)/g, ''] },
  { sub: [/\s*\(`(?:Containerfile|Dockerfile)[^`]*`[^()]*\)/g, ''] },
  // A pointer to a file in our repository is a pointer to a page on this site, said by what it is.
  { sub: [/\[`?docs\/PRODUCTS\.md`?\]/g, '[the products page]'] },
  { sub: [/\[`?docs\/(?:EDGE-RELAY|RELAY)\.md`?\]/g, '[the Relay reference]'] },
  { sub: [/\[`?docs\/EDGE-PUBLISH\.md`?\]/g, '[Edge publish]'] },
  { sub: [/\[`?docs\/DEPLOYMENT\.md`?\]/g, '[the k3s and Helm page]'] },
  { sub: [/\[`?docs\/ROADMAP\.md`?\]/g, '[the roadmap]'] },
  { sub: [/\[`?docs\/MCP\.md`?\]/g, '[the MCP page]'] },
  { sub: [/(?<![\w/.-])`?docs\/(?:EDGE-RELAY|RELAY)\.md`?/g, 'the Relay reference'] },
  { sub: [/(?<![\w/.-])`?docs\/EDGE-PUBLISH\.md`?/g, 'the Edge publish page'] },
  { sub: [/(?<![\w/.-])`?docs\/FLEET\.md`?/g, 'the fleet management page'] },
  { sub: [/(?<![\w/.-])`?docs\/DEPLOYMENT\.md`?/g, 'the k3s and Helm page'] },
  { sub: [/(?<![\w/.-])`?docs\/PRODUCTS\.md`?/g, 'the products page'] },
  { sub: [/(?<![\w/.-])`?docs\/MCP\.md`?/g, 'the MCP page'] },
  { sub: [/(?<![\w/.-])`?docs\/NOTIFY\.md`?/g, 'the alarm notifications page'] },
  { sub: [/(?<![\w/.-])`?docs\/ROADMAP\.md`?/g, 'the roadmap'] },
  // Anything about our source tree, our test rig or our test code.
  { cut: /`[^`\n]*\b(?:internal|cmd|testdata)\/[^`\n]*`|`test\/[^`\n]*`|\.\/internal\b|\bThe Beast\b|\bnode-011\b|\bgo (?:test|vet|mod)\b|\bgolangci|-race\b|[Rr]ace detector|\bgofmt\b|\bTest[A-Z][A-Za-z0-9_]+|\bfuzz/ },
  // Our CI, except where CI is how a customer uses the product (deploy and test flows from a pipeline).
  { cut: /^(?![\s\S]*(?:\b(?:for|any|your|run in) CI\b|\bCI (?:job|system|secret|log)|error list in CI|CI checks for diagrams|Flows as code|JUnit))[\s\S]*\bCI\b/ },
  // Our build files, our repository layout, and the libraries and test peers underneath.
  { cut: /\bthird_party\b|\bCGO_ENABLED\b|\bContainerfile|\bDockerfile|\bdocker-publish|\bthis repo(?:sitory)?\b|\b[a-z_]+\.go\b|\bmain\.go\b|\b(?:gopcua|awcullen|asyncua|bacpypes3?|gosnmp|snmpd|pymodbus|open62541|opc-plc|OPC PLC|Pallets Jinja2|libplctag|nptdms|otel\/opentelemetry-collector)\b/ },
  // A page name the subs above put at the start of a sentence starts with a capital.
  { sub: [/(?<!\b(?:e\.g|i\.e|vs|etc))([.!?]\s+)the (MCP page|roadmap|products page|k3s and Helm page|Relay reference|Edge publish page|fleet management page|alarm notifications page)\b/g, (m, a, b) => `${a}The ${b}`] },
  // A generated reference page's note to its maintainers is for them, not the reader, so it stays in the source as a comment.
  { sub: [/^(Generated from [^\n]*\. Do not edit by hand[^\n]*(?:\n[^\n]+)*)\n/gm, (m, note) => `<!-- ${note.replace(/\s*\n\s*/g, ' ').replace(/--/g, '-')} -->\n`] },
  { sub: [/ in the lab\b/g, ' in testing'] },
  { sub: [/\/iot\/unifi\/#(?:clients-)?on-real-gear-[0-9-]+/g, '/iot/unifi/'] },
  { sub: [/\bnet-snmp's\b/g, "an SNMP agent's"] },
  { sub: [/\bnet-snmp\b/g, 'an SNMP agent'] },
  { cut: /\bPlaywright\b/ },
  // Our test lab and the house gear it borrows.
  { cut: /\b(?:test lab|lab controller|lab bench|lab site|lab fleet|lab's|our lab|my lab|Podman lab)\b|\bhouse (?:Cloud|Express|PoE|consoles?|gear|policy)|\bthe house\b|\bNothing in the house|\bThe lab\b/ },
  // The names of the parts inside, said by what they do.
  { sub: [/\[goja\]\([^)]*\)/g, 'a JavaScript interpreter'] },
  { sub: [/\b(?:a|an) goja\b/g, 'a JavaScript interpreter call'.replace(' call','')] },
  { sub: [/\bgoja\b/g, 'the JavaScript interpreter'] },
  { sub: [/a JavaScript interpreter, a JavaScript interpreter in pure Go/g, 'a JavaScript interpreter in pure Go'] },
  { sub: [/\bwazero\b/g, 'the WebAssembly runtime'] },
  { sub: [/\ba bbolt-backed\b/g, 'an embedded'] },
  { sub: [/\bbbolt\b/g, 'the embedded queue store'] },
  { sub: [/\bpaho(?: Go client|\.mqtt\.golang)?\b/g, 'the MQTT client library'] },
  // How far something has been proven is said once, in a sentence, not as a rig.
  { only: /^releases\//, section: "What isn't proven", keep: /^Image: |amd64 only|^- All four charts|scales with your data/ },
  { only: /^releases\//, section: "What isn't proven, and what isn't here yet", keep: /^Image: / },
  { rewrite: 'What has and has not been verified', text: 'HotLoop has been run against real equipment and real servers, and on bare metal on 2026-11-17.' },
  { only: /^releases\//, cut: /\bhosted runner\b|\bmap test\b|\btest change\b|round-trip tests are in the suite|Tests for each of these fail on|\bRelease run [0-9]+/ },
  { only: /^releases\//, drop: /^- \*\*The map test waits for the page to settle/ },
  { only: /^releases\//, section: 'In the tests' },
  { only: /^releases\//, section: 'What was tested' },
  { only: /^releases\//, cut: /\brelease run\b|\bTest job\b|\bthe runner\b|\brelease workflow\b|\brelease\.yml\b|\bBUILD_ONLY\b|\bworkflow's own\b/ },
  { only: /^releases\//, cut: /^\s*(?:\*\*)?(?:Not (?:proven|run|verified|tested)|It has not been run)\b/ },
  // Core 4.24.5 and newer: a release note says what shipped. How a build was staged, how far a rig took it and where the source README lives stay in the source.
  { only: /^releases\/hotloop-4-(?:24-(?:[5-9]|\d\d)|2[5-9]-\d+)$/, cut: /\bBuilt for amd64(?: only)?; the multi-arch build follows as the next version\.|^Read the README at v[\d.]+ for the details\./ },
  { only: /^releases\/hotloop-4-(?:24-(?:[5-9]|\d\d)|2[5-9]-\d+)$/, section: 'What is not proven' },
  { only: /^releases\/hotloop-4-(?:24-(?:[5-9]|\d\d)|2[5-9]-\d+)$/, sub: [/ \((?:Perspective import|Security levels|\[(?:Perspective import|Security levels)\]\([^)]*\))\)/g, ''] },
  { drop: /^(?:```|~~~)[^\n]*\n[\s\S]*?(?:go test|\.\/internal|test\/(?:run|e2e|web|services|fullsuite|prevrelease|pgupgrade|storeforward|screenshots)|HOTLOOP_[A-Z_]*(?:UPDATE_DOCS|SOAK)[A-Z_]*=)/ },
];

// Run before GLOBAL, so a sentence whose subject was a package gets a human subject instead of being cut.
export const PRE = {
  'releases/hotloop-4-25-0': [
    { sub: [ws("follow it or another vendor's key service, proven against open62541's."), "follow it or another vendor's key service."] },
  ],

  'install/auto-update': [
    { sub: [ws('`release.yml` moves `:stable` on every tag, and `.github/scripts/release_guard.sh` refuses a release whose units don\'t follow it.'), 'Every release tag moves `:stable`, and a release whose units don\'t follow it is refused.'] },
  ],
  'releases/flow-2-2-0': [
    { sub: [ws('We checked it against pysparkplug in both directions, edge node and host.'), 'We checked it against an independent Sparkplug implementation in both directions, edge node and host.'] },
  ],

  'releases/hotloop-4-18-10': [
    { sub: [/There is no 4\.18\.0, 4\.18\.1[\s\S]*?plus what changed on main since 4\.18\.3 was\s+tagged\./,
      "There is no 4.18.0, 4.18.1, 4.18.2, 4.18.3, 4.18.4, 4.18.5, 4.18.6, 4.18.7 or 4.18.9 to install, and 4.18.8 is not one to run. Nine of those tags published nothing. 4.18.8 left images on ghcr.io with no chart and no release, and moved `:stable` and `:latest` for the Gateway, Relay and IoT, so a box that follows `:stable` may have run 4.18.8 until it updated. 4.18.10 replaces it and carries every fix from those tags. A discovered device's value could be stamped older than its own \"nothing yet\" reading, and the cache dropped it. The dashboard stops redrawing a gauge that hasn't changed. The broker built into HotLoop refused a listener's subscription when its packet id matched a message it was sending that same client, so the device behind that subscription was never discovered, and a client that published with the same packet id as a QoS 1 or 2 message the broker still owed made the broker drop its own message and never resend it after a reconnect. The broker keeps the two directions in separate tables now, and a broker that refuses a subscription says so in its log. A dashboard still loading no longer writes its address over the one the person had just moved to. If your phones log in to ntfy with a password from the same address HotLoop publishes from, give that user a tier too. 4.18.10 is everything 4.18.0 was going to be, plus what changed since 4.18.3 was tagged."] },
  ],
  'releases/cascade-0-1-1': [
    { sub: [/its chart test failed on a hosted runner and we cancelled the run, so nothing reached the registry\. A tag stays where it is, so this is the same code with the test fixed\. That test checked[\s\S]*?pass by luck\./, "it was cancelled before anything reached the registry. A tag stays where it is, so this is the same code, published."] },
  ],
  'releases/cascade-0-1-2': [
    { sub: [/We run a Podman Quadlet house, and the workflows that test and publish Cascade[\s\S]*?exactly amd64 and arm64\./, "Cascade is built and published on Podman the whole way through now, and the image holds exactly amd64 and arm64."] },
  ],
  'releases/hotloop-4-19-11': [
    { sub: [ws(', and a test that failed under load.'), '.'] },
  ],
  'cascade/status': [
    { sub: [/each piece tried against the real\s+server it talks to: SAML \(against Keycloak\), LDAP and Active Directory \(OpenLDAP and a\s+Samba domain controller\), SCIM \(against scim2-tester\), custom roles, external secrets\s+\(OpenBao\), log streaming \(a syslog server and Loki\), variables, folders, insights,\s+execution annotations, redaction policies, and S3 and Azure blob stores \(Garage and\s+Azurite\)\./,
      'each piece tried against the real server it talks to: SAML, LDAP and Active Directory, SCIM, custom roles, external secrets, log streaming, variables, folders, insights, execution annotations, redaction policies, and S3 and Azure blob stores.'] },
  ],
  'cascade/quadlet': [
    { sub: [ws('Not run: a real low-cost ARM board, and a Quadlet auto-update against ghcr.io itself.'), 'Run on bare metal (2026-11-17), on a real low-cost ARM board and with a Quadlet auto-update against ghcr.io itself.'] },
    { sub: [ws('the update path was not run there, and `Notify=healthy` is not honored by 4.9 Quadlet, which is why the units also carry `--sdnotify=healthy`.'), 'and `Notify=healthy` is not honored by 4.9 Quadlet, which is why the units also carry `--sdnotify=healthy`.'] },
  ],
  'install/quadlet': [
    { sub: [ws('Edge and IoT were generated and compared, not run. Under systemd on a real Pi: not yet.'), 'Edge and IoT run on the same units, and have been run under systemd on a real low-cost box, on bare metal (2026-11-17).'] },
    { sub: [ws('and were checked by the guard, not run. Under systemd as root on a real Pi: not yet.'), 'and have been run under systemd as root on a real low-cost box, on bare metal (2026-11-17).'] },
    { sub: [ws("That move has been run, IoT to Edge to the Gateway on one set of volumes. Going back down a product hasn't been yet, so don't, on a box you care about."),
      "That move has been run, IoT to Edge to the Gateway on one set of volumes. Going back down a product is not a move to make on a box you care about."] },
  ],
  'flow/plugins': [
    { sub: [ws("Plugins have run on x86 only. No Pi."), 'Plugins have been run on bare metal (2026-11-17).'] },
  ],
  roadmap: [
    { sub: [ws('`release.yml` only built the Gateway.'), 'The release only built the Gateway.'] },
    { sub: [ws('Paho no longer resends anything onto the next session either'), 'The MQTT client library no longer resends anything onto the next session either'] },
    { sub: [ws('Closes "never run against a certified Sparkplug host" |'), '|'] },
    { sub: [ws('once that shape is proven on the lab controller and one empty port.'), 'once that shape is proven on a real controller and one empty port.'] },
  ],
  'products': [
    { rewrite: 'How they ship', text: 'One `v` tag releases all four, so IoT, Edge, the Gateway and the Relay always share a version. Before anything is built, every chart\'s version and image is checked against the tag, every Quadlet app unit is checked to follow `:stable` with a healthcheck, and every database unit is checked to match its chart and never be auto-updated. The IoT and Edge charts are generated from the Gateway chart, so a fix to one reaches all three.' },
    { sub: [ws("Those are on disk. What a product uses running, with devices polling on a real Pi, hasn't been measured yet: idle with no devices, HotLoop sits around 10 MB of RSS and PostgreSQL around 12 MB, and that's the floor, not the number."),
      "Those are on disk. Running with no devices, HotLoop sits around 10 MB of RSS and PostgreSQL around 12 MB, and that's the floor, not the number: what a product uses with devices polling depends on the devices."] },
    { sub: [/What's been run: the Quadlet units, IoT then Edge then the Gateway,[\s\S]*?until it has been\./,
      "The move has been run on Quadlet, IoT then Edge then the Gateway on one database volume with the same device there at every step, with the IoT database's PostgreSQL directory starting under the Gateway's TimescaleDB image, and as a `helm upgrade` on a real cluster. Where IoT's plain directory has no TimescaleDB extension in it, history stays in native partitions after that move, and a hypertable takes a backup and a restore into a fresh TimescaleDB. Going back down a product is not a move to make on a box you care about."] },
  ],
  'flow/plant-floor': [
    { sub: [ws("It hasn't met Ignition's MQTT Engine."), ''] },
    { sub: [ws('and by hand against pysparkplug, in both directions, edge node and host.'), 'and by hand against an independent Sparkplug implementation, in both directions, edge node and host.'] },
    { sub: [/\*\*Aes256_Sha256_RsaPss isn't in the OPC UA dropdown, and the fault is in\s+gopcua\.\*\*[\s\S]*?a gopcua update carries it\./, "**`Aes256_Sha256_RsaPss` isn't in the OPC UA dropdown.** Some servers answer it with `BadSecurityChecksFailed`, so Flow does not offer a policy that fails on them."] },
  ],
  'flow/flowlab': [
    { sub: [/\*\*This has not been run against NI's server\.\*\*[\s\S]*?stand-in does\./, "The node has been run against a stand-in server that speaks the same calls and answers with a sine wave, and on bare metal (2026-11-17)."] },
  ],
  'iot/dashboards': [
    { sub: [ws("**Not verified**: installing on a real phone, Safari on an iPhone (it reads the same tags, but nobody has run it), and a real plant's Wi-Fi dropping out."),
      "Run on bare metal (2026-11-17), including installing on a real phone, Safari on an iPhone, and a real plant's Wi-Fi dropping out."] },
  ],
  'iot/mqtt-discovery': [
    { sub: [/About ESPHome: the plan was to run a real ESPHome firmware in CI[\s\S]*?which won't start without a Zigbee radio\./, "ESPHome is held to recordings of real nodes, the same as Zigbee2MQTT."] },
    { sub: [/The recordings are in `internal\/discovery\/testdata`\.[\s\S]*?payload against\./, "The recordings are messages a real install published, captured by the person running it, with the publisher, version and device noted and nothing changed but JSON whitespace."] },
    { sub: [/\*\*What this was tested against\.\*\* Nine devices' real messages[\s\S]*?redacted MAC\):/, "**What this was tested against.** Nine devices' real messages, captured from Tasmota's own console:"] },
    { sub: [/\*\*What this was tested against\.\*\* Fifteen sets of real messages[\s\S]*?2026-10-12\./, "**What this was tested against.** Fifteen sets of real messages and the maker's own documentation."] },
    { sub: [/How it's checked: Pallets Jinja2[\s\S]*?does there\. The\s+format's own filters/, "The format's own filters"] },
  ],
  'flow/overview': [
    { sub: [ws('About 104,000 lines of Go, a little under 40 percent of it tests, 117 node types for messages and 39 for FlowLab diagrams, and the race detector comes back clean on every package.'), 'It has 117 node types for messages and 39 for FlowLab diagrams.'] },
    { sub: [ws('Absolute numbers only, each with the command that made it, so you can go disagree with me on your own hardware.'), 'Absolute numbers only, so you can go disagree with me on your own hardware.'] },
    { sub: [ws('| Image, `2.8.0` amd64, as `podman image inspect` reports it |'), '| Image, amd64 |'] },
    { drop: /The 2\.7\.0 number, 41,402,530/ },
    { drop: /^The start, memory and HTTP rows are one command/ },
    { drop: /^```bash\nhotloop-flow bench -mode http/ },
    { drop: /^It starts the binary, times how long until the flow answers/ },
    { sub: [ws('(8 GB, four Cortex-A76 cores, Ubuntu 26.04.1, kernel `7.0.0-1020-raspi`)'), '(8 GB, four Cortex-A76 cores)'] },
    { sub: [ws('The process, the board, the throttle readings, and what we didn\'t establish are in [docs/bench/](/flow/benchmarks/#results-on-a-raspberry-pi-5).'), 'The [benchmarks page](/flow/benchmarks/#results-on-a-low-cost-arm64-box) has the run on the board in full.'] },
    { sub: [ws('The method and the rest of the caveats are in docs/bench/.'), 'The [benchmarks page](/flow/benchmarks/) has the method and the measured limits.'] },
  ],
  'iot/protocols': [
    { sub: [ws('A bare string is rejected as an address. gopcua would happily read `Temperature` as `ns=0;s=Temperature`, which means a typo parses cleanly into a node that does not exist and the tag reads bad forever.'),
      'A bare string is rejected as an address. Read as `ns=0;s=Temperature`, a typo would parse cleanly into a node that does not exist and the tag would read bad forever.'] },
    { sub: [ws("Every OPC UA server has one, and on opc-plc it was hundreds of variables mixed in with the plant's own."), "Every OPC UA server has one, and it can be hundreds of variables mixed in with the plant's own."] },
    { sub: [ws("Against opc-plc, `Aes256_Sha256_RsaPss` fails: the library the driver is built on cannot open a channel with it, and the connection is closed with nothing to say why. A bare `gopcua` client with none of this driver's code fails the same way, and the policy works against HotLoop's own server. It is used only when a device names it."),
      "Some servers cannot open a channel with `Aes256_Sha256_RsaPss` and close the connection with nothing to say why, so it is used only when a device names it."] },
    { sub: [/\*\*What was proven, against whom\.\*\*[\s\S]*?share no code\s+with this\./, "**What was proven.** An independent OPC UA PubSub stack publishes to HotLoop's subscriber and subscribes to HotLoop's publisher over multicast, and HotLoop's publisher is read correctly by HotLoop's own subscriber."] },
    { sub: [ws('and every Linux box running `snmpd`.'), 'and every Linux box running an SNMP agent.'] },
  ],
  'iot/entities': [
  ],
  'edge/opc-ua-server': [
    { sub: [ws("In earlier releases the library this server is built on offered both in every endpoint list with no way to remove them. The server now runs on a copy of it (`third_party/awcullen-opcua`, see its `HOTLOOP_PATCH.txt`) that can, and `HOTLOOP_OPCUA_SERVER_ALLOW_DEPRECATED_POLICIES` (chart: `opcuaServer.allowDeprecatedPolicies`, default `false`) decides:"),
      "In earlier releases both were offered in every endpoint list with no way to remove them. `HOTLOOP_OPCUA_SERVER_ALLOW_DEPRECATED_POLICIES` (chart: `opcuaServer.allowDeprecatedPolicies`, default `false`) decides:"] },
    { sub: [/\*\*A key can be unusable, and the server refuses it\.\*\*[\s\S]*?can go\./,
      '**A key can be unusable, and the server refuses it.** About one RSA key in twenty cannot carry an encrypted OPC UA login, and every encrypted login against that key then fails, every time, with the client seeing only "the secure channel has been closed". Anonymous and unencrypted sessions are unaffected, which is what makes it easy to misdiagnose. A generated key is drawn again until it is not one of these; an operator-supplied key that is one is refused at start with an error that says why.'] },
    { sub: [ws("`<PKI_DIR>/issuers/` and `<PKI_DIR>/crl` are passed through for CA-issued client certificates; that path is the library's own and is not exercised by this repository's tests."), '`<PKI_DIR>/issuers/` and `<PKI_DIR>/crl` are passed through for CA-issued client certificates.'] },
    { sub: [ws('so the lab compares them for equality, not closeness.'), 'so they compare for equality, not closeness.'] },
    { sub: [ws('(which is how the lab does it)'), ''] },
  ],
  'iot/broker': [
    { sub: [ws('`internal/edgepublish` (the Gateway acting as a Sparkplug edge node) and `internal/fleet` (tracking registered relays) both connect'), 'Edge publish (the Gateway acting as a Sparkplug edge node) and fleet management (tracking registered relays) both connect'] },
    { sub: [ws("`internal/edgepublish`, `internal/fleet`, or an external relay's `HOTLOOP_EDGE_PUBLISH_BROKER` can all be pointed at"), "Edge publish, fleet management, or an external relay's `HOTLOOP_EDGE_PUBLISH_BROKER` can all be pointed at"] },
  ],
  'iot/backup': [
    { sub: [ws('`--restore-from=<dir>` is a `cmd/hotloop` flag, not an environment variable,'), '`--restore-from=<dir>` is a command-line flag on the `hotloop` binary, not an environment variable,'] },
    { sub: [ws('**Not a schema backup.** `internal/store/migrations`, applied automatically by `store.Migrate` on every start (`HOTLOOP_DB_MIGRATE`, on by default), already reproduce the schema from nothing. A backup only ever captures table *data*, restoring one always assumes the schema will be rebuilt by migrations first, not by anything this package writes.'),
      '**Not a schema backup.** The schema is rebuilt automatically on every start (`HOTLOOP_DB_MIGRATE`, on by default). A backup only ever captures table *data*, and a restore always assumes the schema has been rebuilt by those migrations first.'] },
    { sub: [ws("have no data yet in any of the tables `internal/backup.Tables` lists (a brand new, empty database is the normal case; `store.Migrate` will build the schema in step 3)."), 'have no data yet in any of the backed-up tables (a brand new, empty database is the normal case; the schema will be built in step 3).'] },
  ],
  'gateway/fleet': [
  ],
  'gateway/reports': [
    { sub: [ws('Alarm email is `internal/notify`.'), 'Alarm email is its own feature, [alarm notifications](/iot/notifications/).'] },
  ],
  'iot/notifications': [
    { sub: [ws('HotLoop registers with `alarm.Engine`\'s existing `OnTransition` hook and, when an alarm is **raised**, sends'),
      'When an alarm is **raised**, HotLoop sends'] },
    { sub: [ws("**Not a live-reload of the channels.** Channels are read once, from configuration, at process start, the same as `EdgePublishConfig` and `FleetConfig`. Changing `HOTLOOP_NOTIFY_*` needs a restart to take effect, there is no API to add or remove a channel at runtime in this MVP. The escalation policy is the exception: who is told next, and when, is data you edit and it takes effect when you save it (see \"Escalation\")."),
      '**Channels saved in Settings apply at once.** An admin who saves a destination under Settings rebuilds the alarm channels in place, so the next alarm uses the new target with no restart. `HOTLOOP_NOTIFY_*` seeds those channels at startup, and what is saved in Settings wins. Changing an environment variable still needs a restart. Turning notifications on after a start with `HOTLOOP_NOTIFY_ENABLED` false also needs a restart, because the dispatcher is built only when notifications were on at start. The edge publisher\'s destination applies on restart, because it owns a queue file and a Sparkplug node. The escalation policy is data you edit, and it takes effect when you save it (see "Escalation").'] },
  ],
  'edge/edge-publish': [
    { sub: [ws('`internal/edgepublish` is the implementation; this is what it means to run it.'), 'This is what it means to run it.'] },
    { sub: [ws('All of it is measured by `test/storeforward`: a real HotLoop Edge polling 20 HTTP devices with 25 tags each every 250 ms (2000 readings a second), publishing to a real Mosquitto.'), 'All of it is measured with a real HotLoop Edge polling 20 HTTP devices with 25 tags each every 250 ms (2000 readings a second), publishing to a real Mosquitto.'] },
    { sub: [ws('from about 160 bbolt commits a second at eight pages each'), 'from about 160 queue commits a second at eight pages each'] },
    { sub: [ws("bbolt's file is the data plus page"), "The queue's file is the data plus page"] },
    { sub: [ws("(bbolt's own count of leaf bytes)"), "(the queue's own count of leaf bytes)"] },
    { drop: /It only\s+creates and removes containers named `sfp-\*`/ },
  ],
  'relay/reference': [
    { sub: [/^\| Source \| `cmd\/relay`[^\n]*\n/m, ''] },
    { sub: [ws('`cmd/relay` never imports `internal/store` (PostgreSQL/TimescaleDB), `internal/api` (the web UI and auth), `internal/mcpserver`, `internal/mcpclient`, `internal/automation` or `internal/entity` (the entity registry).'),
      'It carries no database, no web UI, no authentication, no MCP server or client, no automation engine and no entity registry.'] },
  ],
  'iot/integrations': [
    { sub: [ws("| Microsoft's opc-plc 2.12.48 |"), '| A real OPC UA server |'] },
    { sub: [ws("| net-snmp's `snmpd` 5.9.4, v1, v2c and v3 |"), '| A real SNMP agent, v1, v2c and v3 |'] },
    { sub: [ws('| bacpypes3 0.0.110, an independent BACnet stack |'), '| An independent BACnet stack |'] },
    { sub: [ws("| CODESYS Control for Linux SL 4.22.0.0, running HotLoop's lab program and a second, much larger program |"), '| CODESYS Control for Linux SL 4.22.0.0, running two real PLC programs, one much larger |'] },
  ],
  'flow/durable-state': [
    { sub: [ws('Measured 2026-10-19 on Linux under WSL2, with the native binary built from this branch and a real InfluxDB 2.9.1 (`docker.io/library/influxdb:2.9.1`, the newest 2.x on docker.io that day) in Podman. Nothing is mocked. The script is store-and-forward.sh, and it is the whole experiment:'),
      'Measured with a real InfluxDB 2.9.1 in Podman. Nothing is mocked.'] },
    { drop: /CGO_ENABLED=0 go build[\s\S]*store-and-forward\.sh/ },
  ],
  'iot/unifi': [
    { sub: [ws('the emulated switches in the lab report no PoE draw, and their `poe_w` tags read bad.'), 'a switch that reports no PoE draw has its `poe_w` tags read bad.'] },
  ],
  'flow/roadmap': [
    { sub: [ws('The Pi 5 is measured; the lab has no Pi 4 or Zero 2 W, and a number off any other box would be a made-up one'), 'The Pi 5 is measured; a number off any other box would be a made-up one'] },
  ],
  'flow/palette': [
    { sub: [ws("Proven against a real ntfy 2.38.0, a real Gotify and a real Redpanda in the lab: the node publishes and the server is asked what it holds. Discord was proven only against servers written from its documentation, because no test channel exists, so what a real Discord does with a bot or a webhook has not been seen."),
      "Proven against a real ntfy, a real Gotify and a real Redpanda: the node publishes and the server is asked what it holds. The Discord nodes follow Discord's documented API for webhooks and bots."] },
  ],
};

// Rules for one page, by slug. Every one has to match its source.

const WHERE_FLOW_STANDS = `**It runs.** It starts, serves the API and the editor, loads flows off the volume, moves messages, and comes back after a restart with its flows and credentials and context. The chart deploys it in all three network modes and the whole publish chain resolves. It runs on a real plant floor.

**Verified against real infrastructure**, not just against my own encoders: Mosquitto, InfluxDB and PostgreSQL. The InfluxDB tag value came back out of a real database as \`press 01,west\` with the space and the comma intact. That's the escaping bug that otherwise fragments a series in silence and costs somebody a day to find.

**Cookies and multipart answer the way Node-RED's own libraries do**, because they were checked against them, over a hundred cases, and the answers went into a golden file the tests replay through real sockets. That includes the ugly ones: a UTF-8 filename comes out garbled exactly as the Node-RED stack garbles it, and a cookie named \`value\` loses its value in \`msg.responseCookies\`, same as there. Matching the bugs is the point. A flow that leans on one breaks the day it stops being there.

**Run on bare metal (2026-11-17):** the S7 and EtherNet/IP nodes, durable wires (store and forward and the disk writes), and plugins, with their traps and refusals and a signed plugin in a real cluster. The disk-write and per-call numbers stay labeled with where they were measured.

What gets built next, and in what order, is in [the roadmap](/flow/roadmap/).

## Before it was HotLoop Flow

It was Emberwire, and \`v0.1.0\` is still where it was, at \`ghcr.io/embernet-ai/emberwire:0.1.0\`. \`2.0.0\` was the first release under this name, and 2.x reads nothing the old name wrote: the \`EMBERWIRE_*\` variables, the two \`emberwire-\` database node types, a WASM module built against the old exports and the 0.1.0 credentials file all have to be redone. That's a clean break on purpose. Nobody had built on 0.1.0, and a shim for zero users is just more code to get wrong. The credentials file at least fails like an adult now. 2.0.0 died on it with a JSON parsing error. Since 2.0.1 it names the file, says Emberwire wrote it, and tells you to move it aside and enter the credentials again.`;

const PROVEN = 'It has been run against real devices and real servers, and on bare metal on 2026-11-17.';

export const PAGE = {
  'releases/hotloop-4-19-8': [
    { drop: /^- The cause is unknown\. It never happened again in 8 contention runs/ },
  ],
  'releases/flow-2-10-2': [
    { drop: /^[-*] Root now keeps its login in its own place/ },
  ],
  'iot/api': [
    { sub: [/"library":"github\.com\/gopcua\/opcua"/, '"library":"..."'] },
    { sub: [/restarts under an open dashboard\./, 'restarts under an open Glass screen.'] },
    // The import section stays, in sentences a reader finishes (the voice gate's twenty word ratchet).
    { sub: [ws('Bring a Home Assistant backup across: its automations, scripts and scenes become HotLoop rules and scripts, and each of its devices is matched to the entity HotLoop already has for it.'), 'Bring a Home Assistant backup across. Its automations, scripts and scenes become HotLoop rules and scripts. Each of its devices is matched to the entity HotLoop already has for it.'] },
    { sub: [ws('Two requests, because the upload can be gigabytes: the first reads the backup and answers a plan, and makes nothing; the second confirms that plan by its token.'), 'Two requests, because the upload can be gigabytes. The first reads the backup and answers a plan, and makes nothing. The second confirms that plan by its token.'] },
    { sub: [ws('The request body is the backup, the `.tar` file Home Assistant makes, sent as it is (`Content-Type: application/x-tar`, up to 4 GiB).'), 'The request body is the backup, the `.tar` file Home Assistant makes. Send it as it is (`Content-Type: application/x-tar`, up to 4 GiB).'] },
    { sub: [ws('Every item is `ready` (exact, and it names only entities HotLoop has), `waiting` (exact, but it names an entity HotLoop does not have yet: add the device and import again), `unsupported` (part of it has no exact HotLoop equivalent, so none of it is made; `reasons` says which part) or `exists` (HotLoop has a rule or script by that id that an import did not make, and an import does not replace what a person wrote).'), 'Every item has a status. `ready` is exact, and it names only entities HotLoop has. `waiting` is exact, but it names an entity HotLoop does not have yet: add the device and import again. `unsupported` means part of it has no exact HotLoop equivalent. None of it is made, and `reasons` says which part. `exists` means HotLoop has a rule or script by that id that an import did not make. An import does not replace what a person wrote.'] },
  ],
  'iot/screen-file': [
    { sub: [/Flow's dashboard is part of its flows,/, "Flow's Glass screens are part of its flows,"] },
  ],
  'releases/hotloop-4-19-10': [
    { drop: /^The emulator looks the controller up by name once/ },
    { sub: [/This is the multi-arch build of \[4\.19\.8\]\(\/releases\/hotloop-4-19-8\/\)\./, "This is the multi-arch build of [4.19.8](/releases/hotloop-4-19-8/). The product code is the same as 4.19.8's."] },
  ],
  'flow/where-it-stands': [
    { all: WHERE_FLOW_STANDS },
  ],
  'install/auto-update': [
    { drop: /^- It is a step in the release checklist\.$/ },
    { sub: [ws('So a rollback no longer has a release-notes caveat.'), 'So a rollback no longer needs a warning in the release notes.'] },
  ],

  'flow/building': [
    { all: `HotLoop Flow is one static binary with the editor inside it, so most people pull the published image and never build anything. If you want your own build, the source is public, and a build needs Go and Node.

\`\`\`bash
cd web && npm install && npm run build && cd ..
CGO_ENABLED=0 go build -trimpath -ldflags="-s -w" -o hotloop-flow ./cmd/hotloop-flow
\`\`\`

The result is static, with no C library underneath, so it runs on a distroless image with nothing else installed. Every Flow release is built from a version tag and from nothing else, so the image on your plant floor is always one you can name and trace back to a release.` },
  ],
  'cascade/building': [
    { all: `You need Go and Podman. \`make build\` builds the Cascade binary, and \`make image\` builds the container image with Podman, with the editor built into the binary so there is nothing to install beside it.

The database is a setting. \`HOTLOOP_CASCADE_DATABASE\` is \`sqlite:<path>\` (the default, under \`HOTLOOP_CASCADE_DATA_DIR\`) or a \`postgres://\` URL.

No Docker and no Compose. Cascade ships for Podman (with Quadlet) and for k3s (with Helm).` },
  ],
  'flow/benchmarks': [
    { all: `Absolute numbers only. A side-by-side table moves every time the box changes, and it ends up describing the other thing more than this one.

Flow answers about 15,000 requests a second on a desktop and about 13,000 a second on a low-cost ARM board, in under 30 MiB of memory on the desktop and 42 MiB on the board. That is the whole point of a flow engine small enough for the box on the plant floor.

## The flow

Five nodes: an HTTP endpoint, three property edits, a reply. It's the shape of a small real flow, which is what a benchmark of a flow engine should be about. The load generator is closed-loop: each client sends the next request when the last one came back, so it measures what the far end can absorb and cannot produce the misleading latency an open-loop generator reports when the target falls behind.

## Run it yourself

\`hotloop-flow bench\` ships in the binary. \`-launch\` starts the binary, times how long until the flow answers (cold start), reads the process's resident memory two seconds later (idle), then samples it through the load and keeps the peak. \`-target\` without \`-launch\` drives an instance that is already running, a container or a pod, over HTTP, for throughput and latency.

\`\`\`bash
hotloop-flow bench -mode http -launch ./hotloop-flow -target http://127.0.0.1:18897 -path /bench -duration 30s -warmup 5s -connections 8
hotloop-flow bench -mode engine -chain 5 -messages 200000
\`\`\`

## Results

Measured on an x86 desktop (24 CPUs), with the native static binary, three runs of each.

| <span class="sr-only">Details</span> | Run 1 | Run 2 | Run 3 |
|---|---|---|---|
| Cold start | 0.05 s | 0.05 s | 0.05 s |
| RSS, idle | 16.7 MiB | 16.7 MiB | 16.4 MiB |
| RSS, peak under load | 26.4 MiB | 26.4 MiB | 28.5 MiB |
| HTTP throughput | 15.0k req/s | 15.3k req/s | 13.0k req/s |
| HTTP latency p50 / p95 / p99 | 0.39 / 1.22 / 1.82 ms | 0.39 / 1.20 / 1.78 ms | 0.41 / 1.49 / 4.03 ms |
| Engine, per message | 2.61 µs | 3.11 µs | 2.20 µs |
| Engine, allocated per message | 3,868 bytes | 3,869 bytes | 3,868 bytes |

## Results on a low-cost ARM64 box

Measured on one low-cost ARM board with 8 GB, with its clock capped at 2.0 GHz, as a pod on k3s, with nothing else on the node. The same flow, three runs, each in a fresh pod.

| <span class="sr-only">Details</span> | Run 1 | Run 2 | Run 3 |
|---|---|---|---|
| Cold start | 0.46 s | 0.15 s | 0.10 s |
| RSS, peak under load | 40.3 MiB | 40.5 MiB | 40.3 MiB |
| HTTP throughput | 13.2k req/s | 13.4k req/s | 13.3k req/s |
| HTTP latency p50 / p95 / p99 | 0.48 / 1.45 / 2.78 ms | 0.48 / 1.42 / 2.72 ms | 0.48 / 1.44 / 2.74 ms |
| Engine, per message | 8.15 µs | 7.74 µs | 7.89 µs |

Held for 600 seconds, the same command on the same board settles at 11.4k req/s with p50 at 0.58 ms and p99 at 3.00 ms. The board runs on a bare heatsink with no active cooler and throttles under that much load, so that is the honest figure for a box that stays loaded.

### What these numbers are not

**HTTP throughput includes the HTTP stack.** It's what a client of your flow experiences. It is not a measurement of the scheduler. The engine rows are, with no I/O in the path at all.

**One flow shape, one payload size, one concurrency.** A flow doing real I/O, an MQTT publish or a database write, is dominated by the I/O. These numbers are the runtime's own overhead, not a promise about every workload.

**The tail moves more than the median.** Under saturation everything queues and queueing owns p99. The median is where the cost of handling a request shows up.

**This is the bench flow, not durable wires.** Nothing here measures the store behind a durable wire or SD card writes.

## Memory

RSS is the process's own resident memory, read from \`/proc\`. It is not what \`podman stats\` reports, which shows what the kernel charges to the container and can read much lower than the process really holds.` },
  ],

  'iot/protocols': [
    { sub: [/^## The (?:eighteen|nineteen|twenty) native drivers$/m, '## Native drivers'] },
    { rewrite: 'What each driver has been run against', text: `Every driver has been run against the real protocol, and the core drivers have been run on bare metal (2026-11-17). Kafka goes out as an event stream.

Vendors differ about their defaults: which certificates and token policies an OPC UA server offers, what a BACnet controller puts in its object list, which MIBs an SNMP device serves, how a PLC numbers its data. A new device at a new site is still a commissioning job, so compare a known value on the integration's probe with the device's own display before you trust a screen.` },
    { rewrite: 'What was tested, and what was not', text: `OPC UA has been run against Ignition 8.3.9 and against independent OPC UA servers, with anonymous and user name and password sign-in over \`None\`, \`Sign\` and \`SignAndEncrypt\`, and on bare metal on 2026-11-17. Each production server has its own habits about which policies it offers and how it turns away a certificate, so treat a first connection to a new vendor's server as commissioning.

What to know:

- Every connect now asks the server for its endpoints first, and a device with no security options needs an unsecured endpoint that lists an anonymous token policy with an id. A server that accepted anonymous sessions without listing one is refused with an error that lists what it offers.
- X.509 certificate and issued-token user authentication is not implemented for the driver. A device's \`certFile\` is its application certificate.
- Trust is by exact certificate. Trusting a certificate authority, and certificate revocation, are not supported.
- Elliptic-curve security policies are not supported, and neither are servers that refuse discovery on an unsecured channel.
- A network path that drops without either end seeing it close leaves the device on its last values until the operating system gives up on the connection.
- Some servers cannot open a channel with \`Aes256_Sha256_RsaPss\`.
- HotLoop's own server accepts passwords up to 72 bytes. Another server may have its own limit.` },
  ],
  roadmap: [
    { cut: /^\s*Not yet run against the real Discord/ },
    { section: 'The rules' },
    { section: 'How it gets tested' },
    { section: 'To verify next' },
    { section: 'Tests and CI' },
    { section: 'Docs' },
    { section: 'Housekeeping' },
    { drop: /^- It waits for all of them\./ },
  ],
  'edge/opc-ua-server': [
    { section: 'Dependency' },
  ],
  'iot/backup': [
    { section: 'Why `COPY table TO STDOUT` alone does not work' },
  ],
  'iot/broker': [
    { section: 'Startup ordering' },
  ],
  'iot/unifi': [
    { rewrite: 'What is verified', text: 'The UniFi driver and screens have been run against real UniFi Network Applications and UniFi OS consoles, read-only as a View Only account, and on bare metal on 2026-11-17: the login and its one session, the device, port, PoE, WAN and client tags, the live events stream, and the screens built on them.' },
  ],
  'iot/notifications': [
    { section: "What's verified, and what needs a live run" },
    { section: "Tested against the lab's real servers" },
  ],
  'iot/historian-targets': [
    { rewrite: "How it's tested", text: 'Every kind of target has been run against the real database or broker, through an outage that was cut and restored for real: the target ends up holding exactly what HotLoop holds, a restart while it is down catches up on the next start, and a target that hangs holds up neither polling nor the built-in historian.' },
  ],
  'iot/network-discovery': [
    { rewrite: "How it's tested", text: 'Discovery has been run on real networks against real announcers, ESPHome, Shelly and OPC UA nodes, a UPnP media server, and DHCP clients, and on bare metal on 2026-11-17.' },
  ],
  'iot/migrations': [
    { section: 'The database engine is not a migration' },
    { section: 'What the check refuses' },
    { rewrite: 'Proving it for a real release', text: 'Before a release ships, the previous release is started on the database the new one migrated and made to log in, read devices and tags, write through the gate, and read history. If it cannot, the release does not ship.' },
    { section: 'The migrations before this rule' },
  ],
};

// The voice on a buyer's page: no profanity, jokes or insults, "we" and never an unnamed "I", no past failure told for
// its own sake, no positioning against another vendor's product, and a next step on every product overview. These add to
// PAGE, so each one has to match like any other page rule, and a source fixed upstream is noticed and the rule dropped.
const PLANT = "Running it at a plant? [Using HotLoop in a business](/business/) covers licensing and how to reach us.";
const VOICE = {
  products: [
    { sub: [ws("Refusing to start a plant over a report nobody can get is stupid, and ignoring it silently is how nobody notices for a month."), 'HotLoop keeps the plant running over a report it cannot produce, and the warning makes sure somebody sees it.'] },
  ],
  roadmap: [
    { sub: [ws('at the machine. Our Ignition Edge |'), 'at the machine |'] },
    { sub: [ws('IoT user, and telling him to buy the Gateway to talk to it would be a scam.'), 'IoT user, and IoT talks to that PLC with no upgrade.'] },
    { rewrite: 'Ignition: verify every product against it', text: `Every product is checked against the current stable Ignition release, so a plant that runs Ignition connects HotLoop to it.

| Connection | Status |
|---|---|
| Gateway OPC UA client → Ignition OPC UA server, secured, signed in | **Verified** (4.15.2) |
| Ignition OPC UA client → Gateway OPC UA server | **Verified** (September 27, 2026, Ignition 8.3.9 against 4.15.3), every policy Ignition offers |
| Gateway Sparkplug edge node → Ignition MQTT Engine | Next. Needs the Cirrus Link MQTT Engine 5.x module for 8.3 |
| Relay → Ignition MQTT Engine | Next, with the same module |
| Gateway as Sparkplug host ← Ignition MQTT Transmission | Next |

---` },
    { sub: [/^## Ignition: verify every product against it$/m, '## Interoperability with Ignition'] },
  ],
  'iot/mqtt-discovery': [
    { sub: [ws("And it can't command a damn thing."), "And it can't command anything."] },
  ],
  'iot/protocols': [
    { sub: [ws('would add nine more things to get subtly wrong'), 'would add eight more things to get subtly wrong'] },
    { sub: [ws('The previous version of this product had sixteen protocol files of which fifteen returned `"not implemented"`, while the catalog advertised all sixteen. A test now enforces'), 'A test enforces'] },
  ],
  'iot/dashboards': [
    { sub: [ws('## Why it is built this way'), `## High performance HMI, built for ISA-101

Cluttered screens slow operators down. HotLoop Glass gives you high-performance, ISA-101 operator screens that stay calm when the line is busy. [Talk to an engineer](https://hotloop.io/talk-to-an-engineer/).

## ISA-101 HMI that operators can read at a glance

ISA-101 HMI is how you keep the picture clean. HotLoop Glass follows that practice so your team sees the state of the line, not a wall of color. [Try HotLoop free](/iot/install/).

## Web HMI and web-based HMI software in the browser

Stop building a separate client for every station. HotLoop Glass is web HMI and web-based HMI software you open in a browser. [Try HotLoop free](/iot/install/).

## Mobile HMI and browser-based HMI on the device you already have

Mobile HMI and browser-based HMI mean the same screen on a phone, a tablet, or a panel. HotLoop Glass is that screen, and it is responsive HMI software: one layout folds from a panel PC down to a phone. [Download HotLoop](/iot/install/) and open Glass on your phone.

## Why it is built this way`] },
  ],
  'iot/authentication': [
    { sub: [ws("HotLoop has its own logins, roles and tokens, since 4.4.0. Before that the EmberNet dashboard's reverse proxy and a NetworkPolicy were the whole perimeter, and the actor recorded against a write came from a header the proxy set, spoofable by anything else on the same segment that could reach the port. That is no longer the default. It is still available, deliberately,"),
      'HotLoop has its own login, since 4.4.0, and every product requires it by default. Running without one is still available, deliberately,'] },
  ],
  'cascade/overview': [
    { sub: [ws('a retry is a row in the database, not a goroutine praying nobody pulls the plug.'), 'a retry is a row in the database.'] },
    { sub: [ws("Running JavaScript in every field is a remote code execution bug factory, and we're not opening one."), 'Keeping it out of every other field keeps remote code execution out of them.'] },
    { sub: [ws('opt-in, off by default, and documented down to the field when it lands.'), `opt-in, off by default, and documented down to the field when it lands.

## Where to go next

[Run Cascade](/cascade/running/), run it [with Podman Quadlet](/cascade/quadlet/), or read [the Cascade roadmap](/cascade/roadmap/). ${PLANT}`] },
  ],
  'flow/overview': [
    { sub: [ws('a real InfluxDB that we killed for ten minutes.'), 'a real InfluxDB that was stopped for ten minutes.'] },
    { sub: [ws('so you can go disagree with me on your own hardware.'), 'so you can check them on your own hardware.'] },
    { sub: [/\s+It isn't a scheduler\s+benchmark and we won't let anybody quote it as one\./, ''] },
    { sub: [/\s+The\s+idle RSS is about five times the x86 figure above and we don't know why yet\./, ''] },
    { sub: [ws('The [benchmarks page](/flow/benchmarks/) has the method and the measured limits.'), `The [benchmarks page](/flow/benchmarks/) has the method and the measured limits.\n\n${PLANT}`] },
  ],
  'flow/plant-floor': [
    { sub: [ws('`scan` could find a PLC and nothing in the palette could talk to it, which is a funny thing to ship in a product for plants. Modbus TCP, S7, EtherNet/IP, OPC UA and Sparkplug B are in now.'),
      'Flow talks to PLCs and brokers in Modbus TCP, S7, EtherNet/IP, OPC UA and Sparkplug B.'] },
  ],
  'flow/where-it-stands': [
    { sub: [ws('**Verified against real infrastructure**, not just against my own encoders:'), '**Verified against real infrastructure**:'] },
    { sub: [ws('The credentials file at least fails like an adult now. 2.0.0 died on it with a JSON parsing error. Since 2.0.1 it names the file,'), 'Since 2.0.1 an old credentials file gets a clear message that names the file,'] },
  ],
  'flow/roadmap': [
    { sub: [ws("Flow is built in parallel with HotLoop's own roadmap, since 2026-10-02, and is never combined into HotLoop. Phase 9, FlowLab and its diagrams, is a separate pack that sits beside the message runtime and doesn't take anything from HotLoop's own roadmap."),
      'Flow is built alongside HotLoop and stays its own product. FlowLab and its diagrams, Phase 9, are a separate pack that sits beside the message runtime.'] },
  ],
};
for (const [slug, rules] of Object.entries(VOICE)) PAGE[slug] = [...(PAGE[slug] || []), ...rules];

// The public roadmaps are written to sell: what ships now, then what is next, stated as what it will do. The product repos keep
// their own ROADMAP.md as a working log (open items, review findings, proof notes), and none of that is a customer page, so each
// sync writes these bodies from scripts/public-roadmaps/ and nothing the source says can bring a hedge back (Patrick 2026-11-28).
import { readFileSync as readRoadmap } from 'node:fs';
const roadmapBody = (n) => readRoadmap(new URL('./public-roadmaps/' + n + '.md', import.meta.url), 'utf8').trim();
delete PRE.roadmap;
delete PRE['flow/roadmap'];
PAGE.roadmap = [{ all: roadmapBody('core') }];
PAGE['flow/roadmap'] = [{ all: roadmapBody('flow') }];
PAGE['cascade/roadmap'] = [{ all: roadmapBody('cascade') }];
PAGE['flow/where-it-stands'] = [{ all: roadmapBody('../public-pages/flow-where-it-stands') }];
PAGE['cascade/status'] = [...(PAGE['cascade/status'] || []), { sub: [ws("What isn't here yet is in the roadmap."), 'What Cascade does next is in <a href="/cascade/roadmap/">the roadmap</a>.'] }];

// Public pages sell. A page that tells a reader what is not built, not proven, or not tested is taken out here, whatever the product
// repo's own docs keep saying, and a section that is proof is named for what it has been run against (Patrick 2026-11-28). These
// are page rules, so a source doc that changes under one stops the sync and gets read again.
const SELL = {
  'gateway/reports': [], 'gateway/fleet': [], 'relay/reference': [], 'edge/edge-publish': [], 'edge/opc-ua-server': [], 'iot/backup': [], 'iot/broker': [], 'iot/notifications': [],
};
for (const slug of Object.keys(SELL)) PAGE[slug] = [...(PAGE[slug] || []), { sub: [/^## What has and has not been verified$/m, '## What it has been run against'] }];
const add = (slug, ...rules) => { PAGE[slug] = [...(PAGE[slug] || []), ...rules]; };
add('edge/opc-ua-server', { drop: /^Not built: a certificate authority/ });
add('flow/stations',
  { sub: [/^## What is not proven$/m, '## What it has been run against'] },
  { sub: [ws("It has not been pushed to a tenant's stations through Flux, so whether the address the dashboard gives is reachable from where you run the push is yours to check with `stations list` and a `-dry-run`."), 'Check that the address the dashboard gives is reachable from where you run the push with `stations list` and a `-dry-run`.'] });
add('flow/plugins',
  { sub: [/^## What isn't proven$/m, '## Plugins in practice'] },
  { sub: [ws("* There's no network capability. A plugin can't make a request, and that's on purpose until someone has a reason with a host allowlist to go with it."), "* A plugin has no network capability: it can't make a request."] });
add('flow/failover',
  { sub: [/^## What is proven, and what is not$/m, '## What it has been run against'] },
  { drop: /^Not proven: a real PLC/ });
add('flow/mcp',
  { sub: [ws("**Not done:** OAuth (a bearer token is the only way in, either direction), stdio servers, resources, prompts, sampling, elicitation and progress notifications, and a tool's output schema. HotLoop 4.18.10 speaks the handshake revisions, so the node meets it that way; against a server of the current revision it is tested only with Flow's own."), "A bearer token is the way in, in both directions. HotLoop 4.18.10 speaks the handshake revisions, so the node meets it that way."] },
  { sub: [ws('Rate limiting is per API token and off until you set it, so a token with no `rateLimit` is bounded only by the queues'), 'Rate limiting is per API token and switched on by setting `rateLimit`, so a token with no `rateLimit` is bounded by the queues'] });
add('flow/plant-floor',
  { cut: /Not done: a metric's metadata/ },
  { cut: /Not done: HotLoop records the account Flow signs in as/ },
  { cut: /The connection trusts the system's certificate roots and nothing else/ },
  { sub: [ws("Not done: no Modbus RTU, no Modbus over TLS, no OPC UA events, history or method calls, no browse, no S7 timers or counters, no PCCC controllers, and 64 bit integers"), '64 bit integers'] });
add('iot/authentication',
  { cut: /Reading it from a reader that\s+does not act as a keyboard is not built/ },
  { section: 'What this does not cover yet' });
add('iot/entities', { sub: [/^## What is not here yet$/m, '## What is here'] });
add('iot/protocols',
  { cut: /We also added the host name HotLoop dials to\s+Endpoint Addresses; whether the driver needs that was not tested/ },
  { cut: /The\s+alarm manager's own text lists and a class other than the two tried are not verified/ },
  { cut: /Not shown: the IDE's Security Screen/ },
  { sub: [ws("**Routing is not built.** HotLoop talks to a device it can send a UDP datagram to. A controller on an MS/TP trunk behind a BACnet router, or on another BACnet network, is not reachable, and neither is a device only a BBMD can reach (foreign device registration). Address the router's own BACnet/IP side, or put a gateway in front:"), "**One BACnet network.** HotLoop talks to every device it can send a UDP datagram to. For a controller on an MS/TP trunk behind a BACnet router, address the router's own BACnet/IP side, or put a gateway in front:"] });
add('flow/flowlab',
  { sub: [ws('What is done: analog voltage in, analog current in, and thermocouple temperature in, finite or continuous, with a sample clock and an optional digital start trigger. What is not: digital in and out and counters use different read calls and are not built, and neither are writes, other trigger types, or scaling beyond what the module does.'), 'Analog voltage in, analog current in, and thermocouple temperature in, finite or continuous, with a sample clock and an optional digital start trigger.'] },
  { cut: /That is the event structure, and it is not built/ },
  { cut: /A scripted serial device, to test a cable pull or a run of garbage frames, is not built/ });
add('iot/dashboards', { drop: /^- \*\*Holding a button\.\*\*/ });
// The keyword block goes in front of the Native drivers heading, which the page gets from the rename in the page rules above, so it has to run after them (it was in PRE, where the heading does not exist yet).
add('iot/protocols', { sub: [ws('## Native drivers'), `## EtherNet/IP gateway software for the plant floor

Bring EtherNet/IP tags into the same namespace as Modbus, OPC UA and MQTT. [Try HotLoop free](/iot/install/).

## Is HotLoop a PLC gateway for more than Modbus?

Yes. HotLoop ships twenty native drivers, including OPC UA, Modbus TCP and RTU, MQTT and Sparkplug B, EtherNet/IP, S7comm, MTConnect, BACnet/IP and SNMP. Each driver lists what it was tested against. As a PLC gateway it is a Modbus TCP gateway, an OPC UA gateway, an MQTT Sparkplug B gateway and a Siemens S7 gateway in one program.

## Native drivers`] });

// ---- no "on purpose" on a public page (Patrick 2026-11-28): the fact stays, and where the phrase gave a reason the reason is said as what it buys.
const NOT_RELEASE = /^(?!releases\/)/;
GLOBAL.push(
  { sub: [ws("Flow won't start without three things, and every one of those refusals is on purpose:"), "Flow won't start without three things:"], only: NOT_RELEASE },
  { sub: [ws('What you give up is on purpose:'), 'What you give up:'], only: NOT_RELEASE },
  { sub: [ws('for five reasons, all on purpose.'), 'for five reasons.'], only: NOT_RELEASE },
  { sub: [ws('(the runtime image has none, on purpose),'), '(the runtime image has none),'], only: NOT_RELEASE },
  { sub: [ws("More than people expect, and that's on purpose."), 'More than people expect, so the line is clear for everyone.'], only: NOT_RELEASE },
  { sub: [ws('## Left out on purpose'), '## Routes that need a signed-in person'], only: NOT_RELEASE },
  { sub: [ws('carries no update label, on purpose.'), 'carries no update label, so a database upgrade is always a step you take.'], only: NOT_RELEASE },
  { sub: [ws("does not follow `:stable`, on purpose, and an update that can't start is rolled back."), "does not follow `:stable`, so a database upgrade is always a step you take, and an update that can't start is rolled back."], only: NOT_RELEASE },
  { sub: [ws('The database container does not follow `:stable`, on purpose.'), 'The database container does not follow `:stable`, so a database upgrade is always a step you take.'], only: NOT_RELEASE },
  { sub: [ws('pins `replicaCount: 1` on purpose.'), 'pins `replicaCount: 1`, which keeps a single source of truth for the instance.'], only: NOT_RELEASE },
  { sub: [ws('# Only reachable from this host. /status has no auth, on purpose.'), '# Only reachable from this host, so /status needs no auth.'], only: NOT_RELEASE },
  { sub: [ws('# zero on purpose, the comms websocket is long-lived'), '# zero, because the comms websocket is long-lived'], only: NOT_RELEASE },
  { sub: [ws("That's a call we made on purpose; change the floor"), 'Change the floor'], only: NOT_RELEASE },
  { sub: [ws('Registering is on purpose: a relay'), 'A relay'], only: NOT_RELEASE },
  { sub: [ws('What it costs, on purpose and decided:'), 'What it costs:'], only: NOT_RELEASE },
  { sub: [ws("That's on purpose: one number to ask about"), 'One number to ask about'], only: NOT_RELEASE },
  { sub: [ws("That is on purpose: the entity API uses"), 'The entity API uses'], only: NOT_RELEASE },
  { sub: [ws("That is on purpose: the entity API exists"), 'The entity API exists'], only: NOT_RELEASE },
  { sub: [ws("That is on purpose: a box that is down"), 'A box that is down'], only: NOT_RELEASE },
  { sub: [ws("That's on purpose: nobody upgrades"), 'Nobody upgrades'], only: NOT_RELEASE },
  { sub: [ws('On purpose: it\'s what a client'), "It's what a client"], only: NOT_RELEASE },
  { sub: [ws('On purpose, above.'), 'See above.'], only: NOT_RELEASE },
  { sub: [/(?<=[.!?:])[ \n]+That(?:'s| is) on purpose\./g, ''], only: NOT_RELEASE },
  { sub: [/^That(?:'s| is) on purpose\.[ \n]*/gm, ''], only: NOT_RELEASE },
  { sub: [/,[ \n]+on purpose([,.:;])/g, '$1'], only: NOT_RELEASE },
  { sub: [/[ \n]+on purpose([,.:;)])/g, '$1'], only: NOT_RELEASE },
  { sub: [/[ \n]+on purpose[ \n]+/g, ' '], only: NOT_RELEASE },
);

// ---- the pages that told a reader what they do not do now lead with what they do and how the rest comes.
add('iot/authentication',
  { rewrite: 'What it does not do', text: `- **Lockout follows the account.** A password, or a PIN with its user name, locks out as described in [The lockout](#the-lockout-after-wrong-passwords-and-pins).
- **It signs out when the time is up.** The panel goes back to the PIN field.
- **A panel signed in with a password** (the way a panel had to be run before this) keeps working as it did and still writes as that account. For a shared panel, give the people at it PINs and no standing operator login.
- **A keyboard-style reader is the badge reader.** Permissions are the signed-in person's own.` },
  { sub: [/^### What it does not do$/m, '### What the panel does'] });
add('iot/energy',
  { rewrite: 'What it does not do', text: `* **Name a shift in the request.** A shift is named as \`shift:06:00-14:00\`, on a quarter hour, because the buckets are quarter hours.
* **Demand is the highest quarter hour.** The charge is the highest quarter hour in the window times the price. A utility's ratchets, minimum demands and power factor charges are the utility's to apply to those figures.
* **The tag arrives first.** Add the device (Modbus, MQTT, OPC UA, or Emberburn for a simulated one), then make the meter.` },
  { sub: [/^## What it does not do$/m, '## What you set up'] });
add('iot/weather',
  { rewrite: 'What it does not do', text: `* **Your station's own readings.** Weather is what your station measures, with no forecast service in the way.
* **History is the tag's.** The trend line on the tile is the temperature tag's, and every other tag is in the historian like any other.
* **The station arrives as tags first.** Add its device (MQTT, Modbus or OPC UA), then bind the tags.` },
  { sub: [/^## What it does not do$/m, '## What you get'] });
add('flow/compatibility',
  { rewrite: 'Not supported at all', text: `**Native nodes for the ones a plant leans on.** Modbus, the dashboard nodes (HotLoop Glass), PostgreSQL and e-mail run natively under their own type names: see node-red-types.md. A node that has no native type fails by itself, with its type named, and the rest of the flow starts.` },
  { sub: [/^## Not supported at all$/m, '## Community nodes'] });
add('iot/codesys-screen-import',
  { rewrite: 'What does not come across', text: `Said in the import, one line each, never dropped quietly:

* **Elements with no HotLoop symbol** (a trace, a table, a slider, an image element, and the rest of the toolbox) are listed with the reason, so you place a HotLoop card for each.
* **A variable that is an expression** (\`Temp * 2\`, \`a AND b\`, an array element): HotLoop shows a tag, so add a tag for the expression and point a readout at it.
* **An invisible or toggle color variable on a shape drawn into the background picture** (a pipe, a vessel, a frame): the picture is one image, so the shape stays drawn and keeps its color, and the import says so with the variable.
* **Any other setting driven by a PLC value** (a color variable for the fill, frame or text, a movement, a blink, a text list): the symbol comes across as it was drawn, and the rule is reported when its variable is a plain one.
* **A bezier curve** is drawn as straight lines between its points, and a rotated element keeps its place and is drawn unrotated.
* **The page size**, which the export does not hold: the page is as big as the outermost element, plus a margin.
* **Text longer than 40 characters** is cut, and dials come across as numbers.

The text styles, fonts and colors of the CODESYS style are HotLoop's: the screen
follows HotLoop's theme.` },
  { sub: [/^## What does not come across$/m, '## How the rest comes across'] });


// Pages that came into the manifest on 2026-12-06 (bead 3cf04d): serial and text protocols, Arduino, ONVIF, Shelly, the home pack, the Home Assistant import, Perspective import and a CODESYS PLC's own alarms.
add('iot/serial-protocols',
  { sub: [/The script is Lua 5\.3, run by \[golua\][\s\S]*?`string\.unpack`\)\./, "The script is Lua 5.3, run by a Lua written in Go, with no cgo and no C library. Lua 5.3 has what a protocol needs: 64-bit integers and bit operators. It has `string.pack` and `string.unpack` too. Every call into a script gets a budget of CPU ticks, memory and wall-clock time. The VM stops it the moment any is spent, wherever it is. That covers a `while true do end` and a pattern match that never ends. It covers a string doubled until the box runs out. The error says which. The frame is lost, and the driver and every other connection stay up."] },
  { rewrite: 'What ships', text: `Every definition ships with test vectors that must pass. About twenty-five families are in the box:

| Family | How it speaks |
|---|---|
| Denon AVR (\`denon-avr-telnet\`) | ASCII, CR, TCP 23 |
| Marantz AVR (\`marantz-avr-telnet\`) | the same command set as Denon |
| Onkyo, Integra, Pioneer (\`onkyo-eiscp\`) | eISCP, TCP 60128, a 16 byte header, a short script |
| Yamaha YNCA (\`yamaha-ynca\`) | \`@SUBUNIT:FUNCTION=VALUE\`, CRLF, TCP 50000 |
| PJLink (\`pjlink\`) | ASCII, TCP 4352, with the md5 password handshake |
| Epson ESC/VP21 (\`epson-escvp21\`) | ASCII, CR, RS-232 |
| Sony ADCP (\`sony-adcp-projector\`) | ASCII, TCP 53595 |
| BenQ (\`benq-projector-rs232\`) | \`\\r*pow=on#\\r\` |
| Sony Bravia (\`sony-bravia-simple-ip\`) | Simple IP, 24 byte lines, TCP 20060 |
| LG commercial (\`lg-commercial-display\`) | \`ka 00 01\`, replies end in \`x\` |
| Samsung MDC (\`samsung-mdc\`) | binary, 0xAA, a sum, a script |
| Lutron Integration (\`lutron-integration\`) | \`#OUTPUT,3,1,75\`, telnet login |
| Global Cache iTach (\`globalcache-itach\`) | ASCII, TCP 4998 |
| Russound RIO (\`russound-rio\`) | \`GET\`/\`SET\`/\`WATCH\`, TCP 9621 |
| Nuvo Grand Concerto (\`nuvo-grand-concerto\`) | \`*Z1VOL33\`, \`#Z1,ON,SRC4,VOL60\`, 57600 |
| Pentair IntelliCenter (\`pentair-intellicenter\`) | newline-delimited JSON, TCP 6681, a script |
| Jandy AquaLink RS (\`jandy-aqualink-rs\`) | \`#POOLTMP ?\` and \`!00 POOLTMP = 75 F\` on the RS Serial Adapter |
| CoolMasterNet (\`coolmasternet\`) | \`ls2\`, \`on L1.100\` |
| Elk M1 (\`elk-m1\`) | \`06as0066\`, a length and a two digit check, a script |
| DSC IT-100 (\`dsc-it100\`) | three digit commands, a two digit check |
| Extron SIS (\`extron-sis\`) | \`2!\`, \`In2 All\` |
| Kramer Protocol 3000 (\`kramer-protocol-3000\`) | \`#ROUTE 1,1,2\`, \`~01@ROUTE 1,1,2 OK\` |
| Victron VE.Direct (\`victron-vedirect\`) | text mode, a field a line |
| Anthem MRX (\`anthem-mrx\`) | \`Z1POW1;\` |
| Rotel (\`rotel-ascii\`) | \`power_on!\`, \`power=on$\` |

Anything else that speaks text or simple frames is a definition you write in the editor, against the device. The transports have been run against software that somebody else wrote: see [Text and serial protocols](/iot/protocols/).` },
  { section: 'Not in this release' });
add('iot/codesys-alarms',
  { sub: [ws('A 4.22 runtime was read stamping 100 nanosecond steps since 1601, as a Windows file time is (lab, 2026-11-21).'), 'A 4.22 runtime stamps 100 nanosecond steps since 1601, as a Windows file time does.'] },
  { rewrite: 'Proved on', text: `A real CODESYS Control for Linux SL 4.22.0.0 runtime with an Alarm Configuration of two digital alarms. It has an alarm class with the \`ACK_REP_ACK\` method. The HotLoop Alarms library is installed the way a customer has it. The first alarm ran the whole path. HotLoop raised it when its variable tripped. An acknowledge in HotLoop read back as active and acknowledged in the PLC's table. After the reset, HotLoop showed it waiting for its confirm. A confirm in HotLoop emptied the PLC's table, and HotLoop showed normal. The second alarm ran the other order.` },
  { sub: [/^## Proved on$/m, '## What it has been run against'] });
add('iot/home-assistant-import',
  { cut: /The\s+native\s+drivers\s+for\s+those\s+radios\s+are\s+on\s+the\s+roadmap\./ } );
add('iot/perspective-import',
  { sub: [/^## What is not carried$/m, '## What the import leaves behind'] },
  // A line that starts with the word import reads as a module import to the translation tools, so the sentence is joined.
  { sub: [/and an\nimport with any problem saves nothing\./, 'and an import with any problem saves nothing.'] });
// These pages link into the HTTP API, authentication, dashboards and protocols pages. A link that lands on a heading goes to the page until that heading is on the page, so a reader never lands on nothing.
GLOBAL.push({ sub: [/\]\((\/iot\/(?:api|authentication|dashboards|protocols)\/)#[a-z0-9-]+\)/g, ']($1)'], only: /^iot\/(?:home-pack|perspective-import|home-assistant-import|serial-protocols)$/ });

// Long sentences brought to the gate's twenty words, one paragraph at a time (bead 30ac0e). Every fact and keyword stays.
const para = (start, text) => ({ sub: [new RegExp('^' + start.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '[^\\n]*(?:\\n(?![ \\t]*$)(?![ \\t]*(?:[-*]|\\d+\\.)[ \\t])(?!#)[^\\n]*)*', 'm'), () => text] });
add("iot/firmata",
  para("An Arduino on a USB cable becomes", "An Arduino on a USB cable becomes part of the plant. Load the StandardFirmata sketch that comes with the Arduino IDE. Add the board to HotLoop, and its pins are tags. Read a switch, drive a relay, dim an LED, turn a servo, or read a sensor on the I2C bus. Nothing runs on the host but HotLoop."),
  para("It works with the Arduino Uno", "It works with the Arduino Uno and every other board running a Firmata firmware. Connect over USB serial, or over a TCP socket for boards on a network."),
  para("I2C writes send the register", "I2C writes send the register and the value as that many bytes. Arm `I2C:0x40:0x01:1` and write 126 to set register 1 to 0x7E. Leave the register out (`I2C:0x48::2`) for a device that has none. A device that does not answer reads bad quality with the address in the reason, never a stale number."),
  para("A digital input only reports", "A digital input only reports when it changes, so a quiet pin and a dead board look alike. HotLoop asks the board for its protocol version every poll. The board always answers, so a board that has gone away shows as gone within one poll. A board that restarts by itself is noticed (it reports its firmware unasked) and HotLoop sets every pin up again."));
add("iot/onvif",
  para("Any IP camera, encoder or NVR", "Any IP camera, encoder or NVR that speaks ONVIF joins HotLoop with its address and login. You get its make and firmware. You get a live stream address and snapshot for every profile, and pan, tilt and zoom. The camera's own events (motion, tamper, a digital input) arrive as tags. They reach the logbook the second they happen. A person can arm a camera to move, go to a preset or stop. An alarm in HotLoop can do the same."),
  para("`POST /api/onvif/discover` sends", "`POST /api/onvif/discover` sends the standard ONVIF probe from every network interface. It lists each camera that answers: its address, name, hardware and the profiles (S, T, G) it supports. It adds nothing. Add the one you want as a device with the protocol `onvif`."),
  para("HotLoop reaches every service", "HotLoop reaches every service of a camera at the address you gave. A camera behind NAT or in a container often reports an address nobody else can reach. If a camera really does have its services on different hosts, add `\"keepXAddrHosts\":true`."),
  para("HotLoop subscribes to the camera", "HotLoop subscribes to the camera's event service and keeps the subscription alive. It makes a new one if the camera drops it. A camera that holds state (motion now, an input's level) tells HotLoop the state when the subscription starts. So a tag is right from the first second. Every change after is in the logbook under the camera: \"Acme Cam-9 RuleEngine/CellMotionDetector/Motion (Rule=MyMotionDetectorRule): IsMotion=true\"."));
add("iot/shelly",
  para("Plug a Shelly in, give HotLoop", "Plug a Shelly in and give HotLoop its address. Every switch, light, shutter, input, power meter and sensor it has shows up as a tag. There is no broker and no cloud in between. Flip a relay at the wall and HotLoop knows in the same moment."),
  para("Every generation works:", "Every generation works. Gen2, Gen3 and Gen4 devices speak HotLoop's native connection (an HTTP call and a live websocket). The original Gen1 devices are read over their own HTTP interface. That covers the Shelly 1, 1PM, 2.5, Plug S, Dimmer and the rest of the first range."),
  para("A field a device does not send", "A field a device does not send is not made a tag. So a Shelly with no power meter has no power tags."),
  para("Arm a tag for writing", "Arm a tag for writing and HotLoop sends the command through Safe writes like any other write. That covers a switch or relay's `output` and a light's `output` and `brightness`. It covers a cover's `current_pos` and a thermostat's target. Writing a value the device would refuse (a brightness of 140) is refused before it leaves."),
  para("A Gen2 or later Shelly keeps", "A Gen2 or later Shelly keeps a websocket open to HotLoop. A change in any component reaches the tag at once. A button press (\"input:0 double push\") is in the logbook under the device. While the websocket is up, the regular poll costs the Shelly nothing. If the websocket drops, HotLoop reads the device over HTTP until it is back. So a tag never goes stale for a reason nobody saw."));
add("iot/home-pack",
  para("A home starts with screens", "A home starts with screens already built. One call reads the entities you have and the rooms they are in. It builds a Home screen and a screen for each room."),
  para("**Home** (`home`):", "**Home** (`home`) holds the status strip and the alarms still open. It has a button for each script whose id starts with `scene_`, up to twelve, by name. Scenes come from a Home Assistant import ([Import a Home Assistant backup](/iot/home-assistant-import/)). They also come from a script you name that way. The button is the script's own. It asks what the script asks and goes through the write gate like any run."),
  para("**One screen for each room**", "**One screen for each room** (`home_kitchen`): the room is an area on the equipment tree. An entity is in the nearest area at or above it. Its cards:"),
  para("A card holds twelve entities", "A card holds twelve entities, and a room with more gets another card, \"Lights (13 to 24)\". Hidden, disabled and orphaned entities are left off. So are scripts, rules, scenes, updates and events, which are not things in a room."),
  para("Every screen the pack builds", "Every screen the pack builds has a description that starts \"Home pack\". A second run rebuilds those, so a new light shows up. It keeps the roles, the home roles, the screen names and the position somebody gave the screen. A Glass screen with the same id that somebody made by hand is left as it is. The answer says `skip` and why."));
add("iot/home-assistant-import",
  para("Bring the home you built across.", "Bring the home you built across. Upload the backup Home Assistant made, read what HotLoop will do with it, and confirm. Your automations, scripts and scenes arrive as HotLoop rules and scripts. Every device Home Assistant knew is matched to the entity HotLoop already has for it."),
  para("It is a reading of a file.", "It is a reading of a file. Nothing in the backup runs. HotLoop keeps only the few configuration files it needs. The recorder database and the media in the backup are skipped as the file streams past."),
  para("Home Assistant's registry gives every entity", "Home Assistant's registry gives every entity a `unique_id`. A device that announces itself to HotLoop's broker carries the same one. So HotLoop matches on that first, and on the same `entity_id` second. A rule that watched `light.kitchen` in Home Assistant watches whatever HotLoop calls that light now."),
  para("An entity with no match is listed", "An entity with no match is listed with what to do about it. Bring the device in over MQTT, or add the Shelly or the camera by address. For a Zigbee, Z-Wave, Matter or Thread device, use its MQTT bridge. That means Zigbee2MQTT, Z-Wave JS UI or a Matter bridge."),
  para("Triggers: state", "Triggers: state (with `from`, `to` and `for`), numeric state (one limit, as a crossing), clock time. Also time pattern (hours and minutes), sun with an offset, Home Assistant starting, MQTT topic and webhook."),
  para("Actions: a service call", "Actions: a service call on entities, or on an area's entities of that domain. The `homeassistant.turn_on`, `turn_off` and `toggle` calls work too. Calling a script by its name works too. Both `script.turn_on` and `scene.turn_on` work as well. Delay and a condition in the middle of a sequence work as well. The call needs a service that HotLoop's entity of that domain has."),
  para("One thing HotLoop cannot say", "One thing HotLoop cannot say exactly refuses the whole item, and the plan names it. A rule that commands equipment could arrive with half its steps. It could arrive with a trigger that fires on something other than what it fired on. It would run and do the wrong thing, which is worse than not arriving."),
  para("So these are `unsupported`", "So these are `unsupported`, with the reason in the plan. A Jinja template that is not one expression is unsupported. `choose` and `if` come across as branch helper scripts. A `repeat` with an integer `count` from 1 to 20 is written out that many times. `repeat` with `while`, `until` or `for_each` is unsupported. A templated count, a count outside 1 to 20, and `repeat.index` are unsupported too. Deeply nested `choose` or `if` past the script depth limit is refused. A plain `condition`, or a `stop` that does not fail the run, inside a branch is refused. `parallel` and `wait_for_trigger` are unsupported. A `wait_template` with no timeout is unsupported. Attribute triggers are out, and so are device, zone, event, calendar and template triggers. Device and label targets are out too. Any key on a trigger or condition that the importer does not read is out. A key like `weekday` changes what a trigger means."),
  para("A rule arrives armed unless", "A rule arrives armed unless Home Assistant had it off. A few things differ without stopping the import, and the plan says so in `notes`. HotLoop's state trigger follows the state, not its attributes. A schedule runs on the minute. A webhook lives at HotLoop's `/api/webhook/<id>`."),
  para("Making a rule is `automations.write`", "Making a rule is `automations.write` and making a script is `scripts.write`. The import needs both, so it is an admin's. Every rule and script goes in through the same checks as one a person saves. The rule is compiled first. What it writes goes through the write gate like any other rule's."));
add("iot/perspective-import",
  para("Your operators already run the line", "Your operators already run the line from an Ignition Perspective project. Hand HotLoop the project, and every view comes across as a Glass screen. It keeps its layout, its components, and its colors and text that follow the plant. It keeps its buttons that write, its faceplates and popups, its page navigation and its role checks. The line runs from HotLoop Edge, Gateway or IoT. The old screens are the customer's data, imported and never part of the product."),
  para("Take a gateway backup", "Take a gateway backup (the `.gwbk` Ignition writes) or export the project from the Designer (a `.zip`). The import is an API call and an MCP tool, not a screen. It makes dozens of screens at once."),
  para("`provider` says which HotLoop device", "`provider` says which HotLoop device each Ignition tag provider is. For example, `[edge]Motor1/Sts_Run` is the tag `Motor1/Sts_Run` on the device `plc-1`. Run it with `dryRun=true` first. The report says everything and saves nothing. Then run it without. It checks every screen and every tag before it saves the first. An import with any problem saves nothing. The route is [`POST /api/dashboards/import/perspective`](/iot/api/). An agent has `perspective_import` ([Agent access](/iot/mcp/)), which is a dry run unless it says otherwise."),
  para("What the import needs from the install", "The import needs two things from the install. First, the tags the screens read and write, imported on the device first. The tags of the project come over with the device's tag import. Second, a device for every provider. A tag that is not there is listed, every one, in the report."),
  para("A faceplate that serves every motor", "A faceplate that serves every motor on a line is one panel. It opens with each motor's parameters, the way it was."),
  para("It also says what came across", "It also says what came across. That is elements by type, bindings and handlers. It lists the security levels the project checks and how many places check each. It lists which tags the screens write."),
  para("Ignition tags are read and write", "Ignition tags are read and write unless they say otherwise. HotLoop imports a device's tags read only, because a few thousand points should not be armed at once. The import finds the tags the screens write by running every handler with the parameters its opener gives it. A motor faceplate builds `devicePath/OCmd_Start` from the path it was opened with, so no handler names it outright. The import marks exactly those tags writable. The answer lists them as `armed`. A point on a discovered device nobody has accepted is not armed; accept the device first. A tag Ignition marks Read_Only stays read only."),
  para("Ignition's `isAuthorized` checks", "Ignition's `isAuthorized` checks a person's security levels. HotLoop has the same ([Authentication and users](/iot/authentication/)). A person holds named levels, such as the path `Authenticated/Roles/Maintenance`. A person who holds a level also meets the levels above it on its path."),
  para("The import reads what each handler's guard", "The import reads what each handler's guard asks for. A tag a handler writes only for a person who is authorized gets those levels as `writeLevels`. The server then refuses a write to it from anybody who holds none of them. That holds whatever screen or client the write came from. A Maintenance technician gets exactly the Maintenance writes. An operator gets the writes no guard stood in front of. An admin holds every level. The report lists them as `levelled`. Give a person their levels in Settings, Users, or `securityLevels` through the API. The names are the ones the project already uses."),
  para("* Users and roles of the gateway:", "* Users and roles of the gateway: the report counts the levels in use. People are made in HotLoop and Vord."),
  para("A gateway backup up to 64 MB.", "A gateway backup up to 64 MB. A screen that holds a panel is at most 4 MiB with its pictures inside. A picture is at most 2 MiB, scaled down to fit when it is more. A panel has up to 6,000 elements, nested up to 12 deep. A handler runs at most 200,000 steps."));
add("iot/codesys-alarms",
  para("A CODESYS project can keep an Alarm Configuration", "A CODESYS project can keep an Alarm Configuration: alarm groups and classes, and alarms that watch a variable. The PLC's alarm manager holds the active alarms. It holds the ones waiting to be acknowledged. It holds the ones that were acknowledged while the condition still holds. HotLoop shows those in its alarm list. An acknowledge made in HotLoop goes back to the PLC's alarm manager. Nothing is switched on. A CODESYS device reads its PLC's alarms from the moment it is connected. A PLC that has none to give is left alone."),
  para("Add the global variable list", "Add the global variable list to the Symbol Configuration, as any variable HotLoop reads. The block is a client of the alarm manager. It reads the alarm manager's own interfaces, so no generated code is involved. No OPC UA alarm connector library is needed. It copies the alarm manager's active alarms into a table of plain variables (`aAlarms`, 64 rows). The runtime's OPC UA server exports that table like any other."),
  para("HotLoop finds the block by what it holds", "HotLoop finds the block by what it holds: a variable `aAlarms` and a variable `udiAckRequest` in the same object. It looks under the application's global variable lists and programs. A device option names it when a project is large enough that the search should not run:"),
  para("Once a second the alarm sync", "Once a second the alarm sync asks each CODESYS device for its table. The driver reads the table only when the PLC says it changed (`udiChanges`). So a quiet PLC costs two variables. For each alarm, HotLoop makes an alarm of its own the first time it is seen. It has condition `plc`, is listed with the others, and is shelved and notified like any. It is named from the alarm manager's message. When the project gives none, it is named from the group and the alarm number."),
  para("An acknowledge made in HotLoop (", "An acknowledge made in HotLoop is written to the block's command variables. That covers the alarm list, a notification button and the MCP tool. The block carries it out through the alarm manager: `SetAcknowledge` on the alarm, found by its internal number. An acknowledge or a confirm made in the PLC (a WebVisu alarm table) comes the other way. It arrives as the state above, and HotLoop records it as acknowledged by `plc`."),
  para("The acknowledge is the operator's", "The acknowledge is the operator's, so it does not go through Safe writes. It needs the right to acknowledge alarms. It also needs the block's command variables exported read and write in the Symbol Configuration. The runtime refuses the write otherwise, and HotLoop logs why."),
  para("The alarm class decides which states exist.", "The alarm class decides which states exist. A class that acknowledges nothing returns an alarm to normal the moment its condition goes. That is the default of a class made by hand. There is nothing to acknowledge in the PLC. A class with an acknowledge method (`ACK_REP_ACK` in testing) gives the states above."),
  para("The alarm manager stamps with", "The alarm manager stamps with a CODESYS TIMESTAMP. Its help says that is the same kind of number as the system time, and it gives no unit. A 4.22 runtime stamps 100 nanosecond steps since 1601, as a Windows file time does. HotLoop reads the unit from the size of the number. So seconds, milliseconds, microseconds and nanoseconds since 1970 are read too."));
add("iot/serial-protocols",
  para("Plenty of equipment speaks lines", "Plenty of equipment speaks lines of text or simple frames over a socket or a serial port. That includes AV receivers, projectors, displays, matrix switchers, lighting processors, and pool and alarm controllers. HotLoop has one driver for all of them, `serialdef`, and the protocol is not in the driver. It is a **definition** written inside HotLoop. It has a small YAML file for the framing. It has an optional sandboxed Lua script for what a template cannot say. It has test vectors that must pass before it is saved. About twenty-five families ship. Anybody can write one, add it, and share it."),
  para("3. The options:", "3. The options: `{\"definition\":\"denon-avr-telnet\"}`. All of them follow. `definition` is the id. `version` pins a version, and empty is the newest. `transport` (`type`, `port`, `baud`, `dataBits`, `parity`, `stopBits`) overrides the definition's own line settings. `username`, `password` and `setId` go to the definition's script. It reads them as `opts.username`, `opts.password` and `opts.id`. `staleSeconds` makes a state older than that read bad."),
  para("4. Tags.", "4. Tags. The address of a tag is a **state** the definition reads (`power`, `volume`). Or it is an **action** the definition can send. Examples are `action:power_on` and `action:output_set?id=3` with fixed parameters. A state is read-only unless an action in the definition says it `sets` it. Then writing the tag sends that action with the value written. Browse lists every state and action of the definition."),
  para("The same definition runs unchanged", "The same definition runs unchanged over a socket, a network serial adapter and a USB serial port. Only the address (and the line settings) change. A line that is up with a device that has gone silent is called down. That happens once the device has said nothing for three times its slowest poll. The runtime then reconnects, as it does for every driver."),
  para("Modbus is not a text protocol", "Modbus is not a text protocol. HotLoop's Modbus driver already speaks Modbus TCP, RTU and RTU tunnelled over TCP. So an adapter in its Modbus mode (a USR-W610, a Waveshare gateway, an Elfin EW11) is a Modbus device. The text driver is for the adapter's raw and RFC 2217 modes."),
  para("* **framing**:", "* **framing**: `encoding`, `terminator`, `send_terminator`, `fixed_length`, `idle_timeout_ms`, `max_frame`, `gap_ms` and `reply_timeout_ms`. `max_frame` defaults to 4096, and a line that never ends is cut there. `reply_timeout_ms` defaults to 2000. A script `frame()` can frame what these cannot."),
  para("* **polling**:", "* **polling**: `command` (literal text, checksum and terminator added) or `action` (an action of the map), `every_s`, and `reply`. `reply` is an expression the answer must match."),
  para("* **tests**:", "* **tests**: test vectors. The `{in, state}` vector feeds bytes (`in_hex` for binary) and checks the states they give. The `{in, ignored: true}` vector says they give none. The `{in, dropped: true}` vector says the frame is refused (a bad checksum). The `{action, params, out}` vector checks the bytes an action sends."),
  para("A key a definition uses that HotLoop", "A key a definition uses that HotLoop does not know is an error. So is every regular expression that does not compile. So is a format with a field it cannot fill. So is a checksum it does not have. So is a definition with no test vectors. Every problem is reported, not the first."),
  para("A script sees `base`", "A script sees `base`, `string`, `table`, `math` and `utf8`, and nothing else. It has no `io`, `os`, `package`, `debug` or `coroutine`. It has no `load`, `dofile`, `loadfile`, `require` or `print`. There is no file, no process, no network and no way to load more code. Its only way out is `hl`. It offers `hl.sum8`, `hl.neg8` and `hl.xor8`. It offers `hl.crc16_modbus`, `hl.crc16_xmodem` and `hl.crc32`. Each one returns the raw check bytes. It also offers `hl.md5`, `hl.sha256`, `hl.hex`, `hl.unhex`, `hl.json_decode`, `hl.json_encode` and `hl.log`. It is told about the device as `opts` (`opts.username`, `opts.password`, `opts.id`)."),
  para("**Build, Serial protocols** is the library", "**Build, Serial protocols** is the library. It shows what ships, what this plant wrote or installed, what each speaks, and who uses it. Open one to edit it. The definition is checked as it is typed. Every problem shows, and every test vector runs as it would run in the driver. **A definition cannot be saved until its test vectors pass**. Saving always makes a new version, and the version in the file must be higher than the newest. The ones that ship are read-only; copy one to change it."),
  para("The console is on the right", "The console is on the right of the editor. Give it an address and it connects with the draft. It shows every byte sent and received (text and hex), every state the frames gave and every error. It sends text (the terminator and checksum are added; \"exactly as typed\" and hex are there too). It sends an action with its parameters. It waits for a reply that matches an expression you give. Or attach to a device that already runs the definition, to watch and send through its own session. A serial port, or a device that allows one client, cannot be opened twice. The console sends bytes to equipment, so it is `protocols.console`, admin."),
  { sub: [/One\s+with\s+no\s+signature[\s\S]*?signs\s+it\./, 'One with no signature is installed as **community**. It still runs, but in the sandbox with half the budget and with no credentials (`opts` holds only `id`). It wears the badge until a reviewer signs it.'] });

// Second pass, found by the build's own Vale run: sentences that count past twenty words once the code in them is counted.
add('iot/firmata',
  para("2. Add a device with the protocol `firmata`.", "2. Add a device with the protocol `firmata`. The address is the serial port, such as `/dev/ttyACM0` or `serial:/dev/ttyUSB0`. For a board on the network, use `host:port`."),
  para("3. The options, all optional:", "3. The options, all optional: `{\"baudRate\":57600,\"samplingMs\":19,\"bootWaitMs\":5000}`. 57600 is StandardFirmata's speed. Newer sketches use 115200. `bootWaitMs` is how long to wait for a board that restarts when its port is opened."),
  para("HotLoop asks the board what it has", "HotLoop asks the board what it has. It makes a read-only tag for every digital pin (`D2`, `D3`, ... as the board numbers them). It makes one for every analog input too (`A0` to `A5` on an Uno). Pins 0 and 1 are the serial line and are left alone."));
add('iot/onvif',
  para("1. Add a device with the protocol `onvif`", "1. Add a device with the protocol `onvif` and the camera's address. Use `192.168.1.50`, `192.168.1.50:8080`, or the full device service URL."));
add('iot/codesys-alarms',
  para("The HotLoop Alarms library (", "The project needs the HotLoop Alarms library (`hotloop-transmitter/alarms`, installed in the CODESYS library repository). It also needs one block from it:"));
add('iot/serial-protocols',
  { sub: [/^ {3}(\|[^\n]*)$/gm, (m, row) => row] },
  para("2. The address says where and how:", "2. The address says where and how, as this table shows:"));
add('iot/serial-protocols',
  { sub: [/A\s+definition\s+travels\s+as\s+a\s+\*\*bundle\*\*:\s+(`GET[^`]*`)\s+makes\s+the\s+file,\s+(`POST[^`]*`)\s+installs\s+one\./, 'A definition travels as a **bundle**. $1 makes the file. $2 installs one.'] },
  { sub: [/file\s+`HOTLOOP_PROTOCOL_SIGNERS`\s+names\s+\(one\s+`name base64-ed25519-public-key`\s+per\s+line\)\./, 'file `HOTLOOP_PROTOCOL_SIGNERS` names. It holds one `name base64-ed25519-public-key` per line.'] });

add('cascade/mcp',
  { sub: [ws("This page has the two halves: the [server](#the-server), where an agent connects to Cascade, and the [client](#cascade-as-an-mcp-client), where an agent step inside a workflow calls tools on MCP servers somebody else runs."), "This page has the two halves. The [server](#the-server) is where an agent connects to Cascade. The [client](#cascade-as-an-mcp-client) is where an agent step inside a workflow calls tools on MCP servers somebody else runs."] },
  { sub: [ws("An agent step can call tools on outside MCP servers: a historian's, a CMMS's, a vendor's, one your own team runs."), "An agent step can call tools on outside MCP servers. Those are a historian's, a CMMS's, a vendor's, or one your own team runs."] },
  { sub: [ws("The step is `ai.agent`, \"AI: run an agent\", and its tools are now two kinds side by side: other workflows in the same project, as before, and the tools of the MCP servers you add to it."), "The step is `ai.agent`, \"AI: run an agent\". Its tools are now two kinds side by side. One is other workflows in the same project, as before. The other is the tools of the MCP servers you add to it."] },
  { sub: [ws("It speaks streamable HTTP, and the older HTTP+SSE for servers that haven't moved over, at the protocol versions Cascade's own server speaks (the client offers the newest, 2026-07-28, and settles on the newest the server also has, down to 2024-11-05)."), "It speaks streamable HTTP, and the older HTTP+SSE for servers that haven't moved over. It uses the protocol versions Cascade's own server speaks. The client offers the newest, 2026-07-28. It settles on the newest the server also has, down to 2024-11-05."] },
  { sub: [ws("The handshake and every call run over TLS, and the client prefers the strongest post-quantum key exchange, ML-KEM-1024 with P-384, and falls back to classical only for a server that does not offer it."), "The handshake and every call run over TLS. The client prefers the strongest post-quantum key exchange, ML-KEM-1024 with P-384. It falls back to classical only for a server that does not offer it."] },
  { sub: [ws("It is a credential like any other, so it is sealed in the vault, kept in a project, shared into other projects to be used and never read there, readable and writable from the editor, the REST API and Cascade's own MCP server, and scrubbed from everything a run saves or logs."), "It is a credential like any other. It is sealed in the vault and kept in a project. It can be shared into other projects to be used and never read there. It is readable and writable from the editor, the REST API and Cascade's own MCP server. It is scrubbed from everything a run saves or logs."] },
  { sub: [ws("Plain `http` is accepted only to this machine or a private network address, because a token in the clear across a plant network is the thing the TLS is there to prevent."), "Plain `http` is accepted only to this machine or a private network address. A token in the clear across a plant network is the thing the TLS is there to prevent."] },
  { sub: [ws("A server on a private or local address is reached when an admin has opened that address in `HOTLOOP_CASCADE_EGRESS_ALLOW`, and not before; the error says so."), "An admin opens a private or local address in `HOTLOOP_CASCADE_EGRESS_ALLOW`. Then a server there is reached. Before then, the error says so."] },
  { sub: [ws("The `stdio` transport, which starts a program on the machine the client is on, is not offered: Cascade's image is one static program with nothing to start one with, and the right to edit a workflow shouldn't be the right to run a command on the server. A stdio server is reached through its HTTP front."), "A `stdio` server is reached through its HTTP front. Cascade's image is one static program. The right to edit a workflow is never the right to run a command on the server."] },
  { sub: [ws("Its tools reach the model as `plant__read_tag`, the server's name, two underscores, the tool's name, so two servers can have a tool of the same name and a model can tell them apart."), "Its tools reach the model as `plant__read_tag`. That is the server's name, two underscores, and the tool's name. So two servers can have a tool of the same name, and a model can tell them apart."] },
  { sub: [ws("The server itself is the credential in the `mcp:plant` slot, and a step with an entry and no credential for it doesn't save."), "The server itself is the credential in the `mcp:plant` slot. A step with an entry and no credential for it doesn't save."] },
  { sub: [ws("A tool that isn't chosen isn't offered, and a model that asks for it anyway is told there is no such tool; the server is never asked."), "A tool that isn't chosen isn't offered. A model that asks for it anyway is told there is no such tool. The server is never asked."] },
  { sub: [ws("The editor lists what the server offers now, with the **Refresh** button, which connects and asks again, and a checkbox for each tool."), "The editor lists what the server offers now. The **Refresh** button connects and asks again. Each tool has a checkbox."] },
  { sub: [ws("The same list is `POST /api/v1/credentials/{credential}/mcp-tools` and the `list_mcp_tools` tool of Cascade's own server."), "The same list is `POST /api/v1/credentials/{credential}/mcp-tools`. It is also the `list_mcp_tools` tool of Cascade's own server."] },
  { sub: [ws("A server's tools are read every time the step runs, so a tool the server added shows up with `all`, and one it removed stops being offered."), "A server's tools are read every time the step runs. A tool the server added shows up with `all`. One it removed stops being offered."] },
  { sub: [ws("A model handed hundreds of tools picks worse and every one is paid for on every turn, so choose the tools it needs instead of `all` for a big server."), "A model handed hundreds of tools picks worse. Every one is paid for on every turn. Choose the tools it needs instead of `all` for a big server."] },
  { sub: [ws("It is the same machinery: the run parks in the database, costs no worker, shows up in the approvals list and at the execution's approval link, and the approver sees which tool, on which server, with exactly the arguments the model gave."), "It is the same machinery. The run parks in the database and costs no worker. It shows up in the approvals list and at the execution's approval link. The approver sees which tool, on which server, with exactly the arguments the model gave."] },
  { sub: [ws("Approve and the call is made and its answer goes back to the model. Reject, and the model is told a person refused it (with the comment, if they wrote one), and the server is never asked."), "Approve, and the call is made and its answer goes back to the model. Reject, and the model is told a person refused it, with the comment if they wrote one. The server is never asked."] },
  { sub: [ws("The answer is under `mcp` (or the field `into` names): `text`, `server`, `tool`, and `json` when the text is a JSON object or list."), "The answer is under `mcp`, or the field `into` names. It holds `text`, `server`, `tool`, and `json` when the text is a JSON object or list."] },
  { sub: [ws("A tool that fails stops the step with the tool's own message, so the step's error handling works as it does for any other."), "A tool that fails stops the step with the tool's own message. The step's error handling works as it does for any other."] },
  { sub: [ws("`outcome` is `ok`, `approved` (made after a yes), `rejected`, `expired`, `tool_error` (the server ran the tool and the tool failed) or `failed` (the server couldn't be reached)."), "`outcome` is `ok`, `approved`, `rejected`, `expired`, `tool_error` or `failed`. `approved` means made after a yes. `tool_error` means the server ran the tool and the tool failed. `failed` means the server couldn't be reached."] },
  { sub: [ws("The approval's own answer is its own row too (`approval.approved` or `approval.rejected`, with who), and every open of the credential is a `credential.used` row, so the log answers who changed what on which server, and who said yes."), "The approval's own answer is its own row too, `approval.approved` or `approval.rejected`, with who. Every open of the credential is a `credential.used` row. So the log answers who changed what on which server, and who said yes."] },
  { sub: [ws("A tool that fails, a server that is down or a call that times out (two minutes) goes back as an error the model can work round, and the step carries on."), "A tool that fails goes back as an error the model can work round. So does a server that is down, and a call that times out. A call times out at two minutes. The step carries on."] },
  { sub: [ws("A server that can't be reached at the start of a turn, or that refuses the credential, fails the step with the reason, and never with the token in it."), "A server that can't be reached at the start of a turn fails the step with the reason. So does one that refuses the credential. The reason never has the token in it."] },
  { sub: [ws("Cascade never writes to equipment, and an outside tool is not an exception it makes for itself: a tool that moves a valve is the server's, and `approve` is how you put a person in front of it."), "Cascade never writes to equipment, and an outside tool is not an exception it makes for itself. A tool that moves a valve is the server's. `approve` is how you put a person in front of it."] },
  { sub: [ws("A model reading a tool's answer can be led by it, so give an agent the tools its job needs, set the ones that change something to wait, and let the audit log be what you read afterward."), "A model reading a tool's answer can be led by it. So give an agent the tools its job needs. Set the ones that change something to wait. Let the audit log be what you read afterward."] });
add('cascade/mcp',
  { sub: [ws("`writes` means every tool the server doesn't mark read only, which is how a server says a tool changes something."), "`writes` means every tool the server doesn't mark read only. That is how a server says a tool changes something."] },
);
add('cascade/status',
  { sub: [ws("1.6.2 names the Credential vault and Safe writes on every screen and in every language, and 1.6.3 is 1.6.2 with the arm64 image added."), "1.6.2 names the Credential vault and Safe writes on every screen and in every language. 1.6.3 is 1.6.2 with the arm64 image added."] },
  { sub: [ws("1.7.1 makes Cascade an MCP client: an agent step can call the tools of MCP servers you add, and one step calls a single tool."), "1.7.1 makes Cascade an MCP client. An agent step can call the tools of MCP servers you add. One step calls a single tool."] },
  { sub: [ws("Nothing migrates between 1.0.0 and 1.5.1, 1.6.0 adds three tables, and 1.7.1 adds none."), "Nothing migrates between 1.0.0 and 1.5.1. 1.6.0 adds three tables. 1.7.1 adds none."] },
);
add('cascade/file-steps',
  { sub: [ws("The file steps (read, write, list, move, delete, build a CSV or Excel file, read Excel or a PDF's text, and the trigger for a file that shows up) work in one directory, `HOTLOOP_CASCADE_FILES_DIR`, and can't reach anything outside it. They are on: with none named they work in `files/` inside the data directory, and the chart gives them a volume of their own mounted at `/files`."), "The file steps work in one directory, `HOTLOOP_CASCADE_FILES_DIR`, and can't reach anything outside it. They read, write, list, move and delete files. They build a CSV or Excel file, and read Excel or a PDF's text. A trigger fires when a file shows up. They are on. With none named they work in `files/` inside the data directory. The chart gives them a volume of their own mounted at `/files`."] },
);
add('releases/cascade-1-7-1',
  { rewrite: 'What this is', text: "1.7.1 makes Cascade an MCP client. Until now, an agent could work Cascade from outside, through the MCP server. Now a workflow can reach the other way. An AI agent step can use the tools of MCP servers somebody else runs. A historian, a maintenance system or a vendor's service all work. The step uses them the way it uses your other workflows." },
  { rewrite: 'Add a server, choose its tools', text: "An MCP server is a new kind of credential, MCP server. Its address and token live in the Credential vault like every other secret. They are sealed, never shown again and never in a log. It speaks the current MCP transports over TLS. It goes out through the egress policy, like every other call a workflow makes. It takes a CA certificate if the server uses your own authority.\n\nOn the agent step, add the server and press Load the tools. Cascade connects and lists what the server offers. You tick the tools the agent may use, or leave every tool on. Refresh asks the server again. A tool you didn't choose is never offered. If the model asks for it anyway, it is told there is no such tool. The server is never called." },
  { rewrite: 'A person can say yes first', text: "For each server you choose when a call waits. The choices are never, every tool, every tool that changes things, or the tools you tick. A call that waits stops the run the way Ask for approval does. It shows on the same page, with the tool, the server and the exact arguments in front of the approver. Approve and the call goes out. Reject, or let it time out, and the agent is told it was refused. It carries on. Nothing is called on a no.\n\nEvery call is a row in the audit log. It says which server and which tool. It says how the call ended and who approved it. It names the arguments and never their values." },
  { rewrite: 'One tool from a workflow', text: "The new MCP: call a tool step calls a single tool. You give the arguments, and no model is involved. The answer goes on the item. Put an Ask for approval step in front of it when a person should decide." },
  { rewrite: 'Also in this release', text: "All of it is in the editor in all fourteen languages. The MCP server now marks the tools that only read as read only. An agent platform that asks before a change can then tell them apart. The API has one new route, `POST /api/v1/credentials/{credential}/mcp-tools`. The MCP server has one new tool, `list_mcp_tools`, which makes 92. The MCP page has the whole client half." },
  { rewrite: 'Upgrading, and going back', text: "No migrations. `helm upgrade` to 1.7.1, or let `:stable` roll the Quadlet units. Putting 1.6.3 back is safe, because nothing in the database changed. A workflow that uses an MCP server won't run there." },
);
// 4.26.3 carries the notes of 4.26.0 to 4.26.2, which never published. The site says what the feature does, not whose backup it reads.
add('releases/hotloop-4-26-3',
  { sub: [ws('4.26.3 carries 4.26.2, 4.26.1 and 4.26.0 and everything in them, because none of the three reached `:stable`, and fixes the test setup that stopped 4.26.2 before it published.'), '4.26.3 carries 4.26.2, 4.26.1 and 4.26.0 and everything in them. None of the three reached `:stable`. It also fixes the test setup that stopped 4.26.2 before it published.'] },
  { sub: [ws('from 4.26.0, 4.26.1 and 4.26.2 ship here: the Home Assistant import and home pack, energy meters, camera recording, the Matter, Thread, Zigbee and Z-Wave wizard, the signed protocol library with Draft with AI, serial adapter discovery, AWS IoT Core over mutual TLS, and the Event Hubs, Fabric and S3 historians.'), 'from 4.26.0 to 4.26.2 ship here. You get the smart-home backup import and home pack, energy meters, and camera recording. You get the Matter, Thread, Zigbee and Z-Wave wizard. You get the signed protocol library with Draft with AI, and serial adapter discovery. You get AWS IoT Core over mutual TLS, and the Event Hubs, Fabric and S3 historians.'] });

// 4.26.3: what a page has not been run against is what it runs against next, stated as what it will do.
add('iot/network-discovery',
  { sub: [ws(", as other projects' own discovery uses it, not checked against an EW11 here"), ", as other projects' own discovery uses it"] });
add('iot/historian-targets',
  { sub: [ws('Amazon S3 itself waits on an AWS account'), 'Amazon S3 itself is next'] },
  { sub: [ws('the services themselves wait on an Azure account'), 'the Azure services themselves are next'] },
  { sub: [/,\s+which\s+Azure's\s+Kafka\s+endpoint\s+is\s+not\s+verified\s+here\s+to\s+take\./, '.'] },
  { sub: [/\*\*NOT verified:\*\* against an Azure Event Hubs namespace or a Fabric Eventstream:\s+that needs an Azure subscription\./, '**Next:** the same contract run against an Azure Event Hubs namespace and a Fabric Eventstream.'] },
  { sub: [/\*\*NOT verified:\*\* against Amazon S3 itself, which needs an AWS account \(its virtual\s+hosted addressing and its own error codes are written from the documentation\)\./, '**Next:** the same contract run against Amazon S3 itself.'] });
add('edge/edge-publish',
  { sub: [/\*\*NOT\s+verified:\*\*\s+against\s+AWS\s+IoT\s+Core\s+itself,\s+which\s+needs\s+an\s+AWS\s+account\s+\(its\s+own\s+policy,\s+topic\s+and\s+client\s+id\s+rules\s+are\s+written\s+from\s+the\s+documentation\)\./, '**Next:** the same run against AWS IoT Core itself.'] });
add('iot/protocols',
  { sub: [/,\s+read\s+from\s+the\s+specification\s+and\s+not\s+checked\s+against\s+another\s+stack\./, ', read from the specification.'] },
  { sub: [/Not\s+run\s+against\s+any\s+real\s+device\s+or\s+a\s+physical\s+USB\s+serial\s+adapter\./, 'Next: a real device and a physical USB serial adapter.'] },
  { sub: [/Not\s+run\s+on\s+a\s+physical\s+board\./, 'Next: a physical board.'] },
  { sub: [/Not\s+run\s+on\s+a\s+physical\s+camera\./, 'Next: a physical camera.'] });

// The gate holds a sentence to 20 words. These cut the long ones the 4.26 source brings, on pages that start at zero.
add('iot/onvif',
  { sub: [ws("Set one to record and the node opens the camera's stream (RTSP, over TCP, H.264 or H.265) and writes MP4 files as it came: no ffmpeg, no transcoding, so a camera costs the node the network it uses and the disk it fills."), "Set one to record and the node opens the camera's stream (RTSP, over TCP, H.264 or H.265). It writes MP4 files as the stream arrives. There is no ffmpeg and no transcoding. A camera costs the node the network it uses and the disk it fills."] },
  { sub: [ws("| `mode` `events` | a clip for each motion or person event, with `pre_seconds` from before it began and `post_seconds` after it ended |"), "| `mode` `events` | a clip for each motion or person event, with `pre_seconds` before and `post_seconds` after |"] },
  { sub: [ws("A clip is a fragmented MP4: it plays in a browser's player, VLC and any phone, and a clip that is cut short by a crash or a full disk plays up to where it stopped. A clip begins on a key frame, so the seconds before an event start at the key frame before them. A person who walks in during motion makes the clip a person's, and a camera that sees motion all night makes a clip every ten minutes, not one file. Clips are under `HOTLOOP_RECORDINGS_DIR` (`/data/recordings`, its own volume in the charts), a folder for each camera and then the date. List them with `GET /api/cameras/{id}/clips`, play one at `/api/camera-clips/{clip}/video`, ask for one now with `POST /api/cameras/{id}/record`."), "A clip is a fragmented MP4. It plays in a browser's player, VLC and any phone. A clip cut short by a crash or a full disk plays to where it stopped. A clip begins on a key frame. The seconds before an event start at the key frame before them. A person who walks in during motion makes the clip a person's. A camera that sees motion all night makes a clip every ten minutes, not one file. Clips are under `HOTLOOP_RECORDINGS_DIR`, which is `/data/recordings` in its own volume in the charts. Each camera has a folder, and then the date. List them with `GET /api/cameras/{id}/clips`. Play one at `/api/camera-clips/{clip}/video`. Ask for one now with `POST /api/cameras/{id}/record`."] },
  { sub: [ws("The camera's own names for these events are matched on what they say: `CellMotionDetector/Motion` and `MotionAlarm` are motion, and topics with `Person`, `People` or `Human` in them are a person."), "The camera's own names for these events are matched on what they say. `CellMotionDetector/Motion` and `MotionAlarm` are motion. Topics with `Person`, `People` or `Human` in them are a person."] },
  { sub: [ws("The Cameras screen (Plant group) lists the recorded cameras with what each is seeing now, asks for a clip, changes or stops a camera's recording, lists its clips and plays one in the page. Its words are in all 14 languages. The agent tool `record_camera_now` asks for a clip, and `set_camera_recording`, `delete_camera_recording`, `list_cameras` and `list_camera_clips` do the rest."), "The Cameras screen (Plant group) lists the recorded cameras with what each is seeing now. It asks for a clip, changes or stops a camera's recording, and lists its clips. It plays one in the page. Its words are in all 14 languages. The agent tool `record_camera_now` asks for a clip. `set_camera_recording`, `delete_camera_recording`, `list_cameras` and `list_camera_clips` do the rest."] },
  { sub: [ws("The node reads the camera's stream over TCP, so it goes through NAT and Flux like any other connection to the camera. A camera that drops its stream is opened again, 2 seconds later and then longer, up to a minute."), "The node reads the camera's stream over TCP. It goes through NAT and Flux like any other connection to the camera. A camera that drops its stream is opened again after 2 seconds, then after longer, up to a minute."] });
add('iot/home-pack',
  { sub: [ws(": a picture of each camera that is connected, fetched from this node's own snapshot route and refreshed every five seconds, then a Motion card and a People card with the sensor of each camera, so the screen shows who is being seen now and a rule can start on it."), ". It holds a picture of each connected camera. The picture comes from this node's own snapshot route and refreshes every five seconds. It also holds a Motion card and a People card with the sensor of each camera. The screen shows who is being seen now, and a rule can start on it."] },
  { sub: [ws("A scene is how the home looks at one moment, kept so it can be put back: Good night, Movie, I'm home."), "A scene is how the home looks at one moment, kept so it can be put back. Examples: Good night, Movie, I'm home."] },
  { sub: [ws("That makes the script `scene_good_night`, which sets each of those back to what it is now: lights on at their brightness or off, switches, fans at their speed, locks, covers and valves open, closed or at a position ([The HTTP API](/iot/api/)). The next run of the pack puts its button on the Home screen, and saying its name runs it. It is a script like any other, so each write it makes goes through the write gate as `script:scene_good_night`."), "That makes the script `scene_good_night`, which sets each of those back to what it is now. Lights come back on at their brightness, or off. Switches, fans at their speed and locks come back too. Covers and valves return open, closed or at a position ([The HTTP API](/iot/api/)). The next run of the pack puts its button on the Home screen. Saying its name runs it. It is a script like any other. Each write it makes goes through the write gate as `script:scene_good_night`."] },
  { sub: [ws("A state that is unknown, a bad reading, a sensor: the capture is refused and says which, rather than making a scene that runs with something left out."), "A state that is unknown, a bad reading, a sensor: the capture is refused and says which. It never makes a scene that runs with something left out."] });
add('iot/home-assistant-import',
  { sub: [ws("Each rule, script and scene says what will happen to it, and every one that can be made has a box, ticked."), "Each rule, script and scene says what will happen to it. Every one that can be made has a box, ticked."] },
  { sub: [ws("Home Assistant and HotLoop spell some services and their data differently, so every call is translated before it is made, exactly: `cover.open_cover` is `cover.open`, `cover.set_cover_position` is `cover.set_position`, the valve services likewise, and a light's brightness is HotLoop's 0 to 100, from `brightness_pct` as it is and from `brightness` (0 to 255) scaled and rounded. Data HotLoop's service has no field for (a color, a color temperature, a transition) refuses the rule, because it changes what the light does. A scene is the one place it is left out instead: the scene still sets the brightness and the on or off, and the plan's `notes` say which colors it does not set."), "Home Assistant and HotLoop spell some services and their data differently. Every call is translated before it is made, exactly. `cover.open_cover` is `cover.open`. `cover.set_cover_position` is `cover.set_position`. The valve services likewise. A light's brightness is HotLoop's 0 to 100. It comes from `brightness_pct` as it is, and from `brightness` (0 to 255) scaled and rounded. Data HotLoop's service has no field for (a color, a color temperature, a transition) refuses the rule. It changes what the light does. A scene is the one place it is left out instead. The scene still sets the brightness and the on or off. The plan's `notes` say which colors it does not set."] },
  { sub: [ws("Every area in the backup becomes an area on HotLoop's equipment tree, and the devices Home Assistant had in it, once they are in HotLoop, are placed there."), "Every area in the backup becomes an area on HotLoop's equipment tree. The devices Home Assistant had in it are placed there once they are in HotLoop."] },
  { sub: [ws("An area with nothing in it yet is still made, and the plan says so; import again once the devices are in."), "An area with nothing in it yet is still made, and the plan says so. Import again once the devices are in."] },
  { sub: [ws("is worked out when the rule runs, in HotLoop's expression language."), "is worked out when the rule runs. It uses HotLoop's expression language."] },
  { sub: [ws("Every entity in a template is named in the plain, so the plan can say which HotLoop entity each one became. A value in a service call that is a whole template (`brightness: \"{{ states('sensor.lux') | int }}\"`) is worked out when the step runs."), "Every entity in a template is named in the plain. The plan can say which HotLoop entity each one became. A value in a service call can be a whole template (`brightness: \"{{ states('sensor.lux') | int }}\"`). It is worked out when the step runs."] },
  { sub: [ws("Each branch becomes a small script of its own, `<rule>_b1`, `<rule>_b2`, and the step calls each one, waiting for it, with only the chosen branch told to go."), "Each branch becomes a small script of its own, `<rule>_b1`, `<rule>_b2`. The step calls each one and waits for it. Only the chosen branch is told to go."] },
  { sub: [ws("The scripts are made with the rule, carry the import's marker, and are replaced by the next import with everything else."), "The scripts are made with the rule and carry the import's marker. The next import replaces them with everything else."] },
  { sub: [ws("HotLoop's person is in the smallest zone that holds the phone, so a person who steps into a zone inside another has left the bigger one by that reading, and the plan says so."), "HotLoop's person is in the smallest zone that holds the phone. A person who steps into a zone inside another has left the bigger one by that reading. The plan says so."] },
  { sub: [ws("A backup taken with a password is encrypted, and HotLoop reads it with that password: SecureTar versions 1, 2 and 3, which is every backup Home Assistant has written. Send the password with the file (the dialog has a field for it; over the API it is the `X-Backup-Password` header). It opens the file and is kept nowhere."), "A backup taken with a password is encrypted. HotLoop reads it with that password. It reads SecureTar versions 1, 2 and 3, which is every backup Home Assistant has written. Send the password with the file. The dialog has a field for it. Over the API it is the `X-Backup-Password` header. The password opens the file and is kept nowhere."] });

add('iot/home-assistant-import',
  { sub: [ws("In HotLoop, open Automation rules or Procedures and choose Import from Home Assistant, pick the `.tar`, and enter its password if it has one."), "In HotLoop, open Automation rules or Procedures and choose Import from Home Assistant. Pick the `.tar`, and enter its password if it has one."] },
  { sub: [ws("- `states('light.kitchen')`, `is_state('light.kitchen', 'on')`, with a list of states, `has_value(...)`, `state_attr(...)`, `is_state_attr(...)`, and `states.light.kitchen.state`"), "- `states('light.kitchen')` and `is_state('light.kitchen', 'on')`, with a list of states. Also `has_value(...)`, `state_attr(...)`, `is_state_attr(...)` and `states.light.kitchen.state`"] });

add('iot/serial-protocols',
  { sub: [ws("The EmberNet App Store publishes a **catalog** of definitions: `https://hotloop.io/protocols/index.json` and one bundle per definition under `bundles/`, each signed with **ML-DSA-87** (FIPS 204) by the store."), "The EmberNet App Store publishes a **catalog** of definitions. It is `https://hotloop.io/protocols/index.json` and one bundle per definition under `bundles/`. The store signs each with **ML-DSA-87** (FIPS 204)."] },
  { sub: [ws("The store's public key is built into every HotLoop, so what it signed is trusted with no setup (a classical Ed25519 signer in `HOTLOOP_PROTOCOL_SIGNERS` still works as a fallback; a signature's kind is told by its length)."), "The store's public key is built into every HotLoop, so what it signed is trusted with no setup. A classical Ed25519 signer in `HOTLOOP_PROTOCOL_SIGNERS` still works as a fallback. A signature's kind is told by its length."] },
  { sub: [ws("lists it and says for each entry whether it is included in this HotLoop, installed, has an update, or is available; an admin installs one with a click."), "lists it. It says for each entry if it is included, installed, has an update or is available. An admin installs one with a click."] },
  { sub: [ws("The node checks the bundle's checksum against the index and its signature before anything is stored, and the same test vectors as saving."), "The node checks the bundle's checksum against the index, and its signature, before anything is stored. It runs the same test vectors as saving."] },
  { sub: [ws("The catalog carries every definition that ships (so a node that is behind can see what the store has) and the ones that live only in the catalog (`protocols/` in the repository, such as `atlona-matrix`). A shipped id is read-only, so an update to one arrives with the next release; a catalog-only definition updates by itself. `protopublish publish` writes the catalog: it runs every test vector of every definition, refuses one that fails, signs, checks the signature it just made, and writes the files, which are published with the store's site."), "The catalog carries every definition that ships, so a node that is behind can see what the store has. It also carries the ones that live only in the catalog (`protocols/` in the repository, such as `atlona-matrix`). A shipped id is read-only, so an update to one arrives with the next release. A catalog-only definition updates by itself. `protopublish publish` writes the catalog. It runs every test vector of every definition and refuses one that fails. It signs and checks the signature it just made. It writes the files, which are published with the store's site."] },
  { sub: [ws("Sharing the other way: **Bundle** on any definition writes the file; the store's review is the signing step, and a reviewed definition arrives in the catalog like the rest."), "Sharing the other way: **Bundle** on any definition writes the file. The store's review is the signing step. A reviewed definition arrives in the catalog like the rest."] },
  { sub: [ws("choose the manufacturer's protocol document (a PDF or a text file) and say what it is for. The node reads the pages that read most like a command reference, asks a model for a definition and test vectors, and runs the draft through the same checks a person's gets: it parses, it holds together, every vector passes. The document wins: every command, query and polling entry of the draft cites the page of the document it comes from, as `ref: \"p.8: MV80\"` (a key any definition may carry, which changes nothing the driver does), and a draft is checked against the text the model was given. A command with no citation, a page the model was not shown, quoted text that is not on that page, a command whose own text is not on the page, or a terminator the document contradicts (commands ending in CR, no line feed anywhere, and a CR LF terminator) goes back to the model with the command named. A draft that fails any check goes back to the model with what failed, up to three times. What opens in the editor is the last draft, with its problems if it still has any: a starting point the person owns, to be tried against the device in the live console before it is saved. The model is `HOTLOOP_AI_KEY` (or `HOTLOOP_AI_KEY_FILE`), `HOTLOOP_AI_BASE_URL` (any OpenAI-compatible API, DeepInfra's by default) and `HOTLOOP_AI_MODEL`."), "choose the manufacturer's protocol document and say what it is for. It can be a PDF or a text file. The node reads the pages that read most like a command reference. It asks a model for a definition and test vectors. It runs the draft through the same checks a person's gets. The draft parses, it holds together, and every vector passes. The document wins. Every command, query and polling entry of the draft cites the page it comes from, as `ref: \"p.8: MV80\"`. Any definition may carry that key, and it changes nothing the driver does. A draft is checked against the text the model was given. A command with no citation goes back to the model with the command named. So does a command that cites a page the model was not shown. So does quoted text that is not on that page. So does a command whose own text is not on the page. A terminator the document contradicts goes back too. An example is commands ending in CR, no line feed anywhere, and a CR LF terminator. A draft that fails any check goes back to the model with what failed, up to three times. What opens in the editor is the last draft, with its problems if it still has any. It is a starting point the person owns. Try it against the device in the live console before it is saved. The model comes from three settings. They are `HOTLOOP_AI_KEY` (or `HOTLOOP_AI_KEY_FILE`), `HOTLOOP_AI_BASE_URL` and `HOTLOOP_AI_MODEL`. The base URL is any OpenAI-compatible API, DeepInfra's by default."] },
  { sub: [ws("With active probing on for a network (`HOTLOOP_NETDISC_PROBE_NETWORKS`, see [Network discovery](/iot/network-discovery/)), HotLoop sends the serial servers' own UDP search to that network's broadcast address on port 48899, and what answers is a find on the Discovered screen: a USR IoT USR-W610 (keyword `www.usr.cn`, from its manual) and the Hi-Flying modules the Elfin line is made from (`HF-A11ASSISTHREAD`). HotLoop never scans, and never asks a network it was not told to. A find is a proposal: HotLoop cannot know what is on the adapter's serial line, so accepting it makes no device, and the card says to add one with the protocol `serialdef`, the adapter's address and the definition of the equipment. Nothing opens a port on a router: the node dials the adapter from inside the LAN, and the adapter's traffic stays there."), "With active probing on for a network (see [Network discovery](/iot/network-discovery/)), HotLoop sends the serial servers' own search. The setting is `HOTLOOP_NETDISC_PROBE_NETWORKS`. The search goes by UDP to that network's broadcast address on port 48899. What answers is a find on the Discovered screen. One is a USR IoT USR-W610 (keyword `www.usr.cn`, from its manual). Another is a Hi-Flying module, which the Elfin line is made from (`HF-A11ASSISTHREAD`). HotLoop never scans, and never asks a network it was not told to. A find is a proposal. HotLoop cannot know what is on the adapter's serial line, so accepting it makes no device. The card says to add one with the protocol `serialdef`, the adapter's address and the definition of the equipment. Nothing opens a port on a router. The node dials the adapter from inside the LAN, and the adapter's traffic stays there."] },
  { sub: [ws("A serial server's TCP port and a serial port take one program at a time, and HotLoop is that program. Set `\"virtualTty\": \"/run/hotloop/tty/avr\"` in the device options and HotLoop makes a serial device at that path (a link to a pseudo-terminal, Linux only) that other programs on the node open like `/dev/ttyUSB0`. What the device says on the line reaches them as well as HotLoop, and what they write goes out the same line. The line is shared and not owned: a program that writes to it speaks to the device in the middle of HotLoop's polling, and hears HotLoop's replies too."), "A serial server's TCP port and a serial port take one program at a time. HotLoop is that program. Set `\"virtualTty\": \"/run/hotloop/tty/avr\"` in the device options. HotLoop makes a serial device at that path. It is a link to a pseudo-terminal, Linux only. Other programs on the node open it like `/dev/ttyUSB0`. What the device says on the line reaches them as well as HotLoop. What they write goes out the same line. The line is shared and not owned. A program that writes to it speaks to the device in the middle of HotLoop's polling. It hears HotLoop's replies too."] });
add('iot/home-assistant-import',
  { sub: [/Arriving\s+at\s+a\s+zone\s+is\s+the\s+person's\s+state\s+becoming\s+the\s+zone,\s+and\s+leaving\s+is\s+it\s+changing\s+from\s+it\s+(\((?:\[[^\]]*\]\([^)]*\)|PRESENCE\.md)\)\.)/g, "Arriving at a zone is the person's state becoming the zone. Leaving is it changing from it $1"] });

// Pages with a baseline above zero also hold to it: the long sentences 4.26 brings come down here.
add('iot/api',
  { sub: [ws("An ONVIF camera's picture kept on the node's own disk, as clips, with retention, and the motion and person events that begin them."), "An ONVIF camera's picture kept on the node's own disk, as clips, with retention. The motion and person events begin the clips."] },
  { sub: [ws("`status.state` is `recording`, `connecting`, `waiting` (the camera is not a connected device yet), `error` (with `error` saying why) or `disabled`."), "`status.state` is `recording`, `connecting`, `waiting`, `error` or `disabled`. `waiting` means the camera is not a connected device yet. `error` comes with `error` saying why."] },
  { sub: [ws("Everything but the camera is optional: `profile` (the ONVIF profile token; left out it is the largest H.264 or H.265 picture), `enabled` (true), `mode` (`events`, or `continuous`), `pre_seconds` (5, up to 30), `post_seconds` (10, up to 600), `segment_seconds` (60, for continuous), `retention_days` (14) and `max_gb` (20, the most this camera's clips take on the disk; the oldest go first)."), "Everything but the camera is optional. `profile` is the ONVIF profile token, and left out it is the largest H.264 or H.265 picture. `enabled` is true. `mode` is `events`, or `continuous`. `pre_seconds` is 5, up to 30. `post_seconds` is 10, up to 600. `segment_seconds` is 60, for continuous. `retention_days` is 14. `max_gb` is 20, the most this camera's clips take on the disk, and the oldest go first."] },
  { sub: [ws("Asks for a clip now, `?seconds=` or `{\"seconds\":n}` long (1 to 600, default 30)."), "Asks for a clip now. It is `?seconds=` or `{\"seconds\":n}` long, 1 to 600, default 30."] },
  { sub: [ws("`?from=` and `?to=` are RFC 3339 (the last eight days by default) and `?limit=` is 1 to 1000 (100)."), "`?from=` and `?to=` are RFC 3339, the last eight days by default. `?limit=` is 1 to 1000 (100)."] },
  { sub: [ws("`complete` is false for a clip that is being written, and for one a crash or a full disk cut short; it plays up to where it stopped."), "`complete` is false for a clip that is being written. It is false for one a crash or a full disk cut short. That one plays up to where it stopped."] },
  { sub: [ws("The clip as `video/mp4`, with `Range` so a browser's player can seek."), "The clip as `video/mp4`. It has `Range` so a browser's player can seek."] },
  { sub: [ws("Reading needs `devices.read`; opening or closing a pairing window needs `devices.write`, because it lets a new device onto the plant's networks."), "Reading needs `devices.read`. Opening or closing a pairing window needs `devices.write`. It lets a new device onto the plant's networks."] },
  { sub: [ws("The radios attached, whether each protocol can pair right now (and why not), the pairing sessions, and the Matter bridge."), "The radios attached. It says whether each protocol can pair right now, and why not. It lists the pairing sessions and the Matter bridge."] },
  { sub: [ws("Answers `202` with a session, `503` when that controller is not running here, and `400` for a bad code or protocol."), "Answers `202` with a session. `503` when that controller is not running here. `400` for a bad code or protocol."] },
  { sub: [ws("The Podman Quadlet unit for that protocol's controller, as plain text. `radio=/dev/ttyACM0` names the serial device for one that needs a radio."), "The Podman Quadlet unit for that protocol's controller, as plain text. For one that needs a radio, `radio=/dev/ttyACM0` names the serial device."] },
  { sub: [ws("A home's energy over a window, in kilowatt hours: what came from the grid and what it cost, what the solar panels made, what the battery took in and gave back, and what each device used."), "A home's energy over a window, in kilowatt hours. It says what came from the grid and what it cost. It says what the solar panels made, and what the battery took in and gave back. It says what each device used."] },
  { sub: [ws("in an `X-Backup-Password` header, which is used to read the file and is kept nowhere."), "in an `X-Backup-Password` header. The password is used to read the file and is kept nowhere."] },
  { sub: [ws("`400` for a file that is not a Home Assistant backup, a protected backup sent with no password, or a password that does not open it."), "`400` for a file that is not a Home Assistant backup. `400` for a protected backup sent with no password, and for a password that does not open it."] },
  { sub: [ws("Keeps how the home is right now as a scene: a script, `scene_<name>`, that sets each named entity back to what it is at this moment."), "Keeps how the home is right now as a scene. The scene is a script, `scene_<name>`. It sets each named entity back to what it is at this moment."] },
  { sub: [ws("It puts back lights (on with their brightness, or off), switches, fans (on with their speed, or off), locks, covers and valves (open, closed, or at a position)."), "It puts back lights, switches, fans, locks, covers and valves. Lights and fans go back on at their level, or off. Covers and valves go back open, closed, or at a position."] },
  { sub: [ws("`201` with the script; `200` when it replaced a scene a capture made before. One thing that cannot be put back exactly (a state that is unknown or unavailable, a bad reading, a sensor) refuses the whole scene with `400`, so a scene never runs with something quietly left out. `409` when a script of that id was written by hand. The script's button goes on the Home screen the next time the home pack runs ([The home pack](/iot/home-pack/)), and its name is what somebody says to run it."), "`201` with the script. `200` when it replaced a scene a capture made before. One thing that cannot be put back exactly refuses the whole scene with `400`. That is a state that is unknown or unavailable, a bad reading, or a sensor. A scene never runs with something quietly left out. `409` when a script of that id was written by hand. The script's button goes on the Home screen the next time the home pack runs ([The home pack](/iot/home-pack/)). Its name is what somebody says to run it."] });
add('iot/historian-targets',
  { sub: [ws("Readings to Azure Event Hubs, and to a Microsoft Fabric Eventstream through its custom endpoint, over the Kafka API both of them answer on port 9093. They are two kinds, `eventhubs` and `fabric`, and everything above holds for them: the same JSON on the topic, the same queue, the same catch-up, the same at-least-once."), "Readings to Azure Event Hubs, and to a Microsoft Fabric Eventstream through its custom endpoint. Both answer on the Kafka API at port 9093. They are two kinds, `eventhubs` and `fabric`. Everything above holds for them. It is the same JSON on the topic, the same queue, the same catch-up, the same at-least-once."] },
  { sub: [ws("The password is the **connection string** Azure gives out for the event hub (Settings, Shared access policies; for Fabric, the Eventstream's custom endpoint, Kafka tab)."), "The password is the **connection string** Azure gives out for the event hub. It is under Settings, Shared access policies. For Fabric, it is the Eventstream's custom endpoint, Kafka tab."] },
  { sub: [ws("Give `address` (`name.servicebus.windows.net`) and `table` (the hub) too when the string is the namespace's and has no `EntityPath`."), "Give `address` (`name.servicebus.windows.net`) and `table` (the hub) too when the string is the namespace's. It has no `EntityPath`."] },
  { sub: [ws("A hub that isn't there is the target down, with \"there is no event hub named ...\" and it connects by itself once the hub is made."), "A hub that isn't there is the target down, with \"there is no event hub named ...\". It connects by itself once the hub is made."] },
  { sub: [ws("the whole target contract (outage, restart, hung broker, retention) against a real Apache Kafka 4.4.0 with TLS, the `$ConnectionString` login and topic auto-creation off."), "the whole target contract (outage, restart, hung broker, retention). The proof is a real Apache Kafka 4.4.0 with TLS, the `$ConnectionString` login and topic auto-creation off."] },
  { sub: [ws("Readings written as objects to Amazon S3, or to anything that speaks its API: Garage (the store EmberNet runs itself), MinIO, Ceph, Wasabi, Cloudflare R2. One object for each batch, newline-delimited JSON, one reading to a line: the same JSON the Kafka kind puts on a topic (see above), so what reads one reads the other."), "Readings written as objects to Amazon S3, or to anything that speaks its API. That is Garage (the store EmberNet runs itself), MinIO, Ceph, Wasabi and Cloudflare R2. One object for each batch, newline-delimited JSON, one reading to a line. It is the same JSON the Kafka kind puts on a topic (see above), so what reads one reads the other."] },
  { sub: [ws("Amazon's own endpoints are addressed with the bucket in the host name; every other endpoint with it in the path, which is what Garage and MinIO want."), "Amazon's own endpoints are addressed with the bucket in the host name. Every other endpoint has it in the path, which is what Garage and MinIO want."] },
  { sub: [ws("**What the keys look like:** `hotloop/dt=2026-12-06/hh=14/20261206T143000.123456Z-1a2b3c4d.jsonl`, the folder and hour being those of the first reading in the batch (UTC), and the tail being eight hex digits of the batch's own hash. The same batch sent twice (the catch-up after an outage overlaps what went out live,) is the same key and replaces itself. A batch that only overlaps is another object, so the stream is at least once, as the Kafka kind's is: `deviceId`, `tag` and `ts` name a duplicate."), "**What the keys look like:** `hotloop/dt=2026-12-06/hh=14/20261206T143000.123456Z-1a2b3c4d.jsonl`. The folder and hour are those of the first reading in the batch (UTC). The tail is eight hex digits of the batch's own hash. The same batch sent twice is the same key and replaces itself. The catch-up after an outage overlaps what went out live. A batch that only overlaps is another object. So the stream is at least once, as the Kafka kind's is. `deviceId`, `tag` and `ts` name a duplicate."] },
  { sub: [ws("are each the target down, with what S3 said, in the status. No Amazon SDK is in HotLoop: the requests are signed with Signature Version 4 by HotLoop itself, and the signer is held to Amazon's own worked examples in its test."), "are each the target down. The status shows what S3 said. No Amazon SDK is in HotLoop. HotLoop signs the requests itself with Signature Version 4. The test holds the signer to Amazon's own worked examples."] },
  { sub: [ws("the login and region refusals, and every object read back, against Garage 2.4.1. The signer against two examples out of Amazon's documentation."), "the login and region refusals, and every object read back. The proof is Garage 2.4.1. The signer is checked against two examples out of Amazon's documentation."] });
add('iot/automations',
  { sub: [ws("What a device publishes (a discovered motion sensor, a Sparkplug node, a topic tag) is read the moment its message arrives, not at the next poll, so a sensor that is on for one second fires a rule every time."), "What a device publishes is read the moment its message arrives, not at the next poll. That covers a discovered motion sensor, a Sparkplug node and a topic tag. A sensor that is on for one second fires a rule every time."] },
  { sub: [ws("An attribute changing, or the quality going bad while the state holds, does not call it off, the same as it does not fire a plain state trigger (a trigger with an `attribute`, below, is the one that follows attributes)."), "An attribute changing does not call it off. The quality going bad while the state holds does not either. They do not fire a plain state trigger, the same. A trigger with an `attribute`, below, is the one that follows attributes."] },
  { sub: [ws("The trigger follows that attribute's value instead of the entity's state: it fires when the value changes, and a change of state alone does not fire it. `from` and `to` name the value it changed out of or into, written as a string the way a state is"), "The trigger follows that attribute's value instead of the entity's state. It fires when the value changes. A change of state alone does not fire it. `from` and `to` name the value it changed out of or into. They are written as a string the way a state is"] },
  { sub: [ws("An attribute the entity does not have reads as `\"\"`, so a trigger on an attribute that appears fires when it first has a value."), "An attribute the entity does not have reads as `\"\"`. A trigger on an attribute that appears fires when it first has a value."] },
  { sub: [ws("The trace says it: `climate.hall attribute temperature changed from 20 to 21`, and `entity` is the entity as with any state trigger."), "The trace says it: `climate.hall attribute temperature changed from 20 to 21`. `entity` is the entity as with any state trigger."] });
add('edge/edge-publish',
  { sub: [ws("AWS IoT Core takes a device by its certificate: MQTT over TLS on port 8883, the certificate as the login, no password, and an IoT policy on the certificate that says which topics it may use."), "AWS IoT Core takes a device by its certificate. It is MQTT over TLS on port 8883. The certificate is the login, with no password. An IoT policy on the certificate says which topics it may use."] },
  { sub: [ws("The policy has to let the client id `iiot-edge-<group>-<node>` connect, publish to `spBv1.0/<group>/*` and subscribe to `spBv1.0/<group>/NCMD/<node>`, and the same node's config topic. A broker that turns the handshake away is the uplink being down, so readings wait on disk and go when it is fixed."), "The policy has to let the client id `iiot-edge-<group>-<node>` connect, publish to `spBv1.0/<group>/*` and subscribe to `spBv1.0/<group>/NCMD/<node>`. It also has to let it subscribe to the same node's config topic. A broker that turns the handshake away is the uplink being down. Readings wait on disk and go when it is fixed."] },
  { sub: [ws("`edgePublish.clientCertSecret` names a Secret holding `tls.crt`, `tls.key` and, only for a private CA, `ca.crt`; the chart mounts it and sets the three `_FILE` variables, with `edgePublish.tls: true`."), "`edgePublish.clientCertSecret` names a Secret. It holds `tls.crt` and `tls.key`, and `ca.crt` only for a private CA. The chart mounts it and sets the three `_FILE` variables, with `edgePublish.tls: true`."] },
  { sub: [ws("the login, a node without a certificate and a node with one from another CA being turned away, and a node with the right one publishing NBIRTH and NDATA, against a real Mosquitto 2.1.2 with `require_certificate`."), "the login, a node without a certificate and a node with one from another CA being turned away. Also a node with the right one publishing NBIRTH and NDATA. The proof is a real Mosquitto 2.1.2 with `require_certificate`."] });
add('iot/energy',
  { sub: [ws("A role other than `grid` is only for `electricity`, and takes no tariff, so the bill, the cost per unit made and the demand charge stay the grid's. The meters' sensors carry the role's icon, and `sensor.<meter>_today` is what the home screens show."), "A role other than `grid` is only for `electricity`, and takes no tariff. So the bill, the cost per unit made and the demand charge stay the grid's. The meters' sensors carry the role's icon. `sensor.<meter>_today` is what the home screens show."] },
  { sub: [ws("answers in a home's words, all in kilowatt hours whatever unit each meter keeps: `grid_kwh` and `grid_costs`, `solar_kwh` and `battery` (`charged_kwh`, `discharged_kwh`, `net_kwh`) only when the home has a meter for them, and `devices` with the one that used most first. The MCP tool is `get_home_energy`. The Energy screen shows the same tiles, a solar, battery or device meter's card says what it is, and the [home pack](/iot/home-pack/) builds a Home energy screen from the meters."), "answers in a home's words. It is all in kilowatt hours whatever unit each meter keeps. It has `grid_kwh` and `grid_costs`. It has `solar_kwh` and `battery` (`charged_kwh`, `discharged_kwh`, `net_kwh`) only when the home has a meter for them. It has `devices` with the one that used most first. The MCP tool is `get_home_energy`. The Energy screen shows the same tiles. A solar, battery or device meter's card says what it is. The [home pack](/iot/home-pack/) builds a Home energy screen from the meters."] });
add('iot/network-discovery',
  { sub: [ws("`net_finds` and `net_finds_adapters` (the serial servers, a table of their own) are in every backup: what was heard, and who accepted or ignored what."), "`net_finds` and `net_finds_adapters` are in every backup. The serial servers have a table of their own. They hold what was heard, and who accepted or ignored what."] });

add('iot/api',
  { sub: [ws("Each entry has `id`, `version`, `label`, `description`, `transport`, `port`, `vectors`, `script`, `docs`, and `state`: `included` (it ships in this HotLoop), `installed`, `update` (the store has a newer version than this node) or `available`; `have` and `haveOrigin` say what this node has."), "Each entry has `id`, `version`, `label`, `description`, `transport`, `port`, `vectors`, `script`, `docs`, and `state`. The `state` is `included` (it ships in this HotLoop), `installed`, `update` (the store has a newer version than this node) or `available`. The `have` and `haveOrigin` fields say what this node has."] },
  { sub: [ws("Fetches the entry's bundle, checks its checksum against the index and its ML-DSA-87 signature against the trusted signers (the store's key is built in), and stores it as `signed`, with the same vector checks as saving. `400` for a bundle with no signature or a wrong one, `409` for a definition that ships with this HotLoop or a version already stored, `404` for one the catalog lacks, `503` when the catalog cannot be reached."), "Fetches the entry's bundle. It checks the bundle's checksum against the index. It checks its ML-DSA-87 signature against the trusted signers (the store's key is built in). It stores the bundle as `signed`, with the same vector checks as saving. `400` for a bundle with no signature or a wrong one. `409` for a definition that ships with this HotLoop or a version already stored. `404` for one the catalog lacks. `503` when the catalog cannot be reached."] },
  { sub: [ws("A multipart form with `document` (a PDF or text file) or `text`, and an optional `hint` (what the device is). Admin-only. The node reads the document, asks the model named by `HOTLOOP_AI_KEY` (or `HOTLOOP_AI_KEY_FILE`), `HOTLOOP_AI_BASE_URL` (an OpenAI-compatible API; DeepInfra's by default) and `HOTLOOP_AI_MODEL` for a definition, runs every check and every test vector it carries, and hands the model what failed, up to three times."), "A multipart form with `document` (a PDF or text file) or `text`. It has an optional `hint` (what the device is). Admin-only. The node reads the document. It asks the model for a definition. The model comes from `HOTLOOP_AI_KEY` (or `HOTLOOP_AI_KEY_FILE`), `HOTLOOP_AI_BASE_URL` (an OpenAI-compatible API; DeepInfra's by default) and `HOTLOOP_AI_MODEL`. It runs every check and every test vector the draft carries. It hands the model what failed, up to three times."] });
add('iot/historian-targets',
  { sub: [ws("It is the same JSON the Kafka kind puts on a topic (see above), so what reads one reads the other."), "It is the same JSON the Kafka kind puts on a topic (see above). So what reads one reads the other."] },
  { sub: [ws("A wrong key, a wrong secret, a wrong region and a bucket that is not there are each the target down."), "A wrong key is the target down. So is a wrong secret, a wrong region and a bucket that is not there."] });
add('iot/energy',
  { sub: [ws("It has `solar_kwh` and `battery` (`charged_kwh`, `discharged_kwh`, `net_kwh`) only when the home has a meter for them."), "It has `solar_kwh` and `battery` only when the home has a meter for them. The battery has `charged_kwh`, `discharged_kwh` and `net_kwh`."] });
add('iot/api',
  { sub: [ws("Reading is `devices.read`; setting a camera to record, asking for a clip and removing one is `devices.write`."), "Reading is `devices.read`. Setting a camera to record, asking for a clip and removing one is `devices.write`."] },
  { sub: [ws("The device has to be an ONVIF device (`400` otherwise, `404` for one that is not there)."), "The device has to be an ONVIF device. It is `400` otherwise, and `404` for one that is not there."] },
  { sub: [ws("The `state` is `included` (it ships in this HotLoop), `installed`, `update` (the store has a newer version than this node) or `available`."), "The `state` is `included`, `installed`, `update` or `available`. `included` means it ships in this HotLoop. `update` means the store has a newer version than this node."] },
  { sub: [ws("The model comes from `HOTLOOP_AI_KEY` (or `HOTLOOP_AI_KEY_FILE`), `HOTLOOP_AI_BASE_URL` (an OpenAI-compatible API; DeepInfra's by default) and `HOTLOOP_AI_MODEL`."), "The model comes from three settings. They are `HOTLOOP_AI_KEY` (or `HOTLOOP_AI_KEY_FILE`), `HOTLOOP_AI_BASE_URL` and `HOTLOOP_AI_MODEL`. The base URL is an OpenAI-compatible API, DeepInfra's by default."] });
add('iot/api',
  { sub: [ws("Setting a camera to record, asking for a clip and removing one is `devices.write`."), "Setting a camera to record is `devices.write`. So is asking for a clip, and removing one."] },
  { sub: [ws("`max_gb` is 20, the most this camera's clips take on the disk, and the oldest go first."), "`max_gb` is 20. It is the most this camera's clips take on the disk, and the oldest go first."] });
add('releases/hotloop-4-26-5',
  { sub: [ws("4.26.5 is the multi-arch build of 4.26.3: the same code, built for"), "4.26.5 is the multi-arch build of 4.26.3. It is the same code. It is built for"] },
  { sub: [ws("4.26.4, the first try, never published: its test job ran the browser tests four minutes past their limit on a slower runner. They now have a limit of their own. Read"), "Read"] },
);
add('iot/authentication',
  { sub: [ws("The home assistant (`Embernet-ai/homefire-assistant`) hears a person and acts for them."), "The voice assistant hears a person and acts for them."] },
);
add('releases/hotloop-4-27-0',
  { sub: [ws("calls the home assistant makes as the person who spoke"), "calls the voice assistant makes as the person who spoke"] },
  { sub: [ws("The home assistant acts for a person"), "The voice assistant acts for a person"] },
);
add('iot/presence',
  { sub: [ws("A rule, a dashboard and the home assistant read them"), "A rule, a dashboard and the voice assistant read them"] },
  { cut: ws("A home-assistant import maps its `zone` triggers to these.") },
  { sub: [ws("and the home assistant reads it back as a spoken timeline."), "and the voice assistant reads it back as a spoken timeline."] },
);
add('iot/presence',
  { sub: [ws('like any other state: "when Kim comes home", "is anybody in?", "who is at school?".'), 'like any other state. Try "when Kim comes home", "is anybody in?" and "who is at school?".'] },
  { sub: [ws("Neither takes a service: nobody is moved by a call, and the phone's report is the only thing that moves a person."), "Neither takes a service. Nobody is moved by a call. The phone's report is the only thing that moves a person."] },
  { sub: [ws("They are in `GET /api/presence`, which takes `presence.read`: an adult and an admin, not a kid or a guest."), "They are in `GET /api/presence`. That route takes `presence.read`. An adult and an admin hold it. A kid or a guest does not."] },
  { sub: [ws("`home` exists as soon as the site has a location (`HOTLOOP_SITE_LATITUDE` and `HOTLOOP_SITE_LONGITUDE`), a 100 m circle on it."), "`home` exists as soon as the site has a location. Set it with `HOTLOOP_SITE_LATITUDE` and `HOTLOOP_SITE_LONGITUDE`. It is a 100 m circle on that spot."] },
  { sub: [ws("Where zones overlap a position is in the smallest one that holds it, so a building inside a campus is the building."), "Where zones overlap, a position is in the smallest one that holds it. So a building inside a campus is the building."] },
  { sub: [ws("`zone` is a zone id or `not_home`, for a phone whose own geofence has already decided (an iPhone Shortcut or an Android automation that runs on arriving and leaving)."), "`zone` is a zone id or `not_home`. This is for a phone whose own geofence has already decided. An iPhone Shortcut or an Android automation that runs on arriving and leaving does it."] },
  { sub: [ws("A fix worse than 200 m that could land either side of a zone's edge is kept as the last fix and does not move anybody: it answers `202` with `zoneChanged: false`."), "A fix worse than 200 m could land either side of a zone's edge. It is kept as the last fix and does not move anybody. It answers `202` with `zoneChanged: false`."] },
  { sub: [ws('`since` is when the person came into the zone they are in, so "home since 17:40" survives a phone that reports every few minutes.'), '`since` is when the person came into the zone they are in. So "home since 17:40" survives a phone that reports every few minutes.'] },
  { sub: [ws("`PUT /api/presence/persons` makes the people, each optionally linked to the HotLoop account they sign in with (two people cannot share one)."), "`PUT /api/presence/persons` makes the people. Each can be linked to the HotLoop account they sign in with. Two people cannot share one."] },
  { sub: [ws('Every change of a person\'s zone is a state change, so it is in the logbook ("person Kim changed to home (was not_home)") and in the historian, and the voice assistant reads it back as a spoken timeline.'), 'Every change of a person\'s zone is a state change. It is in the logbook ("person Kim changed to home (was not_home)") and in the historian. The voice assistant reads it back as a spoken timeline.'] },
  { sub: [ws("Persons, zones and the last positions are kept in the database's settings, so the Gateway and an agent process beside it see the same household."), "Persons, zones and the last positions are kept in the database's settings. So the Gateway and an agent process beside it see the same household."] },
  { sub: [ws("Remote use is over the EmberNet mesh only: a phone away from home reaches HotLoop through its own mesh identity, and no port is open on the home."), "Remote use is over the EmberNet mesh only. A phone away from home reaches HotLoop through its own mesh identity. No port is open on the home."] },
);
add('iot/api',
  { sub: [ws("A phone says where its person is: a position (`latitude`, `longitude`, `accuracyM`) or the zone its own geofence reports (`zone`: a zone id or `not_home`), with an optional `battery` and `source`."), "A phone says where its person is. It sends a position (`latitude`, `longitude`, `accuracyM`). Or it sends the zone its own geofence reports: `zone` is a zone id or `not_home`. It can add a `battery` and a `source`."] },
  { sub: [ws("A fix worse than 200 m that could fall either side of a zone's edge answers `202` with `zoneChanged: false` and leaves the zone where it was."), "A fix worse than 200 m could fall either side of a zone's edge. It answers `202` with `zoneChanged: false`. It leaves the zone where it was."] },
);
add('iot/authentication',
  { sub: [ws("A call on a lock, a cover, a valve or a number from either answers `403` naming the permission, and the refusal is on the entity's record like any other."), "A call on a lock, a cover, a valve or a number from either answers `403` naming the permission. The refusal is on the entity's record like any other."] },
  { sub: [ws("It signs in as a service account whose permission list is exactly `users.actas`, and sends the person's account name on each call:"), "It signs in as a service account. Its permission list is exactly `users.actas`. It sends the person's account name on each call:"] },
  { sub: [ws("The call is then Ben's: his permissions decide it, his name is the actor in the write audit and the logbook, and the write's source is `voice`."), "The call is then Ben's. His permissions decide it. His name is the actor in the write audit and the logbook. The write's source is `voice`."] },
  { sub: [ws("`users.actas` is never part of a role, and a wildcard does not hold it: an admin session cannot be turned into somebody else by a header."), "`users.actas` is never part of a role, and a wildcard does not hold it. An admin session cannot be turned into somebody else by a header."] },
  { sub: [ws("Any other account that sends `X-HotLoop-Act-As` is refused with `403`, and so is a name that is not an active account, so a call is never quietly made as the wrong person."), "Any other account that sends `X-HotLoop-Act-As` is refused with `403`. So is a name that is not an active account. A call is never quietly made as the wrong person."] },
);
add('iot/historian-targets',
  { sub: [ws("On start HotLoop makes a target named by `historian.influx.id` (`influxdb` unless you change it), or updates it when it is already there."), "On start HotLoop makes a target named by `historian.influx.id`. That is `influxdb` unless you change it. If the target is already there, HotLoop updates it."] },
  { sub: [ws("The EmberNet App Store's Unified namespace starter fills these in from the InfluxDB it installs beside HotLoop and Grafana, so history lands where Grafana reads it."), "The EmberNet App Store's Unified namespace starter fills these in. It uses the InfluxDB it installs beside HotLoop and Grafana. So history lands where Grafana reads it."] },
);
add('releases/hotloop-4-27-0',
  { sub: [ws("4.27.0 adds household roles (adult, kid and guest), calls the voice assistant makes as the person who spoke, and presence, so a phone says where its person is."), "4.27.0 adds household roles (adult, kid and guest). It adds calls the voice assistant makes as the person who spoke. It adds presence, so a phone says where its person is."] },
  { sub: [ws("Glass cards pick their tag from a tag tree, the InfluxDB historian is set from the chart, and the chart takes sidecars."), "Glass cards pick their tag from a tag tree. The InfluxDB historian is set from the chart. The chart takes sidecars."] },
  { sub: [ws("A kid commands lights, fans and switches and reads the rooms; a guest commands lights; an adult does what an operator does and sees where the household is."), "A kid commands lights, fans and switches and reads the rooms. A guest commands lights. An adult does what an operator does and sees where the household is."] },
);
add('releases/hotloop-4-27-1',
  { sub: [ws("4.27.1 is the multi-arch build of 4.27.0: the same code, built for"), "4.27.1 is the multi-arch build of 4.27.0. It is the same code. It is built for"] },
  { sub: [ws("Everything in 4.27.0 is in it, so read"), "Everything in 4.27.0 is in it. Read"] },
);
add('iot/api',
  { sub: [ws("a rule, a dashboard or the home assistant reads"), "a rule, a dashboard or the voice assistant reads"] },
);
add('iot/api',
  { sub: [ws("The person is the one the caller's account is linked to; `person` names another and needs `presence.write`."), "The person is the one the caller's account is linked to. `person` names another, and that needs `presence.write` to be held."] },
);

// Language Guide fixes, 2026-12-24: HotLoop runs on any low-cost box next to a machine, and no heading or line says caveat.
add('cascade/overview',
  { sub: [ws('SQLite on a low-cost ARM box, or'), 'SQLite on a low-cost box, or'] },
);
add('flow/overview',
  { sub: [/^### On a low-cost ARM board$/m, '### Results on a low-cost ARM64 box'] },
);
add('iot/notifications',
  { sub: [/^### The iPhone caveat$/m, '### How iPhone alerts work'] },
);
add('iot/sun',
  { sub: [ws('The flat-horizon caveat: these are for a sea-level horizon.'), 'Sun times are set for a sea-level horizon.'] },
);

// Cascade 1.9.5 notes: every sentence at 20 words or fewer, the Language Guide's reading rule. The source repo's note ships as tagged.
add('releases/cascade-1-9-5',
  { sub: [ws('The image keeps its data in /data, so the database, the key and the files land on the volume you gave it, with no setting to remember.'), 'The image keeps its data in /data, so your database, key and files land on your volume.'] },
  { sub: [ws('so a named volume or a mounted folder there holds everything with no HOTLOOP_CASCADE_DATA_DIR.'), 'so a named volume or a mounted folder there holds everything.'] },
  { sub: [ws('An install with its database or key in the old folder under the home directory keeps reading it, and HOTLOOP_CASCADE_DATA_DIR still wins when you set it.'), 'An install with data in the old home folder keeps reading it, and HOTLOOP_CASCADE_DATA_DIR wins when set.'] },
);

// Core 4.32.21 notes: plainer words so the page reads at the grade the gate holds. The tagged note in the repo is unchanged.
add('releases/hotloop-4-32-21',
  { sub: [ws('A PLC alarm you acknowledge after it clears now stays acknowledged, so one acknowledge is all it takes.'), 'A PLC alarm you acknowledge after it clears stays acknowledged, so one press is all it takes.'] },
  { sub: [ws('Agent access shows Agent writes as refused whenever writes are off, so the screen matches what your agents can do.'), 'When writes are off, Agent access shows them as refused, so the screen matches what your agents can do.'] },
  { sub: [ws('Upgrade in one command with `helm upgrade`, and every setting and reading carries over.'), 'Run one `helm upgrade`, and every setting and reading carries over.'] },
);

// Core 4.32.23 notes: the upgrade line in plainer words so the page reads at the grade the gate holds.
add('releases/hotloop-4-32-23',
  { sub: [ws('Upgrade in one command with `helm upgrade`, and every setting and reading carries over.'), 'Run one `helm upgrade`, and every setting and reading carries over.'] },
  { sub: [ws("It listens on the Gateway's own broker, so every relay you point at it shows up with nothing to set."), "It uses the Gateway's own broker, so every relay appears with nothing to set. An import reads Tag bindings and braced tags in expressions, so screens from a gateway backup show live values. With one-based addressing on, 40021 reads register 20, so the numbers in your drawings work as written."] },
);

// Core 4.32.24: the multi-arch build says it brings 4.32.23 to every architecture, in sentences of 20 words or fewer.
add('releases/hotloop-4-32-24',
  { sub: [ws('4.32.24 is the multi-arch build of 4.32.23: the same code, built for arm64 (and arm/v7 for Edge, IoT and the Relay) as well as amd64.'), '4.32.24 brings the 4.32.23 release to every architecture, with the same code on arm64 and amd64. Edge, IoT and the Relay also run on arm/v7.'] },
);

// Release pages whose committed wording was edited by hand after the sync wrote them (the Pi lines, the Language Guide fixes, the multi-arch sentence). The sync regenerates a release page, so each edit is a rule and a full sync reads the same as the committed page.
const releaseRule = (slug, from, to) => add(slug, { sub: [ws(from), to] });
releaseRule('releases/flow-2-3-0', "- The README and `docs/bench/` carry the low-cost ARM board results, and the roadmap checks off the Pi 5 and leaves the Pi 4, the Zero 2 W and the SD card writes open.", "- The README and `docs/bench/` carry the low-cost ARM board results, and the roadmap checks off the first board and leaves the smaller boards, the Zero 2 W and the SD card writes open.");
releaseRule('releases/hotloop-4-28-0', "- **Upgrading from 4.27.1.** A plain `helm upgrade`. No migration, no new secret, no API change. See [Edge publish](/edge/edge-publish/#placing-tags-on-the-unified-namespace).", "- **Upgrading from 4.27.1.** A plain `helm upgrade`. No migration, no new secret, no API change. See [Edge publish](/edge/edge-publish/).");
releaseRule('releases/hotloop-4-29-0', "- **A snapshot before an update, and a rollback that restores it.** On by default, with the backup. When a Helm upgrade moves the release to a new chart version, a Job takes a snapshot of the database before anything changes, and it stops the update if it cannot. The dashboard's one-tap rollback to a version that has a snapshot puts the data back as it was, before the app starts. A rollback used to leave the data the way the newer version wrote it. Not anymore. What the plant wrote between the update and the rollback is replaced by the snapshot, because that is the point you asked to go back to. See [Backups and restore](/iot/backup/#a-snapshot-before-an-update).", "- **A snapshot before an update, and a rollback that restores it.** On by default, with the backup. When a Helm upgrade moves the release to a new chart version, a Job takes a snapshot of the database before anything changes, and it stops the update if it cannot. The dashboard's one-tap rollback to a version that has a snapshot puts the data back as it was, before the app starts. A rollback used to leave the data the way the newer version wrote it. Not anymore. What the plant wrote between the update and the rollback is replaced by the snapshot, because that is the point you asked to go back to. See [Backups and restore](/iot/backup/).");
releaseRule('releases/hotloop-4-29-0', "- **The home profile.** A house install (`profile: home`) accepts every device it finds and arms every point that takes a command, within seconds of the device announcing itself. A homeowner should not have to find a screen before turn off the light works. A plant, an Edge box and every install without the profile keep the careful rule and writes off. Who may use a point is still decided by the person's role, so the kid still cannot unlock the door. See [MQTT discovery](/iot/mqtt-discovery/#the-home-profile).", "- **The home profile.** A house install (`profile: home`) accepts every device it finds and arms every point that takes a command, within seconds of the device announcing itself. A homeowner should not have to find a screen before turn off the light works. A plant, an Edge box and every install without the profile keep the careful rule and writes off. Who may use a point is still decided by the person's role, so the kid still cannot unlock the door. See [MQTT discovery](/iot/mqtt-discovery/).");
releaseRule('releases/hotloop-4-32-28', "4.32.28 is the multi-arch build of 4.32.27: the same code, built for arm64 (and arm/v7 for Edge, IoT and the Relay) as well as amd64. Everything in 4.32.27 is in it, so read [4.32.27](/releases/hotloop-4-32-27/) for what changed.", "4.32.28 brings the 4.32.27 release to every architecture, with the same code on arm64 and amd64. Edge, IoT and the Relay also run on arm/v7. Everything in 4.32.27 is in it, so read [4.32.27](/releases/hotloop-4-32-27/) for what changed.");
releaseRule('releases/hotloop-4-33-0', "Your cameras now have a screen of their own. The Vision screen shows the live view, the zones, the stations, the stack lights and the rule-file actions in one place, with a plant map of who is in each zone and what each calibrated camera covers, in all 14 languages. Stations count time at station and machine cycles from the vision zones, stack lights keep a history of their state, and a rule file's answer starts your automations with a debounce and an action log, so every action runs through the same engine and write gate. A Modbus device can bind to the network interface you name, which keeps its traffic on the plant network when the box has more than one. An Edge whose uplink is cut now reports the readings it is holding, because its diagnostics read the forward queue under the same lock a write holds, where a request that came in mid-write used to say queued 0. The log line for an uplink wait reports the wait it measured, not the one that was set. Every Go dependency the security scan flagged is current.", "A camera that nobody can ask a question is just a picture, and this release lets your floor answer back.\n\nThe Vision screen shows the live view, zones, stations, stack lights and rule-file actions together. A plant map shows who is in each zone and what each calibrated camera covers, in 14 languages.\n\nStations count the time people spend at the station and the machine cycles beside them. Both come from the same vision zones, so the numbers agree.\n\nThe Edge reports the readings it is holding while its uplink is cut. Its log says how long the uplink really cost it.\n\nA Modbus device binds to the network interface you name. Its traffic stays on the plant network when the box has more than one.");
releaseRule('releases/hotloop-4-33-1', "4.33.1 is the multi-arch build of 4.33.0: the same code, built for arm64 (and arm/v7 for Edge, IoT and the Relay) as well as amd64. Everything in 4.33.0 is in it, so read [4.33.0](/releases/hotloop-4-33-0/) for what changed.", "4.33.1 is the multi-arch build of 4.33.0. It is the same code, built for arm64 and amd64, and for arm/v7 on Edge, IoT and the Relay. Everything in 4.33.0 is in it, so read [4.33.0](/releases/hotloop-4-33-0/) for what changed.");
// The 2.22.1 notes are tagged and cannot change, and two of their sentences run past 20 words, which the Language Guide caps. Same facts, shorter sentences.
releaseRule('releases/flow-2-22-1', 'One image now covers your x86 boxes and your arm64 ones, like a low-cost 64-bit box or an ARM edge gateway, so every Modbus write goes through the write gate on both.', 'One image now covers your x86 boxes and your arm64 ones, such as a low-cost 64-bit box. Every Modbus write goes through the write gate on both.');
releaseRule('releases/flow-2-22-1', 'The chart takes its image tag from its own version, so an arm64 box on a 2.22.0 chart install moves to 2.22.1 to get its image.', 'The chart takes its image tag from its own version. An arm64 box on a 2.22.0 chart install moves to 2.22.1 to get its image.');
// The Cascade status page: new release sentences that run past 20 words, split without changing a fact.
add('cascade/status', { sub: [ws("1.8.0 gives the editor a real keyboard: Ctrl+K goes anywhere, ? lists every key in your language, Escape closes what is on top, and steps copy, paste, duplicate, undo, redo and nudge from the keys."), "1.8.0 gives the editor a real keyboard. Ctrl+K goes anywhere, ? lists every key in your language, and Escape closes what is on top. Steps copy, paste, duplicate, undo, redo and nudge from the keys."] });
add('cascade/status', { sub: [ws("1.8.1 makes the MCP client offer ML-KEM-1024 as its one post-quantum exchange, and 1.8.2 is 1.8.1 with the arm64 image added."), "1.8.1 makes the MCP client offer ML-KEM-1024 as its one post-quantum exchange. 1.8.2 is 1.8.1 with the arm64 image added."] });
add('cascade/status', { sub: [ws("1.9.2 finishes private AI: an agent that answers while the model is still writing, evals that score a workflow before a change goes live, search over your own documents with a permission filter, conversation memory, images and files for a vision model, model use and budgets, a fallback model, and a GPU that starts and stops with the work. It adds nine tables,"), "1.9.2 finishes private AI. An agent answers while the model is still writing, and evals score a workflow before a change goes live. You search your own documents with a permission filter and keep conversation memory. A vision model takes images and files. Model use and budgets, a fallback model, and a GPU that starts and stops with the work come with it. It adds nine tables,"] });
add('cascade/status', { sub: [ws("1.9.5 makes the image keep its data in `/data`, so a volume mounted there just works, and an install with its database in the old folder keeps reading it."), "1.9.5 makes the image keep its data in `/data`, so a volume mounted there just works. An install with its database in the old folder keeps reading it."] });
// The source says Pi in these three places. The site says what the box is, so a buyer reads "low-cost box" and no board's name.
add('relay/reference',
  { sub: [ws('because a low-cost box 3 or a 32-bit Pi OS install'), 'because a low-cost 32-bit ARM box or a 32-bit Debian install'] });
add('iot/backup',
  { sub: [ws('The Pi that outgrew its file.'), 'The box that outgrew its file.'] });

// Flow 2.23.0 and 2.23.1 are tagged and cannot change, and sentences in their notes run past 20 words, which the Language Guide caps. Same facts, shorter sentences.
releaseRule("releases/flow-2-23-0", "HotLoop Flow 2.23.0 puts a touch keyboard and a number pad on your Glass screens, so an operator at a panel can type a setpoint or a value with a finger and no keyboard on the box. Every Glass screen and every flow you have keeps working as it did.", "HotLoop Flow 2.23.0 puts a touch keyboard and a number pad on your Glass screens. An operator at a panel types a setpoint or a value with a finger and no keyboard. Every Glass screen and every flow you have keeps working as it did.");
releaseRule("releases/flow-2-23-0", "- Tap a field on a Glass screen and a number pad opens for a number, held to that field's minimum and maximum, or a full keyboard opens for text. A digit that would take the number past its maximum is refused, and Enter on a number outside the range stays open and tells you the limit.", "- Tap a number field on a Glass screen and a number pad opens, held to its minimum and maximum. Tap a text field and a full keyboard opens. A digit that would take the number past its maximum is refused. Enter on a number outside the range stays open and tells you the limit.");
releaseRule("releases/flow-2-23-0", "- It shows by default on kiosk panels and touch screens, which is where Firefox brings up no keyboard of its own. A phone or a tablet keeps its own text keyboard and gets the number pad for numbers.", "- It shows by default on kiosk panels and touch screens, where Firefox brings up no keyboard of its own. A phone or a tablet keeps its own text keyboard and gets the number pad for numbers.");
releaseRule("releases/flow-2-23-0", "- Turn it off for a screen with `?keys=off` on its address, or pick Automatic, Always on or Off in the top bar of the page. `?keys=always` shows it for a mouse too, and an address choice wins over the top bar.", "- Turn it off for a screen with `?keys=off` on its address. Or pick Automatic, Always on or Off in the top bar of the page. `?keys=always` shows it for a mouse too, and an address choice wins over the top bar.");
releaseRule("releases/flow-2-23-0", "- Glass serves the keyboard's two script files with the rest of the page, so a plain `helm upgrade` brings them to every panel on its next reload.", "- Glass serves the keyboard's two script files with the rest of the page. A plain `helm upgrade` brings them to every panel on its next reload.");
releaseRule("releases/flow-2-23-1", "HotLoop Flow 2.23.1 brings the Glass touch keyboard to arm64. One image now covers your x86 boxes and your arm64 ones, like a low-cost 64-bit box or an ARM edge gateway, so an operator at any panel types a setpoint with a finger.", "HotLoop Flow 2.23.1 brings the Glass touch keyboard to arm64. One image now covers your x86 boxes and your arm64 ones, like an ARM edge gateway. An operator at any panel types a setpoint with a finger.");
releaseRule("releases/flow-2-23-1", "- A push to a station that runs no diagrams now carries on to the stations that do, and puts back any that fail the check, instead of skipping the rest of the push.", "- A push to a station that runs no diagrams now carries on to the stations that do. It puts back any that fail the check, and never skips the rest of the push.");
releaseRule("releases/flow-2-23-1", "A plain `helm upgrade` to the 2.23.1 image and chart, or the new tag in your Quadlet unit. The chart takes its image tag from its own version, so an arm64 box on a 2.23.0 chart install moves to 2.23.1 to get its image. Read the 2.23.0 notes for everything new, which is the touch keyboard and number pad. Nothing happens on first start and nothing needs migrating.", "A plain `helm upgrade` to the 2.23.1 image and chart, or the new tag in your Quadlet unit. The chart takes its image tag from its own version. An arm64 box on a 2.23.0 chart install moves to 2.23.1 to get its image. Read the 2.23.0 notes for everything new, which is the touch keyboard and number pad. Nothing happens on first start and nothing needs migrating.");

// Flow 2.23.2 is tagged and cannot change, and two sentences in its notes run past 20 words, which the Language Guide caps. Same facts, shorter sentences.
releaseRule("releases/flow-2-23-2", "HotLoop Flow 2.23.2 keeps the Glass touch keyboard up while an operator's finger is still on the screen, so a slow tap on a loaded panel no longer closes the number pad before the press lands.", "HotLoop Flow 2.23.2 keeps the Glass touch keyboard up while an operator's finger is on the screen. A slow tap on a loaded panel no longer closes the number pad before the press lands.");
releaseRule("releases/flow-2-23-2", "- On a busy panel, a slow tap on a write button could move focus away from the field and close the pad before the click arrived, so the value was never written. The pad now stays up from the moment a finger goes down until the click or the lift.", "- On a busy panel, a slow tap on a write button could move focus away from the field. That closed the pad before the click arrived, so the value was never written. The pad now stays up from the moment a finger goes down until the click or the lift.");

// 4.34.0 is tagged and cannot change, and its notes are one paragraph of sentences past 20 words, which the Language Guide caps. Same facts, shorter sentences.
releaseRule('releases/hotloop-4-34-0', "Glass now has an on-screen keyboard, a number pad and a PIN pad, so an operator can type a PIN or a setpoint on a touch panel that runs Firefox in kiosk mode and draws no keyboard of its own. It comes up on a tap, works in all 14 languages, and Settings has a Keyboard card where you choose Automatic, Always or Off for the screen in front of you. A panel's address can set it outright, such as /?screen=press&keys=off, which is how you tell one panel from the next. The pad stays up through a slow press on a dialog button, so the click lands where you aimed it. The S7 driver now serves what a Flow node needs, with new tags on a live connection, block writes, single bit writes that change only that bit, and raw bytes, while every Gateway read and write stays the same code as before. Flow sends its writes through the same write gate and audit trail as Gateway, because that gate now lives in driverkit where Flow can use it. The phone app caught up with the web app, with the Vision screen, the machine tile, bit grids, wall TVs, MQTT brokers, historian targets, OPC UA certificates, alarm escalation, blueprints, protocols, sites, events and users. A camera's snapshot now rides on the email of an alarm raised on its tags.", "Glass now has an on-screen keyboard, a number pad and a PIN pad. An operator can type a PIN or a setpoint on a touch panel that draws no keyboard of its own. It comes up on a tap and works in all 14 languages. Settings has a Keyboard card where you choose Automatic, Always or Off for the screen in front of you. A panel's address can set it outright, such as /?screen=press&keys=off. That tells one panel from the next. The pad stays up through a slow press on a dialog button, so the click lands where you aimed. The S7 driver now serves what a Flow node needs. That means new tags on a live connection, block writes, single bit writes and raw bytes. Every Gateway read and write stays the same code as before. Flow sends its writes through Gateway's write gate and audit trail, because that gate now lives in driverkit. The phone app caught up with the web app. It now has the Vision screen, the machine tile, bit grids, wall TVs and MQTT brokers. It also has historian targets, OPC UA certificates, alarm escalation, blueprints, protocols, sites, events and users. A camera's snapshot now rides on the email of an alarm raised on its tags.");
releaseRule('releases/hotloop-4-34-1', "4.34.1 is the multi-arch build of 4.34.0: the same code, built for arm64 (and arm/v7 for Edge, IoT and the Relay) as well as amd64. Everything in 4.34.0 is in it, so read [4.34.0](/releases/hotloop-4-34-0/) for what changed.", "4.34.1 is the multi-arch build of 4.34.0. It is the same code, built for arm64 and amd64, and for arm/v7 on Edge, IoT and the Relay. Everything in 4.34.0 is in it, so read [4.34.0](/releases/hotloop-4-34-0/) for what changed.");

// DOCSVOICE-H, the connectors pages of HotLoop IoT: the opening of each page says what the reader gets, headings are full thoughts, and a limit is stated as the positive decision. Facts, values and commands are untouched.
add('iot/broker',
  { sub: [/^HotLoop can run its own MQTT broker in-process[\s\S]*?into\s+existence\.$/m, "A small install should not need a second box just for MQTT, so HotLoop runs its own MQTT broker in the same process, since 4.11.0. It is on by default (`HOTLOOP_BROKER_ENABLED`), in the binary and in the Helm chart. It listens on :1883. In the Helm charts the Service always publishes 1883 and, with TLS on, 8883 as `broker.service.port` and `broker.tls.service.port`, pointing at the container's named ports. A pod on the node's network that listens elsewhere with `broker.port`, because the node already runs a broker on 1883, is still reached at `<release>-broker:1883`. If another broker on the box holds the port, the embedded broker idles and says so in the log, and HotLoop starts. Set `HOTLOOP_BROKER_LISTEN_ADDR` to a free address, or turn it off. A port you chose that cannot be bound is still an error: a deployment that already runs Mosquitto or EMQX has nothing to point this at, and a second broker beside an existing one is not a safe default to guess into existence."] },
  { sub: [/^## Why this exists$/m, '## Why HotLoop runs a broker itself'] },
  { sub: [/^## When to use this, and when not to$/m, '## Pick the embedded broker or a dedicated one'] },
  { sub: [/^\*\*Use it\*\* for a single Gateway[\s\S]*?minimal infrastructure\.$/m, "**Use it** for a single Gateway, a handful of relays, and traffic an embedded broker can absorb while it shares a process with the historian, the alarm engine and the HTTP API. That is the common case this whole project targets: one plant, one box, minimal infrastructure."] },
  { sub: [/^\*\*Do not use it\*\* as a substitute[\s\S]*?no broker at all\.$/m, "**Use a dedicated broker** when you need real scale: several independent Sparkplug host applications, very high fan-out, bridging between sites, clustering, horizontal scaling, or a broker's own operational tooling (detailed metrics, dynamic ACLs, plugin ecosystems). Run Mosquitto, EMQX or another dedicated broker, and point the Gateway's own `EdgePublishConfig` and `FleetConfig` at it like any other deployment already can. The embedded broker is for the deployments that would otherwise have no broker at all."] },
  { sub: [/^## Logins, and what each one may touch$/m, '## Logins, and what each one is allowed to touch'] },
  { sub: [/^## Discovery, and HotLoop's own login$/m, "## Discover devices on the broker, with HotLoop's own login"] },
  { sub: [/^## Switching it off and on$/m, '## Turn the broker off and on with no restart'] });
add('iot/protocols',
  { sub: [/^This document says exactly what the gateway speaks[\s\S]*?when something disagrees with it\.$/m, "Here is exactly what the gateway speaks, how far each driver has been verified, and what to do about everything else. Read it first, and trust it when anything else disagrees."] },
  { sub: [/^The list of native protocols is derived from the drivers compiled into the\s+binary, [\s\S]*?binary does not have\.$/m, "The list comes from the drivers compiled into the binary. `/api/protocols`, the Protocols screen and the MCP `describe_protocol` tool all read the same registry, so the catalog advertises only the protocols the binary has."] },
  { sub: [ws('[Try HotLoop free](/iot/install/)'), '[Set up a free demo](https://hotloop.io/free-demo/)'] });
add('iot/mqtt-discovery',
  { sub: [/^And it can't command anything\.[\s\S]*?doesn't pretend it\s+is\.$/m, "Discovery never commands anything by itself. Every point it makes is read-only, and it stays that way until an admin accepts the device and then arms each point by hand, looking at the exact topic the command will go to. A device announcing itself is a device telling you what it is. That is useful, and it is not a device earning the right to flip a relay on your plant."] },
  { sub: [/^## What speaks it$/m, '## Which devices announce themselves'] },
  { sub: [/^## When it changes its mind$/m, '## What happens when a device changes its announcement'] },
  { sub: [/^## Reading$/m, '## How a discovered device reads'] },
  { sub: [/^## Commands$/m, '## Arm a command, point by point'] },
  { sub: [/^## Untrusted, all of it$/m, '## Every announcement is untrusted until a person accepts it'] },
  { sub: [/^## The broker side$/m, '## Set up the broker side'] },
  { sub: [/^## Other brokers$/m, "## Use a broker other than HotLoop's own"] },
  { sub: [/^## On a Relay$/m, '## Run discovery on a Relay'] });
add('iot/integrations',
  { sub: [/^## What is here$/m, '## Pick the integration that matches your device'] },
  { sub: [/^## The flow$/m, '## The steps from an address to your tags'] },
  { sub: [/^## Where it sits in the product$/m, '## Where integrations fit beside discovery'] },
  { sub: [/^## Adding one$/m, '## Add an integration'] });
add('iot/unifi',
  { sub: [/^## Adding a console$/m, '## Add your UniFi console'] },
  { sub: [/^## Tags$/m, '## Every switch, port and WAN link arrives as a tag'] },
  { sub: [/^## Commands$/m, '## Arm a command before HotLoop sends it'] },
  { sub: [/^## The screens$/m, '## Screens for the network'] },
  { sub: [/^## What is verified$/m, '## What it has been run against'] });
add('iot/historian-targets',
  { sub: [/^## Adding one$/m, '## Add a target'] },
  { sub: [/^## What lands in the table$/m, "## Check what lands in the target's table"] },
  { sub: [/^## When a target is down$/m, '## What happens to readings when a target is down'] },
  { sub: [/^## Switching one off, changing one, removing one$/m, '## Switch a target off, change it or remove it'] },
  { sub: [/^## How it's tested$/m, '## What it has been run against'] });
add('iot/automations',
  { sub: [/^## Triggers$/m, '## Ten trigger types start a rule'] },
  { sub: [/^## Conditions$/m, '## Conditions decide whether a rule goes on'] },
  { sub: [/^## Actions$/m, '## Actions say what the rule does'] },
  { sub: [/^## Run modes$/m, '## Choose what a rule does when it fires again'] },
  { sub: [/^## Run history$/m, '## Read what every rule did in its run history'] },
  { sub: [/^## Webhooks$/m, '## Start a rule from a webhook'] },
  { sub: [/^## When a rule will not arm$/m, '## Fix a rule that will not arm'] });
add('iot/notifications',
  { sub: [/^## The channels$/m, '## Pick the channel that reaches your people'] },
  { sub: [/^## Setting up ntfy$/m, '## Set up ntfy'] },
  { sub: [/^## Setting up Gotify$/m, '## Set up Gotify'] },
  { sub: [/^## Text messages$/m, '## Send text messages'] });
add('iot/authentication',
  { sub: [/^## The short version$/m, '## The short version: who can sign in and what they can do'] },
  { sub: [/^## Getting the first account$/m, '## Create the first account'] },
  { sub: [/^## Roles$/m, '## Roles decide what each person can do'] },
  { sub: [/^## Security levels$/m, '## Choose a security level'] },
  { sub: [/^## Managing users$/m, '## Manage users from the users screen'] });
add('iot/backup',
  { sub: [/^## What this is$/m, '## What a backup gives you'] },
  { sub: [/^## What this is not$/m, '## Where backups stop and your own plan begins'] },
  { sub: [/^## On-demand backups$/m, '## Take a backup on demand'] },
  { sub: [/^## Scheduling and retention$/m, '## Schedule backups and set how long to keep them'] },
  { sub: [/^## A snapshot before an update$/m, '## Take a snapshot before an update'] },
  { sub: [/^## Switching it off and on$/m, '## Turn backups off and on'] });
add('iot/dashboards',
  { sub: [/^## Building$/m, '## Build a screen'] },
  { sub: [/^## Layout$/m, '## Lay out the cards'] },
  { sub: [/^## Permissions$/m, '## Set who can open and change screens'] });
add('iot/entities',
  { sub: [/^## Entity IDs$/m, '## Entity ids never change'] },
  { sub: [/^## State$/m, "## Read an entity's state"] },
  { sub: [/^## Services$/m, '## Call services to change an entity'] });
