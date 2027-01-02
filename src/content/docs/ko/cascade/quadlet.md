---
title: "Cascade와 Podman Quadlet"
description: "Podman Quadlet으로 Cascade를 systemd 서비스로 실행합니다. SQLite 또는 Postgres와 별도 워커를 쓰고, 업데이트 시간대는 직접 정합니다."
---

실행 방법은 두 가지입니다. 둘 다 Podman 5.0 이상과 root 설치가 필요하며, 아무도 로그인하지 않아도 부팅할 때 시작됩니다. 둘 다 `ghcr.io/hotloop-io/hotloop-cascade:stable`을 따라가고, 읽기 전용에 비root 권한으로, 모든 capability를 제거한 채 실행하며, 재시작은 systemd에 맡깁니다. 업데이트와 롤백 방식은 마지막에 있습니다.

## 한 대, SQLite

`hotloop-cascade.container`와 `hotloop-cascade-data.volume`. 데이터베이스는 볼륨 안의 파일이며, 저장된 자격 증명을 암호화하는 키 옆에 있습니다.

```sh
sudo cp hotloop-cascade.container hotloop-cascade-data.volume /etc/containers/systemd/
sudo install -D -m 600 /dev/null /etc/hotloop-cascade/cascade.env
sudo systemctl daemon-reload
sudo systemctl start hotloop-cascade
```

`http://this-box:8080`을 여세요. 가장 먼저 여는 사람이 첫 계정을 만들게 되므로, 주소를 공유하기 전에 직접 만드세요.

## PostgreSQL, 서버 하나와 워커

`postgres/`. 데이터베이스, 서버, 그리고 원하면 워커를 더 둘 수 있습니다. Postgres가 대기열이므로 워커들은 같은 곳에서 작업을 가져갑니다. 데이터베이스는 전용 네트워크에 있으며 포트를 공개하지 않습니다.

먼저 한 번만 만드는 시크릿 세 개입니다. 명령은 `postgres/hotloop-cascade.container` 맨 위에 있습니다. 키가 가장 중요합니다. 잃어버리면 저장된 모든 자격 증명을 읽을 수 없게 되기 때문입니다. 사본은 이 장비가 아닌 다른 곳에 보관하세요.

```sh
cd postgres
sudo cp hotloop-cascade.network hotloop-cascade-db.container hotloop-cascade-db.volume \
  hotloop-cascade-data.volume hotloop-cascade.container /etc/containers/systemd/
sudo install -D -m 600 /dev/null /etc/hotloop-cascade/cascade.env
sudo systemctl daemon-reload
sudo systemctl start hotloop-cascade
```

워커 추가: `hotloop-cascade-worker.container`. 워커는 데이터 볼륨을 공유하므로 같은 장비에 있어야 합니다. 장비 한 대를 넘어서면 Helm 차트를 사용하세요.

## 설정

`/etc/hotloop-cascade/cascade.env`, 한 줄에 `NAME=value` 하나입니다. 비어 있더라도 있어야 하며, `install` 줄이 만들어 줍니다. 자주 쓰게 될 항목은 다음과 같습니다.

| 설정 | 하는 일 |
|---|---|
| `HOTLOOP_CASCADE_PUBLIC_URL` | 사람들이 Cascade에 접속하는 주소입니다. 웹훅과 OAuth 콜백 링크가 이 주소로 만들어집니다. 설정하기 전에는 `http://localhost:8080`이며, 장비 자체에서만 동작합니다. |
| `HOTLOOP_CASCADE_METRICS_TOKEN` | `/metrics`에 `Authorization: Bearer`를 요구합니다. |
| `HOTLOOP_CASCADE_FILES_DIR` | 이 디렉터리에서 파일 단계를 켭니다. 컨테이너에도 마운트하세요. |

유닛은 데이터 디렉터리, 포트, 키만 설정합니다. 유닛에 설정한 값이 env 파일의 값보다 우선하므로 그 항목은 건드리지 마세요. 변경한 뒤에는 `sudo systemctl restart hotloop-cascade`를 실행하세요.

## 확인

```sh
sudo podman healthcheck run hotloop-cascade
curl -s http://127.0.0.1:8081/readyz
sudo podman exec hotloop-cascade /usr/local/bin/hotloop-cascade workflows import - < workflow.yaml
```

상태와 메트릭은 루프백에만 공개된 8081 포트에 있습니다. 8080이나 8081을 이미 다른 것이 쓰고 있다면 `PublishPort=` 줄의 왼쪽 값을 바꾸세요.

## 업그레이드

앱 유닛은 `:stable`을 따라가며 `AutoUpdate=registry`를 가집니다. Podman의 타이머를 장비당 한 번 켜세요.

```sh
sudo systemctl enable --now podman-auto-update.timer
```

실행되면 Podman이 `:stable`을 받아 오고, 다이제스트가 바뀌었으면 새 이미지로 유닛을 다시 시작합니다. 컨테이너가 상태 확인(`Notify=healthy`)을 통과할 때까지 유닛은 시작된 것으로 치지 않습니다. 확인은 바이너리가 자기 `/readyz`를 직접 묻는 방식이며, 이미지에 셸이 없기 때문에 JSON 배열로 실행합니다. 새 이미지가 끝내 거기에 이르지 못하면 Podman이 이전 이미지를 다시 `:stable` 아래에 두고 그것을 시작합니다. 새 이미지는 올라오는 동안 데이터베이스를 마이그레이션하므로 대기 시간은 최대 15분입니다.

말씀하실 때까지 업데이트를 보류하려면 타이머를 끈 채로 두고, 준비되었을 때 `sudo podman auto-update`를 실행하세요. 정해진 시간대에만 업데이트되게 하려면 `update-window.conf`를 설치하세요(사용법은 파일 머리말에 있습니다).

롤백으로 되돌릴 수 없는 것이 두 가지 있습니다. 마이그레이션은 앞으로만 가므로 업데이트를 켜기 전에 백업을 받으세요. 이전 버전이 읽을 수 없는 방식으로 테이블을 바꾸는 릴리스는 릴리스 노트에 그렇게 적습니다. 그리고 데이터베이스입니다. 데이터베이스 이미지는 정확한 태그로 고정되어 있고 업데이트 레이블이 없으므로, 데이터베이스 업그레이드는 항상 직접 수행하는 단계입니다. 시작하지 못하는 새 서버 이미지는 이전 이미지를 되돌려 놓으면 취소됩니다. 새 데이터베이스 이미지는 시작해서 데이터 디렉터리를 바꾼 다음에야 잘못이었음이 드러날 수 있습니다. PostgreSQL 18 안에서는 릴리스 노트를 읽고 백업을 받은 뒤 태그를 고치면 됩니다.

PostgreSQL 방식에서는 서버와 각 워커가 별개의 유닛입니다. 시작하지 못하는 업데이트는 그 유닛 하나만 롤백하고 옆 유닛은 건드리지 않습니다.

## 확인한 내용

유닛은 systemd 아래 rootless Podman 6.1.3에서 실제로 실행했습니다. 로컬 레지스트리가 ghcr.io를 대신했고, 제공되는 유닛은 호스트 포트를 빼고 편집하지 않았습니다. 독립 실행형과 PostgreSQL 모두 세 가지를 확인했습니다. 첫 시작은 컨테이너가 정상이 되기를 기다렸습니다. 새 다이제스트로의 업데이트는 데이터가 온전한 채 정상으로 돌아왔고, PostgreSQL 쪽에서는 데이터베이스 컨테이너를 건드리지 않았습니다. 시작할 때 종료되는 이미지로의 업데이트는 `podman auto-update`가 `rolled back`이라고 보고했으며, 이전 다이제스트가 다시 정상으로 실행되고 이전 워크플로도 계속 실행되었습니다. Podman 4.9.3의 root 설치로는 이전 버전의 유닛이 systemd 아래에서 시작하고 재시작했습니다. 업데이트 경로는 거기서 실행하지 않았으며, `Notify=healthy`는 4.9의 Quadlet이 인식하지 않으므로 유닛에 `--sdnotify=healthy`도 들어 있습니다.

그다음 두 방식 모두 유닛이 안내하는 대로 루트 설치로 다시 실행했습니다. systemd 아래의 일회용 특권 컨테이너에서 Podman 5.8.7을 썼습니다. 같은 로컬 레지스트리가 ghcr.io 미러 역할을 했고 유닛은 수정하지 않았습니다. 독립 실행형에서는 시작이 정상 컨테이너가 될 때까지 기다렸고, 종료시킨 컨테이너는 정상으로 돌아왔습니다. 정상 이미지로의 업데이트는 새 다이제스트로 정상적으로 올라왔고, 시작할 때 종료되는 이미지로의 업데이트는 `rolled back`으로 보고되며 정상 이미지가 다시 실행되었습니다. 각각의 뒤에 워크플로를 실행했습니다. 서버와 추가 워커 하나를 둔 PostgreSQL에서는 서버에 대한 `systemctl start`가 데이터베이스가 정상이 되고 이어 서버가 정상이 될 때까지 대기했으며, 종료시킨 서버는 돌아왔습니다. 정상 이미지로의 업데이트는 서버와 워커를 옮기고 데이터베이스 컨테이너는 그대로 두었습니다. 시작할 때 종료되는 이미지로의 업데이트는 `rolled back`으로 돌아와 둘 다 다시 정상 이미지가 되었고 데이터베이스는 여전히 건드려지지 않았습니다. 워크플로는 그 전, 사이, 후에 실행했습니다. 그 출력을 읽을 때 알아 둘 점은 서버와 워커가 한 이미지를 공유한다는 것입니다. 먼저 롤백된 쪽이 있으면 다른 쪽은 대신 재시작과 함께 `true`를 표시했고, 결국 어느 쪽도 정상 이미지에 도달했습니다. 어느 쪽이 먼저 롤백되는지는 실행마다 달랐습니다.

베어메탈에서 실행했습니다(2026-11-17). 실제 저렴한 ARM 보드에서, ghcr.io 자체를 대상으로 Quadlet 자동 업데이트를 수행했습니다.
