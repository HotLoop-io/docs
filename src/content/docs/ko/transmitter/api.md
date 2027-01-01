---
title: "Transmitter API 입력과 메서드"
description: "HotLoop Transmitter 퍼블리셔 펑션 블록의 모든 입력, 출력, 메서드를 찾아보고 추측 없이 게시를 설정하세요."
---

모든 것은 `HLTX` 네임스페이스에 있고, 블록은 `HLTX.FB_HLTX_Publisher`입니다.

## 입력: 퍼블리셔 설정하기

| 입력 | 타입 | 기본값 | 의미 |
|---|---|---|---|
| `bEnable` | BOOL | FALSE | TRUE이면 소켓을 열고 발행을 시작합니다. FALSE이면 소켓을 닫고 블록을 `Disabled`로 되돌리며, `ConfigError`도 해제됩니다 |
| `sDestination` | STRING(15) | `127.0.0.1` | 점으로 구분한 IPv4 주소: 유니캐스트 호스트, 또는 224.0.0.0에서 239.255.255.255 사이의 멀티캐스트 그룹 |
| `uiPort` | UINT | 4840 | 대상 UDP 포트. 4840은 OPC UA가 등록한 포트입니다 |
| `sLocalAddress` | STRING(15) | 비어 있음 | 멀티캐스트 전용: 전송에 사용할 인터페이스의 주소. 비워 두면 OS가 선택합니다 |
| `usiMulticastTTL` | USINT | 1 | 멀티캐스트 time to live |
| `uiPublisherId` | UINT | 1 | PublisherId, UInt16으로 전송 |
| `uiWriterGroupId` | UINT | 1 | WriterGroupId |
| `uiDataSetWriterId` | UINT | 1 | DataSetWriterId |
| `tPublishingInterval` | TIME | T#100MS | 메시지 간격. 최소 T#1MS. 블록은 사이클에서만 전송할 수 있으므로 실제 주기는 이 값을 호출하는 태스크 사이클의 정수 배로 올림한 값입니다 |
| `eEncoding` | `E_HLTX_Encoding` | `Variant` | `Variant` 또는 `RawData`. 비활성 상태에서 변경하세요 |
| `udiGroupVersion` | UDINT | 1 | 그룹 헤더의 GroupVersion |
| `udiConfigMajor`, `udiConfigMinor` | UDINT | 1, 0 | DataSet ConfigurationVersion. 필드 목록이 바뀔 때마다 major를 올리세요 |
| `bTimestamp` | BOOL | TRUE | 모든 메시지에 PLC 클록의 시각을 NetworkMessage와 DataSetMessage에 찍습니다(밀리초 단위, `WIRE-FORMAT.md` 참고). FALSE는 1.0.0의 바이트를 보내며 17바이트 더 짧습니다 |
| `bDeltaFrames` | BOOL | FALSE | Variant 인코딩에서만 사용합니다. 키 프레임 사이에 변경된 필드만(각각 인덱스와 함께) 담은 Data Delta Frame을 보내고, 아무것도 바뀌지 않으면 KeepAlive를 보냅니다. FALSE는 매번 모든 구독자가 읽을 수 있는 전체 키 프레임을 보냅니다. 델타 프레임을 버리는 구독자는 다음 키 프레임에서 변경을 보게 됩니다 |
| `uiKeyFrameEvery` | UINT | 10 | `bDeltaFrames`와 함께: 이 개수의 메시지마다 전체 키 프레임을 보내, 늦게 들어온 구독자도 그 안에 전체 그림을 얻습니다 |
| `bHighResTimestamp` | BOOL | TRUE | 런타임이 지원하면 클록의 밀리초 시각으로 타임스탬프를 찍습니다. FALSE는 1.1.0처럼 정수 초로 찍습니다 |
| `tRetry` | TIME | T#2S | 연속 열 번 전송에 실패한 뒤 소켓을 다시 열기까지 기다리는 시간 |

## 출력: 블록의 상태와 카운터 읽기

| 출력 | 타입 | 의미 |
|---|---|---|
| `eState` | `E_HLTX_State` | `Disabled`, `Running`, `Backoff`(소켓 재오픈 대기), `ConfigError`(`eError` 참조, 아무것도 전송하지 않음) |
| `eError` | `E_HLTX_Error` | `None`, `NoFields`, `BadInterval`, `BadAddress`, `SocketCreate`, `SocketOption`, `TooBig`, `BadField` |
| `bActive` | BOOL | 메시지가 나가는 동안 TRUE |
| `udiSent` | UDINT | 네트워크에 넘긴 메시지 수 |
| `udiSendErrors` | UDINT | OS가 거부했거나 중간에 끊은 전송 수 |
| `udiSkipped` | UDINT | 태스크가 늦어 놓친 발행 슬롯 수 |
| `uiMessageSize` | UINT | 마지막 메시지의 바이트 수 |
| `diLastSocketResult` | UDINT | 소켓 호출에서 받은 마지막 런타임 오류 코드, 0이면 정상 |
| `diLastClockResult` | UDINT | 타임스탬프를 위해 PLC 시계를 읽은 마지막 결과, 0이면 정상. 0이 아니면 메시지는 타임스탬프 없이 나갑니다 |
| `bDeltaActive` | BOOL | 델타 프레임을 사용하는 동안 TRUE: `bDeltaFrames`가 켜져 있고, DataSet이 Variant이며, 필드가 이전 값의 4096바이트 사본에 들어갈 때 |
| `udiDeltaSent`, `udiKeepAliveSent` | UDINT | 전송된 Data Delta Frame과 KeepAlive 메시지 |
| `bStampHighRes` | BOOL | 마지막 메시지의 타임스탬프가 클록의 밀리초 시각을 담았으면 TRUE, 정수 초로 되돌아갔거나 타임스탬프 없이 나갔으면 FALSE |
| `udiLastCallUs`, `udiMaxCallUs` | UDINT | 블록의 마지막 호출에 쓴 마이크로초와, 활성화 또는 `Clear()` 이후 가장 긴 값 |
| `udiMaxEncodeUs`, `udiMaxSendUs` | UDINT | 활성화 또는 `Clear()` 이후, 메시지 하나를 만드는 데 걸린 가장 긴 시간과 전송 호출 자체에 걸린 가장 긴 시간 |

## 메서드: 게시할 필드 추가하기

필드는 첫 호출 전에 한 번, 수신자가 읽어야 하는 순서대로 추가합니다. 각 메서드는 필드가 받아들여지면 TRUE를 반환합니다. 최대 128개 필드입니다.

| 메서드 | 추가하는 것 |
|---|---|
| `AddBool(pValue)`, `AddSInt`, `AddUSInt`, `AddInt`, `AddUInt`, `AddDInt`, `AddUDInt`, `AddLInt`, `AddULInt`, `AddReal`, `AddLReal`, `AddTime` | 스칼라 하나. `pValue`는 `ADR(variable)` |
| `AddString(pValue, uiMaxLen)` | STRING 하나. `uiMaxLen`은 `STRING(N)`의 N |
| `AddWString(pValue, uiMaxLen)` | WSTRING 하나를 UTF-8로 전송합니다. `uiMaxLen`은 `WSTRING(N)`의 N입니다 |
| `AddDataSet(uiWriterId, udiConfigMajor)` | 같은 NetworkMessage 안에 DataSet을 하나 더 시작합니다. 이후 추가하는 필드는 이 DataSet에 속합니다. 그러면 게시 주기마다 NetworkMessage 하나가 DataSet당 DataSetMessage 하나를 실어, 여러 writer가 데이터그램 하나를 공유합니다. 최대 8개의 DataSet이며, DataSet이 둘 이상이면 델타 프레임은 꺼집니다 |
| `SetStatus(pStatus)` | 마지막에 추가한 필드에 상태를 줍니다. `pStatus`는 OPC UA StatusCode를 담은 UDINT의 `ADR`입니다. 0이 아닌 동안 필드는 값 대신 그 StatusCode로 나가고(Variant 인코딩), 수신 측은 나쁜 품질로 읽습니다. 0이면 값을 보냅니다. RawData에는 상태가 없으므로 RawData 퍼블리셔는 계속 값을 보냅니다 |
| `AddArray(pFirst, eType, uiCount)` | STRING과 WSTRING을 제외한 모든 타입의 요소 `uiCount`개로 된 배열. `pFirst`는 `ADR(array[first])`입니다 |
| `AddField(pData, eType, uiCount, uiMaxLen)` | 다른 메서드들이 호출하는 일반 형태 |
| `Clear()` | 필드 목록과 최대 호출 시간을 지움 |

블록은 사용자가 준 주소를 그대로 보관하므로, 변수를 옮기는 온라인 변경 후에는 `Clear()`를 호출하고 필드를 다시 추가하세요. WORD, DWORD, LWORD는 같은 크기의 메서드를 통해 UINT, UDINT, ULINT로 들어갑니다.

## 하나의 태스크에서 사이클마다 한 번 호출하기

인스턴스는 한 태스크에서 사이클마다 한 번 호출하세요. 하나의 인스턴스를 두 태스크에서 호출하지 마세요. 한 프로그램에 퍼블리셔가 여러 개 있어도 괜찮고 각각 자신의 소켓을 가집니다. 각각에 고유한 writer group id와 dataset writer id를 주세요.

## FB_HLTX_TaskInfo: 태스크의 스캔 시간 읽기

블록 하나가 런타임 자체의 태스크 통계, 즉 CODESYS 태스크 모니터가 보여 주는 숫자를 일반 변수로 읽어 옵니다. 그러면 태스크의 스캔 시간이 프로그램의 변수로서 HotLoop, EmberCORE, 모든 OPC UA 클라이언트에 닿습니다. 인스턴스 이름을 `HLTX_Task<name>`으로 지으세요. HotLoop은 이를 다른 변수처럼 읽고, HotLoop for CODESYS는 프로필을 바꾸지 않아도 모든 `HLTX_Task` 변수를 유지하며, EmberCORE는 해당 런타임의 스캔 시간 아래에 태스크를 나열합니다.

```iecst
GVL_Scan.HLTX_TaskMain : HLTX.FB_HLTX_TaskInfo;   // export it in the Symbol Configuration

// at the end of the program that runs in the task
GVL_Scan.HLTX_TaskMain();
```

| 출력 | 의미 |
|---|---|
| `sTaskName` | 블록이 실행되는 태스크의 이름 |
| `udiIntervalUs` | 태스크의 설정된 사이클 시간, 마이크로초 (자유 실행 또는 이벤트 태스크는 0) |
| `udiCycleUs` | 이전 사이클에서 프로그램이 걸린 시간, 마이크로초 |
| `udiAvgUs` | 런타임이 통계를 마지막으로 초기화한 뒤의 평균 사이클 시간 |
| `udiMaxUs` | 그 뒤의 가장 긴 사이클 시간 |
| `udiMinUs` | 그 뒤의 가장 짧은 사이클 시간 |
| `diJitterUs` | 태스크의 현재 지터, 마이크로초, 사이클이 일찍 시작했으면 음수 |
| `diJitterMinUs`, `diJitterMaxUs` | 그 뒤의 가장 작은 지터와 가장 큰 지터 |
| `udiCycleCount` | 태스크가 실행한 사이클 수 |
| `bValid` | 블록이 태스크를 읽으면 TRUE |
| `udiResult` | 마지막 읽기에 대한 런타임 자체의 결과, 0이면 정상 |

### 태스크마다 인스턴스 하나

태스크당 인스턴스 하나를, 사이클마다 한 번, 그 태스크에서 실행되는 프로그램의 끝에서 호출하세요. 그러면 `udiCycleUs`가 방금 끝난 사이클이 됩니다. 카운터를 읽기만 하고 런타임에는 아무것도 쓰지 않습니다. 태스크마다 자기 인스턴스를 주세요. 두 태스크에서 호출한 인스턴스는 마지막에 호출한 태스크를 보고합니다.
