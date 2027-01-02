---
title: "HotLoop IoT {{hotloop}} 설치"
description: "HotLoop IoT를 Helm으로 k3s에, 또는 Podman Quadlet으로 소형 PC에 설치하십시오. PostgreSQL이나 SQLite 파일을 쓸 수 있고 라이선스 키는 필요 없습니다."
sidebar:
  label: "설치"
---

오늘 안에 로그인도 라이선스 키도 없이 HotLoop IoT를 장비 한 대에서 돌리고 싶을 때의 안내입니다. 4.18.10에서 처음 출시되었습니다. 이미지는 `ghcr.io/hotloop-io/hotloop-iot:{{hotloop}}`이며 amd64, arm64, arm/v7용으로 빌드됩니다. 차트는 `hotloop-iot`이며 라인업의 다른 제품과 같은 Helm 저장소에 있습니다. 둘 다 로그인 없이 받을 수 있습니다. 설치 방법은 Helm과 Podman Quadlet 두 가지이며, 세션과 함께 끝나는 셸에서의 단순한 `podman run`은 설치가 아닙니다.

클러스터에는 Helm을, 클러스터가 없는 저가형 장비, NUC, 소형 산업용 PC에는 Podman Quadlet을 씁니다. 어느 쪽이든 데이터베이스는 한 번만 고릅니다. PostgreSQL 17(기본값), 또는 데이터베이스 컨테이너가 전혀 없는 SQLite 파일입니다.

## Helm으로 클러스터에 설치하기

```bash
helm repo add hotloop https://hotloop.io/hotloop
helm repo update
helm install hotloop hotloop/hotloop-iot --version {{hotloop}} \
  --namespace hotloop --create-namespace
```

어떤 제품이든 릴리스 이름은 `hotloop`으로 합니다. 데이터베이스 볼륨, Secret, Service의 이름이 릴리스 이름을 따르며, 이름을 유지해야 나중에 사이트를 상위 제품으로 옮길 수 있습니다.

이렇게 하면 IoT와 그 옆의 PostgreSQL 17.11이 10 Gi 볼륨에 배포되고, 이력은 30일 보관됩니다. 차트는 데이터베이스 비밀번호, MCP 토큰, 관리자 비밀번호를 릴리스 Secret에 생성하고 업그레이드할 때마다 재사용하므로, `helm upgrade`가 모르는 사이에 비밀번호를 바꾸는 일은 없습니다.

SQLite 파일을 쓰고 데이터베이스 파드를 두지 않으려면 설치할 때 요청합니다.

```bash
helm install hotloop hotloop/hotloop-iot --version {{hotloop}} \
  --namespace hotloop --create-namespace \
  --set database.type=sqlite
```

SQLite는 로컬 디스크 하나에 쓰는 쪽이 하나뿐이므로 복제본은 하나이며, 볼륨은 로컬 스토리지에 두고 NFS는 절대 안 됩니다. 1초 간격 이력이 수년치 쌓이는 사이트에는 PostgreSQL이 맞습니다. IoT 차트는 `postgresql`과 `sqlite`만 받으며, `timescaledb`를 요청하면 설치가 실패합니다. 나중에 둘 사이를 옮기는 것은 값 변경이 아니라 백업과 복원입니다. 새 데이터베이스는 비어 있는 채로 시작하기 때문입니다. 복원 방법은 [백업](/ko/iot/backup/)에 있습니다.

### 키를 백업하세요

차트는 `<release>-secret-key`도 생성합니다(위 명령에서는 `hotloop-secret-key`). 이것은 HotLoop이 장치별로 보관하는 모든 비밀번호를 암호화하는 키를 담고 있습니다. 이 키는 데이터베이스에도 백업에도 들어 있지 않으므로 데이터의 일부입니다. 백업은 그 키가 마운트된 곳에서만 자격 증명을 복원합니다. 차트는 `helm uninstall` 후에도 이 Secret을 남겨 둡니다. 백업 옆이 아닌 다른 곳에 보관하세요. 보호하려는 백업 옆에 놓인 키는 아무것도 보호하지 못합니다. 전체 이야기는 [Gateway 설치](/ko/gateway/install/#필요해지기-전에-키를-백업하세요)에 있으며, 같은 키입니다.

### admin으로 로그인해 UI 열기

사용자는 `admin`입니다. 설치 안내가 비밀번호를 다시 읽는 명령을 출력합니다.

```bash
kubectl -n hotloop get secret hotloop \
  -o jsonpath='{.data.admin-password}' | base64 -d
kubectl -n hotloop port-forward svc/hotloop 8080:8080
```

`http://localhost:8080`을 엽니다. 이 관리자 계정은 초기 설정용이지 초기화 스위치가 아닙니다. 한 번 만들어진 뒤에는 `auth.admin.password`를 바꾸고 업그레이드해도 아무 일도 일어나지 않으므로, UI에서 누군가 설정한 비밀번호가 다음 배포에 덮어씌워지는 일은 없습니다.

이제 장치를 추가하고 태그를 검색합니다. 쓰기는 출시 상태에서 꺼져 있습니다. 누군가 활성화하기 전까지 모든 태그는 읽기 전용이며, 이 배포가 기계를 움직여도 된다고 판단하기 전까지 `safety.allowWrites`는 `false`로 남습니다. 모든 검사를 순서대로 나열한 것은 [쓰기 게이트](/ko/gateway/write-gate/)에 있습니다.

### 실제 공장에 보이기 전에 설정할 것

이 값들을 values 파일에 넣고 `-f`로 설치하세요.

| 값 | 기본값 | 바꾸는 이유 |
|---|---|---|
| `plant.name`, `plant.siteId` | `HotLoop`, 비어 있음 | 화면, 페이지, 다른 사이트에서 공장이 불리는 이름입니다. |
| `plant.latitude`, `plant.longitude` | 비어 있음 | 공장의 위치이며 십진 도 단위입니다. [태양](/ko/iot/sun/) 시각은 이 값으로 박스에서 계산합니다. 둘 다 넣거나 둘 다 비웁니다. |
| `global.timezone` | `America/New_York` | 일정과 교대 변경이 이 값을 따릅니다. 로드되지 않는 이름은 시작을 막으므로 실제 시간대 이름이어야 합니다. |
| `publicUrl` | 비어 있음 | 공장 Wi-Fi의 휴대폰이 HotLoop에 접속하는 주소입니다. 없으면 알림에 돌아올 링크가 없고 ntfy에 확인 버튼이 생기지 않습니다. |
| `safety.allowWrites` | `false` | 마스터 스위치입니다. 꺼져 있으면 어디서도 기계에 쓰지 않습니다. |
| `safety.allowMcpWrites` | `true` | 에이전트가 같은 게이트를 통해 쓸 수 있게 하며 4.19.4부터 켜져 있습니다. 마스터 스위치를 따릅니다. `safety.allowWrites`가 꺼져 있으면 에이전트를 포함해 아무것도 쓰지 않습니다. `false`로 두면 에이전트는 공장 전체를 읽을 수는 있어도 쓰지는 못합니다. |
| `historian.retentionDays` | `30` | 이력을 보관하는 일수입니다. 보드의 디스크는 작아서 Gateway와 Edge는 90일을 보관합니다. |
| `logbook.retentionDays` | `90` | [로그북](/ko/iot/logbook/)이 보관하는 엔티티 상태 변화의 일수입니다. |
| `database.postgresql.persistence.size` | `10Gi` | 이력이 저장되는 곳입니다. 태그 수와 위의 보관 기간에 맞춰 크기를 정하세요. |
| `secretKey.existingSecret` | 비어 있음 | 직접 관리하며 장치 비밀번호 키를 담은 Secret입니다. 안정적인 키를 생성할 수 없는 `helm template`으로 차트를 렌더링한다면 설정하세요. |
| `opcuaClient.persistence.enabled` | `false` | 보안이 적용된 OPC UA 장치를 추가하기 전에 켜서, 재시작 후에도 클라이언트 인증서가 유지되게 합니다. |
| `ingress` | 켜짐, 모든 호스트 | Ingress는 사용 중인 ingress 클래스가 처리하는 모든 호스트에 응답합니다. 하나의 이름으로 고정하려면 `ingress.hosts[0].host`를 설정하고, 쓰지 않으려면 `ingress.enabled: false`로 설정합니다. |

## Podman Quadlet으로 장비에 설치하기

클러스터에 있지 않은 박스용입니다. Quadlet은 컨테이너를 진짜 systemd 서비스로 바꿔 줍니다. 아무도 로그인하지 않아도 부팅 때 시작하고, 죽으면 다시 시작하며, 저널에 로그를 남깁니다. **Podman 5.0 이상**이 필요합니다. Debian Bookworm은 Quadlet이 전혀 없는 4.3을 제공하므로 보드에는 Debian Trixie 이상이 필요합니다. 이력은 하루 종일 기록되고 SD 카드는 바로 그 때문에 죽으므로, 데이터베이스 볼륨은 SD 카드가 아니라 USB SSD에 두세요.

유닛은 HotLoop 저장소의 `deploy/quadlet/` 아래 `iot/` 디렉터리에 있습니다. 각 파일이 무엇인지는 [Podman Quadlet](/ko/install/quadlet/)에 설명되어 있습니다. PostgreSQL용 짧은 버전은 이렇습니다.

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

그런 다음 `http://<this box>:8080`을 열고 `admin`으로 로그인합니다. 세 개의 시크릿은 데이터베이스 비밀번호, 장치 비밀번호를 암호화하는 키(잃어버리면 모든 비밀번호를 다시 입력해야 하므로 이 박스가 아닌 곳에 사본을 두세요), 그리고 관리자 비밀번호의 bcrypt 해시이며, 비밀번호 자체는 절대 아닙니다.

SQLite 파일을 대신 쓰려면 `iot/sqlite/`의 파일만 쓰고 위 디렉터리의 파일은 쓰지 마세요. 유닛 이름이 같으므로 한 세트 아니면 다른 세트이며 둘을 함께 쓰면 안 됩니다. 파일은 `hotloop.container`와 `hotloop-data.volume` 두 개, 시크릿은 `hotloop-secret-key`와 `hotloop-admin-password-hash` 두 개입니다. 데이터베이스는 `hotloop-data` 볼륨의 `/data/hotloop.db`입니다.

유닛은 `:stable`을 따라가며, 타이머를 켜면 Podman이 갱신합니다.

```bash
sudo systemctl enable --now podman-auto-update.timer
```

새 이미지는 올라오는 길에 데이터베이스를 마이그레이션합니다. 시작하지 못하면 Podman이 이전 이미지를 되돌려 놓습니다. 데이터베이스 컨테이너는 `:stable`을 따르지 않으므로 데이터베이스 업그레이드는 언제나 직접 하는 단계입니다. 업데이트가 무엇을 하는지, 롤백으로 되돌릴 수 없는 것이 무엇인지, 업데이트를 멈춰 두는 방법은 [안전한 업데이트](/ko/install/auto-update/)에 있습니다. 업데이트를 켜기 전에 백업을 하십시오.

## 한 단계 위 제품으로 옮기고 기록은 한 시간도 잃지 않기

IoT에서 Edge, Gateway로 옮겨도 모든 장치, 태그, 엔티티, 자동화, 알람, 사용자, 그리고 기록의 한 시간 한 시간이 그대로 유지됩니다. 방법은 [제품 라인업](/ko/products/)에 있습니다. 이 이동은 Quadlet과 실제 클러스터의 `helm upgrade` 양쪽에서 실행해 보았습니다. 한 단계 아래 제품으로 돌아가는 것은 예비 장비에서 하는 이동이므로 먼저 백업을 하십시오.

## 검증: systemd와 실제 저가형 장비에서 실행

IoT의 SQLite와 PostgreSQL Quadlet 유닛은 커밋된 파일로 루트리스 상태의 systemd에서 실행해 보았습니다. 실제 저가형 장비에서도 root로 systemd 아래에서 실행했습니다. 32비트 arm 이미지는 실제 하드웨어의 베어메탈에서 실행했습니다(2026-11-17).

## 라이선스

HotLoop IoT는 HotLoop Source License Agreement 1.0을 따릅니다. HotLoop Source License Agreement 1.0에 따라 무료로 사용할 수 있고 소스가 공개되어 있습니다. 각 버전은 릴리스 4년 뒤 AGPL-3.0 이상으로 전환됩니다. 가정 사용은 무료이고, 학교, 비영리 단체, 정부 기관이 자체 운영에 쓰는 것도 무료입니다. [라이선스 페이지](/ko/license/)와 [기업에서 HotLoop 사용하기](/ko/business/)를 보세요.
