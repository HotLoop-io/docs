---
title: "core 4.32.3 릴리스 노트"
description: "HotLoop core 4.32.3에 담긴 내용, 업그레이드할 때 달라지는 점, 가동 중인 플랜트를 건드리기 전에 읽어야 할 내용입니다."
sidebar:
  label: "4.32.3"
---

Gateway와 Edge 차트는 호스트를 HostToContainer 전파로 마운트합니다. 노드가 다른 앱이 쓰던 볼륨(예를 들어 파드가 옮겨 간 Longhorn 볼륨)을 놓으면 HotLoop도 놓으므로, 볼륨이 분리되고 앱이 새 노드에서 올라옵니다. 평범한 `helm upgrade`로 업그레이드하세요. 마이그레이션과 새 시크릿이 없습니다.
