---
title: "ONVIF 摄像机"
description: "用地址和登录信息添加任何 ONVIF 摄像机、编码器或 NVR。视频流、快照、云台转动以及移动和破坏事件都会成为变量。"
---

任何说 ONVIF 的 IP 摄像头、编码器或 NVR，凭地址和登录账号就能加入 HotLoop。您会得到：

* 它的品牌和固件。
* 每个配置文件的实时流地址和快照。
* 云台的水平转动、俯仰和变焦。
* 摄像头自己的事件，在发生的那一秒就成为变量并记入日志簿：移动、遮挡破坏和一个数字输入。

人可以启用一台摄像头，让它移动、转到预置位或停止。HotLoop 里的报警也能做同样的事。

## 一次调用，找出网络上的每一台摄像头

`POST /api/onvif/discover` 从每个网络接口发出标准的 ONVIF 探测。它列出每台应答的摄像机：它的地址、名称、硬件和所支持的配置文件（S、T、G）。它不会添加任何东西。把你想要的摄像机作为协议为 `onvif` 的设备添加即可。

## 三步添加一台摄像头

1. 添加一个协议为 `onvif` 的设备，地址为摄像机的地址。使用 `192.168.1.50`、`192.168.1.50:8080`，或完整的设备服务 URL。
2. 把它的登录信息放进设备选项：`{"username":"...","password":"..."}`。密码和每台设备的密码一样，加密存储。
3. 变量会自动添加。在有人允许之前，没有任何东西可以写入。

HotLoop 用你给出的地址访问摄像机的每一项服务。NAT 后面或容器里的摄像机常常报告一个别人无法访问的地址。如果摄像机的服务确实分布在不同的主机上，请添加 `"keepXAddrHosts":true`。

## 每台摄像头都会给您四组变量

| 变量 | 含义 |
|---|---|
| `device.manufacturer`, `.model`, `.firmware`, `.serial`, `.hardware_id`, `.online` | 摄像机是什么，以及它是否应答了最近一次轮询 |
| `profile.<token>.stream_uri`, `.snapshot_uri`, `.encoding`, `.width`, `.height` | 每个媒体配置文件 |
| `ptz.<token>.pan`, `.tilt`, `.zoom`, `.moving` | PTZ 摄像机指向哪里，采用 ONVIF 自己的 -1 到 1 范围 |
| `event.<topic>\|<source>\|<item>` | 摄像机报告正在发生的事 |

带有 Media2（Profile T）的摄像头通过它读取，其余的通过 Media 读取。只提供较旧的 capabilities 调用的摄像头，通过那个读取。

## 用写入来移动摄像头

| 写入 | 效果 |
|---|---|
| `ptz.<token>.move` | `"pan,tilt,zoom"` 或 `"pan,tilt,zoom,seconds"`，各速度为 -1 到 1；`"0,0,0"` 或 `"stop"` 为停止 |
| `ptz.<token>.absolute` | `"pan,tilt,zoom"`，转到该位置 |
| `ptz.<token>.goto_preset` | 预置位的名称或令牌 |
| `ptz.<token>.stop`, `.home` | `true`：停止，或回到原位 |

## 在您要求时获取图片

`GET /api/onvif/<device>/profiles/<token>/snapshot` 返回摄像头当前的 JPEG。HotLoop 在您要求时，用摄像头自己的登录信息获取它。Glass 界面可以显示它，自动化可以把它附加到通知上。

## 移动和遮挡破坏，在发生的那一秒就到达日志簿

HotLoop 订阅摄像头的事件服务，并保持订阅有效。摄像头断开它时，它会建一个新的。保持状态的摄像头，比如当前的移动，会在订阅开始时把这个状态告诉 HotLoop。变量从第一秒起就是对的。之后的每一次变化，都记在日志簿里这台摄像头之下，例如“Acme Cam-9 RuleEngine/CellMotionDetector/Motion (Rule=MyMotionDetectorRule): IsMotion=true”。

## 录制到节点

摄像头可以录制到节点自己的磁盘上，不向任何地方发送任何东西。设为录制后，节点会打开摄像头的流（RTSP，经 TCP，H.264 或 H.265）。它在流到达时写出 MP4 文件，不用 ffmpeg，也不转码。一台摄像头给节点带来的成本，是它用掉的网络和占满的磁盘。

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

剪辑是分片 MP4。它能在浏览器的播放器、VLC 和任何手机上播放。因崩溃或磁盘写满而中断的剪辑，能播放到它停下的地方。这些规则决定剪辑的样子：

* 剪辑从关键帧开始，所以事件之前的那几秒，从它前面的关键帧开始。
* 在移动期间走进来的人，会让这段剪辑成为人的剪辑。
* 整夜都看到移动的摄像头，每十分钟生成一段剪辑，而不是一个文件。

剪辑位于 `HOTLOOP_RECORDINGS_DIR` 之下，在 Chart 里是独立卷上的 `/data/recordings`。每台摄像头有一个文件夹，再下面是日期。您通过三条路由使用它们：

* 用 `GET /api/cameras/{id}/clips` 列出。
* 在 `/api/camera-clips/{clip}/video` 播放。
* 用 `POST /api/cameras/{id}/record` 立即要一段。

### 摄像头的移动和人员事件启动您的规则

每台录制的摄像头有两个传感器，`binary_sensor.<camera>_motion` 和 `binary_sensor.<camera>_person`。摄像头这么说的时候，它们就是开的。在摄像头说过话之前，它们是未知的，因为并非每台摄像头都能检测人。对其中一个设有状态触发器的规则，在摄像头说出的那一刻就启动：

```json
{"id":"porch-person","name":"Person at the porch","enabled":true,
 "triggers":[{"type":"state","entityId":"binary_sensor.porch_cam_person","to":"on"}],
 "actions":[{"type":"log_event","params":{"message":"someone is at the porch"}}]}
```

传感器的 `clip` 属性是正在写入的剪辑，所以流程可以把它放进消息里。摄像头自己对这些事件的命名，按它们所说的内容来匹配。`CellMotionDetector/Motion` 和 `MotionAlarm` 是移动。含有 `Person`、`People` 或 `Human` 的主题是人员。遮挡破坏、车辆、人脸或动物，两者都不是。

Cameras 界面（Plant 组）列出已录制的摄像头，以及每台此刻看到的内容。在这里您可以：

* 要一段剪辑。
* 更改或停止一台摄像头的录制。
* 列出它的剪辑，并在页面里播放一段。

它的文字有全部 14 种语言。智能体工具 `record_camera_now` 要一段剪辑，`set_camera_recording`、`delete_camera_recording`、`list_cameras` 和 `list_camera_clips` 完成其余的事。[家用包](/zh-hans/iot/home-pack/)会把每台摄像头的图片和传感器放在它自己的 Cameras 界面上。

### HotLoop 把剪辑存在哪里，以及管理它们的设置

| 设置 | 默认 | 含义 |
|---|---|---|
| `HOTLOOP_RECORDINGS_ENABLED` | `true` | 录制器；在有摄像机被设为录制之前它什么也不做 |
| `HOTLOOP_RECORDINGS_DIR` | `/data/recordings` | 片段所在位置。在 Helm Chart 中它是独立的卷（`recordings.persistence`，50Gi） |

录制按流到达的方式写入。发送 B 帧的摄像头，按它自己的时间戳计时，所以剪辑按顺序播放。节点通过 TCP 读取摄像头的流，它和到摄像头的任何其他连接一样，经过 NAT 和 Flux。断开流的摄像头，会在 2 秒后重新打开，然后间隔更长，最长到一分钟。
