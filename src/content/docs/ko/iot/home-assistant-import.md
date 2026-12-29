---
title: "Home Assistant 백업 가져오기"
description: "백업을 올리고, 계획을 읽고, 확인하세요. 자동화, 스크립트, 장면이 HotLoop 규칙과 스크립트로 오고 모든 장치가 엔티티와 연결됩니다."
---

직접 만든 집을 그대로 가져오세요. Home Assistant가 만든 백업을 올리고, HotLoop이 그것으로 무엇을 할지 읽고, 확인하세요. 자동화, 스크립트, 장면이 HotLoop 규칙과 스크립트로 옵니다. Home Assistant가 알던 모든 장치는 HotLoop에 이미 있는 엔티티와 연결됩니다.

파일을 읽는 작업일 뿐입니다. 백업 안의 어떤 것도 실행되지 않습니다. HotLoop은 필요한 몇 가지 설정 파일만 보관합니다. 레코더 데이터베이스와 백업 안의 미디어는 파일이 지나가는 동안 건너뜁니다.

## 진행 방법

1. Home Assistant에서 백업(설정, 시스템, 백업)을 만들고 `.tar`를 내려받습니다. 비밀번호가 있는 백업도 괜찮습니다. 비밀번호를 가까이 두세요.
2. 먼저 할 일은 없습니다. 백업에는 Home Assistant가 장치에 어떻게 연결했는지가 들어 있고, 가져오기는 같은 연결을 만듭니다(아래 "Home Assistant가 연결되어 있던 장치" 참고). 브리지를 통해 들어오거나 HotLoop 드라이버가 지원하지 않는 장치는 가져오는 방법과 함께 나열됩니다([MQTT 검색](/ko/iot/mqtt-discovery/), [Shelly 장치](/ko/iot/shelly/), [ONVIF 카메라](/ko/iot/onvif/)).
3. HotLoop에서 Automation rules 또는 Procedures를 열고 Import from Home Assistant를 선택합니다. `.tar`를 고르고, 비밀번호가 있으면 입력합니다. API로는 `.tar`를 요청 본문으로 `POST /api/import/home-assistant`를 호출합니다([HTTP API](/ko/iot/api/)). 아무것도 만들어지지 않으며, 계획과 토큰을 받습니다.
4. 계획을 읽습니다. 각 규칙, 스크립트, 장면에 무슨 일이 일어날지가 적혀 있습니다. 만들 수 있는 항목에는 선택 상자가 있으며 선택되어 있습니다.
5. 제외하고 싶은 것은 선택을 해제하고 확인합니다. API로는 `POST /api/import/home-assistant/{token}`이며, 같은 목적으로 `skip`을 씁니다.

첫 번째 가져오기 후에는 MQTT 브로커 뒤의 장치가 스스로 알려 오므로, 같은 백업을 한 번 더 가져오세요. 그 장치를 기다리던 모든 규칙이 준비된 상태로 나옵니다. 장치를 추가할 때마다 다시 가져와도 됩니다. 두 번째 가져오기는 첫 번째가 만든 것을 교체하고, 누군가 손으로 작성한 것은 그대로 둡니다.

## Home Assistant가 연결되어 있던 장치

Home Assistant는 설정해 둔 모든 통합을, 사용하던 주소와 로그인과 함께 백업(`.storage/core.config_entries`)에 보관합니다. HotLoop에 드라이버가 있는 통합에 대해서는 계획에 만들 연결이 나열되고, 확인하면 연결이 만들어집니다.

| Home Assistant 통합 | HotLoop에서 |
|---|---|
| MQTT | HotLoop이 검색을 위해 수신하는 브로커([MQTT 검색](/ko/iot/mqtt-discovery/))로, id는 `ha-<host>`(점은 대시)이며, 같은 로그인과 검색 접두사를 쓰고, Home Assistant가 썼다면 TLS를 쓰며, 브로커가 알리는 모든 장치는 저절로 만들어집니다 |
| Shelly | 같은 주소의 `shelly` 장치이며, 암호가 있었다면 그것도 함께 가져옵니다([Shelly 장치](/ko/iot/shelly/)) |
| ONVIF | 같은 주소의 `onvif` 장치이며, 사용자 이름과 암호도 함께 가져옵니다([ONVIF 카메라](/ko/iot/onvif/)) |

모든 로그인은 저장되기 전에 HotLoop의 비밀 키로 봉인되며, 어떤 계획이나 API 응답에도 나타나지 않고 로그에도 절대 기록되지 않습니다. 비밀 키가 없는 HotLoop은 로그인이 포함된 연결을 만들지 않으며, 계획이 그 사실과 설정할 값(`HOTLOOP_SECRET_KEY_FILE`)을 알려 줍니다. HotLoop에 이미 있는 연결(같은 브로커 또는 같은 주소)은 그대로 둡니다. 연결은 규칙보다 먼저 만들어집니다.

HotLoop은 브로커 뒤의 장치를 그 장치가 스스로 알린 뒤에야 알게 되며, 이는 연결이 만들어진 다음입니다. 그래서 두 번째 가져오기가 대기 중이던 규칙을 준비 상태로 만듭니다. Home Assistant가 각 엔티티에 부여했고 장치가 다시 알리는 `unique_id`로 엔티티를 대응시키기 때문입니다. Shelly나 카메라는 장치가 되고 그 태그는 첫 폴링에 나타납니다. 그 엔티티를 지켜보는 규칙은 같은 엔티티 id를 가진 HotLoop 엔티티에 대응되며, 대응하지 못한 엔티티는 해야 할 일과 함께 계획에 나열됩니다.

HotLoop에 드라이버가 없는 통합(ESPHome 고유 프로토콜, Hue, Zigbee, Z-Wave, 브리지 없는 Matter)은 이전처럼 가져오는 방법과 함께 나열됩니다.

## 장치를 연결하는 방법

Home Assistant의 레지스트리는 모든 엔티티에 `unique_id`를 줍니다. HotLoop의 브로커에 스스로를 알리는 장치는 같은 값을 가집니다. 그래서 HotLoop은 먼저 그것으로 연결하고, 그다음으로 같은 `entity_id`로 연결합니다. Home Assistant에서 `light.kitchen`을 지켜보던 규칙은 이제 HotLoop이 그 조명을 부르는 이름을 지켜봅니다.

연결되지 않은 엔티티는 해야 할 일과 함께 나열됩니다. MQTT로 장치를 들이거나, Shelly나 카메라를 주소로 추가합니다. Zigbee, Z-Wave, Matter, Thread 장치라면 MQTT 브리지를 쓰세요. Zigbee2MQTT, Z-Wave JS UI, Matter 브리지가 그것입니다.

## 가져와지는 것

| 백업 안의 항목 | HotLoop에서 |
|---|---|
| `automations.yaml` | 규칙, id `ha_<id>`, 설명은 "Imported from Home Assistant"로 시작 |
| `scripts.yaml` | 같은 id의 스크립트 |
| `scenes.yaml` | 장면이 기록한 값으로 각 엔티티를 설정하는 스크립트 `scene_<name>`. 장면을 켜는 규칙이 이것을 호출함 |
| 영역 레지스트리 | 장비 트리의 영역 하나, 그리고 Home Assistant가 그 안에 두었던 장치를 그곳에 배치 |
| 엔티티·장치 레지스트리 | 매칭, 그리고 "주방 조명 끄기" 동작이 펼쳐지는 영역 |

트리거: 상태(`from`, `to`, `for` 포함), 숫자 상태(한계 하나, 교차로), 시각. 또한 시간 패턴(시와 분), 오프셋이 있는 해, Home Assistant 시작, MQTT 토픽, 웹훅.

조건: 상태, 숫자 상태, 시각과 요일, 템플릿, 그리고 이들의 `and`, `or`, `not`.

동작: 엔티티에 대한 서비스 호출, 또는 해당 도메인의 구역 엔티티에 대한 호출. `homeassistant.turn_on`, `turn_off`, `toggle` 호출도 됩니다. 이름으로 스크립트를 호출하는 것도 됩니다. `script.turn_on`과 `scene.turn_on`도 마찬가지입니다. 지연과 시퀀스 중간의 조건도 됩니다. 호출에는 해당 도메인의 HotLoop 엔티티가 가진 서비스가 필요합니다.

## 이름과 데이터는 HotLoop의 것입니다

Home Assistant와 HotLoop은 일부 서비스와 그 데이터를 다르게 씁니다. 모든 호출은 실행 전에 정확하게 변환됩니다. `cover.open_cover`는 `cover.open`입니다. `cover.set_cover_position`은 `cover.set_position`입니다. 밸브 서비스도 마찬가지입니다. 조명의 밝기는 HotLoop의 0~100입니다. `brightness_pct`는 그대로, `brightness`(0~255)는 비율을 맞추고 반올림해서 옮깁니다. HotLoop의 서비스에 필드가 없는 데이터(색, 색온도, 전환)는 규칙이 거부됩니다. 조명의 동작을 바꾸기 때문입니다. 장면만은 예외로 그것을 빼고 만듭니다. 장면은 여전히 밝기와 켜짐·꺼짐을 설정합니다. 계획의 `notes`가 어떤 색을 설정하지 않는지 알려 줍니다.

## 영역

백업의 모든 영역은 HotLoop의 장비 트리에서 영역이 됩니다. Home Assistant가 그 안에 두었던 장치는 HotLoop에 들어온 뒤 그곳에 배치됩니다. 홈 팩([홈 팩](/ko/iot/home-pack/))이 영역마다 대시보드를 만듭니다. HotLoop에 이미 같은 이름의 영역이 있으면 새로 만들지 않고 합칩니다. 누군가 이미 배치한 장치나 그런 장치를 따르는 장치는 있던 자리에 남습니다. 아직 아무것도 없는 영역도 만들어지며, 계획이 그렇게 알려 줍니다. 장치가 들어온 뒤 다시 가져오세요.

## 템플릿

하나의 `{{ expression }}`으로 쓴 조건이나 값은 규칙이 실행될 때 계산됩니다. HotLoop의 표현식 언어를 씁니다. 가져오기가 읽는 것은 다음과 같습니다.

- `states('light.kitchen')`와 `is_state('light.kitchen', 'on')`(상태 목록도 가능). 또한 `has_value(...)`, `state_attr(...)`, `is_state_attr(...)`, `states.light.kitchen.state`
- `now()`와 `.hour`, `.minute`, `.day`, `.month`, `.year`, `.weekday()`, `.isoweekday()`
- `trigger.entity_id`, `trigger.to_state.state`, `trigger.from_state.state`
- `and`, `or`, `not`, 비교, `in`, `not in`, `is none`, 산술, `~`, `x if y else z`
- 필터 `float`(기본값 지정 가능), `int`, `round`, `abs`, `lower`, `upper`, `string`, `length`

템플릿 안의 모든 엔티티는 그대로 이름이 드러납니다. 계획은 각각이 어떤 HotLoop 엔티티가 되었는지 알려 줄 수 있습니다. 서비스 호출의 값은 템플릿 전체일 수 있습니다(`brightness: "{{ states('sensor.lux') | int }}"`). 단계가 실행될 때 계산됩니다.

## Choose, if, repeat

HotLoop의 시퀀스는 위에서 아래로 실행되므로, 분기는 시퀀스가 가진 것으로 만듭니다. 조건은 단계에서 한 번, Home Assistant가 계산하는 순서대로 계산됩니다. 각 분기는 `<rule>_b1`, `<rule>_b2`처럼 작은 독립 스크립트가 됩니다. 단계는 각각을 호출하고 기다립니다. 선택된 분기에만 진행하라고 알립니다. 이후 조건이 읽는 값을 바꾸는 분기는 두 번째 분기를 고를 수 없습니다. 스크립트는 규칙과 함께 만들어지고 가져오기의 표식을 답니다. 다음 가져오기에서 나머지와 함께 교체됩니다.

횟수를 가진 `repeat`는 그 횟수만큼 풀어서 쓰이며 최대 20번입니다.

## 구역

구역에 도착한다는 것은 사람의 상태가 그 구역이 된다는 뜻입니다. 떠난다는 것은 그 구역에서 바뀐다는 뜻입니다([재실 정보와 가구](/ko/iot/presence/)). HotLoop의 사람은 휴대폰을 포함하는 가장 작은 구역에 있습니다. 다른 구역 안의 구역으로 들어간 사람은 그 해석으로는 더 큰 구역을 떠난 것입니다. 계획이 그렇게 알려 줍니다. HotLoop에 아직 없는 구역이 있으면 규칙이 기다립니다.

## 추측하지 않는 것

HotLoop이 정확히 표현할 수 없는 것이 하나라도 있으면 그 항목 전체를 거부하고, 계획에 그 이유를 적습니다. 설비를 제어하는 규칙이 단계의 절반만 가지고 올 수 있습니다. 원래와 다른 것에 반응하는 트리거로 올 수도 있습니다. 그러면 실행되어 잘못된 동작을 할 것이고, 이는 오지 않는 것보다 나쁩니다.

그래서 다음은 계획에 이유와 함께 `unsupported`로 표시됩니다. 하나의 식이 아닌 Jinja 템플릿은 지원되지 않습니다. `choose`와 `if`는 분기 도우미 스크립트로 넘어옵니다. 1에서 20 사이의 정수 `count`를 가진 `repeat`는 그 횟수만큼 펼쳐집니다. `while`, `until`, `for_each`를 쓰는 `repeat`는 지원되지 않습니다. 템플릿 횟수, 1에서 20 밖의 횟수, `repeat.index`도 지원되지 않습니다. 스크립트 깊이 한도를 넘는 중첩 `choose`나 `if`는 거부됩니다. 분기 안의 단순 `condition`, 또는 실행을 실패시키지 않는 `stop`은 거부됩니다. `parallel`과 `wait_for_trigger`는 지원되지 않습니다. 제한 시간이 없는 `wait_template`는 지원되지 않습니다. 속성 트리거는 제외되고, 장치, 구역, 이벤트, 캘린더, 템플릿 트리거도 제외됩니다. 장치와 라벨 대상도 제외됩니다. 가져오기가 읽지 않는 트리거나 조건의 모든 키도 제외됩니다. `weekday` 같은 키는 트리거의 의미를 바꿉니다.

상태가 세 가지 더 있습니다.

- **waiting**: 변환은 되지만 HotLoop에 아직 없는 엔티티를 가리킵니다. 장치를 추가하고 다시 가져오세요.
- **exists**: 가져오기로 만들어지지 않은, 같은 id의 규칙이나 스크립트가 HotLoop에 있습니다. 사용자의 것이며 그대로 둡니다.
- **ready**: 정확하고 모든 엔티티를 찾았습니다. 확인하면 만들어집니다.

Home Assistant에서 꺼 둔 규칙이 아니면 규칙은 활성화된 채로 옵니다. 가져오기를 멈추지 않는 몇 가지 차이는 계획의 `notes`에 적습니다. HotLoop의 상태 트리거는 속성이 아니라 상태를 따릅니다. 스케줄은 분 단위로 실행됩니다. 웹훅은 HotLoop의 `/api/webhook/<id>`에 있습니다.

## 보호된 백업

비밀번호로 만든 백업은 암호화되어 있습니다. HotLoop은 그 비밀번호로 읽습니다. SecureTar 버전 1, 2, 3을 지원하며, 이는 Home Assistant가 써 온 모든 백업입니다. 비밀번호를 파일과 함께 보내세요. 대화상자에 입력란이 있습니다. API에서는 `X-Backup-Password` 헤더입니다. 비밀번호는 파일을 여는 데만 쓰이고 어디에도 저장되지 않습니다. 잘못된 비밀번호는 무엇도 읽기 전에 이름을 들어 거부됩니다.

## 권한

규칙 만들기는 `automations.write`, 스크립트 만들기는 `scripts.write`입니다. 가져오기에는 둘 다 필요하므로 관리자의 몫입니다. 모든 규칙과 스크립트는 사람이 저장한 것과 같은 검사를 거칩니다. 규칙은 먼저 컴파일됩니다. 규칙이 쓰는 것은 다른 규칙과 마찬가지로 쓰기 게이트를 거칩니다.

계획은 올린 사람을 위해 30분간 보관되며 한 번만 사용됩니다.
