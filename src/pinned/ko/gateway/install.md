---
title: "Gateway {{hotloop}} Helm 설치"
description: "k3s나 모든 Kubernetes에서 Helm 차트로 HotLoop Gateway를 설치하고, 로그인한 뒤 실제 현장이 의존하기 전에 꼭 필요한 몇 가지 값을 설정하세요."
sidebar:
  label: "설치"
---

오늘 바로 클러스터에서 Gateway 히스토리안을 실행할 수 있습니다. HotLoop Gateway {{hotloop}}는 amd64와 arm64용 컨테이너 이미지(amd64 약 70 MB, arm64 약 65 MB)와 Helm 차트로 제공됩니다. 둘 다 로그인 없이 받습니다. 4.17.0까지 쓰던 이름을 그대로 유지하여 이미지는 `ghcr.io/hotloop-io/hotloop`, 차트는 `hotloop`이므로, 이미 쓰고 있는 분은 아무것도 바꿀 필요가 없습니다. 이전 릴리스를 쓰고 있다면 위에 덮어 설치하지 말고 [업그레이드](/ko/gateway/upgrading/)를 따르세요. 4.17.0에서는 단순한 `helm upgrade`이고, 4.16.0과 4.3.1에서는 단계별로 올라갑니다.

셸이 사라진 뒤에도 Gateway를 계속 실행하는 설치 방법은 두 가지입니다. k3s를 포함한 모든 Kubernetes의 Helm 차트, 그리고 아래의 클러스터에 속하지 않은 장비용 Podman Quadlet입니다. 단순한 `podman run`은 가볍게 시험해 보기에 좋고, 이 두 가지가 설치입니다.

## Helm으로 클러스터에 설치하세요

```bash
helm repo add hotloop https://hotloop.io/hotloop
helm repo update
helm install hotloop hotloop/hotloop --version {{hotloop}} \
  --namespace hotloop --create-namespace
```

이렇게 하면 Gateway가 배포되고, 옆에 20 Gi 볼륨의 TimescaleDB 2.30.1이 함께 올라가 90일치 이력을 보관합니다. 데이터베이스는 `database.type` 설정입니다. `timescaledb`가 기본값이고, `postgresql`은 일반 PostgreSQL 17을 실행하며, `sqlite`는 데이터베이스 파드 없이 파일 하나로 Gateway를 실행합니다. 이때는 복제본 하나와 로컬 스토리지를 쓰고 NFS는 쓰지 않습니다. 나중에 서로 바꾸려면 백업과 복원이 필요합니다. 새 데이터베이스는 비어 있는 채로 시작하기 때문입니다. 이미 PostgreSQL 16 데이터가 있는 장비는 직접 아무것도 실행하지 않아도 다음 업그레이드에서 17로 올라가므로, 운영 중인 현장을 건드리기 전에 [진행 방식을 읽어 보세요](/ko/gateway/upgrading/#41810에서-업그레이드). 차트는 데이터베이스 비밀번호, MCP 토큰, 관리자 비밀번호를 릴리스 Secret에 만들고 업그레이드마다 재사용하므로, `helm upgrade`를 해도 모든 비밀번호가 유지되고 현장에 계속 로그인된 상태입니다.

## 필요해지기 전에 키를 백업하세요

차트는 두 번째 Secret인 `<release>-secret-key`도 만듭니다(위 명령에서는 `hotloop-secret-key`). 이 Secret에는 HotLoop이 장치별로 보관하는 모든 비밀번호를 암호화하는 키가 들어 있습니다. OPC UA, MQTT, HTTP, MTConnect, UniFi의 `password`, API 키 같은 HTTP와 MTConnect 헤더 값, 탐색이 수신하는 다른 MQTT 브로커 각각의 비밀번호, 히스토리안 대상 각각의 비밀번호가 여기에 해당합니다. 이 키는 데이터베이스 밖, 모든 백업 밖에 있으므로, 노트북에 담겨 유출된 덤프에는 현장의 열쇠가 아니라 암호문만 들어 있습니다.

차트는 업그레이드 사이에도, `helm uninstall` 이후에도 이 Secret을 유지합니다. 볼륨에 남은 데이터베이스는 이 키 없이는 자격 증명을 쓸 수 없기 때문입니다. 그래서 **키는 여러분의 데이터의 일부**이기도 합니다. 키 없이 Gateway를 시작하면 봉인된 비밀번호를 가진 모든 장치가 필요한 키를 이름으로 알려 주는 오류와 함께 재시도하며 멈춰 있습니다. 백업은 그 키가 마운트된 곳에서 복원되며, 다른 곳에서는 `--restore-from`이 이름을 들어 거부합니다.

그러니 클러스터의 다른 시크릿을 백업하듯 이 Secret도 백업하되, 백업 본체와는 떨어뜨려 보관하세요. 지키려는 백업 옆에 놓인 키는 아무것도 지키지 못합니다.

**설치하지 않고 차트를 렌더링만 하시나요? 직접 만든 키를 가져오세요.** 키는 실제 `helm install`이나 `helm upgrade`만 할 수 있는 `lookup`으로 생성됩니다. `helm template`을 실행하고 그 결과를 적용하는 방식은 렌더링할 때마다 새 키를 받고, 다음 동기화 때 봉인된 모든 비밀번호가 잠겨 버립니다. `hotloop gen-secret-key`로 키를 만들어 직접 관리하는 Secret의 `secret.key` 항목에 넣고, 그 Secret을 `secretKey.existingSecret`에 지정하세요. Helm, Fleet, EmberNET App Store는 모두 실제로 설치하므로 이 작업이 필요 없습니다.

자격 증명을 암호화하려면 `password`에 넣으세요. URL(`mqtt://user:pass@host`)이나 자유 텍스트에 적은 자격 증명은 평문으로 남습니다. 암호화되는 항목의 전체 목록은 [장치 자격 증명](/ko/iot/protocols/#장치-자격-증명)에 있습니다.

## 로그인하고 첫 화면을 여세요

사용자는 `admin`입니다. 설치 안내가 비밀번호를 다시 읽는 명령을 출력합니다.

```bash
kubectl -n hotloop get secret hotloop \
  -o jsonpath='{.data.admin-password}' | base64 -d
kubectl -n hotloop port-forward svc/hotloop 8080:8080
```

`http://localhost:8080`을 여세요. 관리자 계정은 초기 설정용이며 초기화 스위치가 아닙니다. 한 번 만들어진 뒤에는 `auth.admin.password`를 바꾸고 업그레이드해도 아무것도 바뀌지 않으므로, UI에서 정한 비밀번호는 다음 배포에서도 유지됩니다.

이제 장치를 추가하고, 태그를 탐색하고, 하나에 써 보세요. 모든 태그는 읽기 전용으로 시작해 하나씩 무장하며, 이 파드가 기계를 움직여도 된다고 결정하기 전까지 `safety.allowWrites`는 꺼져 있습니다. HotLoop과 보내는 첫날은 모든 기계가 여러분이 시킨 일만 하는 상태로 끝납니다.

## 박스 상태와 호스트 마운트

차트의 OPC UA 서버는 이 박스 자신의 상태(CPU, 메모리, 디스크, 에이전트가 파일을 쓸 때의 실시간 지터)도 EmberNET 대시보드에 제공하며, 태그와 값만 읽을 수 있는 대시보드용 로그인을 만들고 그 비밀번호는 업그레이드 사이에 Secret `<release>-opcua-dashboard`에 보관합니다. 마운트는 기본으로 켜져 있습니다. 차트는 호스트의 루트를 `/host`에, `/proc`을 `/host/proc`에 모두 읽기 전용으로 마운트하며 권한을 더하지 않습니다. 제한된 Pod Security 프로필을 적용하는 클러스터는 hostPath를 거부하므로, 그런 곳에서는 장치와 마운트를 모두 없애려면 `opcuaServer.dashboard.boxHealth.enabled: false`를, 장치는 유지하되 디스크와 CPU를 유효하지 않음으로 표시하고 무엇을 마운트해야 하는지 알려 주게 하려면 `opcuaServer.dashboard.boxHealth.hostMount: false`를 설정하세요. Quadlet 드롭인은 `deploy/quadlet/opcua-dashboard.conf`입니다.

## 실제 현장이 Gateway에 의존하기 전에 이 값들을 설정하세요

값 파일에 넣고 `-f`로 설치하세요. `--set`으로 넘긴 값은 다음 업그레이드에서 사라지므로, 다시 필요한 설정은 값 파일에 두어야 합니다.

| 값 | 기본값 | 바꾸는 이유 |
|---|---|---|
| `plant.name`, `plant.siteId` | `HotLoop`, 비어 있음 | 화면, 페이지, 다른 사이트에서 공장이 불리는 이름입니다. |
| `global.timezone` | `America/New_York` | 일정, 보고서, 교대 전환이 이 값을 따릅니다. 실제 영역 이름이어야 하며(`CST`가 아니라 `America/Chicago`), 로드되지 않는 시간대는 조용히 UTC로 돌아가는 대신 시작을 멈추게 합니다. |
| `publicUrl` | 비어 있음 | 공장 Wi-Fi의 휴대폰이 HotLoop에 접속하는 주소입니다. 없으면 알림에 돌아올 링크가 없고 ntfy에 확인 버튼이 생기지 않습니다. |
| `safety.allowWrites` | `false` | 마스터 스위치입니다. 꺼져 있으면 어디에서도 기계에 아무것도 쓰지 않습니다. 배포를 검토한 뒤에 켜세요. |
| `safety.allowMcpWrites` | `true` | 에이전트가 같은 관문을 통해 쓰도록 허용하며, 4.19.4부터 켜져 있습니다. 마스터 스위치를 따릅니다. `safety.allowWrites`가 꺼져 있으면 에이전트를 포함해 아무것도 쓰지 않습니다. `false`로 설정하면 에이전트는 공장 전체를 읽을 수는 있지만 쓰지는 못합니다. 차트는 항상 MCP 토큰을 설정하므로 `/mcp`는 절대 열려 있지 않습니다. |
| `database.postgresql.persistence.size` | `20Gi` | 이력이 저장되는 곳입니다. 태그 수와 `historian.retentionDays`(90)에 맞춰 크기를 정하세요. |
| `logbook.retentionDays` | `90` | [로그북](/ko/iot/logbook/)이 보관하는 엔티티 상태 변경의 일수입니다. `0`은 볼륨이 찰 때까지 모두 보관하며, Gateway는 시작할 때 이를 경고합니다. |
| `secretKey.existingSecret` | 비어 있음 | 장치 비밀번호 키를 담아 직접 관리하는 Secret입니다. 비워 두면 차트가 만듭니다. `helm template`으로 차트를 렌더링한다면 설정하세요. |
| `database.type` | `timescaledb` | 앱이 사용하는 데이터베이스: `timescaledb`, `postgresql`, `sqlite`. 다른 이미지가 아니라 설정입니다. |
| `plant.latitude`, `plant.longitude` | 비어 있음 | 공장의 위치(십진 도). [태양](/ko/iot/sun/) 위치를 박스에서 계산하기 위한 값입니다. 둘 다 넣거나 둘 다 비웁니다. |
| `edgePublish.queueMaxBytes` | `67108864` | Sparkplug로 상위에 게시할 때 중단 대기열의 한도로 64 MiB입니다. 넘으면 가장 오래된 측정값부터 버려지고 집계됩니다. `0`은 제한이 없으며, 중단이 충분히 길면 볼륨이 가득 찹니다. |
| `database.postgresql.enabled` | `true` | `false`로 설정하고 `database.external`을 채우면 직접 운영하는 PostgreSQL을 씁니다. TimescaleDB 확장이 있으면 하이퍼테이블, 없으면 기본 파티셔닝을 사용합니다. |
| `opcuaClient.persistence.enabled` | `false` | 보안이 적용된 OPC UA 장치를 추가하기 전에 켜세요. 켜지 않으면 클라이언트 인증서가 재시작 뒤에 남을 곳이 없고, 장치는 재배포할 때마다 양쪽에서 신뢰를 다시 승인하게 하는 대신 연결을 거부합니다. |
| `ingress` | 켜짐, 모든 호스트 | Ingress는 사용 중인 ingress 클래스가 처리하는 모든 호스트에 응답합니다. 하나의 이름으로 고정하려면 `ingress.hosts[0].host`를 설정하고, 쓰지 않으려면 `ingress.enabled: false`로 설정합니다. |

모든 태그는 읽기 전용으로 시작하며, 이것이 기계를 지킵니다. `safety.allowWrites`가 켜져 있어도 태그는 따로 무장하기 전까지 읽기 전용이고, 모든 값은 태그의 범위와 대조해 거부하며 절대 잘라 맞추지 않습니다. 모든 점검은 [쓰기 게이트](/ko/gateway/write-gate/)에 순서대로 나와 있습니다.

## Podman Quadlet으로 장비에 설치하세요

클러스터에 속하지 않은 장비에는 Quadlet을 쓰세요. 컨테이너를 진짜 systemd 서비스로 만들어, 아무도 로그인하지 않아도 부팅 때 시작하고, 죽으면 다시 시작하며, 저널에 로그를 남깁니다. **Podman 5.0 이상**이 필요합니다. Debian Bookworm은 Quadlet이 없는 Podman 4.3을 제공하므로, 저가형 장비는 Trixie 이상으로 올리세요. 데이터베이스 볼륨은 SD 카드가 아니라 USB SSD에 두세요.

유닛은 HotLoop 저장소의 `gateway/` 디렉터리, `deploy/quadlet/` 아래에 있습니다. [Podman Quadlet](/ko/install/quadlet/)에서 각 파일을 설명합니다.

```bash
sudo cp hotloop.network hotloop.container hotloop-db.container \
  hotloop-db.volume hotloop-data.volume /etc/containers/systemd/

openssl rand -hex 24 | sudo podman secret create hotloop-db-password -
sudo podman run --rm ghcr.io/hotloop-io/hotloop:stable gen-secret-key \
  | sudo podman secret create hotloop-secret-key -
printf '%s' 'a long admin password' \
  | sudo podman run --rm -i ghcr.io/hotloop-io/hotloop:stable hash-password \
  | sudo podman secret create hotloop-admin-password-hash -

sudo systemctl daemon-reload
sudo systemctl start hotloop.service
sudo systemctl status hotloop.service hotloop-db.service
curl -s localhost:8080/api/status
```

그다음 `http://<this box>:8080`을 열고 `admin`으로 로그인하세요. 세 가지 시크릿은 데이터베이스 비밀번호, 장치 비밀번호 키(위와 같은 이유로 이 장비 밖에 백업하세요), 그리고 관리자 비밀번호 자체를 대신하는 관리자 비밀번호의 bcrypt 해시입니다. 유닛은 90일치 이력을 보관하고 `:stable`을 따릅니다.

TimescaleDB 대신 일반 PostgreSQL을 쓰려면 `hotloop.container`에 `Environment=HOTLOOP_HISTORIAN_TIMESCALE=false`를 추가하세요. SQLite 파일은 `gateway/sqlite/`의 파일만 쓰고 상위 디렉터리의 것은 쓰지 마세요. 유닛 이름이 같기 때문입니다. `hotloop.container`와 `hotloop-data.volume`, 그리고 시크릿 두 개 `hotloop-secret-key`와 `hotloop-admin-password-hash`입니다.

박스마다 한 번 Podman의 타이머를 켜면 Gateway가 스스로 업데이트합니다.

```bash
sudo systemctl enable --now podman-auto-update.timer
```

데이터베이스 컨테이너는 `:stable`을 따르지 않으므로 데이터베이스 업그레이드 시점은 직접 정하며, 시작하지 못하는 업데이트는 롤백됩니다. [안전한 업데이트](/ko/install/auto-update/)에서 업데이트가 하는 일, 롤백이 되돌릴 수 없는 것, 직접 말할 때까지 업데이트를 보류하는 방법을 설명합니다. 실제로 실행해 본 유닛은 systemd의 rootless이며, 마이그레이션하고 시작하지 못해 롤백되는 업데이트까지 포함합니다. 이후 베어메탈에서도 실행했습니다(2026-11-17).

## 첫 장치를 추가하고 태그가 들어오는 것을 확인하세요

장치를 추가하고 태그를 검색한 뒤 값이 들어오는 것을 확인하세요. [프로토콜](/ko/iot/protocols/)에서 각 드라이버가 어디까지 검증되었는지 알 수 있으며, 2026-11-17에 베어메탈에서 실행한 두 가지, S7comm과 EtherNet/IP도 포함됩니다. EmberCORE 아래에서 실행하면 EmberCORE가 알아서 찾아 클러스터 내부 주소로 프록시하므로 인그레스가 필요 없습니다.

## HotLoop Source License로 Gateway를 무료로 쓰세요

HotLoop Gateway는 HotLoop Source License Agreement 1.0을 따릅니다. HotLoop Source License Agreement 1.0에 따라 무료로 사용할 수 있고 소스가 공개되어 있습니다. 각 버전은 릴리스 4년 뒤 AGPL-3.0 이상으로 전환됩니다. 가정 사용은 무료이고, 학교, 비영리 단체, 정부 기관이 자체 운영에 쓰는 것도 무료입니다. [라이선스 페이지](/ko/license/)와 [기업에서 HotLoop 사용하기](/ko/business/)를 보세요.
