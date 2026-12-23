---
title: "core 4.30.0 릴리스 노트"
description: "HotLoop core 4.30.0에 담긴 내용, 업그레이드할 때 달라지는 점, 가동 중인 플랜트를 건드리기 전에 읽어야 할 내용입니다."
sidebar:
  label: "4.30.0"
---

예전 히스토리언을 그대로 가져오고, 공장의 브로커가 실제로 원하는 방식으로 Kafka에 로그인하고, Ignition의 MQTT Engine과 제대로 대화하세요.

- **기존 히스토리언 가져오기.** Settings, Import history, 또는 `POST /api/import/history`. Ignition의 SQL 히스토리언 테이블, InfluxDB 라인 프로토콜과 주석 달린 CSV, PI Web API 기록 값, AVEVA Historian과 PI 내보내기, 길거나 넓은 모든 CSV를 읽습니다. 트렌드는 이음매를 넘어 이어지고, 리포트는 한 해를 덮으며, 무언가를 찾아보려고 예전 서버를 켜 두는 사람이 없습니다. 시간대가 없는 시각은 지정하신 시간대로 읽는데, 예전 히스토리언의 내보내기는 거의 항상 현지 시각이기 때문이며, 가져오기는 첫 번째와 마지막 값을 알려 주어 예전 트렌드와 대조할 수 있게 합니다. docs/HISTORIAN-IMPORT.md를 보세요.
- **공장의 브로커처럼 로그인하는 Kafka.** Kafka 히스토리언 대상이 이제 클라이언트 인증서(상호 TLS), 비밀번호나 keytab이 있는 Kerberos, OAuth 토큰을 받고, Avro, JSON Schema, Protobuf를 쓰는 스키마 레지스트리를 통해 기록합니다. 시크릿은 봉인되며 다시 읽히지 않습니다. 접속을 거부한 브로커는 그 브로커 자신의 말로 중단 상태로 표시됩니다. [히스토리언 대상](/ko/iot/historian-targets/#kafka-api-이벤트-스트림)을 보세요.
- **edge 퍼블리셔가 MQTT Engine을 말합니다.** 단위와 범위가 있는 타입 지정 메트릭, 다른 쓰기와 같은 쓰기 게이트를 거치는 호스트의 쓰기, 선언된 rebirth. Ignition의 MQTT Engine에 대해 직접 실행해 보았고, 호스트가 보는 것이 사람이 보는 것입니다.
- **인터넷이 필요 없는 테스트.** 프로토콜 카탈로그 테스트는 hotloop.io의 번들 26개가 아니라 로컬에서 제공하는 스냅샷을 읽고, 로그북 테스트는 데이터가 바닥날 때까지 페이지를 넘깁니다.
- **4.29.0에서 업그레이드.** 평범한 `helm upgrade`입니다. 마이그레이션과 새 시크릿이 없습니다.
