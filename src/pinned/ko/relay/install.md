---
title: "HotLoop Relay 설치"
description: "클러스터에서는 Helm으로, 저가형 장비나 산업용 PC에서는 Podman Quadlet으로 HotLoop Relay를 실행하세요. 유닛 파일이 포함되어 있습니다."
sidebar:
  label: "설치"
---

두 가지 설치 방법이 업링크가 끊겨도 기계의 값을 계속 전달하게 해 줍니다. HotLoop Relay는 클러스터에서는 Helm 차트로, 클러스터에 속하지 않은 장비에서는 Podman Quadlet 유닛으로 실행됩니다. 둘 다 부팅 때 시작하고 죽으면 다시 시작합니다. SSH 세션에서 쓰는 단순한 `podman run`은 Relay를 빠르게 시험해 보는 방법입니다. 누군가 로그아웃하면 컨테이너도 세션과 함께 사라지고, 히스토리안에는 아무도 모르는 구멍이 남으므로 중요한 Relay에는 Helm이나 Quadlet을 쓰세요.

어떤 방법을 고르든 Relay에는 두 가지가 필요합니다. 게시할 브로커와 Sparkplug 그룹 id입니다. 이미지는 로그인 없이 받습니다.

## 기존 Edge Relay를 그 자리에서 업그레이드하세요

Edge Relay는 이제 HotLoop Relay입니다. 이미 실행 중인 설치는 계속 동작합니다. 이미지 `ghcr.io/hotloop-io/hotloop-edge-relay`는 `:stable`을 포함해 같은 이미지입니다. 파드 셀렉터가 그대로 유지되도록 기존 Helm 릴리스는 차트 `hotloop-edge-relay`로 업그레이드하세요. 새 설치는 `hotloop-relay`를 씁니다. `/edge-relay` 바이너리는 `/relay`와 같은 파일입니다. `HOTLOOP_RELAY_*`가 설정되어 있지 않으면 `HOTLOOP_EDGE_RELAY_*`를 읽습니다. Quadlet 파일 `edge-relay.container`는 여전히 `edge-relay.service`를 설치합니다. 두 파일 `edge-relay.container`와 `relay.container` 중 하나만 설치하세요. 설정 토픽 `hotloop/edge-relay-config/<group>/<node>`는 바뀌지 않았습니다.

:::note[4.17.0 또는 4.16.0에서 오시는 경우]
차트는 `--reset-then-reuse-values`로 업그레이드하고, Quadlet 사용자는 릴리스를 고정하지 않고 `:stable`을 따르는 새 `relay.container`를 받으세요. [4.18.10에서 업그레이드](/ko/gateway/upgrading/#quadlet과-relay)에 Relay 부분이 있습니다.
:::

## 장치와 태그를 장치 파일 하나에 기술하세요

두 방법 모두 같은 문서를 읽습니다. 폴링할 장치와 그 장치에서 읽을 태그입니다.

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

이는 Gateway의 API가 받는 것과 같은 장치와 태그 형태이며, 같은 규칙으로 검사합니다. 장치에는 HotLoop이 아는 프로토콜이 필요하고, 태그에는 존재하는 장치가 필요합니다. 여기에 더해 손으로 고친 파일이 저지르는, 데이터베이스였다면 잡았을 두 가지 실수를 Relay가 잡습니다. 두 번 선언된 장치 id와, 선언된 적 없는 장치를 가리키는 태그를 거부합니다.

Relay는 시작할 때와 푸시가 해제될 때 로컬 파일을 읽으므로, 바꾼 뒤에는 Relay를 다시 시작하세요. Gateway에서 푸시한 장치 파일은 즉시 적용되며, 존재하는 동안 로컬 파일보다 우선합니다.

파일에는 스스로 알리는 장치를 찾기 위해 Relay가 수신하는 MQTT 브로커의 `discovery` 목록도 담을 수 있으며, 읽기 전용입니다. 형식은 [레퍼런스](/ko/relay/reference/)에 있습니다.

장치의 `config` 블록에는 OPC UA `username`과 `password` 같은 자격 증명이 들어갈 수 있습니다. 그 파일에 평문으로 있고 Relay에는 이를 가려 줄 API도 없으므로, 파일을 어디에 두느냐가 중요합니다. 아래 두 방법 모두 이를 다룹니다.

## Helm으로 클러스터에 설치하세요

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

`edgePublish.broker`와 `edgePublish.group`을 설정하세요. 차트는 이것 없이는 렌더링을 거부합니다. `edgePublish.node`도 설정하세요. 비워 두면 파드의 호스트 이름이 되는데, Deployment의 파드는 교체될 때마다 새 이름을 받습니다. 다음 노드 드레인 뒤에 Gateway의 플릿과 상위의 모든 Sparkplug 호스트는 완전히 새로운 엣지 노드를 보게 되고, 등록해 둔 노드는 오프라인으로 보입니다.

브로커 비밀번호는 `edgePublish.password`에 넣거나, `edgePublish.existingSecret`에 `password` 키가 있는 Secret의 이름을 지정하세요. 브로커가 TLS를 쓰면 `edgePublish.tls`를 켜세요.

`devices.yaml`에는 장치 파일과 같은 두 목록이 `devices:`와 `tags:` 아래에 들어갑니다.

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

이 값들은 ConfigMap과 Helm 릴리스 기록에 남습니다. 네임스페이스의 ConfigMap을 읽을 수 있는 사람은 누구나 읽을 수 있습니다. 장치에 비밀번호가 있다면 장치 파일 전체를 키 `devices.json`으로 Secret에 넣고 그 이름을 지정하세요. Secret이 ConfigMap 대신 마운트되며 `devices`와 `tags`는 무시됩니다.

```bash
kubectl -n hotloop create secret generic press-devices --from-file=devices.json
helm upgrade press-line-3 hotloop/hotloop-relay --version {{hotloop}} \
  --reset-then-reuse-values --set devicesSecret=press-devices
```

`--reuse-values`는 쓰지 말고 `--reset-then-reuse-values`를 쓰세요. 일반 옵션은 릴리스가 이미 가진 값을 그대로 다시 적용하고 더 새로운 차트가 추가한 기본값은 건너뜁니다. 4.16.0에 설치한 Relay에서는 `pushedDevicesFile`이 빠져서, 푸시가 다시 읽기 전용 마운트에서 죽고 아무것도 실패로 알려 주지 않습니다.

설치 노트는 그다음 장치가 설정되지 않았다고 경고하는데, 비워 둔 차트의 `devices` 목록을 세기 때문입니다. 대신 `/status`를 확인하세요.

```bash
kubectl -n hotloop logs deploy/press-line-3
kubectl -n hotloop port-forward svc/press-line-3 8081:8081
curl localhost:8081/status
```

### 전달 큐와 그 볼륨

전달 대기열은 자체 PVC에 있으며 기본은 256Mi(`persistence.size`)이므로, 버퍼에 있는 값은 파드가 옮겨 가도 살아남습니다. 같은 볼륨이 `/data/opcua-client-pki`에 OPC UA 클라이언트 인증서와 그 신뢰 저장소를 담습니다. 그러면 보안 서버가 재시작할 때마다가 아니라 한 번만 Relay를 신뢰합니다.

`edgePublish.queueMaxBytes`는 기본 64 MiB(`67108864`)이며, 예전에는 상한 없는 `0`이었습니다. 상한을 넘으면 가장 오래된 값이 버려지고 집계됩니다. 약 248,000개 값, 초당 2,000개 기준 약 2분이므로, 직접 쓰는 속도로 크기를 정하세요. 짧은 태그 이름 기준 값 하나는 약 240바이트(Edge 4.21.1의 같은 대기열에서 측정)이며, `persistence.size`보다 넉넉히 작게 두세요. `0`으로 설정하면 다시 상한이 없어집니다. 충분히 긴 브로커 장애는 오래된 값을 버리는 대신 볼륨을 채우고, 가득 찬 볼륨은 첫 번째 장애 위에 쌓이는 두 번째 장애이며, 설치 노트가 이를 알려 줍니다. `--reuse-values`로 업그레이드한 Relay는 기존 값을 유지합니다.

4.17.0부터 `persistence.enabled=false`로 실행할 수 있습니다(4.16.0에서는 부팅 때 Relay가 죽었습니다). 그러면 Relay는 `persistence.size`로 제한된 `/data`의 emptyDir을 씁니다. 파드가 교체될 때마다 전달 대기열과 그 안에 버퍼된 모든 값이 사라집니다. 노드 드레인, 축출, `kubectl delete pod`, 파드를 교체하는 `helm upgrade`가 모두 파드를 교체합니다. 교체된 파드는 푸시한 장치 파일도 잃으므로 Relay는 차트의 `devices`로 돌아가고, OPC UA 클라이언트 인증서도 잃으므로 모든 보안 서버가 처음부터 다시 Relay를 신뢰합니다. 설치 노트가 이 경고를 출력합니다. 시험용으로는 괜찮고, 값이 중요한 Relay는 PVC를 유지합니다.

푸시한 장치 파일은 같은 볼륨의 `/data/pushed-devices.json`(차트 값의 `pushedDevicesFile`)에 있습니다. 존재하는 동안 재시작, 재스케줄, `devices`를 바꾸는 `helm upgrade`를 거쳐도 차트의 `devices`보다 우선합니다. Relay는 어느 파일로 부팅했는지 로그로 남깁니다. 차트의 목록으로 돌아가려면 Relay가 연결된 동안 Gateway에서 `DELETE /api/fleet/{id}/config`로 푸시를 해제하세요. 그러면 즉시 차트의 목록으로 전환됩니다. 푸시는 재시작 없이 즉시 적용되기도 합니다.

## Podman Quadlet으로 장비에 설치하세요

클러스터 밖의 저가형 장비나 산업용 PC에서는 Quadlet을 쓰세요. 컨테이너를 진짜 systemd 서비스로 만듭니다. 서비스는 아무도 로그인하지 않아도 부팅 때 시작하고, 죽으면 다시 시작하며, 저널에 로그를 남깁니다. 이 유닛은 Podman 4.9.3에서 실행했고, 키는 Podman 5.8.6의 `quadlet` 바이너리로 확인했습니다. Debian Bookworm은 Quadlet이 없는 Podman 4.3을 제공하므로 Trixie 이상을 쓰세요.

유닛과 그 데이터 볼륨은 HotLoop 저장소의 `deploy/quadlet/`에 `devices.example.json`과 함께 있습니다. 먼저 디렉터리를 만드세요.

```bash
sudo mkdir -p /etc/containers/systemd /etc/relay
```

이것을 `/etc/containers/systemd/relay.container`로 저장하고, 이 장비에 맞게 브로커, 그룹, 노드를 바꾸세요.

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

그리고 이것을 `/etc/containers/systemd/relay-data.volume`으로 저장하세요. 전달 큐와 푸시된 장치 파일을 보관합니다. `podman system prune`을 견디도록, 그리고 chown 없이 소유권이 컨테이너의 비 root 사용자와 맞도록 이름 있는 볼륨으로 만들었습니다.

```ini
[Volume]
```

장치 파일을 `/etc/relay/devices.json`에 두고 다음을 실행하세요.

```bash
printf '%s' 'your-broker-password' | \
  sudo podman secret create relay-broker-password -
sudo systemctl daemon-reload
sudo systemctl start relay.service
sudo systemctl status relay.service
curl localhost:8081/status
```

브로커가 익명 연결을 받는다면 시크릿을 건너뛰고 `Secret=` 줄을 지우세요. 격리된 OT 네트워크에 맞는 방법입니다. 장치 파일 마운트의 `:Z`는 SELinux용이며, 없는 배포판에서도 무해합니다.

장비에서 장치를 바꾸려면 파일을 고치고 `sudo systemctl restart relay.service`를 실행하세요. Gateway에서 푸시한 장치 파일은 즉시 적용되므로 이런 작업이 필요 없습니다. 푸시가 있는 동안에는 그것이 Relay가 실행하고 부팅하는 대상이므로, 로컬 파일의 수정은 Gateway에서 `DELETE /api/fleet/{id}/config`로 푸시를 해제한 뒤에 적용됩니다. 무언가 이상해 보이면 다른 것보다 먼저 `sudo journalctl -u relay.service`를 보세요. Relay는 어느 파일을 쓰는지, 장치 파일이나 푸시를 왜 거부했는지 알려 주며, 그것을 읽는 편이 JSON을 의심하는 것보다 빠릅니다.

### Podman이 Relay를 업데이트하고 잘못된 이미지를 롤백하게 하세요

유닛은 `:stable`을 따르며, Podman은 타이머가 켜져 있으면 이를 갱신합니다.

```bash
sudo systemctl enable --now podman-auto-update.timer
```

타이머가 동작하면 Podman은 `:stable`을 받고, 다이제스트가 바뀌었으면 새 이미지로 유닛을 다시 시작합니다. Relay 자체의 헬스체크를 통과하기 전까지는 유닛이 올라온 것으로 치지 않으므로, 새 이미지가 끝내 통과하지 못하면 Podman이 이전 이미지를 되돌려 놓고 시작합니다. 시작할 수 없는 릴리스는 장비 한 대에서 몇 분을 쓸 뿐이며, Relay는 멈춘 채로 있지 않습니다. 전달 대기열과 푸시한 장치 파일은 데이터 볼륨에 있고, 새 이미지는 이를 건드리지 않습니다. Gateway의 플릿 목록은 각 Relay의 버전과 이미지 다이제스트를 보여 주고, 바뀔 때 한 줄을 로그로 남깁니다.

Podman은 실행될 때 장비의 라벨이 붙은 모든 컨테이너를 업데이트하며, 이 컨테이너만 하는 것이 아닙니다. 사람이 시점을 정하기를 원하는 현장에는 두 가지 선택 기능이 있으며 둘 다 `deploy/quadlet/`에 있습니다. `relay-hold.conf`는 Gateway의 관리자가 `POST /api/fleet/{id}/update`로 승인할 때까지 업데이트를 보류하며, 장비 전체의 타이머를 꺼야 합니다. `update-window.conf`는 일요일 03:00 같은 시간대에서만 타이머가 동작하게 합니다. Gateway는 각 Relay가 지금 무엇을 실행하는지 나열합니다. 보류는 실제 업데이트를 30초 동안 보류했다가 승인으로 적용하는 방식으로 실행해 보았고, 참조 페이지 [Relay 업데이트](/ko/relay/reference/#relay-업데이트)에 그것이 하는 일과 할 수 없는 일이 모두 있습니다.

## 하나의 Gateway에서 모든 Relay를 관리하세요

Gateway에서는 플릿 관리가 기본으로 켜져 있습니다. `HOTLOOP_FLEET_BROKER`가 없으면 Gateway 자체의 내장 브로커에서 수신하므로, Gateway를 가리키는 Relay는 아무 설정 없이 나타납니다. 다른 브로커를 쓰려면 `HOTLOOP_FLEET_BROKER`를 Relay가 게시하는 브로커로 지정하고, 필요하면 `HOTLOOP_FLEET_USER`, `HOTLOOP_FLEET_PASSWORD`, `HOTLOOP_FLEET_TLS`를 함께 지정하세요. Gateway 차트에는 플릿 전용 값이 없으므로 `extraEnv`에 넣습니다.

```yaml
extraEnv:
  - name: HOTLOOP_FLEET_ENABLED
    value: "true"
  - name: HOTLOOP_FLEET_BROKER
    value: tcp://gateway.plant.local:1883
```

그다음 각 Relay를 그룹과 노드로 등록하세요. 브로커에 나타난 Relay는 등록하면 플릿의 구성원이 됩니다. `fleet.write`가 있는 사용자로 다음을 `/api/fleet`에 `POST`하세요.

```json
{
  "id": "press-line-3",
  "name": "Press line 3",
  "group": "Plant1",
  "nodeId": "press-line-3",
  "statusUrl": "http://press-line-3.hotloop.svc:8081"
}
```

`statusUrl`은 선택입니다. 없으면 Gateway는 birth와 death로 온라인과 오프라인을 압니다. 있으면 Gateway가 Relay의 `/status`도 폴링해 대기열 깊이와 장치 수를 확인합니다. 도달할 수 없는 Relay는 정상적인 0이 아니라 도달 불가로 표시됩니다. 위의 Quadlet 유닛은 8081을 `127.0.0.1`에 게시합니다. 다른 장비의 Gateway가 `/status`에 닿도록 `PublishPort=`를 바꾸세요. 그러면 그 네트워크의 누구나 닿을 수 있습니다.

그때부터 Gateway가 Relay를 추적합니다. `POST /api/fleet/{id}/rebirth`, `POST /api/fleet/{id}/restart`, `POST /api/fleet/{id}/update`, `POST /api/fleet/{id}/config`를 보낼 수 있습니다. 마지막이 푸시이며, 4.17.0부터 쓸 수 있고 4.18.10부터 즉시 적용됩니다. `DELETE /api/fleet/{id}/config`는 푸시를 해제하며, Relay는 즉시 로컬 파일로 돌아갑니다. 이 모든 것을 API와 MCP로 운영합니다. 어느 것이든 기대기 전에 브로커의 ACL을 잠가 Gateway만 명령과 장치 파일을 게시할 수 있게 하세요. [개요](/ko/relay/overview/#누가-명령할-수-있는가)가 그 이유를 설명합니다.
