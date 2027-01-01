---
title: "Podman·k3s에서 Cascade 실행"
description: "Podman Quadlet 또는 k3s의 Helm으로 Cascade를 실행합니다. SQLite와 Postgres 모두 가능하며, 유닛과 차트 프로브가 쓰는 상태 확인을 제공합니다."
---

공장에 맞는 설치 방식을 고르세요. 장비 한 대에는 Podman Quadlet, k3s에는 Helm 차트입니다. Podman 호스트에서는 `deploy/quadlet`에 systemd 유닛이 들어 있습니다. 파일 하나와 볼륨 하나면 SQLite 위의 Cascade입니다. `deploy/quadlet/postgres`는 서버, 워커 하나, PostgreSQL을 전용 네트워크에 묶어 둡니다. 둘 다 부팅 때 시작하고, 실패하면 다시 시작하며, 읽기 전용으로 루트 없이 모든 capability를 제거한 채 실행됩니다. README에 단계별 안내가 있습니다.

버전을 직접 받으려면 다음과 같이 합니다.

```sh
podman pull ghcr.io/hotloop-io/hotloop-cascade:1.9.5
```

유닛은 `:stable`을 따르며 Podman의 자동 업데이트 타이머가 이를 갱신합니다.

k3s에서는 `charts/hotloop-cascade`가 Helm 차트입니다.

```sh
helm install cascade oci://ghcr.io/hotloop-io/charts/hotloop-cascade --version 1.9.5
```

차트는 EmberNET 대시보드가 읽는 레이블을 Service와 편집기 파드에 붙입니다. 그래서 스토어에서 배포한 Cascade는 Running Apps에 LAUNCH 버튼과 함께 나타납니다. 표시되는 내용을 바꾸려면 `gui.appName`, `gui.port`, `gui.displayName`을 설정하세요.

이것은 볼륨 하나를 가진 SQLite 위의 파드 하나입니다. PostgreSQL과 함께 `--set split=true`를 추가하면 API, 웹훅, 워커 파드로 나뉘어 따로 확장할 수 있습니다. 차트가 실행하는 데이터베이스에는 `--set postgresql.enabled=true`를, 직접 쓰는 데이터베이스에는 `externalDatabase.existingSecret`을 사용하세요. 저장된 자격 증명을 봉인하는 키는 첫 설치 때 만들어집니다. 키가 사라지면 보관된 데이터베이스의 모든 자격 증명이 쓸모없어지므로 키는 릴리스보다 오래 남습니다. 꼭 백업해 두세요.

`hotloop-cascade healthcheck`는 실행 중인 서버 자체의 상태 엔드포인트에 요청하고 0 또는 1로 종료합니다. Quadlet 유닛과 차트의 프로브는 모두 그 뒤에 있는 엔드포인트를 사용합니다.
