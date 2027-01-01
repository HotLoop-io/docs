---
title: "npm 없는 플러그인"
description: "플러그인은 메모리 상한, 타임아웃, 디스크립터를 가진 서명된 WebAssembly 모듈이며, 허락하지 않으면 호스트에 접근할 수 없습니다."
---

Node-RED 커뮤니티 노드는 npm 패키지입니다. 장비에 Node.js가 필요하고, 설치되면 런타임 자체의 프로세스 안에서 그 프로세스가 닿을 수 있는 모든 것과 함께 실행됩니다. Flow는 다른 종류의 플러그인을 실행합니다. 플러그인은 메모리 상한과 타임아웃이 있는 샌드박스 안의 WebAssembly 모듈입니다. 에디터가 대화상자를 그리는 디스크립터가 함께 제공되고, 서명되어 있습니다. 호스트 접근은 플러그인이 요청하고 사용자가 허용할 때만 얻습니다.

이는 사용자에게 세 가지를 뜻합니다. 플러그인이 실행되기 전에 계약 전체를 JSON 파일 하나에서 읽습니다. 장비는 사용자가 고른 키로 서명되지 않은 것은 모두 거부합니다. 버그가 있는 플러그인이 일으키는 최악의 일은 자신의 메시지를 실패시키는 것입니다.

## 플러그인이란

`<data.dir>/plugins/`(또는 `plugins.dir`) 아래에 플러그인 이름을 딴 디렉터리가 있고, 세 개의 파일이 들어 있습니다.

```
plugins/
  moving-average/
    plugin.wasm     the module
    plugin.json     the descriptor: name, dialog, capabilities, limits
    plugin.sig      an ed25519 signature over both
```

각 플러그인은 팔레트의 Function 섹션에서 노드 타입 하나, `wasm-<name>`이 됩니다. 플러그인은 Flow가 시작할 때 읽으므로, 추가하거나 바꾸려면 재시작이 필요합니다. 메시지를 처리하는 시점에는 아무것도 읽지 않습니다.

### 모듈

ABI는 [README](/ko/flow/sandboxes/)에 있는 것과 같습니다. `hotloop_flow_process`와 `hotloop_flow_alloc`는 필수이고 `hotloop_flow_free`는 선택이며, 모든 것은 JSON으로 오갑니다. 게스트는 `{"msg": {...}, "config": {...}}`를 받고 `{"send": [[msgs for output 0], [msgs for output 1]], "status": {...}, "error": "...", "logs": [...]}`를 반환합니다. 게스트는 HTTP In 노드가 붙이는 응답 핸들이나 바이너리 버퍼처럼 순수 JSON이 아닌 메시지 속성은 받지 않습니다. 노드가 그것을 보관했다가, 게스트가 그 속성을 직접 설정하지 않은 한, 게스트가 보내는 모든 메시지에 다시 붙입니다. 그래서 플러그인은 HTTP In과 HTTP Response 사이에 놓일 수 있습니다. `config`는 노드의 대화상자에 담긴 값입니다. `error`는 메시지를 Catch 노드로 실패시키며, 그 전에 보낸 것은 그대로 전송됩니다.

모듈은 WASI를 임포트할 수 있고, 컨텍스트 기능을 선언했다면 아래 두 컨텍스트 함수도 임포트할 수 있습니다. 그 밖의 임포트는 플러그인을 불러올 때 거부되며, 거부 메시지에 해당 임포트가 명시됩니다.

### 디스크립터

`plugin.json`은 엄격하게 읽습니다. Flow가 모르는 필드는 거부되므로, 철자가 틀린 `"capabilites"`는 잡히고 조용히 아무것도 요청하지 않은 플러그인이 되는 일이 없습니다.

| 필드 | <span class="sr-only">세부 정보</span> |
|---|---|
| `format` | `1`. 필수. |
| `name` | 소문자, 숫자, 하이픈, 최대 40자, 문자로 시작. `plugins.grants`와 플로 파일이 쓰는 이름이므로 디렉터리 이름과 일치해야 합니다. |
| `version` | 필수. 노드의 도움말과 `GET /plugins`에 표시됩니다. |
| `label`, `description`, `help` | 팔레트 라벨, 한 줄 설명, 정보 사이드바용 Markdown. |
| `inputs`, `outputs` | 입력은 1이어야 합니다. 출력은 0에서 16, 기본값 1. |
| `props` | 대화상자. 내장 노드가 쓰는 것과 같은 속성 선언이며, 종류는 `string`, `text`, `number`, `bool`, `select`, `json`, `list`입니다. 자격 증명, 설정 노드 참조, 코드 편집기 종류는 거부됩니다. 플러그인이 다룰 일이 아니기 때문입니다. |
| `capabilities` | 요청하는 호스트 접근. |
| `limits` | 기본으로 원하는 `memoryMiB`와 `timeoutMs`. |

편집기는 브라우저에 플러그인의 코드를 전혀 올리지 않고 `props`로 대화상자를 그립니다. 모든 플러그인 노드에는 이름, 메모리 한도, 타임아웃 필드도 붙습니다. 이 세 이름은 예약되어 있습니다.

## 한도, 그리고 트랩은 어떻게 보이는가

플러그인 노드마다 자체 메모리 상한과 타임아웃이 있습니다. 플러그인의 디스크립터가 기본값을 정하며, 아무 말이 없으면 16 MiB와 1초입니다. 노드는 대화상자에서 이를 바꿀 수 있습니다. `plugins.maxMemoryMiB`(64)와 `plugins.maxTimeout`(5s)는 장비가 허용하는 최대치입니다. 장비가 허용하는 것보다 많이 요청하는 노드는 배포를 실패시키고 어느 설정을 올려야 하는지 알려 줍니다.

상한을 넘어 커진 게스트는 트랩에 걸립니다. 타임아웃에도 계속 실행 중인 게스트는 중지됩니다. 어느 경우든 메시지는 가장 가까운 Catch 노드로 갑니다. 인스턴스는 폐기되어 다음 메시지는 깨끗한 상태로 시작하며, 다른 노드는 건드리지 않습니다. Catch 노드가 `msg.error.message`에서 보는 내용은 다음과 같습니다.

```
plugin hog: wasm guest exceeded its memory limit (calling hotloop_flow_process): wasm error: out of bounds memory access
plugin spin: wasm guest timed out while calling hotloop_flow_process
```

상한은 미리 확보됩니다. 상한이 64 MiB인 노드는 인스턴스가 존재하는 동안 게스트가 건드리든 말든 Go 힙 64 MiB를 계상합니다. 버퍼를 복사해서 키우면 호스트가 잠시 상한의 몇 배를 쥐게 됩니다. 이를 증명하는 테스트는 호출 하나가 전체적으로 할당한 양을 측정합니다(상한 256 MiB에 256 MiB). 또한 트랩 뒤에 힙이 시작한 곳으로 돌아왔는지도 확인합니다. 그러니 상한은 입력할 수 있는 가장 큰 숫자가 아니라 플러그인에 필요한 값으로 정하십시오.

## Capability

기능이 없으면 접근도 없습니다. 각 기능은 디스크립터가 요청하고 `plugins.grants`가 그 플러그인에 이름으로 부여할 때 연결됩니다.

| Capability | 제공하는 것 | 없을 때 |
|---|---|---|
| `clock` | 실제 벽시계와 단조 시계. | 게스트는 2022-01-01에 시작하고 플랜트의 시계와 무관한 대체 시계를 봅니다. |
| `random` | 운영체제의 난수 바이트. | 매번 같은 고정된 순서. |
| `context.flow` | 노드가 속한 플로 자신의 플로 컨텍스트 읽기와 쓰기. | 컨텍스트 함수가 존재하지 않습니다. |
| `context.global` | 글로벌 컨텍스트 읽기와 쓰기. | 같습니다. |

```yaml
plugins:
  trustedKeys: ["ed25519:..."]
  grants:
    stamp: [clock]
    remember: [context.flow]
```

허용되지 않은 것을 요청해도 메시지를 처리할 때 실패하지 않고, 배포가 실패합니다. 아무것도 기록되기 전에 플로가 422로 거부되고, 실행 중인 플로는 알아차리지 못하며, 메시지에는 노드와 추가할 줄이 명시됩니다.

```
the deploy was refused because of its plugins: node stamp (n1) is a wasm-stamp: the plugin asks for host access the operator has not granted: clock. Add it to plugins.grants.stamp, or remove the capability from the plugin
```

롤백도 배포이므로, 그 이후 권한이 회수된 플러그인을 쓰는 플로로의 롤백도 같은 방식으로 거부됩니다. 설치되어 있지만 허용되지 않은 플러그인도 팔레트에는 표시되며, 도움말에 그 기능이 나옵니다.

### 컨텍스트 함수

컨텍스트 기능을 선언한 게스트는 모듈 `hotloop_flow`에서 다음을 임포트할 수 있습니다. 값은 JSON으로 오갑니다.

```
context_get(scope i32, keyPtr i32, keyLen i32, outPtr i32, outCap i32) -> i32
context_set(scope i32, keyPtr i32, keyLen i32, valPtr i32, valLen i32) -> i32
```

스코프는 플로가 `0`, 글로벌이 `1`입니다. `context_get`은 JSON의 길이를 반환하고 `outCap`에 들어가면 그것을 씁니다. 제공한 것보다 많이 받은 게스트는 더 큰 버퍼로 다시 시도합니다. 없는 키는 `-1`이고 `-2`는 거부입니다. 거부에는 허용되지 않은 스코프, 잘못된 키나 JSON, 그리고 스토어가 거절한 경우가 포함됩니다. 게스트는 허용되지 않은 스코프를 시도만으로 읽을 수 없습니다.

## 서명, 그리고 게시자를 신뢰하기

플러그인은 ed25519 키로 서명됩니다. 서명은 모듈만이 아니라 두 파일을 모두 덮습니다. 플러그인이 접근을 요청하는 곳이 디스크립터이기 때문입니다. 모듈만 서명하면 디렉터리에 쓰기 권한이 있는 누구든 서명된 플러그인에 기능을 추가할 수 있습니다. 서명되는 메시지는 다음과 같습니다.

```
hotloop-flow-plugin-v1
module sha256 <hex of plugin.wasm>
descriptor sha256 <hex of plugin.json>
```

플러그인을 불러올 때는 아무것도 조회하지 않습니다. 네트워크도, 투명성 로그도, 인증서 체인도 없습니다. 검사는 서명, 그것이 가리키는 키, 그리고 사용자의 키 목록입니다. 외부로 나가는 경로가 없을 수 있는 공장 네트워크의 장비를 위한 의도된 선택입니다. 폐지 서비스도 없다는 뜻이므로, 키를 폐지한다는 것은 `plugins.trustedKeys`에서 제거하고 재시작하는 것입니다.

### 게시자라면

```bash
hotloop-flow plugin keygen -out acme            # acme.key (private) and acme.pub
hotloop-flow plugin sign -key acme.key plugins/moving-average
hotloop-flow plugin verify -trust acme.pub plugins/moving-average
```

`keygen`은 PKCS #8 개인 키와 PKIX 공개 키를 PEM으로 기록하며, `openssl genpkey -algorithm ed25519`와 `openssl pkey -pubout`이 만드는 것과 같은 파일입니다. 둘 중 어느 것도 덮어쓰기를 거부하며, 키 id와 공개 키의 한 줄 형식을 출력합니다. 개인 키는 git 밖에 두십시오. 어떤 키도 커밋되지 않습니다.

### 운영자라면

Helm 차트에서는 `plugins.trustedKeys`, `plugins.grants`, `plugins.volume`이며, [Flow 배포](/ko/flow/deploying/)에 있습니다.

게시자의 공개 키를 `plugins.trustedKeys` 또는 쉼표로 구분한 `HOTLOOP_FLOW_PLUGIN_TRUSTED_KEYS`에 넣으면 그 게시자를 신뢰하게 됩니다. 각 항목은 `ed25519:<base64>` 줄, PEM 공개 키, 또는 공개 키가 든 파일의 경로입니다. 마운트된 Secret이나 ConfigMap은 경로를 통해 들어옵니다.

```yaml
plugins:
  trustedKeys:
    - ed25519:/iYdLE7lAGb2YFglPYjhoPItgdiQ9xEPVMqQNrD8Hqg=
    - /etc/hotloop-flow/keys/acme.pub
```

신뢰하는 키가 없으면 모든 플러그인이 거부됩니다. 파싱할 수 없는 키는 시작 오류입니다. 신뢰는 플러그인이 아니라 키 단위이므로, 게시자를 신뢰한다는 것은 그들이 서명한 모든 것을 신뢰한다는 뜻입니다. 그다음 플러그인이 무엇을 쓸 수 있는지는 `plugins.grants`에서 이름으로 내리는 별개의 결정입니다.

## 거부할 때

불러오지 못한 플러그인은 시작할 때 로그에 남고 `GET /plugins`에 사유와 함께 나열됩니다. 팔레트에서는 빠지며, 그것을 쓰는 플로를 배포할 때 거부 메시지에 이름이 나옵니다. 문제 있는 플러그인 하나가 Flow의 나머지 시작을 막는 일은 없습니다. `hotloop-flow plugin verify`는 같은 검사를 실행하므로, 게시자는 운영자가 볼 것을 그대로 봅니다.

| 문제 | 표시되는 내용 |
|---|---|
| `plugin.sig` 없음 | `unsigned: plugin.sig is missing` |
| 서명 후 모듈이나 디스크립터가 수정됨 | `signature does not match: plugin.wasm or plugin.json was changed after it was signed with key <id>, or the signature is damaged` |
| 신뢰하지 않는 키로 서명됨 | `signing key is not trusted: it was signed with key <id>, which is not in plugins.trustedKeys` |
| 구성된 키가 전혀 없음 | `signing key is not trusted: no trusted keys are configured, so no plugin can load (plugins.trustedKeys)` |
| 서명 파일 손상 | `signature file is malformed: ...` |
| 알 수 없는 필드, 잘못된 종류, 잘못된 capability가 있는 디스크립터 | 필드 이름과 함께 `plugin.json is not valid: ...` |
| 모듈이 호스트가 제공하지 않는 것을 가져옴 | `the module is not usable: guest imports env.reach_out, which the host does not provide` |
| 모듈이 capability 선언 없이 컨텍스트 함수를 사용함 | `the module is not usable: guest imports hotloop_flow.context_set but was not given a context capability` |
| 디렉터리 이름과 `name`이 다름 | `the directory is called "x" and plugin.json says the plugin is "y"; they have to match` |

서명은 디스크립터를 파싱하기 전, 모듈을 컴파일하기 전에 검사되므로 서명되지 않은 코드는 컴파일되지 않습니다.

## 두 가지 예제

* `moving-average`는 Rust입니다. 최근 N개 메시지에 걸쳐 측정값의 평균을 내고, 자기 메모리에 윈도를 보관합니다. 아무것도 요청하지 않습니다. `cargo build --locked --release --target wasm32-wasip1`을 실행하면 `plugin.wasm`은 빌드된 `moving_average.wasm`입니다.
* `stamp`는 TinyGo입니다. 모든 메시지에 시각을 더하므로 `clock`을 요청합니다. TinyGo의 자체 컨테이너로 Podman을 사용해 빌드합니다. `podman run --rm -v "$PWD/stamp:/src:ro" -v "$PWD/out:/out" -w /src docker.io/tinygo/tinygo:0.43.0 tinygo build -target=wasip1 -buildmode=c-shared -o /out/plugin.wasm .`

그중 하나를 변조하고 거부되는지 확인하며, 그것들을 불러오는 테스트가 건너뛰어졌다면 실패합니다.

Flow는 Go의 집입니다. 호스트, 서명, CLI, 모든 테스트가 Go이고 TinyGo 예제도 Go입니다. Rust 예제가 있는 이유는 한 언어에서만 동작하는 플러그인 형식은 플러그인 형식이 아니기 때문입니다. 또한 신호 처리 라이브러리는 대개 이미 Rust로 작성되어 있습니다. 이것이 Go가 아닌 유일한 예제에 대한 서면 사유입니다. 빌드에 쓰는 크레이트는 `serde`와 `serde_json`이며, 둘 다 허용적 라이선스입니다. 이들은 Flow가 아니라 예제 모듈에 컴파일됩니다.

## 플러그인 실사용

* 플러그인은 베어 메탈에서 실행해 보았습니다(2026-11-17).
* Kubernetes에서는 플러그인 파일이 `plugins.volume`을 통해, 어떤 볼륨 소스로든 들어옵니다. ConfigMap은 1 MiB 한도까지 플러그인을 담을 수 있으므로, TinyGo 예제 크기의 플러그인에는 클레임이 필요합니다.
* 플러그인에는 네트워크 기능이 없어 요청을 보낼 수 없습니다.
* Flow 테스트는 다른 모든 노드와 같은 자식 프로세스에서 플러그인을 실제로 실행합니다. 플러그인의 capability는 배포가 부여할 것과 같습니다.
* 셸에서 직접 실행한 `hotloop-flow test`는 플러그인을 불러오지 않습니다. 배포 게이트와 편집기의 테스트 실행은 불러옵니다.
