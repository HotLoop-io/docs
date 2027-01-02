---
title: "Cascade với Podman Quadlet"
description: "Chạy Cascade như dịch vụ systemd bằng Podman Quadlet, trên SQLite hoặc với Postgres và worker riêng, với khung giờ cập nhật do chính bạn quyết định."
---

Có hai cách để chạy. Cả hai đều cần Podman 5.0 trở lên và cài bằng quyền root, để khởi động cùng máy mà không cần ai đăng nhập. Cả hai đều theo `ghcr.io/hotloop-io/hotloop-cascade:stable`, chạy ở chế độ chỉ đọc, không có quyền root và bỏ hết mọi capability, rồi để systemd khởi động lại khi cần. Phần cập nhật và cách quay lui nằm ở cuối.

## Một máy, SQLite

`hotloop-cascade.container` và `hotloop-cascade-data.volume`. Cơ sở dữ liệu là một tệp trong volume, nằm cạnh khóa dùng để mã hóa thông tin đăng nhập đã lưu.

```sh
sudo cp hotloop-cascade.container hotloop-cascade-data.volume /etc/containers/systemd/
sudo install -D -m 600 /dev/null /etc/hotloop-cascade/cascade.env
sudo systemctl daemon-reload
sudo systemctl start hotloop-cascade
```

Mở `http://this-box:8080`. Người đầu tiên mở sẽ tạo tài khoản đầu tiên, vì vậy hãy tự làm việc đó trước khi chia sẻ địa chỉ.

## PostgreSQL, một máy chủ và các worker

`postgres/`. Cơ sở dữ liệu, máy chủ và, nếu muốn, thêm các worker. Postgres chính là hàng đợi, nên các worker lấy việc từ cùng một nơi. Cơ sở dữ liệu nằm trong một mạng riêng và không công bố cổng nào.

Trước hết là ba bí mật, chỉ tạo một lần. Các lệnh nằm ở đầu `postgres/hotloop-cascade.container`. Khóa là quan trọng nhất, vì mất nó thì mọi thông tin xác thực đã lưu đều không đọc được nữa. Hãy giữ một bản sao ở nơi không phải máy này.

```sh
cd postgres
sudo cp hotloop-cascade.network hotloop-cascade-db.container hotloop-cascade-db.volume \
  hotloop-cascade-data.volume hotloop-cascade.container /etc/containers/systemd/
sudo install -D -m 600 /dev/null /etc/hotloop-cascade/cascade.env
sudo systemctl daemon-reload
sudo systemctl start hotloop-cascade
```

Thêm worker: `hotloop-cascade-worker.container`. Các worker dùng chung volume dữ liệu, nên phải nằm trên cùng một máy. Vượt quá một máy thì dùng chart Helm.

## Cài đặt

`/etc/hotloop-cascade/cascade.env`, mỗi dòng một `NAME=value`. Nó phải tồn tại kể cả khi trống, và dòng `install` sẽ tạo nó. Những biến bạn sẽ muốn dùng:

| Cài đặt | Tác dụng |
|---|---|
| `HOTLOOP_CASCADE_PUBLIC_URL` | Địa chỉ mọi người dùng để vào Cascade. Liên kết webhook và liên kết gọi lại OAuth được tạo từ nó. Khi chưa đặt, nó là `http://localhost:8080`, chỉ dùng được từ chính máy đó. |
| `HOTLOOP_CASCADE_METRICS_TOKEN` | Yêu cầu `Authorization: Bearer` trên `/metrics`. |
| `HOTLOOP_CASCADE_FILES_DIR` | Bật các bước tệp, trong thư mục này. Hãy gắn thư mục đó vào container nữa. |

Các unit chỉ đặt thư mục dữ liệu, các cổng và khóa. Giá trị đặt trong unit thắng giá trị trong tệp env, nên hãy để yên chúng. Sau một thay đổi: `sudo systemctl restart hotloop-cascade`.

## Kiểm tra

```sh
sudo podman healthcheck run hotloop-cascade
curl -s http://127.0.0.1:8081/readyz
sudo podman exec hotloop-cascade /usr/local/bin/hotloop-cascade workflows import - < workflow.yaml
```

Tình trạng và số đo nằm ở cổng 8081, chỉ công bố trên loopback. Nếu thứ khác đã dùng 8080 hoặc 8081, hãy đổi vế trái của các dòng `PublishPort=`.

## Nâng cấp

Các unit của ứng dụng theo `:stable` và có `AutoUpdate=registry`. Bật bộ hẹn giờ của Podman một lần cho mỗi máy:

```sh
sudo systemctl enable --now podman-auto-update.timer
```

Khi nó kích hoạt, Podman kéo `:stable`, và nếu digest đã đổi thì khởi động lại unit trên image mới. Unit không được tính là đã khởi động cho đến khi container vượt qua kiểm tra sức khỏe (`Notify=healthy`). Kiểm tra là chính tệp nhị phân hỏi `/readyz` của nó, dưới dạng mảng JSON vì image không có shell. Nếu image mới không bao giờ đến được đó, Podman đặt image trước lại dưới `:stable` và khởi động nó. Thời gian chờ tối đa 15 phút, vì image mới di chuyển cơ sở dữ liệu trong lúc lên.

Để giữ các bản cập nhật cho đến khi bạn cho phép, hãy để bộ hẹn giờ tắt và chạy `sudo podman auto-update` khi bạn sẵn sàng. Để chúng chỉ chạy trong một khung giờ, hãy cài `update-window.conf` (phần đầu tệp hướng dẫn cách làm).

Hai điều mà một lần quay lui không thể hoàn tác. Các lần di chuyển dữ liệu chỉ đi tiến, nên hãy sao lưu trước khi bật cập nhật. Một bản phát hành thay đổi bảng theo cách bản cũ không đọc được sẽ nói điều đó trong ghi chú phát hành. Và cơ sở dữ liệu: image của nó được ghim vào một thẻ chính xác và không mang nhãn cập nhật, nên nâng cấp cơ sở dữ liệu luôn là một bước do bạn thực hiện. Image máy chủ mới không khởi động được sẽ được hoàn tác bằng cách đặt lại image cũ. Image cơ sở dữ liệu mới có thể khởi động, thay đổi thư mục dữ liệu, rồi mới lộ ra là một sai lầm. Trong PostgreSQL 18, đó là sửa thẻ, sau khi đọc ghi chú phát hành và sao lưu.

Ở biến thể PostgreSQL, máy chủ và từng worker là các unit riêng. Một bản cập nhật không khởi động được sẽ quay lui đúng unit đó chứ không phải unit bên cạnh.

## Đã thử những gì

Các unit đã được chạy thật trên Podman 6.1.3, rootless dưới systemd. Một registry cục bộ đóng vai ghcr.io, và các unit phát hành không bị sửa ngoài cổng host. Bản độc lập và bản PostgreSQL đều chạy ba kiểm tra. Lần khởi động đầu chờ một container khỏe mạnh. Một lần cập nhật lên digest mới trở lại khỏe mạnh với dữ liệu nguyên vẹn và, ở phiên bản PostgreSQL, container cơ sở dữ liệu không bị đụng tới. Một lần cập nhật lên image thoát ngay khi khởi động được `podman auto-update` báo là `rolled back`, với digest trước chạy khỏe mạnh trở lại và quy trình trước đó vẫn đang chạy. Khi cài dạng root trên Podman 4.9.3, phiên bản unit trước đó đã khởi động và khởi động lại dưới systemd. Đường cập nhật không được chạy ở đó, và `Notify=healthy` không được Quadlet 4.9 hỗ trợ, đó là lý do các unit cũng mang `--sdnotify=healthy`.

Sau đó cả hai biến thể được chạy lại dưới dạng cài bằng root, đúng cách các unit chỉ dẫn, trên Podman 5.8.7 dưới systemd trong một container đặc quyền dùng một lần. Cùng registry cục bộ đó đóng vai bản sao của ghcr.io, và các unit không bị chỉnh sửa. Độc lập: lần khởi động chờ một container khỏe, và một container bị tắt đã quay lại khỏe. Bản cập nhật lên image tốt lên khỏe trên digest mới, còn bản cập nhật lên image thoát ngay khi khởi động được báo `rolled back` với image tốt chạy lại. Một quy trình chạy sau mỗi lần. PostgreSQL, với máy chủ và một worker thêm: `systemctl start` trên máy chủ chờ cơ sở dữ liệu rồi đến máy chủ khỏe, và một máy chủ bị tắt đã quay lại. Bản cập nhật lên image tốt di chuyển máy chủ và worker, để container cơ sở dữ liệu yên. Bản cập nhật lên image thoát ngay khi khởi động quay về `rolled back` với cả hai lại trên image tốt và cơ sở dữ liệu vẫn nguyên. Một quy trình chạy trước, giữa và sau. Một điều cần biết khi đọc đầu ra đó là máy chủ và worker dùng chung một image. Khi cái đầu tiên quay lui, cái kia hiển thị `true` thay vào đó, cùng một lần khởi động lại, và vẫn kết thúc trên image tốt. Cái nào quay lui trước thay đổi theo từng lần chạy.

Chạy trên máy thật (2026-11-17), trên một bo mạch ARM giá rẻ thật và với cập nhật tự động Quadlet đối chiếu với chính ghcr.io.
