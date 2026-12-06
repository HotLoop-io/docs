---
title: "HotLoop IoT 개요"
description: "HotLoop IoT는 자동화의 기반입니다. 엔티티, 자동화, Glass 화면, 알람, MQTT, 모든 네이티브 드라이버를 Go로 만들었고 SQLite나 Postgres에서 동작합니다."
sidebar:
  label: "개요"
---

:::note[IoT가 출시되었습니다. 첫 출시는 4.18.10입니다]
이미지는 amd64, arm64, arm/v7용으로 빌드된 `ghcr.io/hotloop-io/hotloop-iot:{{hotloop}}`이며 amd64에서 약 31 MB, Pi에서 약 29 MB입니다. 차트는 `https://hotloop.io/hotloop`의 `hotloop-iot`입니다. 둘 다 로그인 없이 받을 수 있습니다. Quadlet 유닛은 [Podman Quadlet](/ko/install/quadlet/)의 `iot/` 디렉터리에 있습니다. [설치하세요](/ko/iot/install/). 이 섹션의 페이지는 각 기능을 무엇과 함께 실행해 보았는지 알려 주며, 페이지가 릴리스가 아니라 `main`을 따르는 경우에는 그것도 알려 줍니다.
:::

IoT는 Edge와 Gateway가 그 위에 만들어진 기반입니다. 눈앞의 박스가 Pi, 벽장 속 NUC, 스마트 플러그와 센서 한 랙, 또는 작업대 위의 PLC 한 대라면 이 제품입니다. 완전한 세 제품 중 가장 작은 이미지이지만, HotLoop을 쓸모 있게 만드는 모든 것, 즉 엔티티, 규칙, 알람, 그리고 어떤 것도 우회할 수 없는 하나의 쓰기 게이트를 갖추고 있습니다.

더 큰 제품이 이것에서 무언가를 빼는 일은 없습니다. [Edge](/ko/edge/overview/)는 IoT에 기계 계층을 더한 것이고, [Gateway](/ko/gateway/overview/)는 Edge에 사이트 계층을 더한 것입니다. 이 페이지들의 모든 내용은 둘 다에 들어 있습니다.

## IoT가 가진 것

- **엔티티와 플랜트 트리.** 모든 태그는 절대 바뀌지 않는 ID를 가진 엔티티가 되어 하나의 ISA-95 트리에 걸립니다. [엔티티](/ko/iot/entities/), [플랜트 트리](/ko/iot/equipment/).
- **자동화, 규칙 블루프린트, 스크립트, 설정값 레시피.** 저장할 때 컴파일되는 규칙, 이름 붙은 시퀀스, 쓰기 게이트를 거치는 설정값 세트입니다. [자동화](/ko/iot/automations/), [규칙 블루프린트](/ko/iot/blueprints/), [스크립트](/ko/iot/scripts/), [설정값 레시피](/ko/iot/recipes/).
- **헬퍼, 로그북, 태양.** 팀이 직접 관리하는 값, 일어난 모든 일의 하나의 타임라인, 박스에서 계산하는 일출 시각입니다. [헬퍼](/ko/iot/helpers/), [로그북](/ko/iot/logbook/), [태양](/ko/iot/sun/).
- **Glass, 알림, 에이전트 액세스.** 역할별로 만든 HotLoop Glass 화면, 전화로 알려 주는 알람, 공장을 읽고 활성화한 것만 건드릴 수 있는 에이전트입니다. [HotLoop Glass](/ko/iot/dashboards/), [알림](/ko/iot/notifications/), [에이전트 액세스](/ko/iot/mcp/).
- **모든 네이티브 드라이버(심볼 이름 기반 CODESYS 런타임과 UADP 기반 OPC UA PubSub 포함), 디스커버리를 갖춘 MQTT, 내장 브로커.** [네이티브 드라이버](/ko/iot/protocols/), [브로커](/ko/iot/broker/), [MQTT 디스커버리](/ko/iot/mqtt-discovery/), [네트워크 디스커버리](/ko/iot/network-discovery/).
- **바로 연결되는 장치와, 지금 쓰는 것에서 가져오기.** 시리얼·텍스트 장치, Arduino 보드, ONVIF 카메라, Shelly 장치가 클라우드 없이 태그가 됩니다. Home Assistant 백업과 Ignition Perspective 프로젝트는 규칙, 스크립트, Glass 화면으로 넘어오고, CODESYS PLC 자체의 알람은 알람 목록에 나타납니다. [시리얼·텍스트 장치](/ko/iot/serial-protocols/), [Arduino](/ko/iot/firmata/), [ONVIF 카메라](/ko/iot/onvif/), [Shelly](/ko/iot/shelly/), [홈 팩](/ko/iot/home-pack/), [Home Assistant 가져오기](/ko/iot/home-assistant-import/), [Perspective 가져오기](/ko/iot/perspective-import/), [CODESYS 알람](/ko/iot/codesys-alarms/).
- **명령을 활성화하기 전까지 읽기 전용인 UniFi,** 그리고 **자체 데이터베이스나 Kafka 브로커에 기록되는 이력.** UniFi는 네트워크를 읽으며, 명령인 몇 개의 포인트(위치 확인 LED, 재시작, PoE 전원 사이클, 무선 네트워크 켜기와 끄기, 클라이언트 차단)는 누군가 그 태그를 쓰기 가능으로 표시하기 전까지 아무것도 하지 않습니다. [UniFi](/ko/iot/unifi/), [히스토리안 대상](/ko/iot/historian-targets/).
- **날씨, 에너지, 함께 이동하는 화면, 그리고 13개 언어 추가.** 지붕 위 기상 관측소 하나가 엔티티 하나입니다. 계량기는 사용한 에너지로 읽는 태그이며, 요금제와 수요 요금과 함께 15분 단위로 보관됩니다. Glass 화면은 파일로 내보내 다른 설치에 가져올 수 있고, CODESYS 시각화는 화면으로 가져옵니다. 웹 UI는 영어와 13개 언어를 지원합니다. [에너지](/ko/iot/energy/), [날씨](/ko/iot/weather/), [화면 파일](/ko/iot/screen-file/), [CODESYS 화면 가져오기](/ko/iot/codesys-screen-import/), [언어](/ko/iot/languages/).
- **사용자, 백업, 추가만 하는 마이그레이션.** [인증](/ko/iot/authentication/), [백업](/ko/iot/backup/), [마이그레이션](/ko/iot/migrations/), [HTTP API](/ko/iot/api/).

[쓰기 게이트](/ko/gateway/write-gate/)는 실제 공장이 이 중 무엇이든 보기 전에 읽어야 할 한 페이지입니다. 모든 제품에 적용됩니다.

## 없는 것

OPC UA 서버, 저장 후 전달 방식의 Sparkplug 게시, 플릿, 멀티 사이트, 예약 보고서는 없습니다. IoT에서 이것들은 꺼져 있는 것이 아니라 바이너리에 들어 있지 않으므로, 어떤 환경 변수나 사고로도 켤 수 없습니다. 그래도 API는 모든 경로를 유지하며, IoT에 없는 기능의 경로는 `404`로 응답하고 그 기능이 있는 제품을 알려 줍니다.

## 데이터베이스

SQLite 또는 PostgreSQL입니다. 차트와 Quadlet 유닛은 기본으로 PostgreSQL 17을 실행하며 이력을 30일 보관하고, `HOTLOOP_DB_TYPE=sqlite`로 두면 데이터베이스 컨테이너 없이 파일 하나로 모두 동작합니다. 차트에서는 `database.type`이며, IoT 차트에 `timescaledb`를 요청하면 설치가 실패합니다. 다른 데이터베이스로 옮기려면 백업과 복원이 필요합니다. 표는 [제품 라인업](/ko/products/)에, 복원은 [백업](/ko/iot/backup/)에 있습니다.

## 설치

Helm 또는 Podman Quadlet이며, 나머지 제품군과 같은 두 가지 방법입니다. 두 방법의 명령은 [IoT 설치 페이지](/ko/iot/install/)에 있습니다. 박스는 `:stable`을 따라 스스로 업데이트하며, 업데이트가 시작되지 못할 때 어떻게 되는지는 [그 페이지](/ko/install/auto-update/)에 있습니다.

공장에서 쓰시나요? [기업에서 HotLoop 사용하기](/ko/business/)에서 라이선스와 문의 방법을 안내합니다.
