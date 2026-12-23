---
title: "CODESYS 0.3.9 릴리스 노트"
description: "프로필이 여러 화면을 가져올 수 있고, PLC 자체의 알람이 HotLoop의 알람 목록에 닿습니다. 차트는 HotLoop 4.24.0과 provisioner 0.4.1을 실행합니다."
sidebar:
  label: "0.3.9"
---

## 바뀐 내용

- 차트는 HotLoop 4.24.0을 감쌉니다. CODESYS PLC 자체의 알람을 알람 목록에 보여 주고 화면을 P&ID로 그립니다.

- provisioner 0.4.1은 화면 목록을 받으므로, WebVisu 페이지가 여러 개인 프로젝트도 온전히 돌아옵니다.

- 예제 프로필의 태그는 OPC UA PubSub 필드 인덱스를 쓰므로 만들어지는 장치가 바로 연결됩니다.

WebVisu 페이지를 모두 가져오고, 이미 보던 목록에서 PLC의 알람을 보세요. 0.3.10은 0.3.9가 더한 모든 것을 담고 있으므로 설치할 것은 이것입니다.
