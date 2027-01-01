---
title: "Modbus TCP 게이트웨이, MQTT 변환"
description: "PLC, 드라이브, 계량기를 위한 Modbus TCP 게이트웨이입니다. 워드 순서 네 가지, 40001 번호 체계, Modbus를 MQTT로 한 번에 변환. 무료, 라이선스 키 불필요."
sidebar:
  label: "Modbus를 MQTT로"
---

계량기, 드라이브, PLC가 Modbus를 쓰고, 상위 시스템은 그 값을 MQTT로 받고 싶어 합니다. HotLoop은 가장 짧은 경로이며 네트워크가 끊겨도 계속 동작합니다. 장비의 용도에 맞게 세 가지 방법 중 하나를 고르세요.

| 방법 | 이런 경우에 쓰세요 |
|---|---|
| [Relay](/ko/relay/overview/) | 기계 옆에 두고 폴링해서 전달만 하는 화면 없는 장비를 원할 때. 데이터베이스도 화면도 필요 없습니다. |
| [Gateway, Edge, IoT](/ko/gateway/overview/) | 폴링과 함께 화면, 알람, 히스토리안이 필요하고, 같은 프로세스 안에 브로커도 두고 싶을 때. |
| [Flow](/ko/flow/overview/) | 레지스터와 토픽 사이에 변환을 넣어 직접 연결하고 싶을 때. |

## 지금 돌아가는 라인을 위한 Modbus-MQTT 게이트웨이

Modbus를 MQTT로 한 번에 옮기고, 태그는 여러분이 소유한 네임스페이스에 두세요. [무료 데모 설정하기](https://hotloop.io/free-demo/).

## Modbus TCP 게이트웨이: 매뉴얼에 적힌 워드 순서를 그대로 고르기

제조사마다 float32에서 어느 레지스터가 먼저 오는지 다릅니다. HotLoop은 ABCD, CDAB, BADC, DCBA 네 가지 워드 순서를 모두 지원하며, 제조사 매뉴얼에 적힌 이름 그대로 씁니다. 장치 기본값을 정하고 태그별로 덮어쓸 수 있습니다. 결과는 첫 읽기에서 장치가 가진 그대로의 float 값입니다.

[워드 순서 데모에서 내 레지스터 두 개를 직접 시험해 보세요.](https://hotloop.io/integrations/modbus/#wo-title)

## Modbus를 MQTT로, 단 한 단계로

HotLoop은 Modbus TCP와 RTU 장치를 읽어 일반 토픽이나 Sparkplug B로 MQTT 브로커에 게시합니다. 같은 값을 OPC UA로도 제공합니다. 기계 옆의 저가 장비에 화면 없는 Relay를 올리세요. 업링크가 끊기면 측정값이 디스크에 쌓이고, 복구되면 다시 전송됩니다. 데이터는 그대로 지키고 연결용 코드는 버리게 됩니다.

[Modbus를 MQTT로 변환하는 과정을 단계별로 따라 하세요.](https://hotloop.io/modbus-to-mqtt/)

## 플랜트 전체를 위한 PLC 게이트웨이

Modbus는 1979년부터 플랜트 데이터를 책임져 온 주력 프로토콜입니다. HotLoop은 네이티브 드라이버 스무 개를 갖춘 PLC 게이트웨이입니다. 같은 장비가 Modbus 곁에서 OPC UA, EtherNet/IP, S7comm, MTConnect 등을 함께 읽습니다. Modbus 드라이버는 베어메탈에서 TCP로 실제 Modbus 서버를 상대로 검증했으며, 테스트일은 2026-11-17입니다. 모든 드라이버에는 무엇을 대상으로 테스트했는지 적혀 있습니다. HotLoop Gateway에서 이력과 알람까지 더하면 도구 하나로 사이트 전체를 다룰 수 있습니다.

[HotLoop Gateway 살펴보기.](https://hotloop.io/gateway/)

## 장치 파일 하나로 Relay에서 Modbus 게시하기

relay에 게시할 브로커와 Sparkplug 그룹 ID를 지정해 주세요. relay는 장치 파일 하나를 읽고, `protocol`과 `address`로 그 장치를 Modbus 장치로 만듭니다.

```json
{
  "devices": [
    {
      "id": "meter-01",
      "name": "Line meter",
      "protocol": "modbus",
      "address": "10.0.1.50:502",
      "enabled": true,
      "pollIntervalMs": 1000
    }
  ],
  "tags": [
    {
      "deviceId": "meter-01",
      "name": "Voltage",
      "address": "holding:100:float32:CDAB",
      "dataType": "float",
      "enabled": true
    }
  ]
}
```

[Helm 또는 Podman Quadlet](/ko/relay/install/)으로 relay를 설치하고 브로커를 가리키게 하세요. 그러면 모든 측정값이 규격에 따른 birth, 시퀀스 번호, death와 함께 Sparkplug B 엣지 노드로 나갑니다.

## 매뉴얼에 적힌 그대로 레지스터 주소 쓰기

Modbus의 실수는 조용히 지나갑니다. 워드 순서를 잘못 잡은 두 레지스터짜리 float는 그럴듯해 보이지만 사실이 아닌 숫자가 됩니다. 화면을 믿기 전에 아래 네 줄을 읽어 보세요.

```
holding:100:float32:CDAB    a float across registers 100-101, word-swapped
holding:40:bit3             bit 3 of register 40
input:12:int16              a signed input register
coil:5                      a single coil
```

- **워드 순서.** `ABCD`, `CDAB`, `BADC`, `DCBA` 네 가지를 모두 지원합니다. `byteOrder`로 장치 기본값을 정하고, 태그별로 네 번째 필드로 덮어쓰세요.
- **번호 체계.** 주소는 가공하지 않은 0부터 시작하는 값입니다. 도면이 40001 방식의 번호를 쓴다면 `oneBased: true`를 설정하고 도면의 번호를 그대로 적으세요.
- **블록.** 인접했거나 거의 인접한 레지스터는 하나의 요청으로 합쳐지므로, 태그 60개도 읽기 몇 번으로 끝납니다.

전체 레퍼런스와 드라이버를 어떤 대상으로 실행해 봤는지는 [프로토콜 페이지](/ko/iot/protocols/#modbus-tcprtu)에 있습니다.

## 업링크가 끊겨도 모든 측정값 보존하기

relay는 측정값을 디스크의 파일 큐에 쌓습니다. 브로커가 돌아오면 실시간 값이 나가기 전에 가장 오래된 값부터 큐를 비웁니다. 재전송되는 값에는 모두 `is_historical` 표시가 붙으므로, 상위 호스트가 재전송을 태그의 현재 값으로 착각하는 일이 없습니다. 큐는 기본으로 최대 64 MiB까지 담습니다. 전달은 최소 한 번 보장이므로, 재전송 도중 장애가 난 뒤에는 중복을 받아도 문제가 없는 쪽에서 소비하게 하세요.

## 추가로 배포할 것 없이 Gateway 자체 브로커로 게시하기

HotLoop은 같은 프로세스 안에서 MQTT 브로커를 실행하며, 기본으로 켜져 있고 포트 1883에서 수신합니다. Gateway에 Modbus 장치를 추가하고 [엣지 게시](/ko/edge/edge-publish/)로 그 브로커에 게시하세요. 작은 설치라면 따로 배포할 것이 없습니다. 사이트가 많거나 팬아웃이 많다면 Mosquitto, EMQX 같은 전용 브로커로 연결하세요. 어느 쪽을 쓸지는 [내장 브로커 페이지](/ko/iot/broker/)에 정리되어 있습니다.

## 값이 토픽에 도달하기 전에 Flow로 가공하기

Flow에는 Modbus 읽기·쓰기 노드와 MQTT 5 노드가 있습니다. Modbus 읽기 노드를 MQTT 출력 노드에 연결하고, 그 사이에 Function 또는 Change 노드를 두어 값을 가공하세요. Flow를 시작하는 방법은 [빠른 시작](/ko/flow/quick-start/)에 있습니다.

## 통합 네임스페이스, OPC UA, Relay로 이어가기

- 같은 relay로 [Sparkplug B 기반 통합 네임스페이스를 구축](/ko/guides/unified-namespace/)하세요.
- [OPC UA를 MQTT로](/ko/guides/opc-ua-to-mqtt/), OPC UA를 쓰는 장치용.
- [Relay 설치하기](/ko/relay/install/).

## 구매를 고민하는 분들이 가장 먼저 묻는 질문에 대한 답

### Modbus TCP 게이트웨이란 무엇인가요?

Modbus TCP 게이트웨이는 PLC, 드라이브, 계량기의 레지스터를 읽어 그 값을 필요한 곳에 전달합니다. HotLoop은 네이티브 Modbus 드라이버로 이를 수행하며, 값을 OPC UA, MQTT, Sparkplug B로 제공합니다.

### Modbus를 MQTT로 어떻게 보내나요?

HotLoop은 Modbus TCP와 RTU 장치를 폴링해 일반 토픽이나 Sparkplug B로 MQTT 브로커에 게시합니다. 화면 없는 Relay는 기계 옆의 저가 장비에서 같은 일을 하며, 업링크가 돌아올 때까지 측정값을 디스크에 쌓아 둡니다.

### HotLoop은 Modbus 외에도 쓰는 PLC 게이트웨이인가요?

네. HotLoop은 네이티브 드라이버 스무 개를 제공합니다. OPC UA, Modbus TCP와 RTU, MQTT와 Sparkplug B, EtherNet/IP, S7comm, MTConnect, BACnet/IP, SNMP 등이 포함됩니다. 모든 드라이버에는 무엇을 대상으로 테스트했는지 적혀 있습니다.
