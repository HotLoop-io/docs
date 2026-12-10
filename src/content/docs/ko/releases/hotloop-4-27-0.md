---
title: "core 4.27.0 릴리스 노트"
description: "HotLoop core 4.27.0에 담긴 내용, 업그레이드할 때 달라지는 점, 가동 중인 플랜트를 건드리기 전에 읽어야 할 내용입니다."
sidebar:
  label: "4.27.0"
---

집에는 사람이 있습니다. 4.27.0은 가구 역할(adult, kid, guest)을 추가합니다. 음성 어시스턴트가 말한 사람으로서 하는 호출을 추가합니다. 전화기가 자기 사람의 위치를 알려 주는 재실 정보를 추가합니다. Glass 카드는 태그 트리에서 태그를 고릅니다. InfluxDB 히스토리언은 차트에서 설정합니다. 차트는 사이드카를 받습니다.

## 바뀐 내용

- **가구 역할.** kid는 조명, 팬, 스위치를 제어하고 방을 읽습니다. guest는 조명을 제어합니다. adult는 operator가 하는 일을 하고 가구가 어디에 있는지 봅니다.
- **말한 사람으로서 하는 호출.** 음성 어시스턴트는 그 사람의 권한으로 그 사람을 대신해 행동하며, 그 사람의 이름이 감사 기록에 남습니다.
- **재실 정보.** `person`과 `zone` 엔티티가 각 전화기를 따라가며, "Kim이 집에 올 때" 같은 규칙에 쓰입니다.
- **Glass 카드의 태그 트리.** 값, 게이지, 설정값, 추세 카드는 태그를 골라서 연결합니다.
- **차트에서 설정하는 InfluxDB, 그리고 트리 경로를 `uns` 태그로.**
- **차트의 사이드카.** `extraContainers`, `extraVolumes`, `shareProcessNamespace`.

## API 변경 사항

새 경로: `GET /api/presence`, `PUT /api/presence/zones`, `PUT /api/presence/persons`, `POST /api/presence/report`. 새 권한: `presence.read`, `presence.report`, `presence.write`, `users.actas`, `values.write.<domain>`. [HTTP API](/ko/iot/api/)를 참고하세요.

## 4.26.5에서 업그레이드

일반적인 `helm upgrade`면 됩니다. 마이그레이션도, 새 시크릿도, 기존 계정의 기본값 변경도 없습니다.
