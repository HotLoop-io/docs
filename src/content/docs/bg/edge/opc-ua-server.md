---
title: "OPC UA сървър"
description: "Публикува настроените устройства и тагове като OPC UA адресно пространство само за четене, така че вашата SCADA вижда всеки таг без нов драйвер."
---

OPC UA сървърът на HotLoop от версия 4.13.0 публикува настроените в Gateway устройства и тагове като OPC UA адресно пространство. Така външен OPC UA клиент, SCADA пакет, HMI, архив на данни или тестов инструмент като UaExpert може да чете живите тагове на Gateway, без някой да пише HotLoop драйвер за другата страна.

On by default (`HOTLOOP_OPCUA_SERVER_ENABLED`), in the binary and in the Helm chart. It comes up with HotLoop authentication on and a login of its own, `opcua-reader`, which HotLoop makes with a generated password that Settings shows an admin (`GET /api/opcua/server`); it can read tags and values and nothing else. With HotLoop authentication off there are no users to log in as, so the server idles and says so (it does not refuse to start). If 4840 is taken by another OPC UA server on the box it idles and says so; a port you chose that cannot be bound is an error: opening a listener on a plant network is something a deployment does. Default port 4840. In the Helm charts the Services always publish 4840 (`opcuaServer.service.port`) and point at the container's named port, so a pod on the node's network that has to listen elsewhere (`opcuaServer.port`, because a CODESYS runtime holds the node's 4840) is still dialed on 4840 through its Service.

**It reads and writes.** A client whose user holds `values.write` writes a tag marked writable, through Safe writes: see [Writing a tag](#writing-a-tag). It serves the history of every tag as well: see [History](#история).

## Какво се предоставя

По един възел **Object** за всяко разрешено устройство, директно под стандартната папка *Objects*, и по един възел **Variable** за всеки разрешен таг под неговото устройство. Изключените устройства и тагове не се публикуват: нямат worker и нямат показание, а публикуването им само би поставило пред клиента постоянно Bad възел. Адресното пространство е точно това, което runtime-ът опитва.

Всичко е в едно именно пространство, `urn:hotloop:ua:gateway`. URI-то на именното пространство е константа и не се извежда нито от името на хоста, нито от URI-то на приложението: клиентът запазва възела като URI плюс идентификатор и намира индекса на именното пространство наново при всяко свързване, а URI, което се променя с името на пода, би осиротило всеки абонамент, настроен в SCADA проект. Намерете индекса в масива с именни пространства на сървъра по URI, както прави истински клиент; не приемайте `ns=2`.

### NodeIds

Идентификаторите са низове и са стабилни:

| Възел | Идентификатор NodeId |
|---|---|
| Устройство | `<deviceId>` |
| Таг | `<deviceId>/<tagName>` |
| Свойството `EngineeringUnits` / `EURange` на таг | `~EngineeringUnits/<deviceId>/<tagName>` и `~EURange/…` |

Формата на тага е `model.TagKey.String()`, записът `device/tag`, който останалата част от кода вече използва, така че NodeId и ключ на таг се преобразуват един в друг с `model.ParseTagKey`. Разделител `.` нямаше да работи: идентификаторите на устройства могат да съдържат точки, така че `a.b.c` би могло да е устройство `a` с таг `b.c` или устройство `a.b` с таг `c`. Идентификатор на устройство не може да съдържа наклонена черта, така че първата наклонена черта винаги е границата, а име на таг с наклонени черти (имат ги пътищата за разглеждане в OPC UA и темите в MQTT) пак се свързва с правилното устройство. Идентификаторите на свойства започват с `~`, което идентификатор на устройство не може, така че свойство никога не се сблъсква с таг, както и да се казва тагът.

### Атрибути

| Атрибут | Стойност |
|---|---|
| `BrowseName` | идентификаторът на устройството / името на тага, в HotLoop именното пространство |
| `DisplayName` | името на устройството / името на тага |
| `Description` | описанието на устройството или тага |
| `DataType` | вижте по-долу |
| `ValueRank` | скалар (-1) |
| `AccessLevel`, `UserAccessLevel` | само `CurrentRead` (0x01) |
| `MinimumSamplingInterval` | ефективният интервал на опитване на устройството в ms; стойностите не могат да се променят по-бързо, отколкото runtime-ът ги опитва, така че клиент, който поиска по-бърза честота на дискретизация, я вижда повишена до този интервал |
| `Historizing` | false |

Таг с единица получава свойство `EngineeringUnits` (`EUInformation`, идентификатор на единица -1 = „не е код на UNECE“, текстът на единицата в `DisplayName`), а таг с диапазон получава свойство `EURange`. Таг без нито едното, няма нито едното.

### Типове данни

Runtime-ът свежда всяко числово показание до float64 в инженерни единици, така че декларираният тип е избор на представяне, направен в `kindForTag`, и трябва да е тип, в който стойността винаги може да се изрази:

| `dataType` на тага | Тип в OPC UA |
|---|---|
| `bool`, `boolean`, `bit`, `coil`, `discrete` | Boolean |
| `string`, `text`, `char` | String |
| `int16` | Int16 |
| `uint16`, `word` | UInt16 |
| `int32`, `dint` | Int32 |
| `uint32`, `dword` | UInt32 |
| `uint64` | UInt64 |
| `int`, `int64` | Int64 (най-широкият тип със знак, така че нищо да не прелива) |
| всичко останало, включително `float` | Double |
| **всеки целочислен тип с мащаб или отместване** | **Double** |

Последният ред е важен: регистър `int16` с мащаб 0,1 чете 23,4, а съкращаването му до Int16 би дало на клиента 23 със статус Good. Стойност, която не се събира в декларирания си тип, например таг `int16`, който доставя 70000, се отчита като `BadOutOfRange` без стойност и никога не се превива или орязва до нещо, което изглежда правдоподобно. Числов таг, чието показание съдържа текст, е `BadTypeMismatch`.

### Стойност, качество и времеви марки

Всяко четене (и всяка проба от абонамент) се отговаря от живия кеш на runtime-а, същия източник, който обслужва `/api/values`, и никога от базата данни. Кодът на състоянието се извежда от това показание **и от състоянието на връзката с устройството зад него**, защото само кешът не стига: той пази последното показание, върнато от устройство, а устройство, което междувременно е изпаднало от мрежата, пак има последно показание, което изглежда напълно добро.

| Връзка с устройството | Показание | Състояние | Стойност |
|---|---|---|---|
| Свързано, поне едно опитване доставено в тази сесия | добро | **Good** | изпратена |
| | несигурно | Uncertain | изпратена |
| | лошо или непознато качество | Bad | няма |
| Свързано, още няма доставено опитване в тази сесия | всяко | BadWaitingForInitialData | няма |
| Свързано, изобщо нищо в кеша | n/a | BadWaitingForInitialData | няма |
| Влошено (сесията е налице, опитванията се провалят или са частични) | добро | **UncertainLastUsableValue** | изпратена |
| | несигурно | Uncertain | изпратена |
| | лошо | Bad | няма |
| Прекъсната връзка, свързване, забранено | всяко | **BadNoCommunication** | няма |
| Няма worker за устройството | всяко | BadOutOfService | няма |
| Таг или устройство е премахнато | n/a | BadNodeIdUnknown | няма |

Good се отчита само за свързано устройство, при опитване от текущата сесия, чието показание е добро. Таг на устройство без връзка чете Bad, а не последната си стойност със статус Good.

Възрастта умишлено не участва. Източниците, управлявани от събития (таг от MQTT/Sparkplug, абонамент в OPC UA), напълно законно държат стойност с часове, защото нищо не се е променило, а да я наречем остаряла по часовника би било грешка; дали устройството още доставя, е работа на връзката.

**Времевата марка на източника** е собствената времева марка на показанието, моментът, в който за последно е чуто устройството, и се отчита дори при статус Bad. **Времевата марка на сървъра** е моментът, в който е отговорено на четенето. И двете са в UTC.

## Абонаменти

Клиентите могат да създават абонаменти и наблюдавани елементи върху променливите на таговете и да получават известия за промяна на данни, което е начинът, по който SCADA клиентите наистина четат тагове. В тази библиотека наблюдението става чрез дискретизация: сървърът чете всеки наблюдаван елемент на неговия интервал на дискретизация (поне 100 ms и поне интервала на опитване на устройството) през същия обработчик като четенето и известява, когато стойността или състоянието се промени. Така промяна в *качеството*, например устройство, което отпада, се обявява по същия начин като промяна в стойността.

Наблюдаван елемент върху премахнат таг не остава да виси: получава `BadNodeIdUnknown`.

## Какво вижда клиентът, докато конфигурацията се променя

Когато таг се премахне, четенията и наблюдаваните елементи върху него получават веднага `BadNodeIdUnknown` и той веднага изчезва от разглеждането на своето устройство. Самият възел остава в таблицата на сървъра с възли около 5 секунди след това, недостъпен, и после се изтрива. Премахнато устройство работи по същия начин под папката Objects.

Редакцията никога не оставя дупка. Редактиран таг или устройство се заменя с новата си версия под същия NodeId с една стъпка, така че четене или разглеждане в този момент вижда старата или новата версия, никога „непознато“. Абонаментите върху него продължават.

Забавянето преди изтриване не е украса. Browse на библиотеката чете списъка с препратки на възела и после търси всяка цел, без да държи заключване между двете, и ако някоя цел е изчезнала междувременно, разглеждането на *родителя* пропада с `BadNodeIdUnknown`, сякаш устройството или папката Objects не съществуват. Преди изтривахме възлите веднага, а клиент, който разглежда устройство, докато се премахва таг, или чете таг, докато устройството му се редактира, можеше да чуе, че напълно реален възел не съществува.

## Writing a tag

A client writes a tag's value the way it writes any OPC UA variable. The write goes through the same Safe writes gate every other door uses (the web UI, the API, an automation, MCP), so there is one set of rules and one audit trail. (The one other method the server answers is GetSecurityKeys, for the account that holds `pubsub.keys`: see [Security Key Service](#security-key-service). It returns keys and writes nothing.)

- the session's user must hold `values.write`, as `POST /api/write` needs. Such   a user is given the Operator role as well as Observer, and the node's   `UserAccessLevel` for that session then includes `CurrentWrite`. A viewer's   write is refused `BadUserAccessDenied`, and so is an anonymous session's;
- the tag must be marked `writable`. A writable tag's node says so in its   `AccessLevel` (`CurrentWrite`) before a client tries, and any other tag   answers `BadNotWritable`;
- `safety.allowWrites` decides whether anything can write at all (refused   `BadUserAccessDenied` when it is off), and the tag's range applies   (`BadOutOfRange`, never clamped);
- a device that is not connected answers `BadNoCommunication`, and one that   takes the write and fails it answers `BadCommunicationError`;
- every attempt, refused or not, is a row in the write audit with the user as   the actor and `opcua` as the source, and a certificate session writes as the   user its certificate is attached to.

Values are in engineering units, as they are read: a tag scaled by 0.1 takes `80.5` and the device gets register 805. The property nodes (engineering units and range) and the history cannot be written.

## Security Key Service

The server is also a Security Key Service for OPC UA PubSub (OPC 10000-14, section 8). A publisher or a subscriber, HotLoop's or anyone's, calls `GetSecurityKeys` on the PublishSubscribe object (`ns=0;i=14443`, method `ns=0;i=15215`) with a SecurityGroupId, a StartingTokenId (0 for the current key) and how many future keys it wants, and gets the policy, the first SecurityTokenId, the keys and the time to the next one. The keys rotate on their lifetime; see [Native drivers](/bg/iot/protocols/#opc-ua-pubsub-uadp) for the groups (`HOTLOOP_UADP_SKS_ENABLED`, on, and `HOTLOOP_UADP_SKS_GROUPS`) and for how a HotLoop publisher and subscriber fetch them.

Who may call it:

- a session on a **Sign and Encrypt** channel, as the specification asks; any other channel   gets `BadSecurityModeInsufficient`;
- a HotLoop user who can sign in over OPC UA (tags.read and values.read) **and** holds   `pubsub.keys`. The admin role holds every permission; any other user is given   `pubsub.keys` in an explicit permission list (`users.manage`). The user's session has   the SecurityKeyServerAccess role, which holds Call and nothing else; the account is an   Observer besides, so it browses and reads what an Observer does;
- for the groups the group's `users` list names, or any group when it names none. A group   that does not exist is answered `BadUserAccessDenied`, the same as one the user may not   have.

This is the one method the server answers. Every call that returns keys is in the system log with the user and the group.

## История

Всеки възел на таг се историзира и носи нивото на достъп HistoryRead. Сървърът отговаря на услугата HistoryRead на OPC UA от собствената история на HotLoop, същите показания, които обслужва `/api/history`, така че клиент от другата страна на OPC UA връзка чете това, което Gateway е запазил, без втора база данни. Потребителят има нужда от същото, което е нужно за четене на стойност (`tags.read` и `values.read`), проверено както при четене на стойност, за потребителя на сесията, а не само веднъж при влизане.

- **Raw** (`ReadRawModifiedDetails`): показанията в прозорец, всяко със собствено качество като състояние и собствена времева марка. Начало преди края чете напред, а начало след края чете назад, най-новите първо. Началото е включено, а краят е изключен (OPC UA 10000-11, раздел 4.6), освен ако клиентът поиска граници, като тогава се добавят показанието в началото или преди него и първото показание извън прозореца в края. `NumValuesPerNode` е колко връща едно извикване за възел; повече от това, или повече от 10 000, идват на страници, всяка с точка за продължение, валидна пет минути и за еднократна употреба (най-много 1 000 се държат едновременно). Прозорец без нищо е `Good_NoData`. Променената история се отхвърля (`BadHistoryOperationUnsupported`): тук нищо никога не се променя и не се изтрива.
- **Processed** (`ReadProcessedDetails`): Average, Minimum, Maximum, Count,   Start, End and Total, over intervals of `ProcessingInterval` from the start   time, by Reading quality (README, "Reading quality"): only good readings   with a finite number count. An interval with none is `Good_NoData` (Count   says 0), and one with readings left out reads `Uncertain_DataSubNormal`, so   the number is never better than what was in it. Another aggregate is refused   for that node (`BadAggregateNotSupported`), a string tag has none, and a   window of more than 10,000 intervals or 500,000 readings is refused   (`BadTooManyOperations`) rather than cut short. Only a forward window with   both ends is answered.
- **At time** (`ReadAtTimeDetails`): какво е имал тагът във всеки момент, тоест последното му показание в този момент или преди него, с поискания момент като времева марка. Никога не интерполира, защото показанието е стойност, която някой е взел; момент преди първото показание на тага е `Bad_NoData`.
- **Събитията** не се обслужват: `BadHistoryOperationUnsupported`. Устройство или друг обект също няма история, а възел на свойство (`EngineeringUnits`, `EURange`) не носи HistoryRead.

Архивът на данни запазва показание, когато то премине мъртвата зона, а не при всяко опитване, така че спокоен таг има малко редове: четете At time или прозорец Processed около последното показание на тага, когато ви трябва това, което е имал, а не само кога се е променил. `HistoryServerCapabilities` казва, че историята може да се чете и че едно извикване връща най-много 10 000 стойности.

## Здраве на машината, за таблото на EmberNet

Диспечерът на задачите на таблото чете процесора, паметта, диска и джитъра в реално време на машината от самата машина: HotLoop ги публикува като устройство, а сървърът обслужва историята им ([История](#история)), така че таблото никога не чете собствената си база данни за тях. Какво е изградено и как се включва:

* **Устройството.** При зададен `HOTLOOP_BOX_HEALTH_NODE` (чартът го задава на името на Kubernetes възела) HotLoop създава устройство, чийто идентификатор е точно това име, с протокол `boxhealth` ([Вградени драйвери](/bg/iot/protocols/#здраве-на-кутията)). Таговете му са `cpu_util_pct`, `mem_util_pct`, `disk_util_pct` (собственият диск на машината), `data_util_pct` (томът, на който HotLoop държи данните си) и, само когато `HOTLOOP_BOX_HEALTH_JITTER_FILE` сочи JSON файла, който пише агент за реално време, `rtos_jitter_core1_us`, `rtos_jitter_core2_us` и `rtos_jitter_core3_us`. Идентификаторите на техните OPC UA възли са в именното пространство `urn:hotloop:ua:gateway` със низов идентификатор `<device id>/<tag>`.
* **Числата на машината.** Чартът монтира корена на хоста в `/host` и неговия `/proc` в `/host/proc`, и двата само за четене, и задава името на възела, **по подразбиране** (`opcuaServer.dashboard.boxHealth.enabled: true`), така че диспечерът на задачите на таблото работи веднага щом HotLoop е инсталиран. Четат се само statfs на `/host` и броячите за процесор и памет и не се добавя никаква привилегия. Клъстер, който налага ограничения профил на Pod Security, отказва hostPath: там задайте `enabled: false` (няма устройство, няма монтирания) или `hostMount: false` (устройството, но дискът и процесорът на машината четат Bad и казват какво да се монтира). Устройството не се нуждае от OPC UA сървъра.
* **Вход, който може да чете и нищо повече.** Чартът създава потребителя `embernet-dashboard-read` с точно `tags.read` и `values.read` (изричен списък с разрешения, никога роля) при първата инсталация и държи генерираната му парола в Secret `<release>-opcua-dashboard` (ключове `username`, `password` и `password-hash`). Надграждането никога не я ротира. Акаунт, който съществува, никога не се променя от рестарт.
* **Сертификатът на таблото.** Таблото създава Secret `<release>-opcua-trust`, по един ключ за сертификат с име `<sha1 thumbprint>.crt`. Чартът го монтира, по избор, в `/etc/hotloop/opcua-trust`, а сървърът държи тези файлове в `trusted/` (`HOTLOOP_OPCUA_SERVER_TRUST_DIR`): при старт и на всеки 30 секунди нов файл се добавя, променен се презаписва, а такъв, който напусне Secret, се премахва отново. Файл, който оператор е сложил в `trusted/`, никога не се пипа и има предимство пред ключ в Secret със същото име.
* **Портът.** Собственият Service на изданието (този, който таблото открива) изброява OPC UA порт 4840, когато сървърът е включен, до собствения Service на OPC UA сървъра.

Сървърът остава какъвто беше: Basic256Sha256 SignAndEncrypt, без анонимни сесии, без доверие към всичко.

## Модел на сигурност

### Транспорт

Защитените канали използват политиките на библиотеката в Sign и SignAndEncrypt. **`Basic256Sha256` се предлага и в двата режима** и това е, което клиентът трябва да избере.

**Политиката за сигурност None е изричен избор** (`HOTLOOP_OPCUA_SERVER_ALLOW_INSECURE`, false по подразбиране), с предупреждение при старт, когато е включена. Когато е изключена, не се обявява None крайна точка и клиент, който все пак отвори None канал, може да прави само откриване: всяка друга услуга се отхвърля. Дори когато е включена, потребителското име и паролата пак пътуват в шифрован токен (политиката на токена е `Basic256Sha256`, никога None), макар всяка стойност, която клиентът чете после, да е незащитена.

**Остарелите политики са изключени по подразбиране.** OPC Foundation обяви за остарели `Basic128Rsa15` (RSA с PKCS#1 v1.5 допълване) и `Basic256` (SHA-1). В по-ранни издания и двете се предлагаха във всеки списък с крайни точки без начин да се махнат. `HOTLOOP_OPCUA_SERVER_ALLOW_DEPRECATED_POLICIES` (в чарта: `opcuaServer.allowDeprecatedPolicies`, `false` по подразбиране) решава:

- **Изключено (по подразбиране, при нови инсталации и надграждания).** Никоя от двете политики не е в крайна точка, за която се казва на клиент, а клиент, който все пак отвори защитен канал с една от тях, се отхвърля при отварянето на канала, преди каквато и да е сесия или вход. Клиентите с `Basic256Sha256`, `Aes128_Sha256_RsaOaep` или `Aes256_Sha256_RsaPss` не са засегнати.
- **Включено.** И двете отново се предлагат в Sign и SignAndEncrypt, за стар клиент, който не говори нищо по-ново, с предупреждение при старт. Включете го само докато този клиент бъде обновен.

Клиент, който е спрял да се свързва след надграждането и използва една от тези две политики, показва, че каналът се отхвърля; задайте настройката или преминете клиента на `Basic256Sha256`.

### Сертификат на сървъра

Ако са зададени `HOTLOOP_OPCUA_SERVER_CERT_FILE` и `_KEY_FILE`, тази RSA двойка се използва както е. В противен случай **при първия старт се генерира и запазва самоподписан сертификат на екземпляра на приложението** в `HOTLOOP_OPCUA_SERVER_PKI_DIR` (`own/cert.pem`, `own/key.pem`, ключ с режим 0600), така че следващият старт представя същия сертификат и на клиент, на когото веднъж е казано да му се довери, не му се казва пак. Докато сертификатът е самоподписан, при всеки старт се записва предупреждение с неговия SHA-1 отпечатък, формата, която показват OPC UA инструментите, за да може операторът да го сравни с това, което показва клиентът.

Сертификатът казва това, което OPC UA клиентите проверяват, нещо, което обикновен TLS сертификат не прави: **URI на приложението** (`HOTLOOP_OPCUA_SERVER_APPLICATION_URI`, по подразбиране `urn:hotloop:gateway`, плюс `:<siteId>`, когато е настроен такъв) в алтернативните имена на субекта от тип URI, имената на хостове и адресите, които клиентите използват (хостът на крайната точка, `HOTLOOP_OPCUA_SERVER_CERT_HOSTS`, `localhost`, loopback, името на хоста на тази машина) като DNS и IP SAN, и използванията на ключа, които Част 6 изброява за екземпляр на приложение. RSA-2048, пет години.

Запазен сертификат се заменя, с предупреждение, че клиентите трябва да се доверят на новия, само ако вече не може да си върши работата: остават му по-малко от 30 дни, URI на приложението вече не съвпада с конфигурацията, настроен хост, който не покрива, или ключ, който не може да се прочете.

**Името на хоста на машината не е настроен хост.** То влиза в нов сертификат, но запазеният сертификат се запазва, когато името на хоста се промени. В контейнер името на хоста е идентификаторът на контейнера, а в Kubernetes е името на пода, така че се променя при всяко ново внедряване. Докато това не беше поправено, то се броеше и всяко надграждане на Gateway в контейнер създаваше нов сертификат: Ignition, на който беше казано да се довери на стария, отхвърляше сървъра с `Bad_SecurityChecksFailed`, докато някой не му се довереше отново, на всеки клиент, след всяко внедряване. Клиентите стигат до сървъра чрез `HOTLOOP_OPCUA_SERVER_ENDPOINT_HOST` и `_CERT_HOSTS`; задайте ги и сертификатът живее, докато наближи изтичането му. (Gateway без зададен хост на крайната точка използва името на хоста на машината като хост на крайната точка и то се брои, защото това е, което се казва на клиентите. Още една причина да го зададете.)

**Ключът може да е неизползваем и сървърът го отхвърля.** Около един от двадесет RSA ключа не може да носи шифрован OPC UA вход и всеки шифрован вход срещу този ключ тогава се проваля, всеки път, а клиентът вижда само „защитеният канал е затворен“. Анонимните и нешифрованите сесии не са засегнати, и точно това улеснява грешната диагноза. Генериран ключ се тегли наново, докато не е от тях; ключ, предоставен от оператор, който е такъв, се отхвърля при старт с грешка, която казва защо.

### Сертификати на приложенията на клиентите

OPC UA удостоверява приложението, както и потребителя. Сървърът държи списък на доверие в `<PKI_DIR>/trusted/`: клиент, чийто сертификат не е там, се отхвърля на защитения канал, а сертификатът му се записва в `<PKI_DIR>/rejected/`. **За да одобрите клиент, преместете сертификата му от `rejected/` в `trusted/`**, без рестарт; директорията се чете при всяко свързване. `<PKI_DIR>/issuers/` и `<PKI_DIR>/crl` се предават за клиентски сертификати, издадени от CA.

`HOTLOOP_OPCUA_SERVER_TRUST_ALL_CLIENT_CERTS` (false по подразбиране, с предупреждение при старт) прескача тази стъпка. Премахва само удостоверяването на приложението: потребителят все пак трябва да се удостоверява с потребителско име и парола на HotLoop.

### Кой може да влиза

**Потребителско име и парола, спрямо собствените потребители на HotLoop.** Има една база с потребители, а не второ хранилище за идентификационни данни: удостоверителят търси потребителя със същия `store.User`, който използва HTTP входът, сравнява със същите bcrypt хешове (`auth.CheckPassword`), нормализира потребителското име по същия начин (малки букви, без интервали в краищата), изпълнява едно bcrypt сравнение независимо дали потребителят съществува, за да не издава времето за отговор кои имена са истински, и отхвърля забранен акаунт. Непознат потребител, грешна парола, забранен потребител и потребител без разрешението получават всички един и същ отговор, `BadUserAccessDenied`.

**Потребител може да чете тагове само ако ролята му дава `tags.read` и `values.read`**, същата двойка, с която HTTP API защитава `/api/tags` и `/api/values`, определена чрез същите `auth.Permissions` и `auth.Allows`, така че вградена роля и изричен списък с разрешения се държат точно както там. И двете се изискват, защото OPC UA клиент разглежда списъка с тагове и чете стойности през една връзка, а потребител само с едното иначе би получил другото безплатно. Всяка вградена роля с `values.read` има и `tags.read`; това има значение само за потребител с изричен списък с разрешения.

**Разрешенията се проверяват при употреба, а не само при вход.** Библиотеката пита за ролите на сесията при всяко разглеждане, четене и проба от абонамент; те се отговарят от краткотраен кеш (10 s) на базата с потребители. Потребител, който е забранен, изтрит или е загубил разрешения, губи достъп на жива сесия в рамките на този интервал, а наблюдаваните му елементи стават Bad, вместо когато клиентът му се свърже следващия път. Търсене, което се провали, се брои за „не“.

**Anonymous sessions are off** (`HOTLOOP_OPCUA_SERVER_ALLOW_ANONYMOUS`) and no anonymous token is offered unless opted into, with a startup warning. X.509 user identity tokens are on, and are offered unless `HOTLOOP_OPCUA_SERVER_ALLOW_X509` is set to `false` (see [X.509 user certificates](#x509-user-certificates)). If HotLoop's own authentication is off (`HOTLOOP_AUTH_INSECURE`) there are no users to log in as, and the server refuses to start unless anonymous access is opted into.

Успешният вход се записва в системния дневник както HTTP входът. Неуспешните входове се записват само в дневника на процеса, с причината, за да не може неудостоверен извикващ да запълни одитната следа. Най-много четири проверки на парола се изпълняват едновременно, тъй като всяка е умишлено бавно bcrypt сравнение, а OPC UA няма еквивалент на ограничителя на честотата пред HTTP; освен това няма заключване или ограничение на честотата, както при HTTP входа.

Библиотеката държи декриптираната самоличност на потребителя, включително паролата, в обекта на сесията, докато сесията живее. Тя е само в паметта и никога не се записва, но дъмп на паметта на работещ Gateway би съдържал паролите на потребителите, свързани в момента.

**Влизат пароли с каквато и да е дължина, която HotLoop приема, до 72 байта (границата на bcrypt).** В по-ранни издания парола от 65 до 72 байта можеше да влезе в уеб интерфейса, а тук не (`BadIdentityTokenRejected`). Дължината броеше паролата плюс 32-байтовия nonce на сървъра, така че паролата свършваше на 64 байта. Нищо в RSA или в спецификацията не го изисква: токенът се шифрова на толкова блока, колкото му трябват, а декодерът вече чете всички. Проверката сега е дължината да е поне 32 и да не е повече от байтовете, които действително са декриптирани, което е това, което проверката трябваше да гарантира, тъй като определя размера на буфера, създаван после. Дължина, която твърди повече, отколкото е пристигнало, все още се отхвърля, така че клиент не може да накара сървъра да заделя това, което не е изпратил. Оригиналният клон `main` (проверен 2026-11-16) все още има ограничението; промяната е предложена там като pull request от HotLoop-io/opcua.

**RsaEncryptedSecret, the format OPC UA asks for over 64 bytes.** OPC 10000-4 7.40.4 says a client encrypts a password longer than 64 bytes on an RSA security policy as an RsaEncryptedSecret (7.40.2.4), not in the legacy format. The OPC Foundation's own client does exactly that, and so does HotLoop's OPC UA client now. The server reads both. It looks at the start of the token first: an RsaEncryptedSecret is checked for its security policy, its certificate, its signing time, its signature, its padding and the session's nonce, and gives up the password only when all of them hold; anything else goes to the legacy decoder, so a client that sends the legacy format over 64 bytes still signs in. Every RSA policy is covered, `Basic256Sha256`, `Aes128_Sha256_RsaOaep` and `Aes256_Sha256_RsaPss`, and `Basic128Rsa15` and `Basic256` when they are switched on. It is proved against the OPC Foundation's Reference Server and ConsoleReferenceClient (UA-.NETStandard 2.0.2) in both directions, with a user whose password is 10, 64, 65, 72, 100 and 200 bytes.

### X.509 user certificates

A client can sign in with a certificate instead of a password. On by default (`HOTLOOP_OPCUA_SERVER_ALLOW_X509`, chart `opcuaServer.allowX509`): the server offers the Certificate user token on its secured endpoints and says so at start. Set it to `false` and no endpoint offers one and a certificate login is refused.

**How a certificate maps to a user.** An admin attaches the certificate to a HotLoop user: Settings, OPC UA certificates, Attach a certificate (or the API, `POST /api/users/{username}/certificates`, or the `add_user_certificate` MCP tool). The registry keeps the public certificate, its SHA-256 thumbprint, who attached it and when, whether it is revoked, and when it last signed in. A client that presents it and proves it holds the private key signs in **as that user**. Nothing else is configured and nothing about the certificate itself is trusted: the common name is not looked at, there is no CA to operate, and a certificate nobody attached does nothing.

**Доказателство за ключа.** Библиотеката проверява подписа на токена върху сертификата на сървъра и nonce на сесията, които може да направи само притежателят на частния ключ; сертификат, представен с подпис от друг ключ, се отхвърля.

**Proof of the key.** The library checks the token's signature over the server certificate and the session nonce, which only the holder of the private key can make; a certificate presented with a signature from another key is refused.

**What it may do.** Exactly what the user may do. The sign-in needs the user to be enabled and to hold `tags.read` and `values.read`, the same pair as a password login, and the session is checked every 10 seconds like one: a user who is disabled or loses the permission loses a live certificate session within that interval. It writes like a password session does: as the user, and only where that user holds `values.write` (see [Writing a tag](#writing-a-tag)).

**Refused, with a reason in the log.** A certificate that is not registered, is revoked, has expired, is not valid yet, or whose user is gone, disabled or without the permission gets `BadUserAccessDenied`, the same answer for all of them, so a client learns nothing about which. The reason goes to the process log and the audit trail.

**Revoking.** Revoke it on the same screen (or `POST .../{thumbprint}/revoke`). It stops signing in at once and a session open with it ends within 10 seconds. A revoked certificate stays listed, with who revoked it and when, so a refused login reads "revoked" and not "unknown"; delete it to forget it. Backups carry the registry, revocations included.

**Audit.** Every certificate sign-in is a logbook entry (category auth) naming the user, the certificate's thumbprint and subject, and the client application. Every refusal is one too, with the reason. A client retrying the same refusal writes one entry a minute for that certificate and reason, not one a try; every refusal is still in the process log. Attaching, revoking and deleting a certificate are entries with who did it. The private key is never in any of them, and HotLoop never has one: only public certificates are sent or stored.

**Not the application trust list.** A client application certificate in `<PKI_DIR>/trusted/` lets the client open a secure channel; it is not a login. A user certificate is a different object: a person's, attached to a user. One certificate can serve as both on the client side, but the server treats them as two acts.

**HotLoop's own client** signs in this way too: see `userCertificate` and `userPrivateKey` in [Native drivers](/bg/iot/protocols/#opc-ua).

### Диагностиката на сървъра е премахната

Диагностичните възли на библиотеката за всяка сесия биха позволили на всеки влязъл потребител да разглежда потребителското име и адреса на клиента на всички други сесии, затова са изключени, а обектът `Server/ServerDiagnostics` е премахнат от адресното пространство (библиотеката освен това записва броячите си без заключване).

## Промени в адресното пространство по време на работа

Устройства и тагове се добавят, редактират и премахват, докато Gateway работи, и адресното пространство ги следва без рестарт. **Механизъм: обратно извикване на runtime-а плюс таймер като предпазна мрежа.**

- `runtime.Manager.OnReload` се обажда след всеки успешен `Reload`. Всяка промяна на устройство или таг, която прави API, свършва с `Reload`, така че промяна, направена от интерфейса или API, се публикува за мигове. Обратното извикване само сигнализира горутина за съгласуване; то никога не върши работата само, така че бавно съгласуване не може да блокира API заявката, която го е задействала.
- Периодично съгласуване (`HOTLOOP_OPCUA_SERVER_RECONCILE_INTERVAL`, 30 s по подразбиране) хваща всичко, което променя конфигурацията без `Reload`.

И двете изпълняват едно и също идемпотентно сравнение спрямо разрешените устройства и тагове в базата данни. То пипа само това, което се различава: редактиран таг се заменя, премахнат се изтрива, а всичко останало, включително наблюдаваните елементи, които клиентите държат върху него, остава точно както е било. Възлите на ново устройство влизат в пространството с едно извикване, така че клиент, който разглежда по средата на съгласуване, вижда устройство с всичките му тагове или никакво.

Предпочетено е обратното извикване пред самото опитване, защото runtime-ът вече има чистия сигнал (`Reload`) и той прави промяната видима за милисекунди, вместо до цял интервал; таймерът остава, защото адресното пространство не бива да зависи от това дали всеки бъдещ автор на конфигурация ще се сети да презареди.

## Свързване на клиент

Крайната точка е `opc.tcp://<HOTLOOP_OPCUA_SERVER_ENDPOINT_HOST>:<port>`. В клъстер чартът задава по подразбиране за хост DNS името на Service на изданието; извън клъстер го задайте на името или адреса, които клиентите наистина ще използват (адрес на LoadBalancer, DNS запис): обявява се във всеки URL на крайна точка и се записва в генерирания сертификат. То **не** е мястото, където сървърът се свързва: библиотеката слуша на всички интерфейси и взема само порт.

С UaExpert или друг клиент:

1. Добавете сървъра с този URL и изберете `Basic256Sha256` / `Sign & Encrypt`.
2. Изберете *Username* и влезте с потребител на HotLoop, който има `tags.read` и `values.read`; или, при включен `HOTLOOP_OPCUA_SERVER_ALLOW_X509`, изберете *Certificate* и посочете потребителския сертификат и ключа, които администратор е прикачил към потребител.
3. Първото свързване се отхвърля, защото сървърът още не се доверява на сертификата на клиента. Намерете го в `<PKI_DIR>/rejected/` (на PKI тома в клъстер), преместете го в `trusted/` и се свържете отново.
4. Първия път клиентът пита дали да се довери на сертификата на сървъра; сравнете отпечатъка с този в дневника при старт.
5. Разгледайте *Objects* → устройството → неговите тагове и влачете тагове в изгледа за достъп до данни; те се абонират.

## Ignition 8.3 като клиент

**Проверено на 2026-09-27 с Ignition 8.3.9**, текущото стабилно издание, в собствения контейнерен образ на Inductive Automation (`inductiveautomation/ignition:8.3.9`, стандартно издание в пробен период), срещу HotLoop Gateway, чието демо устройство `extruder-1` се захранва от симулатор. Какво беше показано, от край до край:

- OPC UA връзка на Ignition към `opc.tcp://<gateway>:4840` с `Basic256Sha256` и `SignAndEncrypt`, влязла като **viewer** на HotLoop;
- доверието между сертификатите в двете посоки, както по-долу;
- OPC тагове в доставчика `[default]` на Ignition, сочещи към възли на HotLoop, четени с качество Good и променящи се, докато симулаторът се движи. Всяка стойност, която Ignition показа, беше такава, която `/api/values` на HotLoop бе държал: същият double минава по жицата непроменен, така че се сравняват за равенство, а не за близост. Текстов таг, деклариран като `string` в HotLoop, прочете „RUNNING“ в String таг на Ignition;
- запис от Ignition, отхвърлен: Ignition изпрати записа, HotLoop отговори `Bad_NotWritable` (прочетено по жицата през канал само със Sign, където отговорът е подписан, но не шифрован), а стойността на HotLoop не се помръдна;
- всяка политика и режим на сигурност, които Ignition предлага, по-долу.

### Настройване

От страна на HotLoop, преди Ignition:

1. Включете сървъра и задайте `HOTLOOP_OPCUA_SERVER_ENDPOINT_HOST` на името, с което Ignition стига до Gateway. Това име е във всеки URL на крайна точка, който сървърът обявява, и в сертификата му.
2. Create a HotLoop user for Ignition with the **viewer** role (an admin does it    with `POST /api/users`; see [Authentication and users](/bg/iot/authentication/)). Any role with `tags.read` and    `values.read` signs in. Give it `values.write` as well (the operator role has    it) and Ignition can write the tags marked writable.

В Ignition Gateway (уеб интерфейсът на порт 8088):

3. На страницата **OPC Connections** под Connections (`/app/connections/opc-client-connections`) създайте **OPC UA** връзка. URL на крайната точка `opc.tcp://<gateway>:4840`; изберете крайната точка `Basic256Sha256` / `SignAndEncrypt`; удостоверяване **Username**, с потребителя и паролата на HotLoop. Връзката веднага става Faulted, което се очаква: стъпка 4.
4. **Одобрете Ignition в HotLoop.** Клиентският сертификат на Ignition вече е в `<PKI_DIR>/rejected/` на Gateway (`/data/opcua-pki/rejected` в контейнера и чарта), наименуван по SHA-1 отпечатъка си, `<thumbprint>.crt`. Сравнете отпечатъка със собствения OPC UA клиентски сертификат на Ignition, показан на страницата с OPC сертификати (`/app/connections/opc/security/certificates`). След това преместете файла в `trusted/`. Без рестарт от никоя страна. HotLoop не записва отказа; файлът е единственият знак.
5. **Одобрете HotLoop в Ignition.** Връзката сега се проваля в другата посока: състоянието казва `Bad_SecurityChecksFailed ... unable to find valid certification path`. Сертификатът на HotLoop е в отхвърлените **клиентски** сертификати на Ignition, на същата страница. Проверете отпечатъка му спрямо този, който HotLoop записва при старт (`generated a self-signed OPC UA application certificate ... thumbprint=`), и му се доверете. Без рестарт; връзката се вдига за секунди.
6. **Тагове.** Създайте OPC тагове с връзката като OPC сървър и пътища на елементи във формата на URI на именното пространство, която Ignition приема както е:

   ```
   nsu=urn:hotloop:ua:gateway;s=extruder-1/Emberburn_Temperature
   ```

   Декларирайте всеки като това, което HotLoop публикува (вижте [Типове данни](#типове-данни)): Float8 за float, Boolean, String, Int2 за `int16`, Int4 за `uint16` или `int32`, Int8 за по-широките цели числа. Те се абонират с честотата на групата тагове, а HotLoop повишава по-бърза честота на дискретизация до интервала на опитване на устройството.

Същото, като файлове или чрез REST API:

- Връзката е ресурсът `data/config/resources/core/ignition/opc-connection/<name>/config.json`, с тип на профила `com.inductiveautomation.OpcUaServerType`, или `POST /data/api/v1/resources/ignition/opc-connection`. Две неща в нея не са очевидни. Паролата е вградена тайна, JWE, което `POST /data/api/v1/encryption/encrypt` прави от обикновения текст; обикновен низ не се приема. А блокът `security` се нуждае от псевдонима на клиентското хранилище за ключове на gateway и неговата парола: ако го пропуснете, връзката се проваля с NullPointerException, а с празен псевдоним се проваля с `Unable to retrieve KeyPair for alias 'client'`. Копирайте блока от стандартната loopback връзка `Ignition OPC UA Server`, която носи и двете.
- Сертификатите са в `data/config/local/com.inductiveautomation.opcua/client/security/pki/` (`rejected/certs`, `trusted/certs`), или чрез `GET /data/opc-ua/api/v1/client/pki/certificates/rejected` и `POST .../trusted/<sha1>` през API. **Ignition не именува файловете по отпечатъка**; полето `signature` на API е SHA-1 отпечатъкът и съвпада с това, което HotLoop записва.
- Таговете се внасят с `POST /data/api/v1/tags/import?provider=default&type=json`.
- Всяко API извикване се нуждае от API ключ (страницата API Keys, `/app/platform/security/api-keys`), а ключ минава само ако едно от нивата му на сигурност е в разрешенията за четене или запис на gateway (ресурсът `security-properties`).

### Какво да очаквате

- **`Bad_SecurityChecksFailed` означава две различни неща.** Ignition показва същото състояние, когато HotLoop отхвърля сертификата на Ignition (стъпка 4; съобщението няма причина) и когато Ignition отхвърля този на HotLoop (стъпка 5; съобщението казва *unable to find valid certification path*). Първо погледнете `rejected/` на HotLoop.
- **Ново внедряване на HotLoop запазва сертификата си.** До 4.15.3 не го запазваше: сертификатът трябваше да покрива името на хоста на контейнера, което се променя всеки път, когато контейнерът се създава наново, така че всяко надграждане създаваше нов сертификат и Ignition отхвърляше сървъра, докато някой не му се довереше отново. Вижте [Сертификат на сървъра](#сертификат-на-сървъра). Сертификатът все пак се променя, ако PKI томът бъде загубен.
- **Текстов таг, деклариран като числов, чете `Bad_TypeMismatch`.** HotLoop публикува таг като типа, с който е деклариран, а таг `float`, който държи „RUNNING“, не може да бъде Double. Таговете, създадени от Discover tags до 4.15.3, бяха всички декларирани като `float`; вижте [Вградени драйвери](/bg/iot/protocols/#opc-ua). Декларирайте ги като `string`.
- **Записите се отхвърлят и Ignition замъглява причината.** HotLoop отговаря `Bad_NotWritable`. Собственият OPC UA сървър на Ignition, помолен да запише същия таг, предава само общо `Bad` (0x80000000). Стойността на тага в Ignition не се променя.
- **Остарелите политики работят само когато са включени.** Ignition предлага `Basic128Rsa15` и `Basic256`. Изберете във връзката `Basic256Sha256` или една от политиките `Aes`.
- **Пробният период.** Gateway 8.3 без лиценз работи два часа и после спира да изпълнява, докато пробният период не бъде нулиран в уеб интерфейса на Gateway. Таговете остаряват, когато изтече; това е Ignition, а не връзката.

### Матрица на политиките

Всеки ред е нова сесия с тази политика и този режим, четяща живи стойности. Двата остарели реда са измерени с включен `HOTLOOP_OPCUA_SERVER_ALLOW_DEPRECATED_POLICIES`; при изключен, както е по подразбиране, тези две политики не се предлагат и канал, който поиска една от тях, се отхвърля:

| Политика | SignAndEncrypt | Sign |
|---|---|---|
| `Basic256Sha256` | работи | работи |
| `Aes128_Sha256_RsaOaep` | работи | работи |
| `Aes256_Sha256_RsaPss` | работи | работи |
| `Basic256` (остаряла) | работи | работи |
| `Basic128Rsa15` (остаряла) | работи | работи |

`None` не се предлага, освен ако не е зададен `HOTLOOP_OPCUA_SERVER_ALLOW_INSECURE`, и не е опитвана.

## Switching it off and on

An admin turns it off or back on from Settings, Built-in services, or with MCP's `save_settings` (`ui.opcuaServerEnabled`, true or false). Off closes the port at once and disconnects every client, and a client that tries is refused; on opens it again and it serves the live tags, with no restart. The choice is kept in the database, wins over `HOTLOOP_OPCUA_SERVER_ENABLED`, and stays through a restart and an upgrade; the variable is only the default for an install that has never chosen. The entry shows whether it is running, and when it is on and not running, why (its port is taken, or HotLoop sign-in is off and there are no users to log in as). Every change is on the record in the system log with who made it.

## Конфигурация

| Променлива | По подразбиране | <span class="sr-only">Подробности</span> |
|---|---|---|
| `HOTLOOP_OPCUA_SERVER_ENABLED` | `true` | Включен в изпълнимия файл и в чарта; `false` изключва сървъра |
| `HOTLOOP_OPCUA_SERVER_PORT` | `4840` | TCP порт, на всички интерфейси |
| `HOTLOOP_OPCUA_SERVER_ENDPOINT_HOST` | името на хоста на тази машина | Към какво се казва на клиентите да се свързват; записва се и в генериран сертификат. **Задайте го.** |
| `HOTLOOP_OPCUA_SERVER_APPLICATION_URI` | `urn:hotloop:gateway[:<siteId>]` | Трябва да остава стабилен между рестартиранията; трябва да е URI |
| `HOTLOOP_OPCUA_SERVER_PKI_DIR` | `/data/opcua-pki` | Сертификат, ключ, `trusted/`, `rejected/`. Подкрепете го с том |
| `HOTLOOP_OPCUA_SERVER_CERT_FILE` / `_KEY_FILE` | n/a | Използва тази RSA двойка вместо да генерира; задайте и двете или никое |
| `HOTLOOP_OPCUA_SERVER_CERT_HOSTS` | n/a | Допълнителни DNS имена / IP за генериран сертификат |
| `HOTLOOP_OPCUA_SERVER_ALLOW_INSECURE` | `false` | Предлага политиката за сигурност None. Предупреждение при старт |
| `HOTLOOP_OPCUA_SERVER_ALLOW_ANONYMOUS` | `false` | Приема сесии без самоличност. Предупреждение при старт |
| `HOTLOOP_OPCUA_SERVER_TRUST_ALL_CLIENT_CERTS` | `false` | Прескача одобрението на клиентските сертификати. Предупреждение при старт |
| `HOTLOOP_OPCUA_SERVER_ALLOW_X509` | `true` | Offer the Certificate user token: a client signs in with a certificate attached to a user ([X.509 user certificates](#x509-user-certificates)). Noted at startup |
| `HOTLOOP_OPCUA_SERVER_ALLOW_DEPRECATED_POLICIES` | `false` | Предлага остарелите политики `Basic128Rsa15` и `Basic256` за стар клиент ([Транспорт](#транспорт)). Предупреждение при старт |
| `HOTLOOP_OPCUA_SERVER_MAX_SESSIONS` | `20` | 0 = без ограничение |
| `HOTLOOP_OPCUA_SERVER_MAX_SUBSCRIPTIONS` | `200` | 0 = без ограничение |
| `HOTLOOP_OPCUA_SERVER_RECONCILE_INTERVAL` | `30s` | Периодът на съгласуването като предпазна мрежа |

Сървърът не се стартира в режим `--mcp-stdio`: там агент стартира този двоичен файл като помощник и да се състезава втори процес с истинския Gateway за порт 4840 не бива да е възможно.

### Helm

`opcuaServer.*` в `charts/hotloop/values.yaml`. Включването му добавя Service (`<release>-opcua`, по подразбиране ClusterIP; LoadBalancer или NodePort е нарочен избор за клиент извън клъстера), PVC за PKI директорията (`opcuaServer.persistence`; загубата му означава, че всеки клиент трябва да се довери на нов сертификат), порта на контейнера и, за да не оставят `networkPolicy.enabled` и `opcuaServer.enabled` заедно тихо слушащ сървър, до който нищо не стига, порта в правилото за ingress на NetworkPolicy по подразбиране. Собствена `networkPolicy.ingress` заменя това правило, както при брокера, и тогава трябва сама да изброи порта. `opcuaServer.tls.existingSecret` предоставя Secret от тип `kubernetes.io/tls` вместо генериран сертификат.

## Срещу какво е работил

HotLoop е изпълняван с истинско оборудване и истински сървъри, и на реален хардуер на 2026-11-17.
