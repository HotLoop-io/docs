---
title: "히스토리안 대상"
description: "HotLoop이 보관하는 모든 측정값을 공장의 PostgreSQL, TimescaleDB, SQL Server, InfluxDB, MySQL, MariaDB에도 함께 기록하세요."
---

플랜트에는 이미 데이터베이스가 있습니다. IT가 백업하고, 패치하고, Power BI를 연결하고, 감사에서 책임집니다. HotLoop도 자체 이력을 보관하며 그것은 그대로 유지됩니다. 트렌드 하나를 위해 두 번째 데이터베이스를 들일 필요가 없으므로, HotLoop은 이력을 사용자의 데이터베이스에도 내보냅니다.

내장 히스토리언이 보관하는 모든 판독값은 모든 타깃으로 갑니다. 같은 판독값이고, 같은 데드밴드를 거치며, 품질도 같습니다. 타깃에서 그린 트렌드와 HotLoop에서 그린 트렌드는 같은 행이므로 일치합니다.

타깃은 HotLoop IoT, Edge, Gateway에 있습니다. Relay에는 타깃을 따라잡게 할 자체 이력이 없습니다. Relay의 일은 판독값을 Gateway에 전달하는 것이고, Gateway는 어디로든 쓸 수 있습니다.

HotLoop은 다음 데이터베이스에 씁니다.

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

**Settings, Historian targets, Add a target**으로 가거나 `POST /api/historian/targets`를 호출합니다([HTTP API](/ko/iot/api/#히스토리안-대상) 참조). 추가할 수 있는 것은 관리자뿐입니다. 타깃은 플랜트 데이터가 가는 곳이며, 어디로 보낼지 정하는 것은 관리자의 몫입니다. 설정을 읽을 수 있는 모든 사람이 타깃과 각각의 상태를 봅니다.

타깃은 종류, 주소(`host` 또는 `host:port`), 데이터베이스, 테이블, 로그인으로 이루어집니다. HotLoop은 비밀번호를 장치 자격 증명과 같은 키(`HOTLOOP_SECRET_KEY_FILE`, [백업과 복원](/ko/iot/backup/) 참조)로 봉인합니다. API는 그것을 돌려주지 않습니다. 키가 없으면 비밀번호가 있는 타깃은 거부됩니다. 백업 안의 평문 데이터베이스 로그인을 막는 것이 바로 이 키가 있는 이유입니다.

테이블이 없으면 HotLoop이 만듭니다. 테이블이 있는데 HotLoop이 만든 것이 아니어서 아래의 여섯 열이 없다고 합시다. 그러면 타깃은 멈추고 어느 열이 없는지 알려 줍니다. 판독값을 하나씩 거부하는 것보다 그것이 낫습니다.

## 대상의 테이블에 들어온 것 확인하기

테이블에는 HotLoop 자체 이력과 같은 여섯 열이 있으므로, 한쪽을 위해 쓴 쿼리가 다른 쪽도 읽습니다.

| 열 | <span class="sr-only">세부 정보</span> |
|---|---|
| `ts` | 측정값을 취한 시각, UTC, 마이크로초 단위 |
| `device_id` | 장치 |
| `tag_name` | 태그 |
| `value` | 숫자, 텍스트 측정값이면 비어 있음 |
| `string_val` | 텍스트, 숫자 측정값이면 비어 있음 |
| `quality` | `good`, `bad` 또는 `uncertain` |

기본 키는 `(device_id, tag_name, ts)`입니다. 트렌드는 시간에 따른 태그 하나를 묻기 때문에 장치와 태그가 먼저 옵니다. 이 키 덕분에 판독값을 두 번 보내도 무해하며 한 행이 됩니다. 아래의 따라잡기는 그것에 기댑니다.

## 대상이 중단되었을 때 읽기 값은 어떻게 되는가

타깃이 멈추면 정확히 무슨 일이 일어나는지 설명합니다. 이것이 중요한 부분이기 때문입니다.

**폴링은 타깃을 기다리지 않습니다.** 판독값은 내장 히스토리언과 같은 크기(`HOTLOOP_HISTORIAN_QUEUE_SIZE`)의 메모리 큐를 거쳐 타깃으로 갑니다. 판독값을 넘기는 일은 결코 막히지 않습니다. 큐가 가득 차면 가장 오래된 판독값을 버려 자리를 만듭니다. 내장 히스토리언도 같은 이유로 같은 규칙을 따릅니다. 메모리 한도가 있는 파드에서 무한한 큐는 OOM 킬입니다. 쌓인 것, 실시간 데이터, 프로세스를 모두 잃습니다. 모든 패킷을 삼키는 방화벽 뒤의 타깃이 아무것도 붙들지 않는다는 것을 테스트합니다. 폴링, 내장 히스토리언, 종료는 모두 계속됩니다.

**돌아오면 따라잡습니다.** 큐에서 기다리던 것이 먼저 나갑니다. 그다음 큐가 버려야 했던 판독값이 HotLoop 자체 이력에서 가져와집니다. 이력에는 모든 것이 있습니다. 디스크에 두 번째 복사본의 크기를 정하거나 채울 필요가 없습니다. 따라잡기는 HotLoop이 이력을 보관하는 동안 동작합니다(`HOTLOOP_HISTORIAN_RETENTION_DAYS`, 기본 90일).

**중간의 재시작도 잊지 않습니다.** 타깃이 받아야 할 것은 메모리에 쌓인 판독값 더미가 아니라 그 행에 적힌 시간 범위입니다. 정상 종료는 받아야 할 것을 정확히 적어 둡니다. 크래시는 그럴 수 없으므로 HotLoop은 타깃이 멈추거나 버리기 시작하는 순간 문제가 시작된 곳을 끝이 열린 채로 적어 둡니다. 다음 시작에서 거기서부터 모든 것을 보냅니다.

**보낼 수 없는 것을 소리 내어 말합니다.** 따라잡을 수 없는 것이 두 가지 있으며, 둘 다 몇 개인지와 언제인지와 함께 시스템 로그에 남습니다.

- 타깃이 돌아올 때까지 HotLoop 자체의 보존 기간보다 오래된 판독값. HotLoop에서도 사라졌으며 로그에 정확한 범위가 남습니다.
- 타깃의 데이터베이스가 아예 거부하는 판독값. 예를 들면 열에 담을 수 없는 값이나 누군가 테이블에 건 체크 제약입니다. HotLoop은 데이터베이스가 받지 않는 판독값을 찾을 때까지 배치를 나눕니다. 불량 판독값 하나가 나머지를 막는 일은 없으며 HotLoop은 그것들을 거부된 것으로 집계합니다. 데이터베이스가 담을 수 없는 태그는 폴링할 때마다 거부되므로 이 알림은 분당 한 번까지만 나갑니다.

HotLoop을 아예 들이지 않는 데이터베이스는 **멈춤**이며 결코 "거부"가 아닙니다. 잘못된 비밀번호, 삽입 권한 없음, 열이 빠진 테이블이 여기에 해당합니다. 판독값은 기다리고, 누군가 고치는 순간 도착합니다. HotLoop이 판독값을 포기하는 것은 거부의 이유가 그 판독값 자체에 있을 때뿐입니다.

연결은 받지만 끝내 응답하지 않는 데이터베이스도 **멈춤**이며, HotLoop은 그것에 대해 대기 중인 시도를 최대 세 개까지만 붙듭니다. 상태가 이유를 알려 주고, 셋 중 하나가 끝나는 순간 다음 시도가 시작됩니다. 하루 동안 멈춰 있는 데이터베이스를 가진 플랜트 박스도 열린 연결은 늘 세 개이며 쌓이는 것은 없습니다.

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

Settings 카드는 같은 것을 실시간으로 보여 줍니다. 상태(`writing`, `catching up`, `down`, `off`)와 멈춘 이유를 보여 줍니다. 얼마나 기다리고 있는지, 아직 받아야 할 것이 무엇인지도 보여 줍니다.

따라잡기는 받아야 할 가장 최신 판독값보다 1분 뒤에서 기다립니다. 내장 히스토리언이 따라오는 것도 기다립니다. 그 큐에 아직 있는 판독값은 아직 데이터베이스에 없습니다. 그것을 넘어 읽으면 영영 건너뛰게 됩니다.

## 타깃 끄기, 변경하기, 제거하기

꺼진 타깃은 아무것도 받지 않으며 꺼져 있는 동안의 것은 받을 몫이 되지 않습니다. 이미 받아야 했던 것은 그대로 남습니다. 변경(새 비밀번호, 새 주소)은 새 설정으로 타깃을 다시 시작합니다. 받아야 했던 것은 여전히 받아야 합니다. 타깃을 제거하면 받아야 했던 것을 잊으며, 이미 가진 것은 그 데이터베이스에 남습니다.

타깃에 쓰는 것은 UI를 제공하는 HotLoop뿐입니다. 그 옆에서 도는 `--mcp-stdio` 헬퍼는 쓰지 않습니다. 모든 것이 두 번 나가기 때문입니다.

## PostgreSQL 및 TimescaleDB

```json
{"id":"plant-pg","name":"Plant historian","kind":"postgres","address":"db.plant.local","database":"plant",
 "username":"hotloop","password":"...","useTls":true}
```

- 포트 기본값은 5432이고 테이블은 `hotloop_history`입니다. 테이블에는 스키마를 붙일 수 있으며(`history.hotloop`), 스키마는 존재해야 합니다.
- 데이터베이스에 TimescaleDB 확장이 있으면 HotLoop이 만드는 테이블은 `ts`의 하이퍼테이블이 됩니다. 하이퍼테이블로 만들지 못해도 테이블은 일반 테이블로 남아 모든 판독값을 받고, 시스템 로그에 이유가 남습니다.
- 로그인에는 연결, 처음 한 번의 테이블 생성, 삽입이 필요합니다. 위의 여섯 열로 직접 테이블을 만들 수도 있습니다. 로그인에는 그 이상이 필요 없습니다. 테이블을 읽을 수는 있어도 삽입할 수 없는 로그인은 멈춘 타깃입니다. 판독값을 거부하는 타깃이 아닙니다.
- `useTls`는 서버 인증서를 확인하고(`sslmode=verify-full`), `insecureSkipVerify`는 확인 없이 암호화합니다(`sslmode=require`). `useTls`가 없으면 연결은 암호화되지 않습니다(`sslmode=disable`).
- NaN과 무한대는 그대로 들어갑니다. `double precision`이 담을 수 있기 때문입니다.
- 문장은 준비되지 않으므로, 데이터베이스 앞에 트랜잭션 모드의 PgBouncer가 있어도 괜찮습니다.

직접 테이블을 만들고 싶다면 다음과 같습니다.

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

- 포트 기본값은 1433이고 테이블은 `dbo` 스키마의 `hotloop_history`입니다. 앞에 스키마를 붙인 이름(`history.hotloop`)은 그대로 쓰이며, 스키마는 존재해야 합니다.
- 데이터베이스는 존재해야 합니다. HotLoop이 만드는 것은 테이블이지 데이터베이스가 아니기 때문입니다.
- HotLoop이 만드는 테이블은 `ts`가 `datetime2(6)`, 이름이 `nvarchar`입니다. `value`는 `float`, `string_val`은 `nvarchar(max)`이며, 기본 키는 `(device_id, tag_name, ts)`입니다. 이 키 때문에 태그 이름은 최대 380자입니다. 더 긴 이름은 HotLoop이 판독값으로 거부하고 그렇게 알립니다. 클러스터형 키는 900바이트까지이기 때문입니다.
- 로그인에는 연결, 처음 한 번의 테이블 생성, 삽입이 필요합니다. 그 여섯 열로 직접 테이블을 만들 수도 있습니다. 테이블을 읽을 수는 있어도 삽입할 수 없는 로그인은 멈춘 타깃이며, 판독값을 거부하는 타깃이 아닙니다.
- **NaN과 무한대는 시각과 품질과 함께, 숫자 없이 들어갑니다.** SQL Server의 `float`은 담을 수 없으므로 판독값은 있고 `value`는 NULL입니다.
- SQL Server는 로그인 자체를 암호화하므로 비밀번호가 평문으로 오가지 않습니다. `useTls`는 판독값도 암호화하고 서버 인증서를 확인합니다. `insecureSkipVerify`는 확인 없이 암호화합니다.
- 이미 있는 판독값은 건너뛰므로, 두 번 보내도 한 행입니다.

직접 테이블을 만들고 싶다면 다음과 같습니다.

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

한 가지 종류가 둘 다 다룹니다. 같은 프로토콜을 쓰고 여기서는 같은 문장을 받으며, 둘 다 테스트 스위트에서 실행됩니다.

- 포트 기본값은 3306이고 테이블은 `hotloop_history`입니다. 앞에 데이터베이스를 붙인 이름(`other.hotloop`)은 그대로 쓰입니다. 데이터베이스는 존재해야 합니다. HotLoop이 만드는 것은 테이블이지 데이터베이스가 아니기 때문입니다.
- HotLoop이 만드는 테이블은 InnoDB입니다. `ts`는 UTC의 `DATETIME(6)`, `value`는 `DOUBLE`, `string_val`은 `LONGTEXT`이고, 기본 키는 `(device_id, tag_name, ts)`입니다. 이름은 `utf8mb4_bin`입니다. HotLoop의 태그 이름은 대소문자를 구분하는데 서버의 기본 콜레이션은 구분하지 않아 `Temp`와 `TEMP`가 하나의 키가 되기 때문입니다. 이 키 때문에 태그 이름은 최대 512자입니다. 더 긴 이름은 HotLoop이 판독값으로 거부하고 그렇게 알립니다.
- **테이블이 있으면 필요한 권한은 INSERT뿐입니다.** HotLoop이 테이블을 만들게 하려면 처음 한 번 CREATE를 더하십시오. HotLoop은 테이블을 읽지 않고, UPDATE까지 요구하게 될 `ON DUPLICATE KEY UPDATE`도 쓰지 않습니다. 이미 있는 판독값은 기본 키 중복이며 HotLoop이 건너뜁니다.
- **NaN과 무한대는 시각과 품질과 함께, 숫자 없이 들어갑니다.** `DOUBLE`은 담을 수 없으므로 `value`는 NULL입니다.
- 누군가 추가한 다른 고유 인덱스에서의 중복은 같은 판독값이 아닙니다. HotLoop은 체크 제약처럼 그것을 거부하고 그렇게 알립니다.
- `useTls`는 암호화하고 서버 인증서를 확인하며, `insecureSkipVerify`는 확인 없이 암호화합니다. `useTls`가 없어도 비밀번호는 평문으로 오가지 않습니다. MySQL 8의 기본 로그인은 서버의 키로 암호화해 보냅니다. 다만 중간의 누군가가 그 키를 바꿔치기할 수 있으므로, 공장 자체 회선이 아닌 곳에는 `useTls`를 지정하십시오.

직접 테이블을 만들고 싶다면 다음과 같습니다.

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

하나의 타깃이 InfluxDB 2와 InfluxDB 3에 일반 HTTP(`/api/v2/write`, 라인 프로토콜, 마이크로초 타임스탬프)로 말합니다. 둘 다 여기에 답하므로 고정할 드라이버도, 고를 것도 없습니다.

- 포트 기본값은 8086이며 InfluxDB 2의 것입니다. InfluxDB 3은 바꾸지 않으면 8181에서 듣기 때문에 포트를 지정하십시오.
- `database`는 버킷입니다. `org`는 InfluxDB 2의 조직이며 InfluxDB 2에는 필요합니다. 없으면 모든 쓰기가 그렇게 알리는 400이 되고, 타깃은 그 메시지와 함께 멈춥니다. InfluxDB 3에는 조직이 없으므로 생략하십시오.
- `password`는 API 토큰이며, 버킷(InfluxDB 2) 또는 데이터베이스(InfluxDB 3)에 대한 쓰기 권한이 필요합니다. HotLoop은 버킷을 만들지 않습니다. 없는 버킷은 404이며, 판독값 거부가 아니라 타깃이 멈춘 것입니다. InfluxDB 3은 쓰기가 오면 데이터베이스를 만듭니다.
- `table`은 측정 이름이며 달리 말하지 않으면 `hotloop_history`입니다.
- 판독값 하나는 포인트 하나입니다. 장치와 태그는 태그이므로 HotLoop의 태그 하나가 시리즈 하나가 됩니다. 숫자(`value`) 또는 텍스트(`string_val`)와 품질(`quality`)은 필드입니다. 같은 판독값을 두 번 보내면 스스로를 덮어씁니다.
- **NaN과 무한대는 시각과 품질과 함께, `value` 필드 없이 들어갑니다.** 라인 프로토콜로는 쓸 수 없기 때문입니다.
- InfluxDB는 필드의 유형을 영구히 유지합니다(2에서는 샤드별, 3에서는 열별). 다른 무언가가 이미 `string_val`에 숫자를, 또는 `value`에 텍스트를 썼다고 합시다. 그러면 다른 종류의 HotLoop 판독값은 거부되고, 집계되고, 시스템 로그에 이름이 나옵니다. 나머지는 들어갑니다.
- 401 또는 403은 거부가 아니라 타깃이 멈춘 것입니다. HotLoop이 모르는 토큰이거나 쓸 수 없는 토큰이라는 뜻입니다. HotLoop은 아무것도 버리지 않으며, 토큰이 맞는 순간 판독값이 들어갑니다.
- `useTls`는 `https`로 바꾸고 인증서를 확인하며, `insecureSkipVerify`는 확인하지 않습니다.

### 차트에서

배포에서 InfluxDB를 지정할 수 있으므로 아무도 Settings에서 추가할 필요가 없습니다. 차트에서는 `historian.influx`이며, `address`(host:port), `database`(버킷), `org`, API 토큰이 든 `existingSecret`입니다. 기본으로 켜져 있고, 엣지 퍼블리셔가 브로커를 기다리듯 주소를 기다립니다. 시작할 때 HotLoop은 `historian.influx.id`로 이름 붙인 타깃을 만듭니다. 바꾸지 않으면 `influxdb`입니다. 타깃이 이미 있으면 HotLoop이 갱신합니다.

차트는 자신이 이름 붙인 것, 즉 주소, 버킷, 조직, 토큰을 관리합니다. Settings에서 누군가 끈 타깃은 꺼진 채로 남습니다. EmberNET App Store의 Unified namespace 스타터가 이것들을 채웁니다. HotLoop과 Grafana 옆에 설치하는 InfluxDB를 쓰므로, 이력은 Grafana가 읽는 곳에 쌓입니다.

## Kafka API (이벤트 스트림)

Kafka 타깃은 데이터베이스가 아니라 스트림입니다. 히스토리언이 보관하는 모든 판독값이 Kafka 토픽으로 갑니다. 두 번째 토픽을 주면 HotLoop이 자체 시스템 로그에 쓰는 모든 줄도 거기로 갑니다. 알람, 장치의 연결과 끊김, 설정 변경이 포함됩니다. Kafka API를 쓰므로 Apache Kafka, Redpanda, 그 프로토콜에 답하는 무엇이든 받습니다. 다른 모든 타깃과 같은 큐와 HotLoop 자체 이력으로부터의 같은 따라잡기를 쓰며, 약속도 같습니다. 브로커가 멈춰도 아무것도 느려지지 않습니다.

```json
{"id":"plant-stream","name":"Plant event stream","kind":"kafka","address":"kafka1.plant.local:9093,kafka2.plant.local:9093",
 "table":"hotloop.tags","username":"hotloop","password":"...","useTls":true,
 "options":{"sasl":"scram-sha-512","caCert":"-----BEGIN CERTIFICATE-----...","eventsTopic":"hotloop.events"}}
```

- `address`는 쉼표로 구분한 브로커 목록이며, 달리 말하지 않으면 포트는 9092입니다. 브로커가 나머지 위치를 알려 주므로 출발점은 하나로 충분합니다.
- `table`은 판독값 토픽입니다(달리 말하지 않으면 `hotloop.tags`). `options.eventsTopic`은 이벤트 토픽입니다. 양식에서 타깃을 추가하거나 API 호출에서 생략하면 `hotloop.events`입니다. 비우면 이벤트가 없습니다. 둘은 같은 토픽일 수 없습니다.
- 토픽이 없으면 HotLoop이 만듭니다. 파티션과 복제는 브로커 자체의 기본값입니다. 토픽을 만들 수 없는 로그인은 브로커의 이유와 함께 멈춘 타깃입니다. 만들 수 없다면 토픽을 먼저 만드십시오.
- `options.sasl`은 `scram-sha-512`, `scram-sha-256`, `plain` 중 하나이며 `username`과 `password`가 따릅니다. PLAIN은 비밀번호를 그대로 보내므로 HotLoop은 `useTls` 없이는 거부합니다. 브로커가 거절한 로그인은 **멈춤**이며 상태에 "the broker refused the login"이 나옵니다. 결코 "판독값 거부"가 아닙니다.
- `useTls`는 브로커의 인증서를 확인하며, 자체 CA의 인증서는 `options.caCert`에 PEM으로 넣습니다. `insecureSkipVerify`는 확인 없이 암호화합니다.
- 상호 TLS, Kerberos, OAuth, 스키마 레지스트리는 아래 절에서 같은 방식으로 설정합니다.

### 로그인

여기 있는 모든 것은 나머지와 같은 양식(Settings, Historian targets)과 같은 API 본문에 있습니다. HotLoop은 비밀을 쓰기만 하고 다시 읽지 않으며, API는 어느 것이 저장되어 있는지 알려 줍니다(`secretsSet`). 갱신에서 생략한 비밀은 그대로 남고, `""`는 지웁니다. HotLoop은 비밀번호와 마찬가지로 `HOTLOOP_SECRET_KEY_FILE`의 키로 봉인합니다.

**상호 TLS.** 모든 클라이언트에 인증서를 요구하는 브로커(`ssl.client.auth=required`)에 쓰십시오. 클라이언트 인증서와 그 뒤의 체인은 `options.clientCert`에 PEM으로, 키는 `secrets.clientKey`에 넣습니다. SASL 로그인이 더해져도 안 더해져도 동작하며 `useTls`가 필요합니다. 인증서를 원하는데 받지 못한 브로커는 그 자신의 말(`tls: certificate required`)과 함께 **멈춤**입니다.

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

**OAuth(SASL/OAUTHBEARER).** `options.sasl`을 `oauthbearer`로 설정합니다. HotLoop은 사용자의 ID 공급자의 클라이언트이며, 클라이언트 자격 증명 부여를 지원하는 것이면 동작합니다(Keycloak, Entra ID, Okta). `username`은 클라이언트 id이고 `options.oauthTokenUrl`은 토큰 엔드포인트입니다. `secrets.oauthSecret`은 클라이언트 시크릿이며, `options.oauthScope`는 선택적 스코프입니다. HotLoop은 연결이 로그인할 때 토큰을 받아 만료가 가까워질 때까지 유지합니다. 베어러 토큰은 읽는 사람에게 비밀번호와 같으므로 `useTls`가 필요합니다. ID 공급자가 거절한 시크릿은 그 응답과 함께 **멈춤**입니다. 브로커가 받아들이지 않는 토큰은 브로커의 몫입니다.

```json
{"kind":"kafka","address":"kafka.plant.local:9096","username":"hotloop-kafka","useTls":true,
 "options":{"sasl":"oauthbearer","oauthTokenUrl":"https://idp.plant.local/realms/plant/protocol/openid-connect/token"},
 "secrets":{"oauthSecret":"..."}}
```

### 스키마 레지스트리를 통해 쓰기

`options.registryUrl`을 지정하면 레코드가 Confluent의 직렬화기가 쓰는 방식 그대로 스키마를 번호로 담아, Confluent 자체 컨슈머, ksqlDB, Flink, Spark, kcat이 우리 코드 없이 읽습니다. Confluent의 REST API를 쓰는 모든 레지스트리와 동작합니다. Confluent Schema Registry, Apicurio Registry(`/apis/ccompat/v7` 주소), Karapace, Redpanda의 레지스트리가 그렇습니다.

- `options.registryFormat`은 `avro`(레지스트리 URL이 있으면 기본값), `json`(JSON Schema), `protobuf` 중 하나입니다.
- `options.registryUser`와 `secrets.registryPassword`는 레지스트리에 있다면 그 기본 로그인입니다.
- HotLoop은 타깃이 연결할 때마다 스키마를 `<topic>-value`(레지스트리의 기본 서브젝트 이름)로 등록합니다. 레지스트리가 이미 가진 것을 등록하는 것은 아무 일도 하지 않습니다. 서브젝트가 이것과 충돌하는 스키마를 가지면 타깃은 레지스트리의 말과 함께 **멈춤**입니다. 아무도 읽을 수 없는 레코드는 쓰지 않습니다.
- `https`에서는 타깃의 `caCert`와 `insecureSkipVerify`가 레지스트리에도 적용됩니다.

각 레코드의 값은 와이어 형식입니다. 바이트 `0`, 레지스트리에서 받은 4바이트 스키마 id(빅 엔디언), Protobuf라면 메시지 인덱스 `0`, 그다음 페이로드(Avro 바이너리, Protobuf, JSON Schema의 경우 위와 같은 JSON)입니다. 키는 계속 `deviceId/tag`입니다. `content-type`은 `application/avro`, `application/x-protobuf` 또는 `application/json`입니다.

스키마는 필드 하나하나 JSON과 같은 내용을 담습니다. 읽기값은 `ts`(Avro에서는 `timestamp-micros`, Protobuf에서는 `ts_micros`, JSON Schema에서는 날짜-시간 문자열), `deviceId`, `tag`, `value`(null 허용), `text`(null 허용), `nonFinite`, `quality`, `unit`이고, 이벤트는 `at`, `severity`, `category`, `subject`, `actor`, `message`, `detail`이며, 마지막 필드는 Avro와 Protobuf에서 그 줄이 텍스트로 담던 JSON입니다. 필드는 기본값과 함께 추가만 되므로, 하위 호환성으로 설정된 레지스트리는 계속 받아들입니다.

Avro는 [hamba/avro](https://github.com/hamba/avro)(MIT) 위에 올린 HotLoop 자체 인코더이고, Protobuf는 Go protobuf 라이브러리의 와이어 인코딩으로 씁니다.

**판독값 토픽에 쌓이는 것.** HotLoop은 판독값마다 JSON 객체 하나를 씁니다. 키는 `deviceId/tag`이므로 한 태그의 판독값은 한 파티션에서 순서가 유지됩니다.

```json
{"ts":"2026-10-31T12:00:00.123456Z","deviceId":"press-01","tag":"Zone1_Temp","value":21.5,"quality":"good","unit":"°C"}
{"ts":"2026-10-31T12:00:00Z","deviceId":"press-01","tag":"Program","value":null,"text":"Grade A","quality":"good"}
{"ts":"2026-10-31T12:00:00Z","deviceId":"press-01","tag":"Speed","value":null,"nonFinite":"NaN","quality":"bad"}
```

숫자는 `value`이고, 텍스트는 `text`이며 `value`는 null입니다. JSON은 NaN이나 무한대를 담을 수 없으므로 그것들은 `nonFinite`(`NaN`, `+Inf`, `-Inf`)로 나타내고 `value`는 null입니다. HotLoop은 여기에 필드를 더하기만 하고 바꾸지 않습니다. 헤더는 `hotloop-type: reading`과 `content-type: application/json`입니다. 레코드 자체의 타임스탬프는 만들어진 시각이고, 판독 시각은 `ts`입니다.

**이벤트 토픽에 쌓이는 것.** HotLoop은 시스템 로그 줄마다 JSON 객체 하나를 씁니다. 키는 그 줄의 주제이며 없으면 범주이고, 헤더는 `hotloop-type: event`입니다.

```json
{"at":"2026-10-31T12:00:00.456Z","severity":"warning","category":"alarm","subject":"press-01/Zone1_Temp",
 "actor":"system","message":"Zone 1 is over 250","detail":{"limit":250,"value":251.5}}
```

`detail`은 그 줄이 담고 있던 JSON을 JSON으로, JSON이 아니면 텍스트로 넣은 것입니다. HotLoop은 히스토리언 타깃 자체에 대한 줄은 뺍니다. 멈춘 브로커가 자기 자신에게 자신의 멈춤을 보고하게 되기 때문입니다.

**판독값은 최소 한 번, 이벤트는 최선 노력입니다.**

- 판독값: 브로커의 동기화된 복제본이 모두 전달을 확인합니다. 중단 뒤의 따라잡기는 앞서 나간 것과 겹치므로 판독값이 두 번 도착할 수 있습니다. `deviceId`, `tag`, `ts`가 중복을 알려 주며, 신경 쓰는 소비자는 반복을 버립니다. 브로커에 닿지 못한 판독값은 미전송으로 남아 데이터베이스와 마찬가지로 HotLoop 자체 이력에서 전송됩니다.
- 이벤트는 라이브 피드이며 따라잡을 이력이 없습니다. 브로커가 없는 동안이나 가득 찬 버퍼를 넘어 만들어진 것은 사라집니다. 타깃의 상태가 그것을 세고(`eventsLost`), Settings 카드가 그렇게 알립니다.
- 쓰기 도중 사라진 브로커는 25초 안에 타깃을 **멈춤**으로 만듭니다. 그 쓰기의 판독값은 미전송입니다. 그렇지 않으면 franz-go가 도착하지 않았음을 증명할 수 없는 쓰기를 영원히 기다립니다. HotLoop은 그것이 포기하도록 하며, 그래서 중복이 가능합니다.
- 메시지보다 큰 판독값은 브로커가 결코 받지 않습니다. HotLoop은 스스로 거부하고, 세고, 시스템 로그에 이름을 냅니다. 같은 배치의 나머지는 그대로 전송됩니다.

## Azure Event Hubs 및 Microsoft Fabric

판독값을 Azure Event Hubs로, 또는 사용자 지정 엔드포인트를 통해 Microsoft Fabric Eventstream으로 보냅니다. 둘 다 포트 9093의 Kafka API로 답합니다. 종류는 `eventhubs`와 `fabric` 두 가지입니다. 위의 모든 것이 적용됩니다. 토픽의 JSON, 큐, 따라잡기, 최소 한 번의 약속은 모두 같습니다. 이 종류들이 대신 정해 주는 것은 로그인입니다.

```json
{"id":"cloud","name":"Plant to Azure","kind":"eventhubs",
 "password":"Endpoint=sb://plant.servicebus.windows.net/;SharedAccessKeyName=send;SharedAccessKey=...;EntityPath=press-line"}
```

- 비밀번호는 Azure가 이벤트 허브에 대해 주는 **연결 문자열**입니다. Settings의 Shared access policies에 있습니다. Fabric에서는 Eventstream의 사용자 지정 엔드포인트, Kafka 탭입니다. HotLoop은 `Endpoint=`에서 네임스페이스를, `EntityPath=`에서 허브를 읽으므로 문자열만으로 타깃 하나가 됩니다. 문자열이 네임스페이스의 것이어서 `EntityPath`가 없으면 `address`(`name.servicebus.windows.net`)와 `table`(허브)도 주십시오.
- TLS는 켜져 있고, 로그인은 사용자 `$ConnectionString`의 SASL PLAIN이며, 포트는 9093입니다. 이 종류에서는 어느 것도 바꿀 수 없고 `insecureSkipVerify`는 무시됩니다.
- **이벤트 허브는 존재해야 합니다.** Kafka 클라이언트가 요청해도 Azure는 허브를 만들지 않으므로 HotLoop도 시도하지 않습니다. 없는 허브는 "there is no event hub named ..."와 함께 타깃이 멈춘 것입니다. 허브를 만들면 스스로 연결됩니다.
- 시스템 로그 피드(`eventsTopic`)는 만들어 둔 두 번째 허브를 API로 지정하지 않으면 꺼져 있습니다.
- 프로듀서는 모든 복제본의 확인을 요구합니다. 멱등 쓰기는 요구하지 않습니다. 재시도가 두 번 들어갈 수 있으며, 스트림은 이미 그것을 알려 줍니다. `deviceId`, `tag`, `ts`가 중복을 알려 줍니다.
- **Send** 권한이 있는 공유 액세스 정책이면 충분합니다. Basic 등급의 네임스페이스에는 Kafka 엔드포인트가 아예 없으므로(Azure의 제한) Standard 이상을 쓰십시오.

**확인됨:** 로그인, 연결 문자열, 없는 허브, 타깃 계약을 Apache Kafka 4.4.0에 대해 확인했습니다. 계약은 중단, 재시작, 멈춘 브로커, 보존을 다룹니다. 브로커는 TLS, `$ConnectionString` 로그인, 토픽 자동 생성 끔으로 돌렸습니다. **다음:** 같은 계약을 Azure Event Hubs 네임스페이스와 Fabric Eventstream에 대해 실행합니다.

## Amazon S3 및 S3 호환 저장소

판독값을 Amazon S3 또는 그 API를 쓰는 것에 객체로 쓸 수 있습니다. Garage(EmberNET이 직접 운영하는 스토어), MinIO, Ceph, Wasabi, Cloudflare R2를 포함합니다. 각 배치는 한 줄에 판독값 하나인 줄 바꿈 구분 JSON의 객체 하나입니다. Kafka 종류가 토픽에 싣는 것과 같은 JSON입니다(위 참조). 그래서 한쪽을 읽는 것은 다른 쪽도 읽으며, Athena, Fabric, Spark, DuckDB 모두 그대로 읽습니다.

```json
{"id":"archive","name":"Plant archive","kind":"s3","address":"","database":"plant-archive","table":"hotloop",
 "username":"AKIA...","password":"<secret access key>","options":{"region":"us-east-2"}}
```

- `address`는 엔드포인트입니다. 비어 있으면 `options.region`의 Amazon S3입니다(`s3.us-east-2.amazonaws.com`, TLS 사용). 자체 스토어는 `host:port`이며 `useTls`는 설정된 대로 켜거나 끕니다. Amazon 자체 엔드포인트는 버킷을 호스트 이름에 넣습니다. 다른 모든 엔드포인트는 경로에 넣으며, Garage와 MinIO가 요구하는 것이 그것입니다.
- `database`는 버킷이고 `table`은 그 안의 폴더입니다(달리 말하지 않으면 `hotloop`). 버킷은 존재해야 합니다. HotLoop은 만들지 않습니다.
- `username`은 액세스 키 id이고 `password`는 시크릿 액세스 키입니다. 키에는 `s3:PutObject`와 `s3:ListBucket`이 필요합니다. HotLoop이 연결할 때 버킷을 확인하고 쓰기 때문입니다.
- `options.region`은 요청에 서명하는 리전이며 달리 말하지 않으면 `us-east-1`입니다. Garage는 설정된 리전에만 답하며 그렇게 알립니다.
- 자체 인증서를 가진 스토어의 CA는 Kafka와 같이 `options.caCert`에 넣습니다.

**키의 모양:** `hotloop/dt=2026-12-06/hh=14/20261206T143000.123456Z-1a2b3c4d.jsonl`. 폴더와 시간은 배치의 첫 판독값의 것입니다(UTC). 끝은 배치 자체 해시의 16진수 여덟 자리입니다. 같은 배치를 두 번 보내면 같은 키이며 스스로를 대체합니다. 중단 뒤의 따라잡기는 라이브로 나간 것과 겹칩니다. 겹치기만 하는 배치는 다른 객체이므로, Kafka 종류와 마찬가지로 스트림은 최소 한 번입니다. `deviceId`, `tag`, `ts`가 중복을 알려 줍니다. `dt=`와 `hh=` 폴더는 Athena와 Spark가 파티션으로 읽는 것입니다.

잘못된 키는 타깃이 멈춘 것입니다. 잘못된 시크릿, 잘못된 리전, 없는 버킷도 마찬가지입니다. 상태에는 S3가 한 말이 나옵니다. HotLoop에는 Amazon SDK가 없습니다. HotLoop이 Signature Version 4로 직접 요청에 서명하며, 그 테스트는 서명기를 Amazon 자체의 예제와 대조합니다.

**확인됨:** 타깃 계약 전체, 로그인과 리전 거부, 쓴 모든 객체의 읽어 보기를 Garage 2.4.1에 대해 확인했습니다. 계약은 중단, 재시작, 멈춘 스토어, 보존을 다룹니다. 서명기는 Amazon 문서의 예제 두 개로 확인했습니다. **다음:** 같은 계약을 Amazon S3 자체에 대해 실행합니다.

HotLoop은 [franz-go](https://github.com/twmb/franz-go)(BSD-3-Clause)로 Kafka API를 사용하며, Kerberos는 [gokrb5](https://github.com/jcmturner/gokrb5)(허용적 라이선스) 위의 패키지로, OAuth 토큰은 golang.org/x/oauth2(BSD-3-Clause)로 처리하고, 모두 `NOTICE`에 명시되어 있습니다. 바이너리 크기가 약 5 MiB 늘었습니다.

## 무엇을 상대로 실행해 왔는가

모든 종류의 대상은 실제 데이터베이스 또는 브로커를 상대로, 실제로 끊었다가 복구한 중단을 거쳐 실행되었습니다. 대상은 결국 HotLoop이 가진 것과 정확히 같은 데이터를 가지며, 중단 중의 재시작은 다음 시작 때 따라잡고, 멈춰 버린 대상은 폴링도 내장 히스토리안도 붙잡지 않습니다.
