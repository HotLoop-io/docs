---
title: "Relay 참조"
description: "폴링 후 전달하는 헤드리스 Sparkplug B 노드: 하는 일, 모든 설정, 디스크 기반 큐, 플릿 구성, 배포 방법을 설명합니다."
---

:::note[출시 예정 기능도 포함합니다]
이 페이지의 일부는 HotLoop core 4.34.9보다 새로운 내용이므로, 설치에 무엇이 들어 있는지는 [릴리스 노트](/ko/releases/)에서 확인하십시오.
:::

Edge Relay는 이제 Relay이므로 제품 이름은 HotLoop Relay입니다. HotLoop Edge는 다른 제품이며 그대로입니다.

이미 실행 중인 설치는 계속 동작하며, 다음의 이전 식별자도 예전처럼 동작합니다.

| <span class="sr-only">세부 정보</span> | 지금 | 계속 동작함 |
|---|---|---|
| 이미지 | `ghcr.io/hotloop-io/hotloop-relay` | `ghcr.io/hotloop-io/hotloop-edge-relay`는 `:stable`을 포함해 같은 이미지입니다 |
| Helm 차트 | `hotloop-relay` | `hotloop-edge-relay`도 계속 게시됩니다. 파드 셀렉터가 그대로 유지되도록 기존 릴리스는 그 차트로 업그레이드하세요. 새 설치는 `hotloop-relay`를 사용합니다 |
| 이미지 안의 바이너리 | `/relay` | `/edge-relay`는 같은 파일입니다 |
| 환경 | `HOTLOOP_RELAY_DEVICES_FILE`, `HOTLOOP_RELAY_PUSHED_FILE`, `HOTLOOP_RELAY_LISTEN_ADDR`, `HOTLOOP_RELAY_UPDATE_MODE` | 새 이름이 설정되지 않았을 때 `HOTLOOP_EDGE_RELAY_*`를 읽습니다. 둘 다 설정되면 새 이름이 우선합니다 |
| Quadlet | `deploy/quadlet/relay.container` | `edge-relay.container`는 계속 `edge-relay.service`를 설치하고 볼륨 `edge-relay-data`를 유지합니다. 두 유닛을 모두 설치하지 마세요 |
| App Store | 카드 "HotLoop Relay", 차트 `hotloop-relay`, 레이블 `HotLoop-Relay` | 차트 `hotloop-edge-relay`는 그 이름으로 설치된 앱을 계속 업그레이드합니다. 카드 제목은 HotLoop Relay입니다. 스토어가 아이콘을 찾도록 레이블은 `HotLoop-Edge-Relay`로 유지됩니다 |
| 구성 토픽 | `hotloop/edge-relay-config/<group>/<node>` | 변경 없음. 이미 배포된 Gateway와 relay는 이 토픽으로 통신합니다 |

Relay는 데이터베이스가 없는 박스에서 업링크 중단을 넘어 판독값을 계속 전달합니다. 4.6.0부터 단독으로 실행되는 두 번째 바이너리입니다. 데이터베이스, 웹 UI, 인증, 쓰기 경로가 없는, 폴링하고 전달하는 Sparkplug B 엣지 노드입니다. 엣지의 저가 박스나 소형 산업용 PC에서 실행됩니다. 거기서 읽은 모든 것을 실제 데이터베이스가 있는 완전한 Gateway로 전달합니다. 퍼블리셔는 4.5.0에서 추가된 Sparkplug B 것입니다.

4.5.0 노트는 엣지 퍼블리시가 완전한 Gateway 프로세스 안에서 켜는 기능이라고 했습니다. Relay를 "아직 단독 경량판이 아니다"라고 했는데, Relay가 바로 그 판입니다.

## Relay는 폴링하고 전달하는 데 필요한 것만 링크합니다

**다른 바이너리이며 의존성이 훨씬 적습니다.** 데이터베이스, 웹 UI, 인증, MCP 서버도 클라이언트도 없습니다. 자동화 엔진도 엔티티 레지스트리도 없습니다. 기능을 끄는 `HOTLOOP_RELAY_MODE` 스위치가 Gateway 안에 있는 것이 아닙니다. 테스트가 그것을 확인합니다. 공유 패키지를 통해 그 패키지가 하나라도 끼어들면 실패합니다.

**Relay는 읽고 전달할 뿐입니다.** UI를 제공하거나, 쓰기를 받거나, MCP 도구 호출에 답하려면 그 행위를 귀속시킬 누군가가 필요합니다. 이 바이너리는 일부러 그런 것을 갖지 않습니다. Relay는 아무것도 결정하지 않으며 사람에게 확인을 돌려주지도 않기 때문입니다.

**설정은 파일에서 오며, Relay에는 자체 설정 API가 없습니다.** 장치와 태그는 시작할 때 읽는 로컬 JSON 파일에서 옵니다. Gateway가 브로커로 푸시하는 파일에서도 올 수 있으며 즉시 적용됩니다([설정 푸시](#구성-푸시-480) 참조). Relay에서 새 설정을 기다리는 것은 없습니다. 들어오는 유일한 길은 이미 밖으로 연결해 둔 브로커 연결입니다.

## 구조

내부적으로 Relay는 Gateway의 실제 폴링 엔진을 재사용하며 다시 구현하지 않습니다. 워커, 재연결, 백오프, 폴링 루프 코드는 Gateway 안에서 운영에 쓰이던 그대로 여기서 동작합니다. 다른 것은 *설정과 이력이 어디로 가느냐*입니다. 이 바이너리는 저장하지 않고 전달하므로 이력 쓰기는 아무것도 하지 않습니다. Gateway라면 데이터베이스 테이블로 보낼 시스템 로그 호출은 구조화된 로그 줄이 됩니다.

폴링 뒤의 모든 것은 `HOTLOOP_EDGE_PUBLISH_ENABLED`를 설정했을 때 Gateway가 쓰는 것과 똑같은 코드입니다. 드라이버, 태그 버스, Sparkplug 퍼블리셔, 디스크의 전달 큐를 포함합니다. 그 퍼블리셔가 하는 일은 Edge publish 페이지를 참조하십시오. Birth, 시퀀스 번호, 중단 동안의 버퍼링, 재연결 때의 재생을 포함합니다. 여기서 그중 무엇도 바뀌지 않았습니다. 이 바이너리는 같은 `Offer()` 호출에 이르는 다른 길이기 때문입니다.

## 장치와 태그를 파일 하나에 기술하십시오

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

태그는 `noData`를 포함해 Gateway의 태그가 받는 모든 것을 받습니다. "측정 없음"을 뜻하는 원시 값(기록계의 0x8005 등)의 목록이며 각각에 이유가 붙습니다. 그러면 죽은 채널은 숫자가 아니라 Relay와 Sparkplug 스트림에서 불량으로 읽힙니다. [데이터 없음 값](/ko/iot/protocols/#데이터-없음-값)을 참조하십시오.

파일은 Gateway 자체의 API가 받는 것과 같은 `Device`와 `Tag` JSON 형태를 씁니다. 같은 규칙으로 검증하므로 장치에는 알려진 프로토콜이, 태그에는 존재하는 장치가 필요합니다. 파일 하나는 데이터베이스라면 잡았을 두 가지 실수를 저지를 수 있으므로 Relay는 둘 다 확인합니다. 두 번 선언된 장치 id와 선언된 적 없는 장치를 가리키는 태그입니다.

Gateway의 프로토콜 드라이버 스물한 개가 모두 컴파일되어 들어 있습니다.

- OPC UA, Modbus, MQTT/Sparkplug B, EtherNet/IP, S7comm, MTConnect, HTTP, BACnet/IP, CODESYS, SNMP.
- OPC UA PubSub, Box health, Shelly, IEC 61850, ONVIF, Bambu Lab, 텍스트와 시리얼 프로토콜, Firmata.
- UniFi Network, UniFi Protect, UniFi Access.

장치 파일 형식은 Gateway 자체의 것입니다.

### 디스커버리 (4.18.10)

Relay는 Gateway처럼 스스로 알리는 장치를 찾아 MQTT 브로커를 수신할 수 있습니다([MQTT 디스커버리](/ko/iot/mqtt-discovery/) 참조). 들리는 것을 읽어 전달하므로 장치 파일에 브로커를 지정하십시오.

```json
{
  "devices": [],
  "tags": [],
  "discovery": [
    {
      "id": "yard",
      "broker": "10.0.0.5:1883",
      "username": "hotloop",
      "password": "...",
      "prefix": "homeassistant",
      "listenOnly": true,
      "tasmota": true,
      "shelly": true
    }
  ]
}
```

`id`는 소문자, 숫자, `-`로 이루어진 1자에서 63자이며 `embedded`는 안 됩니다. `broker`, `username`, `password`, `useTls`, `insecureSkipVerify`는 Gateway의 설정, MQTT에서 받는 값과 같고 같은 코드로 검증됩니다. `prefix`의 기본값은 `homeassistant`이며 `tasmota`와 `shelly`는 기본적으로 켜져 있습니다. 브로커를 지정하지 않은 파일은 Relay의 동작을 전혀 바꾸지 않습니다.

Relay가 들은 것은 Gateway가 실행하는 코드에 의해 장치와 태그가 됩니다. 그 코드는 `homeassistant/` 형식, Tasmota 고유의 형식, Shelly의 상태를 읽습니다. 그것들은 다른 것처럼 폴링되어 Sparkplug로 전달됩니다. 장치의 id는 브로커의 id와 장치가 밝히는 신원에서 나옵니다. 매번 같으므로(`disc-<identity>-<hash>`) 재시작한 Relay도 메트릭에 같은 이름을 붙입니다. 장치는 알린 뒤 몇 초 만에 나타납니다. 철회된 것은 Rebirth로 노드의 Birth에서 빠집니다. 어느 쪽도 Sparkplug 세션이나 전달 큐를 희생하지 않습니다. 브로커를 더하거나 빼는 푸시 파일도 즉시 적용됩니다.

**발견한 것은 무장할 수 없으며, 그 이유는 어떤 검사가 아닙니다.** 디스커버리가 만드는 모든 태그는 Gateway에서처럼 읽기 전용입니다. 만들어지는 모든 장치는 수락되지 않은 상태입니다. Relay에서는 누구도 장치를 수락할 수 없기 때문입니다. Relay에는 쓰기 경로가 아예 없습니다. 발견한 포인트나 어떤 포인트에 대한 명령이든 장치에 닿기 전에 거부됩니다. 테스트는 쓰기를 허용한 Relay에 발견한 펌프를 전환하라고 요청합니다. 그다음 펌프의 명령 토픽이 조용했는지 확인합니다.

명령할 수 있는 장치는 반대 방향으로 Relay에 닿습니다. Gateway에서 수락하고, 다룰 포인트를 무장하고, 파일을 푸시합니다. 두 장치는 신원과 브로커 id 또는 주소가 같으면 같은 하나로 칩니다. 파일에 그중 하나가 있으면 그쪽 사본이 우선합니다. Relay는 발견한 사본을 만들지 않으므로 하나의 장치가 두 번 전달되는 일은 없습니다.

`listenOnly`는 기본으로 켜져 있으므로 Relay는 그 브로커에 아무것도 발행하지 않습니다.

- 발행자가 다시 자기소개하게 만드는 Birth 메시지는 없습니다.
- Shelly `status_update`는 없습니다.
- Tasmota 전력 조회는 없습니다.

바뀔 때만 말하는 장치는 말할 때까지 알 수 없음으로 읽힙니다. `listenOnly`를 끄면 Relay가 보내는 것은 그것들뿐이며 DISCOVERY.md가 이름을 댄 토픽으로 갑니다.

Relay는 들은 것에 대해 아무것도 보관하지 않습니다. `homeassistant/`와 Tasmota 설정은 브로커에 보존되어 있으므로 시작하면 돌아옵니다. Shelly는 무언가 바뀔 때마다 상태를 알립니다. Relay가 시작된 뒤로 조용한 것은 말할 때 나타납니다. 이것과, 수락한 장치를 기억할 데이터베이스가 없다는 점이 Gateway와의 차이입니다.

브로커마다 `/status`는 `discovery` 아래에 수신 중이며 연결되었는지를 알립니다. 수신, 폐기, 거부한 메시지 수, 그 문제, 만들어진 장치와 태그도 알립니다. 브로커의 위치와 문제가 있던 토픽은 보고서에서 뺍니다.

### 장치 파일의 자격 증명 (4.15.0)

Relay의 OPC UA 드라이버는 Gateway의 것입니다. 장치는 `config` 블록에 OPC UA의 `username`과 `password`를 담을 수 있습니다. 다른 프로토콜의 장치도 마찬가지입니다. MQTT와 HTTP 비밀번호, HTTP 헤더, 주소 안의 자격 증명이 있습니다. 보안 옵션은 [네이티브 드라이버](/ko/iot/protocols/#opc-ua-보안과-자격-증명)에 있습니다. 자격 증명은 장치 파일에 평문으로 있으며 Relay에는 그것을 숨겨 줄 API가 없습니다. 4.15.1에서 Gateway에 추가된 API 가림은 Relay에 적용되지 않습니다([인증과 사용자](/ko/iot/authentication/#자격-증명이-여전히-평문인-곳) 참조). 그래서 파일이 어디에 있는지가 중요합니다.

- **Helm 차트에서는 `devicesSecret`을 쓰십시오.** 차트는 값에서 장치와 태그를 ConfigMap으로 렌더링합니다. 네임스페이스의 ConfigMap을 읽을 수 있는 사람은 누구나 읽을 수 있고, Helm은 릴리스 기록에 사본을 보관합니다. 자격 증명이 있는 장치에는 장치 파일 전체를 키 `devices.json`으로 Secret에 넣으십시오. 그 Secret의 이름을 `devicesSecret`에 지정하면 ConfigMap 대신 마운트되며 ConfigMap은 만들어지지 않습니다.
- **푸시한 장치 파일에도 들어 있습니다.** `POST /api/fleet/{id}/config`로 푸시한 파일은 보존되어 MQTT 토픽으로 발행됩니다. 브로커는 TLS를 쓰고 `hotloop/edge-relay-config/#`를 읽을 수 있는 사람을 제한해야 합니다. 그렇지 않으면 구독할 수 있는 누구나 그 안의 모든 자격 증명을 읽을 수 있습니다. Relay는 푸시된 파일을 데이터 볼륨에 모드 `0600`으로 씁니다. 차트와 Quadlet 유닛에서는 `/data/pushed-devices.json`입니다. 그래서 Secret이 아니라 PVC에도 있습니다.
- **보안이 걸린 OPC UA 장치는 인증서와 신뢰 저장소를 유지합니다.** 그것들은 `/data/opcua-client-pki`(`HOTLOOP_OPCUA_CLIENT_PKI_DIR`) 아래, 전달 큐와 같은 영속 볼륨에 있습니다. 차트의 영속성이 꺼져 있으면 emptyDir이므로 새 파드마다 새 인증서가 만들어집니다. 보안이 걸린 모든 서버가 그것을 다시 신뢰해야 합니다(아래 "영속 볼륨 없이 실행하기" 참조). 보안이 없는 채널의 익명 장치는 상관없습니다. 서버의 인증서는 Gateway에서처럼 `rejected/`에서 `trusted/`로 옮겨 수락합니다. Relay의 볼륨에서 하십시오.

## 원격 명령 (4.7.0)

Relay는 세 가지 Sparkplug NCMD 명령을 받습니다. 셋 모두 이미 밖으로 연결해 둔 연결로 도착하므로 들어오는 연결이 필요 없습니다.

- **재시작**(`Node Control/Reboot`)은 4.7.0부터 있습니다. Relay는 자체의 정상적인 NDEATH를 발행하고 종료합니다. 감독자가 다시 올립니다. Quadlet 유닛의 `Restart=always`나 Deployment의 기본 `restartPolicy: Always`입니다.

- **업데이트**(`Node Control/Update`)는 Relay가 보류 중인 이미지 업데이트를 운영자가 승인하는 것입니다. 업데이트를 보류하도록 설정된 Relay에 작용합니다. [Relay 업데이트](#relay-업데이트)를 참조하십시오.

이것들을 보낼 수 있는 사람을 Relay 자신의 쪽에서 정하는 것은 아무것도 없습니다. 이것들을 보내는 Gateway 쪽 플릿 관리자는 Fleet management 페이지를 참조하십시오. 실제 승인 경계인 브로커 ACL 요건도 거기에 있습니다.

## Relay 업데이트

Gateway는 Relay를 업데이트하지 않습니다. 박스로 들어가는 길이 없기 때문입니다. Relay는 자기 컨테이너를 교체할 수 없습니다. 그래서 "원격 업데이트"는 두 가지 설치 방식에서 다른 뜻입니다. 이 페이지는 어느 쪽인지 밝힙니다. 플랫폼이 지킬 수 없는 약속은 약속이 없는 것보다 나쁘기 때문입니다.

**모든 HotLoop 박스는 한 가지 규칙을 따릅니다. `:stable`을 따르고 고정하지 않습니다.** `4.17.0`에 고정된 Relay는 누군가 설치한 그날만큼 오래된 것입니다. 플랜트 현장에 돌아가 올려 줄 것을 아무도 기억하지 못합니다. 그래서 Relay가 따르는 이미지는 `ghcr.io/hotloop-io/hotloop-relay:stable`이며 모든 릴리스가 그 태그를 움직입니다. 다른 것은 누가 Relay를 거기로 재시작하느냐입니다.

### 저가 박스나 소형 산업용 PC의 Quadlet: 스스로 업데이트합니다

[`deploy/quadlet`](/ko/install/quadlet/)의 유닛은 `:stable`을 따르며 Podman의 자동 업데이트가 찾는 레이블을 갖고 있습니다. 장비마다 한 번 타이머를 켜십시오.

```sh
sudo systemctl enable --now podman-auto-update.timer
```

타이머가 동작하면 Podman은 `:stable`을 받습니다. 다이제스트가 바뀌었으면 새 이미지로 유닛을 다시 시작합니다. 세 가지 덕분에 그대로 두어도 안전하며, 셋 모두 실제로 실행해 확인했습니다.

- **돌아올 수 없는 Relay는 되돌려집니다.** 유닛에는 헬스체크가 있습니다(`/relay --healthcheck`이며, 이미지에 그것을 실행할 셸도 curl도 없기 때문입니다). 그것이 통과할 때까지 systemd에 아직 올라오지 않았다고 알립니다. 새 이미지가 끝내 통과하지 못하면 Podman은 이전 이미지를 `:stable` 아래로 되돌리고 그것을 시작합니다. 시작할 수 없는 릴리스가 박스 하나에 치르게 하는 것은 몇 분이며 Relay는 멈춘 채로 있지 않습니다. Podman 4.9(Ubuntu 24.04)에서는 `Notify=healthy`만으로는 이것이 동작하지 않습니다. Podman은 그것을 그냥 `true`로 읽고 컨테이너가 시작되는 순간 Relay가 올라왔다고 봅니다. 그러고는 Relay가 죽어 있는데도 업데이트를 성공으로 보고합니다. 그래서 유닛은 `--sdnotify=healthy`를 명시적으로 설정합니다.
- **Gateway는 모든 업데이트를 봅니다.** Relay는 버전과 이미지의 다이제스트를 모든 Birth에 담습니다. Gateway의 플릿 목록은 Relay마다 그 둘을 보여 줍니다. 하나가 바뀌면 시스템 로그에 한 줄을 씁니다. 그 줄에는 이전 값, 지금 값, 두 다이제스트가 들어 있습니다. 그것이 감사 기록이며, 박스 위의 운영자를 포함해 어떤 원인의 업데이트든 다룹니다.
- **업데이트는 데이터를 건드리지 않습니다.** 전달 큐와 푸시된 장치 파일은 데이터 볼륨에 있으며 새 이미지는 그것을 건드리지 않습니다. 비용은 Relay가 재시작하는 동안의 폴링이며 길어야 몇 초입니다.

Relay가 보고하는 다이제스트는 그 박스에서 `podman image inspect --format '{{.Digest}}'`가 출력하는 것입니다. 자동 업데이트는 그 다이제스트를 따릅니다. Podman은 하나의 이미지를 둘 이상의 다이제스트로 알 수 있으며 `RepoDigests` 아래에 나열합니다. 레지스트리가 Podman이 다루는 것과 다른 매니페스트 형식으로 저장할 때 그렇습니다. 모든 Relay에서 같은 방식으로 다이제스트를 비교하고, 레지스트리의 헤더와 비교하지 마십시오.

### Quadlet, 운영자가 승인할 때까지 업데이트 보류(선택 사항)

언제 할지를 사람이 정하고 싶은 사이트도 있습니다. 교대 중에 깜빡일 수 없는 라인의 Relay 같은 경우입니다. 그 선택이 `relay-hold.conf`라는 systemd 드롭인이며, 결코 기본값이 아닙니다. 이것을 쓰면 Relay는 `"updateMode": "approve"`를 보고하고 타이머는 꺼집니다. 관리자가 Gateway에서 `POST /api/fleet/{id}/update`를 보낼 때까지 아무것도 업데이트되지 않습니다. 그러면 Relay는 상태 75로 종료하고 systemd가 가진 이미지로 다시 시작합니다. 별도의 작업이 정상이 되기를 기다렸다가 `podman auto-update`를 실행합니다. 새 이미지가 있으면 같은 롤백과 함께 가져옵니다. 없으면 Relay는 공연히 깜빡인 것입니다. 실제 업데이트로 확인했습니다. Relay가 손대지 않은 채 실행되는 동안 30초 보류했다가 승인으로 받아들였습니다.

보류에는 알아 둘 비용이 두 가지 있습니다.

- 타이머는 머신 전체에서 꺼야 합니다. Podman의 자동 업데이트는 라벨이 붙은 모든 컨테이너에 작용하며 하나를 건너뛰라고 할 수 없습니다. 다른 용도로 그것을 돌려야 하는 박스는 이 Relay를 보류할 수 없습니다.
- Gateway는 각 Relay가 지금 실행하는 것을 나열합니다. 승인하기 전에 플릿 목록을 `:stable`이 무엇인지와 비교하십시오. 승인에는 이미지가 실리지 않습니다. Relay는 자기 유닛이 따르는 것으로 업데이트하라는 말만 들을 수 있기 때문입니다.

### Helm: `helm upgrade`를 직접 실행합니다

파드는 스스로 교체할 수 없고 Deployment는 Helm이 바꿉니다. 그래서 차트에는 원격 업데이트가 없습니다. 차트의 `image.tag` 기본값은 릴리스인 `appVersion`이므로,

```sh
helm repo update
helm upgrade relay hotloop/hotloop-relay --reuse-values
```

이것이 파드를 새 릴리스로 넘깁니다. 차트의 전략은 새 파드를 시작하기 전에 옛 파드를 멈춥니다(`maxSurge: 0`). 전달 큐는 한 볼륨에 있는 단일 작성자 파일이므로 새 파드가 시작하는 동안 틈이 생깁니다. Gateway는 Relay의 다음 Birth에서 새 버전을 보고 변경을 로그에 남깁니다. Helm에서는 Relay가 버전을 보고하지만 이미지 다이제스트는 보고하지 않습니다. 컨테이너는 자기 다이제스트를 볼 수 없고 Kubernetes도 그것을 내려주지 않기 때문입니다. `Node Control/Update`는 여기서 아무것도 하지 않으며 Relay는 로그에 그렇게 씁니다. Helm이 곧 승인이기 때문입니다.

### Relay가 Gateway에 맡기는 것과 그 이유

- **서명된 이미지와 다이제스트 허용 목록.** Gateway는 들어갈 길이 없는 박스에서 어느 쪽도 강제할 수 없습니다. Relay가 스스로에게 하는 검사는 침해된 Relay가 건너뛰는 것입니다. Podman은 받을 때 서명을 검증하며(`policy.json`) 그것이 통하는 자리입니다. 그 정책은 직접 설정하며, `:stable`은 다른 태그처럼 신뢰됩니다.
- **단계적 롤아웃.** 박스의 모든 Relay는 자기 타이머로 같은 태그를 따릅니다. 그래서 플릿은 물결이 아니라 타이머의 분산 안에서 업데이트됩니다. 나쁜 릴리스를 제한하는 것은 위의 롤백입니다. 의도적으로 단계를 두려면 기다려야 할 사이트를 보류 드롭인으로 보류하고 원하는 순서로 승인하십시오.

## 구성 푸시 (4.8.0)

새 장치 파일은 별도의, Sparkplug가 아닌, 보존되는 평범한 MQTT 토픽으로 푸시할 수 있습니다. Gateway 쪽은 Fleet management 페이지의 "설정 푸시"를 참조하십시오. 4.17까지 푸시는 파일을 준비만 했고, Relay는 재시작할 때까지 옛 목록을 계속 폴링했습니다. 그래서 Relay가 폴링하는 것의 모든 변경이 Relay의 재시작이 되었습니다. 재시작은 브로커 세션과 보유한 모든 장치 세션을 치르게 했습니다. 이런 박스는 몇 달씩 손대지 않고 있어야 합니다. 이제는 푸시가 도착하는 순간 적용됩니다.

- **이 Relay가 실행 중일 때 푸시됨:** 바이트는 시작할 때 `LoadDeviceFile`이 적용하는 것과 같은 규칙으로 검증됩니다. `HOTLOOP_RELAY_PUSHED_FILE`에 저장되고, 그것이 설정되지 않았으면 `HOTLOOP_RELAY_DEVICES_FILE`에 덮어쓰며(아래 참조) 즉시 적용됩니다. Relay는 먼저 저장합니다. 실행되었지만 저장되지 않은 목록은 다음 부팅에서 조용히 되돌아가기 때문입니다.
- **나쁜 푸시는 거부되고 옛 목록은 계속 실행됩니다.** 파싱되지 않거나, 검증되지 않거나, 저장할 수 없는 푸시는 아무것도 바꾸지 않습니다. 실행 중인 장치도 디스크의 파일도 그대로입니다. 무효란 중복 장치, 아무도 선언하지 않은 장치의 태그, 알 수 없는 프로토콜을 말합니다. 로그가 이유를 알립니다. `/status`의 `config.rejected`도 마찬가지이며 Gateway의 플릿 화면이 거기서 가져갑니다.
- **Relay가 오프라인일 때 푸시됨:** 다음 부팅까지는 받을 것이 없습니다. 그 부팅에서 Relay는 보존된 푸시를 몇 초 기다렸다가 로컬 장치 파일을 불러옵니다. 도착하면 곧바로 그것으로 부팅합니다. 그 몇 초 뒤에 나타난 푸시는 다른 것처럼 즉시 적용됩니다.
- **브로커는 재연결할 때마다 보존된 푸시를 돌려줍니다.** Relay는 실행 중인 파일을 sha256으로 알고 있으므로, 같은 바이트가 다시 도착해도 아무것도 바뀌지 않습니다.

### 즉시 적용이 유지하는 것과 바꾸는 것

Relay는 실행 중인 파일과 새 파일 사이에서 무엇이 바뀌었는지 장치별로 알아냅니다. 그것만 건드립니다.

- **바뀌지 않은 장치는 세션을 유지합니다.** PLC로의 같은 TCP 연결과 같은 OPC UA 구독을 유지합니다. 판독값에 틈이 없습니다.
- **바뀐 장치**(주소, 프로토콜, 폴링 간격, 타임아웃, config 블록 또는 태그)는 새 정의로 다시 연결됩니다.
- **새 장치**는 연결되어 폴링을 시작합니다.
- **제거된 장치**(또는 `"enabled": false`가 된 장치)는 연결이 끊어집니다.
- **Sparkplug 세션은 연결된 채로 있습니다.** NDEATH도 재연결도 없고 bdSeq도 같으며 전달 큐는 건드리지 않습니다. 브로커 중단 중의 다시 불러오기도 버퍼에 쌓인 모든 판독값을 큐에 남깁니다. 브로커가 돌아오면 다시 불러오기가 없었을 때와 똑같이 빠져나갑니다.

네트워크에서 Relay는 하나의 Sparkplug B 엣지 노드이며 모든 태그는 `device/tag`라는 이름의 노드 메트릭입니다. 바뀌는 것은 노드의 메트릭 집합입니다. Sparkplug는 노드에 그것을 바꾸는 방법을 정확히 하나 줍니다. 직전 것을 통째로 대체하는 새 NBIRTH입니다. 그래서 다음과 같습니다.

- **사라진 메트릭**은 제거된 장치, 또는 제거되거나 비활성화된 태그입니다. NDATA에 null로 한 번 더 보내집니다. 그다음 노드는 그것들 없이 Rebirth하며, 같은 세션, 같은 bdSeq, seq는 0으로 돌아갑니다. `Node Control/Rebirth`가 받는 것과 같은 Rebirth입니다. 호스트는 새 Birth가 뺀 메트릭의 마지막 값을 보관해도 됩니다. Gateway 자체의 Sparkplug 호스트가 바로 그렇게 하므로 null이 있습니다. 이것 덕분에 Relay에서 뗀 밸브가 마지막 양호한 판독값으로 영원히 멀쩡해 보이는 일은 없습니다.
- **새 메트릭**은 부팅할 때의 모든 메트릭처럼 그 장치의 첫 폴링에서 Birth에 들어갑니다. Birth는 뒷받침하는 판독값이 없는 메트릭을 결코 이름 짓지 않습니다.
- **전달 큐에 남은, 제거된 태그의 판독값**은 큐가 비워질 때 버려집니다. 로그 한 줄이 그 수를 알립니다. 노드의 Birth에는 더 이상 그 메트릭이 없습니다. Sparkplug에는 Birth가 싣지 않은 메트릭의 판독값을 보내는 정당한 방법이 없습니다. 보내면 어떤 호스트도 들은 적 없는 별칭이 됩니다.

로컬 장치 파일을 손으로 편집하는 것은 여전히 재시작이 필요합니다. Relay는 부팅할 때와 푸시가 해제될 때 그것을 읽으며 감시하지 않습니다. 차트에서는 `devices`를 바꾸는 `helm upgrade`가 어차피 그렇게 합니다.

### 푸시된 파일의 위치와 우선하는 파일

지원되는 두 설치 모두 로컬 장치 파일을 읽기 전용으로 마운트합니다. 차트는 ConfigMap(또는 Secret)에서, Quadlet 유닛은 `:ro` 바인드로 마운트합니다. 둘 다 읽기 전용 루트 파일 시스템에서도 실행됩니다. 4.16.0까지 Relay는 그 파일 바로 옆에 푸시를 썼습니다. 어느 설치에서든 모든 푸시가 다음 오류로 죽는다는 뜻이었습니다.

```
a pushed config was rejected; keeping the current one and continuing to run
error="write /etc/relay/devices.json.tmp: open /etc/relay/devices.json.tmp: read-only file system"
```

그리고 Gateway는 `config pushed`라고 했고 재시작도 통과했는데 Relay는 옛 목록을 계속 폴링했습니다. 수정은 푸시에 전용 자리를 줍니다.

- **`HOTLOOP_RELAY_PUSHED_FILE`**은 푸시가 쓰이는 곳입니다. 차트는 PVC의 `/data/pushed-devices.json`으로 설정합니다(values.yaml의 `pushedDevicesFile`). Quadlet 유닛은 이름 있는 데이터 볼륨에 같은 경로를 설정합니다. 둘 다 컨테이너보다 오래가며 PVC는 재스케줄보다 오래가는데, 의도한 것입니다. emptyDir도 쓸 수 있지만 파드가 옮겨지는 순간 사라집니다. 노드 드레인 뒤에 조용히 옛 장치 목록으로 돌아가는 Relay도 같은 버그를 가진 것입니다. 단계가 더 필요할 뿐입니다.
- **푸시된 파일이 우선합니다.** 부팅할 때 Relay는 푸시된 파일이 있으면 그것을, 없으면 로컬 파일을 불러옵니다. 그것은 재시작 뒤에도, 재스케줄 뒤에도 유지됩니다. 브로커가 보존된 푸시를 잃은 뒤에도(영속성 없는 Mosquitto 재시작) 유지됩니다. `devices`나 `tags`를 바꾸는 `helm upgrade` 뒤에도 유지됩니다. 푸시는 더 새롭고 의도적인 변경입니다. 브로커는 어차피 다음 부팅에서 보존된 사본을 곧바로 돌려줍니다. 로컬 파일을 우선시켜도 한 번의 재시작 동안만 갑니다. 로그의 첫 줄들이 어느 파일로 부팅했는지 알립니다. 푸시는 `booting from the pushed device file; the local one is ignored until the push is cleared`로 읽힙니다.
- **로컬 파일로 돌아가기**(차트의 `devices`, Quadlet에서는 `/etc/relay/devices.json`)는 Gateway에서 `DELETE /api/fleet/{id}/config`입니다. 삭제는 브로커의 보존된 푸시를 해제하므로 이후의 부팅이 그것을 적용하지 않습니다. 그때 연결되어 있는 Relay는 로컬 파일을 불러오고 푸시된 파일을 삭제합니다. `the config push was cleared; the local device file takes over`를 로그에 남깁니다. 푸시가 적용되는 방식대로 로컬 파일을 즉시 적용합니다. 로컬 파일이 불러와지지 않으면 Relay는 푸시된 파일을 계속 실행하고 디스크에도 둡니다. 로그와 `/status`가 그렇게 알립니다. 먼저 삭제하면 다음 재시작에서 망가진 파일로 부팅하는 Relay가 남습니다. 로컬 파일을 고치고 삭제를 다시 보내십시오. Relay가 **온라인**일 때 하십시오. 해제는 보존되지 않기 때문입니다. 그때 오프라인이었던 Relay는 그것을 듣지 못하고 푸시된 파일을 유지합니다. 올린 뒤 삭제를 다시 보내십시오. 반복해도 안전합니다.
- 존재하지만 불러와지지 않는 푸시된 파일은 오류로 기록됩니다. 디스크 결함이나 더 엄격한 규칙을 가진 이후 릴리스에서 일어납니다. Relay는 로컬 파일로 부팅하고 계속 올라와 있습니다.
- `HOTLOOP_RELAY_PUSHED_FILE`이 설정되지 않으면 푸시는 `HOTLOOP_RELAY_DEVICES_FILE` 자체를 덮어씁니다. 4.8.0의 동작입니다. 쓰기 가능한 장치 파일이 있는 맨 바이너리에만 맞습니다. 그 경우 해제가 버릴 별도의 사본이 없습니다.

푸시가 "안 먹혔다"면 무엇보다 먼저 Relay의 로그를 보십시오. 어느 파일로 부팅했는지, 또는 푸시가 왜 거부되었는지 적혀 있습니다.

## HTTP로 Relay의 상태 읽기

Relay는 두 엔드포인트에 답하며, 둘 다 인증이 없고 읽기 전용입니다.

- `GET /healthz`는 프로세스가 떠 있다는 것만 알립니다. 장치가 끊긴 것은 이 프로세스가 건강하지 않다는 뜻이 아닙니다.
- `GET /status`는 Relay가 하는 일의 스냅샷입니다. 모니터링 화면이며 Gateway의 Glass 화면을 줄인 사본이 아닙니다. 태그 값, 장치 주소, 설정은 싣지 않습니다.

`/status` 스냅샷은 다음을 알려 줍니다.

- 연결 상태별 장치 수, 태그 수, 전달 큐의 깊이, 컴파일된 프로토콜 목록.
- `uplink`. 브로커가 연결되었는지, 재생이 실행 중인지 알립니다. 전달 큐가 무엇을 담고 있고 디스크에서 얼마나 무거우며 상한에서 얼마나 버렸는지도 알립니다. Edge publish 페이지의 "업링크가 끊겼을 때"를 참조하십시오.
- `version`, `imageDigest`, `updateMode`. 어떤 빌드인지, 업데이트를 보류하는지 알립니다.
- `config`. 어느 장치 파일이 실행 중인지 알립니다. `source`(`local` 또는 `pushed`), `path`, 그 sha256 `digest`, `appliedAt`, `rejected`입니다. `rejected`는 Relay가 마지막으로 거부한 파일과 이유이며, 그 뒤의 푸시가 적용될 때까지 남습니다.
- `discovery`. 파일이 브로커를 지정할 때입니다. 각각이 어떤 상태인지, 몇 개의 장치를 찾았는지 알립니다([디스커버리](#디스커버리-41810) 참조).

`/status`는 파일이 아니라 다이제스트를 보고하므로 Gateway가 푸시한 것과 맞춰 볼 수 있습니다. 파일의 주소와 자격 증명은 인증 없는 포트로 나가지 않습니다.

어느 엔드포인트도 앞에 인증이 없습니다. Relay에는 사용자 데이터베이스도, 세션 저장소도, 그것을 만들 신원 시스템도 없습니다. 민감한 것을 전혀 드러내지 않는 두 엔드포인트에 공유 토큰 하나를 두는 것은 보안이 아니라 연극입니다. Relay는 장치 자체가 놓인 네트워크 경계 뒤에서 실행하십시오. Gateway 자체의 `auth.insecure` 모드도 신뢰하는 프록시 뒤의 배포에 대해 같은 기대를 기록합니다.

## 구성

| 변수 | 기본값 | <span class="sr-only">세부 정보</span> |
|---|---|---|
| `HOTLOOP_RELAY_DEVICES_FILE` | 해당 없음 | 필수입니다. 위 장치 파일의 경로 |
| `HOTLOOP_RELAY_PUSHED_FILE` | 설정 안 함 | 푸시된 장치 파일이 보관되는 위치이며, 존재하는 동안은 위의 파일보다 우선합니다. 쓰기가 가능하고 영속적이어야 합니다. 차트와 Quadlet 유닛은 `/data/pushed-devices.json`을 사용합니다. [푸시된 파일의 위치](#푸시된-파일의-위치와-우선하는-파일) 참조 |
| `HOTLOOP_RELAY_LISTEN_ADDR` | `:8081` | `/healthz`와 `/status` 서버 |
| `HOTLOOP_RELAY_UPDATE_MODE` | `auto` | `auto`는 업데이트를 감독자에게 맡기고 Gateway의 승인을 무시합니다. `approve`는 승인이 올 때까지 업데이트를 보류합니다. [Relay 업데이트](#relay-업데이트) 참조 |
| `HOTLOOP_IMAGE_DIGEST` | 설정 안 함 | 이 Relay가 실행되는 이미지의 다이제스트이며, 감독자가 아는 값입니다. Quadlet 유닛이 매번 시작하기 전에 설정합니다. `/status`와 모든 Birth에 보고되며, 비어 있어도 괜찮습니다 |
| `HOTLOOP_LOG_LEVEL` | `info` | |
| `HOTLOOP_POLL_INTERVAL` | `5s` | 기본 폴링 간격. 장치 자체의 `pollIntervalMs`가 우선합니다 |
| `HOTLOOP_MIN_POLL_INTERVAL` | `100ms` | 장치 자체의 설정과 관계없이 모든 장치에 적용되는 하한 |
| `HOTLOOP_POLL_TIMEOUT` | `10s` | 기본 폴링별 타임아웃. 장치 자체의 `timeoutMs`가 우선합니다 |
| `HOTLOOP_MAX_CONCURRENT_POLLS` | `32` | 동시에 폴링 중일 수 있는 장치 |
| `HOTLOOP_RECONNECT_MIN` / `HOTLOOP_RECONNECT_MAX` | `1s` / `60s` | 재연결 시도 사이의 백오프 한계이며 지터가 적용됩니다 |
| `HOTLOOP_RING_SIZE` | `120` | `/status` 인근 진단용으로 태그별로 보관하는 샘플 수 |
| `HOTLOOP_OPCUA_CLIENT_PKI_DIR` | `/data/opcua-client-pki` | OPC UA 드라이버의 인증서와 `trusted/`, `rejected/` 저장소입니다. 장치 자체의 `pkiDir`이 우선합니다. 보안이 적용된 OPC UA 장치만 사용합니다 |

변수 이름과 기본값은 Gateway 자체의 `RuntimeConfig`와 같습니다. 같은 설정을 Helm 값으로 나타낸 것은 k3s와 Helm 페이지의 "Polling" 절을 참조하십시오. 두 바이너리는 같은 `config.LoadRuntimeConfig()` 함수로 이 설정을 불러오므로 어긋날 수 있는 두 사본이 없습니다.

Edge publish 페이지가 기록한 모든 `HOTLOOP_EDGE_PUBLISH_*` 변수도 적용되지만 한 가지 차이가 있습니다. `HOTLOOP_EDGE_PUBLISH_ENABLED`는 무시되고 전달은 항상 켜져 있습니다. 읽은 것을 발행하는 것이 이 바이너리의 존재 이유 전부이기 때문입니다. Gateway처럼 옵트인 기능이 아닙니다.

## 실행 대상

HotLoop는 실제 장비와 실제 서버를 대상으로 실행했으며, 2026-11-17에는 실제 장비에서도 실행했습니다.

## Helm 또는 Quadlet으로 배포하기

지원되는 경로는 두 가지이며 둘 다 컨테이너입니다. Relay를 시작하고, 시작한 셸이 사라진 뒤에도 계속 실행합니다.

- **`charts/hotloop-relay`**는 k3s Helm 차트이며 Gateway 자체의 차트(`charts/hotloop`)와 별개입니다. Relay는 정말로 다른 산출물입니다. 전달 대상 Gateway와는 다른 더 작은 클러스터에서 실행되는 경우가 많습니다. 장치와 태그를 `values.yaml`에 선언하면 차트가 그것들을 ConfigMap으로 렌더링합니다. 전달 큐는 작은 PVC에 있습니다(끄기 전에 아래 "영속 볼륨 없이 실행하기"를 참조하십시오).
- **`deploy/quadlet`**은 Podman Quadlet 유닛입니다. k3s 클러스터 밖의 저가 박스나 소형 산업용 PC를 위한 것입니다. Quadlet은 컨테이너를 부팅 때 시작하고, 실패하면 다시 시작하고, journald에 기록하는 진짜 systemd 서비스로 만듭니다. 설치 단계는 그 디렉터리 자체의 README를 참조하십시오.

둘 다 같은 이미지와 위에 문서화된 같은 환경 변수를 사용합니다.

모든 릴리스는 4.16.0부터 둘 다 게시합니다. 이미지는 `ghcr.io/hotloop-io/hotloop-relay`입니다.

- 태그: 릴리스 버전, 그리고 `major.minor`, `major`, `latest`, `stable`. Quadlet 유닛은 `stable`을 따릅니다([Relay 업데이트](#relay-업데이트) 참조).
- 아키텍처: amd64와 arm64, 그리고 4.17.0 다음 첫 릴리스부터 32비트 arm(arm/v7). 32비트 OS 설치가 바로 Relay가 놓이는 박스입니다.

차트는 Gateway의 것과 같은 Helm 저장소에 있습니다.

```sh
helm repo add hotloop https://hotloop.io/hotloop/
helm install relay hotloop/hotloop-relay \
  --namespace hotloop --create-namespace \
  --set edgePublish.broker=tcp://gateway.example.local:1883 \
  --set edgePublish.group=Plant1
```

### 영속 볼륨 없이 실행하기

`persistence.enabled=false`로 하면 PVC 없이 실행되는 Relay가 됩니다. 4.16.0에서는 실행조차 되지 않았습니다. `/data`에 아무것도 마운트되지 않았고 루트는 읽기 전용입니다. Relay는 부팅할 때 `open forward queue at /data/forward.db: no such file or directory`로 죽었습니다. 이제 `/data`는 `persistence.size`를 상한으로 하는 emptyDir이며 Relay가 쓰는 모든 것이 거기에 놓입니다.

emptyDir은 파드가 사는 동안만 유지됩니다. 같은 파드 안의 컨테이너 재시작은 유지하고 새 파드는 유지하지 못합니다. 새 파드는 노드 드레인, 노드 고장, 축출, `kubectl delete pod`에서 생깁니다. Deployment를 교체하는 모든 `helm upgrade`에서도 생깁니다. 그때마다 다음을 잃습니다.

- **전달 큐.** 브로커가 끊겨 있는 동안 버퍼링된 모든 읽기값이 사라지며, Gateway 쪽에서는 아무도 빠진 것을 알지 못합니다.
- **푸시된 장치 파일.** Relay는 불평 없이 다시 차트의 `devices`로 부팅합니다. 그것은 Gateway가 다시 푸시하거나 브로커가 보존된 푸시를 재생할 때까지 이어집니다. 그것이 바로 PVC가 막으려고 있는 실패이며, 끄면 그 실패로 되돌아갑니다.
- **OPC UA 클라이언트 인증서와 신뢰 저장소.** 보안이 적용된 모든 서버가 새 인증서를 신뢰해야 하며, 운영자는 모든 서버의 인증서를 다시 승인해야 합니다.

무제한 큐(`queueMaxBytes: 0`, 기본값은 64 MiB)는 충분히 긴 중단에서 상한을 채웁니다. 그러면 파드가 축출되고 셋을 한꺼번에 잃습니다. 그래도 노드의 디스크를 그 위의 모든 것 아래에서 채우는 것보다는 낫습니다. 영속성이 꺼져 있으면 설치 안내가 경고를 출력합니다. 시험에는 맞습니다. 판독값이 중요한 Relay에는 PVC를 주십시오.

### EmberNET App Store에서

스토어는 Relay를 노드마다 하나씩 HotLoop Relay로 나열합니다. 스토어 배포는 차트에 세 가지를 건넵니다. 표시 이름(릴리스 이름), 노드 셀렉터, 테넌트 라벨입니다. 스토어에는 그 밖의 것을 묻는 양식이 없습니다. Relay는 브로커와 Sparkplug 그룹 없이는 실행될 수 없습니다. 그래서 Relay의 스토어 배포는 렌더링에서 멈춥니다. helm-install 작업 로그의 오류가 없는 것을 이름 대고 고칠 정확한 명령을 출력합니다.

차트에는 기본 브로커가 없습니다. 모든 플랜트에 맞는 브로커는 없기 때문입니다. 지어낸 주소를 가리키는 Relay는 아무것도 전달하지 않으면서 배포된 것처럼 보일 것입니다. Relay는 푸시된 장치 파일을 기다릴 수도 없습니다. 푸시는 아직 없는 브로커 연결로 도착하기 때문입니다.

해결 방법은 스토어가 기록한 내용에 두 값을 넣는 것이며, 설치는 스스로 다시 시도합니다.

```sh
# a node on the local cluster: add them under spec.valuesContent
kubectl -n default edit helmchart hotloop-relay-<node>

# a tenant on its own cluster (Fleet): add them under spec.helm.values
kubectl -n fleet-default edit helmop hotloop-relay-<node>
```

```yaml
edgePublish:
  broker: tcp://<gateway-or-broker>:1883
  group: <sparkplug group id>
```

올라오면 스토어가 준 이름으로 Running Apps에 나타납니다. HotLoop 아이콘이 있고 배포한 테넌트로 범위가 제한되며 LAUNCH 버튼이 없습니다. 차트는 그것에 `embernet.ai/gui-type: none` 라벨을 붙입니다. `/healthz`와 `/status`는 프로브와 운영자의 curl을 위한 것이지 iframe의 페이지가 아닙니다.

Relay와 Gateway는 버전 번호를 공유합니다. 두 차트가 모두 그 태그의 버전을 담지 않으면 릴리스는 시작되지 않습니다. Relay의 Quadlet 유닛도 `:stable`을 따라야 합니다. 그래서 Relay는 자기 코드가 바뀌었든 아니든 릴리스마다 새 버전을 받습니다. 물어볼 번호는 하나이며, 아무도 게시하지 않은 Relay 이미지를 가리키는 Relay 차트는 없습니다.
