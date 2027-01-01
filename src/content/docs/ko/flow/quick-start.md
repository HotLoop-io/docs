---
title: "빠른 시작: 1880 포트에서 Flow 실행"
description: "HotLoop Flow를 빌드하거나 실행하고, 필요한 관리자 계정과 자격 증명 시크릿을 설정한 뒤, 1880 포트에서 편집기를 여세요."
---

Flow가 1880 포트에서 편집기를 제공하게 하세요. 시작에 필요한 관리자 계정과 자격 증명 시크릿도 함께 설정합니다. 소스에서 빌드합니다.

```bash
cd web && npm install && npm run build && cd ..
go build -o hotloop-flow ./cmd/hotloop-flow

export HOTLOOP_FLOW_DATA_DIR=./data
export HOTLOOP_FLOW_ADMIN_USER=admin
export HOTLOOP_FLOW_ADMIN_PASSWORD_HASH="$(./hotloop-flow hash-password -password 'something-long')"
export HOTLOOP_FLOW_CREDENTIAL_SECRET="$(openssl rand -hex 32)"

./hotloop-flow
```

편집기를 먼저 빌드하세요. 번들은 `go:embed`로 내장되므로 번들이 있어야 Go 빌드가 성공합니다. 만들어지는 모든 바이너리에는 편집기가 들어 있습니다.

또는 게시된 이미지를 실행해 빌드를 건너뛰세요.

```bash
podman run --rm -p 1880:1880 -v hotloop-flow-data:/data \
  -e HOTLOOP_FLOW_ADMIN_USER=admin \
  -e HOTLOOP_FLOW_ADMIN_PASSWORD_HASH='<bcrypt hash>' \
  -e HOTLOOP_FLOW_CREDENTIAL_SECRET="$(openssl rand -hex 32)" \
  ghcr.io/hotloop-io/hotloop-flow:2.23.2
```

해시는 `podman run --rm ghcr.io/hotloop-io/hotloop-flow:2.23.2 hash-password -password 'something-long'`로 만듭니다. 이미지는 distroless이고 루트 없이 실행되며 안에 셸이 없습니다. `exec`로 들어갈 곳도, 거점으로 삼을 곳도 없습니다.

편집기에서 플로를 만들려면 <http://localhost:1880>을 여세요. 또는 데이터 디렉터리에 `flows.json`을 넣고 다시 시작하세요. 편집기는 순수 TypeScript와 네이티브 SVG 캔버스 위에 Svelte 아일랜드를 얹은 Astro입니다. 바이너리 안에 정적 파일로 빌드되므로 인터넷이 없는 장비에서도 동작합니다. `npm run build` 뒤 `web/dist/_astro`에서 읽은 크기는 다음과 같습니다.

- JS: gzip 62.5 kB, minify 190.7 kB
- CSS: gzip 6.8 kB, minify 30.1 kB

## 바이너리가 실행하는 모든 명령

| 명령어 | 하는 일 |
|---|---|
| `hotloop-flow` | 런타임, 관리 API, 편집기를 제공합니다. 기본 동작입니다. |
| `hotloop-flow -config <path>` | 같은 동작을 YAML 파일에서 읽어 수행합니다. `HOTLOOP_FLOW_CONFIG`도 읽습니다. |
| `hotloop-flow hash-password` | 비밀번호의 bcrypt 해시입니다. `-password` 또는 `HOTLOOP_FLOW_PASSWORD`를 받으며, 8자 미만은 거부합니다. |
| `hotloop-flow import <flows.json>` | 배포하기 전에 어떤 일이 일어날지 보고합니다. |
| `hotloop-flow diff <old> <new>` | 두 플로 파일을 노드 단위로 비교합니다. git의 diff 드라이버와 difftool로도 쓸 수 있습니다. |
| `hotloop-flow plugin keygen`, `sign`, `verify` | 게시자 키를 만들고, [플러그인](/ko/flow/plugins/)에 서명하고, 서버가 플러그인을 불러올 때 수행하는 모든 검사를 실행하며, 거부된다면 이유를 알려 줍니다. |
| `hotloop-flow test <tests.yaml>` | [플로 테스트](/ko/flow/tests/)를 프로세스 안에서 실행합니다. CI/CD에는 `-junit`을 씁니다. |
| `hotloop-flow deploy -file <flows.json>` | 실행 중인 인스턴스와의 diff를 보여 준 다음 메모와 함께 배포합니다. CI/CD용입니다. |
| `hotloop-flow export` | 실행 중인 플로 파일을 바이트 단위 그대로, 또는 `-deployment N`으로 이력의 해당 배포를 내보냅니다. |
| `hotloop-flow token` | 새 API 토큰과 그에 맞게 설정할 해시를 만듭니다. |
| `hotloop-flow bench` | [수치](/ko/flow/overview/#수치)를 만든 벤치마크 도구입니다. |
| `hotloop-flow version` | 버전입니다. |
