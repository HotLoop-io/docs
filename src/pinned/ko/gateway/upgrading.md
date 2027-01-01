---
title: "Gateway를 {{hotloop}}로 업그레이드"
description: "HotLoop Gateway를 업그레이드하고 데이터를 지키세요. 단순한 helm upgrade, 추가 마이그레이션, PostgreSQL 17 전환까지 다섯 가지 경로를 다룹니다."
sidebar:
  label: "업그레이드"
---

어떤 경로든 {{hotloop}}로 올라가도 데이터는 그대로이며, 다섯 경로가 서로 다르니 먼저 내 경로를 찾으세요.

- **4.25.7에서**는 마이그레이션 네 개와 녹화 볼륨을 추가하는 단순한 `helm upgrade`입니다. 볼륨은 카메라를 녹화하도록 설정하기 전까지 대기 상태입니다.
- **4.24.7에서**는 마이그레이션 두 개가 있고 OPC UA 서버의 X.509 로그인이 켜지는 단순한 `helm upgrade`입니다.
- **4.22.1에서**는 새 테이블과 컬럼 다섯 개, 그리고 장비 상태용 읽기 전용 호스트 마운트가 있는 단순한 `helm upgrade`입니다. Pod Security 프로필을 확인하세요.
- **4.18.11에서**는 단순한 `helm upgrade`입니다. 가동 중인 현장의 동작을 바꾸는 변경이 두 가지 있으므로 먼저 읽으세요.
- **4.18.10에서**는 데이터베이스 엔진이 PostgreSQL 17로 여러분도 모르게 옮겨 가므로, 그 전에 알고 계세요.

릴리스 노트는 한 번에 한 단계만 다루며, 릴리스를 건너뛰는 경우는 어디에도 나오지 않습니다. 이 페이지는 위의 경로를 다루므로, 내 경로를 찾아 가동 중인 현장을 건드리기 전에 전부 읽으세요.

:::caution[4.20.2 이하에서 올라오는 경우: Basic256을 쓰는 OPC UA 클라이언트를 Basic256Sha256으로 옮기세요]
4.21.0은 업그레이드와 새 설치 모두에서 `Basic128Rsa15`와 `Basic256`을 기본으로 껐습니다. 서버는 더 이상 이를 나열하지 않고, 이름으로 요청하는 클라이언트를 거부합니다. 내 OPC UA 클라이언트 중 `Basic256`보다 새로운 것을 쓰지 못하는 것이 있는지 확인하고(Ignition의 연결에서 볼 수 있습니다), `Basic256Sha256`으로 옮기세요. 옮길 수 없는 클라이언트는 `HOTLOOP_OPCUA_SERVER_ALLOW_DEPRECATED_POLICIES=true`(차트 `opcuaServer.allowDeprecatedPolicies: true`)로 다시 동작하며, 서버는 시작할 때 이를 알립니다. 4.21.0은 새 테이블인 마이그레이션 0027도 추가하므로, 그 밖에는 단순한 `helm upgrade`입니다. 릴리스 점검이 마이그레이션된 스키마에서 4.20.2를 시작해 실행했으므로 롤백은 안전합니다.
:::

:::note[이전 차트는 URL로 가져옵니다]
차트 저장소의 인덱스는 Gateway 차트를 4.18.10까지 보관하므로 `hotloop/hotloop --version 4.18.10`이 해석됩니다. IoT와 Edge는 4.18.10부터 시작합니다.
:::

## 4.25.7에서 업그레이드

단순한 `helm upgrade`는 장비에 이미 있는 것을 하나도 바꾸지 않습니다. 첫 시작에서 마이그레이션 네 개가 실행되며 각각 추가만 합니다. `0033_protocol_definitions`, `0034_energy_role`, `0035_camera_recording`, `0036_net_finds_adapters`입니다. 업그레이드는 새 Secret을 추가하지 않고 기본값도 바꾸지 않습니다.

- **차트가 녹화 볼륨을 추가합니다.** `recordings.persistence`의 기본값은 50Gi입니다. 카메라가 녹화하도록 설정되기 전에는 아무것도 하지 않습니다.

## 4.24.7에서 업그레이드

단순한 `helm upgrade`이며, 장비에 이미 있는 것은 아무것도 바뀌지 않습니다. 첫 시작 때 마이그레이션 두 개가 실행되고, 각각 추가만 합니다. `0031_unifi_known_home`과 `0032_security_levels`입니다. 4.24.7로 되돌려도 새 스키마 위에서 동작하며, 그렇게 시험했습니다.

- **OPC UA 서버의 X.509 로그인이 켜져 있습니다.** 차트에서 `opcuaServer.allowX509`는 `true`이며, 인증서는 관리자가 연결해 둔 사용자로만 로그인합니다.
- **브로커 Service가 1883과 8883을 이름으로 게시합니다.** 파드가 어느 포트에서 듣든 클러스터의 모든 클라이언트는 계속 `<release>-broker:1883`을 부르므로, 노드 자체의 브로커 옆에서 노드 네트워크를 쓰는 파드도 사용자 쪽 변경 없이 동작합니다.

## 4.22.1에서 업그레이드

단순한 `helm upgrade`이며, 장비에 이미 있는 것은 바뀌지 않습니다. 첫 시작에서 마이그레이션 다섯 개가 실행되며 각각 추가만 합니다. `0028_unifi_port_cycles`, `0029_energy`, `0030_energy_demand`, `0031_unifi_known_home`, `0032_security_levels`입니다. [4.24.7에서 업그레이드](#4247에서-업그레이드)의 기본값 두 가지가 여기에도 적용됩니다. 4.22.1에서 만든 백업은 여기서 복원됩니다. 여기서 만든 백업은 더 이전 릴리스에 복원되지 않으므로, 업그레이드 전에 현재 릴리스에서 백업을 만드세요.

- **차트가 이제 장비 상태를 위해 호스트를 읽기 전용으로 마운트합니다.** Gateway와 Edge 차트는 EmberNET 대시보드가 장비의 디스크, CPU, 메모리를 읽을 수 있도록 호스트의 루트와 `/proc`을 마운트합니다. 권한은 추가되지 않습니다. restricted Pod Security 프로파일의 클러스터는 hostPath를 거부하므로, 그런 곳에서는 업그레이드 전에 `opcuaServer.dashboard.boxHealth.enabled: false`로 설정하십시오. 값은 [Gateway 설치](/ko/gateway/install/#박스-상태와-호스트-마운트)에 있습니다.
- **완성된 기능은 이제 켜진 채로 제공됩니다.** 차트에 해당 기능이 있는 곳에서는 `broker.enabled`, `opcuaServer.enabled`, `reports.enabled`, `backup.enabled`(매일, `backup.interval: 24h`), 모든 알람 채널을 포함한 `notify.enabled`, `edgePublish.enabled`, `monitoring.serviceMonitor.enabled`(Prometheus 오퍼레이터의 CRD가 설치된 곳에서만 생성됩니다), `ingress.enabled`가 모두 true입니다. Ingress에는 호스트 이름이 없으므로 ingress 클래스가 처리하는 모든 호스트에 응답합니다. 한 이름에 고정하려면 `ingress.hosts[0].host`를 설정하십시오. 보낼 곳이 없는 알람 채널이나 edge 퍼블리셔는 대기하며 그렇게 알리고, 관리자가 설정의 "알람과 측정값이 가는 곳"에서 목적지를 지정합니다. 사용자의 파일이 설정한 값이 계속 우선하며, `false`로 설정한 항목은 리스너, Service, 볼륨, Ingress를 만들지 않습니다.
- **읽기만 할 수 있는 새 로그인이 하나 생깁니다.** 차트는 이 버전을 처음 설치할 때 `embernet-dashboard-read`와 Secret `<release>-opcua-dashboard`를 만들며, 이를 교체하지 않습니다.
- **UniFi 명령이 준비되어 있고 읽기 전용으로 시작합니다.** 다섯 종류의 포인트가 콘솔에 명령할 수 있으며, 각각은 사람이 그 태그를 무장하기 전까지 읽기 전용입니다. 동작하려면 콘솔 계정이 로컬 Administrator여야 합니다.
- **Quadlet 업그레이드 유닛은 스스로 건너뜁니다.** `hotloop-db-upgrade`는 볼륨에 아직 PostgreSQL 16 데이터가 있을 때만 실행되므로, 이미 17인 장비에서는 실패가 아니라 비활성으로 표시됩니다. 새 유닛 파일은 `deploy/quadlet/`에서 가져오십시오.
- **차트는 제거할 때 자격 증명 Secret을 남깁니다.** 데이터베이스 볼륨과 마찬가지입니다. 처음부터 다시 시작하려면 볼륨과 함께 Secret을 직접 삭제하십시오.

## 4.18.11에서 업그레이드

얻는 것: MCP를 통한 에이전트가 이제 쓸 수 있고, 스케일링된 태그에 쓴 값이 의도한 대로 레지스터에 들어갑니다. CODESYS 런타임은 프로그래머가 변수에 붙인 이름으로 읽습니다. HotLoop은 값과 시스템 로그를 Kafka 브로커로 보낼 수도 있습니다. UADP 기반 OPC UA PubSub은 양방향으로 동작하고, Store 설치는 본인 계정으로 로그인시킵니다. [4.19.4 릴리스 노트](/ko/releases/hotloop-4-19-4/)에 전체 목록이 있고, [4.19.5](/ko/releases/hotloop-4-19-5/)는 그 멀티 아키텍처 빌드이며, [4.19.8](/ko/releases/hotloop-4-19-8/)은 Logbook 수정과 플랜트 전체를 검색하는 태그 선택기를 더합니다. 4.19.0에서 4.19.3, 4.19.6, 4.19.7은 태그만 붙고 게시되지 않았으므로, 거기서 업그레이드할 수는 없습니다.

```bash
helm repo update
helm upgrade hotloop hotloop/hotloop --version {{hotloop}} \
  --namespace hotloop --reset-then-reuse-values
```

`hotloop-edge`, `hotloop-iot`, `hotloop-relay`도 같습니다. 데이터베이스는 4.18.11부터 이미 PostgreSQL 17이고 여기서는 바뀌지 않으므로, 4.18.11로의 `helm rollback`이 동작합니다.

- **에이전트가 쓸 수 있습니다.** `allowMcpWrites`는 코드와 세 차트 모두에서 기본으로 켜져 있습니다. `allowWrites`가 켜져 있고 `allowMcpWrites`를 설정한 적이 없는 배포는 이번 업그레이드에서 화면과 같은 게이트를 거쳐 에이전트 쓰기를 받게 됩니다. `allowMcpWrites: false`를 저장해 둔 배포는 꺼진 채로 유지됩니다. 에이전트를 읽기 전용으로 두려면 업그레이드 전에 `false`로 설정하십시오.
- **MCP 엔드포인트에는 항상 토큰이 있습니다.** 토큰을 설정한 적 없는 단독 바이너리나 Quadlet 유닛은 첫 시작에서 자체 토큰을 만들어 데이터베이스에 보관합니다. `hotloop mcp-token`으로 출력할 수 있으며, 토큰 없이 `/mcp`를 가리키던 에이전트는 이 토큰을 줄 때까지 동작하지 않습니다.
- **스케일이 있는 태그.** 스케일 0.1인 태그에 55.5를 쓰면 레지스터에는 555가 들어갑니다. 예전에는 55가 들어갔습니다. 이를 피하려고 누군가 원시 카운트를 입력해 왔다면 이제는 10배를 보내게 됩니다. 자동화나 레시피에서 사람이 직접 쓰는, 스케일이나 오프셋이 있는 모든 태그를 확인하고, 그 숫자를 업그레이드와 같은 단계에서 공학 단위 값으로 바꾸십시오.
- **시간은 `Z`입니다.** API가 쓰는 모든 시간은 UTC입니다. 로컬 오프셋을 파싱하던 스크립트는 이제 `Z`를 받습니다.
- **마이그레이션 하나,** `0026`이 히스토리안 대상에 `options` 열을 추가하며, 기존 모든 대상에서는 비어 있습니다.

## 4.18.10에서 업그레이드

얻는 것: 데이터베이스가 이제 PostgreSQL 17이고, 장비가 스스로 옮겨 갑니다. SNMP와 BACnet/IP를 쓰는 [통합](/ko/iot/integrations/), 키오스크 로그인, 알람 에스컬레이션, 휴대폰에 설치되는 UI도 있습니다. [4.18.11 릴리스 노트](/ko/releases/hotloop-4-18-11/)에 목록이 있습니다. 아래는 업그레이드 전에 읽어야 할 부분입니다.

PostgreSQL은 자신의 메이저 버전 데이터 디렉터리만 열 수 있으므로, 이미지만 바꾸면 기존 장비마다 시작할 수 없는 데이터베이스가 남습니다. HotLoop은 덤프와 다시 불러오기를 없애 줍니다. 업그레이드 후 첫 시작에서 데이터베이스보다 먼저 스크립트가 실행되어 전환을 처리합니다.

```bash
helm repo update hotloop
helm upgrade <release> hotloop/hotloop --version {{hotloop}} --reset-then-reuse-values
```

`hotloop-edge`와 `hotloop-iot`도 같습니다. 먼저 4.18.10에서 백업을 만들어 장비 밖으로 복사하십시오. HotLoop 자체 백업은 실행 중인 앱이 실행 중인 데이터베이스를 통해 만들기 때문에, 데이터베이스가 시작되기 전에 실행되는 단계에서는 만들 수 없습니다.

### 4.18.10에서 첫 시작할 때 일어나는 일

- **데이터베이스 파드가 `Init`에 머물고 앱은 그것을 기다립니다.** 차트에서는 데이터베이스 파드의 init 컨테이너 두 개입니다. 이전 이미지가 PostgreSQL 16 설치를 넘겨주고, 새 이미지가 이전 디렉터리 옆의 새 디렉터리로 복사 모드의 `pg_upgrade`를 실행합니다. 새 서버를 한 번 시작해 열리는지 확인하고, 그 뒤에야 이름을 바꿉니다. 걸리는 시간은 데이터 양에 비례하므로 큰 데이터는 처음에 로그를 지켜보십시오. `kubectl logs <release>-postgresql-0 -c pg-upgrade`. Quadlet에서는 `hotloop-db-upgrade.container`이며, 데이터베이스 유닛이 요구하는 oneshot 유닛입니다. `journalctl -u hotloop-db-upgrade`.
- **데이터 크기만큼의 여유 공간이 필요하며, 시작하기 전에 확인합니다.** 공간이 없으면 16 데이터를 있던 그대로 두고 데이터베이스를 시작하지 않은 채 멈춥니다. 디스크를 비우고 다시 시작하십시오.
- **`pgdata.pg16`은 볼륨에 남으며, 삭제는 사용자의 몫입니다.** 이전 디렉터리는 이름이 바뀐 채 그대로 남습니다. 업그레이드 시점의 PostgreSQL 16 데이터베이스 전체이며, 백업이자 되돌아가는 길이고, 데이터베이스만큼 큽니다. 장비를 원하는 만큼 17로 운영한 뒤에는:

  ```bash
  # chart
  kubectl -n hotloop exec hotloop-postgresql-0 -c postgresql -- rm -rf /var/lib/postgresql/data/pgdata.pg16
  # Quadlet
  sudo rm -rf "$(sudo podman volume inspect hotloop-db --format '{{.Mountpoint}}')/pgdata.pg16"
  ```

- **실패해도 있던 자리에 그대로 있습니다.** 교체 전에 무언가 실패하면 16 데이터는 손대지 않은 상태이고, 데이터베이스는 반쯤 만든 디렉터리로 시작하지 않습니다. 차트에서는 파드가 `Init:Error`에 머뭅니다. Quadlet에서는 업그레이드 유닛이 실패하고 그 뒤의 데이터베이스 유닛은 시작되지 않습니다. 로그가 말하는 것을 고치고 다시 시작하십시오.
- **4.18.10으로의 `helm rollback`은 데이터베이스를 멈춘 채로 둡니다.** 롤백은 데이터베이스 이미지를 PostgreSQL 16으로 되돌리는데, 16은 17 디렉터리를 열지 못합니다. 잃는 것도, 반쯤 바뀐 것도 없이 데이터베이스가 시작하지 않을 뿐입니다. 되돌리려면 k3s와 Helm 페이지의 [되돌아가기](/ko/install/helm/#되돌리기)에 있는 교체를 하세요. 데이터베이스를 멈추고 `pgdata`를 `pgdata.pg17`로, `pgdata.pg16`을 `pgdata`로 옮깁니다. **이렇게 하면 업그레이드 이후 17에서 한 모든 쓰기가 사라집니다.** `pgdata.pg16`은 그 시점의 데이터베이스이기 때문입니다. 가능하면 앞으로 나아가세요. 되돌리는 교체는 한 번만 동작하며, `pgdata.pg16`이 남아 있는 동안에는 다음 업그레이드가 실행을 거부합니다. 문서화되어 있으나 테스트로 실행하지는 않았습니다.
- **Quadlet 장비는 깔끔하게 롤백됩니다.** Podman의 자동 업데이트는 앱만 되돌리고 데이터베이스는 절대 되돌리지 않으며, 마이그레이션은 추가만 하므로 4.18.10 앱은 PostgreSQL 17 데이터베이스를 문제없이 읽습니다. 업데이트를 롤백한 Quadlet 장비는 계속 실행됩니다.
- **새 마이그레이션 하나, `0025_kiosk_pin`.** 열만 추가하며 모두 기본값이 있으므로 4.18.10은 이 마이그레이션이 남긴 스키마에서 실행됩니다.
- **이제 모든 설치에 잠금이 켜져 있습니다.** 비밀번호나 PIN을 연속 10번 틀리면 해당 계정이 5분 동안 잠기며, 관리자가 해제할 수 있습니다. 틀린 비밀번호를 10번 넘게 재시도하는 스크립트는 `429`를 받기 시작합니다. `HOTLOOP_AUTH_LOCKOUT_ATTEMPTS=0`으로 끌 수 있습니다.
- **업그레이드 끄기.** `database.postgresql.upgrade.enabled: false`는 init 컨테이너를 없애며, 그러면 아직 16인 볼륨이 데이터베이스 시작을 막습니다. 켜 두십시오. 켜 둔 상태에서도 init 컨테이너의 이미지는 실행 전에 가져오기 때문에, 새 설치는 노드마다 한 번 PostgreSQL 16 이미지를 가져옵니다.

### Quadlet과 Relay

제품의 `deploy/quadlet/` 디렉터리에서 새 `hotloop-db.container`, `hotloop-db-upgrade.container`, `hotloop-db-upgrade.sh`를 유닛 디렉터리로 복사하고, `systemctl daemon-reload`를 실행한 다음 `hotloop-db.service`를 다시 시작하세요. 데이터베이스 유닛은 업그레이드 유닛을 필요로 하므로, 새 데이터베이스 유닛만 받은 장비는 16 데이터에서 시작하지 않고 그 이유를 알려 줍니다. Relay에는 데이터베이스가 없어 별도 단계가 필요 없습니다. 모든 제품이 함께 나오므로 {{hotloop}}로 나옵니다.

### 4.18.10부터의 API 변경

- **새 경로:** `GET`과 `PUT /api/notify/escalation`, `GET /manifest.webmanifest`와 `GET /sw.js`(휴대폰이 아무도 로그인하기 전에 요청하므로 세션 없음), `GET /api/integrations`와 `POST /api/integrations/{id}/probe`, `/setup`, `POST /api/auth/kiosk`, `POST /api/auth/activity`, `PUT`과 `DELETE /api/users/{username}/pin`, `DELETE /api/users/{username}/lockout`.
- **새 권한 `notify.escalation`은** 관리자 전용입니다. 조회자와 운전원 역할에는 부여되지 않았습니다.
- **새 프로토콜 두 개,** `snmp`와 `bacnet`이 `GET /api/protocols`에 있습니다. 알람 이력에는 새 이벤트 유형 `escalated`와 `escalation-ended`가 생겼으며, 이전 목록을 가정하는 스크립트는 이를 만나게 됩니다.
- **시간은 UTC로 돌아옵니다.** 이력이 돌려주는 모든 시간이 그렇습니다. 문자열을 비교하던 스크립트는 오프셋이 `Z`로 바뀌는 것을 보게 됩니다. 시각을 비교하는 스크립트는 아무 변화도 보지 못합니다.

## 4.17.0에서 업그레이드

4.18.10보다 오래된 차트는 더 이상 게시되지 않으므로 업그레이드 경로는 4.18.10에서 시작합니다. 4.18.10 절을 따르세요.

## 4.16.0에서 업그레이드

4.18.10보다 오래된 차트는 더 이상 게시되지 않으므로 업그레이드 경로는 4.18.10에서 시작합니다. 4.18.10 절을 따르세요.

## 4.3.1에서 업그레이드

4.18.10보다 오래된 차트는 더 이상 게시되지 않으므로 업그레이드 경로는 4.18.10에서 시작합니다. 4.18.10 절을 따르세요.
