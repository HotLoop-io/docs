---
title: "OPC UA를 MQTT로 변환"
description: "OPC UA 서버를 MQTT Sparkplug B로 바꾸고 다시 OPC UA로 제공합니다. 폴링 없이 구독으로 동작하는 게이트웨이이며, 무료에 라이선스 키도 필요 없습니다."
sidebar:
  label: "OPC UA에서 MQTT로"
---

장비에서 OPC UA 서버가 돌고 있고, 나머지 플랜트는 그 값을 MQTT로 받고 싶어 합니다. HotLoop이 서버를 구독해 모든 값을 Sparkplug B로 다시 게시하고, 그 값을 OPC UA로 되돌려 제공합니다.

네이티브 드라이버 스무 개가 OPC UA, Modbus, Sparkplug B를 하나의 네임스페이스로 모으고, 그 네임스페이스는 여러분의 것입니다. 무료이며 라이선스 키도 필요 없습니다. 내 OPC UA 서버에서 [무료 데모 설정하기](https://hotloop.io/free-demo/).

## OPC UA PubSub도 플랜트의 나머지와 같은 스트림에 담으세요

OPC UA PubSub도 다른 모든 드라이버와 같은 스트림에 합류하므로, 하나의 네임스페이스가 플랜트 전체를 실어 나릅니다. [무료 데모 설정하기](https://hotloop.io/free-demo/).

## Relay를 서버로 향하게 하고 첫 노드 읽기

서버와 노드 ID를 장치 파일 하나에 적어 두면 Relay가 읽어 옵니다.

```json
{
  "devices": [
    {
      "id": "press-01",
      "name": "Press 1",
      "protocol": "opcua",
      "address": "opc.tcp://press-01.local:4840",
      "enabled": true,
      "pollIntervalMs": 1000
    }
  ],
  "tags": [
    {
      "deviceId": "press-01",
      "name": "Zone1_Temp",
      "address": "ns=2;s=Zone1.Temp",
      "dataType": "float",
      "enabled": true
    }
  ]
}
```

Helm 또는 Podman Quadlet으로 [Relay를 설치](/ko/relay/install/)하고 브로커와 그룹을 지정하세요. 그러면 태그가 Sparkplug B 엣지 노드로 나타납니다.

## 스캔마다 폴링하지 말고 서버가 변경 때마다 값을 밀어 주게 하기

OPC UA 드라이버는 값이 바뀔 때 서버가 값을 보내 달라고 요청합니다. 서버가 감당할 수 있는 주기를 정하므로, 스캔마다 같은 질문을 되풀이하지 않습니다.

서버가 구독을 거부하면 일괄 읽기를 사용하고, 장치는 계속 동작합니다. 구독이 아무것도 전달하지 않으면 장치가 다시 연결될 때까지 드라이버가 직접 읽습니다. 첫 게시를 놓쳐도 설정값이 bad로 남는 일은 없습니다.

## 사용자 이름과 비밀번호로 보안 서버에 연결하기

이 드라이버는 Ignition 8.3.9와 양방향으로, 보안 채널에서 사용자 이름과 비밀번호를 쓰는 방식으로 실행해 확인했습니다. 보안 서버의 인증서와 신뢰 저장소는 relay의 데이터 볼륨에 있어서 파드가 옮겨가도 유지됩니다. 그 밖에 어떤 대상과 실행해 보았는지는 [프로토콜 페이지](/ko/iot/protocols/#opc-ua)에 모두 나와 있습니다.

## 값을 OPC UA로 SCADA에 다시 제공하기

HotLoop Edge와 Gateway는 각자 [OPC UA 서버](/ko/edge/opc-ua-server/)를 실행합니다. SCADA는 이들이 수집한 값을 읽을 수 있고, OPC UA를 쓰지 않던 장치의 값도 포함됩니다. Gateway를 생산 라인 전체의 단일 OPC UA 엔드포인트로 쓰세요.

## Modbus, 통합 네임스페이스, 저장 후 전달로 이어가기

- [Modbus를 MQTT로](/ko/guides/modbus-to-mqtt/), Modbus를 쓰는 장치용.
- [Sparkplug B 기반 통합 네임스페이스](/ko/guides/unified-namespace/).
- [엣지 게시와 저장 후 전달](/ko/edge/edge-publish/).
