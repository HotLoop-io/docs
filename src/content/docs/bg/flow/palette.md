---
title: "Палитрата с възли"
description: "Всеки тип възел, който Flow доставя, обозначен като пълен, частичен, различаващ се или само за Flow, с разликата от Node-RED записана."
---

**117 типа възли за съобщения и още 39 за диаграми на FlowLab.**

| Категория | Възли |
|---|---|
| Общи | inject, debug, complete, catch, status, link in, link out, comment, junction |
| Функция | function, switch, change, range, template, delay, trigger, exec, rbe |
| Мрежа | ntfy out, gotify out, discord out, discord bot out, kafka out, mqtt in/out, http in, http response, http request, websocket in/out, tcp in/out, tcp request, udp in/out, modbus read/write, s7 read/write, ethernetip read/write, opcua read/write/subscribe, sparkplug in/out/command, hotloop in/state/script/recipe, mcp tool/result/client, e-mail, и възлите modbus-read/getter/flex-getter/write/flex-write/server на Node-RED |
| Последователност | split, join, sort, batch |
| Парсер | csv, html, json, xml, yaml |
| Съхранение | file, file in, watch, influxdb out, postgres, postgresql |
| Glass (dashboard възлите на Node-RED) | ui_text, ui_numeric, ui_button, ui_switch, ui_text_input, ui_led, ui_gauge, ui_chart, ui_template, и ui_base, ui_tab, ui_group, ui_link и ui_spacer, които подреждат страницата |
| Откриване | scan, netinfo, за инвентаризиране на OT сегмент |
| Конфигурация | hotloop-flow-ntfy, hotloop-flow-gotify, hotloop-flow-discord-bot, hotloop-flow-kafka, mqtt-broker, websocket-listener, websocket-client, influxdb, postgres, modbus, s7, ethernetip, opcua, sparkplug, hotloop, mcp-server, modbus-client, postgreSQLConfig |
| FlowLab | constant, math, compare, logic, wait, bundle, field, build array, while loop, for loop, body in, body out, serial port, serial read, serial write, parse reading, stable value, log to text file, log to TDMS file, statistics, integral, derivative, filter, read DAQ task, mqtt out, postgres out, control, indicator, chart |

Редът за FlowLab е различен вид възел. Той работи в раздел, който е диаграма, където възелът се изпълнява веднъж, когато всеки вход има стойност. Той никога не приема съобщение. Какво е FlowLab и как работят циклите, проводникът за грешки, панелът и дебъгерът му е в [FlowLab](/bg/flow/flowlab/). Един файл с потоци, а с него и един набор диаграми, може да бъде изпратен до всяка инсталация на Flow, която тенант изпълнява в EmberNET. Всяка се проверява и провалилата се се връща: [Изпращане към станциите на тенант](/bg/flow/stations/). Две инсталации могат да споделят работата на една, с лизинг и ограда върху всеки запис към оборудването, така че пише само една: [Гореща резерва с лизинг](/bg/flow/failover/).

## Известяване на хората и Kafka

Пет възела изпращат другаде това, което носи едно съобщение, и предават съобщението нататък. Те са **ntfy out**, **gotify out**, **discord out** (уебхук), **discord bot out** и **kafka out**. Те ползват същите настройки, с които HotLoop core изпраща своите аларми и събития. Завод, който вече има тема в ntfy, приложение в Gotify, уебхук в Discord или клъстер Kafka, насочва Flow към същите.

- **ntfy.** Конфигурационен възел на сървър държи адреса, после токен за достъп или потребителско име и парола, или нищо за сървър, който позволява на всеки да публикува. Всеки възел добавя тема, заглавие, приоритет (от min до max или `msg.priority`), тагове и адрес за щракване. Празна тема или заглавие взема `msg.topic` или `msg.title`. На публичен сървър темата е единствената тайна, която има, затова Flow я държи извън всяка грешка и състояние.
- **Gotify.** Конфигурационен възел на сървър държи токена на приложението, а всеки възел добавя заглавие и приоритет от 0 до 10.
- **Уебхук на Discord.** URL на уебхука е цялата идентификационна данна, върху възела. Той никога не се показва в състояние, дневник или грешка, дори в мрежова грешка, която назовава адреса. Заглавие или цвят прави съобщението embed. Съдържанието се отрязва на 2,000 знака, а описанието на embed на 4,096, броени както ги брои Discord. Нищо в съобщението не може да извика никого.
- **Discord бот.** Конфигурационен възел за бот с неговия токен, и за всеки възел ID на канал (или `msg.channel`). Публикува като бота и изисква ботът да е в канала с право да изпраща.
- **Kafka out.** Конфигурационен възел на клъстер държи брокерите, SASL PLAIN или SCRAM-SHA-256 или SCRAM-SHA-512 и TLS. Всеки възел добавя тема и незадължителен ключ. Стойността е `msg.payload`, като текст или като JSON, когато не е текст. Съобщението се предава, след като клъстерът го потвърди от всяка синхронизирана реплика. Използва franz-go, клиента, който ползва изходът Kafka на core.

Сървър, който отказва, казва защо в грешката на възела, без нищо от изпратеното. Ограничение на честотата се изчаква веднъж, колкото казва сървърът до една минута, и след това съобщението се проваля. Няма възел за Slack и Teams, нито за UADP: HotLoop приема UADP, а Flow чете тези стойности през възлите на HotLoop.

Доказано срещу истински ntfy, истински Gotify и истински Redpanda: възелът публикува и сървърът се пита какво съдържа. Възлите за Discord следват документираното API на Discord за уебхукове и ботове.

`scan` претърсва CIDR диапазон и разпознава крайни точки на Modbus и EtherNet/IP. `netinfo` съобщава интерфейсите, които средата за изпълнение реално вижда, а в режим macvlan така потокът открива собствения си адрес в OT VLAN. Възлите Modbus TCP, S7, EtherNet/IP, OPC UA и Sparkplug B вече могат да говорят с онова, което намери `scan`, и са в следващия раздел.

Един дескриптор на Go за всеки тип възел декларира свойствата, портовете, стойностите по подразбиране и помощния текст. Редакторът рисува диалога от него, така че възел не може да излезе с диалог, който не съвпада със средата за изпълнение.
