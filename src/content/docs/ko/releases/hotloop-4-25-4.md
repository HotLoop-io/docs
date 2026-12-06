---
title: "core 4.25.4 릴리스 노트"
description: "HotLoop core 4.25.4에 담긴 내용, 업그레이드할 때 달라지는 점, 가동 중인 플랜트를 건드리기 전에 읽어야 할 내용입니다."
sidebar:
  label: "4.25.4"
---

[4.25.3](/ko/releases/hotloop-4-25-3/)의 멀티 아키텍처 빌드입니다. 제품 코드는 4.25.3 버전과 같습니다. Entities 화면은 1만 1천 포인트 규모의 플랜트에서도 빠르게 열리고, Glass 화면이 90개인 플랜트도 두 번의 동작으로 원하는 화면을 찾으며, 알람은 휴대폰에서 읽히고, HotLoop이 끈 스위치 포트는 꺼진 채로 유지됩니다.

4.25.4 빌드는 전체 구성을 만듭니다. Gateway는 amd64와 arm64용, Edge, IoT, Edge Relay는 amd64, arm64, arm/v7용입니다. 바뀐 내용 전체는 [4.25.3 노트](/ko/releases/hotloop-4-25-3/)를 읽어 보세요.

- 네 개의 차트(`hotloop`, `hotloop-iot`, `hotloop-edge`, `hotloop-edge-relay`)는 모두 버전 4.25.4에 있고, 이전 버전도 모두 인덱스에 그대로 남아 있습니다.
