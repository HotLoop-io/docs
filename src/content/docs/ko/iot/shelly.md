---
title: "Shelly 장치"
description: "어떤 세대의 Shelly든 주소만으로 추가하세요. 모든 스위치, 조명, 셔터, 입력, 계량기, 센서가 클라우드 없이 태그가 됩니다."
---

Shelly를 연결하고 HotLoop에 주소를 알려 주세요. 가진 모든 스위치, 조명, 셔터, 입력, 전력 계량기, 센서가 태그로 나타납니다. 중간에 브로커도 클라우드도 없습니다. 벽의 릴레이를 켜고 끄면 HotLoop이 같은 순간에 압니다.

모든 세대가 작동합니다. Gen2, Gen3, Gen4 장치는 HotLoop의 기본 연결(HTTP 호출과 실시간 웹소켓)을 씁니다. 초기 Gen1 장치는 자체 HTTP 인터페이스로 읽습니다. Shelly 1, 1PM, 2.5, Plug S, Dimmer 등 첫 제품군이 여기에 해당합니다.

## Shelly 추가하기

1. 프로토콜 `shelly`와 Shelly의 호스트 이름 또는 IP 주소로 장치를 추가합니다.
2. 로그인을 설정했다면 장치 옵션에 `{"password":"..."}`를 넣습니다. 사용자는 `admin`입니다. Gen2 이상 장치는 자체 digest 로그인으로, Gen1 장치는 Basic으로 응답합니다.
3. 태그는 다음 폴링에서 저절로 추가됩니다. 사람이 허용하기 전에는 아무것도 쓰기가 허용되지 않습니다.

## 얻는 것

| 구성 요소 | 태그 |
|---|---|
| 스위치(Gen2+) | `switch:0.output`, `.apower`, `.voltage`, `.current`, `.freq`, `.pf`, `.aenergy.total`, `.temperature.tC` |
| 릴레이(Gen1) | `relay:0.output`, `.overpower` |
| 전력 계량기 | `meter:0.power`, `.total`(Gen1), `pm1:0.apower`와 `em:0.total_act_power`(Gen2+), Gen1 EM 또는 3EM의 `emeter:0.power` |
| 조명과 디머 | `light:0.output`, `.brightness` |
| 커버 또는 셔터 | `cover:0.current_pos`(Gen2+), `roller:0.current_pos`(Gen1) |
| 입력 | `input:0.state`, Gen1에서는 `event_cnt`도 |
| 센서 | `temperature`, `humidity`, `illuminance`, `smoke`, `flood`, 배터리 잔량 |
| 장치 자체 | `sys.uptime`, `wifi.rssi` |

장치가 보내지 않는 항목은 태그로 만들지 않습니다. 그래서 전력 계량기가 없는 Shelly에는 전력 태그가 없습니다.

Gen1 장치의 에너지 카운터(와트분 단위로 셈)는 다른 모든 장치와 같이 Wh로 제공됩니다.

## 제어

태그에 쓰기를 허용하면 HotLoop이 다른 쓰기와 마찬가지로 Safe writes를 거쳐 명령을 보냅니다. 스위치나 릴레이의 `output`, 조명의 `output`과 `brightness`가 해당합니다. 커버의 `current_pos`와 온도조절기의 목표값도 해당합니다. 장치가 거부할 값(밝기 140)은 나가기 전에 거부됩니다.

## 일어나는 바로 그 순간

Gen2 이상 Shelly는 HotLoop으로 웹소켓을 열어 둡니다. 어느 구성 요소에서 바뀌어도 태그에 즉시 반영됩니다. 버튼 누름("input:0 double push")은 장치 아래 로그북에 남습니다. 웹소켓이 살아 있는 동안에는 정기 폴링이 Shelly에 부담을 주지 않습니다. 웹소켓이 끊기면 HotLoop이 복구될 때까지 HTTP로 장치를 읽습니다. 그래서 아무도 보지 못한 이유로 태그가 오래된 값이 되는 일은 없습니다.
