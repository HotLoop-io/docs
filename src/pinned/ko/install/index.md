---
title: "HotLoop 설치"
description: "모든 HotLoop 제품의 설치 방법: k3s 또는 모든 Kubernetes의 Helm, 또는 장비의 Podman Quadlet. stable 태그를 따라 스스로 업데이트하는 장비."
sidebar:
  label: "설치"
---

HotLoop 제품을 제대로 운영하는 방법은 두 가지입니다. k3s 또는 모든 Kubernetes에서 Helm을 쓰거나, 클러스터가 없는 장비에서 Podman과 Quadlet을 쓰는 것입니다. Docker도, Compose도 안 되고, 세션이 끝나면 죽는 셸에서 띄운 `podman run`도 안 됩니다. 간단히 써 보는 데는 `podman run`도 괜찮고 Flow 페이지에도 그렇게 적혀 있지만, 설치는 아닙니다.

## 방법 선택

| 환경 | 사용 | 페이지 |
|---|---|---|
| k3s 또는 Kubernetes 클러스터 | Helm | [k3s와 Helm](/ko/install/helm/) |
| 클러스터 없는 Pi, NUC 또는 소형 산업용 PC | Podman Quadlet | [Podman Quadlet](/ko/install/quadlet/) |
| 둘 중 어느 쪽이든, 업데이트가 어떻게 동작하는지 알고 싶을 때 | | [안전한 업데이트](/ko/install/auto-update/) |

## 오늘 설치할 수 있는 것

| 제품 | 최신 릴리스 | Helm | Quadlet | 시작하기 |
|---|---|---|---|---|
| [HotLoop IoT](/ko/iot/overview/) | {{hotloop}} | 예 | 예 | [IoT 설치](/ko/iot/install/) |
| [HotLoop Edge](/ko/edge/overview/) | {{hotloop}} | 예 | 예 | [Edge 설치](/ko/edge/install/) |
| [HotLoop Gateway](/ko/gateway/overview/) | {{hotloop}} | 예 | 예 | [Gateway 설치](/ko/gateway/install/) |
| [HotLoop Edge Relay](/ko/edge-relay/overview/) | {{hotloop}} | 예 | 예 | [Edge Relay 설치](/ko/edge-relay/install/) |
| [HotLoop Flow](/ko/flow/overview/) | {{flow}} | 예 | 예 | [Flow 설치](/ko/flow/install/) |
| [HotLoop Cascade](/ko/cascade/overview/) | {{cascade}} | 예, 로그인 불필요 | 예, 로그인 불필요, 참고: [Podman Quadlet로 Cascade 실행](/ko/cascade/quadlet/) | [Cascade 실행](/ko/cascade/running/) |
| [HotLoop for CODESYS](/ko/codesys/overview/) | {{codesys}} | 예, 또는 EmberCORE App Store | 아니요 | [HotLoop for CODESYS 설치](/ko/codesys/install/) |
| [HotLoop Transmitter](/ko/transmitter/overview/) | 1.3.0 | 아니요, CODESYS 라이브러리입니다 | 아니요, CODESYS 라이브러리입니다 | [Transmitter 설치](/ko/transmitter/install/) |

HotLoop IoT, Edge, Gateway, Edge Relay는 하나의 태그에서 함께 나오므로 같은 버전 번호를 씁니다. Flow, Cascade, HotLoop for CODESYS, Transmitter는 각자의 버전이 있습니다. IoT, Edge, Gateway의 Quadlet 유닛에는 Podman 5.0 이상이 필요하고, 릴레이 유닛은 Podman 4.9.3에서 실행해 보았습니다. Raspberry Pi OS Bookworm에는 Quadlet이 아예 없는 4.3이 들어 있으므로, Pi에는 Trixie 이상이 필요합니다.

## EmberNet App Store에서 설치하기

EmberNet에서는 설치가 곧 App Store입니다. 선택한 노드에 같은 Helm 차트를 대신 실행해 주므로 차트를 추가할 필요도, 값 파일도, 명령줄도 없습니다. 실제 노드에서 시간을 재 보니 App Store를 열고 보드에 실시간 값이 나올 때까지 1분 24초가 걸렸습니다.

<figure>
<video controls preload="none" playsinline width="1920" height="1080" poster="/embernet-install/poster.webp" aria-label="EmberNet App Store에서 HotLoop Gateway를 설치하는 영상. 시작부터 실시간 데이터까지 1분 24초" style="width:100%;height:auto;aspect-ratio:16/9">
<source src="/embernet-install/install-hotloop-on-embernet.mp4" type="video/mp4" />
<source src="/embernet-install/install-hotloop-on-embernet.webm" type="video/webm" />
이 브라우저에서는 영상을 재생할 수 없습니다. <a href="/embernet-install/install-hotloop-on-embernet.mp4">내려받기</a>.
</video>
<figcaption>한 번에 찍은 실시간 영상입니다. 시계는 App Store를 연 순간부터 HotLoop이 데이터를 읽을 때까지 흐르고, 설치를 기다리는 구간은 4배속으로 보여 줍니다.</figcaption>
</figure>

1. EmberCORE에서 **App Store**를 엽니다.

   ![카테고리, 게시자, 정렬 필터가 있는 EmberCORE App Store](/embernet-install/hotloop-install-01-app-store.webp)

2. **HotLoop** 카테고리를 고르고 HotLoop Gateway에서 **배포**를 누릅니다. 이 카테고리에는 HotLoop 제품마다 자기 카드가 있습니다.

   ![HotLoop 카테고리로 거른 App Store. HotLoop Cascade, Edge, Edge Relay, Flow, Gateway, IoT 카드가 보임](/embernet-install/hotloop-install-02-hotloop-apps.webp)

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

EmberNet 문서에서도 같은 설치 과정을 페이지별로 안내합니다. [EmberNet의 HotLoop Gateway](https://docs.embernet.ai/docs/app-store/hotloop)

## 실제 공장에 올리기 전에

- [쓰기 관문](/ko/gateway/write-gate/)을 읽어 보세요. 모든 제품에서 같으며, 허용하지 않은 설비는 어떤 것도 움직이지 못하는 이유입니다.
- Pi라면 데이터베이스를 SD 카드가 아닌 USB SSD에 두세요. 이력은 매일 종일 기록되고, SD 카드는 바로 그것 때문에 죽습니다.
- 장치 비밀번호 키를 백업하세요. 데이터베이스에도 백업에도 들어 있지 않으므로 데이터의 일부입니다. 방법은 [백업](/ko/iot/backup/)에 있습니다.
- 사이트를 상위 제품으로 올리거나 릴리스를 넘어 업그레이드하기 전에 백업을 만들고, 장비 밖으로 복사해 두세요.
