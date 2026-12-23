---
title: "Transmitter 1.4.0 릴리스 노트"
description: "프로그램의 블록 하나로 모든 CODESYS 런타임의 모든 태스크가 얼마나 걸리는지 확인하세요. 현재, 평균, 최대, 지터를 EmberCORE 화면에서 봅니다."
---

## 새 기능

- FB_HLTX_TaskInfo는 태스크 자체의 통계를 일반 변수로 읽습니다. CODESYS 태스크 모니터가 보여 주는 숫자입니다.

- 인스턴스 이름을 `HLTX_Task<name>`으로 지으면 HotLoop for CODESYS가 프로필을 바꾸지 않고도 유지합니다.

- EmberCORE는 각 태스크를 해당 런타임의 스캔 시간 아래에 나열합니다. 현재, 평균, 최대 사이클과 지터입니다.

- 1.3.0 프로젝트는 전과 똑같이 동작합니다. 블록은 선언할 때만 있습니다.

이제 트레이스 세션 없이 모든 CODESYS 런타임의 각 태스크가 얼마나 걸리는지 볼 수 있습니다. 블록 하나가 런타임 자체의 태스크 통계를 일반 변수에 담고, HotLoop과 EmberCORE가 읽습니다. 1.3.0 프로젝트는 전과 같은 바이트를 보냅니다.

새 `.library`를 설치하거나 CODESYS Installer로 `.package`를 여세요. 프로젝트의 Library Manager에서 라이브러리 버전을 1.4.0.0으로 바꾸고 컴파일하세요. HotLoop Alarms 1.0.0.0은 변경 없이 함께 옵니다.

Transmitter의 `.library`, `.compiled-library`, `.package`를 내려받으세요. HotLoop Alarms의 `.library` 또는 `.compiled-library`를 더하세요. 둘 다 다음에 있습니다: [hotloop.io/hotloop-transmitter/1.4.0/](https://hotloop.io/hotloop-transmitter/1.4.0/HotLoopTransmitter-1.4.0.library). 같은 폴더의 `SHA256SUMS`로 파일을 확인하세요. 나머지는 [설치 페이지](https://hotloop.io/docs/transmitter/install/)에 있습니다.
