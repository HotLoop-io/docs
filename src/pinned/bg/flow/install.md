---
title: "Инсталиране на HotLoop Flow с Podman или Helm"
description: "Стартирайте HotLoop Flow с Podman или Quadlet, в Kubernetes с Helm или от кода. Стартира заключен, затова първо задайте администраторска парола."
sidebar:
  label: "Инсталиране"
---

Пуснете HotLoop Flow на една кутия или на цял клъстер, с вече зададени администраторски акаунт и тайна за идентификационните данни. HotLoop Flow {{flow}} е текущата версия. Излиза като `ghcr.io/hotloop-io/hotloop-flow:{{flow}}`, образ за amd64 и arm64 (amd64 образът е 45.64 MB според Podman на 2.8.0), плюс Helm chart и изходен код, който можете да компилирате сами.

Образът е distroless, работи като потребител без root права и няма шел, така че който не бива да е там, няма за какво да се хване. Изберете пътя си: Podman за една кутия, Quadlet, за да я превърнете в услуга, Helm за клъстер.

Flow стартира заключен. Нуждае се от администраторски акаунт, защото един поток може да изпълнява команди. Нуждае се и от тайна за идентификационните данни, която криптира всяка парола за брокер и база данни, съхранена с вашите потоци. Всеки път по-долу задава и двете.

Контекстът и трайните връзки живеят във файл SQLite, `state.db`, на тома за данни, така че рестартът ги запазва. Пазете този том. При `persistence.enabled` със стойност false в chart-а той оцелява след рестарт на контейнер, но не и след подмяна на под.

## Podman

Първо направете хеш на паролата. Образът няма шел, затова хеширането е подкоманда на самия двоичен файл. Той отказва всичко под осем знака.

```bash
podman run --rm ghcr.io/hotloop-io/hotloop-flow:{{flow}} hash-password -password 'something-long'
```

После направете тайната за идентификационни данни и я запазете някъде, където ще я намерите и след година:

```bash
openssl rand -hex 32
```

След това го стартирайте. Поставете и двете стойности в единични кавички. Bcrypt хешът е пълен със знаци за долар и иначе шелът ви ще ги погълне.

```bash
podman run -d --name hotloop-flow -p 1880:1880 -v hotloop-flow-data:/data \
  -e HOTLOOP_FLOW_ADMIN_USER=admin \
  -e HOTLOOP_FLOW_ADMIN_PASSWORD_HASH='<the hash>' \
  -e HOTLOOP_FLOW_CREDENTIAL_SECRET='<the secret>' \
  ghcr.io/hotloop-io/hotloop-flow:{{flow}}
```

Отворете `http://localhost:1880/` и влезте като `admin`. `/health` отговаря с версията, щом процесът е стартирал, а `/ready` казва дали средата за изпълнение наистина е стартирала.

Пазете тази тайна. Всичко, което Flow криптира на тома, се чете само с нея. Създайте контейнера отново с друга и всяка съхранена парола за брокер е изгубена. Изглежда като чисто стартиране, докато MQTT спре да се удостоверява.

## Quadlet

За услуга, която стартира при зареждане и се рестартира сама. Изисква Podman 4.4 или по-нов. Сложете тайните във файл, който само вие можете да четете:

```bash
mkdir -p ~/.config/hotloop-flow ~/.config/containers/systemd
umask 077
cat > ~/.config/hotloop-flow/hotloop-flow.env <<'EOF'
HOTLOOP_FLOW_ADMIN_USER=admin
HOTLOOP_FLOW_ADMIN_PASSWORD_HASH=<the hash>
HOTLOOP_FLOW_CREDENTIAL_SECRET=<the secret>
EOF
```

После опишете контейнера на systemd. Запазете това като `~/.config/containers/systemd/hotloop-flow.container`:

```ini
[Unit]
Description=HotLoop Flow
After=network-online.target
Wants=network-online.target

[Container]
Image=ghcr.io/hotloop-io/hotloop-flow:{{flow}}
ContainerName=hotloop-flow
PublishPort=1880:1880
Volume=hotloop-flow-data:/data
EnvironmentFile=%h/.config/hotloop-flow/hotloop-flow.env

[Service]
Restart=always

[Install]
WantedBy=default.target
```

```bash
systemctl --user daemon-reload
systemctl --user start hotloop-flow
```

Потребителската услуга стартира при зареждане и надживява вашата сесия, когато lingering е включен за акаунта ви: `loginctl enable-linger`. С включен lingering тя продължава да работи след изход и след рестарт.

## Helm

Chart-ът работи на всеки Kubernetes, включително k3s.

```bash
helm repo add hotloop-flow https://hotloop.io/hotloop-flow/
helm install line3-flows hotloop-flow/hotloop-flow
```

Chart-ът генерира администраторската парола и тайната за идентификационните данни при първата инсталация. При всяко надграждане чете и двете от съществуващия Secret, така че съхранените ви данни остават четими. Бележките към инсталацията показват как да прочетете паролата. За изданието по-горе:

```bash
kubectl get secret line3-flows-auth -o jsonpath='{.data.admin-password}' | base64 -d
kubectl port-forward svc/line3-flows 1880:8080
```

Потребителят е `admin`.

Едно издание е една инстанция и chart-ът фиксира `replicaCount: 1`, което пази един източник на истина за инстанцията. Всяка инстанция държи състоянието на потоците и живи връзки към брокери и PLC. Два пода зад една Service и двата биха се абонирали и двата биха писали, а InfluxDB би записал всяко отчитане два пъти. За повече инстанции инсталирайте друго издание със собствени потоци. Две издания могат да споделят и една задача, с лизинг, който позволява само на едното да пише към оборудването в даден момент, както в [гореща резерва с лизинг](/bg/flow/failover/).

Той е и малък. `resources.preset` по подразбиране е `small` и изисква 10m CPU и 64Mi памет. Процесът на Flow измери 16.6 MiB резидентна памет в покой, така че се планира на edge възел с 64Mi в запас. Заявката по подразбиране от 512Mi на chart-а на node-red там би останала в Pending.

Подът работи като uid 65532 върху коренова файлова система само за четене, без ескалация на привилегии, със seccomp `RuntimeDefault` и всички Linux capabilities премахнати, включително discovery.

Chart-ът има три мрежови режима:

| Режим | Какво получава | Инстанции на възел |
|---|---|---|
| `cluster` | ClusterIP и каквото клъстерът маршрутизира. По подразбиране, и правилният отговор, освен ако не ви трябва слой 2. | Неограничен брой |
| `host` | Интерфейсите, ARP таблицата и броадкаст домейнът на хоста. | Една, защото портът е на възела |
| `macvlan` | Собствен MAC и IP във VLAN-а на целта, на сегмента с PLC-тата. Изисква Multus. | Неограничен брой |

`macvlan` е причината режимите да съществуват, защото под, който вижда само каквото клъстерът му маршрутизира, не може да сканира PLC мрежа. Всяка инстанция носи собствен адрес, така че инстанциите споделят сегмент без колизии на портове. [README на Flow](https://github.com/HotLoop-io/hotloop-flow#deploying-on-kubernetes) описва режимите и профилите на ресурси изцяло.

:::note[Къде е пускан chart-ът]
Chart-ът е инсталиран и изпробван на k3s клъстер от четири възела, в режима на мрежата по подразбиране `cluster`. Тестът обхвана вход, поток, внедрен през API, този поток, преживял рестарт на под, надграждания и внедряване от EmberNET App Store през Fleet. Режимите `host` и `macvlan` се рендират, минават lint, отхвърлят се при лоша конфигурация и са пускани на истински хардуер (2026-11-17).
:::

## Един VLAN на раздел

Раздел, подпоток или единичен възел може да върже връзките си към мрежов интерфейс. Така един Flow може да държи раздел за всяка машина на кутия, чийто единствен порт носи по един VLAN за всяка, дори когато всички VLAN имат една и съща подмрежа и едни и същи адреси на устройства. На раздел задайте променливата на средата `FLOW_NETWORK_INTERFACE` и всеки клиентски възел в него я наследява. Възелът `modbus-server` има същото поле, така че два сървъра могат да слушат на един и същ адрес и порт, по един на VLAN.

Подът трябва да вижда VLAN интерфейса, затова го пуснете с мрежата на хоста: `network.mode: host` в chart-а или `Network=host` в Quadlet единица. Връзването на сокет към интерфейс не изисква capability на Linux 5.7 и по-нови. На по-старо ядро изисква `CAP_NET_RAW`, а стойността на chart-а `bindToInterface.netRaw` (по подразбиране `false`) добавя тази единствена capability и нищо друго. Лабораторното доказателство използва две мрежови пространства от имена, които споделят `192.168.1.0/24`.

## От App Store на EmberNET

Пускането на Flow не изисква стъпка в EmberNET. Chart-ът носи етикетите, които EmberNET App Store търси, така че ако вече работите с EmberCORE, Flow е в каталога му и се появява като плочка.

За тенант на собствен клъстер EmberCORE го внедрява през Fleet, което изисква EmberCORE 4.9.37 или по-нов. Chart-ът поставя тенантските етикети на EmberCORE върху всичко, което създава.

Внедрената плочка получава правилното име и икона. Подът и Service носят анотацията `embernet.ai/app-icon`, която по подразбиране сочи към иконата на самия chart, така че EmberCORE никога не трябва да налучква икона по името на изданието. Задайте `embernet.appIcon`, за да ползвате своя, и я сервирайте с `Access-Control-Allow-Origin`, иначе плочката остава празна. Етикетът `embernet.ai/app-name` е името на chart-а. Инстанцията е в `app.kubernetes.io/instance` и в името на Service, и нито един селектор не е променен, така че надграждането на място е безопасно.

[Бележките за версиите](https://hotloop.io/releases/flow/) имат всяка версия до 0.1.0.

## От изходния код

Нуждаете се от Go и Node. Редакторът се компилира първи и се вгражда в двоичния файл с `go:embed`, така че всеки двоичен файл от компилация на Go носи редактора в себе си.

```bash
git clone https://github.com/HotLoop-io/hotloop-flow.git
cd hotloop-flow
(cd web && npm ci && npm run build)
go build -o hotloop-flow ./cmd/hotloop-flow
```

Директорията за данни по подразбиране е `/data`, подходяща за контейнер. На вашия лаптоп я насочете другаде:

```bash
export HOTLOOP_FLOW_DATA_DIR=./data
export HOTLOOP_FLOW_ADMIN_USER=admin
export HOTLOOP_FLOW_ADMIN_PASSWORD_HASH="$(./hotloop-flow hash-password -password 'something-long')"
export HOTLOOP_FLOW_CREDENTIAL_SECRET='<the secret>'
./hotloop-flow
```

## Ако идвате от Emberwire 0.1.0

2.x е пълно скъсване с 0.1.0. Променливите `EMBERWIRE_*` вече са `HOTLOOP_FLOW_*`. Двата типа конфигурационни възли за база данни са `hotloop-flow-influxdb` и `hotloop-flow-postgres`, WASM модулите експортират `hotloop_flow_*`, метриките са `hotloop_flow_*`, а заглавката за внедряване е `HotLoop-Flow-Deployment-Rev`.

Flow не може да чете файл с идентификационни данни от 0.1.0. При стартиране посочва файла, казва, че Emberwire го е записал, и ви указва да го преместите настрана и да въведете данните отново. Образът 0.1.0 все още е на `ghcr.io/embernet-ai/emberwire:0.1.0`, а [бележките към изданието](https://hotloop.io/releases/flow/) изброяват всяка несъвместима промяна.
