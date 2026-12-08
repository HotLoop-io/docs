---
title: "Camera ONVIF"
description: "Thêm bất kỳ camera, bộ mã hóa hay NVR ONVIF nào bằng địa chỉ và đăng nhập. Nhận luồng, ảnh chụp, pan tilt zoom và sự kiện chuyển động thành tag."
---

Mọi camera IP, bộ mã hóa hay NVR nói ONVIF đều vào HotLoop bằng địa chỉ và thông tin đăng nhập. Bạn nhận được hãng và firmware. Bạn nhận được địa chỉ luồng trực tiếp và ảnh chụp cho từng profile, cùng pan, tilt và zoom. Các sự kiện của chính camera (chuyển động, phá hoại, một đầu vào số) đến dưới dạng tag. Chúng vào nhật ký ngay giây chúng xảy ra. Một người có thể cho phép camera di chuyển, đến một vị trí cài sẵn hoặc dừng. Một cảnh báo trong HotLoop cũng làm được như vậy.

## Tìm camera

`POST /api/onvif/discover` gửi probe ONVIF chuẩn từ mọi giao diện mạng. Nó liệt kê từng camera trả lời: địa chỉ, tên, phần cứng và các profile (S, T, G) nó hỗ trợ. Lệnh này không thêm gì. Hãy thêm camera bạn muốn làm một thiết bị với giao thức `onvif`.

## Thêm một camera

1. Thêm một thiết bị với giao thức `onvif` và địa chỉ của camera. Dùng `192.168.1.50`, `192.168.1.50:8080`, hoặc URL đầy đủ của dịch vụ thiết bị.
2. Đặt thông tin đăng nhập vào tùy chọn của thiết bị: `{"username":"...","password":"..."}`. Mật khẩu được lưu mã hóa như mọi mật khẩu thiết bị.
3. Các tag tự được thêm. Không có gì được phép ghi cho đến khi một người cho phép.

HotLoop truy cập mọi dịch vụ của camera tại địa chỉ bạn đã cho. Camera sau NAT hoặc trong container thường báo một địa chỉ mà không ai khác tới được. Nếu camera thực sự đặt các dịch vụ trên những host khác nhau, hãy thêm `"keepXAddrHosts":true`.

## Những gì bạn nhận được

| Tag | Là gì |
|---|---|
| `device.manufacturer`, `.model`, `.firmware`, `.serial`, `.hardware_id`, `.online` | camera là gì, và nó có trả lời lần thăm dò gần nhất hay không |
| `profile.<token>.stream_uri`, `.snapshot_uri`, `.encoding`, `.width`, `.height` | cho từng profile media |
| `ptz.<token>.pan`, `.tilt`, `.zoom`, `.moving` | camera PTZ đang hướng về đâu, trong khoảng -1 đến 1 riêng của ONVIF |
| `event.<topic>\|<source>\|<item>` | điều camera nói đang xảy ra |

Camera có Media2 (profile T) được đọc qua Media2, các camera còn lại qua Media. Camera chỉ cung cấp lệnh gọi khả năng cũ hơn thì được đọc qua lệnh đó.

## Di chuyển camera

| Ghi | Tới |
|---|---|
| `ptz.<token>.move` | `"pan,tilt,zoom"` hoặc `"pan,tilt,zoom,seconds"`, mỗi tốc độ từ -1 đến 1; `"0,0,0"` hoặc `"stop"` là dừng |
| `ptz.<token>.absolute` | `"pan,tilt,zoom"`, đi tới vị trí đó |
| `ptz.<token>.goto_preset` | tên hoặc token của một vị trí cài sẵn |
| `ptz.<token>.stop`, `.home` | `true`: dừng, hoặc về vị trí gốc |

## Hình ảnh

`GET /api/onvif/<device>/profiles/<token>/snapshot` trả về JPEG hiện tại của camera, được lấy khi bạn yêu cầu, bằng thông tin đăng nhập của chính camera. Một màn hình Glass có thể hiển thị nó, một quy tắc tự động hóa có thể đính kèm nó vào thông báo.

## Sự kiện

HotLoop đăng ký dịch vụ sự kiện của camera và giữ đăng ký luôn sống. Nó tạo cái mới nếu camera bỏ nó. Camera giữ trạng thái (đang chuyển động, mức của một đầu vào) báo trạng thái cho HotLoop khi đăng ký bắt đầu. Nhờ đó tag đúng ngay từ giây đầu tiên. Mọi thay đổi sau đó nằm trong nhật ký dưới camera: "Acme Cam-9 RuleEngine/CellMotionDetector/Motion (Rule=MyMotionDetectorRule): IsMotion=true".

## Ghi hình vào nút

Một camera có thể được ghi vào chính ổ đĩa của nút, mà không gửi gì đi đâu. Đặt một camera để ghi hình và nút mở luồng của camera (RTSP, qua TCP, H.264 hoặc H.265) rồi ghi các tệp MP4 đúng như nó đến: không ffmpeg, không chuyển mã, nên một camera chỉ tốn của nút phần mạng nó dùng và phần đĩa nó lấp đầy.

```
PUT /api/cameras/porch-cam/recording      {"mode":"events","pre_seconds":5,"post_seconds":10,"retention_days":14,"max_gb":20}
```

| Cài đặt | Ý nghĩa |
|---|---|
| `mode` `events` | một clip cho mỗi sự kiện chuyển động hoặc người, với `pre_seconds` từ trước khi nó bắt đầu và `post_seconds` sau khi nó kết thúc |
| `mode` `continuous` | mọi thứ, trong các tệp dài `segment_seconds` |
| `retention_days` | thời gian lưu giữ các clip |
| `max_gb` | mức tối đa các clip của camera này chiếm trên đĩa; clip cũ nhất đi trước |
| `profile` | dùng hồ sơ nào của camera; bỏ trống thì là hình H.264 hoặc H.265 lớn nhất của nó |

Một clip là MP4 phân mảnh: nó phát được trong trình phát của trình duyệt, trong VLC và trên mọi điện thoại, và một clip bị cắt do sự cố hoặc đầy đĩa phát đến chỗ nó dừng. Một clip bắt đầu ở một key frame, nên những giây trước một sự kiện bắt đầu từ key frame đứng trước chúng. Một người bước vào trong lúc có chuyển động biến clip thành clip người, và một camera thấy chuyển động suốt đêm tạo một clip mỗi mười phút, không phải một tệp. Các clip nằm dưới `HOTLOOP_RECORDINGS_DIR` (`/data/recordings`, một volume riêng trong các chart), mỗi camera một thư mục rồi đến ngày. Liệt kê chúng bằng `GET /api/cameras/{id}/clips`, phát một clip tại `/api/camera-clips/{clip}/video`, yêu cầu một clip ngay bằng `POST /api/cameras/{id}/record`.

### Sự kiện khởi động luồng

Mỗi camera được ghi có hai cảm biến, `binary_sensor.<camera>_motion` và `binary_sensor.<camera>_person`, bật khi camera báo và không xác định cho đến khi nó báo gì đó (không phải camera nào cũng phát hiện người). Một quy tắc có trigger trạng thái trên một trong hai chạy ngay khoảnh khắc camera báo:

```json
{"id":"porch-person","name":"Person at the porch","enabled":true,
 "triggers":[{"type":"state","entityId":"binary_sensor.porch_cam_person","to":"on"}],
 "actions":[{"type":"log_event","params":{"message":"someone is at the porch"}}]}
```

Thuộc tính `clip` của cảm biến là clip đang được ghi, nên một luồng có thể mang nó trong một thông điệp. Tên riêng của camera cho các sự kiện này được nhận diện theo nội dung của chúng: `CellMotionDetector/Motion` và `MotionAlarm` là chuyển động, còn các topic có `Person`, `People` hoặc `Human` là người. Phá hoại, phương tiện, khuôn mặt hay động vật đều không phải cái nào trong hai.

Màn hình Cameras (nhóm Plant) liệt kê các camera được ghi cùng điều mỗi camera đang thấy, yêu cầu một clip, đổi hoặc dừng việc ghi của một camera, liệt kê các clip của nó và phát một clip ngay trong trang. Các dòng chữ của nó có đủ 14 ngôn ngữ. Công cụ tác tử `record_camera_now` yêu cầu một clip, còn `set_camera_recording`, `delete_camera_recording`, `list_cameras` và `list_camera_clips` lo phần còn lại. [Gói nhà](/vi/iot/home-pack/) đặt một hình ảnh và các cảm biến của mỗi camera lên một màn hình Cameras riêng.

### Nơi lưu giữ

| Cài đặt | Mặc định | Ý nghĩa |
|---|---|---|
| `HOTLOOP_RECORDINGS_ENABLED` | `true` | bộ ghi; nó không làm gì cho đến khi một camera được đặt để ghi hình |
| `HOTLOOP_RECORDINGS_DIR` | `/data/recordings` | nơi chứa các clip. Trong các chart Helm, đó là một volume riêng (`recordings.persistence`, 50Gi) |

Bản ghi được viết đúng như luồng đến. Camera gửi B-frame được định thời theo các dấu thời gian của chính nó, nên clip phát đúng thứ tự. Nút đọc luồng của camera qua TCP, nên nó đi qua NAT và Flux như mọi kết nối khác tới camera. Camera mất luồng được mở lại sau 2 giây rồi lâu dần, tối đa một phút.
