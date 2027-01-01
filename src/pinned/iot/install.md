---
reviewed: hotloop=4.33.1
title: "Install HotLoop IoT {{hotloop}}"
description: "Install HotLoop IoT on k3s with Helm, or run it on a small PC with Podman Quadlet. Use PostgreSQL or a SQLite file, no license key."
sidebar:
  label: "Install"
---

You want HotLoop IoT running on a box today, with no login and no license key. It first shipped in 4.18.10. The image is `ghcr.io/hotloop-io/hotloop-iot:{{hotloop}}`, built for amd64, arm64 and arm/v7. The chart is `hotloop-iot` in the same Helm repository as the rest of the lineup. Both pull with no login. Helm and Podman Quadlet are the two ways in, and a bare `podman run` from a shell that dies with the session isn't an install.

A cluster gets Helm, and a low-cost box, a NUC or a small industrial PC with no cluster gets Podman Quadlet. Either way you choose the database once: PostgreSQL 17 (the default), or a SQLite file with no database container at all.

## Install on a cluster with Helm

```bash
helm repo add hotloop https://hotloop.io/hotloop
helm repo update
helm install hotloop hotloop/hotloop-iot --version {{hotloop}} \
  --namespace hotloop --create-namespace
```

Call the release `hotloop` whichever product it is. The release name is what the database's volume, the Secrets, and the Service are named after, and keeping it is what lets a site move up a product later.

That deploys IoT plus PostgreSQL 17.11 beside it on a 10 Gi volume, keeping 30 days of history. The chart generates the database password, the MCP token, and an admin password into the release Secret, and reuses them on every upgrade, so a `helm upgrade` never rotates a password out from under you.

For a SQLite file and no database pod, ask for it when you install:

```bash
helm install hotloop hotloop/hotloop-iot --version {{hotloop}} \
  --namespace hotloop --create-namespace \
  --set database.type=sqlite
```

SQLite is one writer on one local disk, so it is one replica, and the volume goes on local storage, never NFS. A site with years of history at one second wants PostgreSQL. The IoT chart takes `postgresql` or `sqlite` and nothing else: asking it for `timescaledb` fails the install. Moving between the two later is a backup and a restore, not a values change, because the new database starts empty. [Backups](/iot/backup/) has the restore.

### Back up the key

The chart also generates `<release>-secret-key` (`hotloop-secret-key` with the commands above). It holds the key that encrypts every password HotLoop keeps for a device. The key is never in the database and never in a backup, so it is part of your data: a backup restores credentials only where that key is mounted. The chart keeps the Secret through a `helm uninstall`. Back it up somewhere other than next to your backups, because a key sitting beside the backups it protects protects nothing. [Install the Gateway](/gateway/install/#back-up-the-key-before-you-need-it) has the whole story, and it is the same key.

### Sign in as admin and open the UI

The user is `admin`. The install notes print the command that reads the password back:

```bash
kubectl -n hotloop get secret hotloop \
  -o jsonpath='{.data.admin-password}' | base64 -d
kubectl -n hotloop port-forward svc/hotloop 8080:8080
```

Open `http://localhost:8080`. That admin account is a bootstrap, not a reset switch: once it exists, changing `auth.admin.password` and upgrading does nothing, so a password somebody set in the UI never gets clobbered by the next deploy.

Now add a device and discover its tags. Writes ship off: every tag is read-only until somebody arms it, and `safety.allowWrites` stays `false` until you decide this deployment gets to move machinery. [The write gate](/gateway/write-gate/) has every check, in order.

### What to set before a real plant sees it

Put these in a values file and install with `-f`.

| Value | Default | Why you'd touch it |
|---|---|---|
| `plant.name`, `plant.siteId` | `HotLoop`, empty | What the plant is called on screens, in pages, and to other sites. |
| `plant.latitude`, `plant.longitude` | empty | Where the plant is, in decimal degrees. [The sun](/iot/sun/) is worked out from them on the box. Both or neither. |
| `global.timezone` | `America/New_York` | Schedules and shift changes run on it. It has to be a real zone name, because one that won't load stops startup. |
| `publicUrl` | empty | The address a phone on the plant Wi-Fi reaches HotLoop at. Without it, notifications have no link back and ntfy gets no Acknowledge button. |
| `safety.allowWrites` | `false` | The master switch. Off, nothing writes to a machine, from anywhere. |
| `safety.allowMcpWrites` | `true` | Lets agents write through the same gate, on since 4.19.4. It follows the master switch: with `safety.allowWrites` off, nothing writes, agents included. Set it `false` and agents can still read the whole plant and never write. |
| `historian.retentionDays` | `30` | Days of history kept. The Gateway and Edge keep 90, because the disk on a low-cost box is small. |
| `logbook.retentionDays` | `90` | Days of entity state changes the [logbook](/iot/logbook/) keeps. |
| `database.postgresql.persistence.size` | `10Gi` | Your history lives here. Size it for your tag count and the retention above. |
| `secretKey.existingSecret` | empty | A Secret you manage holding the device password key. Set it if you render the chart with `helm template`, which can't generate a stable key. |
| `opcuaClient.persistence.enabled` | `false` | Turn it on before you add a secured OPC UA device, so the client's certificates survive a restart. |
| `ingress` | on, any host | The Ingress answers any host your ingress class serves. Set `ingress.hosts[0].host` to pin it to one name, or `ingress.enabled: false` for none. |

## Install on a box with Podman Quadlet

For a box that isn't in a cluster. Quadlet turns the containers into real systemd services: they start on boot with nobody logged in, restart when they die, and log to the journal. It needs **Podman 5.0 or newer**. Debian Bookworm ships 4.3, which has no Quadlet at all, so a low-cost box wants Trixie or newer. Put the database volume on a USB SSD and not the SD card, because history writes all day and SD cards die of exactly that.

The units are in the `iot/` directory of the HotLoop repository, under `deploy/quadlet/`. [Podman Quadlet](/install/quadlet/) explains what each file is. The short version for PostgreSQL:

```bash
sudo cp hotloop.network hotloop.container hotloop-db.container \
  hotloop-db.volume hotloop-data.volume /etc/containers/systemd/

openssl rand -hex 24 | sudo podman secret create hotloop-db-password -
sudo podman run --rm ghcr.io/hotloop-io/hotloop-iot:stable gen-secret-key \
  | sudo podman secret create hotloop-secret-key -
printf '%s' 'a long admin password' \
  | sudo podman run --rm -i ghcr.io/hotloop-io/hotloop-iot:stable hash-password \
  | sudo podman secret create hotloop-admin-password-hash -

sudo systemctl daemon-reload
sudo systemctl start hotloop.service
sudo systemctl status hotloop.service hotloop-db.service
curl -s localhost:8080/api/status
```

Then open `http://<this box>:8080` and log in as `admin`. The three secrets are the database password, the key that encrypts device passwords (lose it and every one has to be typed in again, so keep a copy somewhere that isn't this box), and the bcrypt hash of the admin's password, never the password itself.

For a SQLite file instead, use the files in `iot/sqlite/` and nothing from the directory above. They have the same unit names, so it is one set or the other, never both. It is two files, `hotloop.container` and `hotloop-data.volume`, and two secrets, `hotloop-secret-key` and `hotloop-admin-password-hash`. The database is `/data/hotloop.db` on the `hotloop-data` volume.

The unit follows `:stable`, and Podman moves it once the timer is on:

```bash
sudo systemctl enable --now podman-auto-update.timer
```

A new image migrates the database on its way up. If it can't start, Podman puts the previous one back. The database container does not follow `:stable`, so a database upgrade is always a step you take. [Safe updates](/install/auto-update/) says what an update does, what a rollback cannot undo, and how to hold updates until you say. Take a backup before you turn updates on.

## Move up a product and keep every hour of history

IoT to Edge to the Gateway keeps every device, tag, entity, automation, alarm, user, and hour of history, and [the lineup](/products/) has the how. The move has been run on Quadlet and as a `helm upgrade` on a real cluster. Going back down a product is a move for a spare box, so take a backup first.

## Proof: it ran under systemd and on real low-cost boxes

IoT's SQLite and PostgreSQL Quadlet units have been run under systemd, rootless, from the committed files. A real low-cost box ran them under systemd as root. The 32-bit arm images have been run on real hardware, on bare metal (2026-11-17).

## License

HotLoop IoT is under the HotLoop Source License Agreement 1.0. Under the HotLoop Source License Agreement 1.0, it is free to use and source available. Each version converts to AGPL-3.0 or later four years after its release. Home use is free, and so is use by schools, nonprofits and government bodies for their own operations. See [the License page](/license/) and [Using HotLoop in a business](/business/).
