---
title: "워크플로를 가져와 손볼 곳 확인하기"
description: "기존 워크플로를 Cascade로 가져오고, 그대로 옮겨진 것과 꺼진 채 도착하는 것을 보고서로 확인하세요."
---

이미 만들어 둔 워크플로를 Cascade로 가져오세요. 무엇이 넘어왔고 무엇에 여러분의 손길이 필요한지 보고서로 알려 줍니다.

다른 도구에서 JSON으로 내보낸 워크플로를 변환하려면 다음을 실행하세요.

```sh
hotloop-cascade workflows convert export.json -o workflow.yaml --report report.json
```

확실한 것만 옮깁니다. 아는 스텝과 설정 속 필드 읽기가 그것입니다. 나머지는 모두 꺼진 채로 넘어오고, 원래 설정은 노트에 남아 있습니다. 보고서는 항목마다 그 이유를 나열합니다. JavaScript 표현식을 그 뜻을 짐작한 추측으로 바꾸는 일은 없습니다. 내보내기 파일에는 자격 증명이 없으므로 자격 증명도 가져오지 않으며, 보고서가 어느 슬롯에 무엇이 필요한지 알려 줍니다. 그다음 `workflows import workflow.yaml`로 가져오면 됩니다.
