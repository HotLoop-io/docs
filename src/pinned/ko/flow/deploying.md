---
title: "Flow 배포"
description: "Helm으로 Kubernetes에, Podman과 Quadlet이 있는 기기에, 또는 간단한 podman run으로 Flow를 배포하는 방법과 백업, 잃어서는 안 되는 시크릿 하나."
---

:::note[곧 나올 내용도 다룹니다]
이 페이지는 최신 릴리스인 HotLoop Flow 2.18.5보다 새로운 내용도 일부 다룹니다. 그중 일부는 설치하신 버전에 없을 수 있습니다. [릴리스 노트](/ko/releases/)에서 무엇이 바뀌었는지 확인할 수 있습니다.
:::

세 가지 방법이 있으며, 모두 amd64와 arm64용으로 빌드된 같은 이미지 `ghcr.io/hotloop-io/hotloop-flow`를 씁니다.

| 보유 환경 | 사용할 것 |
|---|---|
| Kubernetes 클러스터(Pi의 k3s 포함) | [Helm](#kubernetes) |
| systemd가 도는 Linux 기기 한 대 | [Quadlet을 쓰는 Podman](#quadlet을-쓰는-podman) |
| 10분과 호기심 | [`podman run`](#podman-run) |

Docker Compose 파일은 없으며 앞으로도 없을 것입니다. Quadlet은 컨테이너를 systemd에 맡기는데, systemd는 이미 프로세스를 다시 시작하고, 네트워크 뒤에 순서를 맞추고, 로그를 보관할 줄 압니다. 그 위에 두 번째 감독자를 얹는 것은 필요할 때 멈춰 있을 수 있는 것을 하나 더 늘릴 뿐입니다.

## 모든 설치에 필요한 것

어떤 방법을 쓰든 Flow는 세 가지가 없으면 시작하지 않습니다:

- **관리자 계정.** 사용자 이름과 그 비밀번호의 **bcrypt 해시**이며, 비밀번호 자체는 아닙니다. `hotloop-flow hash-password -password '...'`가 해시를 만들며 이미지가 대신 실행할 수도 있습니다. bcrypt 해시가 아닌 것은 모두 시작 오류이므로, 평문 비밀번호가 실수로 설정 파일에 들어갈 수 없습니다.
- **자격 증명 시크릿.** 플로가 가진 모든 브로커 비밀번호와 데이터베이스 로그인을 암호화합니다. **잃어버리면 그 자격 증명은 사라지며**, MQTT가 인증을 멈출 때까지는 아주 깨끗한 시작처럼 보입니다. 한 번 생성하고, 기기보다 오래 가는 곳에 저장하고, 무엇도 이를 다시 생성하지 못하게 하십시오.
- **`/data`가 있을 곳.** 플로, 자격 증명, 세 세대의 백업이 여기로 갑니다. 볼륨이 없는 컨테이너는 다시 시작될 때까지는 잘 동작합니다.

컨텍스트(플로, 전역, 노드)는 같은 볼륨의 SQLite 파일 `state.db`에 보관되며, 어떤 방식으로 배포하든 재시작 후에도 유지됩니다. 내구성 와이어 뒤의 큐도 마찬가지입니다. 볼륨이 없는 컨테이너는 다른 모든 것과 함께 파일을 잃으므로, 컨테이너가 교체될 때까지만 컨텍스트를 유지합니다. 무엇을 얼마나 자주 쓰는지, 플래시 카드에 어떤 비용이 드는지는 [내구성 상태, 측정 결과](/ko/flow/durable-state/)에 있습니다.

---

## Kubernetes

```bash
helm repo add hotloop-flow https://hotloop.io/hotloop-flow/
helm install line3-flows hotloop-flow/hotloop-flow
```

어떤 클러스터에서든 설치는 이것이 전부입니다. 차트는 처음 설치할 때 관리자 비밀번호와 자격 증명 시크릿을 생성하여 릴리스 이름의 Secret에 둘 다 저장합니다. 비밀번호는 다음으로 다시 읽습니다.

```bash
kubectl get secret line3-flows-auth -o jsonpath='{.data.admin-password}' | base64 -d
```

**업그레이드할 때는 새로 만드는 대신 그 Secret에서 둘 다 다시 읽습니다.** 이것이 업그레이드와 PVC의 모든 자격 증명을 잃는 일 사이의 경계입니다. (생성된 비밀번호는 2.0.2 이전에는 전혀 동작하지 않았습니다. 앱이 확인한 해시가 차트가 저장한 것과 다른 무작위 비밀번호로 만들어졌기 때문입니다. 수정되었으며, 이 버그와 함께 설치된 릴리스는 업그레이드하면 비밀번호나 자격 증명 시크릿을 바꾸지 않고 그 자리에서 고쳐집니다.)

대신 직접 고르려면:

```bash
helm install line3-flows hotloop-flow/hotloop-flow \
  --set auth.passwordHash="$(podman run --rm ghcr.io/hotloop-io/hotloop-flow:{{flow}} hash-password -password 'something-long')" \
  --set hotloopFlow.credentialSecret="$(openssl rand -hex 32)"
```

`auth.password`는 평문 비밀번호를 받아 설치할 때 해시하며, 원하시면 이렇게 하십시오. 둘 다 설정되어 있으면 `auth.passwordHash`가 우선합니다.

### 인스턴스 하나, 파드 하나

다중 인스턴스는 여러 **릴리스**를 뜻하며 여러 레플리카가 아니고, 차트는 `replicaCount: 1`을, 인스턴스의 단일한 진실 공급원을 지켜 줍니다 고정합니다. Flow는 플로 상태와 브로커 및 PLC와의 열린 연결을 가지므로, 하나의 Service 뒤의 두 파드는 둘 다 구독하고 둘 다 쓰게 되어 히스토리언이 조용히 모든 것을 두 번 받게 됩니다. 더 필요하다면 자체 플로를 가진 두 번째 릴리스를 설치하십시오.

### 리소스

원시 숫자가 아니라 프리셋입니다. `resources.preset`은 `small`(기본값), `medium`, `large`, `custom` 중 하나입니다.

| 프리셋 | 요청 | 한도 |
|---|---|---|
| `small` | 10m CPU, 64Mi | 500m CPU, 256Mi |
| `medium` | 50m CPU, 128Mi | 1 CPU, 512Mi |
| `large` | 200m CPU, 512Mi | 2 CPU, 2Gi |

유휴 상태에서 프로세스는 약 16.6 MiB의 상주 메모리를 차지하므로(방법과 명령은 [docs/bench/](/ko/flow/benchmarks/#메모리)), `small`은 여유가 64Mi인 엣지 노드에도 스케줄됩니다.

Flow는 시작할 때 컨테이너의 메모리 한도를 읽고 Go 런타임에 힙을 그 85% 아래로 유지하도록 요청합니다. 그래서 힙이 두 배로 늘어나 종료당하게 두는 대신, 힙이 한도에 가까워질수록 수집기가 더 열심히 일합니다. 로그는 부팅할 때 이를 알려 줍니다(`memory limit for the collector`). `GOMEMLIMIT`을 직접 설정하면 그것이 우선합니다. 한도는 살아 있는 데이터가 쓸 공간을 남겨야 합니다. 노드 약 13,000개의 플로 파일은 약 800 MiB를 차지하므로, 그런 규모의 공장은 `custom`으로 3Gi 이상으로 잡으십시오.

### 네트워크 모드

Flow가 공장 현장에서 자리를 얻는 이유가 바로 이것입니다. 클러스터가 라우팅해 주는 것만 볼 수 있는 플로 엔진은 OT 세그먼트의 인벤토리를 만들 수 없습니다.

| `network.mode` | 얻는 것 | 노드당 인스턴스 |
|---|---|---|
| `cluster` | ClusterIP. 클러스터가 라우팅하는 것. 기본값이며 L2가 필요하지 않다면 맞는 선택입니다. | 제한 없음 |
| `host` | 노드의 인터페이스, ARP 테이블, 브로드캐스트 도메인. | 하나, 포트는 노드의 것 |
| `macvlan` | 대상 VLAN의 **자체 MAC과 IP**로, PLC가 있는 세그먼트에 직접 위치합니다. Multus가 필요합니다. | 제한 없음 |

`macvlan`이 흥미로운 것입니다. 인스턴스마다 자체 주소가 있어 포트 충돌이 없으므로, 한 노드 **그리고** OT 세그먼트에서 여러 개를 안전하게 실행할 수 있습니다. `network.macvlan.master`를 그 VLAN에 있는 노드의 인터페이스로 설정하고 `network.macvlan.ipam`을 채우십시오.

### 파드가 할 수 있는 일

uid 65532의 distroless nonroot, 읽기 전용 루트 파일 시스템, 권한 상승 없음, `RuntimeDefault` seccomp, 모든 capability 제거. 디스커버리도 포함됩니다. `scan`은 capability가 필요 없는 TCP 연결만 만들며, PLC에 반쯤 열린 연결을 남기는 대신 핸드셰이크를 끝냅니다.

capability를 추가하는 값이 하나 있으며, 설정할 때만 적용됩니다. `bindToInterface.netRaw`입니다. 노드는 연결을 하나의 네트워크 인터페이스에 바인딩할 수 있고(`SO_BINDTODEVICE`), 이는 포트가 기계마다 같은 서브넷의 VLAN을 하나씩 실어 나르는 기기를 위한 것입니다. Linux 5.7 이상에서는 capability가 필요 없으며 값은 `false`로 남습니다. 더 오래된 커널에서는 `CAP_NET_RAW`가 필요합니다. `true`로 설정하면 파드가 그 capability 하나만 추가하고 나머지는 모두 제거된 채로 남습니다. 파드는 호스트의 인터페이스도 볼 수 있어야 하며, 이는 `network.mode: host`입니다. 탭이 인터페이스를 고르는 방법은 node-red-types.md에 있습니다.

### 기계마다 VLAN이 있는 공장

기기 하나, 포트 하나, 건조기마다 VLAN 하나이고, 모든 VLAN이 같은 `192.168.1.0/24`와 같은 장치 주소를 씁니다. `network.mode: host`로 Flow 하나를 실행하고, 각 건조기의 탭에 환경 변수 `FLOW_NETWORK_INTERFACE`(`enp2s0.14`, `enp2s0.15` 등)를 주면, 그 탭의 모든 클라이언트는 자기 VLAN에만 닿습니다. Podman과 Quadlet에서는 `Network=host`이며, `AddCapability=NET_RAW`는 5.7보다 오래된 커널에서만 필요합니다. 세부 사항, 노드가 인터페이스를 고르는 순서, 검증된 내용은 node-red-types.md에 있습니다.

### EmberCORE 대시보드에서 로그인

대시보드가 App Store에서 Flow를 배포하면 차트에 자신의 공개 키(`embernetSignin.publicKey`)를 넘기고, 그때부터 대시보드가 진입로입니다. 대시보드는 프록시하는 모든 요청에, 에디터의 웹소켓을 포함해, 자신이 서명한 토큰을 `X-Embernet-Assertion`에 넣으며, Flow는 그 키로 이를 확인합니다. 서명(ES256), 발급자(`embernet-dashboard`), 이 테넌트의 이 앱을 위해 만들어졌는지(audience가 `<tenant>/<release>`이므로 다른 앱용 토큰은 여기서 아무것도 열지 못합니다), 그리고 만료(약 1분이라 취소할 것이 없고, 대시보드에서 바꾼 역할은 다음 요청에 반영됩니다)를 확인합니다.

권한은 대시보드의 테넌트 역할 맵에서 옵니다. `*`는 전체 접근이고 `read`는 읽기 전용(플로, 팔레트, 설정, 상태를 보며, 이를 바꾸는 것은 없고, 배포 로그도 inject도 없음)입니다. 둘 다 아닌 역할이나 역할이 없으면 접근할 수 없습니다. 이 방식으로 로그인한 사람은 배포 로그와 감사 기록에 `dashboard:<email>`로 나타납니다.

키를 설정하지 않으면 꺼져 있습니다. 키가 없으면 Flow는 헤더를 무시하고 예전처럼 동작합니다. 키가 있으면 잘못된 토큰은 즉시 거부되며 요청의 다른 어떤 것도 이를 구제하지 않습니다. 관리자 로그인과 베어러 토큰은 그 옆에서 계속 동작하며, 이는 직원과 자동화를 위한 비상 출입구입니다. 에디터는 자체 로그인 양식 대신 "Open this from the EmberCORE dashboard"를 표시합니다(`embernetSignin.hideLoginForm`).

직접 실행하는 파드에서는 PEM을 마운트하고 `HOTLOOP_FLOW_ASSERTION_PUBLIC_KEY_FILE`과 `HOTLOOP_FLOW_ASSERTION_AUDIENCE`를 설정하십시오. 읽을 수 없는 키이거나 audience가 없으면 Flow는 시작을 거부합니다.

### 실제로 만지게 될 값

| 값 | 기본값 | 용도 |
|---|---|---|
| `image.tag` | 차트의 앱 버전 | 고정하십시오. 명시적인 태그가 업데이트 메커니즘입니다. |
| `persistence.size`, `persistence.storageClass` | `2Gi`, 클러스터 기본값 | `/data`가 있는 곳. |
| `store.context.persist`, `store.context.flushInterval` | 켜짐, `30s` | 재시작을 넘어 유지되는 컨텍스트, 그리고 바뀐 값이 기록되기 전에 기다리는 시간. kill -9는 그만큼을 잃습니다. |
| `store.durable.maxBytes`, `store.durable.ackFlush` | 256 MiB, `100ms` | 내구성 와이어의 디스크 할당량과, 전달된 메시지가 완료로 표시되기를 기다리는 시간. |
| `store.synchronous` | `normal` | `full`은 모든 커밋을 fsync합니다. 정전에 더 강하고 카드에는 더 부담입니다. |
| `trace.enabled`, `trace.perSecond` | 켜짐, `1000` | 메시지 추적으로, 디버그 메시지를 클릭해 어디로 갔는지 보는 기능의 기반입니다. `perSecond`는 초당 새 추적의 수를 제한해 빠른 라인이 그 비용을 치르지 않게 하며, `0`은 모든 메시지를 추적합니다. |
| `trace.traces`, `trace.maxHops`, `trace.maxMessageBytes`, `trace.maxBytes` | `256`, `512`, `16384`, `16777216` | 메모리에 보관하는 추적의 양이며 그 이상은 절대 보관하지 않습니다. 재시작하면 목록이 처음부터 다시 시작됩니다. |
| `trace.otlp.endpoint` | 비어 있음 | OpenTelemetry 수집기의 OTLP/HTTP 주소, 예를 들어 `http://collector:4318`. 비어 있으면 내보내기가 없습니다. `trace.otlp.serviceName`과 `trace.otlp.interval`이 함께 갑니다. |
| `trace.otlp.headersSecret.name`, `.key` | 비어 있음, `headers` | 수집기의 헤더를 쉼표로 구분한 `Name=value` 쌍으로 담은 Secret이며, 호스팅 수집기의 API 키용입니다. 파드에 환경 변수로 전달되며 ConfigMap에는 절대 닿지 않습니다. |
| `history.retain` | `100` | `/data/deployments` 아래에 보관하는 배포 기록의 수. `0`은 모두 보관하며, 각 기록이 플로 파일의 사본이라 디스크에 관한 결정입니다. |
| `history.git.url` | 비어 있음 | 모든 배포를 배포한 사람의 커밋으로 git 저장소에 미러링합니다. 비어 있으면 꺼짐입니다. `history.git.branch`, `.path`, `.emailDomain`, `.username`이 함께 가며, 비워 두면 바이너리 자체의 기본값을 씁니다. |
| `history.git.passwordSecret.name`, `.key` | 비어 있음, `password` | 그 저장소의 액세스 토큰을 담은 Secret. 파드에 `HOTLOOP_FLOW_GIT_PASSWORD`로 전달되며 ConfigMap에는 절대 닿지 않습니다. |
| `stations.dashboardUrl`, `stations.tenant`, `stations.dashboardTokenSecret.name`, `.key`, `stations.deployTokenSecret.name`, `.key` | 비어 있음, 비어 있음, 비어 있음, `token`, 비어 있음, `token` | 플로 파일 하나를 테넌트가 EmberNet에서 실행하는 모든 Flow 설치본에 푸시하고, 매번 확인합니다([테넌트 스테이션으로 푸시](/ko/flow/stations/)). 대시보드, 테넌트, 두 Secret 이름의 네 값을 모두 설정하거나 하나도 설정하지 않으며, 일부만 설정한 렌더링은 거부됩니다. 각 Secret에는 토큰 하나가 있고 파일로 마운트되며 ConfigMap에는 절대 넣지 않습니다. 배포 토큰은 스테이션이 받아들이는 것으로 `flows.read`, `flows.write`, `status.read`가 필요합니다. |
| `failover.urlSecret.name`, `.key`, `failover.name`, `failover.ttl`, `failover.renewEvery`, `failover.writeMargin` | 비어 있음, `url`, `flow`, `15s`, ttl의 3분의 1, `5s` | 페일오버 쌍입니다. 설치본 두 개가 PostgreSQL의 리스를 공유하며, 하나는 장비에 쓰고 다른 하나는 이어받을 때까지 쓰기를 보류합니다([리스를 쓰는 웜 스탠바이](/ko/flow/failover/)). Secret의 이름을 지정할 때까지 꺼져 있습니다. Secret의 키에 PostgreSQL URL이 들어 있고 파일로 마운트되며 ConfigMap에는 절대 넣지 않습니다. |
| `audit.maxBytes`, `audit.keep` | 16 MiB, `4` | `/data/audit.log`가 순환하는 시점과, 그 옆에 남는 순환된 파일의 수. |
| `tests.gate`, `tests.timeout` | 켜짐, `2m` | `true`는 플로가 `/data/flows.test.yaml`을 통과하지 못하는 배포를 거부합니다. 스위트가 없으면 실패할 것이 없어 배포가 진행됩니다. `false`는 확인 없이 배포합니다. |
| `discovery.enabled`, `discovery.allowedCIDRs` | 켜짐, 사설 대역 | 스캔 노드이며 목록으로 범위가 정해집니다. 자기 네트워크를 지정하면 목록을 대체합니다. 빈 목록으로 켜면 시작을 거부합니다. |
| `exec.enabled`, `exec.allowedCommands` | 켜짐, 짧은 현장 도구 목록 | exec 노드입니다. 자기 명령을 지정하면 목록을 대체합니다. 같은 규칙입니다. |
| `files.allowedPaths` | 비어 있음 | `/data` 밖에서 파일 노드가 접근할 수 있는 추가 트리. |
| `secrets.mounts` | 비어 있음 | 읽기 전용으로 마운트할 Secret으로 각각 `{secretName, mountPath}`이며, tls-config의 파일과 `ew_credentialFiles`용입니다. 각 경로는 시크릿 범위에 들어가며 파일 노드의 범위에는 절대 들어가지 않습니다. |
| `plugins.enabled` | 켜짐 | [플러그인](/ko/flow/plugins/)입니다. 켜져 있고 `plugins.trustedKeys`가 비어 있으면 모든 플러그인이 거부됩니다. |
| `plugins.trustedKeys`, `plugins.grants` | 비어 있음 | 신뢰할 게시자 키와, 각 플러그인이 이름으로 쓸 수 있는 것(`clock`, `random`, `context.flow`, `context.global`). 더 많은 것을 요청하는 플러그인을 쓰는 플로는 배포에 실패합니다. |
| `plugins.maxMemoryMiB`, `plugins.maxTimeout` | `64`, `5s` | 플러그인 노드 하나에 줄 수 있는 최대 메모리와 최장 시간. |
| `plugins.volume`, `plugins.mountPath`, `plugins.dir` | 비어 있음, `/etc/hotloop-flow/plugins`, 비어 있음 | 플러그인 파일이 도착하는 방식. 볼륨이 없으면 데이터 볼륨의 `plugins/`에 복사하십시오. 볼륨은 Kubernetes의 모든 볼륨 소스(기존 클레임, ConfigMap, Secret)이며 `mountPath`에 읽기 전용으로 마운트되고 `dir`이 그 뒤를 따릅니다. |
| `metrics.serviceMonitor.enabled` | 꺼짐 | Prometheus Operator 스크레이핑. |
| `ingress.enabled` | 꺼짐 | 클러스터 밖에서 접근하게 하려는 경우. |

기본 렌더링도 바이너리 자체의 기본값과 같아야 하므로, `values.yaml`의 설정은 프로세스에서 항상 말한 대로 동작합니다.

Service는 8080에서 수신하고 바이너리의 1880으로 전달합니다. 나머지는 모두 `charts/hotloop-flow/values.yaml`의 값 옆에 문서화되어 있습니다.

---

## Quadlet을 쓰는 Podman

Kubernetes를 쓰지 않는 단일 기기를 위한 것입니다. 산업용 PC, 게이트웨이, 히스토리언 옆의 VM 등입니다. Quadlet은 짧은 유닛 파일을 컨테이너를 실행하는 systemd 서비스로 바꿔 주므로, Flow는 부팅 시 시작하고, 죽으면 다시 시작하고, 기기의 다른 모든 것처럼 저널에 로그를 남깁니다.

Quadlet이 포함된 Podman이 필요합니다(`/usr/libexec/podman/quadlet`이 있어야 합니다). 아래 단계는 쓰인 그대로, root로, Podman 4.9.3과 2.0.5 이미지에서 실행했습니다. 시작했고, 로그인을 받았고, 배포를 받았고, `systemctl restart` 후에도 플로와 암호화된 자격 증명이 그대로인 채 돌아왔습니다.

**1. 두 시크릿을 유닛 파일 밖에 두십시오.** Podman 시크릿은 유닛 파일 밖에 있으므로, 중요한 것을 담지 않은 채 유닛을 복사하고, 커밋하고, 검토할 수 있습니다.

```bash
printf '%s' "$(podman run --rm ghcr.io/hotloop-io/hotloop-flow:{{flow}} \
  hash-password -password 'something-long')" | podman secret create hotloop-flow-admin-hash -
printf '%s' "$(openssl rand -hex 32)" | podman secret create hotloop-flow-credential-secret -
```

`printf '%s' "$(...)"`는 끝의 줄바꿈을 없앱니다. 이것이 없으면 줄바꿈이 시크릿의 일부가 되고, 끝에 줄바꿈이 있는 해시는 어떤 것과도 일치하지 않습니다.

**2. 유닛.** `/etc/containers/systemd/hotloop-flow.container`:

```ini
[Unit]
Description=HotLoop Flow
Wants=network-online.target
After=network-online.target

[Container]
ContainerName=hotloop-flow
Image=ghcr.io/hotloop-io/hotloop-flow:{{flow}}
PublishPort=1880:1880
Volume=hotloop-flow-data:/data
Environment=HOTLOOP_FLOW_ADMIN_USER=admin
Environment=HOTLOOP_FLOW_LOG_FORMAT=json
Secret=hotloop-flow-admin-hash,type=env,target=HOTLOOP_FLOW_ADMIN_PASSWORD_HASH
Secret=hotloop-flow-credential-secret,type=env,target=HOTLOOP_FLOW_CREDENTIAL_SECRET
ReadOnly=true
NoNewPrivileges=true
DropCapability=ALL

[Service]
Restart=always
TimeoutStopSec=30

[Install]
WantedBy=multi-user.target
```

**3. 시작하십시오.**

```bash
systemctl daemon-reload
systemctl start hotloop-flow.service
journalctl -u hotloop-flow -f
```

Quadlet은 `daemon-reload` 때 서비스를 생성하며, `[Install]` 섹션이 부팅 시 시작하게 합니다. `systemctl enable` 단계는 없습니다. Podman 자체 문서에 따르면 생성된 유닛은 활성화할 수 없으며, 생성기가 `[Install]`을 직접 적용합니다.

rootless도 같은 방식으로 동작하며, 파일은 `~/.config/containers/systemd/`에 두고, `systemctl` 대신 `systemctl --user`를, `WantedBy=default.target`을 씁니다. `loginctl enable-linger <user>`도 실행하십시오. 그렇지 않으면 해당 사용자가 로그아웃할 때 systemd가 그 서비스를 멈추고 Flow도 함께 멈춥니다. 이는 [Podman](https://docs.podman.io/en/latest/markdown/podman-systemd.unit.5.html)과 systemd의 문서화된 동작입니다. 위의 rootful 유닛이 우리가 실행해 본 것입니다.

이 유닛에서 **테넌트의 다른 스테이션으로 푸시**하려면 설정 네 개와 파일로 마운트되는 Podman 시크릿 두 개가 필요합니다([테넌트 스테이션으로 푸시](/ko/flow/stations/) 참고). 시크릿은 `podman secret create`로 만든 다음 `[Container]`에 추가하십시오.

```ini
Environment=HOTLOOP_FLOW_STATIONS_DASHBOARD_URL=https://dashboard.example
Environment=HOTLOOP_FLOW_STATIONS_TENANT=acme
Environment=HOTLOOP_FLOW_STATIONS_DASHBOARD_TOKEN_FILE=/run/secrets/stations-dashboard-token
Environment=HOTLOOP_FLOW_STATIONS_DEPLOY_TOKEN_FILE=/run/secrets/stations-deploy-token
Secret=hotloop-flow-dashboard-token,type=mount,target=stations-dashboard-token
Secret=hotloop-flow-station-token,type=mount,target=stations-deploy-token
```

네 설정을 모두 쓰거나 하나도 쓰지 마십시오. 일부만 있으면 Flow는 시작을 거부합니다. 배포 토큰은 `hotloop-flow token`으로 만들어 각 스테이션에 `flows.read`, `flows.write`, `status.read`를 가진 API 토큰으로 줍니다.

**페일오버 쌍**은 이와 같은 유닛 두 개이며, 각각 자체 볼륨을 쓰고 각 `[Container]` 섹션에 같은 세 줄이 있습니다([리스를 쓰는 웜 스탠바이](/ko/flow/failover/) 참고). 두 번째 유닛의 호스트 이름은 자신의 것이므로 둘이 보유자 이름을 공유하는 일은 없습니다.

```ini
Environment=HOTLOOP_FLOW_FAILOVER_URL_FILE=/run/secrets/flow-lease-url
Environment=HOTLOOP_FLOW_FAILOVER_NAME=line3
Secret=hotloop-flow-lease-url,type=mount,target=flow-lease-url
```

**업그레이드**는 `Image=`의 태그를 바꾸고 `daemon-reload`와 `restart`를 하는 것입니다. 플로, 자격 증명, 시크릿은 있던 자리에 그대로 있습니다. 태그를 고정하십시오. 공장 현장에서 `:latest`는 무엇이 바뀌었는지 고장 났을 때 알게 된다는 뜻입니다.

**기능 켜기**는 `Environment=` 줄을 더 추가하는 것입니다. `HOTLOOP_FLOW_EXEC_ENABLED`와 `HOTLOOP_FLOW_EXEC_ALLOWED_COMMANDS`, `HOTLOOP_FLOW_DISCOVERY_ENABLED`와 `HOTLOOP_FLOW_DISCOVERY_CIDRS`, 그리고 [README](/ko/flow/configuration/#환경-변수-재정의)의 표에 있는 나머지입니다. 파일 전용 설정(세션 TTL, 백업 세대 수, 타임아웃)은 YAML 파일을 마운트하고 `HOTLOOP_FLOW_CONFIG`가 그것을 가리키게 하십시오.

OT 세그먼트에서의 디스커버리에는 `Network=host`가 컨테이너에 기기 자체의 인터페이스를 줍니다. Kubernetes의 `host` 모드와 같은 절충이며, 포트당 인스턴스 하나입니다.

---

## `podman run`

한번 써 보기 위한 것이며, 라인을 운영하기 위한 것이 아닙니다.

```bash
podman run --rm -p 1880:1880 -v hotloop-flow-data:/data \
  -e HOTLOOP_FLOW_ADMIN_USER=admin \
  -e HOTLOOP_FLOW_ADMIN_PASSWORD_HASH="$(podman run --rm ghcr.io/hotloop-io/hotloop-flow:{{flow}} hash-password -password 'something-long')" \
  -e HOTLOOP_FLOW_CREDENTIAL_SECRET="$(openssl rand -hex 32)" \
  ghcr.io/hotloop-io/hotloop-flow:{{flow}}
```

그런 다음 <http://localhost:1880>을 여십시오. 이 자격 증명 시크릿은 명령을 실행할 때마다 새로 만들어지므로, 한 번의 실행에서 저장한 자격 증명은 다음 실행에서 읽을 수 없습니다. 둘러보기에는 충분합니다. Quadlet 설치가 이를 Podman 시크릿에 보관하는 이유가 바로 이것입니다.

이미지는 셸이 없는 distroless nonroot이므로 `exec`로 들어갈 곳이 없고, 코드 실행을 얻은 사람이 다른 곳으로 옮겨 갈 발판도 없습니다.

---

## 백업

보관할 가치가 있는 모든 것은 `/data`에 있습니다. `flows.json`, `credentials.json`, `flows.json.bak.1`부터 `.bak.3`까지, `deployments/`의 배포 로그(배포당 파일 하나), `audit.log`의 감사 기록, `mfa.json`의 2단계 인증 등록, `sessions.json`의 로그인 세션입니다. 로그의 기록과 등록 정보는 자격 증명과 같은 시크릿으로 암호화되어 있고, 세션은 해시입니다. `git-mirror/`는 복제본일 뿐이며 사라지면 저장소에서 다시 만듭니다. 디렉터리와 자격 증명 시크릿을 **따로** 백업하십시오. 자격 증명 파일은 시크릿 없이는 쓸모가 없으며 그것이 요점이고, 둘을 한곳에 두는 백업은 훔친 사람에게 둘 다 넘겨주는 백업입니다.
