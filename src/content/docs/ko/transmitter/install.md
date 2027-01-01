---
title: "HotLoop Transmitter 설치"
description: "라이브러리를 CODESYS 라이브러리 저장소에 설치하고 프로젝트에 추가한 뒤, 표를 보고 블록 오류를 바로 해결하세요."
---

CODESYS 3.5 SP22 이상과, 타깃에 SysSocket과 SysTimeRtc 컴포넌트가 있는 런타임이 필요합니다. Linux SL용 CODESYS Control 런타임에는 둘 다 들어 있습니다. SysTimeRtc는 1.1.0에서 추가되었으며 타임스탬프를 제공합니다.

## CODESYS Installer로 한 번에 설치하기

1.1.0부터 릴리스에 `HotLoopTransmitter-1.3.0.package`도 들어 있으며, 다운로드 주소는 다음과 같습니다: https://hotloop.io/hotloop-transmitter/1.3.0/HotLoopTransmitter-1.3.0.package. IDE의 CODESYS Installer로 설치하세요: Tools, CODESYS Installer. 창을 쓰지 않고 명령줄로 설치해도 됩니다: `PackageManagerCLI.exe --profile="<your profile>" --install=<file>.package --targetProfiles="<your profile>"`. Installer는 해당 프로필의 라이브러리 저장소에 HotLoop 회사 이름으로 라이브러리를 넣습니다. 그다음 아래 3단계로 넘어가세요. 패키지는 `.library` 파일과 같은 라이브러리를 Installer가 읽는 ZIP에 담은 것이므로, 어느 쪽으로 설치해도 같은 라이브러리가 됩니다.

## 라이브러리 파일로 단계별 설치하기

1. https://hotloop.io/hotloop-transmitter/1.3.0/HotLoopTransmitter-1.3.0.library 에서 `HotLoopTransmitter-1.3.0.library`를 내려받고, 같은 폴더의 `SHA256SUMS`로 확인합니다(`sha256sum -c SHA256SUMS`).
2. CODESYS IDE에서 Tools, Library Repository, Install을 열어 파일을 고릅니다. 이제 저장소에 HotLoop 회사 아래로 들어갑니다.
3. 프로젝트에서 애플리케이션의 Library Manager를 열고 Add Library에서 HotLoop Transmitter를 고릅니다. SysSocket, SysTimeRtc와 그 인터페이스 라이브러리는 종속성으로 함께 들어오므로 따로 할 일이 없습니다.
4. `HLTX.FB_HLTX_Publisher`를 선언하고 필드를 추가한 뒤 사이클마다 호출합니다(예제는 README에 있습니다).
5. 컨트롤러에 다운로드합니다. 대상은 컨트롤러의 네트워크에서 닿을 수 있어야 하며, 멀티캐스트라면 네트워크의 스위치가 해당 그룹을 전달해야 합니다.

`.compiled-library` 파일은 소스 없이 만든 같은 라이브러리입니다. Library Manager에서 Structured Text를 숨기고 싶다면 이 파일을 설치하세요. 같은 폴더에 `HotLoopTransmitter-1.3.0.compiled-library`라는 이름으로 있습니다.

대상 포트에서 듣는 UDP 리스너라면 무엇이든 도착하는 데이터를 보여 줍니다. 작은 Go 프로그램이면 충분한데, 포트에서 수신하거나 멀티캐스트 그룹에 가입하기 때문입니다. 데이터그램마다 16진수와 함께 JSON 한 줄로 출력합니다.

## PLC 자체 알람을 위해 HotLoop Alarms 추가하기

1.2.0부터 같은 폴더에 `HotLoopAlarms-1.0.0.0.library`와 `HotLoopAlarms-1.0.0.0.compiled-library`도 들어 있습니다. PLC 자체 알람을 위한 라이브러리입니다. 둘 중 하나를 Transmitter 라이브러리와 같은 방법으로 설치하고 애플리케이션의 Library Manager에 추가하세요. 프로젝트에는 Alarm Configuration이 필요하며, HotLoop 4.23.6 이상이 이 블록을 읽습니다.

## 표를 보고 블록 오류 해결하기

| `eError` | 의미 | 조치 |
|---|---|---|
| `NoFields` | 추가된 필드가 없음 | 활성화하기 전에 `Add` 메서드를 호출 |
| `BadInterval` | `tPublishingInterval`이 1 ms 미만 | 값을 설정 |
| `BadAddress` | `sDestination`이 점으로 구분한 IPv4 주소가 아님 | 주소를 수정 |
| `SocketCreate`, `SocketOption` | 런타임이 소켓 호출을 거부함. 코드는 `diLastSocketResult`에 있음 | `tRetry` 후 블록이 스스로 다시 시도 |
| `TooBig` | 필드가 1472바이트에 들어가지 않음 | 발행할 필드를 줄이거나, writer id가 다른 퍼블리셔 두 개를 사용 |
| `BadField` | 저장된 주소가 지워짐 | `Clear()` 후 필드를 다시 추가 |
