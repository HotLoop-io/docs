---
title: "내장 MQTT 브로커"
description: "같은 프로세스 안의 브로커로, 작은 장비 하나가 설치 전체가 될 수 있습니다. 리스너, 계정, 켜는 설정을 설명합니다."
---

:::note[곧 나올 내용도 다룹니다]
이 페이지는 최신 릴리스인 HotLoop core 4.33.1보다 새로운 내용도 일부 다룹니다. 설치된 버전에는 아직 없는 부분이 있을 수 있습니다. 무엇이 바뀌었는지는 [릴리스 노트](/ko/releases/)에 있습니다.
:::

작은 설치에 MQTT만을 위한 장비가 한 대 더 필요해서는 안 됩니다. 그래서 HotLoop은 4.11.0부터 같은 프로세스 안에서 자체 MQTT 브로커를 실행합니다. 바이너리와 Helm 차트 모두 기본으로 켜져 있으며(`HOTLOOP_BROKER_ENABLED`), :1883에서 수신합니다.

Helm 차트의 Service는 항상 1883을 공개하고, TLS를 켜면 8883도 공개합니다. 포트는 `broker.service.port`와 `broker.tls.service.port`이며, 둘 다 컨테이너의 이름 붙은 포트를 가리킵니다. 노드에서 이미 1883으로 브로커가 돌고 있나요? `broker.port`를 설정해 파드가 다른 포트에서 수신하게 하세요. 그래도 `<release>-broker:1883`으로 접속할 수 있습니다.

다른 브로커가 포트를 쓰고 있으면 내장 브로커는 대기 상태로 머물며 로그에 그렇게 남깁니다. HotLoop은 그대로 시작합니다. `HOTLOOP_BROKER_LISTEN_ADDR`를 비어 있는 주소로 설정하거나 브로커를 끄세요. 직접 고른 포트를 바인드할 수 없으면 여전히 오류입니다. 이미 Mosquitto나 EMQX를 쓰는 배포에는 이것이 가리킬 곳이 없습니다. 기존 브로커 옆에 두 번째 브로커를 만드는 것은 함부로 기본값으로 삼을 만큼 안전하지 않습니다.

## HotLoop이 브로커를 직접 실행하는 이유

엣지 게시와 플릿 관리는 둘 다 `BrokerAddress`를 통해 바깥의 MQTT 브로커로 연결합니다. 엣지 게시는 Gateway가 Sparkplug 엣지 노드로 동작하는 것이고, 플릿 관리는 등록된 relay를 추적합니다. 둘 다 스스로 브로커를 실행한 적이 없으며, 배포에 이미 브로커가 있다면 문제가 없습니다. 기존 Mosquitto 인스턴스일 수도 있고, 다른 이유로 HotLoop 옆에서 돌고 있는 브로커일 수도 있습니다. 하지만 그것이 유일한 선택지여서는 안 됩니다. HotLoop은 현장이 의존하는 움직이는 부품을 줄이기 위해 존재합니다. Gateway 하나의 Sparkplug 허브만을 위해 인프라를 하나 더 두면, 뒷문으로 움직이는 부품이 다시 늘어납니다.

`HOTLOOP_BROKER_ENABLED=true`이면 같은 프로세스가 자체 주소에서 MQTT 연결을 받습니다. 엣지 게시, 플릿 관리, 외부 relay의 `HOTLOOP_EDGE_PUBLISH_BROKER`를 대신 `localhost:1883`으로 향하게 하세요. 클러스터 안에서는 Gateway 자체의 Service 주소를 쓰세요.

## 내장 브로커와 전용 브로커 중 고르기

Gateway 한 대, relay 몇 대, 내장 브로커가 소화할 수 있는 트래픽이라면 **내장 브로커를 쓰세요**. 히스토리안, 알람 엔진, HTTP API와 같은 프로세스를 공유합니다. 이 프로젝트 전체가 겨냥하는 일반적인 경우, 즉 플랜트 하나에 장비 한 대, 최소한의 인프라입니다.

실제 확장성이 필요하면 **전용 브로커를 쓰세요**. 여기에는 독립된 Sparkplug 호스트 애플리케이션 여러 개, 매우 높은 팬아웃, 사이트 간 브리징, 클러스터링, 수평 확장이 포함됩니다. 상세 메트릭, 동적 ACL, 플러그인 생태계 같은 브로커 자체의 운영 도구도 여기에 해당합니다. Mosquitto, EMQX 또는 다른 전용 브로커를 실행하고, 다른 배포와 마찬가지로 Gateway의 `EdgePublishConfig`와 `FleetConfig`를 그 브로커로 향하게 하세요. 내장 브로커는 그렇지 않으면 브로커가 아예 없을 배포를 위한 것입니다.

## 로그인과 각 로그인이 접근할 수 있는 범위

세 종류의 로그인이 접속할 수 있으며, 이들은 동등하지 않습니다.

**HotLoop에서 만든 로그인**(Settings, MQTT 또는 [HTTP API](/ko/iot/api/)의 `/api/broker/logins`)에는 규칙이 있습니다. 로그인이 발행할 수 있는 토픽과 구독할 수 있는 토픽입니다. 규칙의 `%u`는 로그인 자신의 이름이고 `%p`는 디스커버리 접두사입니다. 프로필에서 시작하며, 이후에 직접 편집할 수 있습니다.

| 프로필 | 발행 | 구독 | 용도 |
|---|---|---|---|
| `shelly` | `%u/#`, `shellies/announce` | `%u/#`, `shellies/command`, `%p/status` | Shelly Gen2 이상, 로그인 이름을 MQTT 토픽 접두사와 같게 지정 |
| `esphome` | `%u/#`, `%p/+/%u/+/config`, `esphome/discover/%u` | `%u/#`, `%p/status`, `esphome/discover` | ESPHome 노드, 로그인 이름을 노드 이름과 같게 지정 |
| `tasmota` | `tele/%u/#`, `stat/%u/#`, `tasmota/discovery/+/config`, `tasmota/discovery/+/sensors` | `cmnd/%u/#`, `cmnd/tasmotas/#` | Tasmota 장치, 로그인 이름을 토픽과 같게 지정 |
| `zigbee2mqtt` | `%u/#`, `%p/#` | `%u/#`, `%p/status` | Zigbee2MQTT 브리지, 로그인 이름을 기본 토픽과 같게 지정 |
| `integration` | 없음 | `#` | 대시보드, 히스토리안, MQTT Explorer를 쓰는 사용자 |
| `full` | `#` | `#` | 무엇이든, 공장 전체 |

Shelly의 로그인 이름을 토픽 접두사와 같게 정하면, 그 장치는 자기 이름으로만 알리고 보고합니다. `cmnd/boiler/POWER`에는 발행할 수 없습니다. 다른 장치 이름으로 장치를 알릴 수 없습니다. `#`을 구독해 플랜트 전체를 읽을 수도 없습니다. 브로커는 모든 발행, 모든 구독, 모든 나가는 메시지를 검사하므로 영리한 와일드카드로 규칙을 늘릴 수 없습니다. 클라이언트가 연결할 때 last will도 검사합니다. 브로커 라이브러리는 will을 누구에게도 묻지 않고 발행하기 때문입니다. 그래서 발행 권한이 없는 곳을 가리키는 will을 가진 로그인은 들어오지 못합니다. 그렇지 않으면 저렴한 플러그 하나가 보일러에 retained `ON`을 남기고 스스로 전원 코드를 뽑아 버릴 수 있습니다.

로그인을 바꾸면 그 클라이언트의 다음 패킷부터 적용됩니다. 범위를 좁히면 연결된 장치는 그 즉시 해당 토픽을 잃습니다. 삭제하면 아직 연결된 클라이언트는 아무것도 할 수 없고 다시 연결할 수도 없습니다. 비밀번호는 모든 백업에 포함되는 `broker_logins`에 bcrypt 해시로 저장되며, API는 어느 쪽도 응답으로 돌려주지 않습니다.

Zigbee2MQTT는 예외입니다. 브리지 하나가 자기 무선망의 모든 장치를 알리므로, 프로필은 접두사 아래 어디에나 발행할 수 있습니다. 그것이 브리지의 역할이고, 그래서 Discovered 화면이 누가 무엇을 알렸는지 보여 줍니다.

**`HOTLOOP_BROKER_USERS`**는 `user:password` 쌍을 나열하던 예전 방식입니다. 첫 번째 콜론만 구분자이므로 비밀번호에 콜론이 들어갈 수 있습니다. 각 항목은 4.16, 4.17과 똑같이 모든 토픽에서 무엇이든 할 수 있습니다. 쓴 적 없는 ACL에 Sparkplug 트래픽이 갑자기 막히는 플랜트로 업그레이드하고 싶은 사람은 없기 때문입니다. 대신 이 로그인 하나하나가 플랜트 전체의 열쇠가 됩니다. 장치는 HotLoop에서 만든 로그인으로 옮기세요. 환경 변수 로그인은 플릿, relay, 엣지 퍼블리셔처럼 모든 권한이 필요한 곳에만 두세요. HotLoop은 이를 일정한 시간으로 비교하며, 비밀번호가 틀린 사용자 이름은 거부합니다.

**익명**은 포트에 닿는 누구에게나 모든 것을 허용합니다. 설정은 `HOTLOOP_BROKER_ALLOW_ANONYMOUS`이고 기본값은 `false`입니다. 신뢰할 수 있는 LAN이나 테스트 환경처럼 배포마다 직접 켭니다. HotLoop은 스스로 괜찮다고 판단하는 일이 없으며, 켜져 있는 동안 Discovered 화면에 빨간색으로 표시합니다. 사용자 이름을 보내는 클라이언트에게는 아무것도 느슨해지지 않습니다. 틀린 비밀번호는 여전히 틀린 비밀번호입니다.

`HOTLOOP_BROKER_USERS`가 없고 익명이 꺼져 있는 브로커도 문제없이 시작됩니다. 누군가 HotLoop에서 로그인을 만들기 전까지는 HotLoop만 연결할 수 있습니다.

다른 브로커는 자체 ACL을 적용하며, [플릿 관리](/ko/gateway/fleet/)가 긋는 경계와 같습니다. Mosquitto나 EMQX에서는 [MQTT 디스커버리](/ko/iot/mqtt-discovery/)에 HotLoop 자체 로그인용 ACL이 있습니다.

## HotLoop 자체 로그인으로 브로커에서 장치 검색하기

브로커를 켜면 HotLoop은 그 브로커에서 스스로 알리는 장치를 수신합니다([MQTT 디스커버리](/ko/iot/mqtt-discovery/) 참고). 브로커는 각 디스커버리 설정을 어떤 로그인과 클라이언트가 발행했는지 기록하고, Discovered 화면이 그것을 보여 줍니다. 한 로그인에서 수락했는데 다른 로그인이 알린 장치는 사람이 판단하도록 보류됩니다. 로그에는 "Kitchen re-announced by login garage-node; it was accepted from kitchen-node" 같은 경고가 남습니다. 누군가 장치를 새 로그인으로 옮겼거나, 어떤 로그인이 자기가 아닌 장치 행세를 하는 것입니다. 어느 쪽인지는 사람이 결정합니다.

이 브로커에서 HotLoop 자체 클라이언트는 디스커버리 리스너와, 검색된 장치의 드라이버입니다. 브로커가 시작할 때마다 만들어 메모리에만 보관하는 로그인으로 접속합니다. 무엇이든 할 수 있습니다. 설정할 것도, 디스크에 남는 것도, 백업에 들어가는 것도 없습니다. 재시작할 때마다 다른 로그인이 됩니다.

## TLS로 브로커 연결 암호화하기

브로커를 켜면 암호화되지 않은 TCP 리스너(`HOTLOOP_BROKER_LISTEN_ADDR`, 기본값 `:1883`)는 항상 사용할 수 있습니다. `HOTLOOP_BROKER_TLS_ENABLED=true`를 설정하면 독립된 두 번째 리스너가 추가됩니다. `HOTLOOP_BROKER_TLS_CERT_FILE`과 `HOTLOOP_BROKER_TLS_KEY_FILE`이 그 인증서와 키를 가리키게 하세요. 리스너 주소는 `HOTLOOP_BROKER_TLS_LISTEN_ADDR`이며 기본값은 `:8883`입니다. TLS를 켜면 두 리스너가 동시에 동작하고, 평문 리스너를 닫는 것은 없습니다. TLS만 허용하려면 NetworkPolicy나 방화벽 규칙으로 네트워크 계층에서 강제하세요. 더 넓은 네트워크 노출도 차트는 같은 방식으로 `networkPolicy.ingress`에 맡깁니다.

자격 증명을 평문으로만 받는 브로커는 똑같이 평문으로 받는 SMTP 채널과 같은 문제를 안고 있습니다. 여기서는 이 프로세스가 직접 비밀번호를 요구하므로 문제가 더 직접적입니다. TLS 리스너는 별도의 두 번째 소켓입니다. Mosquitto, EMQX 등 대부분의 MQTT 브로커가 평문 포트 옆에 TLS 포트를 두는 같은 구조를 씁니다. 널리 구현된 인밴드 업그레이드가 없는 MQTT에 맞는 방식입니다.

HotLoop은 자체 서명이든 아니든 인증서를 스스로 만들지 않습니다. 하위 어디서도 임의로 만든 인증서는 신뢰하지 않기 때문입니다. 내부 CA, `cert-manager` 등 어디서든 실제 인증서를 제공하세요.

## 재시작 없이 브로커 끄고 켜기

관리자는 Settings, Built-in services에서 브로커를 끄거나 다시 켭니다. MCP의 `save_settings`도 `ui.brokerEnabled`(true 또는 false)로 같은 일을 합니다. 끄면 MQTT 포트가 닫히고 모든 클라이언트의 연결이 끊깁니다. 브로커를 통해 들어온 장치는 이 브로커가 여기서 실행 중이지 않다는 메시지와 함께 bad로 읽힙니다. 켜면 새 내부 로그인으로 포트가 다시 열립니다. 디스커버리가 다시 수신하고 그 장치들이 재시작 없이 다시 연결됩니다. HotLoop에서 만든 로그인은 그대로 유지됩니다. 선택은 데이터베이스에 저장되며 `HOTLOOP_BROKER_ENABLED`보다 우선합니다. 재시작과 업그레이드 후에도 유지됩니다. 이 변수는 한 번도 선택하지 않은 설치의 기본값일 뿐입니다. 항목에는 브로커가 실행 중인지 표시됩니다. 켜져 있는데 실행되지 않으면 이유가 표시됩니다. 예를 들어 장비의 다른 브로커가 그 포트를 쓰고 있는 경우입니다. 모든 변경은 누가 했는지와 함께 시스템 로그에 남습니다.

## 브로커를 제어하는 설정

| 변수 | 기본값 | <span class="sr-only">세부 정보</span> |
|---|---|---|
| `HOTLOOP_BROKER_ENABLED` | `true` | 바이너리와 차트에서 켜져 있습니다. `false`는 브로커를 끕니다. 설정에서 한 선택이 우선합니다 |
| `HOTLOOP_BROKER_LISTEN_ADDR` | `:1883` | 평문 TCP 리스너 |
| `HOTLOOP_BROKER_TLS_ENABLED` | `false` | 두 번째 독립 TLS 리스너를 추가 |
| `HOTLOOP_BROKER_TLS_LISTEN_ADDR` | `:8883` | TLS를 켠 경우에만 사용 |
| `HOTLOOP_BROKER_TLS_CERT_FILE` / `_KEY_FILE` | n/a | TLS를 켠 경우 필수 |
| `HOTLOOP_BROKER_ALLOW_ANONYMOUS` | `false` | 배포마다 선택하는 옵션이며, 기본으로 켜지 마십시오 |
| `HOTLOOP_BROKER_USERS` | 없음 | `user:password,user2:password2`. 각각 무엇이든 할 수 있음. 위를 참조. 규칙이 있는 로그인은 HotLoop에서 만듭니다 |
| `HOTLOOP_BROKER_DISCOVERY` | `true` | 스스로를 알리는 장치를 수신, [MQTT 디스커버리](/ko/iot/mqtt-discovery/) 참조 |
| `HOTLOOP_BROKER_DISCOVERY_PREFIX` | `homeassistant` | 알림이 도착하는 토픽 접두사 |

## 실행 대상

HotLoop는 실제 장비와 실제 서버를 대상으로 실행했으며, 2026-11-17에는 실제 장비에서도 실행했습니다.
