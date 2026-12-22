---
reviewed: hotloop=4.27.1
title: "Upgrading HotLoop Gateway to {{hotloop}}"
description: "Upgrade HotLoop Gateway from any release. Eight paths cover a plain helm upgrade, added migrations, and the move to PostgreSQL 17."
sidebar:
  label: "Upgrading"
---

Eight ways onto {{hotloop}}, and they are nothing alike. From 4.25.7 it is a plain `helm upgrade`. It adds four migrations and a recordings volume. The volume does nothing until a camera is set to record. From 4.24.7 it is a plain `helm upgrade` that adds two migrations and turns on X.509 sign-in for the OPC UA server. From 4.22.1 it is a plain `helm upgrade` that adds five tables and columns and mounts the host read-only for box health, so check your Pod Security profile. From 4.18.11 it is a plain `helm upgrade`, but two things change what a running plant does, so read them first. From 4.18.10 the database engine changes under you, and you want to know that before it happens. From 4.17.0 it's a plain `helm upgrade`, with a couple of defaults that moved. From 4.16.0 you go through 4.17.0 first, and afterwards a new Secret is as much a part of your plant's data as the database is. From 4.3.1 it's a renamed chart that a plain `helm upgrade` can't touch, and you go through 4.16.0 and 4.17.0 on the way. The release notes cover one hop at a time, and none of them covers jumping over a release, so this page doesn't promise that one works. Find the one that's yours and read all of it before you touch a running plant.

:::caution[Coming from 4.20.2 or earlier: an OPC UA client on Basic256 stops connecting]
4.21.0 turned `Basic128Rsa15` and `Basic256` off by default, on upgrades as well as new installs. The server no longer lists them and refuses a client that asks for one by name. Check whether any OPC UA client of yours (Ignition's connection shows it) speaks nothing newer than `Basic256`, and move it to `Basic256Sha256`. If it can't move, `HOTLOOP_OPCUA_SERVER_ALLOW_DEPRECATED_POLICIES=true` (chart `opcuaServer.allowDeprecatedPolicies: true`) brings the two back, and the server says so at start. 4.21.0 also adds migration 0027, a new table, so the upgrade is otherwise a plain `helm upgrade`. The release check started 4.20.2 on the migrated schema and it ran, so the table is not a reason a rollback is unsafe.
:::

:::note[Older charts are fetched by URL]
The chart repository's index keeps the Gateway's charts back to 4.18.10, so `hotloop/hotloop --version 4.18.10` resolves. IoT and Edge start at 4.18.10.
:::

## Upgrading from 4.25.7

A plain `helm upgrade`, and nothing already on the box changes. Four migrations run at the first start, and each only adds. They are `0033_protocol_definitions` and `0034_energy_role`. They are also `0035_camera_recording` and `0036_net_finds_adapters`. No new Secret and no changed default.

- **The charts add a recordings volume.** `recordings.persistence` is 50Gi by default. It does nothing until a camera is set to record.

## Upgrading from 4.24.7

A plain `helm upgrade`, and nothing already on the box changes. Two migrations run at the first start and each only adds: `0031_unifi_known_home` and `0032_security_levels`. A rollback to 4.24.7 runs on the new schema, and it was tested that way.

- **X.509 sign-in on the OPC UA server is on.** `opcuaServer.allowX509` is `true` in the charts, and a certificate only signs in as the user an admin attached it to.
- **The broker Service publishes 1883 and 8883 by name.** Whatever port the pod listens on, every in-cluster client keeps dialing `<release>-broker:1883`, so a pod on the node's network beside a node's own broker works without a change on your side.

## Upgrading from 4.22.1

A plain `helm upgrade`, and nothing already on the box changes. Five migrations run at the first start and each only adds: `0028_unifi_port_cycles`, `0029_energy`, `0030_energy_demand`, `0031_unifi_known_home` and `0032_security_levels`. The two defaults in [Upgrading from 4.24.7](#upgrading-from-4247) apply here too. A backup taken on 4.22.1 restores here, and one taken here does not restore onto an older release, so take a backup first if you may go back.

- **The chart now mounts the host read-only for box health.** The Gateway and Edge charts mount the host's root and `/proc` so the EmberNet dashboard can read the box's disk, CPU and memory. No privilege is added. A cluster on the restricted Pod Security profile refuses a hostPath, so set `opcuaServer.dashboard.boxHealth.enabled: false` there before you upgrade. [Install the Gateway](/gateway/install/#box-health-and-the-host-mount) has the values.
- **Finished features now ship on.** Wherever a chart has the feature, `broker.enabled`, `opcuaServer.enabled`, `reports.enabled`, `backup.enabled` (daily, `backup.interval: 24h`), `notify.enabled` with every alarm channel, `edgePublish.enabled`, `monitoring.serviceMonitor.enabled` (rendered only where the Prometheus operator's CRDs are installed) and `ingress.enabled` are true. The Ingress has no hostname, so it answers any host your ingress class serves: set `ingress.hosts[0].host` to pin it to one name. An alarm channel or the edge publisher with nowhere to send waits and says so, and an admin gives it a destination under Settings, "Where alarms and readings go". A value your own file sets still wins, and each one set to `false` renders no listener, Service, volume or Ingress.
- **One new login that can read and nothing else.** The chart makes `embernet-dashboard-read` and its Secret `<release>-opcua-dashboard` at the first install of this version and never rotates it.
- **UniFi commands exist and are off.** Five kinds of point can command a console, and each stays read-only until a person arms that tag. The console account has to be a local Administrator for them to work.
- **The Quadlet upgrade unit skips itself.** `hotloop-db-upgrade` runs only when the volume still holds PostgreSQL 16 data, so on a box already on 17 it shows inactive, not failed. Take the new unit files from `deploy/quadlet/`.
- **The charts keep the credentials Secret on uninstall,** like the database's volume. To start clean, delete the Secret by hand with the volume.

## Upgrading from 4.18.11

Why bother: agents over MCP can write now, a value you write to a scaled tag lands in the register the way you meant it, a CODESYS runtime is read by the names its programmer gave the variables, HotLoop can send readings and the system log to a Kafka broker, OPC UA PubSub over UADP works in both directions, and a store install signs you in as yourself. [The 4.19.4 release notes](/releases/hotloop-4-19-4/) have the whole list, [4.19.5](/releases/hotloop-4-19-5/) is the multi-arch build of it, and [4.19.8](/releases/hotloop-4-19-8/) adds a Logbook fix and tag pickers that search the whole plant. 4.19.0 to 4.19.3, 4.19.6 and 4.19.7 were tagged and never published, so none of them exists to upgrade from.

```bash
helm repo update
helm upgrade hotloop hotloop/hotloop --version {{hotloop}} \
  --namespace hotloop --reset-then-reuse-values
```

The same for `hotloop-edge`, `hotloop-iot` and `hotloop-relay`. The database is already PostgreSQL 17 from 4.18.11, and nothing here changes it, so `helm rollback` to 4.18.11 is fine.

- **Agents can write.** `allowMcpWrites` is on by default in the code and in all three charts. A deployment that has `allowWrites` on and never set `allowMcpWrites` gets agent writes at this upgrade, through the same gate as the screen. A deployment that saved `allowMcpWrites: false` stays off. If you want agents read-only, set it `false` before you upgrade.
- **The MCP endpoint always has a token.** A bare binary or a Quadlet unit that never set one makes its own at first start and keeps it in its database. `hotloop mcp-token` prints it, and an agent pointed at `/mcp` with no token stops working until you give it that one.
- **Scaled tags.** Write 55.5 to a tag scaled by 0.1 and 555 lands in the register, where 55 used to. If anyone typed raw counts to work around it, that now sends ten times too much. Look at every tag with a scale or an offset that somebody writes by hand, from an automation or from a recipe, and change those numbers to engineering values in the same step as the upgrade.
- **Times are `Z`.** Every time the API writes is UTC. A script that parsed your local offset now gets `Z`.
- **One migration,** `0026`, adds an `options` column to the historian targets, empty for every target that exists.

## Upgrading from 4.18.10

Why bother: the database is PostgreSQL 17 now, and the box moves itself. You also get [integrations](/iot/integrations/) with SNMP and BACnet/IP, kiosk sign-in, alarm escalation, and a UI that installs on a phone. [The 4.18.11 release notes](/releases/hotloop-4-18-11/) have the list. What follows is the part that bites.

PostgreSQL will not open another major version's data directory, so a bare image change would have left every existing box with a database that can't start. HotLoop doesn't ask you to dump and reload. The first start after the upgrade runs a script before the database, and the script does the move.

```bash
helm repo update hotloop
helm upgrade <release> hotloop/hotloop --version {{hotloop}} --reset-then-reuse-values
```

The same for `hotloop-edge` and `hotloop-iot`. Take a backup on 4.18.10 first and copy it off the box. HotLoop's own backup is made by the running app through the running database, so it can't be taken in the step that runs before the database starts.

### What happens on the first start from 4.18.10

- **The database pod sits in `Init`, and the app waits for it.** On the chart it is two init containers on the database pod: the old image hands over its PostgreSQL 16 install and the new image runs `pg_upgrade`, in copy mode, into a new directory beside the old one. It starts the new server once to prove it opens, and only then swaps the names. How long that takes scales with your data, so watch the log the first time on a big one: `kubectl logs <release>-postgresql-0 -c pg-upgrade`. On Quadlet it is `hotloop-db-upgrade.container`, a oneshot unit the database unit requires: `journalctl -u hotloop-db-upgrade`.
- **It needs about as much free space as your data takes, and it checks before it starts.** If there isn't room it stops with the 16 data exactly as it was and the database not started. Free the disk and start it again.
- **`pgdata.pg16` stays on the volume, and it is yours to delete.** The old directory is renamed and left there. It is the whole PostgreSQL 16 database as it stood at the upgrade, which is your backup and your way back, and it is as big as the database. When the box has run on 17 as long as you want:

  ```bash
  # chart
  kubectl -n hotloop exec hotloop-postgresql-0 -c postgresql -- rm -rf /var/lib/postgresql/data/pgdata.pg16
  # Quadlet
  sudo rm -rf "$(sudo podman volume inspect hotloop-db --format '{{.Mountpoint}}')/pgdata.pg16"
  ```

- **A failure leaves you where you were.** If anything fails before the swap, the 16 data is untouched and the database does not start on a half-built directory. On the chart the pod stays in `Init:Error`. On Quadlet the upgrade unit fails and the database unit behind it never starts. Fix what the log says and start it again.
- **`helm rollback` to 4.18.10 will not start its database.** This is the caveat. A rollback puts the database image back to PostgreSQL 16, and 16 will not open a 17 directory. Nothing is lost and nothing is half changed, the database just does not start. Getting it back means the swap in [Going back](/install/helm/#going-back) on the k3s and Helm page: stop the database, move `pgdata` to `pgdata.pg17` and `pgdata.pg16` to `pgdata`. **That drops every write made on 17 since the upgrade,** because `pgdata.pg16` is the database as it was at that moment. Roll forward when you can. The swap back works once, and the next upgrade refuses to run while a `pgdata.pg16` is in the way. It is documented, not run by a test.
- **Quadlet boxes aren't hit by that.** Podman's auto-update rolls back only the app, never the database, and the 4.18.10 app reads a PostgreSQL 17 database fine, because migrations only add. A Quadlet box that rolls an update back keeps running.
- **One new migration, `0025_kiosk_pin`.** It only adds columns, every one with a default, so 4.18.10 runs on the schema it leaves.
- **A lockout is on now, for every install.** Ten wrong passwords or PINs in a row lock that one account for 5 minutes, and an admin can unlock it. A script that retries a wrong password more than ten times starts getting `429`. `HOTLOOP_AUTH_LOCKOUT_ATTEMPTS=0` turns it off.
- **Turning the upgrade off.** `database.postgresql.upgrade.enabled: false` drops the init containers, and a volume still on 16 then stops the database from starting. Leave it on. With it on, a fresh install still pulls the PostgreSQL 16 image once per node, because an init container's image is pulled before it runs.

### Quadlet, and the Relay

Copy the new `hotloop-db.container`, `hotloop-db-upgrade.container`, and `hotloop-db-upgrade.sh` from your product's directory in `deploy/quadlet/` into the units directory, run `systemctl daemon-reload`, and restart `hotloop-db.service`. The database unit requires the upgrade unit, so a box that only got the new database unit does not start on 16 data, and says why. The Relay has no database and nothing to do. It ships at {{hotloop}} because every product ships in lockstep.

### API changes from 4.18.10

- **New routes:** `GET` and `PUT /api/notify/escalation`, `GET /manifest.webmanifest` and `GET /sw.js` (no session, because a phone asks before anybody has signed in), `GET /api/integrations` with `POST /api/integrations/{id}/probe` and `/setup`, `POST /api/auth/kiosk`, `POST /api/auth/activity`, `PUT` and `DELETE /api/users/{username}/pin`, and `DELETE /api/users/{username}/lockout`.
- **A new permission, `notify.escalation`,** admin only. The viewer and operator roles did not get it.
- **Two new protocols,** `snmp` and `bacnet`, in `GET /api/protocols`. The alarm trail has two new event types, `escalated` and `escalation-ended`, and a script that assumes the old list will meet them.
- **Times come back in UTC,** every one history hands back. A script that compared the strings sees the offset become `Z`. One that compares instants sees nothing.

## Upgrading from 4.17.0

Charts older than 4.18.10 are no longer published, so the upgrade path starts at 4.18.10. Follow the section for 4.18.10.

## Upgrading from 4.16.0

Charts older than 4.18.10 are no longer published, so the upgrade path starts at 4.18.10. Follow the section for 4.18.10.

## Upgrading from 4.3.1

Charts older than 4.18.10 are no longer published, so the upgrade path starts at 4.18.10. Follow the section for 4.18.10.
