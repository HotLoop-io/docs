---
title: "core 4.24.6 릴리스 노트"
description: "HotLoop core 4.24.6에 담긴 내용, 업그레이드할 때 달라지는 점, 가동 중인 플랜트를 건드리기 전에 읽어야 할 내용입니다."
sidebar:
  label: "4.24.6"
---

기능마다 이름이 하나이며, 메뉴, 화면, 도움말 문구, hotloop.io에서 모두 같은 이름을 씁니다.

## 바뀐 내용

- **메뉴에서 기능마다 이름 하나.** Alarm management, Automation rules, Rule blueprints, Procedures, Setpoint recipes, Energy monitoring, Equipment entities, Plant tree, Multi-site roll-up, Agent access, The Board. Devices 화면의 Discovered 보기는 Device discovery입니다.
- **기능 안의 구성 요소도 같은 이름을 씁니다.** 스크립트는 고르고, 실행하고, 만드는 모든 곳에서 procedure입니다. 헬퍼는 operator value입니다. 설비 트리는 화면이 언급하는 모든 곳에서 plant tree입니다. Alarm shelving과 Alarm paging은 도움말 문구에서 이 두 부분의 이름을 밝히고, 모든 쓰기는 모든 안내에서 쓰기 게이트가 대답하는 이름인 Safe writes를 거칩니다.
- **운영자 로그 줄.** 장치 설정에서 첫 Glass 화면이 저장되지 않았을 때 남기는 메모가 Glass 화면이라고 표시되며, 옛 표현이 남아 있던 마지막 자리입니다.
- **OPC UA Services는 4840에 머뭅니다.** Edge와 Gateway 차트는 릴리스 Service와 `opcuaServer.service.port`(기본값 4840)의 `<release>-opcua`를 통해 OPC UA 서버를 게시하며, 대상 포트는 컨테이너의 이름 있는 포트로 지정합니다. 4840을 쓰는 CODESYS 런타임 옆에서 노드의 네트워크로 서버를 4850으로 옮겨도 더 이상 대시보드의 Task Manager가 비지 않습니다. 차트 값에 있는 브로커 주석은 이제 브로커가 사용자 없이 시작한다고 안내합니다.
- **열네 가지 언어 모두.** 각 이름 주변의 문구는 HotLoop 공통 용어집을 바탕으로 스페인어, 프랑스어, 이탈리아어, 독일어, 노르웨이어, 불가리아어, 그리스어, 한국어, 일본어, 베트남어, 힌디어, 중국어, 아랍어로 쉽게 번역했습니다. Glass가 Glass로 남듯이 Safe writes도 모든 언어에서 Safe writes로 남습니다.

## 마이그레이션

없습니다.

## API 변경 사항

없음. 경로, 권한, 설정, 데이터베이스 테이블, MCP 도구 이름, 화면 파일, 구성 키 어느 것도 바뀌지 않았습니다. `/api/scripts`, `scripts.run`, `/api/equipment`, `call_script`, `script:<id>`, `HOTLOOP_NOTIFY_ENABLED` 등은 그대로이므로 모든 스크립트, 북마크, 에이전트, 저장된 파일이 계속 동작합니다.

## 4.24.5에서 업그레이드

평범한 `helm upgrade`입니다. 마이그레이션도 새 secret도 없습니다.
