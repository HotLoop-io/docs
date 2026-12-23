---
title: "CODESYS 0.3.12 릴리스 노트"
description: "차트는 HotLoop 4.24.7을 감쌉니다. HotLoop은 노드 자체 네트워크에서 실행됩니다. OPC UA는 설정 없이 4840에 있습니다."
sidebar:
  label: "0.3.12"
---

## 바뀐 내용

- 차트는 HotLoop 4.24.7을 감쌉니다. 모든 기능에 이름이 하나뿐입니다. OPC UA Service는 4840에 있습니다.

- HotLoop은 기본으로 노드 자체 네트워크에서 실행됩니다. 노드의 카드에서 OPC UA PubSub 퍼블리셔의 멀티캐스트를 듣습니다.

- OPC UA 서버는 4850에서 수신하고 Service는 4840을 게시합니다. 런타임은 노드에서 자기 4840을 유지합니다.

- Gotify와 Discord 채널이 켜져 있고, 파드는 더 이상 아무도 만들지 않은 시크릿을 기다리지 않습니다.

런타임은 노드에서 자기 4840을 유지합니다. 클라이언트는 4840의 HotLoop Service로 PLC의 변수를 읽습니다. HotLoop은 노드 자체 카드에서 퍼블리셔의 멀티캐스트를 듣습니다.

0.3.12는 실제 클러스터에서 노드 네트워크의 실제 CODESYS 런타임 옆에 설치했습니다. provisioner가 장치, 알람, 화면을 수작업 없이 만들었습니다. 클라이언트가 4840의 Service로 PLC의 변수를 읽었습니다. 브로커, 백업, store and forward는 재시작 없이 동작했습니다. 런타임 자체의 OPC UA 서버는 내내 노드의 4840에서 응답했습니다.

hotloop.io/hotloop-codesys/ 또는 EmberCORE App Store에서 설치하세요. 노드에서 이미 1883에 브로커가 돌고 있나요? `hotloop-edge.broker.port`도 빈 포트로 설정하세요.
