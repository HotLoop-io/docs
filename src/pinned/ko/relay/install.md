---
title: "HotLoop Relay 설치"
description: "클러스터에서는 Helm으로, 저가형 장비나 산업용 PC에서는 Podman Quadlet으로 HotLoop Relay를 실행하세요. 유닛 파일이 포함되어 있습니다."
sidebar:
  label: "설치"
---

설치 방법은 두 가지이며, 업링크가 끊겨도 기계의 판독값이 계속 전달됩니다. HotLoop Relay는 클러스터에서는 Helm 차트로 실행됩니다. 클러스터 밖의 박스에서는 Podman Quadlet 유닛으로 실행됩니다. 둘 다 부팅 때 시작하고 죽으면 다시 시작합니다. SSH 세션의 맨 `podman run`은 Relay를 빠르게 시험하는 방법입니다. 누군가 로그아웃하면 컨테이너도 세션과 함께 사라집니다. 그러면 히스토리언에 아무도 모르는 구멍이 생깁니다. 그러니 중요한 Relay에는 Helm이나 Quadlet을 쓰십시오.

어떤 방법을 고르든 Relay에는 두 가지가 필요합니다. 게시할 브로커와 Sparkplug 그룹 id입니다. 이미지는 로그인 없이 받습니다.

## 기존 Edge Relay를 그 자리에서 업그레이드하세요

Edge Relay는 이제 HotLoop Relay입니다. 이미 실행 중인 설치는 계속 동작합니다. 이미지 `ghcr.io/hotloop-io/hotloop-edge-relay`는 `:stable`을 포함해 같은 이미지입니다. 파드 셀렉터가 그대로 유지되도록 기존 Helm 릴리스는 차트 `hotloop-edge-relay`로 업그레이드하세요. 새 설치는 `hotloop-relay`를 씁니다. `/edge-relay` 바이너리는 `/relay`와 같은 파일입니다. `HOTLOOP_RELAY_*`가 설정되어 있지 않으면 `HOTLOOP_EDGE_RELAY_*`를 읽습니다. Quadlet 파일 `edge-relay.container`는 여전히 `edge-relay.service`를 설치합니다. 두 파일 `edge-relay.container`와 `relay.container` 중 하나만 설치하세요. 설정 토픽 `hotloop/edge-relay-config/<group>/<node>`는 바뀌지 않았습니다.

:::note[4.17.0 또는 4.16.0에서 오시는 경우]
차트는 `--reset-then-reuse-values`로 업그레이드합니다. Quadlet 사용자는 릴리스를 고정하는 대신 `:stable`을 따르는 새 `relay.container`를 받습니다. [4.18.10에서 업그레이드](/ko/gateway/upgrading/#quadlet과-relay)에 Relay의 몫이 있습니다.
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

이것들은 Gateway의 API가 받는 것과 같은 장치와 태그의 형태이며 같은 규칙으로 확인됩니다. 장치에는 HotLoop이 아는 프로토콜이 필요하고, 태그에는 존재하는 장치가 필요합니다. 그에 더해 Relay는 손으로 편집한 파일이 저지르는 두 가지 실수를 잡습니다. 데이터베이스라면 잡았을 것들입니다. 두 번 선언된 장치 id와 선언된 적 없는 장치를 가리키는 태그를 거부합니다.

Relay는 시작할 때와 푸시가 해제될 때 로컬 파일을 읽습니다. 바꾼 뒤에는 Relay를 다시 시작하십시오. Gateway에서 푸시한 장치 파일은 즉시 적용됩니다. 존재하는 동안에는 로컬 파일보다 우선합니다.

파일에는 MQTT 브로커의 `discovery` 목록도 담을 수 있습니다. Relay는 스스로 알리는 장치를 위해 읽기 전용으로 그것들을 수신합니다. 형식은 [참조](/ko/relay/reference/)에 있습니다.

장치의 `config` 블록에는 OPC UA의 `username`과 `password` 같은 자격 증명이 들어갈 수 있습니다. 그것들은 그 파일에 평문으로 있습니다. Relay에는 그것을 숨겨 줄 API가 없으므로 파일이 어디에 있는지가 중요합니다. 아래 두 방법 모두 그것을 다룹니다.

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

`edgePublish.broker`와 `edgePublish.group`을 설정하십시오. 차트는 이것들 없이는 렌더링을 거부합니다. `edgePublish.node`도 설정하십시오. 비워 두면 파드의 호스트 이름이 되며, Deployment가 파드를 교체할 때마다 바뀝니다. 다음 노드 드레인 뒤에 Gateway의 플릿과 모든 상류 Sparkplug 호스트가 새 엣지 노드를 보게 됩니다. 등록한 것은 오프라인으로 보입니다.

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

이것들은 ConfigMap과 Helm 릴리스 기록에 들어갑니다. 네임스페이스의 ConfigMap을 읽을 수 있는 사람은 누구나 읽을 수 있습니다. 장치에 비밀번호가 있다면 장치 파일 전체를 키 `devices.json`으로 Secret에 넣으십시오. 대신 그 Secret의 이름을 지정합니다. Secret이 ConfigMap 대신 마운트되며 `devices`와 `tags`는 무시됩니다.

```bash
kubectl -n hotloop create secret generic press-devices --from-file=devices.json
helm upgrade press-line-3 hotloop/hotloop-relay --version {{hotloop}} \
  --reset-then-reuse-values --set devicesSecret=press-devices
```

`--reset-then-reuse-values`를 쓰고 `--reuse-values`는 쓰지 마십시오. 후자는 릴리스가 이미 가진 값을 다시 재생하고 새 차트가 더한 기본값을 건너뜁니다. 4.16.0에 설치한 Relay에서는 `pushedDevicesFile`이 빠집니다. 그러면 푸시는 다시 읽기 전용 마운트에서 죽는 상태로 돌아가고, 아무것도 실패를 알려 주지 않습니다.

그러면 설치 안내가 장치가 설정되지 않았다고 경고합니다. 비워 둔 차트의 `devices` 목록을 센 것입니다. 대신 `/status`를 확인하십시오.

```bash
kubectl -n hotloop logs deploy/press-line-3
kubectl -n hotloop port-forward svc/press-line-3 8081:8081
curl localhost:8081/status
```

### 전달 큐와 그 볼륨

전달 대기열은 자체 PVC에 있으며 기본은 256Mi(`persistence.size`)이므로, 버퍼에 있는 값은 파드가 옮겨 가도 살아남습니다. 같은 볼륨이 `/data/opcua-client-pki`에 OPC UA 클라이언트 인증서와 그 신뢰 저장소를 담습니다. 그러면 보안 서버가 재시작할 때마다가 아니라 한 번만 Relay를 신뢰합니다.

`edgePublish.queueMaxBytes`의 기본값은 64 MiB(`67108864`)이며, 예전에는 `0`, 곧 무제한이었습니다. 상한을 넘으면 가장 오래된 판독값이 버려지고 집계됩니다. 약 248,000개의 판독값이며, 초당 2,000개라면 약 2분입니다. 자신의 속도로 크기를 정하십시오. 판독값 하나는 짧은 태그 이름에서 약 240바이트이며, Edge 4.21.1의 같은 큐에서 측정했습니다. `persistence.size`보다 충분히 작게 유지하십시오. `0`으로 두면 다시 무제한입니다. 브로커 중단이 충분히 길면 오래된 판독값을 버리는 대신 볼륨이 찹니다. 볼륨이 가득 차는 것은 첫 장애 위에 겹친 두 번째 장애이며 설치 안내도 그렇게 말합니다. `--reuse-values`로 업그레이드한 Relay는 가지고 있던 값을 그대로 유지합니다.

4.17.0부터 `persistence.enabled=false`로 실행할 수 있습니다(4.16.0에서는 부팅할 때 Relay가 죽었습니다). 그러면 Relay는 `/data`에 `persistence.size`를 상한으로 하는 emptyDir를 씁니다. 파드가 교체될 때마다 전달 큐와 거기 쌓인 모든 판독값을 잃습니다. 노드 드레인, 축출, `kubectl delete pod`, 파드를 교체하는 `helm upgrade`가 모두 파드를 교체합니다. 교체되면 푸시된 장치 파일도 잃으므로 Relay는 차트의 `devices`로 돌아갑니다. OPC UA 클라이언트 인증서도 잃으므로 보안이 걸린 모든 서버가 Relay를 처음부터 다시 신뢰합니다. 설치 안내가 그 경고를 출력합니다. 시험에는 맞고, 판독값이 중요한 Relay는 PVC를 유지합니다.

푸시된 장치 파일은 같은 볼륨의 `/data/pushed-devices.json`(차트 값의 `pushedDevicesFile`)에 있습니다. 존재하는 동안에는 차트의 `devices`보다 우선합니다. 재시작, 재스케줄, `devices`를 바꾸는 `helm upgrade`를 거쳐도 유지됩니다. Relay는 어느 파일로 부팅했는지 로그에 남깁니다. 차트의 목록으로 돌아가려면 Relay가 연결된 동안 푸시를 해제하십시오. Gateway로 `DELETE /api/fleet/{id}/config`를 보냅니다. 그 자리에서 차트의 목록으로 전환됩니다. 푸시도 재시작 없이 즉시 적용됩니다.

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

그리고 이것을 `/etc/containers/systemd/relay-data.volume`으로 둡니다. 전달 큐와 푸시된 장치 파일을 담습니다. 이름 있는 볼륨이므로 `podman system prune`을 넘어 살아남습니다. 소유권은 chown 없이 컨테이너의 비 root 사용자에 맞습니다.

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

박스에서 장치를 바꾸려면 파일을 편집하고 `sudo systemctl restart relay.service`를 실행합니다. Gateway에서 푸시한 장치 파일에는 그럴 필요가 없습니다. 즉시 적용되기 때문입니다. 푸시가 있는 동안에는 그것이 Relay가 실행하고 부팅하는 것입니다. 로컬 파일에 한 편집은 Gateway에서 `DELETE /api/fleet/{id}/config`로 푸시를 해제한 뒤에 효력이 생깁니다. 무언가 이상하면 다른 무엇보다 먼저 `sudo journalctl -u relay.service`를 보십시오. Relay는 어느 파일을 쓰는지, 장치 파일이나 푸시를 왜 거부했는지 알려 줍니다. 그것을 읽는 것이 JSON을 의심하는 것보다 시간이 덜 걸립니다.

### Podman이 Relay를 업데이트하고 잘못된 이미지를 롤백하게 하세요

유닛은 `:stable`을 따르며, Podman은 타이머가 켜져 있으면 이를 갱신합니다.

```bash
sudo systemctl enable --now podman-auto-update.timer
```

타이머가 동작하면 Podman은 `:stable`을 받고, 다이제스트가 바뀌었으면 새 이미지로 유닛을 다시 시작합니다. Relay 자체의 헬스체크가 통과할 때까지 유닛은 올라온 것이 아닙니다. 새 이미지가 끝내 통과하지 못하면 Podman은 이전 것을 되돌려 시작합니다. 시작할 수 없는 릴리스가 박스 하나에 치르게 하는 것은 몇 분이며, Relay가 멈춘 채로 있지는 않습니다. 전달 큐와 푸시된 장치 파일은 데이터 볼륨에 있으며 새 이미지는 건드리지 않습니다. Gateway의 플릿 목록은 각 Relay의 버전과 이미지 다이제스트를 보여 주고 바뀔 때 한 줄을 기록합니다.

Podman은 실행될 때 이 컨테이너만이 아니라 머신의 라벨 붙은 모든 컨테이너를 업데이트합니다. 언제 할지를 사람이 말하기를 원하는 사이트에는 `deploy/quadlet/`에 두 가지 옵트인이 있습니다. `relay-hold.conf`는 Gateway의 관리자가 `POST /api/fleet/{id}/update`로 승인할 때까지 업데이트를 보류합니다. 머신 전체의 타이머를 꺼야 합니다. `update-window.conf`는 일요일 03:00 같은 시간대에만 타이머가 동작하게 합니다. Gateway는 각 Relay가 지금 실행하는 것을 나열합니다. 보류는 실제 업데이트를 30초 동안 보류한 뒤 승인으로 받아들이는 방식으로 실행해 보았습니다. 참조 페이지 [Relay 업데이트](/ko/relay/reference/#relay-업데이트)에 할 수 있는 것과 할 수 없는 것이 모두 있습니다.

## 하나의 Gateway에서 모든 Relay를 관리하세요

Fleet management는 Gateway에서 기본으로 켜져 있습니다. `HOTLOOP_FLEET_BROKER`가 없으면 Gateway 자체의 내장 브로커에서 수신합니다. 그러면 Gateway를 가리키는 Relay는 아무것도 설정하지 않아도 나타납니다. 다른 브로커를 쓰려면 `HOTLOOP_FLEET_BROKER`를 Relay가 발행하는 브로커로 향하게 하십시오. 필요하면 `HOTLOOP_FLEET_USER`, `HOTLOOP_FLEET_PASSWORD`, `HOTLOOP_FLEET_TLS`를 더합니다. Gateway 차트에는 자체 플릿 값이 없으므로 `extraEnv`에 넣습니다.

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

그때부터 Gateway는 Relay를 추적합니다. `POST /api/fleet/{id}/rebirth`, `POST /api/fleet/{id}/restart`, `POST /api/fleet/{id}/update`, `POST /api/fleet/{id}/config`를 보낼 수 있습니다. 마지막 것이 푸시이며 4.17.0부터 사용할 수 있고 4.18.10부터 즉시 적용됩니다. `DELETE /api/fleet/{id}/config`는 푸시를 해제하며 Relay는 그 자리에서 로컬 파일로 돌아갑니다. 이 모든 것을 API와 MCP로 운영합니다. 무엇이든 의존하기 전에 브로커의 ACL을 단단히 조이십시오. 명령과 장치 파일을 발행할 수 있는 것은 Gateway뿐이어야 합니다. [개요](/ko/relay/overview/#누가-명령할-수-있는가)가 그 이유를 설명합니다.
