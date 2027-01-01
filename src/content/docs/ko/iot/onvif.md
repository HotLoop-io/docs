---
title: "ONVIF 카메라"
description: "ONVIF 카메라, 인코더, NVR을 주소와 로그인만으로 추가하세요. 스트림, 스냅샷, 팬·틸트·줌, 움직임과 훼손 이벤트가 태그로 들어옵니다."
---

ONVIF를 쓰는 모든 IP 카메라, 인코더, NVR은 주소와 로그인으로 HotLoop에 합류합니다. 다음을 얻습니다.

* 제조사와 펌웨어.
* 모든 프로파일의 라이브 스트림 주소와 스냅샷.
* 팬, 틸트, 줌.
* 카메라 자체의 이벤트가 일어나는 순간 태그와 로그북에 들어갑니다. 모션, 훼손, 디지털 입력입니다.

사람이 카메라를 활성화하면 움직이거나, 프리셋으로 가거나, 멈추게 할 수 있습니다. HotLoop의 알람도 같은 일을 할 수 있습니다.

## 한 번의 호출로 네트워크의 모든 카메라 찾기

`POST /api/onvif/discover`는 모든 네트워크 인터페이스에서 표준 ONVIF 프로브를 보냅니다. 응답하는 카메라를 주소, 이름, 하드웨어, 지원하는 프로필(S, T, G)과 함께 나열합니다. 추가는 하지 않습니다. 원하는 카메라를 프로토콜 `onvif`의 장치로 추가하세요.

## 세 단계로 카메라 추가하기

1. 프로토콜 `onvif`와 카메라 주소로 장치를 추가합니다. `192.168.1.50`, `192.168.1.50:8080`, 또는 전체 장치 서비스 URL을 쓰세요.
2. 로그인을 장치 옵션에 넣으십시오. `{"username":"...","password":"..."}`입니다. 비밀번호는 모든 장치 비밀번호처럼 암호화되어 저장됩니다.
3. 태그는 저절로 추가됩니다. 사람이 허용하기 전에는 아무것도 쓰기가 허용되지 않습니다.

HotLoop은 카메라의 모든 서비스에 사용자가 준 주소로 접속합니다. NAT 뒤나 컨테이너 안의 카메라는 다른 누구도 닿지 못하는 주소를 알려 주는 경우가 많습니다. 카메라가 정말로 서로 다른 호스트에 서비스를 두고 있다면 `"keepXAddrHosts":true`를 추가하세요.

## 모든 카메라가 네 그룹의 태그를 줍니다

| 태그 | 설명 |
|---|---|
| `device.manufacturer`, `.model`, `.firmware`, `.serial`, `.hardware_id`, `.online` | 카메라가 무엇인지, 그리고 마지막 폴링에 응답했는지 |
| `profile.<token>.stream_uri`, `.snapshot_uri`, `.encoding`, `.width`, `.height` | 모든 미디어 프로필에 대해 |
| `ptz.<token>.pan`, `.tilt`, `.zoom`, `.moving` | PTZ 카메라가 향하는 곳, ONVIF 고유의 -1~1 범위 |
| `event.<topic>\|<source>\|<item>` | 카메라가 지금 일어나고 있다고 알리는 일 |

Media2(Profile T)가 있는 카메라는 그것으로 읽고, 나머지는 Media로 읽습니다. 더 오래된 capabilities 호출만 제공하는 카메라는 그것으로 읽습니다.

## 쓰기로 카메라 움직이기

| 쓰기 | 동작 |
|---|---|
| `ptz.<token>.move` | `"pan,tilt,zoom"` 또는 `"pan,tilt,zoom,seconds"`, 각 속도는 -1~1이며 `"0,0,0"` 또는 `"stop"`은 정지 |
| `ptz.<token>.absolute` | `"pan,tilt,zoom"`, 그 위치로 이동 |
| `ptz.<token>.goto_preset` | 프리셋의 이름 또는 토큰 |
| `ptz.<token>.stop`, `.home` | `true`: 정지하거나 홈 위치로 이동 |

## 요청할 때 사진 가져오기

`GET /api/onvif/<device>/profiles/<token>/snapshot`은 카메라의 현재 JPEG를 돌려줍니다. HotLoop은 요청받을 때 카메라 자체의 로그인으로 그것을 가져옵니다. Glass 화면이 그것을 보여 줄 수 있고 자동화가 알림에 첨부할 수 있습니다.

## 모션과 훼손은 일어나는 순간 로그북에 닿습니다

HotLoop은 카메라의 이벤트 서비스를 구독하고 구독을 유지합니다. 카메라가 끊으면 새로 만듭니다. 지금의 모션처럼 상태를 갖는 카메라는 구독이 시작될 때 그 상태를 HotLoop에 알립니다. 태그는 첫 초부터 맞습니다. 그 뒤의 모든 변화는 카메라 아래 로그북에 남습니다. "Acme Cam-9 RuleEngine/CellMotionDetector/Motion (Rule=MyMotionDetectorRule): IsMotion=true"처럼요.

## 노드에 녹화하기

카메라는 노드 자체의 디스크에 녹화할 수 있으며 어디에도 아무것도 보내지 않습니다. 녹화하도록 설정하면 노드가 카메라의 스트림(RTSP, TCP 경유, H.264 또는 H.265)을 엽니다. 스트림이 도착하는 대로 ffmpeg도 트랜스코딩도 없이 MP4 파일을 씁니다. 카메라 한 대의 비용은 노드가 쓰는 네트워크와 채우는 디스크입니다.

```
PUT /api/cameras/porch-cam/recording      {"mode":"events","pre_seconds":5,"post_seconds":10,"retention_days":14,"max_gb":20}
```

| 설정 | 의미 |
|---|---|
| `mode` `events` | 모션 또는 사람 이벤트마다 클립 하나. 앞에 `pre_seconds`, 뒤에 `post_seconds`를 붙입니다 |
| `mode` `continuous` | 전부, `segment_seconds` 길이의 파일로 |
| `retention_days` | 클립을 보관하는 기간 |
| `max_gb` | 이 카메라의 클립이 디스크에서 차지하는 최대 용량. 가장 오래된 것부터 지워집니다 |
| `profile` | 카메라의 어느 프로필인지. 생략하면 가장 큰 H.264 또는 H.265 영상 |

클립은 조각화된 MP4입니다. 브라우저 플레이어, VLC, 모든 휴대폰에서 재생됩니다. 충돌이나 디스크 가득 참으로 끊긴 클립은 멈춘 곳까지 재생됩니다. 다음 규칙이 클립의 모양을 정합니다.

* 클립은 키 프레임에서 시작하므로 이벤트 전의 몇 초는 그 앞의 키 프레임에서 시작합니다.
* 모션 도중 들어온 사람이 있으면 그 클립은 사람의 클립이 됩니다.
* 밤새 모션을 보는 카메라는 파일 하나가 아니라 10분마다 클립을 만듭니다.

클립은 `HOTLOOP_RECORDINGS_DIR` 아래에 있으며 차트에서는 자체 볼륨의 `/data/recordings`입니다. 카메라마다 폴더가 있고 그 아래 날짜가 있습니다. 세 경로로 다룹니다.

* `GET /api/cameras/{id}/clips`로 나열합니다.
* `/api/camera-clips/{clip}/video`에서 재생합니다.
* `POST /api/cameras/{id}/record`로 지금 하나를 요청합니다.

### 카메라의 모션과 사람 이벤트가 규칙을 시작합니다

녹화되는 각 카메라에는 센서 두 개, `binary_sensor.<camera>_motion`과 `binary_sensor.<camera>_person`이 있습니다. 카메라가 그렇다고 하는 동안 켜져 있습니다. 카메라가 무언가 말하기 전까지는 알 수 없음입니다. 모든 카메라가 사람을 감지하는 것은 아니기 때문입니다. 그중 하나에 상태 트리거를 가진 규칙은 카메라가 말하는 순간 시작됩니다.

```json
{"id":"porch-person","name":"Person at the porch","enabled":true,
 "triggers":[{"type":"state","entityId":"binary_sensor.porch_cam_person","to":"on"}],
 "actions":[{"type":"log_event","params":{"message":"someone is at the porch"}}]}
```

센서의 `clip` 속성은 기록 중인 클립이므로 플로가 그것을 메시지에 실을 수 있습니다. 이런 이벤트에 대한 카메라 자체의 이름은 그 내용으로 매칭됩니다. `CellMotionDetector/Motion`과 `MotionAlarm`은 모션입니다. `Person`, `People`, `Human`이 들어간 토픽은 사람입니다. 훼손, 차량, 얼굴, 동물은 둘 다 아닙니다.

Cameras 화면(Plant 그룹)은 녹화되는 카메라를 각자가 지금 보고 있는 것과 함께 나열합니다. 거기서 다음을 할 수 있습니다.

* 클립 요청.
* 카메라의 녹화 변경 또는 중지.
* 클립을 나열하고 페이지에서 재생.

그 표현은 14개 언어 모두에 있습니다. 에이전트 도구 `record_camera_now`는 클립을 요청합니다. `set_camera_recording`, `delete_camera_recording`, `list_cameras`, `list_camera_clips`가 나머지를 합니다. [홈 팩](/ko/iot/home-pack/)은 각 카메라의 사진과 센서를 전용 Cameras 화면에 놓습니다.

### HotLoop이 클립을 보관하는 곳과 그것을 정하는 설정

| 설정 | 기본값 | 의미 |
|---|---|---|
| `HOTLOOP_RECORDINGS_ENABLED` | `true` | 녹화기. 카메라가 녹화하도록 설정되기 전에는 아무것도 하지 않습니다 |
| `HOTLOOP_RECORDINGS_DIR` | `/data/recordings` | 클립이 있는 위치. Helm 차트에서는 전용 볼륨입니다(`recordings.persistence`, 50Gi) |

녹화는 스트림이 도착하는 대로 기록됩니다. B 프레임을 보내는 카메라는 카메라 자체의 스탬프로 시간을 정하므로 클립은 순서대로 재생됩니다. 노드는 카메라의 스트림을 TCP로 읽습니다. 카메라로의 다른 연결처럼 NAT와 Flux를 통과합니다. 스트림을 끊는 카메라는 2초 뒤에 다시 열리고, 그 뒤에는 더 긴 간격으로 최대 1분까지 벌어집니다.
