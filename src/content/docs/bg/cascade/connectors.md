---
title: "SDK за конектори"
description: "Опишете уеб API в един файл и всяко извикване става стъпка: публикуваната спецификация, инструментите за изпробване и индекс за споделяне."
---

Конекторът е файл, който казва как да се извика уеб API. Той казва къде е API, как да се влезе, какво приема всяко извикване и какво отговаря. Cascade превръща всяка операция в стъпка, без код за писане или изпълнение. Форматът е публикуван (`connector schema` отпечатва неговата JSON Schema) и версиониран. Затова конектор, написан от когото и да е, работи еднакво във всеки Cascade, който чете същата версия, а двоичният файл съдържа инструментите за писане, изпробване, публикуване и инсталиране на конектор.

Конекторът може да прави каквото прави HTTP стъпка: да извиква едно API с един вход. Добавя именувано извикване, входове, които са форма в редактора, вход, който е собствен тип идентификационни данни, и споделяне като файл.

## Къде живеят

Файловете на конекторите се четат веднъж, при старт, от `HOTLOOP_CASCADE_CONNECTORS_DIR` (по подразбиране папката `connectors` в директорията за данни). Файл, който не се чете, се прескача с предупреждение в лога, което казва какво не е наред, докато останалите се зареждат. Рестартирайте, за да се приеме промяна. `hotloop-cascade connector list` казва какво има в папката. Всяка операция е тип стъпка с име `<connector>.<operation>`. Идентификационните данни на конектора, ако има такива, са собствен тип идентификационни данни в екрана Credentials.

Всяко извикване минава през политиката за изходящ трафик, така че API във вашата заводска мрежа трябва да бъде разрешено (`HOTLOOP_CASCADE_EGRESS_ALLOW`). Конекторът може да достигне само единствения базов адрес, който назовава, а пътят не може да го напусне.

## Файлът

```yaml
connector: 1                 # the spec version; a build refuses one it doesn't read
name: acme-erp               # lowercase letters, digits, dashes; the steps are acme-erp.<operation>
title: Acme ERP
version: 1.2.0
description: Orders and parts from the Acme ERP.
credential:                  # optional: the login the steps use
  title: Acme ERP login
  fields:
    - {name: baseUrl, title: Base URL, required: true}
    - {name: token, title: API token, secret: true, required: true}
base: credential.baseUrl     # an https:// address, or credential.<field>
auth: {type: bearer, field: token}
headers: {X-Client: cascade} # sent on every call
operations:
  - name: getOrder
    title: Get an order
    method: GET              # GET, POST, PUT, PATCH or DELETE
    path: /orders/{id}
    params:
      - {name: id, title: Order id, in: path, required: true}
      - {name: expand, in: query, kind: boolean}
  - name: listOrders
    title: List orders
    method: GET
    path: /orders
    result: {path: data, each: true}
    paginate: {type: cursor, param: cursor, next: meta.next}
  - name: createOrder
    title: Create an order
    method: POST
    path: /orders
    params:
      - {name: customer, in: body, required: true}
      - {name: quantity, in: body, kind: integer}
      - {name: Idempotency-Key, in: header}
```

**auth** е `none`, `bearer` (`field` държи токена), `header` (`name` и `field`), `query` (`name` и `field`) или `basic`. За последния `username` и `password` назовават полетата на идентификационните данни. Тайните остават в идентификационните данни; файлът никога не съдържа такава.

**params** са входовете на операция и стават формата на стъпката. `in` казва къде отива всеки. `path` попълва `{name}` в пътя, екраниран, и трябва да е задължителен. Другите места са `query`, `header` и `body`, което е поле на изпращания JSON обект. `kind` е `string` (по подразбиране), `text`, `number`, `integer`, `boolean`, `object`, `list` или `options` (с `options: [a, b]`). Обект или списък отива в тялото. Стойност, която не пасва на вида си, или задължителна, която е празна, спира стъпката, преди да се изпрати каквото и да е. Като всеки вход на стъпка, параметърът може да е израз.

**result** казва къде са елементите. Без `result` отговорът е елементът. Гола стойност е `{"value": ...}`, текстът е `{"body": ...}`, а празен отговор е `{"status": 204}`. `path` е път с точки в отговора. С `each: true` списъкът там става по един елемент за всеки запис, така стъпката изкарва много елементи. Отговор, който е `null` там, където трябва да е списък, е празен списък.

**paginate** обхожда списък вместо вас, за GET с `result.each`. `type: cursor` изпраща курсора в параметъра на заявката `param` и чете следващия от отговора при `next`. Спира, когато е празен или липсва. `type: page` брои нагоре от `start` (1) и спира на страница без елементи. И двата спират при `maxPages` (100).

Неуспешното извикване е неуспешна стъпка с това, което API е казало, подредено както го правят вградените конектори. Политиката за повторение на стъпката повтаря 429 или 5xx, оставя 4xx и зачита `Retry-After`. URL адресът никога не се слага в съобщение, защото може да носи ключ.

## Как се пише

```bash
hotloop-cascade connector init acme -o acme.yaml     # a starting point
hotloop-cascade connector validate acme.yaml         # everything wrong with it, in one list
hotloop-cascade connector call acme.yaml getOrder \
    --param id=7 --credential baseUrl=https://erp.plant.lan --credential token=... \
    --allow erp.plant.lan                            # try one operation against the real API
hotloop-cascade connector schema > connector.schema.json   # for your editor
```

`call` изпълнява операцията така, както би я изпълнила стъпка, през същия код, и отпечатва по един JSON ред за елемент.

## Публикуване и инсталиране

Индексът е статичен файл, който всеки може да хоства до файловете на конекторите, без нищо да работи зад него:

```bash
hotloop-cascade connector index ./published -o ./published/index.yaml
```

`index` чете всеки файл на конектор в папката, проверява всеки и ги изброява с по един SHA-256. Сложете папката на който и да е уеб сървър. На хост с Cascade:

```bash
hotloop-cascade connector install acme --index https://plant.example/connectors/index.yaml
hotloop-cascade connector install acme --index ... --version 1.1.0
```

`install` изтегля индекса, избира версията (най-новата по подразбиране) и изтегля файла от мястото до индекса. Отказва файла, ако хешът му не е на индекса или името и версията му не са поисканите. След това проверява файла спрямо спецификацията и едва тогава го записва в директорията на конекторите. Рестартирайте Cascade, за да го заредите. Назовавате индекса веднъж, когато изпълните `install`, и Cascade никога не изтегля такъв сам.
