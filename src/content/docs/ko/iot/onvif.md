---
title: "ONVIF 카메라"
description: "ONVIF 카메라, 인코더, NVR을 주소와 로그인만으로 추가하세요. 스트림, 스냅샷, 팬·틸트·줌, 움직임과 훼손 이벤트가 태그로 들어옵니다."
---

ONVIF를 지원하는 IP 카메라, 인코더, NVR은 주소와 로그인만으로 HotLoop에 들어옵니다. 제조사와 펌웨어를 얻습니다. 프로필마다 라이브 스트림 주소와 스냅샷을 얻고, 팬·틸트·줌도 얻습니다. 카메라 자체 이벤트(움직임, 훼손, 디지털 입력)는 태그로 들어옵니다. 발생하는 즉시 로그북에도 들어옵니다. 사람이 카메라에 이동, 프리셋 이동, 정지를 허용할 수 있습니다. HotLoop의 알람도 같은 일을 할 수 있습니다.

## 카메라 찾기

`POST /api/onvif/discover`는 모든 네트워크 인터페이스에서 표준 ONVIF 프로브를 보냅니다. 응답하는 카메라를 주소, 이름, 하드웨어, 지원하는 프로필(S, T, G)과 함께 나열합니다. 추가는 하지 않습니다. 원하는 카메라를 프로토콜 `onvif`의 장치로 추가하세요.

## 카메라 추가하기

1. 프로토콜 `onvif`와 카메라 주소로 장치를 추가합니다. `192.168.1.50`, `192.168.1.50:8080`, 또는 전체 장치 서비스 URL을 쓰세요.
2. 장치 옵션에 로그인을 넣습니다: `{"username":"...","password":"..."}`. 비밀번호는 모든 장치 비밀번호처럼 암호화되어 저장됩니다.
3. 태그는 저절로 추가됩니다. 사람이 허용하기 전에는 아무것도 쓰기가 허용되지 않습니다.

HotLoop은 카메라의 모든 서비스에 사용자가 준 주소로 접속합니다. NAT 뒤나 컨테이너 안의 카메라는 다른 누구도 닿지 못하는 주소를 알려 주는 경우가 많습니다. 카메라가 정말로 서로 다른 호스트에 서비스를 두고 있다면 `"keepXAddrHosts":true`를 추가하세요.

## 얻는 것

| 태그 | 설명 |
|---|---|
| `device.manufacturer`, `.model`, `.firmware`, `.serial`, `.hardware_id`, `.online` | 카메라가 무엇인지, 그리고 마지막 폴링에 응답했는지 |
| `profile.<token>.stream_uri`, `.snapshot_uri`, `.encoding`, `.width`, `.height` | 모든 미디어 프로필에 대해 |
| `ptz.<token>.pan`, `.tilt`, `.zoom`, `.moving` | PTZ 카메라가 향하는 곳, ONVIF 고유의 -1~1 범위 |
| `event.<topic>\|<source>\|<item>` | 카메라가 지금 일어나고 있다고 알리는 일 |

Media2(프로필 T)가 있는 카메라는 Media2로, 나머지는 Media로 읽습니다. 이전 방식의 기능 호출만 제공하는 카메라는 그 호출로 읽습니다.

## 카메라 움직이기

| 쓰기 | 동작 |
|---|---|
| `ptz.<token>.move` | `"pan,tilt,zoom"` 또는 `"pan,tilt,zoom,seconds"`, 각 속도는 -1~1이며 `"0,0,0"` 또는 `"stop"`은 정지 |
| `ptz.<token>.absolute` | `"pan,tilt,zoom"`, 그 위치로 이동 |
| `ptz.<token>.goto_preset` | 프리셋의 이름 또는 토큰 |
| `ptz.<token>.stop`, `.home` | `true`: 정지하거나 홈 위치로 이동 |

## 사진

`GET /api/onvif/<device>/profiles/<token>/snapshot`은 요청할 때 카메라의 현재 JPEG를 카메라 자체 로그인으로 가져와 돌려줍니다. Glass 화면에 표시할 수 있고, 자동화 규칙이 알림에 첨부할 수도 있습니다.

## 이벤트

HotLoop은 카메라의 이벤트 서비스를 구독하고 구독을 유지합니다. 카메라가 구독을 끊으면 새로 만듭니다. 상태를 갖는 카메라(현재 움직임, 입력의 레벨)는 구독이 시작될 때 상태를 HotLoop에 알립니다. 그래서 태그는 첫 1초부터 정확합니다. 이후의 모든 변경은 카메라 아래 로그북에 남습니다: "Acme Cam-9 RuleEngine/CellMotionDetector/Motion (Rule=MyMotionDetectorRule): IsMotion=true".
