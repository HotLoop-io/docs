---
title: "ONVIF 摄像机"
description: "用地址和登录信息添加任何 ONVIF 摄像机、编码器或 NVR。视频流、快照、云台转动以及移动和破坏事件都会成为变量。"
---

任何支持 ONVIF 的 IP 摄像机、编码器或 NVR，凭地址和登录信息即可加入 HotLoop。你会得到它的品牌和固件。你会得到每个配置文件的实时流地址和快照，以及云台的水平、俯仰和变焦。摄像机自身的事件（移动、破坏、数字输入）会成为变量。它们在发生的那一秒就进入日志簿。有人可以允许摄像机转动、转到预置位或停止。HotLoop 里的报警也能做同样的事。

## 查找摄像机

`POST /api/onvif/discover` 从每个网络接口发出标准的 ONVIF 探测。它列出每台应答的摄像机：它的地址、名称、硬件和所支持的配置文件（S、T、G）。它不会添加任何东西。把你想要的摄像机作为协议为 `onvif` 的设备添加即可。

## 添加一台

1. 添加一个协议为 `onvif` 的设备，地址为摄像机的地址。使用 `192.168.1.50`、`192.168.1.50:8080`，或完整的设备服务 URL。
2. 把登录信息放进设备选项：`{"username":"...","password":"..."}`。密码和所有设备密码一样加密存储。
3. 变量会自动添加。在有人允许之前，没有任何东西可以写入。

HotLoop 用你给出的地址访问摄像机的每一项服务。NAT 后面或容器里的摄像机常常报告一个别人无法访问的地址。如果摄像机的服务确实分布在不同的主机上，请添加 `"keepXAddrHosts":true`。

## 您得到什么

| 变量 | 含义 |
|---|---|
| `device.manufacturer`, `.model`, `.firmware`, `.serial`, `.hardware_id`, `.online` | 摄像机是什么，以及它是否应答了最近一次轮询 |
| `profile.<token>.stream_uri`, `.snapshot_uri`, `.encoding`, `.width`, `.height` | 每个媒体配置文件 |
| `ptz.<token>.pan`, `.tilt`, `.zoom`, `.moving` | PTZ 摄像机指向哪里，采用 ONVIF 自己的 -1 到 1 范围 |
| `event.<topic>\|<source>\|<item>` | 摄像机报告正在发生的事 |

带有 Media2（配置文件 T）的摄像机通过它读取，其余通过 Media 读取。只提供较早的能力调用的摄像机，则通过那个调用读取。

## 转动摄像机

| 写入 | 效果 |
|---|---|
| `ptz.<token>.move` | `"pan,tilt,zoom"` 或 `"pan,tilt,zoom,seconds"`，各速度为 -1 到 1；`"0,0,0"` 或 `"stop"` 为停止 |
| `ptz.<token>.absolute` | `"pan,tilt,zoom"`，转到该位置 |
| `ptz.<token>.goto_preset` | 预置位的名称或令牌 |
| `ptz.<token>.stop`, `.home` | `true`：停止，或回到原位 |

## 图片

`GET /api/onvif/<device>/profiles/<token>/snapshot` 返回摄像机当前的 JPEG，在你请求时用摄像机自己的登录信息获取。Glass 画面可以显示它，自动化规则可以把它附在通知上。

## 事件

HotLoop 订阅摄像机的事件服务并保持订阅有效。摄像机断开后会重新建立。保存状态的摄像机（当前是否有移动、某个输入的电平）会在订阅开始时把状态告诉 HotLoop。所以变量从第一秒起就是正确的。之后的每次变化都记在摄像机名下的日志簿里："Acme Cam-9 RuleEngine/CellMotionDetector/Motion (Rule=MyMotionDetectorRule): IsMotion=true"。

## 录制到节点

摄像机可以录制到节点自己的磁盘上，不向任何地方发送任何内容。把一台摄像机设为录制后，节点会打开它的码流（RTSP，走 TCP，H.264 或 H.265）。它按码流到达的样子写成 MP4 文件。没有 ffmpeg，也不转码。一台摄像机只占用节点它所用的网络和它写满的磁盘。

```
PUT /api/cameras/porch-cam/recording      {"mode":"events","pre_seconds":5,"post_seconds":10,"retention_days":14,"max_gb":20}
```

| 设置 | 含义 |
|---|---|
| `mode` `events` | 每个移动或人员事件一个片段，前面带 `pre_seconds`，后面带 `post_seconds` |
| `mode` `continuous` | 全部，按每个 `segment_seconds` 一个文件保存 |
| `retention_days` | 片段保留多久 |
| `max_gb` | 这台摄像机的片段在磁盘上最多占用的空间；最旧的先删 |
| `profile` | 使用摄像机的哪个配置文件；省略时取其最大的 H.264 或 H.265 画面 |

片段是分片 MP4。它可在浏览器的播放器、VLC 和任何手机上播放。被崩溃或磁盘写满截断的片段会播放到中断处。片段从关键帧开始。事件之前的几秒从它前面的关键帧开始。移动过程中有人走进来，该片段就成了人员片段。整夜都检测到移动的摄像机，每十分钟生成一个片段，而不是一个文件。片段位于 `HOTLOOP_RECORDINGS_DIR` 之下，它在 Chart 中是独立卷里的 `/data/recordings`。每台摄像机有一个文件夹，然后是日期。用 `GET /api/cameras/{id}/clips` 列出。在 `/api/camera-clips/{clip}/video` 播放。用 `POST /api/cameras/{id}/record` 立即请求一个。

### 事件启动流程

每台录制的摄像机都有两个传感器，`binary_sensor.<camera>_motion` 和 `binary_sensor.<camera>_person`：摄像机上报时为开，上报之前状态未知（并非每台摄像机都能检测人员）。对其中之一设置状态触发器的规则，会在摄像机上报的那一刻启动：

```json
{"id":"porch-person","name":"Person at the porch","enabled":true,
 "triggers":[{"type":"state","entityId":"binary_sensor.porch_cam_person","to":"on"}],
 "actions":[{"type":"log_event","params":{"message":"someone is at the porch"}}]}
```

传感器的 `clip` 属性就是正在写入的片段，所以流程可以把它放进消息里。摄像机自己给这些事件起的名字，按其内容来匹配。`CellMotionDetector/Motion` 和 `MotionAlarm` 是移动。名称中含 `Person`、`People` 或 `Human` 的主题是人员。破坏、车辆、人脸或动物都不属于这两者。

Cameras 屏幕（Plant 分组）列出已录制的摄像机及各自此刻看到的画面。它可请求片段、更改或停止摄像机的录制，并列出其片段。它在页面内播放其中一个。它的文字有全部 14 种语言。智能体工具 `record_camera_now` 请求一个片段。其余由 `set_camera_recording`、`delete_camera_recording`、`list_cameras` 和 `list_camera_clips` 完成。[家庭包](/zh-hans/iot/home-pack/)会把每台摄像机的画面和传感器放到单独的 Cameras 屏幕上。

### 保存位置

| 设置 | 默认 | 含义 |
|---|---|---|
| `HOTLOOP_RECORDINGS_ENABLED` | `true` | 录制器；在有摄像机被设为录制之前它什么也不做 |
| `HOTLOOP_RECORDINGS_DIR` | `/data/recordings` | 片段所在位置。在 Helm Chart 中它是独立的卷（`recordings.persistence`，50Gi） |

录制内容按码流到达的样子写入。发送 B 帧的摄像机按它自己的时间戳定时，所以片段按顺序播放。节点通过 TCP 读取摄像机的码流。它和到摄像机的其他连接一样可以穿过 NAT 和 Flux。丢了码流的摄像机会在 2 秒后重新打开，之后间隔逐渐加长，最长一分钟。
