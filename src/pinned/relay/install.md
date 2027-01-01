---
reviewed: hotloop=4.33.1
title: "Install HotLoop Relay with Helm or Quadlet"
description: "Run HotLoop Relay on a cluster with Helm, or on a low-cost box or industrial PC with Podman Quadlet, with the unit files included."
sidebar:
  label: "Install"
---

You want your machine's readings forwarded even when the uplink drops, and two install paths give you that. HotLoop Relay runs from the Helm chart on a cluster or from a Podman Quadlet unit on a box that isn't in one. Both start on boot and restart when they die. A bare `podman run` from an SSH session is a quick way to try the Relay. The container goes with the session when somebody logs out, and the historian ends up with a hole nobody notices, so use Helm or Quadlet for a Relay that matters.

Whichever path you pick, the Relay needs two things: a broker to publish to and a Sparkplug group id. The image pulls with no login.

## Upgrade an existing Edge Relay in place

Edge Relay is now HotLoop Relay. An install that is already running keeps working. The image `ghcr.io/hotloop-io/hotloop-edge-relay` is the same image, including `:stable`. Upgrade an existing Helm release with the chart `hotloop-edge-relay`, so the pod selector stays the same. A new install uses `hotloop-relay`. The `/edge-relay` binary is the same file as `/relay`. `HOTLOOP_EDGE_RELAY_*` is read when `HOTLOOP_RELAY_*` is unset. The Quadlet file `edge-relay.container` still installs `edge-relay.service`. Install only one of the two files, `edge-relay.container` or `relay.container`. The config topic `hotloop/edge-relay-config/<group>/<node>` is unchanged.

:::note[Coming from 4.17.0 or 4.16.0]
Upgrade the chart with `--reset-then-reuse-values`, and Quadlet users take the new `relay.container`, which follows `:stable` instead of pinning a release. [Upgrading from 4.18.10](/gateway/upgrading/#quadlet-and-the-relay) has the Relay's part.
:::

## Describe your devices and tags in one device file

Both ways read the same document: the devices to poll and the tags to read on them.

```json
{
  "devices": [
    {
      "id": "press-01",
      "name": "Press 1",
      "protocol": "opcua",
      "address": "opc.tcp://press-01.local:4840",
      "enabled": true,
      "pollIntervalMs": 1000
    }
  ],
  "tags": [
    {
      "deviceId": "press-01",
      "name": "Zone1_Temp",
      "address": "ns=2;s=Zone1.Temp",
      "dataType": "float",
      "enabled": true
    }
  ]
}
```

These are the same device and tag shapes the Gateway's API takes, checked with the same rules: a device needs a protocol HotLoop knows, and a tag needs a device that exists. On top of that the Relay catches the two mistakes a hand-edited file makes that a database would have caught. It refuses a device id declared twice and a tag that points at a device that was never declared.

The Relay reads the local file at start and again when a push is cleared, so restart the Relay after you change it. A device file pushed from a Gateway is the one that applies live, and it wins over the local file for as long as it exists.

The file can also carry a `discovery` list of MQTT brokers the Relay listens to for devices that announce themselves, read-only. [The reference](/relay/reference/) has the format.

A device's `config` block can hold credentials, like an OPC UA `username` and `password`. They sit in that file in the clear, and the Relay has no API to hide them behind, so where the file lives matters. Both paths below cover it.

## Install on a cluster with Helm

```bash
helm repo add hotloop https://hotloop.io/hotloop
helm repo update
helm install press-line-3 hotloop/hotloop-relay \
  --version {{hotloop}} --namespace hotloop --create-namespace \
  --set edgePublish.broker=tcp://gateway.plant.local:1883 \
  --set edgePublish.group=Plant1 \
  --set edgePublish.node=press-line-3 \
  -f devices.yaml
```

Set `edgePublish.broker` and `edgePublish.group`, because the chart refuses to render without them. Set `edgePublish.node` too. Left empty, it is the pod's hostname, and a Deployment's pod gets a new name every time it's replaced. After the next node drain, the Gateway's fleet and every Sparkplug host upstream would see a brand new edge node, and the one you registered would show offline.

Broker password: put it in `edgePublish.password`, or name a Secret with a `password` key in `edgePublish.existingSecret`. Turn on `edgePublish.tls` if the broker speaks TLS.

`devices.yaml` carries the same two lists as the device file, under `devices:` and `tags:`:

```yaml
devices:
  - id: press-01
    name: Press 1
    protocol: opcua
    address: "opc.tcp://press-01.local:4840"
    enabled: true
    pollIntervalMs: 1000
tags:
  - deviceId: press-01
    name: Zone1_Temp
    address: "ns=2;s=Zone1.Temp"
    dataType: float
    enabled: true
```

Those end up in a ConfigMap and in the Helm release record, and anybody who can read ConfigMaps in the namespace can read them. If a device carries a password, put the whole device file in a Secret under the key `devices.json` and name it instead. The Secret is mounted in place of the ConfigMap, and `devices` and `tags` are ignored:

```bash
kubectl -n hotloop create secret generic press-devices --from-file=devices.json
helm upgrade press-line-3 hotloop/hotloop-relay --version {{hotloop}} \
  --reset-then-reuse-values --set devicesSecret=press-devices
```

Use `--reset-then-reuse-values` and skip `--reuse-values`. The plain one replays the values the release already has and skips any default a newer chart added. On a Relay installed at 4.16.0 it drops `pushedDevicesFile`, so a push goes right back to dying on the read-only mount, and nothing fails to tell you.

The install notes then warn that no devices are configured, because they count the chart's `devices` list, which you left empty. Check `/status` instead:

```bash
kubectl -n hotloop logs deploy/press-line-3
kubectl -n hotloop port-forward svc/press-line-3 8081:8081
curl localhost:8081/status
```

### The forward queue and its volume

The forward queue lives on its own PVC, 256Mi by default (`persistence.size`), so buffered readings survive the pod moving. The same volume holds the OPC UA client certificate and its trust store at `/data/opcua-client-pki`. A secured server then trusts the Relay once and not after every restart.

`edgePublish.queueMaxBytes` is 64 MiB by default (`67108864`), where it used to be `0`, unbounded. Past the cap the oldest readings are dropped and counted. That is about 248,000 readings, about two minutes at 2,000 readings a second, so size it from your own rate, about 240 bytes a reading with short tag names (measured on the same queue in Edge 4.21.1), and keep it comfortably under `persistence.size`. Set it to `0` and it is unbounded again: a long enough broker outage then fills the volume instead of dropping old readings, a full volume is a second outage stacked on the first, and the install notes say so. A Relay upgraded with `--reuse-values` keeps whatever it had.

You can run with `persistence.enabled=false` since 4.17.0 (on 4.16.0 it killed the Relay at boot). The Relay then uses an emptyDir at `/data` capped at `persistence.size`. Every pod replacement loses the forward queue and every reading buffered in it. A node drain, an eviction, a `kubectl delete pod` and a `helm upgrade` that rolls the pod all replace it. The replacement also loses any pushed device file, so the Relay goes back to the chart's `devices`, and it loses the OPC UA client certificate, so every secured server trusts the Relay again from scratch. The install notes print that warning. That suits a trial, and a Relay whose readings matter keeps the PVC.

A pushed device file lives on that same volume, at `/data/pushed-devices.json` (`pushedDevicesFile` in the chart's values). It wins over the chart's `devices` for as long as it exists, through restarts, reschedules and a `helm upgrade` that changes `devices`. The Relay logs which file it booted from. To go back to the chart's list, clear the push with `DELETE /api/fleet/{id}/config` on the Gateway while the Relay is connected, and it switches to the chart's list on the spot. A push applies live as well, with no restart.

## Install on a box with Podman Quadlet

Use Quadlet on a low-cost box or an industrial PC outside any cluster. It turns the container into a real systemd service. The service starts on boot with nobody logged in, restarts when it dies, and logs to the journal. This unit was run on Podman 4.9.3, and its keys were checked against the `quadlet` binary of Podman 5.8.6. Debian Bookworm ships Podman 4.3, which has no Quadlet, so use Trixie or newer.

The unit and its data volume are in `deploy/quadlet/` in the HotLoop repository, next to `devices.example.json`. Make the directories first:

```bash
sudo mkdir -p /etc/containers/systemd /etc/relay
```

Save this as `/etc/containers/systemd/relay.container`, and change the broker, group, and node for this box:

```ini
[Unit]
Description=HotLoop Relay
Documentation=https://hotloop.io/docs/relay/reference/
After=network-online.target
Wants=network-online.target

[Container]
# Every box tracks :stable, so this line never needs editing.
Image=ghcr.io/hotloop-io/hotloop-relay:stable
AutoUpdate=registry
ContainerName=relay

# The image has no shell or curl, so the binary asks itself. A JSON array,
# not a string, because a string runs through /bin/sh -c and there isn't one.
HealthCmd=["/relay", "--healthcheck"]
HealthInterval=10s
HealthRetries=3
HealthStartPeriod=20s
Notify=healthy
# Podman 4.9 reads Notify=healthy as plain true. Without this line a broken
# release is not rolled back there.
PodmanArgs=--sdnotify=healthy

# The image digest, written by the ExecStartPre below, for the Gateway's fleet list.
EnvironmentFile=/run/relay/relay.env

Environment=HOTLOOP_EDGE_PUBLISH_BROKER=tcp://gateway.example.local:1883
Environment=HOTLOOP_EDGE_PUBLISH_GROUP=Plant1
Environment=HOTLOOP_EDGE_PUBLISH_NODE=press-line-3
# The outage queue's limit, 64 MiB.
Environment=HOTLOOP_EDGE_PUBLISH_QUEUE_MAX_BYTES=67108864
Environment=HOTLOOP_RELAY_DEVICES_FILE=/etc/relay/devices.json
# Where a pushed device file lands, instead of failing on the read-only
# mount below. It wins over the file above for as long as it exists.
Environment=HOTLOOP_RELAY_PUSHED_FILE=/data/pushed-devices.json
Environment=HOTLOOP_LOG_LEVEL=info

# Delete this line if the broker takes anonymous connections.
Secret=relay-broker-password,type=env,target=HOTLOOP_EDGE_PUBLISH_PASSWORD

Volume=/etc/relay/devices.json:/etc/relay/devices.json:ro,Z
Volume=relay-data.volume:/data

# Only reachable from this host, so /status needs no auth.
PublishPort=127.0.0.1:8081:8081

User=65532:65532
ReadOnly=true
Tmpfs=/tmp
NoNewPrivileges=true
DropCapability=all

[Service]
Restart=always
RestartSec=5
# Exit status 75 is a relay stopping because an operator approved an update.
SuccessExitStatus=75

RuntimeDirectory=relay
ExecStartPre=/bin/sh -c '/usr/bin/podman image exists ghcr.io/hotloop-io/hotloop-relay:stable || /usr/bin/podman pull ghcr.io/hotloop-io/hotloop-relay:stable'
ExecStartPre=/bin/sh -c 'echo HOTLOOP_IMAGE_DIGEST=$$(/usr/bin/podman image inspect --format "{{.Digest}}" ghcr.io/hotloop-io/hotloop-relay:stable) > /run/relay/relay.env'

# A bad image fails three healthchecks in about a minute, and then it is rolled back.
TimeoutStartSec=120

[Install]
WantedBy=multi-user.target
```

And this as `/etc/containers/systemd/relay-data.volume`. It holds the forward queue and any pushed device file. It's a named volume so it survives a `podman system prune`, and so its ownership matches the container's non-root user without a chown:

```ini
[Volume]
```

Put the device file at `/etc/relay/devices.json`, then:

```bash
printf '%s' 'your-broker-password' | \
  sudo podman secret create relay-broker-password -
sudo systemctl daemon-reload
sudo systemctl start relay.service
sudo systemctl status relay.service
curl localhost:8081/status
```

If your broker takes anonymous connections, skip the secret and delete the `Secret=` line, which suits an isolated OT network. The `:Z` on the device file mount is for SELinux, and harmless on a distro without it.

To change devices from the box, edit the file and run `sudo systemctl restart relay.service`. A device file pushed from the Gateway needs none of that, because it applies live. While a push is in place it is what the Relay runs and boots from, so your edits to the local file take effect once you clear the push with `DELETE /api/fleet/{id}/config` on the Gateway. When something looks wrong, `sudo journalctl -u relay.service` before anything else. The Relay says which file it is on, and why it rejected a device file or a push, and reading that takes less time than second-guessing your JSON.

### Let Podman update the Relay and roll back a bad image

The unit follows `:stable`, and Podman moves it once its timer is on:

```bash
sudo systemctl enable --now podman-auto-update.timer
```

When the timer fires, Podman pulls `:stable`, and if the digest changed it restarts the unit on the new image. The unit isn't up until the Relay's own healthcheck passes, so if the new image never does, Podman puts the previous one back and starts that. A release that can't start costs a few minutes on one box, and the Relay does not stay down. The forward queue and a pushed device file live on the data volume, which a new image doesn't touch. The Gateway's fleet list shows each Relay's version and image digest and logs a line when one changes.

Podman updates every labeled container on the machine when it runs, not just this one. A site that wants a person to say when has two opt-ins, both in `deploy/quadlet/`. `relay-hold.conf` holds updates until an admin on the Gateway approves them with `POST /api/fleet/{id}/update`, and it needs the timer off for the whole machine. `update-window.conf` lets the timer fire only in a window, like Sunday at 03:00. The Gateway lists what each Relay runs now. The hold was run with a real update held for 30 seconds, then taken on approval, and the reference page, [Updating a Relay](/relay/reference/#updating-a-relay), has everything it does and can't do.

## Manage every Relay from one Gateway

Fleet management is on by default in the Gateway. With no `HOTLOOP_FLEET_BROKER` it listens on the Gateway's own embedded broker, so a Relay pointed at the Gateway shows up with nothing configured. To use another broker, point `HOTLOOP_FLEET_BROKER` at the broker the Relays publish to, with `HOTLOOP_FLEET_USER`, `HOTLOOP_FLEET_PASSWORD` and `HOTLOOP_FLEET_TLS` if it needs them. The Gateway chart has no fleet values of its own, so they go in its `extraEnv`:

```yaml
extraEnv:
  - name: HOTLOOP_FLEET_ENABLED
    value: "true"
  - name: HOTLOOP_FLEET_BROKER
    value: tcp://gateway.plant.local:1883
```

Then register each Relay by its group and node. A Relay that shows up on the broker becomes a fleet member when you register it. `POST` this to `/api/fleet` as a user with `fleet.write`:

```json
{
  "id": "press-line-3",
  "name": "Press line 3",
  "group": "Plant1",
  "nodeId": "press-line-3",
  "statusUrl": "http://press-line-3.hotloop.svc:8081"
}
```

`statusUrl` is optional. Without it the Gateway knows online and offline from births and deaths. With it, the Gateway also polls the Relay's `/status` for queue depth and device counts. A Relay it can't reach shows as unreachable, never as a healthy zero. The Quadlet unit above publishes 8081 on `127.0.0.1`. Change `PublishPort=` so a Gateway on another box reaches `/status`, and then anyone on that network reaches it too.

From then on the Gateway tracks the Relay. It can send `POST /api/fleet/{id}/rebirth`, `POST /api/fleet/{id}/restart`, `POST /api/fleet/{id}/update` or `POST /api/fleet/{id}/config`. That last one is the push, available from 4.17.0 and applying live from 4.18.10. `DELETE /api/fleet/{id}/config` clears a push, and the Relay goes back to its local file on the spot. You drive all of this through the API and MCP. Before you rely on any of it, lock the broker's ACL down so only the Gateway can publish commands and device files. [The overview](/relay/overview/#who-gets-to-command-it) says why.
