---
title: "Home Assistant 백업 가져오기"
description: "백업을 올리고, 계획을 읽고, 확인하세요. 자동화, 스크립트, 장면이 HotLoop 규칙과 스크립트로 오고 모든 장치가 엔티티와 연결됩니다."
sidebar:
  badge:
    text: Next release
    variant: caution
---

:::caution[다음 릴리스에 포함]
HotLoop core 4.25.7이 최신 릴리스이며, 이 페이지가 설명하는 내용은 아직 들어 있지 않습니다. 4.25.7을 설치해도 이 페이지와 일치하지 않습니다.
:::

직접 만든 집을 그대로 가져오세요. Home Assistant가 만든 백업을 올리고, HotLoop이 그것으로 무엇을 할지 읽고, 확인하세요. 자동화, 스크립트, 장면이 HotLoop 규칙과 스크립트로 옵니다. Home Assistant가 알던 모든 장치는 HotLoop에 이미 있는 엔티티와 연결됩니다.

파일을 읽는 작업일 뿐입니다. 백업 안의 어떤 것도 실행되지 않습니다. HotLoop은 필요한 몇 가지 설정 파일만 보관합니다. 레코더 데이터베이스와 백업 안의 미디어는 파일이 지나가는 동안 건너뜁니다.

## 진행 방법

1. Home Assistant에서 비밀번호 없이 백업을 만들고(Settings, System, Backups) `.tar`를 내려받습니다.
2. 연결할 대상이 있도록 먼저 장치를 HotLoop으로 향하게 합니다. MQTT 장치는 HotLoop의 브로커로 보냅니다([MQTT 검색](/ko/iot/mqtt-discovery/)). Shelly와 카메라는 주소로 추가합니다([Shelly 장치](/ko/iot/shelly/), [ONVIF 카메라](/ko/iot/onvif/)).
3. `.tar`를 요청 본문으로 `POST /api/import/home-assistant`를 호출합니다([HTTP API](/ko/iot/api/)). 아무것도 만들어지지 않고, 계획과 토큰을 받습니다.
4. 계획을 읽습니다. 각 규칙, 스크립트, 장면에 무슨 일이 생길지 적혀 있습니다.
5. 만들려면 `POST /api/import/home-assistant/{token}`을 호출하고, 빼고 싶은 것은 `skip`으로 지정합니다.

장치를 추가할 때마다 다시 가져올 수 있습니다. 두 번째 가져오기는 첫 번째가 만든 것을 교체하고, 누군가 손으로 쓴 것은 그대로 둡니다.

## 장치를 연결하는 방법

Home Assistant의 레지스트리는 모든 엔티티에 `unique_id`를 줍니다. HotLoop의 브로커에 스스로를 알리는 장치는 같은 값을 가집니다. 그래서 HotLoop은 먼저 그것으로 연결하고, 그다음으로 같은 `entity_id`로 연결합니다. Home Assistant에서 `light.kitchen`을 지켜보던 규칙은 이제 HotLoop이 그 조명을 부르는 이름을 지켜봅니다.

연결되지 않은 엔티티는 해야 할 일과 함께 나열됩니다. MQTT로 장치를 들이거나, Shelly나 카메라를 주소로 추가합니다. Zigbee, Z-Wave, Matter, Thread 장치라면 MQTT 브리지를 쓰세요. Zigbee2MQTT, Z-Wave JS UI, Matter 브리지가 그것입니다.

## 가져와지는 것

| 백업 안의 항목 | HotLoop에서 |
|---|---|
| `automations.yaml` | 규칙, id `ha_<id>`, 설명은 "Imported from Home Assistant"로 시작 |
| `scripts.yaml` | 같은 id의 스크립트 |
| `scenes.yaml` | 장면이 기록한 값으로 각 엔티티를 설정하는 스크립트 `scene_<name>`. 장면을 켜는 규칙이 이것을 호출함 |
| 엔티티, 장치, 구역 레지스트리 | 연결, 그리고 "주방 조명 끄기" 동작이 펼쳐지는 구역 |

트리거: 상태(`from`, `to`, `for` 포함), 숫자 상태(한계 하나, 교차로), 시각. 또한 시간 패턴(시와 분), 오프셋이 있는 해, Home Assistant 시작, MQTT 토픽, 웹훅.

조건: 상태, 숫자 상태, 시간대와 요일, 그리고 이들의 `and`, `or`, `not`.

동작: 엔티티에 대한 서비스 호출, 또는 해당 도메인의 구역 엔티티에 대한 호출. `homeassistant.turn_on`, `turn_off`, `toggle` 호출도 됩니다. 이름으로 스크립트를 호출하는 것도 됩니다. `script.turn_on`과 `scene.turn_on`도 마찬가지입니다. 지연과 시퀀스 중간의 조건도 됩니다. 호출에는 해당 도메인의 HotLoop 엔티티가 가진 서비스가 필요합니다.

## 추측하지 않는 것

HotLoop이 정확히 표현할 수 없는 것이 하나라도 있으면 그 항목 전체를 거부하고, 계획에 그 이유를 적습니다. 설비를 제어하는 규칙이 단계의 절반만 가지고 올 수 있습니다. 원래와 다른 것에 반응하는 트리거로 올 수도 있습니다. 그러면 실행되어 잘못된 동작을 할 것이고, 이는 오지 않는 것보다 나쁩니다.

그래서 다음은 계획에 이유와 함께 `unsupported`로 표시됩니다. 어디에서든 쓰인 Jinja 템플릿(조건, 값, 지연 안)은 지원되지 않습니다. `choose`, `if`, `repeat`, `parallel`, `wait_template`, `wait_for_trigger`도 마찬가지입니다. 속성 트리거는 제외되고, 장치, 구역, 이벤트, 캘린더, 템플릿 트리거도 제외됩니다. 장치와 라벨 대상도 제외됩니다. 가져오기가 읽지 않는 트리거나 조건의 모든 키도 제외됩니다. `weekday` 같은 키는 트리거의 의미를 바꿉니다.

상태가 세 가지 더 있습니다.

- **waiting**: 변환은 되지만 HotLoop에 아직 없는 엔티티를 가리킵니다. 장치를 추가하고 다시 가져오세요.
- **exists**: 가져오기로 만들어지지 않은, 같은 id의 규칙이나 스크립트가 HotLoop에 있습니다. 사용자의 것이며 그대로 둡니다.
- **ready**: 정확하고 모든 엔티티를 찾았습니다. 확인하면 만들어집니다.

Home Assistant에서 꺼 둔 규칙이 아니면 규칙은 활성화된 채로 옵니다. 가져오기를 멈추지 않는 몇 가지 차이는 계획의 `notes`에 적습니다. HotLoop의 상태 트리거는 속성이 아니라 상태를 따릅니다. 스케줄은 분 단위로 실행됩니다. 웹훅은 HotLoop의 `/api/webhook/<id>`에 있습니다.

## 보호된 백업

비밀번호로 만든 백업은 암호화되어 있습니다. Home Assistant에서 비밀번호 없는 백업을 만들어 가져오세요.

## 권한

규칙 만들기는 `automations.write`, 스크립트 만들기는 `scripts.write`입니다. 가져오기에는 둘 다 필요하므로 관리자의 몫입니다. 모든 규칙과 스크립트는 사람이 저장한 것과 같은 검사를 거칩니다. 규칙은 먼저 컴파일됩니다. 규칙이 쓰는 것은 다른 규칙과 마찬가지로 쓰기 게이트를 거칩니다.

계획은 올린 사람을 위해 30분간 보관되며 한 번만 사용됩니다.
