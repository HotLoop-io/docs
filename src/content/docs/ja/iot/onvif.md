---
title: "ONVIFカメラ"
description: "ONVIF対応のカメラ、エンコーダー、NVRを、アドレスとログインだけで追加できます。ストリーム、スナップショット、パン・チルト・ズーム、動体検知がタグになります。"
---

ONVIFに対応したIPカメラ、エンコーダー、NVRは、アドレスとログインだけでHotLoopに参加します。メーカーとファームウェアが分かります。プロファイルごとのライブストリームのアドレスとスナップショット、そしてパン・チルト・ズームが得られます。カメラ自身のイベント（動体検知、改ざん、デジタル入力）は、タグとして届きます。発生したその瞬間にログブックにも入ります。人がカメラに移動、プリセットへの移動、停止を許可できます。HotLoopのアラームも同じ操作ができます。

## カメラを見つける

`POST /api/onvif/discover` はすべてのネットワークインターフェースから標準のONVIFプローブを送ります。応答した各カメラを、アドレス、名前、ハードウェア、対応プロファイル（S、T、G）とともに一覧にします。追加は行いません。ほしいカメラを、プロトコル `onvif` のデバイスとして追加します。

## カメラを追加する

1. プロトコル `onvif` とカメラのアドレスでデバイスを追加します。`192.168.1.50`、`192.168.1.50:8080`、またはデバイスサービスの完全なURLを使います。
2. ログインをデバイスのオプションに入れます：`{"username":"...","password":"..."}`。パスワードは、ほかのデバイスのパスワードと同じく暗号化して保存されます。
3. タグは自動で追加されます。人が許可するまで、書き込みが許可されるものはありません。

HotLoopは、カメラのすべてのサービスに、指定したアドレスで接続します。NATの内側やコンテナの中のカメラは、ほかの誰も届かないアドレスを報告することが多いためです。カメラがサービスを本当に別のホストに置いている場合は、`"keepXAddrHosts":true` を追加します。

## 得られるもの

| タグ | 内容 |
|---|---|
| `device.manufacturer`, `.model`, `.firmware`, `.serial`, `.hardware_id`, `.online` | カメラの正体と、直近のポーリングに応答したかどうか |
| `profile.<token>.stream_uri`, `.snapshot_uri`, `.encoding`, `.width`, `.height` | すべてのメディアプロファイルについて |
| `ptz.<token>.pan`, `.tilt`, `.zoom`, `.moving` | PTZカメラが向いている位置。ONVIF固有の-1から1の範囲 |
| `event.<topic>\|<source>\|<item>` | カメラが今起きていると伝える内容 |

Media2（プロファイルT）を持つカメラはMedia2で、それ以外はMediaで読み取ります。古い機能取得の呼び出しだけを提供するカメラは、その呼び出しで読み取ります。

## カメラを動かす

| 書き込み | 内容 |
|---|---|
| `ptz.<token>.move` | `"pan,tilt,zoom"` または `"pan,tilt,zoom,seconds"`。各速度は-1から1で、`"0,0,0"` または `"stop"` で停止 |
| `ptz.<token>.absolute` | `"pan,tilt,zoom"`。その位置へ移動 |
| `ptz.<token>.goto_preset` | プリセットの名前またはトークン |
| `ptz.<token>.stop`, `.home` | `true`：停止、またはホーム位置へ移動 |

## 画像

`GET /api/onvif/<device>/profiles/<token>/snapshot` は、求めたときにカメラの現在のJPEGを、カメラ自身のログインで取得して返します。Glass画面に表示でき、オートメーションで通知に添付することもできます。

## イベント

HotLoopはカメラのイベントサービスを購読し、購読を維持します。カメラが切った場合は新しく作ります。状態を持つカメラ（現在の動き、入力のレベル）は、購読の開始時に状態をHotLoopに伝えます。そのため、タグは最初の1秒から正しくなります。その後の変更はすべてカメラの下のログブックに記録されます："Acme Cam-9 RuleEngine/CellMotionDetector/Motion (Rule=MyMotionDetectorRule): IsMotion=true"。

## ノードへの録画

カメラは、どこにも送らずにノード自身のディスクへ録画できます。カメラを録画に設定すると、ノードはカメラのストリーム(RTSP、TCP 経由、H.264 または H.265)を開きます。届いたままの MP4 ファイルとして書き込みます。ffmpeg もトランスコードもありません。カメラ 1 台がノードに求めるのは、使うネットワークと埋めるディスクだけです。

```
PUT /api/cameras/porch-cam/recording      {"mode":"events","pre_seconds":5,"post_seconds":10,"retention_days":14,"max_gb":20}
```

| 設定 | 意味 |
|---|---|
| `mode` `events` | モーションまたは人物イベントごとに 1 つのクリップ。前に `pre_seconds`、後に `post_seconds` を付けます |
| `mode` `continuous` | すべて。`segment_seconds` ごとのファイルで |
| `retention_days` | クリップを保持する期間 |
| `max_gb` | このカメラのクリップがディスクで使う上限。古いものから消えます |
| `profile` | カメラのどのプロファイルか。省略すると最も大きい H.264 または H.265 の映像 |

クリップはフラグメント化された MP4 です。ブラウザのプレーヤー、VLC、あらゆるスマートフォンで再生できます。クラッシュやディスクの空き不足で途中で切れたクリップは、止まった位置まで再生できます。クリップはキーフレームから始まります。イベントの前の数秒は、その前のキーフレームから始まります。モーション中に人が入ってくると、そのクリップは人物のクリップになります。一晩中モーションを検知するカメラは、1 つのファイルではなく 10 分ごとにクリップを作ります。クリップは `HOTLOOP_RECORDINGS_DIR` の下にあり、これはチャートでは専用のボリュームの `/data/recordings` です。カメラごとにフォルダーがあり、その下が日付です。`GET /api/cameras/{id}/clips` で一覧します。`/api/camera-clips/{clip}/video` で再生します。`POST /api/cameras/{id}/record` でいますぐ 1 件要求します。

### イベントがフローを開始します

録画されるカメラには、それぞれ 2 つのセンサー `binary_sensor.<camera>_motion` と `binary_sensor.<camera>_person` があり、カメラが通知している間はオン、何か通知するまでは不明です(すべてのカメラが人物を検知するわけではありません)。どちらかに状態トリガーを置いたルールは、カメラが通知した瞬間に始まります。

```json
{"id":"porch-person","name":"Person at the porch","enabled":true,
 "triggers":[{"type":"state","entityId":"binary_sensor.porch_cam_person","to":"on"}],
 "actions":[{"type":"log_event","params":{"message":"someone is at the porch"}}]}
```

センサーの `clip` 属性は書き込み中のクリップなので、フローはそれをメッセージに載せられます。カメラ自身がこれらのイベントに付ける名前は、その内容で判別されます。`CellMotionDetector/Motion` と `MotionAlarm` はモーションです。名前に `Person`、`People`、`Human` を含むトピックは人物です。改ざん、車両、顔、動物は、どちらにも当たりません。

Cameras 画面(Plant グループ)は、録画中のカメラとそれぞれがいま見ているものを一覧します。クリップを要求し、カメラの録画を変更または停止し、クリップを一覧します。ページ内でクリップを再生します。文言は 14 言語に対応しています。エージェントツール `record_camera_now` はクリップを要求します。残りは `set_camera_recording`、`delete_camera_recording`、`list_cameras`、`list_camera_clips` が担います。[ホームパック](/ja/iot/home-pack/)は、各カメラの映像とセンサーを専用の Cameras 画面に置きます。

### 保存場所

| 設定 | 既定 | 意味 |
|---|---|---|
| `HOTLOOP_RECORDINGS_ENABLED` | `true` | レコーダー。カメラが録画に設定されるまで何もしません |
| `HOTLOOP_RECORDINGS_DIR` | `/data/recordings` | クリップの場所。Helm チャートでは専用のボリュームです(`recordings.persistence`、50Gi) |

録画は、ストリームが届いたとおりに書き込まれます。B フレームを送るカメラは、そのカメラ自身のタイムスタンプで時間が決まるため、クリップは正しい順序で再生されます。ノードはカメラのストリームを TCP で読み取ります。カメラへのほかの接続と同じように NAT と Flux を通ります。ストリームが途切れたカメラは 2 秒後にもう一度開かれ、その後は間隔を延ばしながら最長 1 分まで空けます。
