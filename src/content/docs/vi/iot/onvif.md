---
title: "Camera ONVIF"
description: "Thêm bất kỳ camera, bộ mã hóa hay NVR ONVIF nào bằng địa chỉ và đăng nhập. Nhận luồng, ảnh chụp, pan tilt zoom và sự kiện chuyển động thành tag."
---

Mọi camera IP, bộ mã hóa hay NVR nói ONVIF đều vào HotLoop bằng địa chỉ và đăng nhập của nó. Bạn nhận được:

* Hãng sản xuất và firmware của nó.
* Địa chỉ luồng trực tiếp và ảnh chụp cho mỗi profile.
* Pan, tilt và zoom.
* Các sự kiện riêng của camera dưới dạng tag và trong logbook, ngay giây chúng xảy ra: chuyển động, can thiệp và một đầu vào số.

Một người có thể kích hoạt camera để di chuyển, đi tới một preset hoặc dừng. Một báo động trong HotLoop cũng làm được như vậy.

## Tìm mọi camera trên mạng chỉ bằng một lệnh gọi

`POST /api/onvif/discover` gửi probe ONVIF chuẩn từ mọi giao diện mạng. Nó liệt kê từng camera trả lời: địa chỉ, tên, phần cứng và các profile (S, T, G) nó hỗ trợ. Lệnh này không thêm gì. Hãy thêm camera bạn muốn làm một thiết bị với giao thức `onvif`.

## Thêm một camera trong ba bước

1. Thêm một thiết bị với giao thức `onvif` và địa chỉ của camera. Dùng `192.168.1.50`, `192.168.1.50:8080`, hoặc URL đầy đủ của dịch vụ thiết bị.
2. Đặt đăng nhập của nó trong tùy chọn thiết bị: `{"username":"...","password":"..."}`. Mật khẩu được lưu mã hóa như mọi mật khẩu thiết bị.
3. Các tag tự được thêm. Không có gì được phép ghi cho đến khi một người cho phép.

HotLoop truy cập mọi dịch vụ của camera tại địa chỉ bạn đã cho. Camera sau NAT hoặc trong container thường báo một địa chỉ mà không ai khác tới được. Nếu camera thực sự đặt các dịch vụ trên những host khác nhau, hãy thêm `"keepXAddrHosts":true`.

## Mỗi camera cho bạn bốn nhóm tag

| Tag | Là gì |
|---|---|
| `device.manufacturer`, `.model`, `.firmware`, `.serial`, `.hardware_id`, `.online` | camera là gì, và nó có trả lời lần thăm dò gần nhất hay không |
| `profile.<token>.stream_uri`, `.snapshot_uri`, `.encoding`, `.width`, `.height` | cho từng profile media |
| `ptz.<token>.pan`, `.tilt`, `.zoom`, `.moving` | camera PTZ đang hướng về đâu, trong khoảng -1 đến 1 riêng của ONVIF |
| `event.<topic>\|<source>\|<item>` | điều camera nói đang xảy ra |

Camera có Media2 (Profile T) được đọc qua nó, còn lại qua Media. Camera chỉ đưa ra lệnh gọi khả năng cũ hơn thì được đọc qua đó.

## Di chuyển camera bằng một lệnh ghi

| Ghi | Tới |
|---|---|
| `ptz.<token>.move` | `"pan,tilt,zoom"` hoặc `"pan,tilt,zoom,seconds"`, mỗi tốc độ từ -1 đến 1; `"0,0,0"` hoặc `"stop"` là dừng |
| `ptz.<token>.absolute` | `"pan,tilt,zoom"`, đi tới vị trí đó |
| `ptz.<token>.goto_preset` | tên hoặc token của một vị trí cài sẵn |
| `ptz.<token>.stop`, `.home` | `true`: dừng, hoặc về vị trí gốc |

## Lấy một hình ảnh khi bạn yêu cầu

`GET /api/onvif/<device>/profiles/<token>/snapshot` trả về JPEG hiện tại của camera. HotLoop lấy nó khi bạn yêu cầu, bằng đăng nhập của chính camera. Màn hình Glass có thể hiển thị nó, và tự động hóa có thể đính kèm nó vào thông báo.

## Chuyển động và can thiệp đến logbook ngay giây chúng xảy ra

HotLoop subscribe dịch vụ sự kiện của camera và giữ subscription sống. Nó tạo cái mới nếu camera bỏ nó. Camera giữ trạng thái, như chuyển động bây giờ, cho HotLoop biết trạng thái đó khi subscription bắt đầu. Tag đúng ngay từ giây đầu tiên. Mọi thay đổi sau đó nằm trong logbook dưới camera: "Acme Cam-9 RuleEngine/CellMotionDetector/Motion (Rule=MyMotionDetectorRule): IsMotion=true".

## Ghi hình vào nút

Camera có thể được ghi vào chính đĩa của nút, không gửi gì đi đâu. Đặt một camera để ghi và nút mở luồng của camera (RTSP, qua TCP, H.264 hoặc H.265). Nó ghi tệp MP4 khi luồng đến, không cần ffmpeg và không transcode. Một camera tốn của nút băng thông mạng nó dùng và đĩa nó lấp đầy.

```
PUT /api/cameras/porch-cam/recording      {"mode":"events","pre_seconds":5,"post_seconds":10,"retention_days":14,"max_gb":20}
```

| Cài đặt | Ý nghĩa |
|---|---|
| `mode` `events` | một clip cho mỗi sự kiện chuyển động hoặc người, với `pre_seconds` trước và `post_seconds` sau |
| `mode` `continuous` | mọi thứ, trong các tệp dài `segment_seconds` |
| `retention_days` | thời gian lưu giữ các clip |
| `max_gb` | mức tối đa các clip của camera này chiếm trên đĩa; clip cũ nhất đi trước |
| `profile` | dùng hồ sơ nào của camera; bỏ trống thì là hình H.264 hoặc H.265 lớn nhất của nó |

Clip là MP4 phân mảnh. Nó phát được trong trình phát của trình duyệt, VLC và mọi điện thoại. Clip bị cắt ngang do sự cố hoặc đĩa đầy vẫn phát được đến chỗ nó dừng. Các quy tắc sau định hình một clip:

* Clip bắt đầu ở key frame, nên những giây trước một sự kiện bắt đầu ở key frame trước chúng.
* Người bước vào trong lúc có chuyển động làm clip thành clip của người.
* Camera thấy chuyển động cả đêm tạo một clip mỗi mười phút, không phải một tệp.

Clip nằm dưới `HOTLOOP_RECORDINGS_DIR`, là `/data/recordings` trong volume riêng của nó ở các chart. Mỗi camera có một thư mục, rồi đến ngày. Bạn làm việc với chúng qua ba route:

* Liệt kê chúng bằng `GET /api/cameras/{id}/clips`.
* Phát một clip ở `/api/camera-clips/{clip}/video`.
* Yêu cầu một clip ngay bây giờ bằng `POST /api/cameras/{id}/record`.

### Sự kiện chuyển động và người của camera khởi động quy tắc của bạn

Mỗi camera được ghi có hai cảm biến, `binary_sensor.<camera>_motion` và `binary_sensor.<camera>_person`. Chúng bật khi camera nói vậy. Chúng là unknown cho đến khi camera nói gì đó, vì không phải camera nào cũng phát hiện người. Quy tắc có trigger state trên một cảm biến bắt đầu ngay khoảnh khắc camera nói:

```json
{"id":"porch-person","name":"Person at the porch","enabled":true,
 "triggers":[{"type":"state","entityId":"binary_sensor.porch_cam_person","to":"on"}],
 "actions":[{"type":"log_event","params":{"message":"someone is at the porch"}}]}
```

Thuộc tính `clip` của cảm biến là clip đang được ghi, nên một flow có thể mang nó trong thông điệp. Tên riêng của camera cho các sự kiện này được khớp theo những gì chúng nói. `CellMotionDetector/Motion` và `MotionAlarm` là chuyển động. Các topic có `Person`, `People` hoặc `Human` là người. Can thiệp, phương tiện, khuôn mặt hay động vật không phải cái nào trong hai.

Màn hình Cameras (nhóm Plant) liệt kê các camera được ghi cùng những gì mỗi camera đang thấy bây giờ. Từ đó bạn có thể:

* Yêu cầu một clip.
* Đổi hoặc dừng việc ghi của camera.
* Liệt kê clip của nó và phát một clip ngay trong trang.

Chữ của nó có trong cả 14 ngôn ngữ. Công cụ agent `record_camera_now` yêu cầu một clip. `set_camera_recording`, `delete_camera_recording`, `list_cameras` và `list_camera_clips` làm phần còn lại. [Home pack](/vi/iot/home-pack/) đặt hình và cảm biến của mỗi camera lên một màn hình Cameras riêng.

### HotLoop giữ clip ở đâu, và các cài đặt chi phối chúng

| Cài đặt | Mặc định | Ý nghĩa |
|---|---|---|
| `HOTLOOP_RECORDINGS_ENABLED` | `true` | bộ ghi; nó không làm gì cho đến khi một camera được đặt để ghi hình |
| `HOTLOOP_RECORDINGS_DIR` | `/data/recordings` | nơi chứa các clip. Trong các chart Helm, đó là một volume riêng (`recordings.persistence`, 50Gi) |

Việc ghi được thực hiện đúng như luồng đến. Camera gửi B-frame được tính giờ từ dấu thời gian riêng của nó, nên clip phát đúng thứ tự. Nút đọc luồng của camera qua TCP. Nó đi qua NAT và Flux như mọi kết nối khác tới camera. Camera bỏ luồng được mở lại sau 2 giây, rồi sau lâu hơn, tối đa một phút.
