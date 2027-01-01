---
title: "Flow를 Podman·Helm으로 설치"
description: "Podman이나 Quadlet, Helm을 쓰는 Kubernetes, 또는 소스로 HotLoop Flow를 실행합니다. 잠긴 채로 시작하므로 관리자 비밀번호를 먼저 설정하세요."
sidebar:
  label: "설치"
---

HotLoop Flow를 장비 한 대에서든 클러스터 전체에서든, 관리자 계정과 자격 증명 시크릿이 이미 설정된 상태로 실행하세요. 현재 버전은 HotLoop Flow {{flow}}입니다. `ghcr.io/hotloop-io/hotloop-flow:{{flow}}` 이미지로 배포되며 amd64와 arm64를 지원합니다(amd64 이미지는 2.8.0에서 Podman 기준 45.64 MB였습니다). Helm 차트와 직접 빌드할 수 있는 소스도 함께 제공됩니다.

이미지는 distroless이고 루트가 아닌 사용자로 실행되며 셸이 없으므로, 들어오면 안 되는 사람이 붙잡을 것이 아무것도 없습니다. 경로를 고르세요. 장비 한 대에는 Podman, 서비스로 만들려면 Quadlet, 클러스터에는 Helm입니다.

Flow는 잠긴 상태로 시작합니다. 플로가 명령을 실행할 수 있으므로 관리자 계정이 필요합니다. 플로와 함께 저장되는 모든 브로커와 데이터베이스 비밀번호를 암호화하는 자격 증명 시크릿도 필요합니다. 아래의 모든 경로가 둘 다 설정합니다.

컨텍스트와 지속 와이어는 데이터 볼륨의 SQLite 파일 `state.db`에 저장되므로 재시작해도 유지됩니다. 그 볼륨을 보존하세요. 차트에서 `persistence.enabled`가 false이면 컨테이너 재시작은 견디지만 파드 교체는 견디지 못합니다.

## Podman

먼저 비밀번호 해시를 만드세요. 이미지에 셸이 없으므로 해시는 바이너리 자체의 하위 명령입니다. 여덟 글자 미만은 거부합니다.

```bash
podman run --rm ghcr.io/hotloop-io/hotloop-flow:{{flow}} hash-password -password 'something-long'
```

그다음 자격 증명 시크릿을 만들고, 1년 뒤에도 찾을 수 있는 곳에 저장하십시오.

```bash
openssl rand -hex 32
```

그다음 실행하세요. 두 값 모두 작은따옴표로 감싸세요. bcrypt 해시에는 달러 기호가 가득해서, 그렇지 않으면 셸이 먹어 버립니다.

```bash
podman run -d --name hotloop-flow -p 1880:1880 -v hotloop-flow-data:/data \
  -e HOTLOOP_FLOW_ADMIN_USER=admin \
  -e HOTLOOP_FLOW_ADMIN_PASSWORD_HASH='<the hash>' \
  -e HOTLOOP_FLOW_CREDENTIAL_SECRET='<the secret>' \
  ghcr.io/hotloop-io/hotloop-flow:{{flow}}
```

`http://localhost:1880/`을 열고 `admin`으로 로그인합니다. `/health`는 프로세스가 올라오면 버전으로 응답하고, `/ready`는 런타임이 실제로 시작되었는지 알려 줍니다.

그 시크릿을 보관하세요. Flow가 볼륨에 암호화한 모든 것은 그 시크릿으로만 읽을 수 있습니다. 다른 값으로 컨테이너를 다시 만들면 저장된 모든 브로커 비밀번호가 사라집니다. MQTT 인증이 멈출 때까지는 깨끗한 시작처럼 보입니다.

## Quadlet

부팅할 때 시작하고 스스로 재시작하는 서비스를 위한 방법입니다. Podman 4.4 이상이 필요합니다. 시크릿은 본인만 읽을 수 있는 파일에 두십시오.

```bash
mkdir -p ~/.config/hotloop-flow ~/.config/containers/systemd
umask 077
cat > ~/.config/hotloop-flow/hotloop-flow.env <<'EOF'
HOTLOOP_FLOW_ADMIN_USER=admin
HOTLOOP_FLOW_ADMIN_PASSWORD_HASH=<the hash>
HOTLOOP_FLOW_CREDENTIAL_SECRET=<the secret>
EOF
```

그다음 systemd에 컨테이너를 기술합니다. 다음을 `~/.config/containers/systemd/hotloop-flow.container`로 저장하십시오.

```ini
[Unit]
Description=HotLoop Flow
After=network-online.target
Wants=network-online.target

[Container]
Image=ghcr.io/hotloop-io/hotloop-flow:{{flow}}
ContainerName=hotloop-flow
PublishPort=1880:1880
Volume=hotloop-flow-data:/data
EnvironmentFile=%h/.config/hotloop-flow/hotloop-flow.env

[Service]
Restart=always

[Install]
WantedBy=default.target
```

```bash
systemctl --user daemon-reload
systemctl --user start hotloop-flow
```

계정에 lingering이 켜져 있으면 사용자 서비스는 부팅 시 시작되고 로그인이 끝나도 계속 실행됩니다: `loginctl enable-linger`. lingering이 켜져 있으면 로그아웃하거나 재부팅한 뒤에도 계속 실행됩니다.

## Helm

이 차트는 k3s를 포함한 모든 Kubernetes에서 동작합니다.

```bash
helm repo add hotloop-flow https://hotloop.io/hotloop-flow/
helm install line3-flows hotloop-flow/hotloop-flow
```

차트는 처음 설치할 때 관리자 비밀번호와 자격 증명 시크릿을 생성합니다. 업그레이드할 때마다 기존 Secret에서 둘 다 다시 읽으므로 저장된 자격 증명은 계속 읽을 수 있습니다. 설치 안내에 비밀번호를 읽는 방법이 출력됩니다. 위의 릴리스에서는 다음과 같습니다.

```bash
kubectl get secret line3-flows-auth -o jsonpath='{.data.admin-password}' | base64 -d
kubectl port-forward svc/line3-flows 1880:8080
```

사용자는 `admin`입니다.

릴리스 하나가 인스턴스 하나이며, 차트는 `replicaCount: 1`로 고정해 인스턴스의 단일 진실 공급원을 유지합니다. 각 인스턴스는 플로 상태와 브로커 및 PLC에 대한 활성 연결을 보유합니다. 하나의 Service 뒤에 파드 두 개가 있으면 둘 다 구독하고 둘 다 쓰므로 InfluxDB가 모든 측정값을 두 번 저장합니다. 더 실행하려면 자체 플로를 가진 다른 릴리스를 설치하세요. 두 릴리스가 하나의 작업을 나눌 수도 있으며, 임대가 한 번에 하나만 설비에 쓰도록 허용합니다. [임대가 있는 웜 스탠바이](/ko/flow/failover/)가 그 예입니다.

크기도 작습니다. 기본 `resources.preset`은 `small`이며 CPU 10m와 메모리 64Mi를 요청합니다. Flow 프로세스는 유휴 상태에서 상주 메모리 16.6 MiB로 측정되었으므로, 64Mi의 여유가 있는 엣지 노드에도 스케줄됩니다. node-red 차트의 기본 요청인 512Mi는 그곳에서 Pending에 머물 것입니다.

파드는 읽기 전용 루트 파일 시스템에서 uid 65532로 실행되며, 권한 상승이 없고 `RuntimeDefault` seccomp를 사용하며, discovery를 포함해 모든 Linux capability가 제거됩니다.

차트에는 세 가지 네트워크 모드가 있습니다.

| 모드 | 얻는 것 | 노드당 인스턴스 |
|---|---|---|
| `cluster` | ClusterIP와 클러스터가 라우팅하는 모든 것. 기본값이며 2계층이 필요하지 않다면 맞는 선택입니다. | 제한 없음 |
| `host` | 호스트의 인터페이스, ARP 테이블, 브로드캐스트 도메인. | 하나. 포트가 노드의 것이기 때문입니다 |
| `macvlan` | 대상 VLAN의 자체 MAC과 IP로, PLC가 있는 세그먼트에 바로 놓입니다. Multus가 필요합니다. | 제한 없음 |

모드가 존재하는 이유는 `macvlan`입니다. 클러스터가 라우팅해 주는 것만 보는 파드는 PLC 네트워크를 스캔할 수 없기 때문입니다. 각 인스턴스가 자기 주소를 가지므로 포트 충돌 없이 한 세그먼트를 공유합니다. [Flow README](https://github.com/HotLoop-io/hotloop-flow#deploying-on-kubernetes)에 모드와 리소스 프리셋이 모두 설명되어 있습니다.

:::note[차트를 실행해 본 곳]
차트는 노드 네 개짜리 k3s 클러스터에서 기본 `cluster` 네트워크 모드로 설치해 검증했습니다. 로그인, API로 배포한 플로, 파드 재시작 후에도 유지되는 그 플로, 업그레이드, Fleet을 통한 EmberNET 앱 스토어 배포까지 다뤘습니다. `host`와 `macvlan` 모드는 렌더링되고 lint를 통과하며 잘못 구성하면 거부되고, 실제 장비에서 실행했습니다(2026-11-17).
:::

## 탭당 VLAN 하나

탭, 서브플로 또는 노드 하나가 자신의 연결을 네트워크 인터페이스에 바인딩할 수 있습니다. 그래서 포트 하나에 기계마다 VLAN 하나를 싣는 장비에서, 모든 VLAN의 서브넷과 장치 주소가 같아도 하나의 Flow가 기계마다 탭 하나를 둘 수 있습니다. 탭에서 환경 변수 `FLOW_NETWORK_INTERFACE`를 설정하면 그 탭의 모든 클라이언트 노드가 이를 상속합니다. `modbus-server` 노드에도 같은 필드가 있어서, 서버 두 개가 VLAN마다 하나씩 같은 주소와 포트에서 수신할 수 있습니다.

파드가 VLAN 인터페이스를 볼 수 있어야 하므로 호스트 네트워크로 실행하세요. 차트에서는 `network.mode: host`, Quadlet 유닛에서는 `Network=host`입니다. Linux 5.7 이상에서는 소켓을 인터페이스에 바인딩하는 데 capability가 필요 없습니다. 더 오래된 커널에서는 `CAP_NET_RAW`가 필요하며, 차트 값 `bindToInterface.netRaw`(기본값 `false`)가 그 capability 하나만 추가합니다. 실험실 검증에서는 `192.168.1.0/24`를 공유하는 네트워크 네임스페이스 두 개를 사용했습니다.

## EmberNET App Store에서

Flow를 실행하는 데 EmberNET 단계는 필요 없습니다. 차트에는 EmberNET 앱 스토어가 찾는 레이블이 들어 있으므로, 이미 EmberCORE를 쓰고 있다면 Flow가 카탈로그에 올라 타일로 표시됩니다.

자체 클러스터의 테넌트에는 EmberCORE가 Fleet으로 배포하며, 이를 위해 EmberCORE 4.9.37 이상이 필요합니다. 차트는 생성하는 모든 것에 EmberCORE의 테넌트 레이블을 붙입니다.

배포된 타일에는 이름과 아이콘이 제대로 표시됩니다. 파드와 Service에는 `embernet.ai/app-icon` 어노테이션이 있으며 기본값은 차트 자체의 아이콘이므로, EmberCORE가 릴리스 이름으로 아이콘을 추측할 필요가 없습니다. 자체 아이콘을 쓰려면 `embernet.appIcon`을 설정하고 `Access-Control-Allow-Origin`과 함께 제공하세요. 그렇지 않으면 타일이 비어 보입니다. `embernet.ai/app-name` 레이블은 차트 이름입니다. 인스턴스는 `app.kubernetes.io/instance`와 Service 이름에 있으며 셀렉터는 바뀌지 않았으므로 제자리 업그레이드도 안전합니다.

[릴리스 노트](https://hotloop.io/releases/flow/)에 0.1.0까지의 모든 버전이 있습니다.

## 소스에서

Go와 Node가 필요합니다. 편집기를 먼저 빌드해 `go:embed`로 바이너리에 포함하므로, Go 빌드가 만드는 모든 바이너리 안에 편집기가 들어 있습니다.

```bash
git clone https://github.com/HotLoop-io/hotloop-flow.git
cd hotloop-flow
(cd web && npm ci && npm run build)
go build -o hotloop-flow ./cmd/hotloop-flow
```

기본 데이터 디렉터리는 컨테이너에 맞는 `/data`입니다. 노트북에서는 다른 곳을 가리키도록 하세요.

```bash
export HOTLOOP_FLOW_DATA_DIR=./data
export HOTLOOP_FLOW_ADMIN_USER=admin
export HOTLOOP_FLOW_ADMIN_PASSWORD_HASH="$(./hotloop-flow hash-password -password 'something-long')"
export HOTLOOP_FLOW_CREDENTIAL_SECRET='<the secret>'
./hotloop-flow
```

## Emberwire 0.1.0에서 오시는 경우

2.x는 0.1.0과 완전히 단절된 버전입니다. `EMBERWIRE_*` 변수는 이제 `HOTLOOP_FLOW_*`입니다. 데이터베이스 설정 노드 유형 두 가지는 `hotloop-flow-influxdb`와 `hotloop-flow-postgres`이고, WASM 모듈은 `hotloop_flow_*`를 내보내며, 메트릭은 `hotloop_flow_*`이고, 배포 헤더는 `HotLoop-Flow-Deployment-Rev`입니다.

Flow는 0.1.0의 자격 증명 파일을 읽을 수 없습니다. 시작할 때 그 파일의 이름을 알려 주고, Emberwire가 작성했다고 말하며, 파일을 옆으로 치우고 자격 증명을 다시 입력하라고 안내합니다. 0.1.0 이미지는 여전히 `ghcr.io/embernet-ai/emberwire:0.1.0`에 있으며, [릴리스 노트](https://hotloop.io/releases/flow/)에 모든 호환성 변경이 나열되어 있습니다.
