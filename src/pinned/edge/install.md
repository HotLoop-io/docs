---
reviewed: hotloop=4.34.7
title: "Install HotLoop Edge {{hotloop}} on k3s or a PC"
description: "Install HotLoop Edge on k3s with Helm or on an industrial PC with Podman Quadlet, with the OPC UA server and Sparkplug publishing on from the first start."
sidebar:
  label: "Install"
---

You can have Edge reading your machine the same hour, and two install paths keep it running after the shell that started it is gone. HotLoop Edge first shipped in 4.18.10. The image is `ghcr.io/hotloop-io/hotloop-edge:{{hotloop}}`, built for amd64, arm64 and arm/v7, and the chart is `hotloop-edge` in the same Helm repository as the rest of the lineup. Both pull with no login. A plain `podman run` is a quick way to kick the tires, and the two paths below are the installs that keep running.

A cluster gets Helm, and an industrial PC or a low-cost box with no cluster gets Podman Quadlet. You choose the database once: TimescaleDB (the default), plain PostgreSQL, or a SQLite file with no database container at all.

## Install on a cluster with Helm

```bash
helm repo add hotloop https://hotloop.io/hotloop
helm repo update
helm install hotloop hotloop/hotloop-edge --version {{hotloop}} \
  --namespace hotloop --create-namespace
```

Call the release `hotloop` whichever product it is. The database's volume, the Secrets and the Service are named after the release, so keeping the name is what lets a site move up a product later.

That deploys Edge plus TimescaleDB 2.30.1 on PostgreSQL 17 beside it on a 20 Gi volume, keeping 90 days of history. The chart generates the database password, the MCP token, and an admin password into the release Secret, and reuses them on every upgrade. It generates `<release>-secret-key` too, the key that encrypts every device password HotLoop keeps. That key is part of your data, and [the Gateway install page](/gateway/install/#back-up-the-key-before-you-need-it) says why and how to back it up. It is the same key.

For plain PostgreSQL or a SQLite file, set `database.type` to `postgresql` or `sqlite` when you install. A SQLite file is one writer on one local disk, so it is one replica and never NFS. Moving between databases later is a backup and a restore, because the new database starts empty. [Backups](/iot/backup/) has the restore.

### Sign in and open the first screen

The user is `admin`. The install notes print the command that reads the password back:

```bash
kubectl -n hotloop get secret hotloop \
  -o jsonpath='{.data.admin-password}' | base64 -d
kubectl -n hotloop port-forward svc/hotloop 8080:8080
```

Open `http://localhost:8080`. Every tag starts read-only until somebody arms it, and `safety.allowWrites` stays `false` until you decide this box can move machinery. [The write gate](/gateway/write-gate/) has every check, in order.

### Point the OPC UA server and Sparkplug publishing at your plant

Both are on from the first install. Each idles until it has what it needs, so neither stops the install or the start. Set either one to `false` and it renders no listener, Service, volume or Ingress.

**The OPC UA server** is on (`opcuaServer.enabled`), on port 4840, with authentication on and a generated `opcua-reader` login that an admin sees under Settings. Set `opcuaServer.endpointHost` to the name a client reaches the box at, so the certificate matches it. [The OPC UA server](/edge/opc-ua-server/) has the security model, and a client writes a writable tag through Safe writes.

**Box health and the host mount.** The chart's OPC UA server also serves this box's own health (CPU, memory, disk, and real-time jitter when an agent writes the file) for the EmberNET dashboard, and it makes a login for the dashboard that can read tags and values and nothing else. That is on by default: the chart mounts the host's root at `/host` and its `/proc` at `/host/proc`, both read-only, and adds no privilege. A cluster that enforces the restricted Pod Security profile refuses a hostPath, and there you set `opcuaServer.dashboard.boxHealth.enabled: false` for no device and no mounts, or `opcuaServer.dashboard.boxHealth.hostMount: false` to keep the device with the disk and CPU reading bad and saying what to mount. [The OPC UA server](/edge/opc-ua-server/#box-health-for-the-embernet-dashboard) has the rest.

**Sparkplug publishing** is on (`edgePublish.enabled`) and waits for a destination. Set `edgePublish.broker` and `edgePublish.group`, or have an admin enter them under Settings, "Where alarms and readings go" (what is saved there wins over the values, and the edge publisher picks it up at the next restart). Set `edgePublish.node` too, or the node id is the release name. The forward queue lives on a 1 Gi volume, `edgePublish.queueMaxBytes` defaults to 64 MiB (about 248,000 readings: about two minutes at 2,000 readings a second, at about 240 bytes a reading), and past it the oldest readings are dropped and counted. `0` is unbounded, and a long enough outage then fills the volume. Edge publishing needs `replicaCount` 1, and the chart refuses to render otherwise. [Edge publish and store-and-forward](/edge/edge-publish/) has what it does when the uplink dies.

### Set these values before a real plant depends on Edge

| Value | Default | Why you'd touch it |
|---|---|---|
| `plant.name`, `plant.siteId` | `HotLoop`, empty | What the plant is called on screens, in pages, and to other sites. |
| `global.timezone` | `America/New_York` | Schedules and shift changes run on it. It has to be a real zone name. |
| `publicUrl` | empty | The address a phone on the plant Wi-Fi reaches HotLoop at. Without it, notifications have no link back. |
| `safety.allowWrites` | `false` | The master switch. Off, nothing writes to a machine, from anywhere. |
| `historian.retentionDays` | `90` | Days of history kept. |
| `database.postgresql.persistence.size` | `20Gi` | Your history lives here. Size it for your tag count and the retention above. |
| `opcuaClient.persistence.enabled` | `false` | Turn it on before you add a secured OPC UA device, so the client's certificates survive a restart. |
| `secretKey.existingSecret` | empty | A Secret you manage holding the device password key. Set it if you render the chart with `helm template`. |

## Install on a PC with Podman Quadlet

Quadlet turns the containers into real systemd services. They start on boot with nobody logged in, restart when they die, and log to the journal. It needs **Podman 5.0 or newer**. Debian Bookworm ships Podman 4.3, which has no Quadlet, so put a low-cost box on Trixie or newer. Put the database volume on a USB SSD and not the SD card.

The units are in the `edge/` directory of the HotLoop repository, under `deploy/quadlet/`, and they have the same names as IoT's and the Gateway's. [Podman Quadlet](/install/quadlet/) explains each file.

```bash
sudo cp hotloop.network hotloop.container hotloop-db.container \
  hotloop-db.volume hotloop-data.volume /etc/containers/systemd/

openssl rand -hex 24 | sudo podman secret create hotloop-db-password -
sudo podman run --rm ghcr.io/hotloop-io/hotloop-edge:stable gen-secret-key \
  | sudo podman secret create hotloop-secret-key -
printf '%s' 'a long admin password' \
  | sudo podman run --rm -i ghcr.io/hotloop-io/hotloop-edge:stable hash-password \
  | sudo podman secret create hotloop-admin-password-hash -

sudo systemctl daemon-reload
sudo systemctl start hotloop.service
sudo systemctl status hotloop.service hotloop-db.service
curl -s localhost:8080/api/status
```

Then open `http://<this box>:8080` and log in as `admin`. Keep a copy of the key somewhere off this box, because with the key you never retype a device password.

The unit publishes port 8080. The OPC UA server (4840) and the embedded MQTT broker (1883) are on inside the container, and a `PublishPort=` line in `hotloop.container` reaches either one from outside the box. The Quadlet unit keeps 90 days of history by default, the same as the chart.

For plain PostgreSQL, take the TimescaleDB unit and add `Environment=HOTLOOP_HISTORIAN_TIMESCALE=false` to `hotloop.container`. For a SQLite file, use the files in `edge/sqlite/` and nothing from the directory above, because they share unit names: `hotloop.container`, `hotloop-data.volume`, and two secrets, `hotloop-secret-key` and `hotloop-admin-password-hash`.

The unit follows `:stable`, and Podman moves it once the timer is on:

```bash
sudo systemctl enable --now podman-auto-update.timer
```

A new image migrates the database on its way up, and if it can't start, Podman puts the previous one back. The database container does not follow `:stable`, so you choose when a database upgrade happens. [Safe updates](/install/auto-update/) says what an update does, what a rollback cannot undo, and how to hold updates until you say. Take a backup before you turn updates on.

## Move up a product without losing history

IoT to Edge to the Gateway keeps every device, tag, entity, automation, alarm, user, and hour of history. On Quadlet it is copying the bigger product's `hotloop.container` and `hotloop-db.container` over yours, and [the lineup](/products/) has the Helm form. The move has been run on Quadlet, IoT then Edge then the Gateway on one database volume, and as a `helm upgrade` on a real cluster. Take a backup first, and keep the box on its product once it has moved up.

## Proven under systemd and on real hardware

The Edge Quadlet units have been run under systemd, rootless, including an update that migrates, can't start, and gets rolled back. A real low-cost box under systemd as root and the 32-bit arm images have run on real hardware, on bare metal (2026-11-17).

## Use Edge free under the HotLoop Source License

HotLoop Edge is under the HotLoop Source License Agreement 1.0. Under the HotLoop Source License Agreement 1.0, it is free to use and source available. Each version converts to AGPL-3.0 or later four years after its release. Home use is free, and so is use by schools, nonprofits and government bodies for their own operations. See [the License page](/license/) and [Using HotLoop in a business](/business/).
