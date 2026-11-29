---
title: "Transmitter 로드맵"
description: "HotLoop Transmitter가 오늘 제공하는 것을 버전별로, 첫 퍼블리셔 블록부터 델타 프레임까지."
---

HotLoop Transmitter가 오늘 제공하는 것을 버전별로 정리했습니다.

## 1.3.0에서 출시

* 클록의 고해상도 시간에서 가져온 밀리초 단위 타임스탬프. `bHighResTimestamp`로 정수 초 단위로 되돌릴 수 있습니다.
* Variant와 RawData에서 UTF-8로 전송되는 WSTRING 필드(`AddWString`).
* 필드별 상태. Bad 값이 Bad로 전송됩니다(`SetStatus`).
* Sizes 배열을 사용해 하나의 NetworkMessage에 여러 DataSetMessage를 담아, 데이터그램 하나가 둘 이상의 writer를 실을 수 있습니다(`AddDataSet`).
* 거의 변하지 않는 데이터셋의 바이트를 줄이는 Data Delta Frame과 KeepAlive 메시지. 설정 `bDeltaFrames`로 켭니다.

## 1.2.0에서 출시

* HotLoop Alarms (`alarms/`), CODESYS 알람 관리자의 활성, 대기, 확인된 알람을 일반 변수로 읽고 HotLoop이 되써 주는 확인 응답을 수행하는 라이브러리입니다. 실제 4.22.0.0 런타임에서 실행했고 HotLoop의 알람 목록이 이를 읽었습니다.

## 1.1.0에서 출시

* DataSetMessage와 NetworkMessage 타임스탬프를 PLC의 실시간 시계에서 가져옵니다. 기본값은 켜짐이며 `bTimestamp`로 끕니다.
* 라이브러리를 CODESYS `.package`로 제공하며, CODESYS Installer로 설치합니다.

## 1.0.0에서 출시

* 퍼블리셔 블록 하나, `FB_HLTX_Publisher`: 발행 주기마다 NetworkMessage 하나, DataSetMessage 하나, Data Key Frame, UDP 위의 UADP를 SysSocket 위의 Structured Text로 구현.
* Variant와 RawData 필드 인코딩.
* BOOL, SINT, USINT, INT, UINT, DINT, UDINT, LINT, ULINT, REAL, LREAL, STRING, TIME 필드와 STRING을 뺀 모든 타입의 배열, 두 인코딩 모두.
* 유니캐스트와 멀티캐스트 대상, publisher id, writer group id, dataset writer id, 발행 주기, 그룹 버전, 구성 버전. 모두 블록의 입력으로 설정합니다.
* 논블로킹 전송, 호출당 제한된 비용, 전송, 거부, 건너뜀 카운터, 그리고 애플리케이션을 폴트시키지 않는 오류 상태.
