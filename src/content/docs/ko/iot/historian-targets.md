---
title: "히스토리안 대상"
description: "HotLoop이 보관하는 모든 측정값을 공장의 PostgreSQL, TimescaleDB, SQL Server, InfluxDB, MySQL, MariaDB에도 함께 기록하세요."
---

HotLoop은 자체 이력을 보관하며, 이 점은 달라지지 않습니다. 다만 공장에는 이미 데이터베이스가 있습니다. IT 팀이 백업하고, 패치하고, Power BI를 연결하고, 감사에서 책임지는 데이터베이스이며, 추세 하나 보자고 우리 것으로 옮겨 올 사람은 없습니다. 그래서 HotLoop은 이력을 그쪽 데이터베이스에도 기록합니다.

내장 히스토리안이 보관하는 모든 측정값은 모든 대상으로 갑니다. 같은 측정값이, 같은 불감대를 거쳐, 같은 품질로 갑니다. 더도 덜도 아닙니다. 대상에서 그린 추세와 HotLoop에서 그린 추세는 같은 행이므로 일치합니다.

대상은 HotLoop IoT, Edge, Gateway에 있습니다. Relay에는 없습니다. Relay에는 대상을 따라잡게 해 줄 자체 이력이 없고, 릴레이의 역할은 측정값을 어디든 기록할 수 있는 Gateway로 전달하는 것이기 때문입니다.

HotLoop이 기록하는 데이터베이스:

| 종류 | 검증한 버전 | <span class="sr-only">세부 정보</span> |
|---|---|---|
| PostgreSQL 및 TimescaleDB | PostgreSQL 16과 TimescaleDB 2.30 | [아래](#postgresql-및-timescaledb) |
| Microsoft SQL Server | SQL Server 2025 CU9 | [아래](#microsoft-sql-server) |
| InfluxDB 2 및 3 | InfluxDB 2.9.1과 InfluxDB 3 Core 3.12.0 | [아래](#influxdb-2-및-3) |
| MySQL 및 MariaDB | MySQL 26.7.0과 MariaDB 13.0.2 | [아래](#mysql-및-mariadb) |
| Kafka API(이벤트 스트림) | Apache Kafka 4.4.0과 Redpanda 26.2.6. Apache Kafka 4.4.0에서는 상호 TLS, Kerberos, OAuth, Avro, JSON Schema, Protobuf 레지스트리 지원 | [아래](#kafka-api-이벤트-스트림) |
| Amazon S3 및 S3 호환 저장소 | Garage 2.4.1(자체 리전으로 서명). Amazon S3 자체는 다음 차례 | [아래](#amazon-s3-및-s3-호환-저장소) |
| Azure Event Hubs 및 Microsoft Fabric Eventstream | Apache Kafka 4.4.0과 해당 서비스의 로그인. Azure 서비스 자체는 다음 차례 | [아래](#azure-event-hubs-및-microsoft-fabric) |

## 대상 추가하기

**설정, 히스토리안 대상, 대상 추가**를 사용하거나 `POST /api/historian/targets`를 호출하세요([HTTP API](/ko/iot/api/#히스토리안-대상) 참고). 대상은 공장 데이터가 가는 곳이고 그곳을 정하는 것은 관리자의 일이므로 관리자만 사용할 수 있습니다. 설정을 읽을 수 있는 사람은 누구나 대상과 각 대상의 상태를 볼 수 있습니다.

대상은 종류, 주소(`host` 또는 `host:port`), 데이터베이스, 테이블, 로그인으로 구성됩니다. 비밀번호는 장치 자격 증명과 같은 키로 봉인되며(`HOTLOOP_SECRET_KEY_FILE`, [백업 및 복원](/ko/iot/backup/) 참고) API에서 다시 나오지 않습니다. 키가 없으면 비밀번호가 있는 대상은 거부됩니다. 백업에 데이터베이스 로그인이 평문으로 들어가는 일을 막으려고 이 키가 있기 때문입니다.

테이블이 없으면 HotLoop이 만듭니다. 테이블이 있지만 HotLoop이 만든 것이 아니면(아래 여섯 열이 없으면) 대상은 중단 상태가 되고, 측정값을 하나씩 거부하는 대신 어떤 열이 없는지 알려 줍니다.

## 대상의 테이블에 들어온 것 확인하기

HotLoop 자체 이력과 같은 여섯 개 열이므로, 한쪽에 맞춰 쓴 쿼리가 다른 쪽도 읽습니다.

| 열 | <span class="sr-only">세부 정보</span> |
|---|---|
| `ts` | 측정값을 취한 시각, UTC, 마이크로초 단위 |
| `device_id` | 장치 |
| `tag_name` | 태그 |
| `value` | 숫자, 텍스트 측정값이면 비어 있음 |
| `string_val` | 텍스트, 숫자 측정값이면 비어 있음 |
| `quality` | `good`, `bad` 또는 `uncertain` |

기본 키는 `(device_id, tag_name, ts)`이며, 추세는 하나의 태그를 시간순으로 요청하므로 장치와 태그가 앞에 옵니다. 이 키 덕분에 측정값을 두 번 보내도 한 행이 되어 문제가 없습니다. 아래의 따라잡기는 이 점을 활용합니다.

## 대상이 중단되었을 때 읽기 값은 어떻게 되는가

가장 중요한 부분이므로 정확히 무슨 일이 일어나는지 설명합니다.

**폴링은 대상을 기다리지 않습니다.** 측정값은 메모리 내 큐를 통해 대상으로 가며, 크기는 내장 히스토리안의 큐와 같습니다(`HOTLOOP_HISTORIAN_QUEUE_SIZE`). 측정값을 넘기는 일은 절대 막히지 않습니다. 큐가 가득 차면 가장 오래된 측정값을 버려 자리를 만드는데, 내장 히스토리안과 같은 규칙이며 이유도 같습니다. 메모리 제한이 있는 pod에서 한도 없는 큐는 OOM kill로 끝나고, 그러면 밀린 데이터, 실시간 데이터, 프로세스를 모두 잃기 때문입니다. 모든 패킷을 삼키는 방화벽 뒤의 대상도 폴링, 내장 히스토리안, 종료 어느 것도 붙잡지 않도록 시험되어 있습니다.

**복구되면 따라잡습니다.** 큐에서 기다리던 것이 먼저 나갑니다. 큐가 버려야 했던 것은 그다음에 HotLoop 자체 이력에서 나갑니다. 자체 이력에는 그 측정값이 이미 모두 있습니다. 크기를 정하거나 채워야 할 두 번째 디스크 복사본이 없으며, 따라잡기는 어떤 버퍼가 버티는 동안이 아니라 HotLoop이 이력을 보관하는 동안 작동합니다(`HOTLOOP_HISTORIAN_RETENTION_DAYS`, 바꾸지 않았다면 90일).

**중간에 재시작해도 잊지 않습니다.** 대상에 보내야 할 것은 메모리에 쌓인 측정값 더미가 아니라 그 행에 기록된 시간 범위입니다. 정상 종료하면 보내야 할 범위를 정확히 기록합니다. 비정상 종료는 기록할 수 없으므로, 대상이 중단되거나 버리기 시작하는 순간 HotLoop이 시작 지점을 끝이 열린 채로 기록해 둡니다. 다음 시작 때 거기서부터 모두 보냅니다.

**보내지 못하는 것은 분명히 알립니다.** 따라잡을 수 없는 경우가 두 가지 있으며, 둘 다 몇 건이고 언제 취한 것인지와 함께 시스템 로그에 남습니다.

- 대상이 돌아왔을 때 이미 HotLoop의 보관 기간을 넘긴 측정값. HotLoop에서도 사라졌습니다. 로그에 정확한 범위가 나옵니다.
- 대상의 데이터베이스가 아예 거부하는 측정값. 열에 들어가지 않는 값이나 누군가 테이블에 건 check 제약 조건 때문입니다. 배치를 나누어 거부되는 측정값을 찾아내므로 나쁜 측정값 하나가 나머지를 막는 일은 없으며, 해당 측정값은 거부된 것으로 집계됩니다. 데이터베이스가 받지 못하는 태그는 폴링할 때마다 거부되므로 알림은 1분에 한 번 이하로만 나옵니다.

HotLoop을 전혀 들여보내지 않는 데이터베이스(잘못된 비밀번호, 삽입 권한 없음, 테이블에 열이 없음)는 **중단** 상태이며 "거부 중"이 아닙니다. 측정값은 기다리다가 누군가 고치는 순간 들어갑니다. 측정값 자체에 대한 거부만 포기합니다.

모든 단계는 시스템 로그에 `historian/<id>` 주제로 남습니다.

```
warning  Historian target plant-pg (Plant historian) is down: dial tcp 10.20.0.9:5432: connect: connection refused.
         Readings wait in memory, up to 50000 of them; past that they're sent from HotLoop's own history when it's back.
info     Historian target plant-pg is back after 41m12s down. What waited in memory goes first.
warning  Historian target plant-pg couldn't keep up, and its queue dropped readings taken between
         2026-10-03T10:12:40Z and 2026-10-03T10:43:19Z (182211 readings dropped since HotLoop started).
         They go out from HotLoop's own history next.
info     Historian target plant-pg caught up: 182211 readings taken between 2026-10-03T10:12:40Z and
         2026-10-03T10:43:19Z went out from HotLoop's own history.
```

설정 카드에도 같은 내용이 실시간으로 표시됩니다. 상태(`writing`, `catching up`, `down`, `off`), 중단된 이유, 대기 중인 양, 아직 보내야 할 것입니다.

따라잡기는 보내야 할 가장 최근 측정값보다 1분 뒤에서 진행하며 내장 히스토리안이 따라올 때까지 기다립니다. 그 큐에 아직 있는 측정값은 아직 데이터베이스에 없기 때문이며, 그 너머까지 읽으면 영영 건너뛰게 됩니다.

## 대상을 끄거나 바꾸거나 제거하기

꺼 두면 대상은 아무것도 받지 않고, 꺼진 시간에 대해서는 보낼 것도 없습니다. 이미 보내야 했던 것은 그대로 남습니다. 변경(새 비밀번호, 새 주소)하면 새 설정으로 다시 시작하며, 보내야 했던 것은 그대로 남습니다. 제거하면 보내야 했던 기록이 사라집니다. 이미 들어 있는 데이터는 대상의 데이터베이스에 남습니다.

UI를 서비스하는 HotLoop만 대상에 기록합니다. 옆에서 실행되는 `--mcp-stdio` 도우미는 기록하지 않으며, 그렇지 않으면 모든 것이 두 번 나갈 것입니다.

## PostgreSQL 및 TimescaleDB

```json
{"id":"plant-pg","name":"Plant historian","kind":"postgres","address":"db.plant.local","database":"plant",
 "username":"hotloop","password":"...","useTls":true}
```

- 포트 기본값은 5432입니다. 테이블 기본값은 `hotloop_history`이며 스키마를 붙일 수 있습니다(`history.hotloop`). 스키마는 이미 있어야 합니다.
- 데이터베이스에 TimescaleDB 확장이 있으면 HotLoop이 만드는 테이블은 `ts` 기준 hypertable입니다. 변환에 실패하면 테이블은 일반 테이블로 남아 모든 측정값을 그대로 받으며, 이유는 시스템 로그에 남습니다.
- 로그인은 연결하고, 처음에 테이블을 만들고(또는 위의 여섯 열로 직접 만들고), 테이블에 삽입할 수 있어야 합니다. 그 외에는 필요 없습니다. 테이블을 읽을 수는 있지만 삽입할 수 없는 로그인은 측정값을 거부하는 대상이 아니라 중단된 대상입니다.
- `useTls`는 서버 인증서를 확인합니다(`sslmode=verify-full`). `insecureSkipVerify`는 확인 없이 암호화합니다(`sslmode=require`). `useTls`가 없으면 연결은 암호화되지 않습니다(`sslmode=disable`).
- NaN과 무한대는 그대로 들어갑니다. `double precision`이 담을 수 있습니다.
- 구문을 미리 준비하지 않으므로 데이터베이스 앞에 트랜잭션 모드의 PgBouncer를 두어도 됩니다.

테이블을 직접 만들고 싶다면 다음과 같습니다.

```sql
CREATE TABLE hotloop_history (
    ts         timestamptz      NOT NULL,
    device_id  text             NOT NULL,
    tag_name   text             NOT NULL,
    value      double precision,
    string_val text,
    quality    text             NOT NULL,
    PRIMARY KEY (device_id, tag_name, ts)
);
```

## Microsoft SQL Server

```json
{"id":"plant-sql","name":"Plant historian","kind":"sqlserver","address":"sql.plant.local","database":"plant",
 "username":"hotloop","password":"...","useTls":true}
```

- 포트 기본값은 1433이고 테이블은 `dbo` 스키마의 `hotloop_history`입니다. 앞에 붙인 스키마(`history.hotloop`)는 주어진 그대로 쓰이며 이미 있어야 합니다.
- 데이터베이스는 이미 있어야 합니다. HotLoop은 테이블을 만들 뿐 데이터베이스는 만들지 않습니다.
- HotLoop이 만드는 테이블은 `ts`를 `datetime2(6)`, 이름을 `nvarchar`, `value`를 `float`, `string_val`을 `nvarchar(max)`로 두고 기본 키를 `(device_id, tag_name, ts)`로 합니다. 이 키 때문에 태그 이름은 최대 380자이고, 더 긴 이름은 측정값으로서 거부되며 알림이 나옵니다. 클러스터형 키는 900바이트까지 가능하기 때문입니다.
- 로그인은 연결하고, 처음에 테이블을 만들고(또는 이 여섯 열로 직접 만들고), 테이블에 삽입할 수 있어야 합니다. 테이블을 읽을 수는 있지만 삽입할 수 없는 로그인은 측정값을 거부하는 대상이 아니라 중단된 대상입니다.
- **NaN과 무한대는 시각과 품질은 있고 숫자 없이 들어갑니다.** SQL Server의 `float`은 이를 담을 수 없습니다. 측정값은 남고 `value`는 NULL입니다.
- SQL Server는 로그인 자체를 암호화하므로 비밀번호가 평문으로 오가지 않습니다. `useTls`는 측정값도 암호화하고 서버 인증서를 확인하며, `insecureSkipVerify`는 확인 없이 암호화합니다.
- 이미 있는 측정값은 건너뛰므로 두 번 보내도 한 행입니다.

테이블을 직접 만들고 싶다면 다음과 같습니다.

```sql
CREATE TABLE dbo.hotloop_history (
    ts         datetime2(6)  NOT NULL,
    device_id  nvarchar(64)  NOT NULL,
    tag_name   nvarchar(380) NOT NULL,
    value      float         NULL,
    string_val nvarchar(max) NULL,
    quality    varchar(16)   NOT NULL,
    CONSTRAINT PK_hotloop_history PRIMARY KEY CLUSTERED (device_id, tag_name, ts)
);
```

## MySQL 및 MariaDB

```json
{"id":"plant-mysql","name":"Plant historian","kind":"mysql","address":"mysql.plant.local","database":"plant",
 "username":"hotloop","password":"...","useTls":true}
```

둘은 하나의 종류입니다. 같은 프로토콜을 쓰고 여기서는 같은 구문을 받으며, 둘 다 테스트 스위트에서 실행됩니다.

- 포트 기본값은 3306이고 테이블은 `hotloop_history`입니다. 앞에 데이터베이스를 붙인 이름(`other.hotloop`)은 주어진 그대로 쓰입니다. 데이터베이스는 이미 있어야 합니다. HotLoop은 테이블을 만들 뿐 데이터베이스는 만들지 않습니다.
- HotLoop이 만드는 테이블은 InnoDB이며 `ts`는 UTC `DATETIME(6)`, `value`는 `DOUBLE`, `string_val`은 `LONGTEXT`이고 기본 키는 `(device_id, tag_name, ts)`입니다. 이름은 `utf8mb4_bin`입니다. HotLoop의 태그 이름은 대소문자를 구분하는데 서버의 기본 collation은 구분하지 않아서 `Temp`와 `TEMP`가 같은 키가 되기 때문입니다. 이 키 때문에 태그 이름은 최대 512자이고, 더 긴 이름은 측정값으로서 거부되며 알림이 나옵니다.
- **필요한 권한은 INSERT뿐입니다.** 테이블이 있는 경우이며, HotLoop이 만들게 하려면 처음에만 CREATE도 필요합니다. 테이블을 읽지 않으며 UPDATE도 요구하게 되는 `ON DUPLICATE KEY UPDATE`도 쓰지 않습니다. 이미 있는 측정값은 기본 키 중복이므로 건너뜁니다.
- **NaN과 무한대는 시각과 품질은 있고 숫자 없이 들어갑니다.** `DOUBLE`은 이를 담을 수 없습니다. `value`는 NULL입니다.
- 누군가 추가한 다른 고유 인덱스에서의 중복은 같은 측정값이 아닙니다. check 제약 조건처럼 거부되며 알림이 나옵니다.
- `useTls`는 암호화하고 서버 인증서를 확인합니다. `insecureSkipVerify`는 확인 없이 암호화합니다. `useTls`가 없어도 비밀번호는 평문으로 오가지 않지만(MySQL 8의 기본 로그인은 서버 키로 암호화해 보냅니다) 중간에 있는 누군가가 그 키를 바꿔치기할 수 있으므로, 공장 자체 회선이 아닌 곳에서는 `useTls`를 지정하세요.

테이블을 직접 만들고 싶다면 다음과 같습니다.

```sql
CREATE TABLE hotloop_history (
    ts         DATETIME(6)  NOT NULL,
    device_id  VARCHAR(64)  CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL,
    tag_name   VARCHAR(512) CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL,
    value      DOUBLE       NULL,
    string_val LONGTEXT     CHARACTER SET utf8mb4 NULL,
    quality    VARCHAR(16)  NOT NULL,
    PRIMARY KEY (device_id, tag_name, ts)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
```

## InfluxDB 2 및 3

```json
{"id":"plant-influx","name":"Plant historian","kind":"influxdb","address":"influx.plant.local:8086",
 "org":"plant","database":"hotloop","password":"<an API token>","useTls":true}
```

같은 대상이 일반 HTTP(`/api/v2/write`, line protocol, 마이크로초 타임스탬프)로 InfluxDB 2와 InfluxDB 3 모두와 통신합니다. 둘 다 이에 응답하므로 고정할 드라이버도, 고를 것도 없습니다.

- 포트 기본값은 InfluxDB 2의 8086입니다. InfluxDB 3은 바꾸지 않았다면 8181에서 수신하므로 포트를 지정하세요.
- `database`는 bucket입니다. `org`는 InfluxDB 2의 조직이며 InfluxDB 2는 조직을 요구합니다. 없으면 모든 쓰기가 그 사실을 알리는 400이 되고 대상은 그 메시지와 함께 중단됩니다. InfluxDB 3에는 조직이 없으므로 생략하세요.
- `password`는 API 토큰입니다. bucket(InfluxDB 2) 또는 데이터베이스(InfluxDB 3)에 대한 쓰기 권한이 필요합니다. HotLoop은 bucket을 만들지 않습니다. bucket이 없으면 404이며, 이는 측정값 거부가 아니라 대상 중단입니다. InfluxDB 3은 쓰기가 들어오면 데이터베이스를 만듭니다.
- `table`은 measurement이며 따로 지정하지 않으면 `hotloop_history`입니다.
- 측정값은 하나의 포인트입니다. 장치와 태그는 tag이므로 HotLoop 태그 하나가 시리즈 하나입니다. 숫자(`value`) 또는 텍스트(`string_val`)와 품질(`quality`)은 필드입니다. 같은 측정값을 두 번 보내면 스스로를 덮어씁니다.
- **NaN과 무한대는 시각과 품질은 있고 `value` 필드 없이 들어갑니다.** Line protocol로는 쓸 방법이 없습니다.
- InfluxDB는 필드 타입을 영구히 고정합니다(2에서는 shard별, 3에서는 열별). 다른 것이 이미 `string_val`에 숫자나 `value`에 텍스트를 썼다면 반대 종류의 HotLoop 측정값은 거부되고 집계되며 시스템 로그에 이름이 남고, 나머지는 들어갑니다.
- 401 또는 403(모르는 토큰이나 쓸 수 없는 토큰)은 거부가 아니라 대상 중단입니다. 아무것도 버려지지 않고, 토큰이 올바르게 되는 순간 측정값이 들어갑니다.
- `useTls`는 `https`로 전환하고 인증서를 확인합니다. `insecureSkipVerify`는 확인하지 않습니다.

### 차트에서

배포는 자신의 InfluxDB를 이름으로 지정해, 아무도 설정에서 추가하지 않아도 되게 할 수 있습니다. 차트에서는 `historian.influx`이며, `address`(host:port), `database`(버킷), `org`, API 토큰을 담은 `existingSecret`으로 이루어집니다. 기본으로 켜져 있고, 엣지 퍼블리셔가 브로커를 기다리듯 주소를 기다립니다. 시작할 때 HotLoop은 `historian.influx.id`의 이름으로 대상을 만듭니다. 바꾸지 않으면 `influxdb`입니다. 대상이 이미 있으면 HotLoop이 갱신합니다. 차트가 지정하는 주소, 버킷, 조직, 토큰은 차트가 소유합니다. 설정에서 누군가 꺼 둔 대상은 계속 꺼져 있습니다. EmberNET App Store의 Unified namespace 스타터가 이 값을 채웁니다. HotLoop과 Grafana 옆에 설치하는 InfluxDB를 사용합니다. 그래서 이력이 Grafana가 읽는 곳에 쌓입니다.

## Kafka API (이벤트 스트림)

데이터베이스가 아니라 스트림입니다. 히스토리안이 보관하는 모든 측정값이 Kafka 토픽으로 가며, 두 번째 토픽을 지정하면 HotLoop이 자체 시스템 로그에 쓰는 모든 줄(알람, 장치의 연결과 끊김, 구성 변경)도 그곳으로 갑니다. Kafka API를 사용하므로 Apache Kafka, Redpanda, 그리고 이 프로토콜에 응답하는 다른 모든 서버가 받을 수 있습니다. 큐도, HotLoop 자체 이력에서의 따라잡기도, "중단된 브로커가 아무것도 늦추지 않는다"는 점도 다른 모든 대상과 같습니다.

```json
{"id":"plant-stream","name":"Plant event stream","kind":"kafka","address":"kafka1.plant.local:9093,kafka2.plant.local:9093",
 "table":"hotloop.tags","username":"hotloop","password":"...","useTls":true,
 "options":{"sasl":"scram-sha-512","caCert":"-----BEGIN CERTIFICATE-----...","eventsTopic":"hotloop.events"}}
```

- `address`는 쉼표로 구분한 브로커 목록이며 지정하지 않으면 포트 9092입니다. 시작하려면 하나면 충분합니다. 나머지가 어디 있는지는 브로커가 알려 줍니다.
- `table`은 측정값용 토픽입니다(따로 지정하지 않으면 `hotloop.tags`). `options.eventsTopic`은 이벤트용 토픽이며, 양식에서 대상을 추가하거나 API 호출에서 생략하면 `hotloop.events`이고, 비워 두면 이벤트를 보내지 않습니다. 두 토픽은 같을 수 없습니다.
- 토픽이 없으면 HotLoop이 브로커 자체의 기본 파티션과 복제 설정으로 만듭니다. 토픽을 만들 수 없는 로그인은 브로커가 알려 준 이유와 함께 중단된 대상이 되므로, 사용하는 로그인으로 만들 수 없다면 먼저 만들어 두세요.
- `options.sasl`은 `scram-sha-512`, `scram-sha-256` 또는 `plain`이며 `username`과 `password`를 함께 씁니다. PLAIN은 비밀번호를 그대로 보내므로 HotLoop은 `useTls` 없이는 거부합니다. 브로커가 거절한 로그인은 **중단** 상태이며 상태에 "the broker refused the login"이 표시되고, "측정값 거부"로 표시되는 일은 없습니다.
- `useTls`는 브로커의 인증서를 확인합니다. 자체 CA로 서명했다면 CA를 PEM으로 `options.caCert`에 넣으세요. `insecureSkipVerify`는 확인 없이 암호화합니다.
- 상호 TLS, Kerberos, OAuth, 스키마 레지스트리도 같은 방식으로 설정하며, 바로 아래 섹션에서 설명합니다.

### 로그인

이 목록의 모든 항목은 나머지와 같은 폼(설정, 히스토리언 대상)과 같은 API 본문에 있습니다. 비밀 값은 쓰기만 되고 다시 읽히지 않습니다. API가 저장된 항목을 알려 주고(`secretsSet`), 업데이트에서 빠뜨린 비밀 값은 그대로 남으며 `""`는 지웁니다. 비밀번호와 마찬가지로 `HOTLOOP_SECRET_KEY_FILE`의 키로 봉인됩니다.

**상호 TLS.** 모든 클라이언트에게 인증서를 요구하는 브로커(`ssl.client.auth=required`)를 위한 것입니다. 클라이언트 인증서와 그 뒤의 체인을 PEM으로 `options.clientCert`에, 키를 `secrets.clientKey`에 넣으세요. SASL 로그인을 얹든 말든 동작하며 `useTls`가 필요합니다. 인증서를 요구하는데 받지 못한 브로커는 브로커 자신의 메시지(`tls: certificate required`)와 함께 **down**이 됩니다.

```json
{"kind":"kafka","address":"kafka.plant.local:9095","useTls":true,
 "options":{"caCert":"-----BEGIN CERTIFICATE-----...","clientCert":"-----BEGIN CERTIFICATE-----..."},
 "secrets":{"clientKey":"-----BEGIN PRIVATE KEY-----..."}}
```

**Kerberos (SASL/GSSAPI).** `options.sasl`은 `gssapi`입니다. `username`은 프린시펄로, `user` 또는 `user@REALM`입니다. realm은 `options.kerberosRealm`에 지정하고(또는 프린시펄에 쓰고), KDC는 `options.kerberosKdc`에 `host` 또는 `host:port`로 지정하면(생략 시 88) HotLoop이 `krb5.conf`를 작성합니다. 또는 직접 만든 `krb5.conf` 전체를 `options.kerberosConfig`에 붙여 넣으면 그것이 우선합니다. 브로커의 서비스 이름은 `options.kerberosService`가 달리 지정하지 않으면 `kafka`이고, HotLoop이 요청하는 티켓은 `service/broker-host`이며 호스트는 브로커가 알리는 그대로입니다. `password`로 로그인하거나 `secrets.keytab`(keytab 파일, base64)의 keytab으로 로그인합니다. TLS(`SASL_SSL`)에서도, 없이(`SASL_PLAINTEXT`)도 동작합니다. KDC가 프린시펄을 거부하면 대상은 KDC가 밝힌 이유와 함께 **down**이 됩니다.

```json
{"kind":"kafka","address":"kafka.plant.local:9093","username":"hotloop","useTls":true,
 "options":{"sasl":"gssapi","kerberosRealm":"PLANT.EXAMPLE","kerberosKdc":"kdc.plant.local"},
 "secrets":{"keytab":"BQIAAAA..."}}
```

**OAuth (SASL/OAUTHBEARER).** `options.sasl`은 `oauthbearer`입니다. HotLoop은 사용 중인 ID 공급자(Keycloak, Entra ID, Okta 등 클라이언트 자격 증명 grant가 있는 모든 것)의 클라이언트입니다. `username`은 클라이언트 id, `options.oauthTokenUrl`은 토큰 엔드포인트, `secrets.oauthSecret`은 클라이언트 시크릿, `options.oauthScope`는 선택적 스코프입니다. HotLoop은 연결이 로그인할 때 토큰을 받아 만료 직전까지 유지합니다. 베어러 토큰은 읽는 사람에게 비밀번호만큼 유효하므로 `useTls`가 필요합니다. ID 공급자가 거부한 시크릿은 공급자의 응답과 함께 대상을 **down**으로 만들고, 브로커가 받지 않는 토큰은 브로커의 문제입니다.

```json
{"kind":"kafka","address":"kafka.plant.local:9096","username":"hotloop-kafka","useTls":true,
 "options":{"sasl":"oauthbearer","oauthTokenUrl":"https://idp.plant.local/realms/plant/protocol/openid-connect/token"},
 "secrets":{"oauthSecret":"..."}}
```

### 스키마 레지스트리를 통해 쓰기

`options.registryUrl`을 지정하면 레코드가 Confluent의 직렬화기가 쓰는 방식 그대로 스키마를 번호로 담아, Confluent 자체 컨슈머, ksqlDB, Flink, Spark, kcat이 우리 코드 없이 읽습니다. Confluent의 REST API를 쓰는 모든 레지스트리와 동작합니다. Confluent Schema Registry, Apicurio Registry(`/apis/ccompat/v7` 주소), Karapace, Redpanda의 레지스트리가 그렇습니다.

- `options.registryFormat`은 `avro`(레지스트리 URL이 있으면 기본값), `json`(JSON Schema), `protobuf` 중 하나입니다.
- `options.registryUser`와 `secrets.registryPassword`는 레지스트리에 있다면 그 기본 로그인입니다.
- HotLoop은 대상이 연결될 때마다 스키마를 `<topic>-value`(레지스트리의 기본 subject 이름) 아래에 등록합니다. 레지스트리에 이미 있는 것을 다시 등록해도 아무 일도 일어나지 않습니다. subject에 이 스키마와 호환되지 않는 스키마가 있으면, 아무도 읽을 수 없는 레코드를 쓰는 대신 레지스트리가 알리는 메시지와 함께 대상이 **down**이 됩니다.
- `https`를 쓰면 대상의 `caCert`와 `insecureSkipVerify`가 레지스트리에도 적용됩니다.

각 레코드의 값은 와이어 형식입니다. 바이트 `0`, 레지스트리에서 받은 4바이트 스키마 id(빅 엔디언), Protobuf라면 메시지 인덱스 `0`, 그다음 페이로드(Avro 바이너리, Protobuf, JSON Schema의 경우 위와 같은 JSON)입니다. 키는 계속 `deviceId/tag`입니다. `content-type`은 `application/avro`, `application/x-protobuf` 또는 `application/json`입니다.

스키마는 필드 하나하나 JSON과 같은 내용을 담습니다. 읽기값은 `ts`(Avro에서는 `timestamp-micros`, Protobuf에서는 `ts_micros`, JSON Schema에서는 날짜-시간 문자열), `deviceId`, `tag`, `value`(null 허용), `text`(null 허용), `nonFinite`, `quality`, `unit`이고, 이벤트는 `at`, `severity`, `category`, `subject`, `actor`, `message`, `detail`이며, 마지막 필드는 Avro와 Protobuf에서 그 줄이 텍스트로 담던 JSON입니다. 필드는 기본값과 함께 추가만 되므로, 하위 호환성으로 설정된 레지스트리는 계속 받아들입니다.

Avro는 [hamba/avro](https://github.com/hamba/avro)(MIT) 위에 올린 HotLoop 자체 인코더이고, Protobuf는 Go protobuf 라이브러리의 와이어 인코딩으로 씁니다.

**측정값 토픽에 들어가는 내용.** 측정값 하나당 JSON 객체 하나이며, 키는 `deviceId/tag`로 하나의 태그의 측정값이 한 파티션에서 순서를 유지하도록 합니다.

```json
{"ts":"2026-10-31T12:00:00.123456Z","deviceId":"press-01","tag":"Zone1_Temp","value":21.5,"quality":"good","unit":"°C"}
{"ts":"2026-10-31T12:00:00Z","deviceId":"press-01","tag":"Program","value":null,"text":"Grade A","quality":"good"}
{"ts":"2026-10-31T12:00:00Z","deviceId":"press-01","tag":"Speed","value":null,"nonFinite":"NaN","quality":"bad"}
```

숫자는 `value`입니다. 텍스트는 `text`이고 `value`는 null입니다. JSON은 NaN이나 무한대를 담을 수 없으므로 이들은 `nonFinite`(`NaN`, `+Inf`, `-Inf`)로 표시되고 `value`는 null입니다. 이 형식에는 필드만 추가되고 기존 필드는 바뀌지 않습니다. 헤더는 `hotloop-type: reading`과 `content-type: application/json`입니다. 레코드 자체의 타임스탬프는 생성된 시각이고, 측정값의 시각은 `ts`입니다.

**이벤트 토픽에 들어가는 내용.** 시스템 로그 한 줄당 JSON 객체 하나이며, 키는 그 주제(없으면 범주)이고 `hotloop-type: event`입니다.

```json
{"at":"2026-10-31T12:00:00.456Z","severity":"warning","category":"alarm","subject":"press-01/Zone1_Temp",
 "actor":"system","message":"Zone 1 is over 250","detail":{"limit":250,"value":251.5}}
```

`detail`은 그 줄이 담고 있던 JSON이며, JSON이 아니었다면 텍스트입니다. 히스토리안 대상 자체에 대한 줄은 제외됩니다. 그렇지 않으면 중단된 브로커가 자신의 중단을 스스로에게 보고하게 되기 때문입니다.

**최소 한 번 전달이며, 이벤트는 최선 노력입니다.**
- 측정값: 전달은 동기화된 모든 복제본이 확인하며, 중단 후 따라잡기는 이미 나간 것과 겹치므로 측정값이 두 번 도착할 수 있습니다. `deviceId`, `tag`, `ts`로 중복을 식별할 수 있으며, 중복이 문제인 소비자는 반복된 것을 버립니다. 브로커에 도달하지 못한 측정값은 보내야 할 것으로 남아 데이터베이스와 마찬가지로 HotLoop 자체 이력에서 전송됩니다.
- 이벤트는 실시간 피드입니다. 따라잡을 이력이 없으므로 브로커가 없는 동안이나 버퍼가 가득 찬 뒤에 생성된 이벤트는 손실되며, 대상의 상태가 이를 집계하고(`eventsLost`) 설정 카드에 표시됩니다.
- 쓰기 도중 브로커가 사라지면 25초 안에 대상이 **중단** 상태가 되고, 그 쓰기에 들어 있던 측정값은 보내야 할 것으로 남습니다. (franz-go는 도착하지 않았음을 증명할 수 없는 쓰기를 영원히 기다리게 되므로 HotLoop은 포기하게 두며, 그래서 중복이 생길 수 있습니다.)
- 브로커가 절대 받지 않을 측정값(메시지 크기 한도 초과)은 단독으로 거부되고 집계되며 시스템 로그에 이름이 남고, 같은 배치의 나머지는 그대로 나갑니다.

## Azure Event Hubs 및 Microsoft Fabric

Azure Event Hubs로, 그리고 사용자 지정 엔드포인트를 통해 Microsoft Fabric Eventstream으로 판독값을 보냅니다. 둘 다 포트 9093의 Kafka API로 응답합니다. 종류는 `eventhubs`와 `fabric` 둘입니다. 위의 모든 내용이 그대로 적용됩니다. 토픽의 같은 JSON, 같은 큐, 같은 따라잡기, 같은 최소 한 번 전달입니다. 이 종류가 대신 처리해 주는 것은 로그인입니다.

```json
{"id":"cloud","name":"Plant to Azure","kind":"eventhubs",
 "password":"Endpoint=sb://plant.servicebus.windows.net/;SharedAccessKeyName=send;SharedAccessKey=...;EntityPath=press-line"}
```

- 비밀번호는 Azure가 event hub에 발급하는 **연결 문자열**입니다. Settings, Shared access policies에 있습니다. Fabric의 경우 Eventstream의 사용자 지정 엔드포인트, Kafka 탭입니다. HotLoop은 `Endpoint=`에서 네임스페이스를, `EntityPath=`에서 hub를 읽으므로 문자열 하나로 대상이 완성됩니다. 문자열이 네임스페이스 것일 때는 `address`(`name.servicebus.windows.net`)와 `table`(hub)도 지정하세요. 이 문자열에는 `EntityPath`가 없습니다.
- TLS는 켜져 있고, 로그인은 사용자 `$ConnectionString`으로 하는 SASL PLAIN이며, 포트는 9093입니다. 이 종류에서는 이 중 어느 것도 바꿀 수 없고 `insecureSkipVerify`는 무시됩니다.
- **event hub가 있어야 합니다.** Kafka 클라이언트가 요청해도 Azure는 hub를 만들어 주지 않으므로 HotLoop도 만들려 하지 않습니다. hub가 없으면 대상은 "there is no event hub named ..."와 함께 중단 상태가 됩니다. hub를 만들면 저절로 연결됩니다.
- 시스템 로그 피드(`eventsTopic`)는 API로 직접 만든 두 번째 hub를 지정하지 않으면 꺼져 있습니다.
- 프로듀서는 모든 복제본에 확인을 요청하고 멱등 쓰기는 요청하지 않습니다. 재시도는 두 번 도착할 수 있으며, 스트림이 이미 그렇게 알려 줍니다. `deviceId`, `tag`, `ts`가 그것을 식별합니다.
- **Send**가 있는 공유 액세스 정책이면 충분합니다. Basic 계층의 네임스페이스에는 Kafka 엔드포인트가 아예 없습니다(Azure의 제한). Standard 이상을 사용하세요.

**검증된 것:** 로그인, 연결 문자열, 없는 hub, 그리고 대상 계약 전체(중단, 재시작, 멈춘 브로커, 보존). 근거는 TLS, `$ConnectionString` 로그인, 토픽 자동 생성 끔 상태의 실제 Apache Kafka 4.4.0입니다. **다음:** 같은 계약을 Azure Event Hubs 네임스페이스와 Fabric Eventstream에서 실행하는 것.

## Amazon S3 및 S3 호환 저장소

판독값을 Amazon S3, 또는 그 API를 쓰는 어떤 저장소에든 객체로 씁니다. EmberNet이 직접 운영하는 저장소인 Garage, MinIO, Ceph, Wasabi, Cloudflare R2가 해당됩니다. 배치마다 객체 하나, 줄바꿈으로 구분한 JSON이며, 한 줄에 판독값 하나입니다. Kafka 종류가 토픽에 올리는 것과 같은 JSON입니다(위 참조). 그래서 하나를 읽는 것은 다른 하나도 읽습니다. Athena, Fabric, Spark, DuckDB가 그대로 읽습니다.

```json
{"id":"archive","name":"Plant archive","kind":"s3","address":"","database":"plant-archive","table":"hotloop",
 "username":"AKIA...","password":"<secret access key>","options":{"region":"us-east-2"}}
```

- `address`는 엔드포인트입니다. 비워 두면 `options.region`의 Amazon S3(`s3.us-east-2.amazonaws.com`, TLS)입니다. 직접 운영하는 저장소는 `host:port`이며, 구성에 맞게 `useTls`를 켜거나 끕니다. Amazon의 엔드포인트는 버킷을 호스트 이름에 넣어 주소를 지정합니다. 그 밖의 엔드포인트는 경로에 넣으며, Garage와 MinIO는 이 방식을 요구합니다.
- `database`는 버킷이고 `table`은 그 안의 폴더입니다(달리 지정하지 않으면 `hotloop`). 버킷은 이미 있어야 합니다. HotLoop은 버킷을 만들지 않습니다.
- `username`은 액세스 키 id이고 `password`는 비밀 액세스 키입니다. 키에는 `s3:PutObject`와 `s3:ListBucket`이 필요합니다(HotLoop은 연결할 때 버킷을 확인하고 씁니다).
- `options.region`은 요청에 서명하는 리전으로, 달리 지정하지 않으면 `us-east-1`입니다. Garage는 구성된 리전에만 응답하며 그렇게 알려 줍니다.
- 자체 인증서를 쓰는 저장소의 CA는 Kafka와 마찬가지로 `options.caCert`에 넣습니다.

**키의 모양:** `hotloop/dt=2026-12-06/hh=14/20261206T143000.123456Z-1a2b3c4d.jsonl`. 폴더와 시각은 배치의 첫 판독값의 것(UTC)입니다. 끝은 배치 자체 해시의 16진수 여덟 자리입니다. 같은 배치를 두 번 보내면 같은 키가 되어 스스로를 대체합니다. 정전 뒤 따라잡기는 실시간으로 나간 것과 겹칩니다. 겹치기만 하는 배치는 다른 객체입니다. 그래서 Kafka 종류와 마찬가지로 스트림은 최소 한 번 전달입니다. 중복은 `deviceId`, `tag`, `ts`로 식별합니다. `dt=`와 `hh=` 폴더는 Athena와 Spark가 파티션으로 읽는 것입니다.

잘못된 키는 대상이 중단된 상태입니다. 잘못된 비밀, 잘못된 리전, 없는 버킷도 마찬가지입니다. 상태에 S3가 한 말이 표시됩니다. HotLoop에는 Amazon SDK가 없습니다. 요청은 HotLoop이 직접 Signature Version 4로 서명합니다. 테스트에서 서명기를 Amazon의 풀이된 예제와 대조합니다.

**검증된 것:** 대상 계약 전체(중단, 재시작, 멈춘 저장소, 보존), 로그인과 리전 거부, 다시 읽어 확인한 모든 객체입니다. 근거는 Garage 2.4.1입니다. 서명기는 Amazon 문서의 예제 두 개로 확인했습니다. **다음:** 같은 계약을 Amazon S3 자체에서 실행하는 것.

HotLoop은 [franz-go](https://github.com/twmb/franz-go)(BSD-3-Clause)로 Kafka API를 사용하며, Kerberos는 [gokrb5](https://github.com/jcmturner/gokrb5)(허용적 라이선스) 위의 패키지로, OAuth 토큰은 golang.org/x/oauth2(BSD-3-Clause)로 처리하고, 모두 `NOTICE`에 명시되어 있습니다. 바이너리 크기가 약 5 MiB 늘었습니다.

## 무엇을 상대로 실행해 왔는가

모든 종류의 대상은 실제 데이터베이스 또는 브로커를 상대로, 실제로 끊었다가 복구한 중단을 거쳐 실행되었습니다. 대상은 결국 HotLoop이 가진 것과 정확히 같은 데이터를 가지며, 중단 중의 재시작은 다음 시작 때 따라잡고, 멈춰 버린 대상은 폴링도 내장 히스토리안도 붙잡지 않습니다.
