---
title: "Пакетите на Transmitter, байт по байт"
description: "Прочетете NetworkMessage и DataSetMessage, които изпраща HotLoop Transmitter, байт по байт, със секциите от OPC 10000-14 и 10000-6, които определят всеки."
---

Всеки байт по-долу идва от OPC 10000-14 (Част 14, PubSub) версия 1.05 и OPC 10000-6 (Част 6, съпоставяния). Прочетохме и двата на reference.opcfoundation.org на 2026-10-31. Номерата на секциите са тези, които отваряте, когато някой байт изглежда грешен. Нищо тук не е научено от пакетите на друг доставчик.

Един публикуващ блок изпраща един NetworkMessage на интервал на публикуване. NetworkMessage носи един DataSetMessage, Data Key Frame, така че всяко съобщение съдържа всяко поле. От 1.1.0 всяко съобщение носи времева марка от часовника на PLC, и в NetworkMessage, и в DataSetMessage, освен ако `bTimestamp` е FALSE, като тогава байтовете са точно тези от 1.0.0. Таблиците показват и двата случая: редовете, отбелязани като с марка, има само когато времевата марка е включена.

Всички стойности от няколко байта са little endian, както е определен двоичният формат на OPC UA; блокът ги записва байт по байт, така че редът на байтовете на хоста няма значение.

## NetworkMessage (част 14, 7.2.4.4.2)

| Байтове | Стойност | Значение |
|---|---|---|
| 1 | `F1` | UADPVersion 1 в битове 0 до 3. UADPFlags в битове 4 до 7: PublisherId (бит 4), GroupHeader (бит 5), PayloadHeader (бит 6) и ExtendedFlags1 (бит 7), всички налични |
| 1 | `21` с марка, `01` без марка | ExtendedFlags1: тип на PublisherId 001 = UInt16 в битове 0 до 2, Timestamp (бит 5) при марка. Няма DataSetClassId, няма заглавка за сигурност, няма PicoSeconds, няма ExtendedFlags2 |
| 2 | PublisherId | `uiPublisherId` |
| 1 | `0F` | GroupFlags: налични WriterGroupId, GroupVersion, NetworkMessageNumber и SequenceNumber |
| 2 | WriterGroupId | `uiWriterGroupId` |
| 4 | GroupVersion | `udiGroupVersion` |
| 2 | NetworkMessageNumber | винаги 1, защото 0 е невалидно |
| 2 | SequenceNumber | брои изпратените съобщения, след 65535 започва отначало |
| 1 | Count | винаги 1 (заглавка на полезния товар, 7.2.4.5.2) |
| 2 | DataSetWriterId | `uiDataSetWriterId` |
| 8 | Timestamp, само с марка | Timestamp на NetworkMessage (7.2.4.4.2), DateTime (част 6, 5.2.2.5): тактове от 100 ns от 1601-01-01 00:00:00 UTC като Int64. Идва след заглавката на полезния товар и преди DataSetMessage |

Тъй като Count е 1, полезният товар няма масив Sizes. Блокът не изпраща фрагментирани съобщения, съобщения за откриване, промотирани полета или заглавка за сигурност, и приемник, който изисква някое от тях, не се обслужва от тази версия.

## DataSetMessage (част 14, 7.2.4.5.4 и 7.2.4.5.5)

| Байтове | Стойност | Значение |
|---|---|---|
| 1 | `69` Variant, `6B` RawData; с марка `E9` и `EB` | DataSetFlags1: валидно (бит 0), кодиране на полетата (битове 1 и 2: 00 Variant, 01 RawData), пореден номер (бит 3), ConfigurationVersion major (бит 5) и minor (бит 6) и DataSetFlags2 (бит 7) при марка. Статусът липсва. Без марка DataSetFlags2 също липсва и типът е подразбиращият се, Data Key Frame |
| 1 | `10`, само с марка | DataSetFlags2: тип съобщение 0 (Data Key Frame) в битове 0 до 3, Timestamp (бит 4) |
| 2 | Пореден номер на DataSetMessage | брои изпратените съобщения, след 65535 започва отначало |
| 8 | Timestamp, само с марка | Timestamp на DataSetMessage (7.2.4.5.4), същият DateTime като този на NetworkMessage, след поредния номер |
| 4 | ConfigurationVersion major | `udiConfigMajor` |
| 4 | ConfigurationVersion minor | `udiConfigMinor` |
| 2 | FieldCount | само Variant. Пропуска се при RawData (7.2.4.5.5) |
| ... | полетата | в реда, в който са добавени |

## Няколко DataSetMessage в един NetworkMessage

След `AddDataSet` Count в PayloadHeader е броят на DataSet-овете и изброява всеки DataSetWriterId, а полезният товар започва с масива Sizes, по един UInt16 размер в байтове за всеки DataSetMessage (7.2.4.5.3), последван от DataSetMessage-ите един след друг. DataSet 1 използва собствените writer id, пореден номер и ConfigurationVersion на блока; всеки друг DataSet има свой writer id, главна версия и пореден номер на DataSetMessage. Timestamp на NetworkMessage и на всеки DataSetMessage са един и същ момент. Без `AddDataSet` съобщението е точно каквото е било, Count 1 и без Sizes.

## Делта кадрите и KeepAlive изпращат само това, което се е променило

С `bDeltaFrames` типът на DataSetMessage в DataSetFlags2 (битове 0 до 3) е 0 за ключов кадър, 1 за Data Delta Frame и 3 за KeepAlive, а битът за Timestamp остава както преди. Първо излиза ключов кадър, след това на всеки `uiKeyFrameEvery` съобщения. Между тях блокът сравнява променливата на всяко поле (и статуса му) с това, което е носило последното съобщение: делта кадърът е `FieldCount` на променените полета (UInt16), след това за всяко неговият `FieldIndex` с отчитане от нула (UInt16) и неговият Variant; когато нищо не се е променило, съобщението е KeepAlive, заглавката на DataSetMessage без полезен товар. KeepAlive носи поредния номер на следващия DataSetMessage и не го изразходва, докато поредният номер на NetworkMessage го отчита. RawData DataSet-овете винаги изпращат ключови кадри.

## Времевият печат идва от часовника на самия PLC

Блокът чете часовника в реално време на PLC веднъж на съобщение с `SysTimeRtcHighResGet` (системната библиотека SysTimeRtc, която осигурява средата за изпълнение), което са милисекунди от 1970-01-01 UTC, и записва `milliseconds * 10000 + 11644473600 * 10000000` като DateTime. И двата времеви печата в съобщението са тази единствена стойност. Ако средата за изпълнение не може да отговори на повикването с висока разделителна способност, или `bHighResTimestamp` е FALSE, чете `SysTimeRtcGet` (цели секунди) и записва `(seconds + 11644473600) * 10000000`, както правеше 1.1.0. От това следват две неща:

* Разделителната способност е една милисекунда (`bStampHighRes` казва кой часовник е използвало последното съобщение). При връщането към цели секунди получателят вижда един и същ печат на всяко съобщение в рамките на секундата.
* Времето е толкова вярно, колкото е часовникът на PLC. Контролер с ненастроен часовник слага на съобщението си 1970. Когато часовникът не може да се прочете (`diLastClockResult` не е 0), съобщението излиза без марка, което част 14 позволява, вместо да не излезе изобщо.

Увеличавайте `udiConfigMajor` всеки път, когато списъкът с полета се променя. Приемник, който пази разположение по версия, тогава може да откаже съобщение, изградено за друг списък, вместо да го декодира погрешно.

## Полета, кодиране Variant (част 6, 5.2.2.16)

Всяко поле е байт EncodingMask, а след него стойността. Битове 0 до 5 на маската са идентификаторът на вградения тип (част 6, 5.1.2, таблица 1), а бит 7 казва, че стойността е масив, като в такъв случай преди елементите стои брой на елементите като Int32.

| Тип в PLC | Идентификатор на тип | Байтове на стойността |
|---|---|---|
| BOOL | 1 Boolean | 1, `00` или `01` |
| SINT | 2 SByte | 1 |
| USINT, BYTE | 3 Byte | 1 |
| INT | 4 Int16 | 2 |
| UINT, WORD | 5 UInt16 | 2 |
| DINT | 6 Int32 | 4 |
| UDINT, DWORD | 7 UInt32 | 4 |
| LINT | 8 Int64 | 8 |
| ULINT, LWORD | 9 UInt64 | 8 |
| REAL | 10 Float | 4, IEEE 754 |
| LREAL | 11 Double | 8, IEEE 754 |
| STRING | 12 String | дължина Int32 в байтове, после UTF-8 (5.2.2.4) |
| поле със статус Bad или Uncertain (`SetStatus`) | 19 StatusCode | 4, UInt32 статусът, вместо стойността (само Variant) |
| WSTRING | 12 String | Int32 дължина в байтове, след това UTF-8 (5.2.2.4) |
| TIME | 7 UInt32 | милисекунди, така се съхранява TIME в CODESYS |

STRING в CODESYS съхранява по един байт на символ. Байтовете до `7F` са ASCII и излизат непроменени. Байтовете над `7F` се четат като ISO 8859-1 и се записват в двубайтовата им UTF-8 форма. Това е предположение за кодовата страница на PLC и е единственото място, където блокът тълкува текст.

WSTRING в CODESYS е UTF-16 и не изисква предположение: всяка 16-битова единица се записва като UTF-8 (един, два или три байта), правилно оформена сурогатна двойка става един четирибайтов знак, а единичен сурогат става U+FFFD, така че текстът винаги е валиден UTF-8. В RawData MaxStringLength на `WSTRING(N)` е `3 * N` байта, най-многото, което може да заеме.

## Полета, кодиране RawData (част 14, 7.2.4.5.11)

Без маска и без брой: всяко поле е просто своята стойност, по ред, така че приемникът трябва да знае разположението. Част 14 казва, че полетата се "handled like a Structure DataType", затова всяка стойност се кодира така, както е поле на Structure в част 6.

* **Скаларите** са своите байтове на стойността, както в таблицата за Variant, без маска.
* **Масивите** са брой елементи като Int32 и после елементите (част 6, 5.2.5: "One dimensional Arrays are encoded as a sequence of elements preceded by the number of elements encoded as an Int32 value"). Блокът винаги изпраща всеки елемент, който му е даден, така че броят е равен на декларирания размер на масива и след него няма допълване.
* **Низовете** са дължина Int32 в байтове и байтовете UTF-8, после нулеви байтове до MaxStringLength, така че полето е винаги 4 + MaxStringLength байта (7.2.4.5.11: "the field shall be padded with bytes with value zero"). Блокът използва N от `STRING(N)` като MaxStringLength, в байтове. По-дълъг текст се отрязва на граница на символ, защото полето не може да расте. Метаданните на полетата на приемника трябва да носят същия MaxStringLength и запис ArrayDimensions за всеки масив.

Това е четенето на собствения референтен стек на OPC Foundation. В UA-.NETStandard (commit `fcfc84eab5c105780d7268474a47d344d100aca1`) `src/Opc.Ua.PubSub/Encoding/Uadp/UadpBinaryReader.cs`, редове 389 до 403, казва, че низът се "read like a Structure field (Int32 length prefix and value) from a fixed-size 4 + MaxStringLength byte block whose remainder is zero padding", а за масив "the array's Part 6 length (or dimensions) prefix gives the actual element count and the block is padded to product(arrayDimensions) elements". `TryReadPaddedArray` на редове 593 до 648 го реализира, а `tests/Opc.Ua.PubSub.Tests/Encoding/Uadp/UadpRawDataPaddingTests.cs` го проверява. `docs/PROOF.md` съдържа останалото.

## Всяко съобщение се побира в един пакет

Блокът изгражда съобщението в буфер от 1472 байта: 1500 байта Ethernet полезен товар минус 20 за IP и 8 за UDP, така че съобщението никога не се фрагментира. Списък с полета, който не се събира, поставя блока в `ConfigError` с грешка `TooBig`; не се отрязва. Масив REAL от 250 елемента в кодиране Variant е 1005 байта, така че съобщение с този масив плюс заглавката се събира, а две не.
