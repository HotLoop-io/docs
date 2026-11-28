---
title: "Профилът"
description: "Единственият вход на HotLoop for CODESYS: JSON файл с ревизия, устройството и променливите му, алармите и един екран, и как го прилага инсталаторът."
sidebar:
  label: "Профилът"
---

Профилът е един JSON файл в Secret в namespace-а на инсталацията, под ключа `profile.json`. Той не е в чарта, нито в образа на инсталатора, така че и двете са общи и публични, и нищо в нито едното не назовава чужди променливи. Дава го този, който инсталира приложението. В EmberNet Store го записва като `<release>-profile`.

Инсталаторът го чете наново при всеки проход, така че по-нов профил достига работеща инсталация без рестарт.

## Формата

| Ключ | Какво съдържа |
|---|---|
| `revision` | Цяло число от 1. Екранът и алармите се заменят само когато то е по-високо от ревизията, която ги е създала. |
| `device` | `id`, `name`, `options` (опциите на конектора, като `browseRoot`, `arrayElements` и `browseMaxNodes`) и `points`, имената на променливите, които HotLoop пази от PLC. |
| `alarms` | Дефиниции на аларми на HotLoop, всяка с `id`. |
| `dashboard` | Един екран на HotLoop, с `id`. [Екранът Glass](/bg/iot/dashboards/) е списък от карти. |

Един профил прави един екран. Прави едно устройство от `device` или няколко от `devices`, което е описано по-нататък.

## Списък от устройства

Профилът може да носи `devices` до `device` или вместо него. Всеки запис е тялото на `POST /api/devices` на HotLoop (`id`, `name`, `protocol`, `address`, `enabled`, `pollIntervalMs`, `timeoutMs` и `config`, собственият блок на протокола) със своите `tags`, дескрипторите, които HotLoop внася за устройството: `name`, `address`, `dataType` и по избор `unit`, `description` и `deviceClass`. Това покрива OPC UA PubSub (UADP) слушател с неговите RawData `dataSets`, OPC UA клиент и няколко устройства в един профил. При всеки проход:

- устройство, което HotLoop няма, се създава, а такова, което има, се оставя, така че редакцията на човек остава, докато `revision` на профила не стане по-висока от тази, която е създала устройството;
- всеки таг на профила, който устройството няма, се внася, само за четене;
- нищо от това не чака OPC UA сървъра на възела, така че слушателят само слуша, а runtime, който е недостъпен или се рестартира, не задържа нищо друго (единичното `device` още чете runtime, а проход с него недостъпен го казва и опитва отново);
- без `devices` профилът работи точно както преди, а когато и двете са налични, прилагат се и двете.

Какво означава за вас: PubSub слушател, например захранван от [HotLoop Transmitter](/bg/transmitter/overview/), се връща конфигуриран сам, без PLC, от който да чете.

## Пример

Това е профилът зад екранните снимки в [прегледа](/bg/codesys/overview/), срещу демонстрационната програма на HotLoop. `GVL_Demo` е списъкът с променливи на демонстрационната програма, а етикетите са измислени.

```json
{
  "revision": 2,
  "device": {
    "id": "line-2",
    "name": "Line 2 PLC",
    "options": {"browseRoot": "Application.GVL_Demo", "arrayElements": 4, "browseMaxNodes": 500},
    "points": ["GVL_Demo.bRun", "GVL_Demo.rTemp", "GVL_Demo.udiCycles", "GVL_Demo.nEcho", "GVL_Demo.rEcho", "GVL_Demo.rReadOnly"]
  },
  "alarms": [
    {"id": "line-2-mixer-hot", "name": "Mixer temperature high", "tagName": "GVL_Demo.rTemp", "condition": "hi", "limit": 20, "deadband": 0.5, "priority": 2, "message": "{device}/{tag} at {value}, limit {limit}"}
  ],
  "dashboard": {
    "id": "line-2-screen", "name": "Line 2", "description": "The Line 2 screen.", "kind": "cards", "roles": [], "homeFor": [], "screens": [],
    "cards": [
      {"id": "t", "type": "value", "title": "Mixer temperature", "w": 3, "h": 2, "config": {"tag": "line-2/GVL_Demo.rTemp", "decimals": 1}},
      {"id": "tr", "type": "trend", "title": "Mixer temperature, last 15 minutes", "w": 6, "h": 3, "config": {"tags": ["line-2/GVL_Demo.rTemp"], "minutes": 15}},
      {"id": "al", "type": "alarms", "title": "Line 2 alarms", "w": 6, "h": 3, "config": {"outstanding": true, "limit": 8}}
    ]
  }
}
```

`tag` на една карта е id на устройството, наклонена черта и името на точката. Видовете карти, условията на алармите и останалите ключове на един екран са същите като в [екраните Glass](/bg/iot/dashboards/) на HotLoop и [HTTP API](/bg/iot/api/).

## Какво прави инсталаторът с него

- **Създава устройството**, ако няма такова, и добавя всяка променлива от `points`, която PLC има, а устройството няма.
- **Никога не пише в PLC.** Всеки таг, който създава, е само за четене, а профилът няма начин да отбележи някой като записваем.
- **Създава алармите и екрана**, когато липсват, и ги заменя само когато `revision` е по-висока от тази, която ги е създала. Промяна, която човек е направил на екрана в HotLoop, затова оцелява, докато нарочно не излезе по-нов профил.
- **Продължава да поглежда.** На всеки пет минути и по-рано след проход, който не е могъл да завърши, защото runtime или HotLoop още не са отговаряли.
