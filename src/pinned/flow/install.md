---
reviewed: flow=2.23.2
title: "Install HotLoop Flow with Podman or Helm"
description: "Run HotLoop Flow with Podman or Quadlet, on Kubernetes with Helm, or from source. It starts locked, so set an admin password first."
sidebar:
  label: "Install"
---

Get HotLoop Flow running on one box or a whole cluster, with the admin account and credential secret already set. HotLoop Flow {{flow}} is current. It ships as `ghcr.io/hotloop-io/hotloop-flow:{{flow}}`, an image for amd64 and arm64 (the amd64 one measured 45.64 MB as Podman reports it on 2.8.0), plus a Helm chart and source you can build yourself.

The image is distroless, runs as a non-root user, and has no shell in it, so nobody who shouldn't be there has anything to drop into. Pick your path: Podman for one box, Quadlet to make it a service, Helm for a cluster.

Flow starts locked. It needs an admin account, because a flow can run commands. It also needs a credential secret, which encrypts every broker and database password stored with your flows. Every path below sets both.

Context and durable wires live in a SQLite file, `state.db`, on the data volume, so a restart keeps them. Keep that volume. With `persistence.enabled` false in the chart it survives a container restart and not a pod replacement.

## Podman

Make a password hash first. The image has no shell, so hashing is a subcommand of the binary itself. It refuses anything under eight characters.

```bash
podman run --rm ghcr.io/hotloop-io/hotloop-flow:{{flow}} hash-password -password 'something-long'
```

Then make the credential secret, and save it somewhere you'll still find it in a year:

```bash
openssl rand -hex 32
```

Then run it. Both values go in single quotes. A bcrypt hash is full of dollar signs, and your shell would eat them otherwise.

```bash
podman run -d --name hotloop-flow -p 1880:1880 -v hotloop-flow-data:/data \
  -e HOTLOOP_FLOW_ADMIN_USER=admin \
  -e HOTLOOP_FLOW_ADMIN_PASSWORD_HASH='<the hash>' \
  -e HOTLOOP_FLOW_CREDENTIAL_SECRET='<the secret>' \
  ghcr.io/hotloop-io/hotloop-flow:{{flow}}
```

Open `http://localhost:1880/` and sign in as `admin`. `/health` answers with the version once the process is up, and `/ready` says whether the runtime actually started.

Keep that secret. Everything Flow encrypts onto the volume is readable only with it. Recreate the container with a different one and every stored broker password is gone. It looks like a clean start until MQTT stops authenticating.

## Quadlet

For a service that starts at boot and restarts itself. It needs Podman 4.4 or newer. Put the secrets in a file only you can read:

```bash
mkdir -p ~/.config/hotloop-flow ~/.config/containers/systemd
umask 077
cat > ~/.config/hotloop-flow/hotloop-flow.env <<'EOF'
HOTLOOP_FLOW_ADMIN_USER=admin
HOTLOOP_FLOW_ADMIN_PASSWORD_HASH=<the hash>
HOTLOOP_FLOW_CREDENTIAL_SECRET=<the secret>
EOF
```

Then describe the container to systemd. Save this as `~/.config/containers/systemd/hotloop-flow.container`:

```ini
[Unit]
Description=HotLoop Flow
After=network-online.target
Wants=network-online.target

[Container]
Image=ghcr.io/hotloop-io/hotloop-flow:{{flow}}
ContainerName=hotloop-flow
PublishPort=1880:1880
Volume=hotloop-flow-data:/data
EnvironmentFile=%h/.config/hotloop-flow/hotloop-flow.env

[Service]
Restart=always

[Install]
WantedBy=default.target
```

```bash
systemctl --user daemon-reload
systemctl --user start hotloop-flow
```

A user service starts at boot and outlives your login when lingering is on for your account: `loginctl enable-linger`. With lingering on, it keeps running after you log out and after a reboot.

## Helm

The chart works on any Kubernetes, k3s included.

```bash
helm repo add hotloop-flow https://hotloop.io/hotloop-flow/
helm install line3-flows hotloop-flow/hotloop-flow
```

The chart generates the admin password and the credential secret on first install. It reads both back off the existing Secret on every upgrade, so your stored credentials stay readable. The install notes print how to read the password. For the release above:

```bash
kubectl get secret line3-flows-auth -o jsonpath='{.data.admin-password}' | base64 -d
kubectl port-forward svc/line3-flows 1880:8080
```

The user is `admin`.

One release is one instance, and the chart pins `replicaCount: 1`, which keeps a single source of truth for the instance. Each instance holds flow state and live connections to brokers and PLCs. Two pods behind one Service would both subscribe and both write, and InfluxDB would store every reading twice. To run more, install another release with its own flows. Two releases can also share one job, with a lease that lets only one of them write to equipment at a time, as in [a warm standby with a lease](/flow/failover/).

It's small too. The default `resources.preset` is `small`, requesting 10m of CPU and 64Mi of memory. Flow's process measured 16.6 MiB resident at idle, so it schedules on an edge node with 64Mi to spare. The node-red chart's default 512Mi request would sit in Pending there.

The pod runs as uid 65532 on a read-only root filesystem, with no privilege escalation, `RuntimeDefault` seccomp, and every Linux capability dropped, discovery included.

The chart has three network modes:

| Mode | What it gets | Instances per node |
|---|---|---|
| `cluster` | A ClusterIP, and whatever the cluster routes. The default, and the right answer unless you need layer 2. | Unlimited |
| `host` | The host's interfaces, ARP table and broadcast domain. | One, since the port is the node's |
| `macvlan` | Its own MAC and IP on the target VLAN, sitting on the segment with the PLCs. Needs Multus. | Unlimited |

`macvlan` is why the modes exist, because a pod that only sees what the cluster routes to it can't scan a PLC network. Every instance carries its own address, so instances share a segment with no port collisions. The [Flow README](https://github.com/HotLoop-io/hotloop-flow#deploying-on-kubernetes) covers the modes and the resource presets in full.

:::note[Where the chart has been run]
The chart has been installed and exercised on a four-node k3s cluster, in the default `cluster` network mode. The run covered login, a flow deployed through the API, that flow surviving a pod restart, upgrades, and a deploy from the EmberNET App Store through Fleet. The `host` and `macvlan` modes render, lint, and are rejected when misconfigured, and have been run on bare metal (2026-11-17).
:::

## One VLAN per tab

A tab, a subflow or a single node can bind its connections to a network interface. One Flow can therefore keep a tab for each machine on a box whose one port carries a VLAN for each, even when every VLAN has the same subnet and the same device addresses. On a tab, set the `FLOW_NETWORK_INTERFACE` environment variable and every client node on it inherits it. The `modbus-server` node has the same field, so two servers can listen on the same address and port, one per VLAN.

The pod has to see the VLAN interface, so run it with the host's network: `network.mode: host` in the chart, or `Network=host` in a Quadlet unit. Binding a socket to an interface needs no capability on Linux 5.7 and later. On an older kernel it needs `CAP_NET_RAW`, and the chart value `bindToInterface.netRaw` (default `false`) adds that one capability and nothing else. The lab proof used two network namespaces that share `192.168.1.0/24`.

## From the EmberNET App Store

Running Flow needs no EmberNET step. The chart carries the labels the EmberNET App Store looks for, so if you already run EmberCORE, Flow is in its catalog and shows up as a tile.

For a tenant on its own cluster, EmberCORE deploys it through Fleet, which needs EmberCORE 4.9.37 or later. The chart puts EmberCORE's tenant labels on everything it creates.

The deployed tile gets its name and icon right. The pod and the Service carry the `embernet.ai/app-icon` annotation, which defaults to the chart's own icon, so EmberCORE never has to guess an icon from the release name. Set `embernet.appIcon` to use your own, and serve it with `Access-Control-Allow-Origin`, or the tile comes up blank. The `embernet.ai/app-name` label is the chart name. The instance is in `app.kubernetes.io/instance` and the Service name, and no selector changed, so upgrading in place is fine.

The [release notes](https://hotloop.io/releases/flow/) have every version back to 0.1.0.

## From source

You need Go and Node. The editor is built first and embedded into the binary with `go:embed`, so every binary a Go build produces has the editor inside.

```bash
git clone https://github.com/HotLoop-io/hotloop-flow.git
cd hotloop-flow
(cd web && npm ci && npm run build)
go build -o hotloop-flow ./cmd/hotloop-flow
```

The default data directory is `/data`, which suits a container. On your laptop, point it somewhere else:

```bash
export HOTLOOP_FLOW_DATA_DIR=./data
export HOTLOOP_FLOW_ADMIN_USER=admin
export HOTLOOP_FLOW_ADMIN_PASSWORD_HASH="$(./hotloop-flow hash-password -password 'something-long')"
export HOTLOOP_FLOW_CREDENTIAL_SECRET='<the secret>'
./hotloop-flow
```

## Coming from Emberwire 0.1.0

2.x is a clean break from 0.1.0. The `EMBERWIRE_*` variables are `HOTLOOP_FLOW_*` now. The two database config node types are `hotloop-flow-influxdb` and `hotloop-flow-postgres`, WASM modules export `hotloop_flow_*`, metrics are `hotloop_flow_*`, and the deploy header is `HotLoop-Flow-Deployment-Rev`.

Flow can't read a credentials file from 0.1.0. At startup it names the file, says Emberwire wrote it, and tells you to move it aside and enter the credentials again. The 0.1.0 image is still at `ghcr.io/embernet-ai/emberwire:0.1.0`, and the [release notes](https://hotloop.io/releases/flow/) list every break.
