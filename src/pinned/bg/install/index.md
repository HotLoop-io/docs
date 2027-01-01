---
title: "Инсталирайте HotLoop и четете PLC още днес"
description: "Инсталирайте всеки продукт на HotLoop с Helm върху k3s или с Podman Quadlet върху устройство и оставете го да следва тага stable и да се обновява само."
sidebar:
  label: "Инсталиране"
---

Искате HotLoop да чете оборудването ви без дълго настройване, а два истински начина за инсталиране ви водят до целта. Използвайте Helm върху k3s или върху всеки Kubernetes, или Podman с Quadlet върху устройство, което не е в клъстер. И двата продължават да работят, след като обвивката, която ги е стартирала, вече я няма. Обикновеното `podman run` е бърз начин да опитате и страницата за Flow го казва, но то не е инсталация.

## Изберете начина за инсталиране, който пасва на вашето устройство

| Имате | Използвайте | Страница |
|---|---|---|
| Клъстер с k3s или Kubernetes | Helm | [k3s и Helm](/bg/install/helm/) |
| Евтина ARM платка, NUC или малък индустриален компютър, без клъстер | Podman Quadlet | [Podman Quadlet](/bg/install/quadlet/) |
| Което и да е от двете и искате да знаете как се държат обновяванията | | [Безопасни обновявания](/bg/install/auto-update/) |

## Инсталирайте днес кой да е от осемте продукта

| Продукт | Последна версия | Helm | Quadlet | Започнете оттук |
|---|---|---|---|---|
| [HotLoop IoT](/bg/iot/overview/) | {{hotloop}} | Да | Да | [Инсталиране на IoT](/bg/iot/install/) |
| [HotLoop Edge](/bg/edge/overview/) | {{hotloop}} | Да | Да | [Инсталиране на Edge](/bg/edge/install/) |
| [HotLoop Gateway](/bg/gateway/overview/) | {{hotloop}} | Да | Да | [Инсталиране на Gateway](/bg/gateway/install/) |
| [HotLoop Relay](/bg/relay/overview/) | {{hotloop}} | Да | Да | [Инсталиране на Relay](/bg/relay/install/) |
| [HotLoop Flow](/bg/flow/overview/) | {{flow}} | Да | Да | [Инсталиране на Flow](/bg/flow/install/) |
| [HotLoop Cascade](/bg/cascade/overview/) | {{cascade}} | Да, без вход | Да, без вход, вижте [Cascade с Podman Quadlet](/bg/cascade/quadlet/) | [Пускане на Cascade](/bg/cascade/running/) |
| [HotLoop for CODESYS](/bg/codesys/overview/) | {{codesys}} | Да, или App Store на EmberCORE | Не | [Инсталиране на HotLoop for CODESYS](/bg/codesys/install/) |
| [HotLoop Transmitter](/bg/transmitter/overview/) | 1.3.0 | Не, това е библиотека за CODESYS | Не, това е библиотека за CODESYS | [Инсталиране на Transmitter](/bg/transmitter/install/) |

HotLoop IoT, Edge, Gateway и Relay излизат от един и същ таг заедно, затова споделят един номер на версията. Flow, Cascade, HotLoop for CODESYS и Transmitter имат свой собствен. Quadlet модулите на IoT, Edge и Gateway изискват Podman 5.0 или по-нов, а модулът на Relay е пуснат на Podman 4.9.3. Debian Bookworm се доставя с Podman 4.3, който няма Quadlet, така че евтино устройство трябва да мине на Trixie или по-нов.

## Инсталирайте от App Store на EmberNET за 1 минута и 7 секунди

В EmberNET инсталацията е App Store. Той изпълнява вместо вас същия Helm чарт върху възела, който изберете, така че прескачате чарта, файла със стойности и командния ред. Измерихме го на истински възел: 1 минута и 7 секунди от отварянето на App Store до показания на живо върху таблото.

<figure>
<video controls preload="none" playsinline width="1920" height="1080" poster="/embernet-install/poster.webp" aria-label="Installing HotLoop Gateway from the EmberNET App Store, start to live data in 1 minute 7 seconds" style="width:100%;height:auto;aspect-ratio:16/9">
<source src="/embernet-install/install-hotloop-on-embernet.mp4" type="video/mp4" />
<source src="/embernet-install/install-hotloop-on-embernet.webm" type="video/webm" />
Браузърът ви не може да възпроизведе това видео. <a href="/embernet-install/install-hotloop-on-embernet.mp4">Изтеглете го</a>.
</video>
<figcaption>One take, real time. The clock runs from the moment the App Store opens until HotLoop is reading data, and the wait for the install is shown at four times speed.</figcaption>
</figure>

1. В EmberCORE отворете **App Store**.

   ![EmberCORE App Store с филтрите за категория, издател и подредба](/embernet-install/hotloop-install-01-app-store.webp)

2. Изберете категорията **HotLoop** и натиснете **Внедри** при HotLoop Gateway. Всеки продукт на HotLoop има своя карта в тази категория.

   ![App Store, филтриран по категория HotLoop, с картите HotLoop Cascade, Edge, Relay, Flow, Gateway и IoT](/embernet-install/hotloop-install-02-hotloop-apps.webp)

3. Изберете възела и натиснете **Внедри** отново.

   ![Диалогът за внедряване на HotLoop Gateway с избран възел](/embernet-install/hotloop-install-03-choose-node.webp)

4. EmberCORE потвърждава инсталирането и HotLoop Gateway се появява в **Работещи приложения** с версията си и адреса си във Flux.

   ![Съобщението на EmberCORE, че HotLoop Gateway се инсталира на възела](/embernet-install/hotloop-install-04-installing.webp)

   ![Работещи приложения с работещ HotLoop Gateway, версията му, адреса във Flux онлайн и бутоните Стартирай, Отвори, Обвивка на pod, Обвивка на устройството и Премахни](/embernet-install/hotloop-install-05-running.webp)

5. Натиснете **Стартирай**. EmberCORE ви вписва, а HotLoop се отваря с вече четящо се състояние на самата кутия, така че първото, което виждате, са данни на живо.

   ![HotLoop Gateway, отворен в EmberCORE и вписан, с едно устройство, 4 от 4 тага, които отчитат, и без аларми, с Glass в менюто](/embernet-install/hotloop-install-06-hotloop-signed-in.webp)

6. Закачете таговете, които са ви важни, и те стават индикатори на живо върху таблото.

   ![Диалогът за закачане на тагове към таблото със таговете за процесор, памет и диск на възела](/embernet-install/hotloop-install-07-pin-a-tag.webp)

   ![Таблото на HotLoop с индикатори на живо за процесора, паметта и диска на възела, с Glass в менюто](/embernet-install/hotloop-install-08-board-live.webp)

Документацията на EmberNET показва същото инсталиране страница по страница: [HotLoop Gateway в EmberNET](https://embernet.ai/docs/app-store/hotloop).

## Защитете данните си, преди истински завод да зависи от тях

- Прочетете [вратата за запис](/bg/gateway/write-gate/). Тя е една и съща във всеки продукт и затова нищо не задвижва машина, която не сте активирали.
- При евтино устройство сложете базата данни на USB SSD, а не на SD картата. Историята пише през целия ден, всеки ден, и SD картите се износват точно от това.
- Запазете резервно копие на ключа за паролите на устройствата. Той стои извън базата данни и извън резервното копие, така че е част от данните ви. [Резервни копия](/bg/iot/backup/) обяснява как.
- Направете резервно копие, преди да качите обект на друг продукт или да надградите през версия, и го копирайте извън устройството.
