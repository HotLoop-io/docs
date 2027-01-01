---
title: "HotLoop Flow 편집기"
description: "밝은 테마와 어두운 테마의 Flow 편집기: 디버그 도크와 런타임 표가 있는 캔버스, 배포 전 검토, 추적한 메시지, 로그인 화면입니다."
---

라인 전체를 한 화면에서 보세요. 편집기는 시스템 설정을 따라 라이트 또는 다크로 표시되며, 아래 그림은 라이트를 먼저 두고 두 가지 모두 보여 줍니다. 모든 그림은 실제 바이너리와 실제 브라우저를 띄우는 `web/shots/screenshots.sh`에서 만들어집니다. 그림은 편집기가 바뀔 때마다 다시 찍으므로 실제로 실행하는 화면과 일치합니다. 캔버스에 보이는 현장은 배포 두 건이 뒤에 있는 오븐 라인입니다.

## 배선하고, 실행하고, 지켜보기

![오븐 라인의 편집기: 캔버스, 배포 이력, 디버그 및 런타임 패널](/synced/flow/docs/screenshots/editor.png)
![같은 화면, 어두운 테마](/synced/flow/docs/screenshots/editor-dark.png)

캔버스는 지금 돌아가는 것입니다. 아래의 디버그 독은 디버그 노드가 보는 것을 출력합니다. 옆의 Runtime 표는 노드마다 들어오고 나간 양을 세고 큐가 찬 정도를 막대로 보여 줍니다. 라인이 이상하게 동작할 때 로그를 뒤지지 않고 화면에서 바로 읽을 수 있습니다.

## 라인에 닿기 전에 검토하기

![변경된 노드 하나와 메모 상자가 있는 검토 패널, 그 노드가 윤곽선으로 표시된 캔버스 옆](/synced/flow/docs/screenshots/review.png)
![같은 화면, 어두운 테마](/synced/flow/docs/screenshots/review-dark.png)

Deploy는 배포하지 않고 검토를 엽니다. 변경 내용을 캔버스에 그리고, 말로 풀어 쓰고, 메모를 요청합니다. 메모는 이름과 함께 이력에 남으므로 새벽 2시에 전화를 받은 사람이 무엇이 왜 바뀌었는지 볼 수 있습니다.

## 메시지를 따라 배선을 내려가기

![각 노드가 쓴 시간과 함께 캔버스 전체에 불이 들어온 추적 메시지, 아래의 디버그 도크](/synced/flow/docs/screenshots/debug.png)
![같은 화면, 어두운 테마](/synced/flow/docs/screenshots/debug-dark.png)

디버그 줄에서 Trace를 클릭하면 그 메시지가 지나간 경로가 캔버스에서 한 단계씩 밝아집니다. 각 노드가 메시지에 무엇을 했고 얼마나 걸렸는지 볼 수 있습니다. 같은 패널에서 테스트로 만들거나 초안에 다시 재생할 수 있습니다.

## 카드나 대시보드로 한 번만 로그인하기

![로그인 카드](/synced/flow/docs/screenshots/signin.png)
![같은 화면, 어두운 테마](/synced/flow/docs/screenshots/signin-dark.png)

![대시보드가 사용자를 로그인시키는데 이 페이지를 다른 방법으로 열었을 때 런타임이 보여 주는 안내](/synced/flow/docs/screenshots/dashboard-signin.png)
![같은 화면, 어두운 테마](/synced/flow/docs/screenshots/dashboard-signin-dark.png)

Flow는 잠긴 채로 시작하므로 누구나 처음 보는 것은 로그인 화면입니다. EmberCORE 대시보드가 사용자를 로그인시키는 경우, 다른 방법으로 연 런타임은 대시보드로 안내합니다. 두 번째 비밀번호는 요구하지 않습니다.
