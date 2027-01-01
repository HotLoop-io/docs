---
title: "Migration chỉ thêm vào"
description: "Vì sao một migration không bao giờ xóa, đổi tên hay đổi kiểu thứ gì, để bản cập nhật hỏng có thể quay về bản phát hành trước mà không mất một dòng nào."
---

:::note[Sắp có gì nữa]
Trang này còn nói về một vài thứ mới hơn HotLoop core 4.33.1, bản phát hành mới nhất. Một số phần có thể chưa có trong bản bạn đã cài. [Ghi chú phát hành](/vi/releases/) cho biết cái gì đã thay đổi.
:::

Một bản cập nhật xấu chỉ nên tốn của bạn một lần quay lui và không gì hơn, và đúng là vậy, vì migration chỉ thêm. Nó không bao giờ xóa, đổi tên hay đổi kiểu bất cứ gì. Nó không bao giờ siết một cột hay ràng buộc mà bản phát hành trước ghi vào, và không bao giờ xóa dữ liệu. Đó là toàn bộ quy tắc, và một bài kiểm thử làm hỏng bản build khi migration vi phạm nó.

## Vì sao bản phát hành trước luôn chạy được trên schema mới

Mọi hộp theo `:stable` và auto-update của Podman di chuyển nó. Khi một bản phát hành di chuyển cơ sở dữ liệu rồi thất bại ở kiểm tra sức khỏe, bản cập nhật được quay lui. Bản phát hành trước khi đó khởi động trên schema mà bản mới để lại. Migration không quay lui được cùng bản cập nhật. Vì vậy bản phát hành trước phải chạy được trên schema mới. Cách duy nhất để hứa điều đó là schema mới giữ mọi thứ schema cũ giữ, ở cùng hình dạng. Nó chấp nhận cùng các lệnh ghi.

Thêm một cột và bản phát hành cũ không bao giờ nhìn tới nó. Xóa một cột và truy vấn đầu tiên của bản cũ là một lỗi. Điều đó xảy ra ở nhà máy, lúc ba giờ sáng, khi không còn gì để quay lui.

Chart Helm có cùng vấn đề. `helm rollback` đặt lại image cũ nhưng để cơ sở dữ liệu ở nơi bản mới đã đưa nó tới.

## Thay đổi có vẻ cần xóa được làm bằng cách thêm

Migration không xóa được. Thay đổi có vẻ cần xóa sẽ thêm cái mới và để yên cái cũ.

- **Đổi tên cột.** Thêm cột mới với giá trị mặc định, và bản mới đọc cột mới và ghi cả hai. Cột cũ ở lại, không dùng, mãi mãi.
- **Đổi kiểu.** Tương tự: một cột mới với kiểu mới, bản phát hành mới ghi vào cả hai, cột cũ ở lại.
- **Cột giờ phải là NOT NULL.** Hãy áp nó trong ứng dụng, vì ràng buộc thật sự cần được đặt trên bảng mới.
- **Cho một bảng nghỉ hưu.** Ngừng dùng nó, và nó ở lại.
- **Dọn dữ liệu cũ.** Ứng dụng làm việc đó khi chạy (tính năng lưu giữ đã làm vậy), không phải một migration.

Cột chết tốn vài byte. Migration không hoàn tác được đặt cạnh bản phát hành hoàn tác được thì tốn cả một nhà máy.

## Lớp bảo vệ: ứng dụng từ chối một lược đồ mà nó không thể tin cậy

Thêm là an toàn cho một bản phát hành, không phải mãi mãi. Bản phát hành chỉ được chứng minh trên schema ngay sau nó. Vì vậy ứng dụng đếm cơ sở dữ liệu đang đi trước bao xa.

`schema_migrations` ghi lại, cạnh mỗi migration, bản phát hành nào đã áp dụng nó (`app_version`). Khi khởi động, trước khi chạm vào bất cứ gì, ứng dụng so sánh các migration trong cơ sở dữ liệu với những cái được tích hợp trong nó:

| Cơ sở dữ liệu có | Điều xảy ra |
|---|---|
| Không có gì mà bản phát hành này không biết | Khởi động |
| Migration từ một bản phát hành mới hơn | Khởi động, kèm cảnh báo nêu tên cả hai phiên bản. Đây là một bản cập nhật đã bị hoàn tác. Nó không migrate gì cả, và bản phát hành mới hơn thấy lược đồ của mình đã có sẵn khi quay lại |
| Migration từ hai bản phát hành mới hơn trở lên | Từ chối khởi động, nêu tên bản phát hành này, migration mới nhất mà nó biết, migration mới nhất trong cơ sở dữ liệu và các bản phát hành đã ghi chúng |

Thông báo từ chối như sau:

```
refusing to start: this database's schema is more than one release ahead of
HotLoop 4.18.10. 0022_x.sql is the newest migration this release knows, and the
database has 2 it does not (up to 0024_z.sql), written by 4.19.0 and 4.20.0.
Only the release right after this one is known to work on that schema. Start
HotLoop 4.20.0 or newer against this database (an update to :stable gets
there), or restore a backup taken by HotLoop 4.18.10 or earlier
```

Trên hộp theo `:stable`, bản cập nhật kế tiếp sửa việc đó. Đó là vì `:stable` chuyển sang bản phát hành mới nhất, biết mọi migration. Unit ở trạng thái "activating" cho đến khi đó. Chúng tôi để nó ở đó vì hộp ngừng mà nói rõ vì sao tốt hơn hộp chạy mà sai.

Guard chạy dù lần khởi động có migrate hay không (`HOTLOOP_DB_MIGRATE`). Nó cũng chạy khi khôi phục, vốn mở cơ sở dữ liệu theo cùng cách. Cơ sở dữ liệu từ trước guard không có cột `app_version`. Nó không thể giữ migration mới hơn bản phát hành đang đọc nó, nên nó khởi động. Cột được thêm ở lần khởi động đầu của bản phát hành có guard.

## Trước khi phát hành, bản phát hành trước phải chạy được trên cơ sở dữ liệu mới

Trước khi phát hành, chúng tôi khởi động bản phát hành trước trên cơ sở dữ liệu mà bản mới đã migrate. Nó phải đăng nhập, đọc thiết bị và tag, ghi qua cổng và đọc lịch sử. Nếu không làm được, bản phát hành không được phát hành.
