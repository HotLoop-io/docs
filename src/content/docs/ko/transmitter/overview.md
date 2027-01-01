---
title: "HotLoop Transmitter 개요"
description: "Structured Text로 작성된 CODESYS 라이브러리 하나로 PLC 값을 OPC UA PubSub(UADP)로 네트워크에 내보내세요. 다른 라이브러리도 구성 도구도 필요 없습니다."
---

HotLoop Transmitter는 PLC 값을 Part 14 규격의 OPC UA PubSub로 네트워크에 내보냅니다. CODESYS 프로젝트에 넣기만 하면 되는 라이브러리입니다. 계측 루프에서 말하는 트랜스미터와 같은 역할로, 공정값을 전송선에 실어 누구든 읽게 합니다.

`SysSocket` UDP 위에서 Structured Text로 작성되어 있습니다. 다른 라이브러리도, 추가 라이선스도, 구성 도구도 필요 없습니다. 라이브러리를 추가하고 펑션 블록 하나를 사이클마다 한 번 호출하면, 게시 주기마다 UADP NetworkMessage가 유니캐스트 주소나 멀티캐스트 그룹으로 나갑니다.

Structured Text 몇 줄이면 CODESYS PLC가 HotLoop을 포함한 모든 OPC UA PubSub 구독자에게 값을 공급합니다. 모든 메시지에는 PLC 시계에서 가져온 타임스탬프가 붙고, `bTimestamp`로 끌 수 있습니다.

## PLC 자체 스캔 안에서 Structured Text로 실행됩니다

라이브러리는 PLC 자체 스캔 안에서 IEC 61131-3 런타임으로 실행되며, 프로젝트가 이를 참조합니다. CODESYS 런타임은 Structured Text를 실행하므로 라이브러리도 Structured Text로 작성했습니다. 주변의 테스트와 도구(캡처 도구, 검증기)는 Go로 만들었습니다.

## 두 단계로 첫 값 게시하기

1. Tools, Library Repository, Install에서 `HotLoopTransmitter-1.3.0.library`를 설치하거나, CODESYS Installer로 `HotLoopTransmitter-1.3.0.package`를 설치하세요. 그런 다음 프로젝트의 Library Manager에 추가합니다. 다운로드와 자세한 내용은 [설치 페이지](/ko/transmitter/install/)에 있습니다.
2. 퍼블리셔를 선언하고, 발행할 변수를 시작할 때 한 번 추가한 다음, 사이클마다 호출합니다.

```iecst
PROGRAM PLC_PRG
VAR
    pub : HLTX.FB_HLTX_Publisher;
    bInit : BOOL;
END_VAR

IF NOT bInit THEN
    bInit := TRUE;
    pub.sDestination := '239.0.0.22';        // a unicast host or a multicast group
    pub.uiPort := 4840;
    pub.uiPublisherId := 1;
    pub.uiWriterGroupId := 1;
    pub.uiDataSetWriterId := 1;
    pub.tPublishingInterval := T#100MS;
    pub.AddReal(ADR(GVL.rTemperature));
    pub.AddBool(ADR(GVL.bRunning));
    pub.AddArray(ADR(GVL.aValues), HLTX.E_HLTX_Type.REAL_T, 250);
END_IF
pub.bEnable := TRUE;
pub();
```

[API 페이지](/ko/transmitter/api/)에 모든 입력, 출력, 메서드가 정리되어 있습니다. [와이어 포맷 페이지](/ko/transmitter/wire-format/)는 패킷을 바이트 단위로 보여 주며, 각 바이트를 정의하는 규격 섹션도 함께 안내합니다.

## 스캔 시간은 그대로 지켜집니다

* 절대 블로킹하지 않습니다. 소켓은 논블로킹이고 메시지는 고정 버퍼에서 만듭니다.
* 호출 한 번의 비용은 메시지 한 개를 만드는 것이고, 실제로 전송하는 사이클에서만 듭니다. 퍼블리셔 2개와 타임스탬프를 켠 20 ms 태스크에서는 사이클당 평균 약 9.6 us가 추가됩니다. 전송하는 사이클은 10~100 us가 더해지고, 이번 실행에서 가장 긴 사이클은 81 us였습니다. 부하가 큰 호스트에서는 전송 한 번이 밀리초까지 늘어난 적이 있습니다. 측정 수치와 그 한계는 [타이밍 페이지](/ko/transmitter/timing/)에 있습니다.
* 소켓 오류, 잘못된 주소, 너무 큰 필드 목록이 있어도 애플리케이션은 절대 폴트가 나지 않습니다. 블록이 `eState`와 `eError`를 보고하고 실패를 집계하며, 프로그램은 계속 스캔합니다.
* 모든 메시지는 패킷 하나, 최대 1472바이트에 들어가므로 단편화되지 않습니다. 필드 목록이 들어가지 않으면 블록은 `ConfigError`가 되고 아무것도 전송하지 않습니다.

## 검증: CODESYS Control for Linux와 베어메탈에서 실행했습니다

CODESYS Control for Linux SL 4.22.0.0과 베어메탈에서 실행했습니다(2026-11-17). 무엇을 실행하고 무엇을 다시 읽어 확인했는지는 [타이밍 페이지](/ko/transmitter/timing/)와 [검증 페이지](/ko/transmitter/proof/)에 있습니다.

공장에서 쓰시나요? [업무에서 HotLoop 사용하기](/ko/business/)에서 라이선스와 문의 방법을 안내합니다.

## 라이선스

모든 HotLoop 제품과 같은 HotLoop Source License Agreement 1.0입니다. HotLoop Source License Agreement 1.0에 따라 무료로 사용할 수 있고 소스가 공개되어 있습니다. 각 버전은 릴리스 4년 뒤 AGPL-3.0 이상으로 전환됩니다. 5절에 따라 라이브러리를 자체 PLC 프로젝트에 넣고 컴파일된 결과물을 납품하거나 판매할 수 있습니다. 라이브러리 자체는 안 됩니다. [라이선스 페이지](https://hotloop.io/license/)에 전문이 있습니다.
