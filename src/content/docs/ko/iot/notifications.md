---
title: "알람 알림"
description: "알람을 ntfy, Gotify, Discord, 웹훅, 이메일로 보내고, 서명된 일회용 링크로 휴대폰에서 바로 확인하세요."
---

새벽 3시에 화면을 보는 사람은 없으므로, HotLoop은 대응할 수 있는 사람에게 연락합니다. 알람이 **발생**하면 그 알람이 우선순위 하한을 충족하는 모든 활성 채널로 알림을 보냅니다. 알람 호출은 4.10.0부터 제공되었고 4.23.6부터 Helm 차트에서 켜져 있습니다(`HOTLOOP_NOTIFY_ENABLED`). 채널에 대상을 주기 전에는 아무것도 보내지 않습니다. 호출할 사람이 없는 배포에는 설정할 것이 없습니다.

## "발생"만 휴대폰을 호출하는 이유

알람 엔진은 ISA-18.2의 모든 전이에서 동작합니다. 발생, 복귀, 확인, 보류, 보류 해제입니다. 이 패키지는 그 모두를 듣고 정확히 하나에만 반응합니다. 전이마다 호출하면 운영자가 자기 알람을 확인할 때도 휴대폰이 울립니다. 알람이 복귀할 때도, 누군가 보류할 때도 다시 울립니다. 그러면 채터링 알람이 알람을 무시하도록 가르치는 것처럼, 호출을 읽지 않고 넘기는 습관이 듭니다. 발생은 화면 앞에 없는 사람이 필요한 단 하나의 이벤트입니다. 그래서 호출하는 것은 그것뿐입니다.

또 하나의 호출은 에스컬레이션입니다. 아무도 알람을 확인하지 않았고 정책이 다음 사람에게 알리라고 하면, 같은 알람이 다른 사람에게 닿습니다. "에스컬레이션"을 참조하십시오.

보류 해제처럼 보이지만 실제로는 발생인 경우가 하나 있습니다. 알람이 보류된 동안 조건이 성립하면 아무도 통보받지 못한 것입니다. 보류가 시간 초과나 수동으로 끝나면 엔진은 보류 해제를 기록하고 이어서 발생을 기록합니다. 이 발생이 호출합니다. 보류될 때 알람 상태였고 지금도 그런 알람은 확인되지 않은 채로 돌아오며 두 번째 호출은 없습니다. 처음에 이미 호출했기 때문입니다.

## 벤더 SDK도 유료 계정도 없이 휴대폰을 호출하는 여섯 채널

채널은 여섯 가지가 제공되며 이것이 전부입니다. 하지 않는 것과 그 이유는 [HotLoop 로드맵](/ko/roadmap/)의 "알림"을 참조하십시오. 어느 것도 벤더 SDK나 유료 계정이 필요 없습니다. 클라우드 연동은 운영자가 설정하는 선택적 외부 연결이며, 앱이 실행되는 데 필요한 적은 없습니다.

- **ntfy**: 알람을 곧바로 HotLoop에 확인하는 **Acknowledge** 버튼이 달린 휴대폰 푸시입니다. 무료이며, 서버는 인터넷 없이 플랜트 네트워크에서 운영할 수 있습니다. "Acknowledge 버튼이 있는 ntfy 푸시 설정하기"를 참조하십시오.
- **Gotify**: 인터넷 없이 동작하는 무료 셀프 호스팅 푸시입니다. 버튼도 iPhone 앱도 없으므로 호출만 하고 응답은 받지 않습니다. "인터넷이 없는 플랜트에서 Gotify 푸시 설정하기"를 참조하십시오.
- **문자 메시지**: EmberNET 전화 시스템(Rung)을 통한 SMS입니다. 목록에 넣은 번호마다 알람의 우선순위, 이름, 메시지, 출처가 담긴 짧은 문자 한 통이 갑니다. 버튼이 없으므로 호출만 합니다. "이미 운영 중인 전화 시스템으로 알람 문자 보내기"를 참조하십시오.
- **Discord webhook**: Discord 채널의 임베드이며 우선순위로 색이 정해지고 태그, 값, 한계, 구역, 라인이 들어갑니다. URL을 붙여 넣으면 동작하며 Critical 알람은 역할을 멘션할 수 있습니다. 버튼은 없습니다. "Discord는 채널을 호출하고 Acknowledge와 Shelve 누름을 받습니다"를 참조하십시오.
- **Discord 봇**: 같은 메시지에 알람에 작용하고 누른 사람을 기록하는 **Acknowledge**와 **Shelve** 버튼이 붙습니다. 누름은 HotLoop이 Discord로 여는 연결로 돌아오므로 플랜트에 공개 주소가 필요 없습니다. "Discord는 채널을 호출하고 Acknowledge와 Shelve 누름을 받습니다"를 참조하십시오.
- **Webhook**: 설정된 URL로 HotLoop 고유의 JSON 본문을 POST합니다. 필드는 `alarmId`, `name`, `priority`, `priorityLabel`, `message`, `deviceId`, `tagName`, `raisedAt`, `event`입니다. `event`는 `raised`이며 에스컬레이션이면 `escalated`입니다. 보낸 JSON을 받는 것이면 무엇과도 동작합니다. 작은 HTTP 리스너 뒤의 자체 스크립트, Node-RED, 워크플로 도구의 "아무 webhook이나 받기" 트리거 등입니다. ntfy 토픽으로 향하게 하면 날것의 JSON을 텍스트로 호출하므로, 대신 ntfy 채널을 쓰십시오. 요약("속도 제한과 요약" 참조)은 `event`가 `summary`이며, 그 안의 모든 알람을 나열하는 `alarms` 목록이 있습니다.

Webhook은 자기 형식의 본문을 원하는 서비스에는 맞지 않습니다. Discord는 `content`나 `embeds`가 없으므로 400으로 답합니다. Slack, Teams, Google Chat은 자체 텍스트 필드를 원합니다. Pushover는 `token`, `user`, `message` 필드를, PagerDuty의 Events API는 `routing_key`, `event_action`, `payload`를 원합니다. Discord에는 Discord가 기대하는 본문을 만들어 주는 Discord 채널을 쓰십시오.

- **SMTP 이메일**: 이미 운영 중인 릴레이로 보냅니다. 회사 메일 서버, 공급자의 SMTP 엔드포인트, 자체 호스팅 릴레이 어느 것이든 됩니다. API 키도 벤더 라이브러리도 필요 없고 HotLoop이 직접 만드는 일반 텍스트 메시지뿐입니다. 많은 휴대폰이 이메일을 그 자체로 푸시로 보여 줍니다. 많은 호출 도구가 이메일-SMS 브리지 주소도 연락 방법으로 받으므로, 이 채널 하나로 살 것 없이 "휴대폰 호출"의 대부분을 다룹니다.

## 알람이 가는 곳: 설정

모든 채널은 기본으로 켜져 있으며 보낼 곳이 생길 때까지 대기합니다. 대상이 없는 활성 채널이 HotLoop의 시작을 막는 일은 없으며, 기다리면서 그렇게 알립니다. 관리자는 Settings의 "Where alarms and readings go"에서 각 채널의 대상을 줍니다.

- webhook URL - 이메일 릴레이와 수신자 - ntfy 서버와 토픽 - Gotify 서버와 토큰 - Discord webhook URL - Discord 봇의 토큰과 채널 - 엣지 퍼블리셔의 브로커와 Sparkplug 그룹

각 채널은 무엇을 하고 있는지(전송 중, 대상 대기 중, 꺼짐)와 무엇이 빠졌는지 보여 줍니다.

- 알람 채널은 설정을 저장하는 순간 적용됩니다. 디스패처가 그 자리에서 다시 만들어지고, 이전 채널이 붙잡고 있던 것이 먼저 나가며, Discord 봇의 연결은 새 연결을 열기 전에 닫힙니다. 그러면 **테스트 전송**(`POST /api/notify/test`)이 방금 저장한 채널에 도달합니다.
- 엣지 퍼블리셔는 큐 파일과 Sparkplug 노드를 소유하므로, 대상은 HotLoop이 시작할 때 읽습니다. 화면에는 "Saved, applies when HotLoop restarts"라고 표시됩니다.
- 거기에 저장한 값이 차트나 환경 변수보다 우선하며, 차트나 환경 변수는 초기값만 줍니다. 비워 둔 값은 저장된 값을 유지하고, 지우기는 그 값을 제거합니다. 시크릿(웹훅 URL, ntfy 토픽, 토큰, 비밀번호)은 다시 표시되지 않고 설정 여부만 표시되며, HotLoop에 비밀 키가 있으면 데이터베이스에 봉인되어 저장됩니다.
- 대상은 저장하기 전에 시작할 때 환경을 검사하는 것과 같은 방식으로 검사되며, 잘못된 대상은 무엇이 잘못되었는지(값은 절대 아님)를 알려 주며 거부됩니다.
- 채널별 스위치는 그 채널을 완전히 끕니다. 꺼짐은 채널도 전송도 없다는 뜻입니다.
- `GET /api/destinations`와 `PUT /api/destinations/{kind}`가 라우트이며, PUT에는 `settings.write`가 필요합니다. [HTTP API](/ko/iot/api/)를 참조하십시오.

## webhook URL이 어떤 로그에도 나오지 않게 하기

많은 수신자에게 URL은 비밀번호입니다. Discord는 토큰을 경로(`/api/webhooks/{id}/{token}`)에 넣고, ntfy는 `?auth=`로 받으며, Google Chat은 `?key=`와 `?token=`입니다. URL을 가진 사람은 누구든 채널에 글을 올릴 수 있습니다. 그래서 전송이 실패할 때 오류에는 스킴과 호스트만 나오고 그 밖의 것은 나오지 않습니다.

```
webhook request to https://discord.com failed: context deadline exceeded
webhook https://ntfy.example.com returned 401 Unauthorized
```

같은 문구가 로그, 감사 이벤트, `POST /api/notify/test` 응답에 나옵니다. 호스트면 어느 수신자가 고장 났는지 알기에 충분하며, 경로와 쿼리는 프로세스 밖으로 나가지 않습니다. 시작할 때 검증에 실패한 URL도 그 오류에서 반복되지 않습니다. URL을 보려면 설정한 곳의 `HOTLOOP_NOTIFY_WEBHOOK_URL`을 읽으십시오.

## Acknowledge 버튼이 있는 ntfy 푸시 설정하기

[ntfy](https://ntfy.sh)는 발행/구독 방식의 푸시 서버입니다. HotLoop은 각 알람을 토픽에 발행하고, 휴대폰의 ntfy 앱이 그것을 구독합니다.

1. 서버를 운영하거나 ntfy.sh를 사용합니다. 플랜트 네트워크에서는 직접 운영하고(`binwiederhier/ntfy`, 컨테이너 하나) 단단히 잠그십시오. `auth-default-access: deny-all`을 설정하고, HotLoop이 토픽에 쓸 수 있는 사용자와 사람마다 그것을 읽을 수 있는 사용자를 만듭니다. ntfy.sh나 누구나 닿을 수 있는 서버에서는 **토픽 이름이 비밀번호입니다.** 추측하는 사람은 누구든 알람을 읽기 때문입니다. 길고 무작위로 만드십시오. 2. HotLoop에 그 사용자의 액세스 토큰(`ntfy token add hotloop`) 또는 사용자 이름과 비밀번호를 줍니다. 3. `HOTLOOP_PUBLIC_URL`을 휴대폰이 HotLoop에 닿는 주소로 설정합니다. 예를 들어 `https://hotloop.plant.example`입니다. 이것이 없으면 알림은 도착하지만 Acknowledge 버튼도 탭해서 여는 동작도 없습니다. 휴대폰이 어느 쪽이든 보낼 곳이 없기 때문입니다. 4. 설정하고 다시 시작합니다.

```
HOTLOOP_NOTIFY_ENABLED=true
HOTLOOP_NOTIFY_NTFY_ENABLED=true
HOTLOOP_NOTIFY_NTFY_URL=https://ntfy.plant.example
HOTLOOP_NOTIFY_NTFY_TOPIC=boiler-house-alarms
HOTLOOP_NOTIFY_NTFY_TOKEN=tk_...
HOTLOOP_PUBLIC_URL=https://hotloop.plant.example
```

5. `POST /api/notify/test`는 테스트 알림을 보냅니다. 확인할 알람이 없으므로 Acknowledge 버튼은 없습니다.

URL은 서버만입니다. 토픽은 별도 설정에 넣으며 URL에는 넣지 않습니다. 그래야 HotLoop이 어느 부분이 비밀인지 알아, 모든 오류, 로그 줄, 감사 이벤트에서 빼 둡니다.

도착하는 내용은 다음과 같습니다.

| <span class="sr-only">세부 정보</span> | <span class="sr-only">세부 정보</span> |
|---|---|
| 제목 | 알람 이름 |
| 본문 | 알람 메시지, 우선순위, 발생 위치(`device/tag`), 발생 시각 |
| 우선순위 | 위험 5(최대. Android에서는 허용하면 방해 금지 모드를 뚫을 수 있습니다), 높음 4, 보통 3, 낮음 2 |
| 태그 | 심각도별 이모지와 단어로 된 우선순위이며, 휴대폰 목록을 훑어볼 수 있게 합니다 |
| 탭 | `HOTLOOP_PUBLIC_URL`이 설정되어 있으면 HotLoop 알람 목록을 엽니다 |
| 버튼 | `HOTLOOP_PUBLIC_URL`이 설정되어 있으면 **확인**. "확인 링크"를 참고하십시오 |

### 인터넷이 없는 플랜트에서의 iPhone과 ntfy

Android는 인터넷이 전혀 없어도 동작합니다. ntfy 앱은 서버와 자체 연결을 유지하며 플랜트 Wi-Fi로 모든 메시지를 즉시 받습니다.

iPhone에는 한 단계가 더 있습니다. Apple은 푸시를 자사 서버(APNs)를 통해서만 허용하며, APNs와 통신할 수 있는 것은 ntfy.sh뿐입니다. 자체 호스팅 서버에 `upstream-base-url: https://ntfy.sh`를 설정하십시오. 그러면 서버는 메시지 내용 없이 "이 토픽에 무언가 도착했다"는 폴링 요청만 ntfy.sh에 전달합니다. ntfy.sh가 휴대폰을 깨우고, 휴대폰은 메시지를 사용자의 서버에서 가져옵니다. 인터넷이 없는 플랜트에서 iPhone은 앱을 열었을 때 자체 호스팅 ntfy 메시지를 봅니다. 에어갭 플랜트에서 iPhone을 쓰는 사람이 있습니까? 릴레이를 통한 이메일로 호출하거나, 플랜트가 닿을 수 있다면 Discord로 호출하십시오. Gotify에는 iPhone 앱이 아예 없습니다.

Acknowledge 버튼은 휴대폰에서 `HOTLOOP_PUBLIC_URL`로 가는 요청입니다. 휴대폰에는 플랜트 Wi-Fi나 VPN을 통해 그 주소로 가는 경로가 필요합니다. 두 플랫폼에서 똑같이 동작합니다.

## 인터넷이 없는 플랜트에서 Gotify 푸시 설정하기

[Gotify](https://gotify.net)는 Android 앱이 있는 작은 자체 호스팅 푸시 서버입니다. 인터넷도 어디의 계정도 필요 없습니다.

1. `gotify/server`를 실행하고 웹 UI에 로그인합니다.
2. **Apps**에서 HotLoop이라는 애플리케이션을 만들고 토큰을 복사합니다.
3. 설정하고 다시 시작합니다.

```
HOTLOOP_NOTIFY_ENABLED=true
HOTLOOP_NOTIFY_GOTIFY_ENABLED=true
HOTLOOP_NOTIFY_GOTIFY_URL=https://gotify.plant.example
HOTLOOP_NOTIFY_GOTIFY_TOKEN=A...
HOTLOOP_PUBLIC_URL=https://hotloop.plant.example
```

토큰은 `X-Gotify-Key` 헤더에 들어갑니다. `?token=`으로 URL에 들어가는 일은 없습니다. 그러면 모든 프록시의 액세스 로그에 남기 때문입니다.

우선순위는 Android 앱이 그것으로 하는 일에 대응합니다. Critical 10과 High 8은 높은 중요도이며 소리와 헤드업 팝업이 따릅니다. Medium 5는 소리가 나는 일반 알림이고 Low 2는 무음입니다. 메시지는 Markdown이며 알람 이름은 굵게, 세부 사항은 목록으로 나옵니다. 알람 자체의 텍스트는 이스케이프되므로 별표가 든 이름도 그 이름대로 읽힙니다. `HOTLOOP_PUBLIC_URL`이 설정되어 있으면 탭할 때 HotLoop의 알람 목록이 열립니다.

**HotLoop에서 확인.** Gotify 알림에는 동작 버튼이 없으며, 일반 GET으로 확인하는 링크로 가짜 버튼을 만들지도 않습니다. 링크 미리보기와 보안 스캐너는 스스로 링크를 엽니다. 로봇이 알람을 확인해서는 안 됩니다. Gotify에는 **iPhone 앱도 없습니다**.

## 이미 운영 중인 전화 시스템으로 알람 문자 보내기

HotLoop은 이미 운영 중인 전화 시스템 Rung을 통해 문자를 보내며 통신사와 직접 통신하지 않습니다. **Settings > Where alarms and readings go** 아래에서 **Text message**를 열고 세 가지를 입력합니다.

- **Phone system endpoint**: Rung의 문자 엔드포인트입니다. EmberNET에서 파드는 Flux 이름의 DNS가 없으므로, HotLoop은 EmberNET의 Flux 터널을 앱 옆에서 실행합니다(차트의 Flux 사이드카이며 기본으로 켜져 있고, Store가 그 릴리스의 Flux 신원을 만들면 시작합니다). 신원이 없는 설치는 평소처럼 시작해서 동작하며, 터널도 문자도 없습니다.
- **Token**: Rung이 이 배포를 위해 발급한 토큰입니다. 비밀이며 다시는 표시되지 않습니다.
- **Phone numbers**: 쉼표로 구분하며 미국 또는 캐나다 번호를 어떤 형식으로든 쓸 수 있습니다(`216-555-0100`, `+1 216 555 0100`).

채널의 우선순위(기본은 High) 이상인 알람마다 모든 번호에 문자 한 통이 갑니다. 예는 `Critical: Battery voltage very low, Battery at 41.20 V, below 42 V (shunt/battery_voltage)`입니다. 문자는 450자에서 잘리며, 요약은 처음 세 알람의 이름을 대고 나머지는 개수로 알립니다. Rung이 거부한 번호가 다른 번호를 막지 않습니다. 오류는 몇 건이 실패했는지 알려 주며 어느 번호인지는 알리지 않습니다. 차트는 같은 설정을 `notify.sms`(`url`, `token` 또는 `existingSecret`, `to`, `minPriority`)로 받습니다. 환경에서는 `HOTLOOP_NOTIFY_SMS_URL`, `_TOKEN`, `_TO`, `_MIN_PRIORITY`, `_ENABLED`입니다.

## Discord는 채널을 호출하고 Acknowledge와 Shelve 누름을 받습니다

Discord는 두 가지 방식이 있습니다. webhook은 호출기이므로 URL을 붙여 넣으면 알람이 채널에 도착합니다. 봇은 양방향이며 같은 메시지에 **Acknowledge**와 **Shelve** 버튼이 더해지고, 감사 기록에는 어느 사람이 눌렀는지 남습니다. 둘 다 플랜트가 인터넷으로 Discord에 닿아야 합니다. 즉 `discord.com`으로의 외부 HTTPS이며, 봇은 `*.discord.gg`로의 WebSocket이 더 필요합니다. 어느 쪽도 Discord가 플랜트에 닿을 필요는 없습니다.

### Discord 채널에 도착하는 것

| <span class="sr-only">세부 정보</span> | <span class="sr-only">세부 정보</span> |
|---|---|
| 텍스트 | `[Critical] Boiler Trip`이며 휴대폰 푸시 알림에 표시되는 내용입니다. 위험 알람에는 앞에 설정된 역할 호출이 붙습니다 |
| 임베드 제목 | 같은 내용이며, `HOTLOOP_PUBLIC_URL`이 설정되어 있으면 HotLoop 알람 목록으로 연결됩니다 |
| 색상 | 위험은 빨강, 높음은 주황, 보통은 노랑, 낮음은 파랑 |
| 설명 | 알람 메시지 |
| 필드 | 태그(`device/tag`), 값(알람을 발생시킨 측정값), 한계값(정의에서 가져온 `hi 90`), 구역 / 라인(장치에서 가져옴), 발생(읽는 사람 각자의 시간대로) |
| 푸터 | `HotLoop | <HOTLOOP_PLANT_NAME>`이며, 여러 플랜트가 있는 서버에서 구분할 수 있게 합니다(플랜트 이름이 없으면 `HotLoop`만) |
| 버튼(봇만) | 확인, 1시간 보류, HotLoop에서 열기 |

폭주는 다른 모든 채널과 마찬가지로 요약이 됩니다. 처음 다섯 개가 나가고, 메시지 하나가 나머지를 나열하며 다른 것의 개수를 알려서 개수가 잘리지 않습니다.

Discord는 너무 긴 메시지를 거부합니다. 텍스트 2000자, 제목 256자, 설명 4096자, 필드 25개, 전체 6000자입니다. 거부된 메시지는 나가지 않은 호출입니다. 그래서 HotLoop은 문자 경계에서 맞게 자르고 잘린 곳을 `...`로 표시합니다.

### 실수로 호출되는 사람은 없습니다

모든 메시지는 `allowed_mentions: {"parse": []}`와 함께 나갑니다. 이것이 없으면 Discord는 텍스트가 멘션하는 모든 것에 알림을 보내므로, 누군가 "@everyone tank overflow"라고 이름 붙인 알람이 서버 전체를 깨울 것입니다. 이것이 있으면 텍스트 안의 어떤 것도 아무도 호출하지 않습니다. 한 가지 예외는 Critical용으로 설정한 역할(`..._CRITICAL_ROLE`)입니다. 허용되는 유일한 멘션이며 Critical 알람이나 그것을 담은 요약에만 갑니다. 테스트 알림은 호출하지 않습니다. 알람 자체의 텍스트도 Markdown 이스케이프됩니다. `*`가 든 이름은 그 이름대로 읽히고, 이름 안의 `<@&role>`은 표시될 뿐 사용되지 않습니다.

호출이 동작하려면 역할이 멘션 가능해야 합니다. 서버의 역할 설정에서 **Allow anyone to @mention this role**을 켜십시오. 또는 봇에 **Mention @everyone, @here, and All Roles** 권한을 주십시오.

### Discord의 속도 제한과 차단

Discord는 "너무 빠름"을 429로 답하며 얼마나 기다릴지 알려 줍니다. 시간은 본문(`retry_after`, 밀리초 단위)과 `X-RateLimit-Reset-After`에 들어 있습니다. HotLoop은 통상의 세 번 시도와 30초 안에서 재시도 전에 그만큼 기다립니다("재시도" 참조). Discord가 거부하기 전에 예산이 소진되었다고 알리면(`X-RateLimit-Remaining: 0`), 다음 전송은 초기화를 기다리므로 429를 받지 않습니다.

Discord는 10분 동안 거부된 요청(401, 403, 429)이 10,000건 쌓인 주소를 차단합니다. 차단은 그 주소의 모든 Discord 연동을 함께 막습니다. 그래서 Discord가 **401, 403, 404**로 답하면 HotLoop은 그 요청 한 번 뒤에 **그 채널을 끕니다**. 그 응답은 잘못되었거나 삭제된 webhook, 잘못된 봇 토큰, 봇이 볼 수 없는 채널을 뜻합니다. HotLoop은 한 번 로그를 남깁니다. 그 뒤의 모든 알람은 요청 없이 거부되고 미전송으로 감사됩니다. 그래서 "누군가 통보받았는가"에는 여전히 답이 있습니다. 채널은 이유와 시각과 함께 `GET /api/diagnostics`의 `notify.channels` 아래에 나옵니다.

```json
{"channel": "discord-webhook", "broken": true,
 "reason": "discord webhook https://discord.com returned 404 Not Found: Unknown Webhook (Discord error 10015)",
 "since": "2026-09-27T03:00:01Z"}
```

설정을 고치고 HotLoop을 다시 시작하십시오. 500이나 무응답은 아무것도 끄지 않으며, HotLoop은 그것들을 다른 채널과 같이 재시도합니다.

### Discord webhook 설정하기

1. Discord에서 채널 설정(톱니)을 열고 **Integrations**, **Webhooks**, **New Webhook**을 선택합니다. 이름을 HotLoop으로 하고 **Copy Webhook URL**을 선택합니다. 2. 선택 사항: Critical에서 호출할 역할을 고릅니다. **Developer Mode**(User Settings, Advanced)를 켜고, Server Settings, Roles에서 그 역할을 오른쪽 클릭해 **Copy Role ID**를 선택합니다. 이름이 아니라 숫자입니다. 3. 설정하고 다시 시작합니다.

```
HOTLOOP_NOTIFY_ENABLED=true
HOTLOOP_NOTIFY_DISCORD_WEBHOOK_ENABLED=true
HOTLOOP_NOTIFY_DISCORD_WEBHOOK_URL=https://discord.com/api/webhooks/1234.../AbCd...
HOTLOOP_NOTIFY_DISCORD_WEBHOOK_CRITICAL_ROLE=123456789012345678
HOTLOOP_PUBLIC_URL=https://hotloop.plant.example
```

4. `POST /api/notify/test`는 테스트 메시지를 보냅니다.

**URL 전체가 비밀번호입니다.** 그것을 가진 사람은 누구든 webhook으로서 채널에 글을 올릴 수 있습니다. HotLoop은 그것을 결코 출력하지 않으므로 로그, 모든 오류, 모든 감사 이벤트, 모든 API 응답에 나오지 않습니다. 시작할 때 검증에 실패한 URL도 그 오류에서 반복되지 않습니다. Helm 차트에서는 Secret에 들어갑니다. 유출되면 Discord에서 webhook을 삭제하고 새로 만드십시오.

webhook은 무언가를 하는 버튼을 담을 수 없으므로 Acknowledge가 없습니다. 제목은 HotLoop의 알람 목록으로 연결됩니다. 버튼이 필요하면 봇을 쓰십시오.

### Acknowledge와 Shelve 버튼을 위한 Discord 봇 설정하기

1. [Discord developer portal](https://discord.com/developers/applications)에서 **New Application**을 선택하고 이름을 HotLoop으로 합니다. General Information 페이지의 **Application ID**가 초대 링크에 필요한 것입니다. 2. **Bot** 탭에서 **Reset Token**을 선택하고 복사하십시오. Discord는 한 번만 보여 주기 때문입니다. 그것이 `HOTLOOP_NOTIFY_DISCORD_BOT_TOKEN`입니다. 같은 페이지에서 **Public Bot**을 꺼서 본인만 서버에 추가할 수 있게 하고, 세 개의 **Privileged Gateway Intents**는 모두 꺼 둡니다. HotLoop은 Discord에 이벤트를 전혀 요청하지 않으며(intents 0), 버튼 누름은 상관없이 도착합니다. 3. 필요한 최소한으로 서버에 초대합니다. View Channels, Send Messages, Embed Links(권한 `19456`)이며 스코프는 `bot`뿐입니다.

```
https://discord.com/oauth2/authorize?client_id=<APPLICATION ID>&scope=bot&permissions=19456
```

   Critical 역할을 멘션할 수 없게 해 두었고 그대로 두고 싶다면 **Mention @everyone, @here, and All Roles**(`permissions=150528`)를 더하십시오. 누른 뒤 자신의 메시지를 편집하는 데는 권한이 필요 없습니다. 누름 자체를 통해 가기 때문입니다. 4. 채널 id를 복사합니다. Developer Mode를 켜고 채널을 오른쪽 클릭해 **Copy Channel ID**를 선택합니다. 채널이 비공개이면 봇의 역할을 추가합니다. 5. 버튼을 누를 수 있는 역할을 지정합니다. "Alarm ack" 같은 역할을 만들어 Discord에서 확인할 수 있는 사람에게 주고 그 id를 복사합니다. 보류는 알람을 한 시간 동안 목록에서 빼므로 별도 설정이 있습니다. 같은 역할이어도 더 좁은 역할이어도 됩니다. 6. 설정하고 다시 시작합니다.

```
HOTLOOP_NOTIFY_ENABLED=true
HOTLOOP_NOTIFY_DISCORD_BOT_ENABLED=true
HOTLOOP_NOTIFY_DISCORD_BOT_TOKEN=MTIz...
HOTLOOP_NOTIFY_DISCORD_BOT_CHANNEL=223456789012345678
HOTLOOP_NOTIFY_DISCORD_BOT_ACK_ROLES=323456789012345678
HOTLOOP_NOTIFY_DISCORD_BOT_SHELVE_ROLES=423456789012345678
HOTLOOP_NOTIFY_DISCORD_BOT_CRITICAL_ROLE=323456789012345678
HOTLOOP_PUBLIC_URL=https://hotloop.plant.example
```

7. 로그에 `connected to the Discord Gateway; Discord buttons work`가 나오고, `GET /api/diagnostics`는 `discord` 채널 아래에 `"gateway": {"connected": true}`를 보여 줍니다. `POST /api/notify/test`는 버튼 없는 테스트 메시지를 올립니다. 그 뒤에 알람이 없기 때문입니다.

**역할을 설정하기 전에는 아무도 아무것도 누를 수 없습니다.** `HOTLOOP_NOTIFY_DISCORD_BOT_ACK_ROLES` 또는 `_SHELVE_ROLES`가 비어 있으면 그 버튼의 모든 누름이 거부됩니다. 누른 사람에게는 어느 설정이 비었는지 알려 주며, HotLoop은 시작할 때도 그렇게 알립니다.

```
WARN NOBODY can acknowledge alarms from Discord, because HOTLOOP_NOTIFY_DISCORD_BOT_ACK_ROLES is empty...
```

서버의 누구나 누를 수 있는 버튼은 기본으로 내보낼 것이 못 됩니다. 서버에는 사람이 모이기 때문입니다.

**누가 눌렀는가.** Discord에서의 확인은 "acknowledged from Discord by alice (1010...)"라는 메모와 함께 `discord:<username>#<user id>` 아래 기록됩니다. Discord 사용자 이름은 바뀔 수 있지만 id는 바뀌지 않으므로 id를 씁니다. HotLoop 사용자로 기록하려면 대응시키십시오. `HOTLOOP_NOTIFY_DISCORD_BOT_USERS=101010101010101010=alice,202020202020202020=bob`. 대응은 행위자의 이름만 정합니다. 누를 수 있는 사람은 Discord 역할이 정하므로 HotLoop 사용자의 권한은 확인하지 않습니다.

**Shelve**는 `HOTLOOP_NOTIFY_DISCORD_BOT_SHELVE` 동안 보류하며, 기본은 한 시간이고 최대 24시간으로, 다른 보류와 같습니다. 메뉴가 아니라 고정된 시간입니다. 새벽 3시에는 알려진 한 가지를 하는 버튼 하나가 드롭다운보다 낫습니다. 정상으로 돌아온 알람은 거부합니다. 보류하면 다음 트립을 가리게 되기 때문입니다. 이미 보류된 알람도 거부합니다.

누른 뒤 메시지에는 누가 언제 무엇을 했는지 나오고 두 버튼은 회색이 됩니다. 다음에 채널을 여는 사람은 처리되었음을 알게 됩니다. 거부된 누름은 누른 사람에게만 이유와 함께 답합니다. HotLoop은 시스템 로그에도 기록합니다.

### 버튼 누름이 승인되는 방식

누름은 ntfy의 확인 링크("확인 링크" 참조)와 같은 구조를 쓰며, 누가 눌렀는지에 대한 Discord 자신의 말이 더해집니다.

- **버튼은 서명됩니다.** 각 버튼에는 확인 링크와 같은 시크릿으로 서명된 토큰이 있으며, 그 동작, 그 알람, 그 발생 시점에 대한 것입니다. 동작(확인 또는 보류)이 서명에 들어 있으므로 하나를 다른 것으로 재생할 수 없습니다. Discord는 버튼에 100자의 데이터를 허용하고 알람 id는 64자에 이를 수 있으므로, 이것은 같은 주장을 압축한 형태입니다. 발생 시각 8바이트, 만료 4바이트, 96비트 HMAC입니다. 위조하려면 96비트를 맞혀야 하고, 한 번 추측할 때마다 올바른 역할을 가진 서버 안에서 Discord 누름이 한 번 필요합니다.
- **누르는 사람이 지정한 역할을 가집니다.** Discord는 봇 자신의 인증된 연결로 누름과 함께 누른 사람의 역할을 봇에 알려 줍니다. 서버에서 역할을 줄 수 있는 사람은 누구나 이 역할도 줄 수 있으므로, 그 역할들을 실제 권한으로 다루십시오.
- **그 발생이 아직 현재입니다.** 엔진은 자체 잠금 아래에서 알람의 현재 발생이 버튼의 것인지 확인하므로, 어제의 메시지가 오늘의 트립을 확인할 수 없습니다.
- **한 번만.** ntfy든 Discord든 알림에서 한 발생에 대한 첫 동작이 기록되고 이후의 것은 모두 거부됩니다. 두 사람이 동시에 누르면 한 사람이 이기고 다른 사람은 그 사실을 듣습니다.
- **만료.** `HOTLOOP_NOTIFY_ACK_TTL`(12시간) 뒤에는 버튼이 동작하지 않으므로 대신 HotLoop에서 처리합니다.

봇 토큰은 봇 전체의 자격 증명입니다. HotLoop은 그것을 로그에 남기지 않으며 오류나 API 응답에 넣지 않습니다. Helm 차트에서는 Secret에 들어갑니다. 각 누름 자체의 인터랙션 토큰도 마찬가지이며, Discord는 봇에 답할 15분을 줍니다. 봇 토큰이 유출되면 developer portal에서 재설정하십시오.

### 누름을 실어 나르는 Discord Gateway 연결

누름은 Discord Gateway를 통해 도착합니다. HotLoop이 Discord로 열고 계속 열어 두는 WebSocket입니다. 클라이언트는 HotLoop 자체의 것이며 [gorilla/websocket](https://github.com/gorilla/websocket)(v1.5.3, 고정) 위에 있습니다. 이 모듈의 의존성에 이미 있었고, 작으며 Go에서 가장 많이 쓰이는 WebSocket 라이브러리입니다. discordgo 같은 Discord 라이브러리는 쓰지 않았습니다. Discord SDK 전체는 필요한 이벤트 하나보다 훨씬 크기 때문입니다. 이 프로젝트에는 벤더 SDK가 없습니다. 클라이언트는 다음을 합니다.

- intents 0으로 식별하므로 Discord는 누름 외에는 아무것도 보내지 않습니다.
- Discord가 주는 간격으로 하트비트를 보내고 하트비트 요청에는 즉시 답합니다. 확인되지 않은 하트비트는 죽은 연결로 칩니다.
- 끊김, Reconnect(op 7), 재개 가능한 Invalid Session(op 9) 뒤에 세션을 재개합니다. 다시 연결하는 동안의 누름은 재생되며 사라지지 않습니다. 재개할 수 없는 세션은 1초에서 5초를 기다렸다가 새 세션을 시작합니다.
- 식별은 5초에 한 번을 넘지 않게 합니다. Discord가 하루의 세션 시작을 다 썼다고 하면 초기화를 기다립니다.
- 1초에서 1분까지 두 배씩 늘어나는 백오프로 다시 연결합니다.
- 토큰이나 intents가 거부되면 완전히 멈추고 채널을 끄고 `/api/diagnostics`에 표시합니다. 영원히 다시 연결하지는 않습니다.

Discord는 봇에 누름에 답할 3초를 줍니다. HotLoop은 먼저 "받았다"(지연된 업데이트)로 답한 다음 작업을 합니다. 그 답은 HotLoop 복제본 둘이 한 번의 누름에 모두 동작하는 것도 막습니다. 둘 다 받고, Discord는 첫 답을 받아들이고 두 번째를 거부하며, 거부된 복제본은 멈춥니다. MCP 헬퍼(`--mcp-stdio`)로 실행될 때 HotLoop은 Gateway 연결을 전혀 열지 않으며 실제 것이 누름을 처리합니다.

## 속도 제한과 요약이 폭주가 중요한 알람 하나를 묻어 버리는 것을 막습니다

전원 순간 저하나 PLC 재부팅은 1초에 알람 마흔 개를 발생시킵니다. 알람마다 한 번씩 보내면 Discord webhook의 IP가 차단되고 ntfy의 IP별 한도에 걸립니다. 또한 중요한 알람 하나가 중요하지 않은 서른아홉 개 아래에 묻힙니다. 그래서 모든 채널에는 예산, 즉 토큰 버킷이 있습니다. 버스트는 한꺼번에 나가고, 그다음은 보충될 때마다 하나씩입니다.

| 채널 | 기본 버스트 | 이후 매 |
|---|---|---|
| ntfy | 10 | 5 s (ntfy.sh 자체 제한인 60 이하, 이후 IP당 5 s에 하나) |
| Gotify | 10 | 5 s |
| 문자 메시지 | 5 | 30초 (요약이 연속 알람을 대신함) |
| 웹훅 | 10 | 5 s |
| SMTP | 5 | 12 s |
| Discord 웹훅 | 5 | 2 s (Discord는 웹훅에 2 s당 약 5건, 채널에 분당 30개 메시지를 허용합니다) |
| Discord 봇 | 5 | 2 s |

`HOTLOOP_NOTIFY_<CHANNEL>_BURST`와 `HOTLOOP_NOTIFY_<CHANNEL>_REFILL`로 채널별로 바꿀 수 있습니다(`WEBHOOK`, `SMTP`, `NTFY`, `GOTIFY`, `DISCORD_WEBHOOK`, `DISCORD_BOT`).

예산이 허용하는 만큼은 곧바로 그대로 나갑니다. HotLoop은 나머지를 붙들고 있다가 다음 전송 시간이 되면 붙들린 모든 것이 **하나**의 요약으로 나갑니다.

```
7 more alarms raised in the last 12 s:
- [High] Line 3 Stopped
- [Critical] Boiler Trip
...
```

떨어지는 알람은 없습니다. 요약은 최대 25개까지 모두 이름을 대고 나머지는 개수로 알립니다("...and 13 more"). 심각도는 그 안의 최악 알람과 같습니다. 그에 대한 감사 이벤트는 그것이 대표한 모든 알람 id를 나열합니다. 확인할 단일 알람이 없으므로 Acknowledge 버튼은 없습니다. 붙들린 알람이 하나뿐이면 버튼까지 포함해 그 알람으로 나갑니다. 알람이 붙들려 있는 동안에는 예산이 돌아와도 새 알람이 배치에 합류합니다. 요약이 그 안의 어느 것보다 나중에 발생한 알람 뒤에 도착하는 일은 없습니다. 종료할 때는 아직 붙들린 것이 예산을 넘겨서라도 즉시 나갑니다. 한 번 더 보내는 것이 아무도 모르는 알람보다 낫습니다.

예산은 채널별이므로 SMTP 릴레이가 대기열에 쌓일 정도의 폭주가 ntfy를 붙들지 않습니다. 각 채널의 하한도 그대로 적용됩니다. Low 알람이 High 이상으로 설정된 채널의 요약에 들어가는 일은 없습니다.

## 재시도는 30초 안에 끝나고 실패를 보고합니다

429, 5xx, 또는 응답이 전혀 없는(거부, 리셋, 시간 초과) 전송은 다시 시도됩니다. 최대 세 번 시도하며 모두 첫 시도로부터 30초 안입니다. 수신자는 얼마나 기다릴지 말할 수 있습니다(`Retry-After`, 초 또는 날짜). HotLoop은 정확히 그만큼 기다립니다. 그렇지 않으면 1초, 다음에 2초를 기다립니다. HotLoop은 남은 30초보다 오래 기다리라는 수신자를 기다리지 않습니다. 즉시 실패를 보고하고 이유를 알립니다. 30초가 지나도 나가지 못한 호출은 로그와 감사 기록에 실패로 보고됩니다. 알람이 그대로 있는 채 몇 분 동안 조용히 재시도하는 것보다 낫습니다.

그 밖의 4xx(잘못된 토큰, 사용자가 쓸 수 없는 토픽, 잘못된 요청)는 재시도하지 않습니다. 누군가 설정을 고칠 때까지 매번 같은 답을 주기 때문입니다. Discord는 이미 거부된 요청을 계속 보내는 주소도 차단합니다.

`POST /api/notify/test`는 채널마다 정확히 한 번만 시도합니다. 테스트는 채널이 지금 무엇을 하는지 묻는 것이며, 재시도를 하면 불안정한 수신자가 멀쩡해 보이기 때문입니다.

## 확인 링크

ntfy 알림의 Acknowledge 버튼은 `HOTLOOP_PUBLIC_URL`의 `POST /api/notify/ack/{token}`으로 가는 요청입니다. 새벽 3시에 그것을 누르는 사람은 아무것에도 로그인하지 않았으므로 **토큰이 승인의 전부입니다.** 토큰이 위조할 수 없고, 범위가 좁고, 한 번만 쓰이고, 수명이 짧기 때문에 그것이 성립하며, HotLoop은 그 각각을 강제합니다.

- **위조할 수 없습니다.** 토큰은 주장(어느 알람인지, 언제 발생했는지, 어느 채널인지, 링크가 언제 만료되는지)과 그것을 서버 시크릿으로 만든 HMAC-SHA256입니다. 한 바이트라도 바꾸거나 다른 키로 서명하면 거부됩니다. 시크릿은 설정했다면 `HOTLOOP_NOTIFY_ACK_SECRET`입니다(32자 이상, `openssl rand -hex 32`). 설정하지 않으면 HotLoop이 처음 필요할 때 무작위 32바이트를 생성해 데이터베이스에 보관합니다(`settings` 테이블, 키 `notify.ackSecret`). 링크는 재시작을 넘어 계속 동작하며 모든 복제본이 같은 것을 씁니다. 설정 화면이나 어떤 API 응답에도 표시되지 않습니다. 데이터베이스의 다른 모든 것처럼 데이터베이스 백업에 들어 있습니다. 데이터베이스에 두고 싶지 않다면 Kubernetes Secret에서 변수를 설정하십시오(차트의 `notify.ackSecret.existingSecret`). 시크릿을 바꾸면 이미 보낸 모든 링크가 무효가 되며, 이것이 한꺼번에 모두 취소하는 방법이기도 합니다.
- **범위가 좁습니다.** 주장은 알람 하나와 **그것이 발생한 순간**을 지목합니다. 같은 알람의 어제 트립의 버튼이 아직 아무도 보지 못한 오늘의 것을 확인할 수 없습니다. 엔진은 확인과 같은 잠금 아래에서 알람의 현재 발생이 주장에 있는 것인지 확인합니다(`alarm.Engine.AckOccurrence`). 링크가 할 수 있는 것은 확인뿐입니다. 보류, 해제, 태그 쓰기, 무언가 읽기는 할 수 없으므로 유출된 링크가 할 수 있는 일은 버튼을 눌렀을 때 했을 일과 정확히 같습니다.
- **한 번만 씁니다.** 한 발생에 대한 링크의 첫 사용은 데이터베이스에 기록되고(`notify_ack_links`), 이후의 모든 사용은 거부됩니다. 새 발생 없이 알람이 다시 확인을 필요로 할 때도 마찬가지입니다. 알람이 알람 상태에서 보류되었다가 해제되어 미확인으로 돌아올 때 그렇습니다. 이것에는 알람 자체의 상태로는 부족하므로 기록이 결정합니다.
- **수명이 짧습니다.** 기본적으로 전송 12시간 뒤에 만료됩니다(`HOTLOOP_NOTIFY_ACK_TTL`, 최대 168h). "출근해서 볼게"에는 충분히 길고 스크린샷이 상시 자격 증명이 되지 않을 만큼 짧습니다.

성공한 누름은 알람 엔진을 거치는 일반적인 ISA-18.2 확인입니다. 알람 화면에서 한 것과 똑같이 알람 이벤트와 시스템 로그 항목으로 감사됩니다. 행위자는 `notify:ntfy`이고 메모는 "acknowledged from the ntfy notification"입니다. ntfy는 어느 휴대폰이 버튼을 눌렀는지 알려 주지 않습니다. 여러 사람이 토픽을 공유하면 감사 기록에는 사람이 아니라 휴대폰이 남습니다. Discord 봇은 사용자를 알며 사람을 기록합니다("Discord는 채널을 호출하고 Acknowledge와 Shelve 누름을 받습니다" 참조).

모든 거부에는 무엇이 잘못되었는지 답합니다. 시스템 로그에도 `notify:<channel>` 아래 기록되며, 어느 채널이 보냈는지 말할 수 없을 만큼 망가진 토큰은 `notify:ack-link`입니다. 조용히 아무것도 하지 않은 버튼은 아무도 누르지 않은 버튼과 같아 보이므로, 각 거부는 이유를 알립니다.

| 응답 | 이유 |
|---|---|
| 403 | 위조되었거나 변경되었거나 다른 비밀로 서명됨 |
| 410 | 진짜이지만 만료됨 |
| 409 | 이미 사용되었거나, 그 뒤 알람이 다시 발생했거나, 확인할 것이 남아 있지 않음 |
| 404 | 알람이 더 이상 없거나 확인 링크가 꺼져 있음 |

토큰은 유효한 동안 자격 증명입니다. HotLoop은 그것을 로그에 남기지 않고, 감사 이벤트에 넣지 않으며, 어떤 API에서도 돌려주지 않습니다. 토큰은 필연적으로 ntfy 메시지 안에 있으므로 ntfy 토픽을 읽을 수 있는 사람은 누구나 버튼을 누를 수 있습니다. 토픽을 단단히 잠그십시오.

엔드포인트는 `Access-Control-Allow-Origin: *`로 답합니다. 그래서 ntfy 웹 앱에서도 버튼이 동작하며, 웹 앱은 자신의 오리진에서 그것을 누릅니다. 이 경로에서는 쿠키나 세션을 읽지 않으므로 이것이 무언가를 내주는 것은 아닙니다.

## 에스컬레이션

N분 안에 아무도 알람을 확인하지 않으면 다음 사람에게 갑니다. 첫 호출은 언제나처럼 알람이 하한을 충족하는 모든 채널로 나갑니다. 에스컬레이션은 그 뒤, 알람이 미확인으로 남아 있는 동안 일어나는 일입니다. 아무도 들고 있지 않은 휴대폰으로 간 호출이 이것이 막으려는 실패입니다. 새벽 3시에 당직자는 자고 있고 알람은 그를 기다려 주지 않습니다.

**Settings, Alarm escalation**에서, 또는 API(`GET`과 `PUT /api/notify/escalation`)로 설정합니다. 사람들의 ntfy 토픽을 담고 누구를 깨울지 정하므로 관리자 전용입니다. HotLoop은 시작할 때 환경에서 채널을 읽습니다. 정책은 편집하는 데이터이며 저장하면 적용됩니다. 배포가 이미 설정한 채널, 즉 네 가지 푸시 채널과 webhook, 이메일을 씁니다.

### 정책

| 필드 | <span class="sr-only">세부 정보</span> |
|---|---|
| `enabled` | 켜기 전에는 꺼져 있습니다. 꺼진 정책은 아무것도 에스컬레이션하지 않습니다 |
| `minPriority` | 에스컬레이션되는 가장 낮은 심각도의 알람: `critical`, `high`, `medium`, `low`. 기본값은 `high`. 한 시간 동안 방치된 보통 알람은 작업 지시이지 새벽 3시의 전화가 아닙니다 |
| `contacts` | 사람들. 각각 `name`과 `ntfyTopic`, `emails` 또는 둘 다를 가집니다. 최대 50명 |
| `steps` | 최대 10개. 각각 `afterMinutes`(1에서 1440)와 알릴 대상을 가집니다. 이름으로 지정한 `contacts`, 이름으로 지정한 `channels`, 또는 둘 다 |
| `repeatEveryMinutes`, `repeatTimes` | 마지막 단계 뒤에 이 간격으로 이 횟수만큼 더 다시 보냅니다(최대 20). 둘 다 0이면 반복하지 않습니다 |

**사람**은 자기만의 알림을 받습니다. 그 사람의 `ntfyTopic`은 이 HotLoop이 이미 발행하는 ntfy 서버의, 같은 로그인으로 쓰는 토픽입니다. 그 사람의 휴대폰은 자기만의 토픽을 구독합니다. `emails`는 HotLoop이 이미 가진 SMTP 릴레이를 통해 갑니다. 토픽이 있는 사람에게는 ntfy 설정이, 주소가 있는 사람에게는 이메일 설정이 필요합니다. 둘 중 하나가 없으면 HotLoop은 정책을 거부하고 그렇게 알립니다. 누구나 닿을 수 있는 서버에서 토픽은 비밀번호이므로 길고 무작위로 만드십시오. API는 토픽을 관리자에게만 보여 줍니다. 로그북, 시스템 로그, 오류에는 결코 나타나지 않습니다.

스텝의 **채널**은 배포 자체의 것(`ntfy`, `gotify`, `smtp`, `webhook`, `discord-webhook`, `discord`) 중 하나입니다. 거기 있는 모든 사람에게 닿습니다. 예를 들면 공유 Discord 채널, 팀이 함께 쓰는 Gotify 앱, 호출하는 무언가로 가는 webhook입니다. 스텝이 설정하지 않은 채널을 지목하면 HotLoop은 정책을 거부합니다. 응답에는 가진 것의 목록이 들어 있습니다.

### 각 에스컬레이션 스텝이 나가는 때

스텝은 앞의 것으로부터 `afterMinutes` 뒤에 도래합니다. 첫 스텝은 알람이 발생한 뒤 `afterMinutes`입니다. 발생 시점으로부터의 합이며 마지막 전송이 끝난 시점으로부터가 아닙니다. 느린 릴레이나 재시작이 작성한 일정을 늘이는 일은 없습니다. 스텝이 5와 10이고 15분 반복이 두 번이면 다음과 같습니다.

```
 0 min  alarm raised: the first page, as always
 5 min  step 1
15 min  step 2
30 min  step 2 again (repeat 1)
45 min  step 2 again (repeat 2), and that is the last
```

### 에스컬레이션을 멈추는 것

체인은 알람 하나의 한 번의 발생을 다룹니다. 다음 중 하나가 일어나면 이유를 적은 행과 함께 멈춥니다.

- **누군가 확인합니다.** 어디서든 가능합니다. 알람 화면, ntfy나 Discord의 Acknowledge 버튼, API, 자동화입니다. 모두 알람 엔진에서 끝나며, 각 스텝이 나가기 전에 에스컬레이터는 엔진에 이 발생이 아직 미확인인지 묻습니다. 늦게 도착한 훅이 이미 누군가 답한 알람을 호출하는 일은 없습니다.
- **정상으로 돌아옵니다.** 알람은 누군가 확인할 때까지 알람 목록에 남고, 저절로 고쳐진 일 때문에 아무도 깨지 않습니다. 이것은 우리가 내린 결정이며, 다르게 하려면 하한이나 스텝을 바꾸십시오.
- **보류됩니다.**
- **다시 트립합니다.** 이것은 자신의 체인을 가진 새 발생이며 자신의 발생으로부터 세므로, 어제의 체인이 오늘의 알람을 호출하는 일은 없습니다.

스텝 1이 도래하기 전에 누군가 답한 알람은 에스컬레이션 기록에 아무 흔적도 남기지 않습니다. 그것은 시스템이 제대로 동작한다는 뜻입니다.

### 휴대폰에서 에스컬레이션이 보이는 모습

에스컬레이션은 제목을 바꾸고 한 줄을 더한 알람 자체의 알림입니다.

```
NOT ACKNOWLEDGED 15 min: Boiler Trip
Nobody has acknowledged this alarm in 15 minutes (step 2 of 4). boiler/Pressure hi 90 (now 95)
```

알람의 우선순위를 유지하므로 Critical은 Android에서 여전히 최고 우선순위입니다. ntfy와 Discord에서는 첫 호출과 같은 서명된 Acknowledge 버튼이 붙습니다("확인 링크" 참조). 깨워진 사람은 통보받은 그 자리에서 확인합니다. Gotify와 이메일에는 버튼이 없습니다. webhook에는 `event`가 `escalated`로 설정된 HotLoop의 평소 JSON이 갑니다.

공유 채널은 다른 채널과 같이 속도가 조절됩니다("속도 제한과 요약" 참조). 알람 마흔 개를 미확인으로 남기는 전원 저하는 "40 alarms nobody has acknowledged"라는 하나의 요약으로 에스컬레이션됩니다. 마흔 번의 호출과 차단이 되는 일은 없습니다. 개인의 알림은 그 자체로 별개의 전송입니다.

### 모든 에스컬레이션의 감사 기록

모든 에스컬레이션은 알람 자체 기록의 한 행이며, [로그북](/ko/iot/logbook/)이 읽는 것입니다. 추가 설정 없이 행위자 `escalation`으로 알람 아래에 기록되어 나타납니다.

```
alarm Boiler Trip escalated: boiler/Pressure hi 90 (now 95) (note: step 1 of 2: nobody acknowledged it in 5 min; notified Ana (email), Ana (ntfy))
alarm Boiler Trip escalation-ended: boiler/Pressure hi 90 (now 95) (note: escalation stopped after 1 sent: acknowledged by notify:ntfy)
```

`GET /api/alarms/events`와 로그북의 `alarm` 종류는 같은 행을 `escalated`와 `escalation-ended` 유형으로 담고 있습니다. 아무에게도 닿지 못한 스텝은 대문자로(`NOBODY WAS REACHED`) 그렇게 말하고 그 뒤에 각 실패를 붙입니다. 그래도 체인은 다음 스텝으로 계속됩니다. 죽은 릴레이 하나가 다른 경로로 나가는 호출을 멈추는 일은 없습니다. 정책을 저장한 것은 토픽을 뺀 채 시스템 로그에 남습니다.

### 에스컬레이션은 재시작을 견딥니다

체인은 메모리에 있으며, 새벽 3시에 한창일 때의 재시작이 그것을 잃어서는 안 됩니다. HotLoop은 시작할 때 아직 미확인인 모든 알람을 살펴봅니다. 그 발생에 대해 감사 행이 몇 스텝이 나갔다고 하는지 읽습니다. 거기서부터 계속하므로 스텝 1을 다시 보내는 일도 스텝 2를 건너뛰는 일도 없습니다. HotLoop이 멈춰 있는 동안 도래한 스텝은 돌아온 뒤 처음 몇 초 안에 나갑니다. 프로세스가 죽었을 때 진행 중이던 스텝은 두 번 나갈 수 있습니다. 알람에 대해서는 이쪽이 틀려도 되는 올바른 방향입니다.

저장된 정책은 저장한 뒤에 발생한 알람에 적용됩니다. 재시작하면 언제 발생했든 아직 미확인인 모든 알람을 이어받습니다.

Gateway가 에스컬레이션을 실행합니다. `--mcp-stdio` 헬퍼는 하지 않으므로 두 프로세스가 한 알람을 에스컬레이션하는 일은 없습니다.

## SMTP 이메일은 스스로 TLS로 업그레이드합니다

릴레이가 그 확장을 알리면, 아래 설정이 무엇이든 채널은 STARTTLS로 자동으로 TLS로 업그레이드합니다. Go 자체의 메일 라이브러리는 이미 TLS가 아닌 연결로 사용자 이름과 비밀번호를 보내기를 거부합니다. 이름이 글자 그대로 `localhost`인 서버도 거부합니다. 인증이 필요한 사실상 모든 실제 공급자는 587 포트의 STARTTLS나 465의 암묵적 TLS(아래 참조)를 요구합니다. Gmail, SendGrid, Mailgun, ISP의 릴레이가 포함됩니다. 격리된 네트워크의 인증 없는 릴레이는 STARTTLS를 건너뛸 수 있으며, 이 채널은 거기서 그것을 요구하지 않습니다.

`HOTLOOP_NOTIFY_SMTP_TLS`는 업그레이드를 켜지 않습니다. 업그레이드가 *없는 것*을 치명적인 실패로 바꿉니다. 이것을 설정했는데 STARTTLS가 알려지지 않으면 `Send`는 `AUTH`를 시도하기 전에 거부합니다. HotLoop은 우연히 `localhost`로 답하는 릴레이에 평문으로 인증하는 일이 결코 없습니다. `HOTLOOP_NOTIFY_SMTP_TLS_SKIP_VERIFY`는 자체 서명 인증서를 제시하는 릴레이를 위해 업그레이드에서 인증서 검증을 건너뜁니다. `HOTLOOP_EDGE_PUBLISH_TLS_SKIP_VERIFY`와 `HOTLOOP_FLEET_TLS_SKIP_VERIFY`는 각자의 MQTT 연결에 대해 같은 일을 합니다.

### 암시적 TLS, 465번 포트

465 포트의 릴레이는 첫 바이트부터 TLS를 기대하며(RFC 8314) 평문 인사도 업그레이드도 없습니다. HotLoop은 예전에 업그레이드만 했습니다. 465에서는 TLS 핸드셰이크를 기다리는 릴레이에 평문으로 말했고 전송은 실패했습니다. 이제 **465 포트는 암묵적 TLS**이고 다른 모든 포트는 전과 같이 STARTTLS이며, 건드릴 설정은 없습니다.

```
HOTLOOP_NOTIFY_SMTP_PORT=465
```

자체 포트에서 암묵적 TLS를 하거나 465에서 STARTTLS를 쓰는 릴레이에는 `HOTLOOP_NOTIFY_SMTP_IMPLICIT_TLS`를 쓰십시오. 거기에 `true`나 `false`를 설정하면 포트보다 우선합니다. Helm 차트에서는 `extraEnv` 아래에 설정합니다. 나머지는 양쪽이 같습니다. 사용자 이름과 비밀번호는 암호화된 연결로 갑니다. `HOTLOOP_NOTIFY_SMTP_TLS`는 그것으로 충족되므로 요구할 것이 없습니다. `HOTLOOP_NOTIFY_SMTP_TLS_SKIP_VERIFY`는 그 핸드셰이크의 인증서 확인을 건너뛰며, 끄지 않으면 릴레이의 인증서가 확인됩니다. 예약된 보고서는 같은 릴레이 설정과 같은 규칙을 씁니다.

핸드셰이크가 실패하면 오류가 그렇게 알리고 `HOTLOOP_NOTIFY_SMTP_IMPLICIT_TLS=false`를 이름으로 댑니다. 평문으로 시작하는 릴레이에는 그 설정이 필요합니다.

TLS 전용 리스너가 있는 실제 SMTP 서버 라이브러리에 대해 확인했습니다. 고정한 랩 버전 v1.31.2의 Mailpit을 `--smtp-require-tls`로 실행한 것에 대해서도 확인했습니다. 상용 공급자의 465 엔드포인트에 대해서는 확인하지 않았습니다.

## 알람 이메일과 예약 보고서는 하나의 SMTP 코드 경로를 공유합니다

4.14.0부터 알람 채널은 하나의 공용 메일 함수로 전송합니다. 선택적 첨부 파일이 있는 메시지 하나를 수신자 목록에 보냅니다. 예약 보고서([예약 보고서](/ko/gateway/reports/) 참조)는 CSV와 HTML 파일을 같은 함수로 보냅니다. 같은 릴레이 설정(`HOTLOOP_NOTIFY_SMTP_HOST`, `_PORT`, `_USERNAME`, `_PASSWORD`, `_FROM`, `_TLS`, `_TLS_SKIP_VERIFY`)을 씁니다. 연결, STARTTLS 업그레이드, 인증, 헤더에 무엇을 담을 수 있는지의 판단은 한 곳에서 이루어집니다. 공유되는 것은 릴레이뿐입니다. `HOTLOOP_NOTIFY_ENABLED`, `HOTLOOP_NOTIFY_SMTP_ENABLED`, `HOTLOOP_NOTIFY_SMTP_TO`는 알람에 관한 것이며, 보고서용으로 설정한 릴레이가 알람 채널을 켜지는 않습니다.

알람 이메일의 두 동작이 바뀌었으며 둘 다 안전 쪽입니다. HotLoop은 무엇이든 연결하기 전에 보낸 사람과 모든 수신자를 일반 주소로 검증합니다. 잘못된 것은 예전에는 릴레이에서 실패했습니다. 비ASCII 문자가 든 제목은 날것의 UTF-8이 아니라 RFC 2047 인코딩 단어로 전송됩니다. 제어 문자가 든 알람 이름은 공백으로 평탄화되며 거부되지 않습니다. 알람 이름이 무엇이든 호출은 나가야 하기 때문입니다.

## 우선순위 하한으로 채널마다 다른 알람 집합을 지켜봅니다

각 채널에는 자체 `MinPriority`가 있습니다. 채널이 여전히 발화하는 가장 덜 심각한 우선순위입니다. 알람 우선순위는 1(Critical, 가장 심각)부터 4(Low)까지이므로 "High 이상"은 `MinPriority = 2`입니다. 알람 자신의 우선순위 숫자가 하한 이하이면 그 알람은 채널의 하한을 충족합니다. Critical만으로 설정한 webhook과 Medium 이상으로 설정한 SMTP 릴레이는 같은 알람 엔진을 지켜봅니다. 서로 다른 알람 집합에 발화하며 그것들을 일치시키는 것은 없습니다.

## 알람 호출이 맡기는 것

**Settings에 저장한 채널은 곧바로 적용됩니다.** 관리자가 Settings에 대상을 저장하면 알람 채널이 그 자리에서 다시 만들어집니다. 다음 알람은 재시작 없이 새 대상을 씁니다. `HOTLOOP_NOTIFY_*`는 시작할 때 그 채널들의 초기값을 주며, Settings에 저장된 것이 우선합니다. 환경 변수를 바꾸려면 여전히 재시작이 필요합니다. `HOTLOOP_NOTIFY_ENABLED`를 false로 시작한 뒤 알림을 켜는 것도 재시작이 필요합니다. HotLoop은 시작할 때 알림이 켜져 있었을 때만 디스패처를 만듭니다. 엣지 퍼블리셔의 대상은 큐 파일과 Sparkplug 노드를 가지므로 재시작 시 적용됩니다. 에스컬레이션 정책은 편집하는 데이터이며 저장하면 적용됩니다("에스컬레이션" 참조).

**전용 테이블이 없습니다.** HotLoop은 성공이든 실패든 모든 알림 시도를 감사 이벤트로 씁니다. 모든 알람과 플릿 동작이 이미 기록하는 것과 같은 구조입니다. 이 규모의 기능에 전용 `notifications` 테이블은 필요 없습니다. 시스템 로그가 "알림이 전송되었고 성공했는가"에 이미 답합니다.

**영속 큐가 없습니다.** 재시도에는 한도가 있고(세 번, 30초, "재시도" 참조) 붙들린 알람은 요약이 나갈 때까지 메모리에 있습니다. 끝내 실패하는 호출은 기록되고 감사되며 디스패처는 다음으로 넘어갑니다. 아무도 확인하지 않은 알람은 호출이 도착했든 안 했든 알람 화면과 알람 이벤트 이력에 계속 보입니다. 알림은 알람 시스템 위의 편의이며 결코 그것의 대체가 아닙니다.

## 설정

| 변수 | 기본값 | <span class="sr-only">세부 정보</span> |
|---|---|---|
| `HOTLOOP_NOTIFY_ENABLED` | `false` | 이것을 설정하기 전에는 기능이 꺼져 있습니다 |
| `HOTLOOP_NOTIFY_WEBHOOK_ENABLED` | `false` | |
| `HOTLOOP_NOTIFY_WEBHOOK_URL` | n/a | 웹훅 채널을 켜면 필수. `http://` 또는 `https://`여야 합니다 |
| `HOTLOOP_NOTIFY_WEBHOOK_MIN_PRIORITY` | `high` | `critical`, `high`, `medium`, `low` 또는 `1`-`4` |
| `HOTLOOP_NOTIFY_SMTP_ENABLED` | `false` | |
| `HOTLOOP_NOTIFY_SMTP_HOST` | n/a | SMTP 채널을 켜면 필수 |
| `HOTLOOP_NOTIFY_SMTP_PORT` | `25` | |
| `HOTLOOP_NOTIFY_SMTP_USERNAME` / `_PASSWORD` | n/a | 선택. 익명 릴레이라면 둘 다 생략합니다 |
| `HOTLOOP_NOTIFY_SMTP_FROM` | n/a | SMTP 채널을 켜면 필수 |
| `HOTLOOP_NOTIFY_SMTP_TO` | n/a | SMTP 채널을 켜면 필수. 쉼표로 구분한 주소 |
| `HOTLOOP_NOTIFY_SMTP_TLS` | `false` | 릴레이가 STARTTLS를 제공하도록 요구합니다. 위의 "SMTP 이메일은 스스로 TLS로 업그레이드합니다"를 참고하십시오. STARTTLS는 이 설정과 관계없이 제공되면 자동으로 사용됩니다 |
| `HOTLOOP_NOTIFY_SMTP_TLS_SKIP_VERIFY` | `false` | STARTTLS 전환 시 또는 암시적 TLS 핸드셰이크 시 인증서 검증을 건너뜁니다. 배포별 선택 사항이며 기본으로 설정하지 마십시오 |
| `HOTLOOP_NOTIFY_SMTP_IMPLICIT_TLS` | 465번 포트면 `true`, 그 외 `false` | STARTTLS 대신 첫 바이트부터 TLS. "암시적 TLS, 465번 포트"를 참고하십시오. 포트를 무시하려면 설정합니다 |
| `HOTLOOP_NOTIFY_SMTP_MIN_PRIORITY` | `high` | 웹훅과 같은 값 |
| `HOTLOOP_NOTIFY_SMS_ENABLED` | `true` | URL, 토큰, 번호가 생길 때까지 채널은 대기 상태입니다 |
| `HOTLOOP_NOTIFY_SMS_URL` | 없음 | 필수. 전화 시스템의 문자 엔드포인트, `http://` 또는 `https://` |
| `HOTLOOP_NOTIFY_SMS_TOKEN` | 없음 | 필수. 전화 시스템이 이 배포를 위해 발급한 bearer 토큰 |
| `HOTLOOP_NOTIFY_SMS_TO` | 없음 | 필수. 쉼표로 구분한 전화번호 |
| `HOTLOOP_NOTIFY_SMS_MIN_PRIORITY` | `high` | 웹훅과 같은 값 |
| `HOTLOOP_NOTIFY_NTFY_ENABLED` | `false` | |
| `HOTLOOP_NOTIFY_NTFY_URL` | none | 필수. 서버만, `https://ntfy.example.com`, 경로 없이 |
| `HOTLOOP_NOTIFY_NTFY_TOPIC` | none | 필수. 영문자, 숫자, `-`, `_` 1자에서 64자. 공개 서버에서는 비밀번호입니다 |
| `HOTLOOP_NOTIFY_NTFY_TOKEN` | none | ntfy 액세스 토큰(`tk_...`)이며 bearer 토큰으로 전송됩니다 |
| `HOTLOOP_NOTIFY_NTFY_USERNAME` / `_PASSWORD` | none | 토큰 대신 기본 인증. 둘 다는 불가 |
| `HOTLOOP_NOTIFY_NTFY_ACK` | `true` | 모든 알람에 확인 버튼을 붙입니다(`HOTLOOP_PUBLIC_URL` 필요) |
| `HOTLOOP_NOTIFY_NTFY_MIN_PRIORITY` | `high` | 웹훅과 같은 값 |
| `HOTLOOP_NOTIFY_GOTIFY_ENABLED` | `false` | |
| `HOTLOOP_NOTIFY_GOTIFY_URL` | none | 필수. `https://gotify.example.com` |
| `HOTLOOP_NOTIFY_GOTIFY_TOKEN` | none | 필수. Gotify가 HotLoop용으로 준 애플리케이션 토큰 |
| `HOTLOOP_NOTIFY_GOTIFY_MIN_PRIORITY` | `high` | 웹훅과 같은 값 |
| `HOTLOOP_NOTIFY_DISCORD_WEBHOOK_ENABLED` | `false` | |
| `HOTLOOP_NOTIFY_DISCORD_WEBHOOK_URL` | none | 필수. Discord의 Copy Webhook URL이 주는 URL. 전체가 비밀번호입니다 |
| `HOTLOOP_NOTIFY_DISCORD_WEBHOOK_CRITICAL_ROLE` | none | 위험 알람에 호출할 역할 id |
| `HOTLOOP_NOTIFY_DISCORD_WEBHOOK_MIN_PRIORITY` | `high` | 웹훅과 같은 값 |
| `HOTLOOP_NOTIFY_DISCORD_BOT_ENABLED` | `false` | |
| `HOTLOOP_NOTIFY_DISCORD_BOT_TOKEN` | none | 필수. 봇의 토큰만, 앞에 `Bot `을 붙이지 않고 |
| `HOTLOOP_NOTIFY_DISCORD_BOT_CHANNEL` | none | 필수. 게시할 채널 id |
| `HOTLOOP_NOTIFY_DISCORD_BOT_ACK_ROLES` | none | 구성원이 확인을 누를 수 있는 역할 id를 쉼표로 구분. **비어 있으면 아무도 없음** |
| `HOTLOOP_NOTIFY_DISCORD_BOT_SHELVE_ROLES` | none | 보류에 대해 같음. **비어 있으면 아무도 없음** |
| `HOTLOOP_NOTIFY_DISCORD_BOT_USERS` | none | 쉼표로 구분한 `discordUserId=hotloopUser`: 동작을 HotLoop 이름으로 기록할 사람 |
| `HOTLOOP_NOTIFY_DISCORD_BOT_SHELVE` | `1h` | 보류가 보류하는 시간. 최대 `24h` |
| `HOTLOOP_NOTIFY_DISCORD_BOT_CRITICAL_ROLE` | none | 위험 알람에 호출할 역할 id |
| `HOTLOOP_NOTIFY_DISCORD_BOT_MIN_PRIORITY` | `high` | 웹훅과 같은 값 |
| `HOTLOOP_NOTIFY_DISCORD_API_URL` | `https://discord.com/api/v10` | 봇의 요청을 프록시로 보낼 때만 |
| `HOTLOOP_NOTIFY_<CHANNEL>_BURST` / `_REFILL` | 채널별 | 속도 제한. "속도 제한과 요약" 참고. `<CHANNEL>`은 `WEBHOOK`, `SMTP`, `NTFY`, `GOTIFY`, `DISCORD_WEBHOOK`, `DISCORD_BOT` 중 하나입니다 |
| `HOTLOOP_PUBLIC_URL` | none | 휴대폰이 HotLoop에 접속하는 주소(기본 경로 포함). 탭하여 열기와 확인 버튼에 필요합니다 |
| `HOTLOOP_NOTIFY_ACK_SECRET` | 생성됨 | 확인 링크에 서명합니다. 32자 이상. 설정하지 않으면 한 번 생성되어 데이터베이스에 보관됩니다 |
| `HOTLOOP_NOTIFY_ACK_TTL` | `12h` | 확인 링크가 동작하는 시간. 최대 `168h` |

Helm 차트에서 이것들은 `notify.ntfy`, `notify.gotify`, `notify.discordWebhook`, `notify.discordBot`, `notify.ackSecret`, `notify.ackTtl`과 최상위 `publicUrl` 아래에 있습니다. 토큰, 비밀번호, Discord webhook URL은 차트가 관리하는 Secret에 들어가거나, `existingSecret`으로 직접 지정한 것에 들어갑니다.

## API

| 경로 | 권한 | <span class="sr-only">세부 정보</span> |
|---|---|---|
| `POST /api/notify/test` | `notify.test` | 설정된 모든 채널로 합성 테스트 알림을 지금 바로 보냅니다 |
| `POST /api/notify/ack/{token}` | 없음. 토큰이 인증입니다 | 토큰이 발급된 알람 발생을 확인합니다. "확인 링크"를 참고하십시오 |
| `GET /api/notify/escalation` | `notify.escalation` | 에스컬레이션 정책, 단계가 지정할 수 있는 채널, 지금 열려 있는 체인. "에스컬레이션"을 참고하십시오 |
| `PUT /api/notify/escalation` | `notify.escalation` | 정책 전체를 교체합니다. 단계가 아무도 지정하지 않거나 설정되지 않은 채널을 지정하면 사유와 함께 거부됩니다 |
| `GET /api/diagnostics` | `status.read` | `notify.channels` 아래의 각 채널 상태: Discord가 거부했는지(이유와 시점 포함), Discord 봇의 Gateway 연결 |

`notify.escalation`은 같은 방식으로 관리자 전용이며, 정책을 읽는 데도 필요합니다. 정책에 사람들의 ntfy 토픽이 들어 있기 때문입니다.

`notify.test`는 관리자 전용입니다. 관리자 역할이 이미 가진 와일드카드가 그것을 부여하며, 운영자 역할의 권한 목록에는 일부러 없습니다. 실제 외부 메시지를 보내면 호출 서비스나 SMTP 릴레이가 허용하는 할당량을 소비합니다. 그래서 읽기보다 `fleet.restart`와 `fleet.config`에 가깝습니다. 그 둘도 관리자 전용이며 둘 다 지금 바깥 세상에 무언가를 합니다.

응답은 요청의 합격 또는 불합격 하나가 아니라 각 채널 자신의 결과를 보고합니다.

```json
{
  "results": [
    {"channel": "webhook", "success": true},
    {"channel": "smtp", "success": false, "error": "dial smtp server mail.example.com:587: i/o timeout"}
  ]
}
```

## 실행 대상

HotLoop은 실제 장비와 실제 서버에 대해 실행되었으며, 2026-11-17에는 베어메탈에서 실행되었습니다.
