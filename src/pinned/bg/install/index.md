---
title: "Инсталиране на HotLoop"
description: "Как се инсталира всеки продукт на HotLoop: Helm върху k3s или Kubernetes, или Podman Quadlet на устройство, което следва етикета stable и се обновява само."
sidebar:
  label: "Инсталиране"
---

Има два начина да пуснете продукт на HotLoop наистина: Helm върху k3s или всеки Kubernetes, или Podman с Quadlet на устройство, което не е в клъстер. Без Docker, без Compose и без самотен `podman run` от обвивка, която умира със сесията. Обикновен `podman run` става за опитване, и страницата на Flow го казва, но не е инсталация.

## Изберете пътя

| Имате | Използвайте | Страница |
|---|---|---|
| Клъстер с k3s или Kubernetes | Helm | [k3s и Helm](/bg/install/helm/) |
| Pi, NUC или малък индустриален компютър, без клъстер | Podman Quadlet | [Podman Quadlet](/bg/install/quadlet/) |
| Което и да е от двете и искате да знаете как се държат обновяванията | | [Безопасни обновявания](/bg/install/auto-update/) |

## Какво можете да инсталирате днес

| Продукт | Последна версия | Helm | Quadlet | Започнете оттук |
|---|---|---|---|---|
| [HotLoop IoT](/bg/iot/overview/) | {{hotloop}} | Да | Да | [Инсталиране на IoT](/bg/iot/install/) |
| [HotLoop Edge](/bg/edge/overview/) | {{hotloop}} | Да | Да | [Инсталиране на Edge](/bg/edge/install/) |
| [HotLoop Gateway](/bg/gateway/overview/) | {{hotloop}} | Да | Да | [Инсталиране на Gateway](/bg/gateway/install/) |
| [HotLoop Edge Relay](/bg/edge-relay/overview/) | {{hotloop}} | Да | Да | [Инсталиране на Edge Relay](/bg/edge-relay/install/) |
| [HotLoop Flow](/bg/flow/overview/) | {{flow}} | Да | Да | [Инсталиране на Flow](/bg/flow/install/) |
| [HotLoop Cascade](/bg/cascade/overview/) | {{cascade}} | Да, без вход | Да, без вход, вижте [Cascade с Podman Quadlet](/bg/cascade/quadlet/) | [Пускане на Cascade](/bg/cascade/running/) |
| [HotLoop for CODESYS](/bg/codesys/overview/) | {{codesys}} | Да, или App Store на EmberCORE | Не | [Инсталиране на HotLoop for CODESYS](/bg/codesys/install/) |
| [HotLoop Transmitter](/bg/transmitter/overview/) | 1.3.0 | Не, това е библиотека за CODESYS | Не, това е библиотека за CODESYS | [Инсталиране на Transmitter](/bg/transmitter/install/) |

HotLoop IoT, Edge, Gateway и Edge Relay излизат от един етикет, наведнъж, затова споделят един номер на версията. Flow, Cascade, HotLoop for CODESYS и Transmitter имат собствени. Quadlet единиците за IoT, Edge и Gateway изискват Podman 5.0 или по-нов, а тази на релето е пускана на Podman 4.9.3. Raspberry Pi OS Bookworm е с 4.3, който изобщо няма Quadlet, така че Pi иска Trixie или по-нов.

## Инсталиране от EmberNet App Store

В EmberNet инсталирането е App Store. Той изпълнява вместо вас същата Helm диаграма на избрания от вас възел, така че няма диаграма за добавяне, файл със стойности или команден ред. Засякохме времето на истински възел: 1 минута и 24 секунди от отварянето на App Store до показанията на живо върху таблото.

<figure>
<video controls preload="none" playsinline width="1920" height="1080" poster="/embernet-install/poster.webp" aria-label="Инсталиране на HotLoop Gateway от EmberNet App Store, от началото до данните на живо за 1 минута и 24 секунди" style="width:100%;height:auto;aspect-ratio:16/9">
<source src="/embernet-install/install-hotloop-on-embernet.mp4" type="video/mp4" />
<source src="/embernet-install/install-hotloop-on-embernet.webm" type="video/webm" />
Браузърът ви не може да възпроизведе това видео. <a href="/embernet-install/install-hotloop-on-embernet.mp4">Изтеглете го</a>.
</video>
<figcaption>Един кадър, в реално време. Часовникът върви от отварянето на App Store, докато HotLoop започне да чете данни, а чакането за инсталацията е показано със 4 пъти по-голяма скорост.</figcaption>
</figure>

1. В EmberCORE отворете **App Store**.

   ![EmberCORE App Store с филтрите за категория, издател и подредба](/embernet-install/hotloop-install-01-app-store.webp)

2. Изберете категорията **HotLoop** и натиснете **Внедри** при HotLoop Gateway. Всеки продукт на HotLoop има своя карта в тази категория.

   ![App Store, филтриран по категория HotLoop, с картите HotLoop Cascade, Edge, Edge Relay, Flow, Gateway и IoT](/embernet-install/hotloop-install-02-hotloop-apps.webp)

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

Документацията на EmberNet показва същото инсталиране страница по страница: [HotLoop Gateway в EmberNet](https://docs.embernet.ai/docs/app-store/hotloop).

## Преди да го сложите в истински завод

- Прочетете [вратата за запис](/bg/gateway/write-gate/). Тя е една и съща във всеки продукт и затова нищо не движи машина, която не сте взели на пускане.
- Сложете базата данни на USB SSD, а не на SD картата, ако е Pi. Историята пише цял ден, всеки ден, а SD картите умират точно от това.
- Архивирайте ключа за паролите на устройствата. Той не е в базата данни и не е в резервно копие, така че е част от вашите данни. [Резервни копия](/bg/iot/backup/) обяснява как.
- Направете резервно копие, преди да качите обект на друг продукт или да надградите през версия, и го копирайте извън устройството.
