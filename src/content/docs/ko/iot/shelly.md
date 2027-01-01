---
title: "Shelly 장치"
description: "어떤 세대의 Shelly든 주소만으로 추가하세요. 모든 스위치, 조명, 셔터, 입력, 계량기, 센서가 클라우드 없이 태그가 됩니다."
---

Shelly를 꽂고 HotLoop에 그 주소를 알려 주십시오. 스위치, 조명, 셔터, 입력, 전력 계량기, 센서가 모두 태그로 나타납니다. 그 사이에 브로커도 클라우드도 없습니다. 벽에서 릴레이를 누르면 HotLoop은 같은 순간에 그것을 봅니다.

모든 세대가 동작합니다. Gen2, Gen3, Gen4 장치는 HotLoop의 기본 연결로 통신하며, 이는 HTTP 호출과 라이브 웹소켓입니다. 최초의 Gen1 장치는 자체 HTTP 인터페이스로 읽습니다. Shelly 1, 1PM, 2.5, Plug S, Dimmer 등 첫 제품군이 여기에 해당합니다.

## 세 단계로 Shelly 추가하기

1. 프로토콜 `shelly`와 Shelly의 호스트 이름 또는 IP 주소로 장치를 추가합니다.
2. 로그인을 설정했다면 장치 옵션에 `{"password":"..."}`를 넣으십시오. 사용자는 `admin`입니다. Gen2 이후 장치에는 자체 다이제스트 로그인으로, Gen1 장치에는 Basic으로 응답합니다.
3. 태그는 다음 폴링에서 저절로 추가됩니다. 누군가 활성화하기 전까지 쓰기용으로 활성화된 것은 없습니다.

## 모든 컴포넌트가 기대하는 태그가 됩니다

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

Gen1 장치의 에너지 카운터는 와트분 단위로 세지만 다른 모든 것처럼 Wh로 제공됩니다.

## 태그를 활성화하면 HotLoop이 Safe writes를 거쳐 명령을 보냅니다

태그를 쓰기용으로 활성화하면 HotLoop은 다른 쓰기와 마찬가지로 Safe writes를 거쳐 명령을 보냅니다. 스위치나 릴레이의 `output`, 조명의 `output`과 `brightness`가 여기에 해당합니다. 커버의 `current_pos`와 온도 조절기의 목표값도 해당합니다. 밝기 140처럼 장치가 거부할 값을 쓰면 나가기 전에 거부됩니다.

## 변화는 일어나는 순간 태그에 도달합니다

Gen2 이상 Shelly는 HotLoop으로 웹소켓을 열어 둡니다. 어느 구성 요소에서 바뀌어도 태그에 즉시 반영됩니다. 버튼 누름("input:0 double push")은 장치 아래 로그북에 남습니다. 웹소켓이 살아 있는 동안에는 정기 폴링이 Shelly에 부담을 주지 않습니다. 웹소켓이 끊기면 HotLoop이 복구될 때까지 HTTP로 장치를 읽습니다. 그래서 아무도 보지 못한 이유로 태그가 오래된 값이 되는 일은 없습니다.
