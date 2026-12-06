---
title: "core 4.25.7 릴리스 노트"
description: "HotLoop core 4.25.7에 담긴 내용, 업그레이드할 때 달라지는 점, 가동 중인 플랜트를 건드리기 전에 읽어야 할 내용입니다."
sidebar:
  label: "4.25.7"
---

[4.25.6](/ko/releases/hotloop-4-25-6/)의 멀티 아키텍처 빌드입니다. 제품 코드는 4.25.6 버전과 같습니다. 패널 PC는 화면이 90개인 플랜트에서도 Glass 화면을 몇 초 만에 열고, 화면은 하단 바까지 온전히 디스플레이에 들어맞으며, 재시작은 더 이상 길 잃은 MQTT 클라이언트를 기다리지 않습니다.

4.25.7 빌드는 전체 구성을 만듭니다. Gateway는 amd64와 arm64용, Edge, IoT, Edge Relay는 amd64, arm64, arm/v7용입니다. 바뀐 내용 전체는 [4.25.6 노트](/ko/releases/hotloop-4-25-6/)를 읽어 보세요.

- 네 개의 차트(`hotloop`, `hotloop-iot`, `hotloop-edge`, `hotloop-edge-relay`)는 모두 버전 4.25.7에 있고, 이전 버전도 모두 인덱스에 그대로 남아 있습니다.
