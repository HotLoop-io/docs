---
title: "HotLoop 설치, 오늘 PLC 읽기"
description: "Helm으로 k3s에, 또는 Podman Quadlet으로 장비에 모든 HotLoop 제품을 설치하세요. 모든 장비가 stable 태그를 따라 스스로 업데이트합니다."
sidebar:
  label: "설치"
---

긴 설정 없이 HotLoop가 설비를 읽게 하고 싶으시다면, 실제로 쓸 수 있는 설치 방법이 두 가지 있습니다. k3s나 모든 Kubernetes에서는 Helm을, 클러스터에 속하지 않은 장비에서는 Podman과 Quadlet을 사용하세요. 둘 다 시작한 셸이 사라진 뒤에도 계속 실행됩니다. 단순한 `podman run`은 가볍게 시험해 보기에 좋고 Flow 페이지도 그렇게 안내하지만, 설치는 아닙니다.

## 장비에 맞는 설치 방법을 고르세요

| 환경 | 사용 | 페이지 |
|---|---|---|
| k3s 또는 Kubernetes 클러스터 | Helm | [k3s와 Helm](/ko/install/helm/) |
| 클러스터 없는 저렴한 ARM 보드, NUC 또는 소형 산업용 PC | Podman Quadlet | [Podman Quadlet](/ko/install/quadlet/) |
| 둘 중 어느 쪽이든, 업데이트가 어떻게 동작하는지 알고 싶을 때 | | [안전한 업데이트](/ko/install/auto-update/) |

## 여덟 가지 제품 중 무엇이든 오늘 설치하세요

| 제품 | 최신 릴리스 | Helm | Quadlet | 시작하기 |
|---|---|---|---|---|
| [HotLoop IoT](/ko/iot/overview/) | {{hotloop}} | 예 | 예 | [IoT 설치](/ko/iot/install/) |
| [HotLoop Edge](/ko/edge/overview/) | {{hotloop}} | 예 | 예 | [Edge 설치](/ko/edge/install/) |
| [HotLoop Gateway](/ko/gateway/overview/) | {{hotloop}} | 예 | 예 | [Gateway 설치](/ko/gateway/install/) |
| [HotLoop Relay](/ko/relay/overview/) | {{hotloop}} | 예 | 예 | [Relay 설치](/ko/relay/install/) |
| [HotLoop Flow](/ko/flow/overview/) | {{flow}} | 예 | 예 | [Flow 설치](/ko/flow/install/) |
| [HotLoop Cascade](/ko/cascade/overview/) | {{cascade}} | 예, 로그인 불필요 | 예, 로그인 불필요, 참고: [Podman Quadlet로 Cascade 실행](/ko/cascade/quadlet/) | [Cascade 실행](/ko/cascade/running/) |
| [HotLoop for CODESYS](/ko/codesys/overview/) | {{codesys}} | 예, 또는 EmberCORE App Store | 아니요 | [HotLoop for CODESYS 설치](/ko/codesys/install/) |
| [HotLoop Transmitter](/ko/transmitter/overview/) | 1.3.0 | 아니요, CODESYS 라이브러리입니다 | 아니요, CODESYS 라이브러리입니다 | [Transmitter 설치](/ko/transmitter/install/) |

HotLoop IoT, Edge, Gateway, Relay는 하나의 태그에서 함께 나오므로 같은 버전 번호를 씁니다. Flow, Cascade, HotLoop for CODESYS, Transmitter는 각자 버전이 있습니다. IoT, Edge, Gateway의 Quadlet 유닛은 Podman 5.0 이상이 필요하고, Relay의 유닛은 Podman 4.9.3에서 실행해 보았습니다. Debian Bookworm은 Quadlet이 없는 Podman 4.3을 제공하므로, 저가형 장비는 Trixie 이상으로 올리세요.

## EmberNET App Store에서 1분 7초 만에 설치하세요

EmberNET에서는 App Store가 곧 설치입니다. 선택한 노드에서 같은 Helm 차트를 대신 실행하므로 차트, 값 파일, 명령줄이 필요 없습니다. 실제 노드에서 시간을 재 보니 App Store를 열고 보드에 실시간 값이 나타나기까지 1분 7초였습니다.

<figure>
<video controls preload="none" playsinline width="1920" height="1080" poster="/embernet-install/poster.webp" aria-label="Installing HotLoop Gateway from the EmberNET App Store, start to live data in 1 minute 7 seconds" style="width:100%;height:auto;aspect-ratio:16/9">
<source src="/embernet-install/install-hotloop-on-embernet.mp4" type="video/mp4" />
<source src="/embernet-install/install-hotloop-on-embernet.webm" type="video/webm" />
이 브라우저에서는 영상을 재생할 수 없습니다. <a href="/embernet-install/install-hotloop-on-embernet.mp4">내려받기</a>.
</video>
<figcaption>One take, real time. The clock runs from the moment the App Store opens until HotLoop is reading data, and the wait for the install is shown at four times speed.</figcaption>
</figure>

1. EmberCORE에서 **App Store**를 엽니다.

   ![카테고리, 게시자, 정렬 필터가 있는 EmberCORE App Store](/embernet-install/hotloop-install-01-app-store.webp)

2. **HotLoop** 카테고리를 고르고 HotLoop Gateway에서 **배포**를 누릅니다. 이 카테고리에는 HotLoop 제품마다 자기 카드가 있습니다.

   ![HotLoop 카테고리로 거른 App Store. HotLoop Cascade, Edge, Relay, Flow, Gateway, IoT 카드가 보임](/embernet-install/hotloop-install-02-hotloop-apps.webp)

3. 노드를 고르고 **배포**를 다시 누릅니다.

   ![노드를 고른 HotLoop Gateway 배포 대화 상자](/embernet-install/hotloop-install-03-choose-node.webp)

4. EmberCORE가 설치를 알려 주고, HotLoop Gateway가 버전과 Flux 주소와 함께 **실행 중인 앱**에 나타납니다.

   ![HotLoop Gateway를 노드에 설치하고 있다는 EmberCORE 메시지](/embernet-install/hotloop-install-04-installing.webp)

   ![HotLoop Gateway가 실행 중인 실행 중인 앱 화면. 버전, 온라인인 Flux 주소, 실행, 열기, Pod 셸, 장치 셸, 제거 버튼이 보임](/embernet-install/hotloop-install-05-running.webp)

5. **실행**을 누릅니다. EmberCORE가 로그인시켜 주고, 박스 자체의 상태가 이미 읽히는 채로 HotLoop이 열리므로 가장 먼저 보이는 것은 실시간 데이터입니다.

   ![EmberCORE 안에서 로그인된 채 열린 HotLoop Gateway. 장치 1대, 태그 4개 중 4개 보고 중, 알람 없음, 메뉴에 Glass 표시](/embernet-install/hotloop-install-06-hotloop-signed-in.webp)

6. 중요한 태그를 고정하면 보드의 실시간 게이지가 됩니다.

   ![노드의 CPU, 메모리, 디스크 태그가 보이는 보드 태그 고정 대화 상자](/embernet-install/hotloop-install-07-pin-a-tag.webp)

   ![노드의 CPU, 메모리, 디스크 사용률을 실시간 게이지로 보여 주는 HotLoop 보드, 메뉴에 Glass 표시](/embernet-install/hotloop-install-08-board-live.webp)

EmberNET 문서에서도 같은 설치 과정을 페이지별로 안내합니다. [EmberNet의 HotLoop Gateway](https://embernet.ai/docs/app-store/hotloop)

## 실제 현장이 의존하기 전에 데이터를 지키세요

- [쓰기 게이트](/ko/gateway/write-gate/)를 읽어 보세요. 모든 제품에서 똑같고, 무장하지 않은 기계는 아무것도 움직이지 못하는 이유이기도 합니다.
- 저가형 장비에서는 데이터베이스를 SD 카드가 아니라 USB SSD에 두세요. 이력은 매일 종일 기록되고, SD 카드는 바로 그 때문에 닳습니다.
- 장치 비밀번호 키를 백업하세요. 이 키는 데이터베이스 밖, 백업 밖에 있으므로 여러분의 데이터의 일부입니다. 방법은 [백업](/ko/iot/backup/)에 나와 있습니다.
- 사이트를 상위 제품으로 올리거나 릴리스를 넘어 업그레이드하기 전에 백업을 만들고, 장비 밖으로 복사해 두세요.
