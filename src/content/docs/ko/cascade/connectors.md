---
title: "커넥터 SDK"
description: "웹 API를 파일 하나로 설명하면 모든 호출이 스텝이 됩니다. 공개된 사양, 작성과 테스트 도구, 공유용 인덱스를 제공합니다."
---

커넥터는 웹 API를 호출하는 방법을 적은 파일입니다. API가 어디에 있는지, 어떻게 로그인하는지, 각 호출이 무엇을 받고 무엇을 응답하는지 알려 줍니다. Cascade는 각 작업을 스텝으로 바꾸므로 작성하거나 실행할 코드가 없습니다. 형식은 공개되어 있고(`connector schema`가 JSON Schema를 출력합니다) 버전이 관리됩니다. 그래서 누가 쓴 커넥터든 같은 버전을 읽는 모든 Cascade에서 똑같이 실행되며, 바이너리에는 커넥터를 작성, 테스트, 게시, 설치하는 도구가 들어 있습니다.

커넥터는 HTTP 스텝이 할 수 있는 일, 즉 하나의 로그인으로 하나의 API를 호출하는 일을 할 수 있습니다. 여기에 더해 이름 붙은 호출, 편집기에서 양식이 되는 입력, 자체 자격 증명 유형이 되는 로그인, 파일로 하는 공유가 있습니다.

## 위치

커넥터 파일은 시작할 때 `HOTLOOP_CASCADE_CONNECTORS_DIR`에서 한 번 읽습니다(기본값은 데이터 디렉터리 안의 `connectors` 폴더). 읽을 수 없는 파일은 무엇이 문제인지 알려 주는 경고를 로그에 남기고 건너뛰며, 나머지는 로드됩니다. 변경을 반영하려면 다시 시작하세요. `hotloop-cascade connector list`는 폴더에 무엇이 있는지 알려 줍니다. 각 작업은 `<connector>.<operation>`이라는 이름의 스텝 유형입니다. 커넥터에 자격 증명이 있으면, 그것은 Credentials 화면의 자체 자격 증명 유형입니다.

모든 호출은 송신 정책을 거치므로, 공장 네트워크의 API는 허용되어야 합니다(`HOTLOOP_CASCADE_EGRESS_ALLOW`). 커넥터는 자신이 명시한 하나의 기본 주소에만 접근할 수 있고, 경로는 그 주소를 벗어날 수 없습니다.

## 파일

```yaml
connector: 1                 # the spec version; a build refuses one it doesn't read
name: acme-erp               # lowercase letters, digits, dashes; the steps are acme-erp.<operation>
title: Acme ERP
version: 1.2.0
description: Orders and parts from the Acme ERP.
credential:                  # optional: the login the steps use
  title: Acme ERP login
  fields:
    - {name: baseUrl, title: Base URL, required: true}
    - {name: token, title: API token, secret: true, required: true}
base: credential.baseUrl     # an https:// address, or credential.<field>
auth: {type: bearer, field: token}
headers: {X-Client: cascade} # sent on every call
operations:
  - name: getOrder
    title: Get an order
    method: GET              # GET, POST, PUT, PATCH or DELETE
    path: /orders/{id}
    params:
      - {name: id, title: Order id, in: path, required: true}
      - {name: expand, in: query, kind: boolean}
  - name: listOrders
    title: List orders
    method: GET
    path: /orders
    result: {path: data, each: true}
    paginate: {type: cursor, param: cursor, next: meta.next}
  - name: createOrder
    title: Create an order
    method: POST
    path: /orders
    params:
      - {name: customer, in: body, required: true}
      - {name: quantity, in: body, kind: integer}
      - {name: Idempotency-Key, in: header}
```

**auth**는 `none`, `bearer`(`field`가 토큰을 담음), `header`(`name`과 `field`), `query`(`name`과 `field`) 또는 `basic`입니다. 마지막의 경우 `username`과 `password`가 자격 증명의 필드를 가리킵니다. 시크릿은 자격 증명에 남으며, 파일에는 절대 들어가지 않습니다.

**params**는 작업의 입력이며 스텝의 양식이 됩니다. `in`은 각 입력이 어디로 가는지 알려 줍니다. `path`는 경로의 `{name}`을 이스케이프하여 채우며 필수여야 합니다. 다른 위치는 `query`, `header`, `body`이며, 마지막 것은 전송되는 JSON 객체의 필드입니다. `kind`는 `string`(기본값), `text`, `number`, `integer`, `boolean`, `object`, `list` 또는 `options`(`options: [a, b]`와 함께)입니다. 객체나 리스트는 본문에 들어갑니다. 유형에 맞지 않는 값이나 비어 있는 필수 값은 아무것도 전송하기 전에 스텝을 멈춥니다. 모든 스텝 입력처럼 파라미터도 표현식일 수 있습니다.

**result**는 항목이 어디에 있는지 알려 줍니다. `result`가 없으면 응답이 항목입니다. 단순한 값은 `{"value": ...}`, 텍스트는 `{"body": ...}`, 빈 응답은 `{"status": 204}`입니다. `path`는 응답 안으로 들어가는 점 표기 경로입니다. `each: true`이면 그곳의 리스트가 요소마다 항목 하나가 되며, 스텝이 많은 항목을 내보내는 방법이 이것입니다. 리스트여야 할 곳이 `null`인 응답은 빈 리스트입니다.

**paginate**는 `result.each`가 있는 GET에서 리스트를 대신 순회합니다. `type: cursor`는 쿼리 파라미터 `param`으로 커서를 보내고 응답의 `next`에서 다음 커서를 읽습니다. 비어 있거나 없으면 멈춥니다. `type: page`는 `start`(1)부터 올려 세며 항목이 없는 페이지에서 멈춥니다. 둘 다 `maxPages`(100)에서 멈춥니다.

실패한 호출은 API가 말한 내용이 담긴 실패한 스텝이며, 기본 제공 커넥터가 분류하는 방식대로 분류됩니다. 스텝의 재시도 정책은 429나 5xx는 재시도하고 4xx는 그대로 두며 `Retry-After`를 따릅니다. URL에는 키가 들어 있을 수 있으므로 메시지에 절대 넣지 않습니다.

## 작성하기

```bash
hotloop-cascade connector init acme -o acme.yaml     # a starting point
hotloop-cascade connector validate acme.yaml         # everything wrong with it, in one list
hotloop-cascade connector call acme.yaml getOrder \
    --param id=7 --credential baseUrl=https://erp.plant.lan --credential token=... \
    --allow erp.plant.lan                            # try one operation against the real API
hotloop-cascade connector schema > connector.schema.json   # for your editor
```

`call`은 스텝과 같은 코드로 스텝이 하듯이 작업을 실행하고 항목마다 JSON 한 줄을 출력합니다.

## 게시와 설치

인덱스는 누구나 커넥터 파일 옆에 호스팅할 수 있는 정적 파일이며, 뒤에서 실행되는 것이 없습니다.

```bash
hotloop-cascade connector index ./published -o ./published/index.yaml
```

`index`는 폴더의 모든 커넥터 파일을 읽어 각각 검사하고 파일마다 SHA-256과 함께 나열합니다. 폴더를 아무 웹 서버에나 올리세요. Cascade 호스트에서는 다음과 같이 합니다.

```bash
hotloop-cascade connector install acme --index https://plant.example/connectors/index.yaml
hotloop-cascade connector install acme --index ... --version 1.1.0
```

`install`은 인덱스를 가져오고, 버전(기본은 최신)을 고르고, 인덱스 옆의 파일을 가져옵니다. 해시가 인덱스의 것과 다르거나 이름과 버전이 요청한 것과 다르면 파일을 거부합니다. 그런 다음 파일을 사양에 대해 검사하고, 그때서야 커넥터 디렉터리에 씁니다. 로드하려면 Cascade를 다시 시작하세요. 인덱스는 `install`을 실행할 때 한 번 지정하며, Cascade가 스스로 인덱스를 가져오는 일은 절대 없습니다.
