---
title: "시리얼·텍스트 프로토콜 장치"
description: "AV 리시버, 프로젝터, 디스플레이, 매트릭스, 조명, 수영장 장비를 드라이버 하나로 연결하세요. 정의는 직접 쓰고, 테스트하고, 공유합니다."
---

모든 AV 리시버, 프로젝터, 수영장 컨트롤러는 저마다의 텍스트 프로토콜을 쓰므로 브랜드마다 드라이버를 만들면 끝이 없습니다. HotLoop에는 그 모두를 위한 드라이버가 하나 있으며 `serialdef`입니다. 프로토콜은 드라이버 밖에 있으며 HotLoop 안에서 쓰는 **정의**입니다. 작은 YAML 파일이 프레이밍을 담고, 선택 사항인 샌드박스 Lua 스크립트가 템플릿으로 표현할 수 없는 것을 담습니다. 정의를 저장하기 전에 테스트 벡터가 통과해야 합니다. 약 스물다섯 개의 패밀리가 함께 제공되며, 누구나 쓰고, 추가하고, 공유할 수 있습니다.

이 드라이버는 소켓이나 시리얼 포트를 통해 텍스트 줄이나 단순한 프레임으로 통신하는 설비를 다룹니다. AV 리시버, 프로젝터, 디스플레이, 매트릭스 스위처, 조명 프로세서, 수영장과 경보 컨트롤러가 포함됩니다.

## 네 단계로 텍스트 프로토콜 장치를 온라인으로 만들기

1. 프로토콜 `serialdef`로 장치를 추가합니다.
2. 주소는 이 표처럼 어디에 어떻게 연결할지 알려 줍니다.

| 주소 | 동작 |
|---|---|
| `192.168.1.40` 또는 `192.168.1.40:23` | 소켓 위의 텍스트 프로토콜, 포트를 지정하지 않으면 정의의 포트 사용 |
| `tcp://host:4999` | 같은 것을 명시적으로 표기한 것이며, 시리얼 어댑터의 일반 소켓 모드도 해당 |
| `rfc2217://host:4001` | RFC 2217을 쓰는 네트워크 어댑터의 시리얼 포트. 전송 속도, 데이터 비트, 패리티, 정지 비트가 어댑터로 전달되므로 정의의 설정이 회선에 반영됨 |
| `serial:/dev/ttyUSB0`, `/dev/ttyUSB0`, `COM3` | USB 어댑터 같은, 이 장비의 시리얼 포트 |

3. 옵션을 고릅니다. 예를 들면 `{"definition":"denon-avr-telnet"}`입니다. 3단계의 모든 옵션은 다음과 같습니다.

* `definition`은 ID입니다.
* `version`은 버전을 고정하며, 비어 있으면 최신입니다.
* `transport`(`type`, `port`, `baud`, `dataBits`, `parity`, `stopBits`)는 정의 자체의 회선 설정을 덮어씁니다.
* `username`, `password`, `setId`는 정의의 스크립트로 가며, 스크립트는 이를 `opts.username`, `opts.password`, `opts.id`로 읽습니다.
* `staleSeconds`는 그보다 오래된 상태를 불량으로 읽게 합니다.

4. 태그를 추가합니다. 태그의 주소는 정의가 읽는 **상태**(`power`, `volume`)입니다. 정의가 보내는 **동작**일 수도 있습니다. `action:power_on`과, 고정 파라미터가 있는 `action:output_set?id=3`이 그 예입니다. 정의 안의 동작이 그 상태를 `sets`한다고 말하지 않는 한 상태는 읽기 전용입니다. 그렇다면 태그에 쓰면 쓴 값과 함께 그 동작이 전송됩니다. Browse는 정의의 모든 상태와 동작을 나열합니다.

같은 정의가 소켓, 네트워크 시리얼 어댑터, USB 시리얼 포트에서 그대로 동작합니다. 바뀌는 것은 주소와 회선 설정뿐입니다. 장치는 회선이 살아 있는 채로 조용해질 수 있습니다. HotLoop은 장치가 가장 느린 폴링의 세 배 동안 아무 말도 하지 않으면 회선이 내려갔다고 봅니다. 그러면 런타임은 다른 모든 드라이버와 마찬가지로 다시 연결합니다.

Modbus는 텍스트 프로토콜이 아닙니다. HotLoop의 Modbus 드라이버는 이미 Modbus TCP, RTU, TCP로 터널링한 RTU를 씁니다. 그래서 Modbus 모드의 어댑터(USR-W610, Waveshare 게이트웨이, Elfin EW11)는 Modbus 장치입니다. 어댑터의 raw 모드와 RFC 2217 모드에는 텍스트 드라이버를 쓰십시오.

## 정의는 자체 증명을 가진 YAML 파일입니다

```yaml
id: denon-avr-telnet            # lower case; the name a device's options use
version: 1.0.0                  # semver; every save is a new version, never a replacement
label: Denon AVR (telnet or RS-232)
transport: { type: tcp, port: 23, baud: 9600 }     # tcp, rfc2217 or serial; the device can override
framing:
  encoding: ascii               # ascii, utf8 or binary
  terminator: "\r"              # ends a frame, both ways; send_terminator to differ
  idle_timeout_ms: 200          # or end a frame after this much silence
  gap_ms: 50                    # least time between two commands sent
checksum: none                  # none, sum8, neg8, xor8, crc16-modbus, crc16-xmodem, crc32
polling:
  - { command: "PW?", every_s: 30 }
map:
  - action: power_on
    format: "PWON"
  - action: volume_set
    format: "MV{volume:02d}"    # {name:03d}, {name:02x}, {name:.1f}, {name:s}; {{ and }} are braces
    param: volume               # what the one value written to a tag is called in the format
    sets: volume                # writing the tag called volume sends this
  - state: power
    match: "^PW(ON|STANDBY)$"   # a regular expression (Go's syntax)
    value: "$1"                 # default: group 1, or the whole match
tests:
  - { in: "PWON\r", state: { power: "ON" } }
  - { action: power_on, out: "PWON\r" }
```

정의가 표현할 수 있는 모든 것:

* **transport**: `type`, `port`, `baud`, `data_bits`, `parity`(`none`, `even`, `odd`), `stop_bits`.
* **framing**: `encoding`, `terminator`, `send_terminator`, `fixed_length`, `idle_timeout_ms`, `max_frame`, `gap_ms`, `reply_timeout_ms`. `max_frame`의 기본값은 4096이며 끝나지 않는 줄은 거기서 잘립니다. `reply_timeout_ms`의 기본값은 2000이며, 이 키들로 표현할 수 없는 프레이밍은 스크립트의 `frame()`이 담당합니다.
* **checksum**: 이름 또는 `{type, encode: raw|hex, lower}`. 체크섬은 보내는 것의 끝, 터미네이터 앞에 붙습니다. 받는 것에서는 확인되고 제거됩니다. 체크가 틀린 프레임은 버려지고 집계되며, 그 상태는 읽히지 않습니다. `verify: false`는 제거는 유지하고 확인은 그만둡니다.
* **connect**: 세션이 열릴 때마다 보내는 명령.
* **chat**: 장치가 줄을 끝내지 않고 남겨 두는 프롬프트(`login:`)에 답하는 `{match, send}` 쌍으로, 세션마다 한 번입니다.
* **keepalive**: 조용한 회선에서만 보내는 폴링.
* **polling**: `command`(체크섬과 종결자가 붙는 리터럴 텍스트) 또는 `action`(맵의 동작), `every_s`, 그리고 `reply`. `reply`는 응답이 일치해야 하는 식입니다.
* **map**: `action` 규칙(`format`, `param`, `sets`, `reply`)과 `state` 규칙(`match`, `value`, `lookup`). 상태 이름에는 매치가 찾은 것이 들어갑니다. `state: "zone${1}_volume"`처럼요. 프레임과 일치하는 모든 state 규칙이 그 상태를 설정하므로 프레임 하나가 여러 상태를 설정합니다.
* **ref**(폴링 항목이나 매핑 규칙에): 제조사 문서가 명령을 보여 주는 위치로, `p.<page>: <text>` 형식입니다. 문서화용이며 AI 작성기가 채웁니다.
* **discovery**: 장치를 찾는 방법에 대해 알려진 것(`method`, `name`). 장치를 설명하는 것이며 연결하는 것은 주소입니다.
* **tests**: 테스트 벡터. `{in, state}` 벡터는 바이트를 넣고(이진은 `in_hex`) 그 결과 상태를 검사합니다. `{in, ignored: true}` 벡터는 상태가 생기지 않음을 나타냅니다. `{in, dropped: true}` 벡터는 프레임이 거부됨(잘못된 체크섬)을 나타냅니다. `{action, params, out}` 벡터는 동작이 보내는 바이트를 검사합니다.
* **script**: Lua, 아래 참조.

HotLoop은 첫 번째만이 아니라 모든 문제를 한꺼번에 보고합니다. 다음은 오류입니다.

* 알 수 없는 키.
* 컴파일되지 않는 정규식.
* 채울 수 없는 필드가 있는 형식.
* HotLoop에 없는 체크섬.
* 테스트 벡터가 없는 정의.

## YAML로 표현할 수 없는 것은 Lua 스크립트를 추가합니다

길이가 앞에 붙은 헤더, 프레임 일부에 대한 체크섬, 이진 응답, JSON은 모두 스크립트가 필요합니다. 스크립트는 Lua 5.3이며 Go로 작성된 Lua가 실행하고 cgo도 C 라이브러리도 없습니다. Lua 5.3에는 프로토콜에 필요한 64비트 정수와 비트 연산자가 있습니다. `string.pack`과 `string.unpack`도 있습니다.

스크립트로의 모든 호출에는 CPU 틱, 메모리, 실제 시간의 예산이 주어집니다. 어느 하나라도 다 쓰면 VM은 스크립트가 어디에 있든 멈춥니다. `while true do end`, 끝나지 않는 패턴 매칭, 장비의 메모리가 다할 때까지 두 배로 늘리는 문자열을 막습니다. 오류에는 무엇이 원인인지 나옵니다. 프레임은 잃지만 드라이버와 다른 모든 연결은 유지됩니다.

스크립트에 보이는 것은 `base`, `string`, `table`, `math`, `utf8`뿐이며 다른 것은 없습니다. `io`, `os`, `package`, `debug`, `coroutine`이 없습니다. `load`, `dofile`, `loadfile`, `require`, `print`도 없습니다. 파일도 프로세스도 네트워크도 없고 더 많은 코드를 불러올 수도 없습니다. 바깥으로 나가는 유일한 길은 `hl`이며 `hl.sum8`, `hl.neg8`, `hl.xor8`을 제공합니다. `hl.crc16_modbus`, `hl.crc16_xmodem`, `hl.crc32`도 제공하며, 각각 원시 체크 바이트를 돌려줍니다. `hl.md5`, `hl.sha256`, `hl.hex`, `hl.unhex`, `hl.json_decode`, `hl.json_encode`, `hl.log`도 제공합니다. 장치는 `opts`(`opts.username`, `opts.password`, `opts.id`)로 스크립트에 전달됩니다.

훅은 모두 선택 사항이며 모두 전역 함수입니다.

| 훅 | 호출 시점 | 반환 |
|---|---|---|
| `frame(buf)` | 지금까지 받은 바이트와 함께 | `buf`의 몇 바이트가 완전한 프레임 하나인지. `0`은 더 필요함, 음수는 그만큼 버림 |
| `parse(frame)` | 각 프레임과 함께(체크섬은 이미 검사되어 제거됨) | `state = value` 테이블, 또는 없음 |
| `format(action, params)` | 맵 항목에 `format`이 없는 동작에 대해 | 보낼 바이트, 정확히(프레이밍은 스크립트가 담당) |
| `on_connect()` | 세션이 열릴 때 | 보낼 바이트 문자열 목록 |
| `prepare(text)` | 나가는 텍스트에 대해, 체크섬과 종결자 앞에서 | 보낼 텍스트: 길이 접두사, 로그인 토큰 |

호출당 한도: 5,000,000 틱, 16 MiB, 250 ms.

## 정의를 쓰고 실제 장치를 상대로 동작하는 것을 지켜보기

**Build, Serial protocols**가 라이브러리입니다. 무엇이 함께 제공되는지, 이 공장이 무엇을 쓰거나 설치했는지, 각각이 무엇을 말하는지, 누가 쓰는지 보여 줍니다. 열어서 편집합니다. 정의는 입력하는 동안 검사됩니다. 모든 문제가 표시되고, 모든 테스트 벡터가 드라이버 안에서 실행되는 것과 똑같이 실행됩니다. **정의는 테스트 벡터가 통과하기 전에는 저장할 수 없습니다**. 저장하면 항상 새 버전이 만들어지며, 파일 안의 버전은 최신 버전보다 높아야 합니다. 함께 제공되는 것은 읽기 전용이므로 바꾸려면 복사하십시오.

콘솔은 편집기 오른쪽에 있습니다. 주소를 주면 초안으로 연결합니다. 송수신된 모든 바이트(텍스트와 16진수), 프레임이 준 모든 상태, 모든 오류를 보여 줍니다. 터미네이터와 체크섬을 붙인 텍스트, 입력한 그대로의 텍스트, 16진수로 보낼 수 있습니다. 동작은 파라미터와 함께 보냅니다. 지정한 식과 일치하는 응답을 기다립니다. 이미 그 정의를 실행 중인 장치에 붙어서 그 장치 자신의 세션으로 지켜보고 보낼 수도 있습니다. 시리얼 포트나 클라이언트를 하나만 허용하는 장치는 두 번 열 수 없습니다. 콘솔은 설비에 바이트를 보내므로 `protocols.console`이며 admin입니다.

## 정의를 서명된 번들로 공유하기

정의는 **번들**로 전달되며, 번들에는 서명자의 서명이 붙습니다. `GET /api/protocols/defs/{id}/bundle`이 파일을 만들고 `POST /api/protocols/defs/import`가 설치합니다. 노드가 신뢰하는 서명자는 `HOTLOOP_PROTOCOL_SIGNERS`가 가리키는 파일에 있습니다. 한 줄에 `name base64-ed25519-public-key` 하나가 들어 있습니다.

서명이 확인된 번들은 **서명됨**으로 설치되며 함께 제공되는 것과 같은 신뢰로 실행됩니다. 서명이 없는 번들은 **커뮤니티**로 설치됩니다. 여전히 실행되지만 예산이 절반인 샌드박스 안에서, 자격 증명 없이 실행됩니다(`opts`에는 `id`만 들어 있습니다). 검토자가 서명할 때까지 그 배지를 답니다. 서명이 있는데 틀렸다면 거부됩니다. 여기서 저장한 정의는 공장 자신의 것이므로 사용자는 언제든 정의를 비공개로 둘 수 있습니다.

### App Store 라이브러리에서 검토된 정의 설치하기

EmberNET App Store는 정의의 **카탈로그**를 게시합니다. 인덱스는 `https://hotloop.io/protocols/index.json`이며 각 정의에는 `bundles/` 아래에 번들이 하나 있습니다. 스토어는 각각에 **ML-DSA-87**(FIPS 204)로 서명합니다. 스토어의 공개 키는 모든 HotLoop에 내장되어 있으므로 서명된 것은 설정 없이 신뢰됩니다. `HOTLOOP_PROTOCOL_SIGNERS`에 있는 기존 Ed25519 서명자도 대체 수단으로 동작합니다. 서명의 종류는 길이로 구분합니다.

**Build, Serial protocols, App Store library**는 카탈로그를 나열합니다. 각 항목이 포함되어 있는지, 설치되었는지, 업데이트가 있는지, 사용할 수 있는지 알려 줍니다. admin은 클릭으로 설치합니다. 노드는 무언가 저장하기 전에 번들의 체크섬을 인덱스와 대조하고 서명도 확인합니다. 저장할 때와 같은 테스트 벡터를 실행합니다. `HOTLOOP_PROTOCOL_CATALOGUE`로 노드가 미러를 가리키게 할 수 있습니다.

카탈로그에는 함께 제공되는 모든 정의가 들어 있으므로 뒤처진 노드도 스토어에 무엇이 있는지 볼 수 있습니다. 카탈로그에만 있는 정의(저장소의 `protocols/`, 예를 들어 `atlona-matrix`)도 들어 있습니다. 함께 제공되는 ID는 읽기 전용이므로 그 업데이트는 다음 릴리스와 함께 도착합니다. 카탈로그에만 있는 정의는 스스로 업데이트됩니다.

`protopublish publish`가 카탈로그를 씁니다. 모든 정의의 모든 테스트 벡터를 실행하고 실패하는 것은 거부합니다. 서명하고, 방금 만든 서명을 확인하고, 파일을 쓰며, 그것은 스토어의 사이트와 함께 게시됩니다.

공유는 반대 방향으로도 됩니다. 어떤 정의에서든 **Bundle**이 파일을 씁니다. 스토어의 검토가 서명 단계이므로 검토된 정의는 나머지와 똑같이 카탈로그에 도착합니다.

### 제조사의 프로토콜 문서로 정의 초안 만들기

**Build, Serial protocols**에서 **Draft with AI**를 고르고 그 정의가 무엇을 위한 것인지 말하십시오. 제조사의 프로토콜 문서, 즉 PDF나 텍스트 파일을 고릅니다. 노드는 명령 레퍼런스에 가장 가까운 페이지를 읽습니다. 모델에 정의와 테스트 벡터를 요청하고, 사람이 쓴 초안이 받는 것과 같은 검사를 그 초안에도 합니다. 초안은 해석되고, 일관되며, 모든 벡터가 통과합니다.

문서가 우선합니다. 초안의 모든 명령, 쿼리, 폴링 항목은 `ref: "p.8: MV80"`처럼 출처가 된 페이지를 인용합니다. 어떤 정의든 이 키를 가질 수 있으며 드라이버의 동작은 아무것도 바뀌지 않습니다. 초안은 모델에게 주어진 텍스트와 대조해 검사됩니다. 다음 중 하나라도 해당하면 명령의 이름을 붙여 모델에 돌려보냅니다.

* 명령에 인용이 없다.
* 명령이 모델에게 보여 주지 않은 페이지를 인용한다.
* 인용된 텍스트가 그 페이지에 없다.
* 명령 자체의 텍스트가 그 페이지에 없다.
* 터미네이터가 문서와 모순된다. 명령이 CR로 끝나고 어디에도 줄 바꿈이 없는데 터미네이터가 CR LF인 경우가 그 예입니다.

어느 검사든 실패한 초안은 무엇이 실패했는지와 함께 모델에 돌아가며, 최대 세 번까지 반복됩니다. 편집기에 열리는 것은 마지막 초안이며, 아직 문제가 있다면 그 문제도 함께 나옵니다. 사람이 이어받는 출발점입니다. 저장하기 전에 라이브 콘솔에서 장치를 상대로 시험해 보십시오.

세 가지 설정이 모델을 고릅니다.

* `HOTLOOP_AI_KEY`(또는 `HOTLOOP_AI_KEY_FILE`)가 키입니다.
* `HOTLOOP_AI_BASE_URL`은 OpenAI 호환 API이며 기본은 DeepInfra의 것입니다.
* `HOTLOOP_AI_MODEL`이 모델입니다. 문서는 그 서비스로 전송되며, 누군가 초안을 요청했을 때만 전송됩니다.

## 테스트 벡터가 있는 약 스물다섯 개 패밀리 중 하나로 시작하기

모든 정의는 통과해야 하는 테스트 벡터와 함께 제공됩니다. 약 스물다섯 개 제품군이 들어 있습니다.

| 제품군 | 통신 방식 |
|---|---|
| Denon AVR (`denon-avr-telnet`) | ASCII, CR, TCP 23, `PW`, `MV`와 그 반 단계, `MU`, `SI`, `ZM`, `MS` |
| Marantz AVR (`marantz-avr-telnet`) | Denon과 같은 명령 집합 |
| Onkyo, Integra, Pioneer (`onkyo-eiscp`) | eISCP, TCP 60128, 16바이트 헤더, 짧은 스크립트 |
| Yamaha YNCA (`yamaha-ynca`) | `@SUBUNIT:FUNCTION=VALUE`, CRLF, TCP 50000 |
| PJLink (`pjlink`) | ASCII, TCP 4352, md5 비밀번호 핸드셰이크, `POWR`, `AVMT`, `ERRA` 오류 응답 |
| Epson ESC/VP21 (`epson-escvp21`) | ASCII, CR, RS-232 |
| Sony ADCP (`sony-adcp-projector`) | ASCII, TCP 53595 |
| BenQ (`benq-projector-rs232`) | `\r*pow=on#\r` |
| Sony Bravia (`sony-bravia-simple-ip`) | Simple IP, 24바이트 줄, TCP 20060 |
| LG 상업용 (`lg-commercial-display`) | `ka 00 01`, 응답은 `x`로 끝남 |
| Samsung MDC (`samsung-mdc`) | 이진, 0xAA, 합계, 스크립트 |
| Lutron Integration (`lutron-integration`) | `#OUTPUT,3,1,75`, 텔넷 로그인 |
| Global Cache iTach (`globalcache-itach`) | ASCII, TCP 4998 |
| Russound RIO (`russound-rio`) | `GET`/`SET`/`WATCH`, TCP 9621 |
| Nuvo Grand Concerto (`nuvo-grand-concerto`) | `*Z1VOL33`, `#Z1,ON,SRC4,VOL60`, 57600 |
| Pentair IntelliCenter (`pentair-intellicenter`) | 줄바꿈으로 구분된 JSON, TCP 6681, 스크립트 |
| Jandy AquaLink RS (`jandy-aqualink-rs`) | RS Serial Adapter의 `#POOLTMP ?`와 `!00 POOLTMP = 75 F` |
| CoolMasterNet (`coolmasternet`) | `ls2`, `on L1.100` |
| Elk M1 (`elk-m1`) | `06as0066`, 길이와 두 자리 검사, 스크립트 |
| DSC IT-100 (`dsc-it100`) | 세 자리 명령, 두 자리 검사 |
| Extron SIS (`extron-sis`) | `2!`, `In2 All` |
| Kramer Protocol 3000 (`kramer-protocol-3000`) | `#ROUTE 1,1,2`, `~01@ROUTE 1,1,2 OK` |
| Victron VE.Direct (`victron-vedirect`) | 텍스트 모드, 한 줄에 필드 하나 |
| Anthem MRX (`anthem-mrx`) | `Z1POW1;` |
| Rotel (`rotel-ascii`) | `power_on!`, `power=on$` |

텍스트나 단순한 프레임으로 통신하는 그 밖의 장비는 편집기에서 장치를 상대로 직접 쓰는 정의가 됩니다. 전송 계층은 다른 사람이 작성한 소프트웨어를 상대로 실행해 보았습니다. [텍스트 및 시리얼 프로토콜](/ko/iot/protocols/)을 참고하세요.

## 어댑터 찾기와 회선 공유

**찾기.** 네트워크에서 능동 프로빙을 켜면 HotLoop이 시리얼 서버 자체의 검색을 보냅니다. 설정은 `HOTLOOP_NETDISC_PROBE_NETWORKS`이며 [네트워크 디스커버리](/ko/iot/network-discovery/)에서 다룹니다. 검색은 그 네트워크의 브로드캐스트 주소의 포트 48899로 UDP로 갑니다. 응답하는 것은 Discovered 화면의 발견이 됩니다. 하나는 USR IoT의 USR-W610(키워드 `www.usr.cn`, 설명서에서)입니다. 다른 하나는 Elfin 제품군의 기반이 되는 Hi-Flying 모듈(`HF-A11ASSISTHREAD`)입니다. HotLoop은 스캔하는 일이 없고, 지정받지 않은 네트워크에 묻는 일도 없습니다.

발견은 제안입니다. HotLoop은 어댑터의 시리얼 회선에 무엇이 있는지 알 수 없으므로 발견을 승인해도 장치는 만들어지지 않습니다. 카드에는 프로토콜 `serialdef`, 어댑터의 주소, 그 설비의 정의로 추가하라고 나옵니다. 라우터에서 포트를 여는 것은 없습니다. 노드가 LAN 안에서 어댑터에 접속하므로 어댑터의 통신은 LAN 안에 머뭅니다.

**회선 공유.** 시리얼 서버의 TCP 포트와 시리얼 포트는 한 번에 프로그램 하나만 쓰며, 그 프로그램은 HotLoop입니다. 장치 옵션에 `"virtualTty": "/run/hotloop/tty/avr"`를 설정하면 HotLoop이 그 경로에 시리얼 장치를 만듭니다.

* 의사 터미널로의 링크이며 Linux에서만 됩니다.
* 노드의 다른 프로그램이 `/dev/ttyUSB0`처럼 엽니다.
* 장치가 회선에서 하는 말이 HotLoop뿐 아니라 그들에게도 닿습니다.
* 그들이 쓰는 것은 같은 회선으로 나갑니다.

회선은 공유되는 것이지 독점되는 것이 아닙니다.

* 거기에 쓰는 프로그램은 HotLoop이 폴링하는 도중에 장치에 말을 거는 셈입니다.
* HotLoop에 대한 응답도 듣게 됩니다.
* 장치는 HotLoop이 다시 연결할 때마다 같은 경로에 다시 만들어집니다.
* 장치가 닫히면 제거됩니다.
* 이런 종류의 링크가 아닌 경로는 결코 대체되지 않습니다.
* 컨테이너에서는 다른 프로그램에 같은 디렉터리를 주십시오.
