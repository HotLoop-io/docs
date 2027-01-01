---
title: "Git, môi trường và instance được bảo vệ"
description: "Giữ quy trình của dự án trong kho Git, đặt tên instance là phát triển hoặc sản xuất, và chỉ cho sản xuất thay đổi bằng cách pull."
---

:::note[Sắp có gì nữa]
Một phần của trang này mới hơn HotLoop Cascade 1.9.5, nên [ghi chú phát hành](/vi/releases/) cho biết bản cài của bạn có gì.
:::

Quy trình của một dự án có thể nằm trong một kho Git. Bạn xây dựng trên instance phát triển rồi push, và instance sản xuất pull cùng các quy trình đó. Nhờ vậy mọi thay đổi với thứ đang chạy trên dây chuyền đều có tác giả, thông điệp và một commit bạn có thể xem lại. Instance sản xuất có thể được bảo vệ, và khi đó quy trình của nó không đổi theo cách nào khác.

## Kết nối một dự án

Trên màn hình Projects, mở một dự án và dùng thẻ **Git** của nó. Thẻ hỏi địa chỉ kho, nhánh, một thư mục trong kho và thông tin đăng nhập. Qua API là `PUT /api/v1/projects/{project}/git`, và qua MCP là `connect_git`.

* Địa chỉ là `https://`, không có thông tin đăng nhập trong đó. HTTP dùng được cho máy chủ trên mạng của bạn. Địa chỉ SSH bị từ chối.
* Đăng nhập là một thông tin xác thực loại **Git repository login**. Nó giữ tên người dùng và token hoặc mật khẩu, được niêm phong trong kho. Một kho không cần đăng nhập thì không dùng gì. Thông tin xác thực phải ở trong dự án hoặc được chia sẻ vào đó.
* Nhánh mặc định là `main`, và một nhánh chưa tồn tại sẽ được tạo bởi lần push đầu tiên. Thư mục là nơi các tệp của dự án được đặt: để trống là gốc của kho.
* Mỗi lệnh gọi đi qua chính sách egress. Một máy chủ Git trên mạng nhà máy của bạn phải được cho phép theo tên máy chủ hoặc địa chỉ trong `HOTLOOP_CASCADE_EGRESS_ALLOW`.

Kết nối dự án với một kho hoặc thư mục khác sẽ quên những gì đã đồng bộ với kho cũ.

## Những gì có trong kho

Mỗi quy trình một tệp, trong thư mục: `oven-setpoint--0197b2a4-....yaml`, gồm tên quy trình và id của nó. Tệp là quy trình đúng như Cascade lưu. Id là thứ làm nó thành cùng một quy trình trên mọi instance. Vì vậy một quy trình được pull vào sản xuất giữ nguyên id, và đổi tên nó trong trình chỉnh sửa sẽ di chuyển tệp của nó. Thông tin xác thực không bao giờ vào kho, biến, các lần chạy hay ai là thành viên dự án cũng vậy. Chúng khác nhau giữa các môi trường, nên một quy trình tham chiếu thông tin xác thực theo ô mà nó lấp.

Các ca đánh giá của quy trình (`docs/AI.md`) đi cạnh nó dưới dạng `oven-setpoint--0197b2a4-....eval.jsonl`. Instance được bảo vệ có thể giữ lại một lần pull cho đến khi các ca của quy trình đã đổi đạt cổng đánh giá của dự án.

Một tệp viết tay cũng dùng được. Đặt tên là `anything--<a new uuid>.yaml`, hoặc chỉ `<uuid>.yaml`, và lần pull sau sẽ biến nó thành một quy trình.

## Trạng thái, push và pull

`GET .../git/status` (`git_status`) đặt từng quy trình cạnh kho:

| Trạng thái | Ý nghĩa |
|---|---|
| đồng bộ | Giống nhau ở cả hai phía. |
| chỉ ở đây | Chưa từng được push. |
| chỉ trong kho | Chưa từng được pull. |
| đổi ở đây | Đã đổi ở đây từ lần đồng bộ cuối; hãy push. |
| đổi trong kho | Đã đổi ở đó từ lần đồng bộ cuối; hãy pull. |
| đổi ở cả hai phía | Một xung đột. |
| khác nhau, chưa từng đồng bộ | Có ở cả hai phía, khác nhau, và chưa từng khớp. |
| đã xóa trong kho, đã xóa ở đây | Đã mất ở một phía từ lần đồng bộ cuối. |

**Push** (`POST .../git/push`, `git_push`) ghi mọi quy trình chưa có trong kho. Nó commit chúng dưới tên người đã push, với thông điệp họ đưa ra, rồi push. Quy trình bị xóa ở đây sẽ bị gỡ tệp. Push lại mà không có thay đổi thì không tạo commit. Quy trình đã đổi trong kho từ lần đồng bộ cuối sẽ được để yên và báo cáo. Push nó sẽ xóa thay đổi đó. Hãy pull trước, hoặc push với `force` để instance này thắng.

**Pull** (`POST .../git/pull`, `git_pull`) làm dự án khớp với kho. Tệp mới trở thành quy trình, tắt cho đến khi ai đó bật. Tệp đã đổi trở thành phiên bản mới, trong lịch sử của quy trình, cùng với phiên bản nó thay thế. Không có gì mất đi trên đường. Quy trình đã đổi ở đây và chưa push được giữ lại. Xung đột được báo cáo và để yên, trừ khi `force` nói kho thắng. Quy trình bị xóa trong kho chỉ bị xóa ở đây khi bạn truyền `prune`. Phiên bản mới của một quy trình đang hoạt động mà sẽ không chạy được bị từ chối và báo cáo, không được đặt vào.

Mỗi câu trả lời liệt kê từng quy trình cùng những gì đã làm với nó. Câu trả lời là created, updated, deleted, pushed, removed, kept, hoặc refused kèm lý do.

Push và pull cần quyền chỉnh sửa quy trình trong dự án (pull cần tạo chúng, và `prune` cần xóa chúng). Trạng thái cần đọc chúng, còn kết nối và ngắt kết nối cần `project.update`. Nhật ký kiểm toán ghi `git.connected`, `git.pushed`, `git.pulled` và `git.disconnected`.

## Môi trường

Một instance có tên cho biết nó là gì, như `development` hoặc `production`. Một huy hiệu ở đầu mọi màn hình hiển thị nó. Đặt nó ở trang Settings, hoặc bằng `HOTLOOP_CASCADE_ENVIRONMENT` (giá trị `environment` của chart). Biến thắng và không thể đổi từ trình chỉnh sửa.

Cách vận hành môi trường là một kho và một nhánh cho mỗi đường thăng cấp. Instance phát triển push lên một nhánh. Quy trình hiện có của bạn xem xét và gộp thay đổi trong Git, còn instance sản xuất pull nhánh mà nó theo. Các môi trường khác nhau có thông tin xác thực, biến và dự án riêng, vì chúng không nằm trong kho.

## Phiên bản được bảo vệ

Instance được bảo vệ từ chối để quy trình của nó bị đổi bằng tay. Trình chỉnh sửa, API và MCP từ chối tạo, lưu, khôi phục hoặc xóa một quy trình, và thông báo nói rõ lý do. Trình chỉnh sửa thôi cung cấp các hành động này. Instance vẫn pull từ Git, vì đó là cách quy trình của nó thay đổi, và nó không push lên đó. Mọi thứ khác nhau giữa các môi trường vẫn mở. Điều đó gồm thông tin xác thực, biến, chạy quy trình, đọc các lần chạy, và bật hoặc tắt một quy trình.

Chủ sở hữu hoặc quản trị viên bật nó từ trang Settings. Hoặc đặt `HOTLOOP_CASCADE_PROTECTED=true`, là giá trị `protected` của chart. Giá trị của việc triển khai là của chính instance: không cài đặt, route hay công cụ nào tắt được nó.
