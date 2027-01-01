---
title: "Transmitter 로드맵"
description: "HotLoop Transmitter가 지금 제공하는 기능을 릴리스별로, 첫 퍼블리셔 블록부터 델타 프레임까지 정리하고 다음 계획도 안내합니다."
---

HotLoop Transmitter는 릴리스마다 PLC가 게시할 수 있는 범위가 넓어집니다. 지금 제공하는 기능을 최신 순으로, 그리고 다음 계획을 정리했습니다.

## 1.3.0: 밀리초 타임스탬프, WSTRING, 필드별 상태, 델타 프레임

* 클록의 고해상도 시간에서 가져온 밀리초 단위 타임스탬프. `bHighResTimestamp`로 정수 초 단위로 되돌릴 수 있습니다.
* Variant와 RawData에서 UTF-8로 전송되는 WSTRING 필드(`AddWString`).
* 필드별 상태. Bad 값이 Bad로 전송됩니다(`SetStatus`).
* Sizes 배열을 사용해 하나의 NetworkMessage에 여러 DataSetMessage를 담아, 데이터그램 하나가 둘 이상의 writer를 실을 수 있습니다(`AddDataSet`).
* 거의 변하지 않는 데이터셋의 바이트를 줄이는 Data Delta Frame과 KeepAlive 메시지. 설정 `bDeltaFrames`로 켭니다.

## 1.2.0: HotLoop Alarms가 PLC 자체 알람을 읽습니다

* HotLoop Alarms (`alarms/`), CODESYS 알람 관리자의 활성, 대기, 확인된 알람을 일반 변수로 읽고 HotLoop이 되써 주는 확인 응답을 수행하는 라이브러리입니다. 실제 4.22.0.0 런타임에서 실행했고 HotLoop의 알람 목록이 이를 읽었습니다.

## 1.1.0: PLC 시계 타임스탬프와 CODESYS Installer 패키지

* DataSetMessage와 NetworkMessage의 타임스탬프를 PLC의 실시간 시계에서 가져오며, 기본으로 켜져 있습니다. `bTimestamp`로 끌 수 있습니다.
* 라이브러리를 CODESYS `.package`로 제공하며, CODESYS Installer로 설치합니다.

## 1.0.0: 퍼블리셔 블록 하나, UDP 기반 UADP, Variant와 RawData

* 퍼블리셔 블록 하나, `FB_HLTX_Publisher`: 발행 주기마다 NetworkMessage 하나, DataSetMessage 하나, Data Key Frame, UDP 위의 UADP를 SysSocket 위의 Structured Text로 구현.
* Variant와 RawData 필드 인코딩.
* BOOL, SINT, USINT, INT, UINT, DINT, UDINT, LINT, ULINT, REAL, LREAL, STRING, TIME 필드와 STRING을 뺀 모든 타입의 배열, 두 인코딩 모두.
* 유니캐스트와 멀티캐스트 대상, publisher id, writer group id, dataset writer id, 발행 주기, 그룹 버전, 구성 버전. 모두 블록의 입력으로 설정합니다.
* 논블로킹 전송, 호출당 제한된 비용, 전송, 거부, 건너뜀 카운터, 그리고 애플리케이션을 폴트시키지 않는 오류 상태.

## 다음 계획: arm64, 더 많은 런타임, 빅 엔디안 CPU, 공장 전체의 멀티캐스트

- **ARM64 CODESYS 런타임.** Transmitter가 CODESYS Control for Linux ARM64 런타임에서 앱으로 실행되며, IDE에서 arm64 장치로 내려받습니다.
- **더 많은 CODESYS 런타임과 CPU.** 퍼블리셔가 오늘 실행되는 Control for Linux SL 4.22.0.0 런타임 외에 더 많은 CODESYS 런타임과 프로세서 계열에서 실행됩니다.
- **빅엔디언 CPU.** Transmitter가 빅엔디언 프로세서에서도 올바른 값을 게시합니다.
- **플랜트 네트워크를 가로지르는 멀티캐스트.** 퍼블리셔가 다른 호스트와 다른 세그먼트의 수신기가 읽는 멀티캐스트 그룹으로 보냅니다.
- **고객 자체 노드.** Transmitter가 고객의 PLC 노드에서 실행되어 그 플랜트의 값을 HotLoop으로 게시합니다.
