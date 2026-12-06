---
title: "시리얼·텍스트 프로토콜 장치"
description: "AV 리시버, 프로젝터, 디스플레이, 매트릭스, 조명, 수영장 장비를 드라이버 하나로 연결하세요. 정의는 직접 쓰고, 테스트하고, 공유합니다."
sidebar:
  badge:
    text: Next release
    variant: caution
---

:::caution[다음 릴리스에 포함]
HotLoop core 4.25.7이 최신 릴리스이며, 이 페이지가 설명하는 내용은 아직 들어 있지 않습니다. 4.25.7을 설치해도 이 페이지와 일치하지 않습니다.
:::

많은 장비가 소켓이나 시리얼 포트로 텍스트 줄이나 단순한 프레임으로 통신합니다. AV 리시버, 프로젝터, 디스플레이, 매트릭스 스위처, 조명 프로세서, 수영장 및 경보 컨트롤러가 그렇습니다. HotLoop은 이 모두를 위한 드라이버를 `serialdef` 하나만 두며, 프로토콜은 드라이버 안에 없습니다. 프로토콜은 HotLoop 안에서 작성하는 **정의**입니다. 프레이밍을 위한 작은 YAML 파일이 있습니다. 템플릿이 표현하지 못하는 부분을 위한 선택형 샌드박스 Lua 스크립트가 있습니다. 저장 전에 통과해야 하는 테스트 벡터가 있습니다. 약 스물다섯 개 제품군이 기본 제공됩니다. 누구든 하나를 작성하고, 추가하고, 공유할 수 있습니다.

## 장치 추가하기

1. 프로토콜 `serialdef`로 장치를 추가합니다.
2. 주소는 이 표처럼 어디에 어떻게 연결할지 알려 줍니다.

| 주소 | 동작 |
|---|---|
| `192.168.1.40` 또는 `192.168.1.40:23` | 소켓 위의 텍스트 프로토콜, 포트를 지정하지 않으면 정의의 포트 사용 |
| `tcp://host:4999` | 같은 것을 명시적으로 표기한 것이며, 시리얼 어댑터의 일반 소켓 모드도 해당 |
| `rfc2217://host:4001` | RFC 2217을 쓰는 네트워크 어댑터의 시리얼 포트. 전송 속도, 데이터 비트, 패리티, 정지 비트가 어댑터로 전달되므로 정의의 설정이 회선에 반영됨 |
| `serial:/dev/ttyUSB0`, `/dev/ttyUSB0`, `COM3` | USB 어댑터 같은, 이 장비의 시리얼 포트 |

3. 옵션: `{"definition":"denon-avr-telnet"}`. 전체 목록이 이어집니다. `definition`은 id입니다. `version`은 버전을 고정하며, 비우면 최신입니다. `transport`(`type`, `port`, `baud`, `dataBits`, `parity`, `stopBits`)는 정의 자체의 회선 설정을 덮어씁니다. `username`, `password`, `setId`는 정의의 스크립트로 갑니다. 스크립트는 이를 `opts.username`, `opts.password`, `opts.id`로 읽습니다. `staleSeconds`는 그보다 오래된 상태를 불량으로 읽게 합니다.
4. 태그. 태그의 주소는 정의가 읽는 **상태**(`power`, `volume`)입니다. 또는 정의가 보낼 수 있는 **동작**입니다. 예는 `action:power_on`과 고정 매개변수가 있는 `action:output_set?id=3`입니다. 상태는 정의의 어떤 동작이 그것을 `sets`한다고 하지 않는 한 읽기 전용입니다. 그 경우 태그에 쓰면 쓴 값과 함께 그 동작이 전송됩니다. Browse는 정의의 모든 상태와 동작을 나열합니다.

같은 정의가 소켓, 네트워크 시리얼 어댑터, USB 시리얼 포트에서 바뀌지 않고 동작합니다. 바뀌는 것은 주소(와 회선 설정)뿐입니다. 회선은 연결되어 있는데 장치가 침묵한 경우는 끊긴 것으로 판단합니다. 장치가 가장 느린 폴링의 세 배 동안 아무 말이 없으면 그렇게 됩니다. 그러면 런타임은 모든 드라이버와 마찬가지로 다시 연결합니다.

Modbus는 텍스트 프로토콜이 아닙니다. HotLoop의 Modbus 드라이버는 이미 Modbus TCP, RTU, TCP로 터널링한 RTU를 지원합니다. 따라서 Modbus 모드의 어댑터(USR-W610, Waveshare 게이트웨이, Elfin EW11)는 Modbus 장치입니다. 텍스트 드라이버는 어댑터의 raw 모드와 RFC 2217 모드용입니다.

## 정의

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
* **framing**: `encoding`, `terminator`, `send_terminator`, `fixed_length`, `idle_timeout_ms`, `max_frame`, `gap_ms`, `reply_timeout_ms`. `max_frame`의 기본값은 4096이며, 끝나지 않는 줄은 거기서 잘립니다. `reply_timeout_ms`의 기본값은 2000입니다. 스크립트 `frame()`은 이들이 다루지 못하는 것을 프레이밍할 수 있습니다.
* **checksum**: 이름, 또는 `{type, encode: raw|hex, lower}`. 보내는 데이터에는 (종결자 앞에) 덧붙이고, 받는 데이터에서는 검사한 뒤 제거합니다. 검사에 실패한 프레임은 버려지고 집계되며, 그 상태는 읽지 않습니다. `verify: false`는 제거는 유지하고 검사는 건너뜁니다.
* **connect**: 세션이 열릴 때마다 보내는 명령. **chat**: 줄을 끝내지 않은 채 장치가 남기는 프롬프트(`login:`)에 세션당 한 번 응답하는 `{match, send}` 쌍. **keepalive**: 회선이 조용할 때만 보내는 폴링.
* **polling**: `command`(체크섬과 종결자가 붙는 리터럴 텍스트) 또는 `action`(맵의 동작), `every_s`, 그리고 `reply`. `reply`는 응답이 일치해야 하는 식입니다.
* **map**: `action` 규칙(`format`, `param`, `sets`, `reply`)과 `state` 규칙(`match`, `value`, `lookup`). 상태 이름에 일치한 내용을 담을 수 있습니다: `state: "zone${1}_volume"`. 프레임에 일치하는 모든 상태 규칙이 자신의 상태를 설정하므로 한 프레임이 여러 상태를 설정할 수 있습니다.
* **discovery**: 장치를 찾는 데 알려진 것(`method`, `name`). 설명만 하고, 연결은 주소가 합니다.
* **tests**: 테스트 벡터. `{in, state}` 벡터는 바이트를 넣고(이진은 `in_hex`) 그 결과 상태를 검사합니다. `{in, ignored: true}` 벡터는 상태가 생기지 않음을 나타냅니다. `{in, dropped: true}` 벡터는 프레임이 거부됨(잘못된 체크섬)을 나타냅니다. `{action, params, out}` 벡터는 동작이 보내는 바이트를 검사합니다.
* **script**: Lua, 아래 참조.

정의가 쓰는 키를 HotLoop이 모르면 오류입니다. 컴파일되지 않는 정규식도 오류입니다. 채울 수 없는 필드가 있는 형식도 오류입니다. 없는 체크섬도 오류입니다. 테스트 벡터가 없는 정의도 오류입니다. 첫 번째 문제만이 아니라 모든 문제가 보고됩니다.

## Lua 쪽

YAML로 표현하지 못하는 것을 위한 부분입니다. 길이 접두사가 붙은 헤더, 프레임 일부에 대한 체크섬, 이진 응답, JSON 등입니다. 스크립트는 Go로 작성된 Lua가 실행하는 Lua 5.3이며, cgo도 C 라이브러리도 쓰지 않습니다. Lua 5.3에는 프로토콜에 필요한 64비트 정수와 비트 연산자가 있습니다. `string.pack`과 `string.unpack`도 있습니다. 스크립트 호출마다 CPU 틱, 메모리, 실제 시간의 예산이 주어집니다. VM은 어디에 있든 어느 하나가 소진되는 순간 호출을 멈춥니다. `while true do end`와 끝나지 않는 패턴 매칭이 그 예입니다. 장비의 메모리가 바닥날 때까지 두 배로 늘어나는 문자열도 그렇습니다. 오류는 어느 것인지 알려 줍니다. 프레임은 사라지지만 드라이버와 다른 모든 연결은 계속 유지됩니다.

스크립트에는 `base`, `string`, `table`, `math`, `utf8`만 보이고 그 밖의 것은 없습니다. `io`, `os`, `package`, `debug`, `coroutine`이 없습니다. `load`, `dofile`, `loadfile`, `require`, `print`도 없습니다. 파일도 프로세스도 네트워크도 없고 코드를 더 불러올 방법도 없습니다. 밖으로 나가는 유일한 길은 `hl`입니다. `hl.sum8`, `hl.neg8`, `hl.xor8`를 제공합니다. `hl.crc16_modbus`, `hl.crc16_xmodem`, `hl.crc32`를 제공합니다. 각각 원시 체크 바이트를 반환합니다. `hl.md5`, `hl.sha256`, `hl.hex`, `hl.unhex`, `hl.json_decode`, `hl.json_encode`, `hl.log`도 제공합니다. 장치 정보는 `opts`(`opts.username`, `opts.password`, `opts.id`)로 전달됩니다.

훅은 모두 선택 사항이며 모두 전역 함수입니다.

| 훅 | 호출 시점 | 반환 |
|---|---|---|
| `frame(buf)` | 지금까지 받은 바이트와 함께 | `buf`의 몇 바이트가 완전한 프레임 하나인지. `0`은 더 필요함, 음수는 그만큼 버림 |
| `parse(frame)` | 각 프레임과 함께(체크섬은 이미 검사되어 제거됨) | `state = value` 테이블, 또는 없음 |
| `format(action, params)` | 맵 항목에 `format`이 없는 동작에 대해 | 보낼 바이트, 정확히(프레이밍은 스크립트가 담당) |
| `on_connect()` | 세션이 열릴 때 | 보낼 바이트 문자열 목록 |
| `prepare(text)` | 나가는 텍스트에 대해, 체크섬과 종결자 앞에서 | 보낼 텍스트: 길이 접두사, 로그인 토큰 |

호출당 한도: 5,000,000 틱, 16 MiB, 250 ms.

## 편집기와 라이브 콘솔

**Build, Serial protocols**가 라이브러리입니다. 기본 제공되는 것, 이 설비가 작성하거나 설치한 것, 각각이 무엇과 통신하는지, 누가 쓰는지를 보여 줍니다. 하나를 열어 편집하세요. 정의는 입력하는 동안 검사됩니다. 모든 문제가 표시되고, 모든 테스트 벡터가 드라이버에서 실행되는 것과 똑같이 실행됩니다. **테스트 벡터가 통과하기 전에는 정의를 저장할 수 없습니다**. 저장하면 항상 새 버전이 만들어지며, 파일의 버전은 최신 버전보다 높아야 합니다. 기본 제공되는 정의는 읽기 전용이므로, 바꾸려면 복사하세요.

콘솔은 편집기 오른쪽에 있습니다. 주소를 주면 초안으로 연결합니다. 송수신한 모든 바이트(텍스트와 hex), 프레임이 만든 모든 상태, 모든 오류를 보여 줍니다. 텍스트를 보냅니다(종결자와 체크섬이 붙음, "입력한 그대로"와 hex도 가능). 매개변수가 있는 동작을 보냅니다. 지정한 식과 일치하는 응답을 기다립니다. 또는 이미 정의를 실행 중인 장치에 연결해 그 장치의 세션으로 관찰하고 보낼 수 있습니다. 시리얼 포트나 클라이언트를 하나만 허용하는 장치는 두 번 열 수 없습니다. 콘솔은 장비에 바이트를 보내므로 `protocols.console`이며 관리자용입니다.

## 공유

정의는 **번들**로 이동합니다. `GET /api/protocols/defs/{id}/bundle`이 파일을 만듭니다. `POST /api/protocols/defs/import`가 하나를 설치합니다. 번들에는 서명자의 서명이 들어 있습니다. 노드가 신뢰하는 서명자는 `HOTLOOP_PROTOCOL_SIGNERS`가 가리키는 파일에 있습니다. 한 줄에 `name base64-ed25519-public-key` 하나가 들어 있습니다. 서명이 확인되는 번들은 **signed**로 설치되어 기본 제공 정의와 같은 신뢰로 실행됩니다. 서명이 없는 번들은 **community**로 설치됩니다. 그래도 실행되지만 예산이 절반인 샌드박스에서 자격 증명 없이(`opts`에는 `id`만 있음) 실행됩니다. 검토자가 서명할 때까지 배지가 붙습니다. 서명이 있는데 틀린 경우에는 거부됩니다. 사용자는 언제든 정의를 비공개로 둘 수 있습니다. 여기에 저장한 정의는 설비 자체의 것입니다.

## 기본 제공 목록

모든 정의는 통과해야 하는 테스트 벡터와 함께 제공됩니다. 약 스물다섯 개 제품군이 들어 있습니다.

| 제품군 | 통신 방식 |
|---|---|
| Denon AVR (`denon-avr-telnet`) | ASCII, CR, TCP 23 |
| Marantz AVR (`marantz-avr-telnet`) | Denon과 같은 명령 집합 |
| Onkyo, Integra, Pioneer (`onkyo-eiscp`) | eISCP, TCP 60128, 16바이트 헤더, 짧은 스크립트 |
| Yamaha YNCA (`yamaha-ynca`) | `@SUBUNIT:FUNCTION=VALUE`, CRLF, TCP 50000 |
| PJLink (`pjlink`) | ASCII, TCP 4352, md5 비밀번호 핸드셰이크 포함 |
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
