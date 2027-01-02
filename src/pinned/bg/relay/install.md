---
title: "Инсталирайте HotLoop Relay с Helm или Quadlet"
description: "Пуснете HotLoop Relay върху клъстер с Helm или върху евтино устройство или индустриален компютър с Podman Quadlet, с включени файлове на модулите."
sidebar:
  label: "Инсталиране"
---

Два пътя за инсталиране държат показанията на машината ви препращани, когато връзката падне. HotLoop Relay работи от Helm чарта на клъстер. На кутия извън клъстер работи от Podman Quadlet единица. И двата стартират при зареждане и рестартират, когато умрат. Обикновен `podman run` от SSH сесия е бърз начин да изпробвате Relay. Контейнерът си отива със сесията, когато някой излезе. Историкът остава с дупка, която никой не забелязва, затова ползвайте Helm или Quadlet за Relay, който има значение.

Какъвто и път да изберете, на Relay му трябват две неща: брокер, към който да публикува, и Sparkplug идентификатор на група. Образът се тегли без вход.

## Надградете съществуващ Edge Relay на място

Edge Relay вече е HotLoop Relay. Инсталация, която вече работи, продължава да работи. Образът `ghcr.io/hotloop-io/hotloop-edge-relay` е същият образ, включително `:stable`. Надградете съществуващ Helm release с чарта `hotloop-edge-relay`, така че селекторът на pod да остане същият. Нова инсталация използва `hotloop-relay`. Двоичният файл `/edge-relay` е същият файл като `/relay`. `HOTLOOP_EDGE_RELAY_*` се чете, когато `HOTLOOP_RELAY_*` не е зададен. Quadlet файлът `edge-relay.container` все още инсталира `edge-relay.service`. Инсталирайте само един от двата файла, `edge-relay.container` или `relay.container`. Темата за конфигурация `hotloop/edge-relay-config/<group>/<node>` не се променя.

:::note[Ако идвате от 4.17.0 или 4.16.0]
Обновете чарта с `--reset-then-reuse-values`. Потребителите на Quadlet вземат новия `relay.container`, който следва `:stable`, вместо да заковава издание. [Обновяване от 4.18.10](/bg/gateway/upgrading/#quadlet-и-relay) има частта за Relay.
:::

## Опишете устройствата и таговете си в един файл с устройства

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

Това са същите форми на устройства и тагове, които приема API на Gateway, проверявани със същите правила. Устройството иска протокол, който HotLoop познава, а тагът иска устройство, което съществува. Освен това Relay хваща двете грешки, които прави ръчно редактиран файл и които базата данни би хванала. Отказва ID на устройство, обявено два пъти, и таг, който сочи към устройство, което никога не е обявено.

Relay чете локалния файл при старт и пак когато изпращане бъде изчистено. Рестартирайте Relay, след като го промените. Файл с устройства, изпратен от Gateway, се прилага на живо. Той надделява над локалния файл, докато съществува.

Файлът може да носи и списък `discovery` от MQTT брокери. Relay ги слуша, само за четене, за устройства, които се обявяват. [Справката](/bg/relay/reference/) има формата.

Блокът `config` на устройство може да съдържа данни за достъп, като OPC UA `username` и `password`. Те стоят в този файл в явен вид. Relay няма API, зад което да ги скрие, затова има значение къде стои файлът. И двата пътя по-долу го покриват.

## Инсталирайте върху клъстер с Helm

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

Задайте `edgePublish.broker` и `edgePublish.group`, защото чартът отказва да се изобрази без тях. Задайте и `edgePublish.node`. Оставено празно, то е името на хоста на пода, което се сменя всеки път, когато Deployment замени пода. След следващото източване на възела флотът на Gateway и всеки Sparkplug хост нагоре по веригата биха видели нов edge възел. Този, който сте регистрирали, би се показал офлайн.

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

Те попадат в ConfigMap и в записа на Helm изданието. Всеки, който може да чете ConfigMap в пространството от имена, може да ги чете. Ако устройство носи парола, сложете целия файл с устройства в Secret под ключа `devices.json`. Назовете този Secret вместо това. Secret се монтира вместо ConfigMap, а `devices` и `tags` се игнорират:

```bash
kubectl -n hotloop create secret generic press-devices --from-file=devices.json
helm upgrade press-line-3 hotloop/hotloop-relay --version {{hotloop}} \
  --reset-then-reuse-values --set devicesSecret=press-devices
```

Ползвайте `--reset-then-reuse-values` и пропуснете `--reuse-values`. Простият преизпълнява стойностите, които изданието вече има, и пропуска всяка стойност по подразбиране, добавена от по-нов чарт. На Relay, инсталиран на 4.16.0, губи `pushedDevicesFile`. Изпращането пак умира върху монтажа само за четене и нищо не се проваля, за да ви каже.

Бележките при инсталиране предупреждават тогава, че няма настроени устройства. Те броят списъка `devices` на чарта, който сте оставили празен. Проверете вместо това `/status`:

```bash
kubectl -n hotloop logs deploy/press-line-3
kubectl -n hotloop port-forward svc/press-line-3 8081:8081
curl localhost:8081/status
```

### Опашката за препращане и нейният том

Опашката за препращане стои върху собствен PVC, 256Mi по подразбиране (`persistence.size`), така че буферираните показания оцеляват, когато pod се премести. Същият том държи клиентския сертификат на OPC UA и неговото хранилище за доверие в `/data/opcua-client-pki`. Защитен сървър тогава се доверява на Relay веднъж, а не след всеки рестарт.

`edgePublish.queueMaxBytes` е 64 MiB по подразбиране (`67108864`), където преди беше `0`, без ограничение. Над лимита най-старите показания се изхвърлят и се броят. Това са около 248 000 показания, или около две минути при 2000 показания в секунда. Оразмерете я по собствената си скорост. Едно показание заема около 240 байта с къси имена на тагове, измерено върху същата опашка в Edge 4.21.1. Дръжте я добре под `persistence.size`. Задайте `0` и пак е без ограничение. Достатъчно дълго прекъсване на брокера тогава пълни тома вместо да изхвърля старите показания. Пълен том е второ прекъсване, наслоено върху първото, и бележките при инсталиране го казват. Relay, обновен с `--reuse-values`, запазва каквото е имал.

Можете да работите с `persistence.enabled=false` от 4.17.0 (на 4.16.0 убиваше Relay при старт). Relay тогава ползва emptyDir на `/data`, ограничен до `persistence.size`. Всяка смяна на под губи опашката за препращане и всяко показание в нея. Източване на възел, изселване, `kubectl delete pod` и `helm upgrade`, който върти пода, всички го сменят. Заместникът губи и всеки изпратен файл с устройства, така че Relay се връща към `devices` на чарта. Губи и клиентския сертификат за OPC UA, така че всеки защитен сървър пак се доверява на Relay от нулата. Бележките при инсталиране отпечатват това предупреждение. Това става за изпробване, а Relay, чиито показания имат значение, държи PVC.

Изпратен файл с устройства живее на същия том, на `/data/pushed-devices.json` (`pushedDevicesFile` в стойностите на чарта). Той надделява над `devices` на чарта, докато съществува. Това важи през рестарти, преместване и `helm upgrade`, който променя `devices`. Relay записва от кой файл е стартирал. За да се върнете към списъка на чарта, изчистете изпращането, докато Relay е свързан. Пратете `DELETE /api/fleet/{id}/config` към Gateway. Той превключва веднага към списъка на чарта. Изпращането също се прилага на живо, без рестарт.

## Инсталирайте върху устройство с Podman Quadlet

Използвайте Quadlet върху евтино устройство или индустриален компютър извън всеки клъстер. Той превръща контейнера в истинска systemd услуга. Услугата стартира при зареждане, без да е влязъл никой, рестартира се, когато спре, и пише в журнала. Този модул е изпълняван на Podman 4.9.3, а ключовете му са проверени с двоичния файл `quadlet` на Podman 5.8.6. Debian Bookworm се доставя с Podman 4.3, който няма Quadlet, така че използвайте Trixie или по-нов.

Unit-ът и неговият том за данни са в `deploy/quadlet/` в хранилището на HotLoop, до `devices.example.json`. Първо направете директориите:

```bash
sudo mkdir -p /etc/containers/systemd /etc/relay
```

Запазете това като `/etc/containers/systemd/relay.container` и променете брокера, групата и възела за тази машина:

```ini
[Unit]
Description=HotLoop Relay
Documentation=https://hotloop.io/docs/relay/reference/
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

И това като `/etc/containers/systemd/relay-data.volume`. Държи опашката за препращане и всеки изпратен файл с устройства. Понеже е именуван том, преживява `podman system prune`. Собствеността му съвпада с не-root потребителя на контейнера без chown:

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

Ако брокерът ви приема анонимни връзки, пропуснете тайната и изтрийте реда `Secret=`, което е подходящо за изолирана OT мрежа. `:Z` при монтирането на файла с устройства е за SELinux и е безвредно на дистрибуция без него.

За да смените устройствата от кутията, редактирайте файла и изпълнете `sudo systemctl restart relay.service`. Файл с устройства, изпратен от Gateway, не се нуждае от нищо от това, защото се прилага на живо. Докато изпращане е в сила, то е това, което Relay изпълнява и от което стартира. Вашите редакции на локалния файл влизат в сила, след като изчистите изпращането с `DELETE /api/fleet/{id}/config` на Gateway. Когато нещо изглежда погрешно, първо `sudo journalctl -u relay.service`. Relay казва на кой файл е и защо е отхвърлил файл с устройства или изпращане. Четенето на това отнема по-малко време от съмнението в JSON-а ви.

### Оставете Podman да обновява Relay и да връща назад лош образ

Unit-ът следва `:stable` и Podman го премества, щом таймерът му е включен:

```bash
sudo systemctl enable --now podman-auto-update.timer
```

Когато таймерът се задейства, Podman тегли `:stable` и ако digest се е променил, рестартира единицата върху новия образ. Единицата не е готова, докато проверката за здраве на Relay не мине. Ако новият образ никога не мине, Podman връща предишния и го стартира. Издание, което не може да стартира, струва няколко минути на една кутия, а Relay не остава спрян. Опашката за препращане и изпратеният файл с устройства живеят на тома с данни, който новият образ не пипа. Списъкът на флота в Gateway показва версията и digest на образа на всеки Relay и записва ред, когато някой се промени.

Podman обновява всеки етикетиран контейнер на машината, когато се изпълнява, не само този. Обект, който иска човек да каже кога, има две възможности, и двете в `deploy/quadlet/`. `relay-hold.conf` задържа обновяванията, докато админ на Gateway не ги одобри с `POST /api/fleet/{id}/update`. Изисква таймерът да е изключен за цялата машина. `update-window.conf` оставя таймера да се задейства само в прозорец, като неделя в 03:00. Gateway изброява какво изпълнява всеки Relay сега. Задържането е изпълнено с истинско обновяване, задържано 30 секунди, после прието при одобрение. Справочната страница [Обновяване на Relay](/bg/relay/reference/#обновяване-на-реле) има всичко, което прави и не прави.

## Управлявайте всеки Relay от един Gateway

Управлението на флота е включено по подразбиране в Gateway. Без `HOTLOOP_FLEET_BROKER` слуша на вградения брокер на Gateway. Relay, насочен към Gateway, се появява тогава без нищо настроено. За да ползвате друг брокер, насочете `HOTLOOP_FLEET_BROKER` към брокера, в който Relay публикуват. Добавете `HOTLOOP_FLEET_USER`, `HOTLOOP_FLEET_PASSWORD` и `HOTLOOP_FLEET_TLS`, ако му трябват. Чартът на Gateway няма собствени стойности за флота, така че те отиват в неговия `extraEnv`:

```yaml
extraEnv:
  - name: HOTLOOP_FLEET_ENABLED
    value: "true"
  - name: HOTLOOP_FLEET_BROKER
    value: tcp://gateway.plant.local:1883
```

След това регистрирайте всеки Relay по група и възел. Relay, който се появи на брокера, става член на парка, когато го регистрирате. Изпратете с `POST` това към `/api/fleet` като потребител с `fleet.write`:

```json
{
  "id": "press-line-3",
  "name": "Press line 3",
  "group": "Plant1",
  "nodeId": "press-line-3",
  "statusUrl": "http://press-line-3.hotloop.svc:8081"
}
```

`statusUrl` е по желание. Без него Gateway знае онлайн и офлайн от births и deaths. С него Gateway също пита `/status` на Relay за дълбочината на опашката и броя устройства. Relay, до който не стига, се показва като недостъпен, никога като здрава нула. Quadlet модулът по-горе публикува 8081 на `127.0.0.1`. Сменете `PublishPort=`, за да стигне Gateway на друго устройство до `/status`, и тогава до него стига и всеки в тази мрежа.

Оттам нататък Gateway следи Relay. Може да прати `POST /api/fleet/{id}/rebirth`, `POST /api/fleet/{id}/restart`, `POST /api/fleet/{id}/update` или `POST /api/fleet/{id}/config`. Последното е изпращането, налично от 4.17.0 и прилагано на живо от 4.18.10. `DELETE /api/fleet/{id}/config` изчиства изпращане и Relay се връща веднага към локалния си файл. Управлявате всичко това през API и MCP. Преди да разчитате на нещо, заключете ACL на брокера. Само Gateway трябва да публикува команди и файлове с устройства. [Прегледът](/bg/relay/overview/#кой-може-да-му-дава-команди) казва защо.
