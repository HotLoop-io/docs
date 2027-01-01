---
title: "PLC 옆 화면, HotLoop CODESYS"
description: "CODESYS PLC에 런타임 옆의 화면, 알람, 이력을 더하세요. 런타임 자체의 OPC UA 서버로 읽으며 CODESYS에는 아무것도 설치하지 않습니다."
sidebar:
  label: "개요"
---

운영자에게는 화면이 필요하고, PLC는 그 화면을 주려고 아무것도 다운로드받을 필요가 없습니다. HotLoop for CODESYS는 CODESYS 런타임과 같은 노드에서 실행되는 HotLoop입니다. 런타임 자체의 OPC UA 서버로 PLC의 변수를 읽어, 패널 PC, 휴대폰, 벽면 화면에 띄웁니다. 그 위에 알람을 발생시키고 이력을 보관합니다. CODESYS에는 아무것도 설치하지 않고 PLC에는 아무것도 쓰지 않습니다. CODESYS WebVisu에서 만들었을 화면을 런타임 밖에 그린 것입니다. 운영자는 PLC에 다운로드 없이 화면을 얻고, PLC는 노드의 다른 어떤 것에도 의존하지 않는 또 하나의 눈을 얻습니다.

여덟 가지 HotLoop 제품 중 하나이며 자체 릴리스 라인이 있습니다. 최신 차트는 2026-12-20에 게시된 {{codesys}}입니다. 그 아래에 HotLoop Edge가 있으므로 [Edge 페이지](/ko/edge/overview/)의 모든 내용이 여기서도 성립합니다.

![Line 2 Glass 화면: 값 카드 네 개, 게이지 하나, 15분 추세, 알람 목록](/codesys/screen.png)
![같은 화면, 어두운 모드](/codesys/screen-dark.png)

이 화면들은 실제 실행에서 나왔습니다. HotLoop의 기본 인터페이스가 CODESYS Control for Linux SL 4.22.0.0 런타임을 읽는 모습입니다. PLC 프로그램은 HotLoop의 데모이므로 숫자도 데모의 것입니다. [프로필](/ko/codesys/profile/)이 레이블을 제공합니다(Line 2, Mixer temperature, Riverside Bottling).

## 세 가지 부분으로 작동하는 화면을 얻습니다

| 부분 | 무엇인가 | 위치 |
|---|---|---|
| 차트 `hotloop-codesys` | 노드의 런타임을 위한 기본값을 갖춘 `hotloop-edge` 래퍼: SQLite, 레플리카 하나, HotLoop Edge의 모든 기능은 켬. HotLoop 차트의 모든 수정이 여기에도 반영됩니다. | `{{codesysChartRepo}}` |
| 프로비저너 | 프로필을 HotLoop에 적용하고 올바르게 유지하는 정적 Go 바이너리 하나. 프로필은 보관하지 않습니다. | `ghcr.io/hotloop-io/hotloop-provision` |
| 프로필 | JSON 파일 하나: 장치, 보관할 변수, 알람, 화면 하나. 사용자가 주는 유일한 입력. | 설치의 네임스페이스에 있는 Secret, [여기에 설명](/ko/codesys/profile/) |

## 프로그래머가 붙인 이름 그대로 모든 변수를 읽으세요

CODESYS가 문서화한 제3자가 컨트롤러 변수를 읽는 방법은 하나이며, 런타임 자체의 OPC UA 서버입니다. PLC는 IDE의 Symbol Configuration으로 보고 싶은 것을 게시합니다. HotLoop은 노드 ID가 아니라 `Application.GVL_Line.rTemp`처럼 프로그래머가 붙인 이름으로 그 변수들을 읽습니다. Symbol Configuration이 PLC 프로젝트의 유일한 변경입니다. CODESYS Gateway의 채널 프로토콜은 제3자에게 문서화되어 있지 않으므로 HotLoop은 OPC UA를 씁니다.

HotLoop 코어의 CODESYS 커넥터가 읽기를 수행합니다. OPC UA 드라이버에 CODESYS PLC가 추가로 필요한 것을 더한 것입니다. 애플리케이션이 내보내는 것과 가진 타입을 탐색하고, 배열과 구조체를 필드당 하나의 포인트로 풀어냅니다. 재시작이나 다운로드 뒤에는 사람 손 없이 다시 연결하고, 모든 요청을 런타임이 게시한 한도에 맞춰 나눕니다. [프로토콜 페이지](/ko/iot/protocols/)에 HotLoop 4.19.4부터의 커넥터 레퍼런스가 있으며, 커넥터가 무엇에 대해 검증되었고 무엇에 대해서는 검증되지 않았는지 알려 줍니다.

## 프로비저너가 화면을 스스로 올바르게 유지합니다

HotLoop과 노드 자체의 런타임이 모두 응답하면, 프로비저너가 프로필의 장치, 변수, 알람, 화면을 설정하고 그 뒤 5분마다 다시 확인합니다. 그 사이 PLC에 생긴 변수는 추가되고, PLC에서 사라진 변수는 서버가 알려 준 이유와 함께 불량으로 읽힙니다. 화면과 알람은 없으면 만들어집니다. 프로필의 `revision`이 그것을 만든 버전보다 높을 때만 교체되므로, 사람이 한 변경은 더 새로운 프로필이 나올 때까지 유지됩니다.

## 설계상 읽기 전용이며 런타임에는 아무것도 추가하지 않습니다

- **PLC는 읽기 전용으로 남습니다.** 프로비저너가 설정하는 모든 태그는 읽기 전용이며, 프로필은 어떤 것도 쓰기 가능으로 표시하지 않습니다. 나중에 사람이 태그를 무장하면 [쓰기 게이트](/ko/gateway/write-gate/)와 PLC 자체의 심볼 권한이 모두 관여합니다.
- **런타임은 손대지 않은 그대로입니다.** HotLoop은 라이브러리, 태스크, 에이전트를 추가하지 않습니다.
- **노드는 가볍게 유지됩니다.** HotLoop은 노드 자체 스토리지의 SQLite를 복제본 하나로 쓰므로 데이터베이스 파드가 없습니다.
- **연결이 끊겨도 화면은 살아남습니다.** 두 파드 모두 접근할 수 없거나 준비되지 않은 노드를 시간 제한 없이 견디며, 이 톨러레이션은 차트에 들어 있습니다. [현재 상태](/ko/codesys/where-it-stands/)에서 실제 노드에서 실행해 본 내용을 알려 줍니다.

## 오늘 PLC 옆에 화면을 두세요

HotLoop은 런타임 옆에 놓여 런타임 자체의 OPC UA 서버로 읽습니다. PLC 프로젝트는 Symbol Configuration 하나만 바뀝니다. [HotLoop for CODESYS를 설치](/ko/codesys/install/)하고, [프로필](/ko/codesys/profile/)에 무엇이 들어 있는지 읽거나, [현재 상태](/ko/codesys/where-it-stands/)와 [로드맵](/ko/codesys/roadmap/)을 확인하세요. 현장에서 쓰시나요? [기업에서 HotLoop 사용하기](/ko/business/)에서 라이선스와 문의 방법을 알려 드립니다.
