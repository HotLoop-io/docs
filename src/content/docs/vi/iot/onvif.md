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
