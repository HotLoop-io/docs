---
title: "HotLoop IoT: 한 대용 자동화 기반"
description: "엔티티, 자동화, Glass 화면, 알람, MQTT 디스커버리, 네이티브 드라이버를 장비 한 대에서 실행합니다. HotLoop IoT는 SQLite 또는 Postgres에서 동작합니다."
sidebar:
  label: "개요"
---

:::note[IoT가 출시되었습니다. 첫 출시는 4.18.10입니다]
이미지는 `ghcr.io/hotloop-io/hotloop-iot:{{hotloop}}`입니다. amd64, arm64, arm/v7용으로 빌드되며 크기는 amd64에서 약 63 MB, 저가형 장비에서 약 58 MB입니다. 차트는 `https://hotloop.io/hotloop`의 `hotloop-iot`입니다. 둘 다 로그인 없이 받을 수 있습니다. Quadlet 유닛은 [Podman Quadlet](/ko/install/quadlet/)의 `iot/` 디렉터리에 있습니다. [설치하기](/ko/iot/install/). 이 섹션의 페이지들은 각 기능을 무엇을 상대로 실행해 보았는지 알려 줍니다. 페이지가 릴리스가 아니라 `main`을 따르는 경우에는 그 점도 밝혀 둡니다.
:::

모든 읽기 값이 남고, 모든 알람이 올라가고, 실수로 움직이는 것이 없기를 작은 장비에서 바랍니다. IoT는 그 토대입니다. Edge와 Gateway가 그 위에 만들어집니다. 엔티티, 규칙, 알람, 그리고 누구도 우회할 수 없는 하나의 쓰기 게이트를 갖추고 있습니다. 세 가지 완전한 제품 가운데 가장 작은 이미지입니다. 저가형 ARM 보드, 벽장 속 NUC, 스마트 플러그와 센서, PLC 한 대라면 IoT를 고르십시오.

[Edge](/ko/edge/overview/)는 IoT에 기계 계층을 더한 것이고, [Gateway](/ko/gateway/overview/)는 Edge에 사이트 계층을 더한 것입니다. 더 큰 제품이 IoT에서 무언가를 빼앗는 일은 없으므로 이 페이지들에 있는 것은 모두 양쪽에 들어 있습니다.

## IoT에서 얻는 모든 것

- **엔티티와 플랜트 트리.** 모든 태그는 절대 바뀌지 않는 ID를 가진 엔티티가 되어 하나의 ISA-95 트리에 걸립니다. [엔티티](/ko/iot/entities/), [플랜트 트리](/ko/iot/equipment/).
- **자동화, 규칙 블루프린트, 스크립트, 설정값 레시피.** 저장할 때 컴파일되는 규칙, 이름 붙은 시퀀스, 쓰기 게이트를 거치는 설정값 세트입니다. [자동화](/ko/iot/automations/), [규칙 블루프린트](/ko/iot/blueprints/), [스크립트](/ko/iot/scripts/), [설정값 레시피](/ko/iot/recipes/).
- **헬퍼, 로그북, 태양.** 팀이 직접 관리하는 값, 일어난 모든 일의 하나의 타임라인, 박스에서 계산하는 일출 시각입니다. [헬퍼](/ko/iot/helpers/), [로그북](/ko/iot/logbook/), [태양](/ko/iot/sun/).
- **Glass, 알림, 에이전트 접근.** Glass 화면은 역할별로 만들어지고 알람은 휴대폰을 호출합니다. 에이전트는 공장을 읽고 사용자가 활성화한 것만 건드립니다. [HotLoop Glass](/ko/iot/dashboards/), [알림](/ko/iot/notifications/), [에이전트 접근](/ko/iot/mcp/).
- **모든 네이티브 드라이버(심볼 이름 기반 CODESYS 런타임과 UADP 기반 OPC UA PubSub 포함), 디스커버리를 갖춘 MQTT, 내장 브로커.** [네이티브 드라이버](/ko/iot/protocols/), [브로커](/ko/iot/broker/), [MQTT 디스커버리](/ko/iot/mqtt-discovery/), [네트워크 디스커버리](/ko/iot/network-discovery/).
- **바로 연결되는 장치와, 지금 쓰는 것에서 가져오기.** 시리얼과 텍스트 장치, Arduino 보드, ONVIF 카메라, Shelly 장치는 클라우드를 거치지 않고 태그가 됩니다. Home Assistant 백업과 Ignition Perspective 프로젝트는 규칙, 스크립트, Glass 화면으로 넘어옵니다. CODESYS PLC 자체의 알람은 알람 목록에 들어옵니다. [시리얼과 텍스트 장치](/ko/iot/serial-protocols/), [Arduino](/ko/iot/firmata/), [ONVIF 카메라](/ko/iot/onvif/), [Shelly](/ko/iot/shelly/), [홈 팩](/ko/iot/home-pack/), [Home Assistant 가져오기](/ko/iot/home-assistant-import/), [Perspective 가져오기](/ko/iot/perspective-import/), [CODESYS 알람](/ko/iot/codesys-alarms/).
- **명령을 활성화하기 전까지 읽기 전용인 UniFi**와 **자체 데이터베이스나 Kafka 브로커에 기록되는 이력.** UniFi는 네트워크를 읽습니다. 명령에 해당하는 몇 가지 포인트(위치 확인 LED, 재시작, PoE 전원 껐다 켜기, 무선 네트워크 켜기와 끄기, 클라이언트 차단)는 누군가 그 태그를 쓰기 가능으로 지정하기 전에는 아무것도 하지 않습니다. [UniFi](/ko/iot/unifi/), [히스토리안 대상](/ko/iot/historian-targets/).
- **날씨, 에너지, 옮길 수 있는 화면, 그리고 열세 가지 추가 언어.** 지붕 위 기상 관측소는 엔티티 하나입니다. 계량기는 사용한 에너지로 읽는 태그이며, 요금표와 수요 요금을 적용해 15분 단위로 저장됩니다. Glass 화면은 파일로 내보내 다른 설치에 가져올 수 있습니다. CODESYS 시각화는 화면으로 가져옵니다. 웹 UI는 영어와 열세 가지 추가 언어로 표시됩니다. [에너지](/ko/iot/energy/), [날씨](/ko/iot/weather/), [화면 파일](/ko/iot/screen-file/), [CODESYS 화면 가져오기](/ko/iot/codesys-screen-import/), [언어](/ko/iot/languages/).
- **사용자, 백업, 추가만 하는 마이그레이션.** [인증](/ko/iot/authentication/), [백업](/ko/iot/backup/), [마이그레이션](/ko/iot/migrations/), [HTTP API](/ko/iot/api/).

[쓰기 게이트](/ko/gateway/write-gate/)는 실제 공장이 이 중 무엇이든 보기 전에 읽어야 할 한 페이지입니다. 모든 제품에 적용됩니다.

## IoT는 작게 유지됩니다: 기계와 사이트 계층은 Edge와 Gateway에 있습니다

Edge와 Gateway에는 OPC UA 서버와 저장 후 전달을 갖춘 Sparkplug 게시가 있습니다. 플릿, 멀티 사이트, 예약 보고서도 있습니다. IoT에서는 이 중 어느 것도 꺼져 있는 것이 아니라 바이너리에 들어 있지 않습니다. 환경 변수로도, 운 나쁜 날에도 켤 수 없습니다. API는 모든 라우트를 그대로 유지하며, IoT에 없는 기능의 라우트는 `404`로 답하고 그것을 가진 제품의 이름을 알려 줍니다.

## 장비에 맞춰 SQLite 또는 PostgreSQL 고르기

IoT는 SQLite 또는 PostgreSQL에서 동작합니다. 차트와 Quadlet 유닛은 기본으로 PostgreSQL 17을 실행하며 이력을 30일 보관합니다. `HOTLOOP_DB_TYPE=sqlite`로 하면 데이터베이스 컨테이너 없이 전체가 파일 하나에 담깁니다. 차트에서는 `database.type`이며, IoT 차트에 `timescaledb`를 요청하면 설치가 실패합니다. 다른 데이터베이스로 옮기는 것은 백업과 복원입니다. [제품 라인업](/ko/products/)에 표가 있고 [백업](/ko/iot/backup/)에 복원 방법이 있습니다.

## Helm 또는 Podman Quadlet으로 설치하기

두 가지 방법은 라인업의 다른 제품과 같습니다. [IoT 설치 페이지](/ko/iot/install/)에 두 가지 모두의 명령이 있습니다. 장비는 `:stable`을 따라 스스로 업데이트하며, 업데이트가 시작되지 않을 때 어떻게 되는지는 [그 페이지](/ko/install/auto-update/)에 있습니다.

[무료 데모 설정하기](https://hotloop.io/free-demo/)로 같은 시간 안에 첫 장치를 읽어 보십시오.

공장에서 쓰시나요? [기업에서 HotLoop 사용하기](/ko/business/)에서 라이선스와 문의 방법을 안내합니다.
