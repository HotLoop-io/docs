---
title: "Sparkplug B 통합 네임스페이스"
description: "MQTT Sparkplug B 위에 통합 네임스페이스를 구축하세요. Relay가 기계에서 게시하고, 브로커가 허브가 되며, Gateway가 primary host 역할을 맡습니다."
sidebar:
  label: "통합 네임스페이스"
---

통합 네임스페이스는 모든 기계가 일관된 이름으로 데이터를 게시하는 한 곳으로, 보통 MQTT 브로커입니다. 값이 필요한 쪽은 장치를 거치지 않고 그곳에서 읽습니다. HotLoop은 각 역할을 이미 제공되는 구성 요소로 채워 줍니다.

| 역할 | HotLoop 구성 요소 | 하는 일 |
|---|---|---|
| 엣지 노드 | [Relay](/ko/relay/overview/) | 기계를 폴링해 Sparkplug B로 게시하며, 장애에 대비한 디스크 큐를 갖추고 있습니다. |
| 허브 | [내장 브로커](/ko/iot/broker/) 또는 직접 쓰는 브로커 | 네임스페이스를 실어 나릅니다. |
| primary host | [Gateway](/ko/gateway/overview/) | birth와 death를 추적하고, 이력을 보관하고, 알람을 발생시키며, 측정값을 데이터베이스에 기록합니다. |

## 21개의 네이티브 드라이버가 채우는 Unified Namespace 소프트웨어

데이터를 제각각의 스트림에 흩어 두지 마세요. HotLoop이 모두 여러분이 소유한 하나의 네임스페이스에 기록합니다. [무료 데모 설정하기](https://hotloop.io/free-demo/).

## 규격 그대로 구현한 MQTT Sparkplug B primary host

HotLoop은 규격이 요구하지만 대부분의 연동이 건너뛰는 것을 그대로 수행합니다. 대응하는 will과 함께 retained STATE birth를 게시하므로 엣지 노드는 타임아웃 없이 호스트가 끊긴 것을 알 수 있습니다. 노드마다 시퀀스를 추적하고, 번호가 건너뛰거나 호스트가 다시 연결되면 노드에게 다시 알리라고 요청합니다. 각 death를 올바른 birth와 짝지으므로, 오래된 death 인증서가 현재 세션을 끊는 일이 없습니다.

[무료 데모를 설정하고 첫 노드를 연결하세요.](https://hotloop.io/free-demo/)

## 지금 바로 제공되는 구성 요소로 만드는 통합 네임스페이스 소프트웨어

모든 기계의 데이터가 이름과 상태를 가진 채 한곳에 모입니다. HotLoop이 모든 구성 요소를 제공합니다. Relay는 기계에서 게시하고 MQTT 브로커가 허브가 됩니다. Gateway는 Sparkplug primary host로서 이력과 알람을 보관합니다. 내장 브로커를 쓰거나 Mosquitto, EMQX 등 다른 브로커로 모두 연결하세요. Helm 또는 Podman Quadlet으로 설치합니다.

[통합 네임스페이스를 단계별로 구축하세요.](https://hotloop.io/unified-namespace/)

## 1단계: 플랜트에 맞는 브로커 고르기

relay가 몇 대뿐인 플랜트라면 기본으로 켜져 있는 내장 브로커(포트 1883)로 충분합니다. 독립적인 Sparkplug 호스트, 매우 높은 팬아웃, 사이트 간 브리징, 클러스터링이 필요하면 Mosquitto, EMQX 같은 전용 브로커를 쓰세요. Gateway와 relay를 그 브로커로 향하게 하면 됩니다. 어디까지가 내장 브로커의 몫인지는 [브로커 페이지](/ko/iot/broker/)가 구분해 줍니다.

## 2단계: 기계마다 Relay를 두고 네임스페이스 이름 정하기

[relay를 설치](/ko/relay/install/)하고 `edgePublish.broker`, 플랜트용 `edgePublish.group`, 기계마다 고정된 `edgePublish.node`를 설정하세요. 그룹과 노드 이름은 모든 토픽의 앞부분이 됩니다. 네임스페이스가 읽히기를 원하는 대로 이름을 정하세요.

각 relay는 Gateway와 같은 드라이버로 폴링하며, OPC UA, Modbus, EtherNet/IP, S7comm, MTConnect, HTTP가 포함됩니다. 모든 값을 Sparkplug B 엣지 노드로 전달합니다. 장치 파일 예시는 [Modbus를 MQTT로](/ko/guides/modbus-to-mqtt/)와 [OPC UA를 MQTT로](/ko/guides/opc-ua-to-mqtt/)에 있습니다.

## 3단계: Gateway를 primary host로 만들고 네임스페이스 읽기

브로커를 MQTT 장치로 추가하고 `spb:` 주소로 네임스페이스를 읽으세요.

```
spb:Plant|press-line-3||Node/Uptime       a node-level metric
spb:Plant|press-line-3|press-01|Zone1_Temp   a device metric
```

retained `STATE` birth에는 대응하는 will이 붙어 있어서, 엣지 노드가 타임아웃 없이 호스트가 끊긴 것을 알 수 있습니다. 노드마다 순환하는 시퀀스 번호를 추적하다가 번호가 빠지면 rebirth를 요청합니다. 자세한 내용은 [프로토콜 페이지](/ko/iot/protocols/#mqtt와-sparkplug-b)에 있습니다.

## 네트워크가 끊겨도 네임스페이스를 온전하게 유지하기

relay는 측정값을 디스크 큐에 쌓아 둡니다. 브로커가 돌아오면 순서대로 재전송하고 각 값에 `is_historical`을 표시하므로, 네임스페이스가 빈 구간을 채웁니다. 큐는 기본으로 최대 64 MiB까지 담습니다.

## 장비를 찾아가지 않고 Gateway에서 다음 기계 추가하기

Gateway에서 보낸 장치 파일은 재시작 없이 relay에 바로 적용됩니다. 장치를 추가하는 일은 장비를 찾아가는 일이 아니라 Gateway에서 하는 변경입니다. relay를 등록하고 파일을 보내는 방법은 [플릿 관리](/ko/gateway/fleet/)에 있습니다.

## 구매를 고민하는 분들이 가장 먼저 묻는 질문에 대한 답

### MQTT Sparkplug B란 무엇인가요?

Sparkplug B는 MQTT 토픽과 페이로드에 구조를 부여합니다. birth는 노드가 가진 것을 알리고, death는 노드가 사라졌음을 알립니다. 시퀀스 번호 덕분에 호스트는 빠진 구간을 알아채고 rebirth를 요청할 수 있습니다. HotLoop은 양쪽 모두를 구현합니다.

### HotLoop은 Sparkplug B primary host로 동작하나요?

네. HotLoop은 완전한 primary host application으로 동작합니다. 대응하는 will과 함께 retained STATE birth를 게시하고 노드마다 시퀀스를 추적합니다. 또한 rebirth를 요청하고, 각 death를 올바른 birth와 짝짓습니다.

### HotLoop은 통합 네임스페이스 소프트웨어인가요?

네. Relay가 Sparkplug B 엣지 노드이고 MQTT 브로커가 허브입니다. Gateway는 이력과 알람을 보관하는 primary host입니다.
