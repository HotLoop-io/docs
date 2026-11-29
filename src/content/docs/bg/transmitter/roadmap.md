---
title: "Пътна карта на Transmitter"
description: "Какво предлага HotLoop Transmitter днес, версия по версия, от първия блок за публикуване до делта кадрите."
---

Какво предлага HotLoop Transmitter днес, версия по версия.

## Издадено в 1.3.0

* Времеви печати до милисекунда, от високата разделителна способност на часовника. `bHighResTimestamp` връща към цели секунди.
* WSTRING полета, изпращани като UTF-8 във Variant и RawData (`AddWString`).
* Статус на поле, така че стойност Bad да се изпраща като Bad (`SetStatus`).
* Няколко DataSetMessage в един NetworkMessage, с масива Sizes, така че една дейтаграма да носи повече от един writer (`AddDataSet`).
* Data Delta Frames и KeepAlive съобщения, за да се намалят байтовете на почти постоянен набор от данни. Включва се с настройката `bDeltaFrames`.

## Издадено в 1.2.0

* HotLoop Alarms (`alarms/`), библиотека, която чете активните, чакащите и потвърдените аварии на мениджъра на аварии на CODESYS в обикновени променливи и изпълнява потвърждението, което HotLoop записва обратно. Изпълнена е на истинската среда 4.22.0.0 и списъкът с аварии на HotLoop я прочете.

## Издадено в 1.1.0

* Времеви марки в DataSetMessage и NetworkMessage от часовника за реално време на PLC, включени по подразбиране; `bTimestamp` ги изключва.
* Библиотеката като `.package` за CODESYS, инсталирана чрез CODESYS Installer.

## Издадено в 1.0.0

* Един публикуващ блок, `FB_HLTX_Publisher`: един NetworkMessage на интервал на публикуване, един DataSetMessage, Data Key Frame, UADP през UDP, от Structured Text върху SysSocket.
* Кодиранията на полета Variant и RawData.
* Полета BOOL, SINT, USINT, INT, UINT, DINT, UDINT, LINT, ULINT, REAL, LREAL, STRING и TIME и масиви от всички освен STRING, и в двете кодирания.
* Unicast и multicast местоназначения, publisher id, writer group id, dataset writer id, интервал на публикуване, версия на групата и версия на конфигурацията, всички задавани като входове на блока.
* Неблокиращо изпращане, ограничена цена на извикване, броячи за изпратени, отказани и пропуснати и състояние на грешка, което никога не води до отказ на приложението.

## Следва

- **ARM64 runtime на CODESYS.** Transmitter ще работи като приложение на CODESYS Control for Linux ARM64 runtime, изтеглено от IDE на arm64 устройство.
- **Още runtime и процесори на CODESYS.** Публикуващият ще работи на още runtime и семейства процесори на CODESYS, до runtime Control for Linux SL 4.22.0.0, на който работи днес.
- **Big-endian процесори.** Transmitter ще публикува верни стойности от big-endian процесори.
- **Multicast през заводска мрежа.** Публикуващият ще изпраща към multicast група, която получатели на други хостове и други сегменти четат.
- **Собственият възел на клиент.** Transmitter ще работи на PLC възела на клиент и ще публикува стойностите на този завод към HotLoop.
