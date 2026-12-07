---
title: "HotLoop 로드맵"
description: "HotLoop core가 오늘 제공하는 것과 다음에 할 일: 드라이버, Glass 화면, Edge, 플릿 관리, OPC UA PubSub."
---

HotLoop core는 IoT, Edge, Gateway, Edge Relay입니다. 코드베이스 하나, 버전 하나, 릴리스 하나로 네 제품이 함께 나옵니다. 지금 제공되는 것에 있는 모든 항목은 오늘 제품에 들어 있습니다. 다음은 각 항목이 도착하면 무엇을 하게 되는지를 말합니다.

다른 제품군은 자체 로드맵이 있습니다. <a href="/ko/flow/roadmap/">Flow</a>, <a href="/ko/cascade/roadmap/">Cascade</a>, <a href="/ko/codesys/roadmap/">HotLoop for CODESYS</a>, <a href="/ko/transmitter/roadmap/">Transmitter</a>. <a href="/ko/products/">제품군</a> 페이지에서 여덟 가지를 나란히 볼 수 있습니다.

## 지금 제공되는 것

- **하나의 프로그램에 담긴 네이티브 드라이버 열아홉 개.** OPC UA, Modbus TCP/RTU, MQTT와 Sparkplug B, EtherNet/IP, S7comm, MTConnect, HTTP와 REST, UniFi Network, SNMP, BACnet/IP, CODESYS, OPC UA PubSub, Shelly, Firmata, ONVIF, UniFi Protect, UniFi Access, 텍스트 및 시리얼 프로토콜, Box health. 설치할 플러그인도, 구매할 드라이버 팩도 없습니다.
- **태그마다 엔티티가 있는 플랜트 트리.** ISA-95 트리 하나, 절대 바뀌지 않는 ID, 그리고 실제로 그것을 이루는 태그로 만든 모터, 밸브, PID 루프가 있어 규칙, 화면, 에이전트가 플랜트처럼 읽힙니다.
- **헬퍼, 스크립트, 설정값 레시피, 규칙 블루프린트, 로그북.** 저장할 때 컴파일되는 규칙, 이름 붙은 시퀀스, 검사하고 다시 읽어 확인하는 한 단계로 적용되는 제품 전환, 일어난 모든 일의 타임라인 하나, 박스에서 계산하는 태양 위치.
- **패널, 벽면, 휴대폰을 위한 Glass 화면.** 역할별 화면, 배관으로 연결된 공정 기호, 고성능 보기, 공유 패널의 PIN 또는 배지 로그인, Glass 화면으로 가져온 CODESYS 화면, 설치 사이를 오가는 화면 파일.
- **가이드형 통합과 디스커버리.** MQTT의 ESPHome, Zigbee2MQTT, Tasmota, Shelly 장치와 mDNS, SSDP, DHCP로 스스로를 알리는 장치. 모두 활성화하기 전까지는 읽기 전용으로 들어옵니다.
- **에너지, 날씨, 알람 호출.** 요금제와 수요 요금이 적용되는 에너지로 읽는 계량기, 하나의 엔티티인 지붕 관측소, 휴대폰을 호출하는 ISA-18.2 알람.
- **UniFi, 읽기와 명령.** Network, Protect, Access, 전원. MAC으로 식별하는 클라이언트, 새로운 것이 나타나면 알람을 울리는 OT 감시, 쿨다운과 보호된 업링크가 있는 포트 전원 사이클, 응답 없는 장치의 포트를 한 번 사이클한 뒤 알람을 울리는 자가 복구 블루프린트.
- **히스토리언 대상.** 이력을 자신의 데이터베이스에 쓰거나 Kafka 이벤트 스트림으로 내보냅니다.
- **OPC UA PubSub.** UADP로 구독하고 게시하며, 서명·암호화된 메시지와 멀티캐스트 라우터 경유를 지원합니다.
- **Ignition 상호운용.** 보안 채널로 Ignition 8.3.9와 양방향으로 읽는 OPC UA.
- **Edge.** 이미 쓰고 있는 SCADA를 위한 OPC UA 서버와, 업링크가 끊겨도 플랜트를 계속 돌리는 저장 후 전달 방식의 Sparkplug 게시.
- **Edge Relay와 플릿 관리.** 데이터베이스도 화면도 없는 작은 전달기, 그리고 등록된 모든 릴레이를 추적하고 명령하는 Gateway.
- **에이전트 액세스.** 에이전트가 플랜트를 읽고 활성화한 것만 건드리도록 Safe writes를 거치는 170개가 넘는 도구.
- **Safe updates와 Safe writes.** 박스는 `:stable`을 따르다가 업데이트가 시작되지 않으면 스스로 되돌리고, 모든 쓰기는 감사 기록이 남는 하나의 관문을 지납니다.

## 다음

- **OPC UA PubSub의 키 순환.** Security Key Service로 서명·암호화된 PubSub 키가 고정되지 않고 순환합니다.
- **Siemens, Beckhoff와의 PubSub.** HotLoop이 게시하는 데이터의 배열·구조체 필드, 보내고 응답하는 디스커버리 요청, Siemens와 Beckhoff 게시자와의 실행.
- **설정 화면의 스위치.** 설정에서 OPC UA 서버, 저장 후 전달, MQTT 브로커, 백업을 켜고 끄고, 각각 실행 중인지 확인하며, 재시작과 업그레이드를 거쳐도 선택을 유지합니다. 14개 언어 모두에서.
- **더 많은 서버와의 OPC UA.** KEPServerEX, WinCC, Siemens, Beckhoff, 각 실행 결과 공개.
- **읽는 곳에서 받는 리포트.** 실제 메일 제공업체를 통한 전달, Excel과 Google Sheets로의 전달, 휴대폰 브라우저에서의 열람.
