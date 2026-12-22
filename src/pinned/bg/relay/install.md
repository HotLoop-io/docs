---
title: "Инсталиране на Relay с Helm или Quadlet"
description: "Пуснете HotLoop Relay на клъстер с Helm или на евтин бокс или индустриален компютър като systemd услуга с Podman Quadlet. Unit файловете, изцяло."
sidebar:
  label: "Инсталиране"
---

## Надграждане на вече инсталиран Edge Relay

Edge Relay вече е HotLoop Relay. Инсталация, която вече работи, продължава да работи. Образът `ghcr.io/hotloop-io/hotloop-edge-relay` е същият образ, включително `:stable`. Надградете съществуващо Helm издание с чарта `hotloop-edge-relay`, за да остане селекторът на пода същият. Нова инсталация използва `hotloop-relay`. `/edge-relay` е същият двоичен файл като `/relay`, а `HOTLOOP_EDGE_RELAY_*` се чете, когато съответната променлива `HOTLOOP_RELAY_*` не е зададена. Quadlet файлът `edge-relay.container` продължава да инсталира `edge-relay.service`. Не го инсталирайте до `relay.container`. Темата за конфигурация `hotloop/edge-relay-config/<group>/<node>` не се променя.

Два поддържани начина, и двата с контейнери, и двата стартират при зареждане и се рестартират, когато умрат: Helm chart на клъстер и Podman Quadlet unit на машина, която не е в такъв. Голо `podman run` от SSH сесия не е нито един от тях. Така една edge машина тихомълком спира да препраща първия път, когато някой излезе и контейнерът си отива с него, и никой не забелязва, докато историкът не получи дупка. Няма и път с Docker.

По какъв начин и да вървите, релето се нуждае от две неща: брокер, към който да публикува, и Sparkplug id на група. Образът се изтегля без вход.

:::note[Ако идвате от 4.17.0 или 4.16.0]
От 4.17.0 надграждайте chart-а с `--reset-then-reuse-values`, а потребителите на Quadlet вземат новия `relay.container`, който следва `:stable` вместо да фиксира 4.17.0. [Надграждане от 4.17.0](/bg/gateway/upgrading/#relay-и-quadlet) съдържа частта за релето. Релето от 4.16.0 не можеше да приеме изпратен файл с устройства при нито една от двете инсталации по-долу: изпращането умираше на монтиране само за четене, докато Gateway казваше `config pushed`, а `persistence.enabled=false` дори не стартираше. 4.17.0 поправи и двете, а [Надграждане от 4.16.0](/bg/gateway/upgrading/#relay) съдържа тази част, включително остарялото изпращане, което брокерът може да върне при първо стартиране.
:::

## Файлът с устройства

И двата начина четат един и същ документ: устройствата, които да се четат, и таговете, които да се четат от тях.

```json
{
  "devices": [
    {
      "id": "press-01",
      "name": "Press 1",
      "protocol": "opcua",
      "address": "opc.tcp://press-01.local:4840",
      "enabled": true,
      "pollIntervalMs": 1000
    }
  ],
  "tags": [
    {
      "deviceId": "press-01",
      "name": "Zone1_Temp",
      "address": "ns=2;s=Zone1.Temp",
      "dataType": "float",
      "enabled": true
    }
  ]
}
```

Това са същите форми на устройство и таг, които приема API на Gateway, проверени със същите правила: устройството има нужда от протокол, който HotLoop познава, а тагът има нужда от устройство, което съществува. Освен това релето отхвърля id на устройство, обявено два пъти, и таг, сочещ към устройство, което никога не е обявено, двете грешки, които прави ръчно редактиран файл и които база данни би хванала вместо вас.

Локалният файл се чете при стартиране и отново, когато изпращане бъде изчистено. Променете го, рестартирайте релето. Не се наблюдава. Файлът с устройства, изпратен от Gateway, е този, който се прилага на живо, и той има предимство пред този, докато съществува.

Файлът може да носи и списък `discovery` от MQTT брокери, които релето слуша за устройства, които се обявяват само, само за четене. [Справочникът](/bg/relay/reference/) описва формата.

Блокът `config` на устройство може да съдържа идентификационни данни, като `username` и `password` за OPC UA. Те стоят във файла в чист вид, а релето няма API, зад което да ги скрие, затова има значение къде е файлът. И двата пътя по-долу го покриват.

## Helm

```bash
helm repo add hotloop https://hotloop.io/hotloop
helm repo update
helm install press-line-3 hotloop/hotloop-relay \
  --version {{hotloop}} --namespace hotloop --create-namespace \
  --set edgePublish.broker=tcp://gateway.plant.local:1883 \
  --set edgePublish.group=Plant1 \
  --set edgePublish.node=press-line-3 \
  -f devices.yaml
```

`edgePublish.broker` и `edgePublish.group` са задължителни и chart-ът отказва да се изобрази без тях. Задайте и `edgePublish.node`. Ако остане празен, това е hostname на пода, а подът на Deployment получава ново име при всяка замяна. След следващото източване на възела флотата на Gateway и всеки Sparkplug хост нагоре по веригата виждат съвсем нов edge възел, а регистрираният от вас се показва като офлайн.

Парола на брокера: сложете я в `edgePublish.password` или назовете Secret с ключ `password` в `edgePublish.existingSecret`. Включете `edgePublish.tls`, ако брокерът говори TLS.

`devices.yaml` носи същите два списъка като файла с устройства, под `devices:` и `tags:`:

```yaml
devices:
  - id: press-01
    name: Press 1
    protocol: opcua
    address: "opc.tcp://press-01.local:4840"
    enabled: true
    pollIntervalMs: 1000
tags:
  - deviceId: press-01
    name: Zone1_Temp
    address: "ns=2;s=Zone1.Temp"
    dataType: float
    enabled: true
```

Те попадат в ConfigMap и в записа на Helm release, и всеки, който може да чете ConfigMap в namespace-а, може да ги прочете. Ако устройство носи парола, сложете целия файл с устройства в Secret под ключа `devices.json` и назовете него вместо това. Secret се монтира на мястото на ConfigMap, а `devices` и `tags` се игнорират:

```bash
kubectl -n hotloop create secret generic press-devices --from-file=devices.json
helm upgrade press-line-3 hotloop/hotloop-relay --version {{hotloop}} \
  --reset-then-reuse-values --set devicesSecret=press-devices
```

`--reset-then-reuse-values`, не `--reuse-values`. Обикновеният възпроизвежда стойностите, които release-ът вече има, и пропуска всяка стойност по подразбиране, добавена от по-нов chart. Пуснете го на реле, инсталирано в 4.16.0, и то губи `pushedDevicesFile`, така че изпращането пак умира на монтирането само за четене, и нищо не се проваля, за да ви предупреди.

Бележките за инсталацията тогава ще предупредят, че няма конфигурирани устройства. Те броят списъка `devices` на chart-а, който оставихте празен. Проверете `/status` вместо това:

```bash
kubectl -n hotloop logs deploy/press-line-3
kubectl -n hotloop port-forward svc/press-line-3 8081:8081
curl localhost:8081/status
```

### Опашката за препращане и нейният том

Опашката за препращане живее на собствен PVC, по подразбиране 256Mi (`persistence.size`), така че буферираните показания оцеляват при преместване на пода. Същият том държи клиентския сертификат за OPC UA и неговото хранилище за доверие в `/data/opcua-client-pki`, така че защитен сървър да се довери на релето веднъж, а не след всеки рестарт.

`edgePublish.queueMaxBytes` е 64 MiB по подразбиране (`67108864`), като преди беше `0`, без ограничение. Над тавана най-старите показания се изхвърлят и се броят. Това са около 248 000 показания, около две минути при 2000 показания в секунда, така че го оразмерете по собствената си скорост, около 240 байта на показание с къси имена на тагове (измерено на същата опашка в Edge 4.21.1), и го дръжте спокойно под `persistence.size`. Задайте го на `0` и пак е без ограничение: достатъчно дълъг срив на брокера тогава пълни тома вместо да изхвърля старите показания, пълен том е втори срив върху първия, а бележките за инсталацията го казват. Реле, надградено с `--reuse-values`, запазва каквото е имало.

`persistence.enabled=false` стартира от 4.17.0 (в 4.16.0 убиваше релето при стартиране), с emptyDir на `/data`, ограничен до `persistence.size`. Знайте какво струва това, преди да го изберете: всеки път, когато подът се замени (източване на възел, изселване, `kubectl delete pod`, `helm upgrade`, който го прекарва), той губи опашката за препращане и всяко буферирано в нея показание, всеки изпратен файл с устройства (релето тихомълком се връща към `devices` на chart-а) и клиентския сертификат за OPC UA, така че всеки защитен сървър трябва отново да се довери на релето. Бележките за инсталацията отпечатват това предупреждение. Добре за изпробване. За реле, чиито показания имат значение, запазете PVC.

Изпратеният файл с устройства живее на същия том, в `/data/pushed-devices.json` (`pushedDevicesFile` в стойностите на chart-а), и има предимство пред `devices` на chart-а, докато съществува, през рестарти, повторно планиране и `helm upgrade`, който променя `devices`. Релето записва от кой файл е стартирало. За да се върнете към списъка на chart-а, изчистете изпращането с `DELETE /api/fleet/{id}/config` на Gateway, докато релето е свързано, и то преминава към списъка на chart-а веднага. Изпращането се прилага и на живо, без рестарт.

## Quadlet

За Pi или индустриален компютър извън всеки клъстер. Quadlet превръща контейнера в истинска systemd услуга: стартира при зареждане без никой да е влязъл, рестартира се, когато умре, и пише в журнала. Този unit е пускан на Podman 4.9.3, а ключовете му са проверени с бинарния файл `quadlet` на Podman 5.8.6. Raspberry Pi OS Bookworm носи 4.3, който няма Quadlet изобщо, затова ползвайте Trixie или по-нов.

Unit-ът и неговият том за данни са в `deploy/quadlet/` в хранилището на HotLoop, до `devices.example.json`. Първо направете директориите:

```bash
sudo mkdir -p /etc/containers/systemd /etc/relay
```

Запазете това като `/etc/containers/systemd/relay.container` и променете брокера, групата и възела за тази машина:

```ini
[Unit]
Description=HotLoop Relay
Documentation=https://docs.hotloop.io/relay/reference/
After=network-online.target
Wants=network-online.target

[Container]
# Every box tracks :stable, so this line never needs editing.
Image=ghcr.io/hotloop-io/hotloop-relay:stable
AutoUpdate=registry
ContainerName=relay

# The image has no shell or curl, so the binary asks itself. A JSON array,
# not a string, because a string runs through /bin/sh -c and there isn't one.
HealthCmd=["/relay", "--healthcheck"]
HealthInterval=10s
HealthRetries=3
HealthStartPeriod=20s
Notify=healthy
# Podman 4.9 reads Notify=healthy as plain true. Without this line a broken
# release is not rolled back there.
PodmanArgs=--sdnotify=healthy

# The image digest, written by the ExecStartPre below, for the Gateway's fleet list.
EnvironmentFile=/run/relay/relay.env

Environment=HOTLOOP_EDGE_PUBLISH_BROKER=tcp://gateway.example.local:1883
Environment=HOTLOOP_EDGE_PUBLISH_GROUP=Plant1
Environment=HOTLOOP_EDGE_PUBLISH_NODE=press-line-3
# The outage queue's limit, 64 MiB.
Environment=HOTLOOP_EDGE_PUBLISH_QUEUE_MAX_BYTES=67108864
Environment=HOTLOOP_RELAY_DEVICES_FILE=/etc/relay/devices.json
# Where a pushed device file lands, instead of failing on the read-only
# mount below. It wins over the file above for as long as it exists.
Environment=HOTLOOP_RELAY_PUSHED_FILE=/data/pushed-devices.json
Environment=HOTLOOP_LOG_LEVEL=info

# Delete this line if the broker takes anonymous connections.
Secret=relay-broker-password,type=env,target=HOTLOOP_EDGE_PUBLISH_PASSWORD

Volume=/etc/relay/devices.json:/etc/relay/devices.json:ro,Z
Volume=relay-data.volume:/data

# Only reachable from this host, so /status needs no auth.
PublishPort=127.0.0.1:8081:8081

User=65532:65532
ReadOnly=true
Tmpfs=/tmp
NoNewPrivileges=true
DropCapability=all

[Service]
Restart=always
RestartSec=5
# Exit status 75 is a relay stopping because an operator approved an update.
SuccessExitStatus=75

RuntimeDirectory=relay
ExecStartPre=/bin/sh -c '/usr/bin/podman image exists ghcr.io/hotloop-io/hotloop-relay:stable || /usr/bin/podman pull ghcr.io/hotloop-io/hotloop-relay:stable'
ExecStartPre=/bin/sh -c 'echo HOTLOOP_IMAGE_DIGEST=$$(/usr/bin/podman image inspect --format "{{.Digest}}" ghcr.io/hotloop-io/hotloop-relay:stable) > /run/relay/relay.env'

# A bad image fails three healthchecks in about a minute, and then it is rolled back.
TimeoutStartSec=120

[Install]
WantedBy=multi-user.target
```

И това като `/etc/containers/systemd/relay-data.volume`. Съдържа опашката за препращане и всеки изпратен файл с устройства. Това е именуван том, така че да оцелява при `podman system prune` и собствеността му да съвпада с не-root потребителя на контейнера без chown:

```ini
[Volume]
```

Сложете файла с устройства в `/etc/relay/devices.json`, после:

```bash
printf '%s' 'your-broker-password' | \
  sudo podman secret create relay-broker-password -
sudo systemctl daemon-reload
sudo systemctl start relay.service
sudo systemctl status relay.service
curl localhost:8081/status
```

Брокерът приема анонимни връзки? Пропуснете тайната и изтрийте реда `Secret=`. В изолирана OT мрежа това е реална конфигурация, а не грешка, която трябва да се заобикаля. `:Z` при монтирането на файла с устройства е за SELinux и е безвредно в дистрибуция без него.

За да променяте устройства от машината: редактирайте файла, после `sudo systemctl restart relay.service`. Файл с устройства, изпратен от Gateway, не се нуждае от нищо от това, защото се прилага на живо. Докато има изпращане, това е, което релето изпълнява и от което стартира, така че редакциите ви в локалния файл не правят нищо, докато не изчистите изпращането с `DELETE /api/fleet/{id}/config` на Gateway. Когато нещо изглежда погрешно, първо `sudo journalctl -u relay.service`. Релето казва на кой файл е и защо е отхвърлило файл с устройства или изпращане, а четенето на това отнема по-малко време от съмняването във вашия JSON.

### Актуализации

Unit-ът следва `:stable` и Podman го премества, щом таймерът му е включен:

```bash
sudo systemctl enable --now podman-auto-update.timer
```

Когато таймерът се задейства, Podman изтегля `:stable` и ако digest-ът се е променил, рестартира unit-а с новия образ. Unit-ът не се счита за вдигнат, докато healthcheck-ът на самото реле не мине, така че ако новият образ никога не го мине, Podman връща предишния и го стартира. Release, който не може да стартира, струва няколко минути на една машина, а не реле, което остава изключено. Опашката за препращане и изпратеният файл с устройства живеят на тома за данни, до който нов образ не се докосва. Списъкът на флотата на Gateway показва версията и digest-а на образа на всяко реле и записва ред, когато някое се промени.

Podman обновява всеки етикетиран контейнер на машината, когато работи, а не само този. Обект, който иска човек да каже кога, има две опции, и двете в `deploy/quadlet/`. `relay-hold.conf` задържа актуализациите, докато администратор на Gateway не ги одобри с `POST /api/fleet/{id}/update`, и изисква таймерът да е изключен за цялата машина. `update-window.conf` позволява на таймера да се задейства само в прозорец, например в неделя в 03:00. Gateway не може да ви каже, че чака актуализация, а само какво изпълнява всяко реле в момента. Задържането е изпробвано с реална актуализация, задържана 30 секунди и после приета при одобрение, а справочната страница, [Обновяване на реле](/bg/relay/reference/#обновяване-на-реле), съдържа всичко, което прави и не може да прави.

## После: управлявайте го от Gateway

Управлението на флотата е изключено в Gateway, докато не го включите, защото Gateway без релета няма брокер, към който да сочи. Задайте `HOTLOOP_FLEET_ENABLED` на `true` и насочете `HOTLOOP_FLEET_BROKER` към същия брокер, към който публикуват релетата, с `HOTLOOP_FLEET_USER`, `HOTLOOP_FLEET_PASSWORD` и `HOTLOOP_FLEET_TLS`, ако са нужни. Chart-ът на Gateway няма собствени стойности за флота, затова те отиват в неговия `extraEnv`:

```yaml
extraEnv:
  - name: HOTLOOP_FLEET_ENABLED
    value: "true"
  - name: HOTLOOP_FLEET_BROKER
    value: tcp://gateway.plant.local:1883
```

После регистрирайте всяко реле по група и възел. Реле, което просто се появява на брокера, не е член на флотата, докато някой не го каже. Изпратете с `POST` това към `/api/fleet` като потребител с `fleet.write`:

```json
{
  "id": "press-line-3",
  "name": "Press line 3",
  "group": "Plant1",
  "nodeId": "press-line-3",
  "statusUrl": "http://press-line-3.hotloop.svc:8081"
}
```

`statusUrl` е по избор. Без него Gateway знае онлайн и офлайн от ражданията и смъртите. С него Gateway също пита `/status` на релето за дълбочината на опашката и броя устройства, а реле, до което не може да стигне, се показва като недостижимо, никога като здрава нула. Quadlet unit-ът по-горе публикува 8081 само на `127.0.0.1`, така че Gateway на друга машина не може да стигне до `/status`, докато не промените `PublishPort=`, и тогава е достъпно и за всеки в тази мрежа.

Оттук нататък Gateway следи релето и може да му изпраща `POST /api/fleet/{id}/rebirth`, `POST /api/fleet/{id}/restart`, `POST /api/fleet/{id}/update` или `POST /api/fleet/{id}/config`. Последното е изпращането, което работи от 4.17.0 и никога не работеше в 4.16.0, и се прилага на живо от 4.18.10. `DELETE /api/fleet/{id}/config` изчиства изпращане и релето се връща към локалния си файл веднага. Всичко това е API и MCP: в интерфейса на Gateway няма екран за флотата. Преди да разчитате на нещо от това, заключете ACL на брокера така, че само Gateway да може да публикува команди и файлове с устройства. [Общият преглед](/bg/relay/overview/#кой-може-да-му-дава-команди) казва защо.
