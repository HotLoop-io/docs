---
title: "HotLoop Edge {{hotloop}} 설치"
description: "Helm으로 k3s에, 또는 Podman Quadlet으로 산업용 PC에 HotLoop Edge를 설치하세요. OPC UA 서버와 Sparkplug 게시가 첫 시작부터 켜져 있습니다."
sidebar:
  label: "설치"
---

같은 시간 안에 Edge가 기계를 읽게 할 수 있고, 두 가지 설치 방법은 시작한 셸이 사라진 뒤에도 Edge를 계속 실행합니다. HotLoop Edge는 4.18.10에서 처음 출시되었습니다. 이미지는 amd64, arm64, arm/v7용으로 빌드된 `ghcr.io/hotloop-io/hotloop-edge:{{hotloop}}`이고, 차트는 나머지 제품군과 같은 Helm 저장소의 `hotloop-edge`입니다. 둘 다 로그인 없이 받습니다. 단순한 `podman run`은 가볍게 시험해 보기에 좋고, 아래 두 방법이 계속 실행되는 설치입니다.

클러스터에는 Helm을, 클러스터가 없는 산업용 PC나 저가형 장비에는 Podman Quadlet을 사용하세요. 데이터베이스는 한 번만 고르면 됩니다. TimescaleDB(기본값), 일반 PostgreSQL, 또는 데이터베이스 컨테이너가 전혀 없는 SQLite 파일 중에서 고르세요.

## Helm으로 클러스터에 설치하세요

```bash
helm repo add hotloop https://hotloop.io/hotloop
helm repo update
helm install hotloop hotloop/hotloop-edge --version {{hotloop}} \
  --namespace hotloop --create-namespace
```

어떤 제품이든 릴리스 이름은 `hotloop`으로 하세요. 데이터베이스 볼륨, Secret, Service가 릴리스 이름을 따라 이름이 정해지므로, 이름을 유지해야 나중에 현장을 더 큰 제품으로 올릴 수 있습니다.

이렇게 하면 Edge와 그 옆의 PostgreSQL 17 위에서 도는 TimescaleDB 2.30.1이 20 Gi 볼륨에 배포되고, 이력은 90일 보관됩니다. 차트는 데이터베이스 비밀번호, MCP 토큰, 관리자 비밀번호를 릴리스 Secret에 생성하고 업그레이드할 때마다 재사용합니다. 또한 HotLoop이 보관하는 모든 장치 비밀번호를 암호화하는 키인 `<release>-secret-key`도 생성합니다. 이 키는 데이터의 일부이며, 이유와 백업 방법은 [Gateway 설치 페이지](/ko/gateway/install/#필요해지기-전에-키를-백업하세요)에 있습니다. 같은 키입니다.

일반 PostgreSQL이나 SQLite 파일을 쓰려면 설치할 때 `database.type`을 `postgresql` 또는 `sqlite`로 설정합니다. SQLite 파일은 로컬 디스크 하나에 쓰는 쪽이 하나뿐이므로 복제본은 하나이며 NFS는 절대 안 됩니다. 나중에 데이터베이스를 바꾸려면 백업과 복원을 해야 합니다. 새 데이터베이스는 비어 있는 채로 시작하기 때문입니다. 복원 방법은 [백업](/ko/iot/backup/)에 있습니다.

### 로그인하고 첫 화면을 여세요

사용자는 `admin`입니다. 설치 안내가 비밀번호를 다시 읽는 명령을 출력합니다.

```bash
kubectl -n hotloop get secret hotloop \
  -o jsonpath='{.data.admin-password}' | base64 -d
kubectl -n hotloop port-forward svc/hotloop 8080:8080
```

`http://localhost:8080`을 여세요. 모든 태그는 누군가 무장하기 전까지 읽기 전용으로 시작하며, 이 장비가 기계를 움직여도 된다고 결정하기 전까지 `safety.allowWrites`는 `false`로 유지됩니다. [쓰기 게이트](/ko/gateway/write-gate/)에 모든 점검이 순서대로 나와 있습니다.

### OPC UA 서버와 Sparkplug 게시를 현장에 연결하세요

둘 다 첫 설치부터 켜져 있습니다. 각각 필요한 것이 갖춰질 때까지 대기하므로, 설치나 시작을 멈추지 않습니다. 둘 중 하나를 `false`로 설정하면 리스너, Service, 볼륨, Ingress가 만들어지지 않습니다.

**OPC UA 서버**는 켜져 있으며(`opcuaServer.enabled`), 포트 4840에서 인증이 켜진 채 동작하고, 관리자가 설정에서 볼 수 있는 `opcua-reader` 로그인이 자동 생성됩니다. 인증서가 맞도록 `opcuaServer.endpointHost`를 클라이언트가 장비에 접속하는 이름으로 설정하십시오. [OPC UA 서버](/ko/edge/opc-ua-server/)에 보안 모델이 있으며, 클라이언트가 Safe writes로 무장한 태그를 씁니다.

**박스 상태와 호스트 마운트.** 차트의 OPC UA 서버는 EmberNET 대시보드를 위해 이 박스 자체의 상태(CPU, 메모리, 디스크, 에이전트가 파일을 쓸 때의 실시간 지터)도 제공하며, 대시보드용으로 태그와 값만 읽을 수 있는 로그인을 만듭니다. 기본으로 켜져 있습니다. 차트는 호스트의 루트를 `/host`에, `/proc`을 `/host/proc`에 모두 읽기 전용으로 마운트하며 권한은 추가하지 않습니다. 제한된 Pod Security 프로파일을 적용하는 클러스터는 hostPath를 거부하므로, 그곳에서는 장치도 마운트도 없도록 `opcuaServer.dashboard.boxHealth.enabled: false`로 두거나, 장치는 유지하되 디스크와 CPU 값을 불량으로 표시하고 무엇을 마운트해야 하는지 알려 주도록 `opcuaServer.dashboard.boxHealth.hostMount: false`로 둡니다. 나머지는 [OPC UA 서버](/ko/edge/opc-ua-server/#embernet-대시보드를-위한-장비-상태)에 있습니다.

**Sparkplug 퍼블리시**는 켜져 있으며(`edgePublish.enabled`) 대상이 지정되기를 기다립니다. `edgePublish.broker`와 `edgePublish.group`을 설정하거나 관리자가 설정의 "알람과 측정값이 가는 곳"에 입력하게 하십시오(거기에 저장한 값이 차트 값보다 우선하며, 엣지 퍼블리셔는 다음 재시작 때 반영합니다). `edgePublish.node`도 설정하십시오. 설정하지 않으면 노드 ID는 릴리스 이름이 됩니다. 전달 큐는 1 Gi 볼륨에 있고, `edgePublish.queueMaxBytes`의 기본값은 64 MiB(측정값 약 248,000개: 초당 2,000개일 때 약 2분, 측정값당 약 240바이트)이며, 그것을 넘으면 가장 오래된 측정값부터 버려지고 집계됩니다. `0`은 무제한이며, 장애가 충분히 길면 볼륨이 가득 찹니다. 엣지 퍼블리시에는 `replicaCount` 1이 필요하며, 그렇지 않으면 차트가 렌더링을 거부합니다. [엣지 퍼블리시와 store-and-forward](/ko/edge/edge-publish/)에서 업링크가 끊겼을 때의 동작을 설명합니다.

### 실제 현장이 Edge에 의존하기 전에 이 값들을 설정하세요

| 값 | 기본값 | 바꾸는 이유 |
|---|---|---|
| `plant.name`, `plant.siteId` | `HotLoop`, 비어 있음 | 화면, 페이지, 다른 사이트에서 공장이 불리는 이름입니다. |
| `global.timezone` | `America/New_York` | 일정과 교대 변경이 이 값을 따릅니다. 실제 시간대 이름이어야 합니다. |
| `publicUrl` | 비어 있음 | 공장 Wi-Fi의 휴대폰이 HotLoop에 접속하는 주소입니다. 없으면 알림에 돌아올 링크가 없습니다. |
| `safety.allowWrites` | `false` | 마스터 스위치입니다. 꺼져 있으면 어디서도 기계에 쓰지 않습니다. |
| `historian.retentionDays` | `90` | 이력을 보관하는 일수입니다. |
| `database.postgresql.persistence.size` | `20Gi` | 이력이 저장되는 곳입니다. 태그 수와 위의 보관 기간에 맞춰 크기를 정하세요. |
| `opcuaClient.persistence.enabled` | `false` | 보안이 적용된 OPC UA 장치를 추가하기 전에 켜서, 재시작 후에도 클라이언트 인증서가 유지되게 합니다. |
| `secretKey.existingSecret` | 비어 있음 | 직접 관리하며 장치 비밀번호 키를 담은 Secret입니다. `helm template`으로 차트를 렌더링한다면 설정하세요. |

## Podman Quadlet으로 PC에 설치하세요

Quadlet은 컨테이너를 진짜 systemd 서비스로 만듭니다. 아무도 로그인하지 않아도 부팅 때 시작하고, 죽으면 다시 시작하며, 저널에 로그를 남깁니다. **Podman 5.0 이상**이 필요합니다. Debian Bookworm은 Quadlet이 없는 Podman 4.3을 제공하므로, 저가형 장비는 Trixie 이상으로 올리세요. 데이터베이스 볼륨은 SD 카드가 아니라 USB SSD에 두세요.

유닛은 HotLoop 저장소의 `deploy/quadlet/` 아래 `edge/` 디렉터리에 있으며, IoT와 Gateway의 유닛과 이름이 같습니다. 각 파일의 설명은 [Podman Quadlet](/ko/install/quadlet/)에 있습니다.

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

그다음 `http://<this box>:8080`을 열고 `admin`으로 로그인하세요. 키의 사본은 이 장비 밖에 보관하세요. 키가 있으면 장치 비밀번호를 다시 입력할 일이 없습니다.

유닛은 8080 포트를 게시합니다. OPC UA 서버(4840)와 내장 MQTT 브로커(1883)는 컨테이너 안에서 켜져 있으며, `hotloop.container`의 `PublishPort=` 줄로 장비 밖에서 둘 중 어느 쪽에든 접속할 수 있습니다. Quadlet 유닛은 차트와 마찬가지로 기본적으로 90일치 이력을 보관합니다.

일반 PostgreSQL은 TimescaleDB 유닛을 가져와 `hotloop.container`에 `Environment=HOTLOOP_HISTORIAN_TIMESCALE=false`를 추가하세요. SQLite 파일은 `edge/sqlite/`의 파일만 쓰고 상위 디렉터리의 것은 쓰지 마세요. 유닛 이름이 같기 때문입니다. `hotloop.container`, `hotloop-data.volume`, 그리고 시크릿 두 개 `hotloop-secret-key`와 `hotloop-admin-password-hash`입니다.

유닛은 `:stable`을 따라가며, 타이머를 켜면 Podman이 갱신합니다.

```bash
sudo systemctl enable --now podman-auto-update.timer
```

새 이미지는 올라오면서 데이터베이스를 마이그레이션하고, 시작하지 못하면 Podman이 이전 이미지를 되돌려 놓습니다. 데이터베이스 컨테이너는 `:stable`을 따르지 않으므로 데이터베이스 업그레이드 시점은 직접 정합니다. [안전한 업데이트](/ko/install/auto-update/)에서 업데이트가 하는 일, 롤백이 되돌릴 수 없는 것, 직접 말할 때까지 업데이트를 보류하는 방법을 설명합니다. 업데이트를 켜기 전에 백업하세요.

## 이력을 잃지 않고 상위 제품으로 올리세요

IoT에서 Edge, Gateway로 올려도 모든 장치, 태그, 엔터티, 자동화, 알람, 사용자, 그리고 모든 시간의 이력이 그대로 유지됩니다. Quadlet에서는 더 큰 제품의 `hotloop.container`와 `hotloop-db.container`를 기존 파일 위에 복사하면 되고, [제품군 페이지](/ko/products/)에 Helm 방식이 있습니다. 이 전환은 Quadlet에서 하나의 데이터베이스 볼륨으로 IoT, Edge, Gateway 순으로 실행했고, 실제 클러스터에서는 `helm upgrade`로 실행했습니다. 먼저 백업하고, 올린 뒤에는 장비를 그 제품에 그대로 두세요.

## systemd와 실제 하드웨어에서 검증했습니다

Edge Quadlet 유닛은 systemd에서 rootless로 실행했고, 마이그레이션하고 시작하지 못해 롤백되는 업데이트까지 확인했습니다. 실제 저가형 장비의 root systemd 실행과 32비트 arm 이미지도 실제 하드웨어, 베어메탈에서 실행했습니다(2026-11-17).

## HotLoop Source License로 Edge를 무료로 쓰세요

HotLoop Edge는 HotLoop Source License Agreement 1.0을 따릅니다. HotLoop Source License Agreement 1.0에 따라 무료로 사용할 수 있고 소스가 공개되어 있습니다. 각 버전은 릴리스 4년 뒤 AGPL-3.0 이상으로 전환됩니다. 가정 사용은 무료이고, 학교, 비영리 단체, 정부 기관이 자체 운영에 쓰는 것도 무료입니다. [라이선스 페이지](/ko/license/)와 [기업에서 HotLoop 사용하기](/ko/business/)를 보세요.
