---
title: "天气与气象站"
description: "屋顶气象站作为一个实体，露点、热指数和风寒由盒子直接算出，不调用任何云服务。"
---

工厂屋顶上的气象站，在界面上显示为一个整体。HotLoop 不会为了知道下雨了而给谁打电话，因为气象站自己会说。Ecowitt 或 Tempest 通过 MQTT 报告，Davis 或 Vaisala 通过 Modbus 报告，其他的通过 OPC UA 报告。其中任何一个的读数，本来就是变量。气象实体就是一个气象站的各个变量，各司其职。这些角色是气温、湿度、气压、风、雨和日照。

没有气象服务，没有 API 密钥，也不需要互联网。上行链路三周前就断了的站点，仍然显示它自己屋顶上的温度。太阳在哪里，见[太阳](/zh-hans/iot/sun/)。HotLoop 根据站点的纬度和经度算出它，所以根本不需要气象站。

## 通过给变量命名，建一个气象站

admin 像建一台电机那样建一个气象实体（见[实体](/zh-hans/iot/entities/#复合设备)）：给变量命名。在 Entities 界面上，选择 New equipment，再选择 Weather。或者使用 API：

```json
POST /api/entities
{
  "domain": "weather",
  "name": "Roof station",
  "bindings": [
    {"role": "temperature", "device_id": "roof", "tag_name": "Temp"},
    {"role": "humidity",    "device_id": "roof", "tag_name": "Humidity"},
    {"role": "wind_speed",  "device_id": "roof", "tag_name": "Wind"},
    {"role": "wind_bearing","device_id": "roof", "tag_name": "Bearing"}
  ]
}
```

只有 `temperature` 是必需的。没有雨量计的气象站没有 `rain_rate`，也不显示雨量行。每个角色接受一个数值变量，而且没有一个会被写入。气象站只被读取，从不被下命令，所以没有变量需要启用，实体也不接受服务。

| 角色 | <span class="sr-only">详情</span> | 生成的属性 |
|---|---|---|
| `temperature` | 必需，即状态 | `unit_of_measurement` |
| `humidity` | 相对湿度，百分比 | `humidity` |
| `pressure` | 气压，使用变量的单位 | `pressure` |
| `wind_speed` | 平均风速 | `wind_speed` |
| `wind_gust` | 最近最强的阵风 | `wind_gust` |
| `wind_bearing` | 风的来向，0 到 360 度 | `wind_bearing` |
| `rain_rate` | 现在的降雨强度 | `rain_rate` |
| `rain_today` | 午夜以来的降雨量 | `rain_today` |
| `solar_radiation` | 传感器上的日照，通常为 W/m² | `solar_radiation` |
| `uv_index` | 紫外线指数 | `uv_index` |

每个属性还带有 `<name>_unit`，写明它的变量的单位。界面无需猜测气压是 hPa 还是 inHg。

## 露点、热指数和风寒，在设备上算出

气象站很少发送这三个值，所以 HotLoop 根据它自己的读数把它们算出来：

| 属性 | 来源 | 方法 |
|---|---|---|
| `dew_point` | 温度、湿度 | Magnus 公式（Sonntag 1990），与 0 到 30 °C 的湿度计算表核对 |
| `heat_index` | 温度、湿度 | 美国国家气象局（NWS）的 Rothfusz 回归及其公布的两项修正。仅在 80 °F（26.7 °C）及以上存在，因为 NWS 到此不再使用它 |
| `wind_chill` | 温度、风速 | NWS 2001 年的指数。仅在 50 °F（10 °C）或以下且风速超过 3 mph 时存在，这是它拟合的范围 |

它们以气温自己的单位返回。以华氏度计的气象站，得到的露点也是华氏度。HotLoop 会转换这些单位，并从变量的单位读取它们：

* 气温：°C、°F 和 K。
* 风：m/s、km/h、mph、节和 ft/s。

没有单位的气温变量不会靠猜测来转换。实体自己的 `unit_of_measurement` 可以说明它是什么，两者都没有时，就不会据此算出任何东西。

缺少热指数或风寒，不是故障：

* 低于 80 °F 时，没有热指数。
* 在平静或温暖的空气里，没有风寒。

卡片上两者都没有对应的行。

## 缺失的读数绝不会显示为零

气象实体绝不乐观，也绝不用一个数字填补空缺：

* 没有绑定的传感器不是一行。
* 此刻无法读取的已绑定传感器，会在 `unavailable` 里点名，并从属性里去掉。它的变量可能是坏值，它的设备可能停机，或者还没有任何数据到达。卡片会在它的数字应在的位置写 **Unavailable**。
* 不可能是测量值的读数，也同样处理。高于 105% 的湿度就是一例。0 到 360 度之外的方位，以及负的降雨量或风速，也是。
* 雾中传感器读到的 101 或 102 的湿度，显示为 100。日射计在夜里出现的微小负读数，显示为 0。
* 由不可用的读数算出的值，也是不可用的，并且会点名。没有湿度，就没有 `dew_point` 和 `heat_index`。
* 如果无法读取气温，状态是 `unknown`。设备停机时是 `unavailable`。卡片的其余部分，仍然显示其他传感器所说的内容。

## 一块磁贴显示气象站给出的每一项读数

一个气象站是 Entities 界面上的一块磁贴。它用大字显示气温，然后按固定顺序，为每项读数一行：

* 湿度。
* 气压。
* 风和风向。
* 阵风。
* 雨强和今日雨量。
* 日照和紫外线指数。
* 露点、热指数和风寒。

气温带有通常的趋势线。这张卡片以界面所具有的每一种语言显示，在阿拉伯语里从右向左排版。

## 智能体通过五个 MCP 工具读取和建立气象站

智能体使用每个实体都有的工具，再加上一个列出气象站所接受内容的工具：

| 工具 | 作用 |
|---|---|
| `list_composite_entities` | 读取 `create_entity` 能创建什么，每个域及其角色，哪些必需，哪些由服务写入。天气有十个角色，一个必需，没有服务 |
| `create_entity` | 由变量创建气象站，如同 `POST /api/entities`。和所有更改一样，需要理由和 MCP 写入开关 |
| `get_states` | 读取一座：状态是温度，模型读到的文本在旁边列出所有属性，包括 `unavailable` |
| `list_entities` | 用 `domain: weather` 查找气象站 |
| `delete_entity` | 删除一座 |

对气象实体调用 `call_service` 会被拒绝，因为它不接受服务。

## 您能从气象站得到什么

* **您自己气象站的读数。** 天气就是您的气象站测得的内容，中间没有预报服务。
* **历史属于变量。**磁贴上的趋势线是气温变量的。其他每个变量，和别的变量一样，都在历史库里。
* **气象站先以变量到来。** 先添加它的设备（MQTT、Modbus 或 OPC UA），再绑定变量。
