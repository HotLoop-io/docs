---
title: "CODESYS 0.3.15 릴리스 노트"
description: "CODESYS 런타임의 스캔 시간이 프로필 변경 없이 EmberCORE에 도착합니다."
sidebar:
  label: "0.3.15"
---

## 바뀐 내용

- 프로비저너 0.5.0은 PLC가 가진 모든 HLTX_Task 변수를 프로필 자체의 변수와 함께 유지합니다.

- EmberCORE는 태스크를 해당 런타임의 스캔 시간으로 나열합니다. 현재, 평균, 최대 사이클과 지터입니다.

- 차트는 여전히 HotLoop 4.28.0을 감쌉니다.

CODESYS 런타임의 각 태스크가 얼마나 걸리는지 확인하세요. HotLoop Transmitter의 FB_HLTX_TaskInfo 블록을 호출하는 프로그램은 이제 프로필을 고치지 않아도 스캔 시간을 보여 줍니다.

손으로 추가할 것이 없습니다. 프로비저너가 PLC가 내보내는 HLTX_Task 변수를 찾아 장치에 유지하고, EmberCORE가 이를 보여 줍니다. HotLoop 4.28.0 옆의 실제 CODESYS 런타임을 상대로 실행했습니다.

hotloop.io/hotloop-codesys/ 또는 EmberCORE App Store에서 설치하세요.
