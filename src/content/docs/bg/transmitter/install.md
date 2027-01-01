---
title: "Инсталиране на HotLoop Transmitter"
description: "Инсталирайте библиотеката в хранилището на CODESYS, добавете я към проекта и отстранете всяка грешка на блока с помощта на таблицата."
---

Нужни са ви CODESYS 3.5 SP22 или по-нов и runtime, чийто target има компонентите SysSocket и SysTimeRtc. Runtime-ите CODESYS Control за Linux SL имат и двата. SysTimeRtc е нов във версия 1.1.0 и дава времевия печат.

## Инсталирайте всичко наведнъж с CODESYS Installer

От 1.1.0 насам изданието включва и `HotLoopTransmitter-1.3.0.package`, който ще намерите на https://hotloop.io/hotloop-transmitter/1.3.0/HotLoopTransmitter-1.3.0.package. Инсталирайте го с CODESYS Installer в IDE: Tools, CODESYS Installer. Или пропуснете прозореца и използвайте командния му ред, `PackageManagerCLI.exe --profile="<your profile>" --install=<file>.package --targetProfiles="<your profile>"`. Installer поставя библиотеката в хранилището на този профил, под компанията HotLoop. След това минете към стъпка 3 по-долу. Пакетът е същата библиотека като файла `.library`, в ZIP, който Installer чете, така че и двата пътя дават една и съща библиотека.

## Инсталирайте от файла на библиотеката, стъпка по стъпка

1. Изтеглете `HotLoopTransmitter-1.3.0.library` от https://hotloop.io/hotloop-transmitter/1.3.0/HotLoopTransmitter-1.3.0.library и го проверете със `SHA256SUMS` в същата папка (`sha256sum -c SHA256SUMS`).
2. В IDE на CODESYS: Tools, Library Repository, Install, изберете файла. Вече е в хранилището под компанията HotLoop.
3. В проекта си отворете Library Manager на приложението, Add Library и изберете HotLoop Transmitter. SysSocket, SysTimeRtc и техните интерфейсни библиотеки идват с нея като зависимости и не изискват нищо от вас.
4. Декларирайте `HLTX.FB_HLTX_Publisher`, добавете полетата си и го викайте на всеки цикъл (README има примера).
5. Заредете в контролера. Местоназначението трябва да е достъпно от мрежата на контролера; за multicast суичовете в мрежата трябва да пренасят групата.

Файлът `.compiled-library` е същата библиотека без изходния си код. Инсталирайте него, за да остане Structured Text скрит в Library Manager. Намира се в същата папка като `HotLoopTransmitter-1.3.0.compiled-library`.

Всеки UDP слушател на целевия порт показва какво пристига. Малка програма на Go върши работа, защото слуша на порт или се присъединява към multicast група. Отпечатва всяка датаграма като ред JSON с нейния шестнадесетичен запис.

## Добавете HotLoop Alarms за собствените аларми на PLC

От 1.2.0 същата папка съдържа и `HotLoopAlarms-1.0.0.0.library` и `HotLoopAlarms-1.0.0.0.compiled-library`. Това е библиотеката за собствените аларми на PLC. Инсталирайте която и да е от тях по същия начин като библиотеката Transmitter и я добавете към Library Manager на приложението. Проектът се нуждае от Alarm Configuration, а HotLoop 4.23.6 и по-нови четат блока.

## Отстранете грешка на блок с помощта на таблицата

| `eError` | Значение | Какво да направите |
|---|---|---|
| `NoFields` | не е добавено поле | извикайте метод `Add` преди да разрешите |
| `BadInterval` | `tPublishingInterval` е под 1 ms | задайте го |
| `BadAddress` | `sDestination` не е IPv4 адрес с точки | поправете го |
| `SocketCreate`, `SocketOption` | runtime отказа извикване на сокет; `diLastSocketResult` съдържа кода му | блокът опитва отново сам след `tRetry` |
| `TooBig` | полетата не се побират в 1472 байта | публикувайте по-малко или използвайте два публикуващи блока с различни writer id |
| `BadField` | запазен адрес е изчистен | `Clear()` и добавете полетата отново |
