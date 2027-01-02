---
title: "Shelly 设备"
description: "用地址添加任意世代的 Shelly。每个开关、灯、卷帘、输入、电表和传感器都成为变量，中间没有云。"
---

插上一台 Shelly，把它的地址告诉 HotLoop。它的每一个开关、灯、卷帘、输入、电表和传感器，都会出现为变量。中间没有代理，也没有云。在墙上拨一下继电器，HotLoop 在同一刻就能看到。

每一代都能用。Gen2、Gen3 和 Gen4 设备使用 HotLoop 的原生连接，也就是一次 HTTP 调用加上一个实时 websocket。最初的 Gen1 设备则通过它们自己的 HTTP 接口读取，涵盖 Shelly 1、1PM、2.5、Plug S、Dimmer 以及第一批产品里的其余型号。

## 三步添加一台 Shelly

1. 添加一个协议为 `shelly` 的设备，填上 Shelly 的主机名或 IP 地址。
2. 如果您在它上面设置了登录，就把 `{"password":"..."}` 放进设备选项。用户名是 `admin`。Gen2 及更新的设备以它自己的摘要登录来应答，Gen1 设备则用 Basic。
3. 变量会在下一次轮询时自动添加。在有人启用之前，没有任何东西被启用为可写。

## 每个组件都变成您期望的变量

| 组件 | 变量 |
|---|---|
| 开关（Gen2+） | `switch:0.output`, `.apower`, `.voltage`, `.current`, `.freq`, `.pf`, `.aenergy.total`, `.temperature.tC` |
| 继电器（Gen1） | `relay:0.output`, `.overpower` |
| 电表 | `meter:0.power`、`.total`（Gen1）、`pm1:0.apower` 和 `em:0.total_act_power`（Gen2+）、Gen1 EM 或 3EM 的 `emeter:0.power` |
| 灯和调光器 | `light:0.output`, `.brightness` |
| 卷帘或盖板 | `cover:0.current_pos`（Gen2+）、`roller:0.current_pos`（Gen1） |
| 输入 | `input:0.state`，Gen1 上还有 `event_cnt` |
| 传感器 | `temperature`, `humidity`, `illuminance`, `smoke`, `flood`、电池电量 |
| 设备本身 | `sys.uptime`, `wifi.rssi` |

设备不发送的字段不会成为变量。所以没有电表的 Shelly 就没有功率变量。

Gen1 设备的电能计数器按瓦分钟计数，和其他所有设备一样，以 Wh 给出。

## 启用一个变量，HotLoop 就通过 Safe writes 发送命令

为写入启用一个变量，HotLoop 就像任何其他写入一样，通过 Safe writes 发送命令。这涵盖开关或继电器的 `output`，以及灯的 `output` 和 `brightness`，也涵盖卷帘的 `current_pos` 和温控器的目标值。写入设备会拒绝的值，比如亮度 140，在发出之前就会被拒绝。

## 变化在发生的那一刻就到达变量

Gen2 及更新的 Shelly 会保持一个到 HotLoop 的 WebSocket。任何组件的变化都会立刻到达变量。按键动作（"input:0 double push"）记在设备名下的日志簿里。只要 WebSocket 在线，常规轮询对 Shelly 就没有任何开销。如果 WebSocket 断了，HotLoop 会通过 HTTP 读取设备直到它恢复。所以变量不会因为没人看到的原因而过期。
