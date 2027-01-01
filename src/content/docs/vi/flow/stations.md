---
title: "Đẩy tới các trạm của một tenant"
description: "Một tệp luồng và các sơ đồ FlowLab của nó tới mọi bản cài Flow của tenant, từng trạm một, kiểm tra sau mỗi trạm và hoàn tác trạm nào hỏng."
---

Một tenant trong EmberNET có thể chạy nhiều bản cài HotLoop Flow, mỗi nhà máy hoặc mỗi dây chuyền một bản. Chúng tôi gọi mỗi bản là một trạm. Trang này đưa một tệp luồng, tức một bộ sơ đồ FlowLab, lên tất cả các trạm, kiểm tra từng trạm và trả trạm về trạng thái cũ nếu nó bị lỗi.

Tóm lại, `hotloop-flow stations push -tenant acme -file flows.json` đẩy tới các trạm mà EmberNET hiển thị là đang chạy cho `acme`, lần lượt từng trạm. Nếu sau đó một trạm không ổn, chính trạm đó quay về trạng thái trước và lệnh đẩy dừng lại. Nếu tệp sẽ khởi động lại một logger đang chạy thì chưa có gì xảy ra cho đến khi bạn đồng ý việc khởi động lại.

## Các trạm đến từ đâu

Không ai nhập tay một trạm. Danh sách là danh sách mà bảng điều khiển EmberNET hiển thị là đang chạy cho tenant, cũng là danh sách ở trang Running Apps của nó. Danh sách gồm mọi ứng dụng có nhãn `hotloop-flow` đang chạy và thuộc về tenant. Trạm được truy cập qua địa chỉ Flux khi bảng điều khiển báo có, còn không thì qua địa chỉ cluster. Hãy chạy lệnh đẩy từ nơi phân giải được địa chỉ đó.

Tenant luôn được chỉ định, và một lệnh đẩy chỉ dành cho đúng tenant đó. Bảng điều khiển được hỏi bằng token bảng điều khiển của bạn và giới hạn bạn trong các tenant bạn nhìn thấy. Câu trả lời được kiểm tra lại: một hàng đến từ tenant khác sẽ bị loại bỏ và được đếm, không bao giờ được dùng. Tenant không có Flow nào đang chạy sẽ trả về lỗi.

## Lệnh

```bash
hotloop-flow stations list -tenant acme
hotloop-flow stations push -tenant acme -file flows.json -note "new line 3 logger"
```

Địa chỉ bảng điều khiển lấy từ `-dashboard` hoặc `HOTLOOP_FLOW_DASHBOARD_URL`, còn token của nó lấy từ `-dashboard-token-file` hoặc `HOTLOOP_FLOW_DASHBOARD_TOKEN`. Token mà các trạm chấp nhận lấy từ `-token-file` hoặc `HOTLOOP_FLOW_TOKEN`, giống như với `hotloop-flow deploy`. Tạo nó bằng `hotloop-flow token`, rồi cấp cho mỗi trạm token đó dưới dạng token API có `flows.read`, `flows.write` và `status.read`. Token triển khai thông thường chỉ có hai quyền đầu, còn bước kiểm tra cần quyền thứ ba để đọc sơ đồ của từng trạm. Các trạm của cùng một tenant dùng chung một token.

| Cờ | Chức năng |
|---|---|
| `-dry-run` | Lập kế hoạch cho mọi trạm và không thay đổi trạm nào. Hiển thị những gì đang chạy, mỗi trạm sẽ khởi động lại gì và những trạm nào không lập kế hoạch được. |
| `-confirm-restart` | Bạn đồng ý rằng các logger đang chạy có thể bị khởi động lại bởi lần đẩy này. |
| `-window 02:00-04:00` | Các giờ mà việc khởi động lại đã được đồng ý trước, trong `-window-zone` (tên IANA, UTC nếu bỏ trống). Một lần đẩy trong khung giờ này sẽ tiến hành. Khung có thể qua nửa đêm, `22:00-02:00`. |
| `-settle 5s` | Thời gian các sơ đồ của một trạm có để khởi động trước khi bước kiểm tra coi chúng là không chạy. |
| `-json` | Báo cáo dưới dạng JSON. |

Mã thoát 0 nghĩa là mọi trạm đã xong. Mã 3 nghĩa là một trạm bị lỗi và lệnh đẩy đã dừng, còn 4 nghĩa là lệnh đẩy đang chờ bạn đồng ý các lần khởi động lại. Mã 5 nghĩa là một số trạm bị bỏ qua vì chúng không trả lời hoặc không thể lập kế hoạch.

## Một lần đẩy làm gì

Trước tiên nó lập kế hoạch cho mọi trạm mà không thay đổi trạm nào. Với mỗi trạm, nó đọc tệp luồng và bản sửa đổi đang chạy, tìm bản ghi triển khai có thể quay về, rồi liệt kê các sơ đồ. Sau đó nó tính xem tệp sẽ khởi động lại những logger đang chạy nào. Rồi, nếu không có gì cần một lời đồng ý, nó đi từng trạm theo thứ tự tên.

1. **Triển khai** tệp với bản sửa đổi mà kế hoạch đã thấy, nhờ đó một lần triển khai do người khác thực hiện ở giữa sẽ bị từ chối và không bao giờ bị ghi đè. Chỉ phần nào thay đổi mới khởi động lại. Thông tin xác thực không bao giờ được gửi đi. Mỗi trạm giữ mật khẩu riêng, và việc ghi vào thiết bị vẫn tắt cho đến khi có người ở trạm đó bật lên.
2. **Kiểm tra.** Trạm phải trả lời đúng bản sửa đổi mà mọi trạm phải có. Bản sửa đổi được tính từ nội dung tệp, nên cùng một tệp là cùng một bản sửa đổi ở mọi nơi. Lệnh đẩy nêu rõ đó là bản nào trước khi bắt đầu. Mọi sơ đồ trong tệp tự khởi động đều phải có trên trạm, không có vấn đề, và đang chạy hoặc đã xong trong thời gian ổn định. Một node không khởi động được cũng khiến bước kiểm tra thất bại.
3. **Trạm không qua được bước kiểm tra sẽ được trả về.** Nó được hoàn về lần triển khai trước đó, như một lần triển khai riêng, rồi được kiểm tra để bảo đảm đã về bản sửa đổi cũ. Lệnh đẩy dừng tại đó.

Báo cáo cho biết điều gì đã xảy ra với từng trạm:

| Trạng thái | Ý nghĩa |
|---|---|
| `done` | Đã triển khai và qua bước kiểm tra. |
| `unchanged` | Đã ở bản sửa đổi này, và các sơ đồ của nó đúng như yêu cầu. |
| `failed` | Chưa triển khai (trạm từ chối, hoặc ai đó đã triển khai ở giữa), hoặc đã ở bản sửa đổi này và chưa ổn. Không có gì bị thay đổi. |
| `reverted` | Không qua bước kiểm tra và đã trở về bản sửa đổi nó từng có. |
| `revert-failed` | Không qua bước kiểm tra và không thể hoàn tác. Trạm này cần một con người. |
| `skipped` | Không bị đụng tới. Nó không trả lời, hoặc không có bản ghi triển khai của bản sửa đổi đang chạy, nên một lần đẩy thất bại không thể được hoàn tác ở đó. Hãy triển khai tới nó một lần bằng tay, hoặc sửa đường liên kết, rồi đẩy lại. |
| `not-started` | Việc đẩy đã dừng trước trạm này. Nó vẫn như cũ. |
| `planned` | Câu trả lời của một lần chạy thử. |

Các trạm bị bỏ qua không làm dừng lệnh đẩy. Lệnh đẩy có thể lặp lại: một trạm đã ở đúng bản sửa đổi được ghi là `unchanged`, nên lần đẩy thứ hai chỉ hoàn tất phần lần đầu chưa làm được.

## Khởi động lại

Sơ đồ tự khởi động là một logger. Triển khai bản đã thay đổi sẽ khởi động lại nó, còn sơ đồ bị xóa thì dừng. Lệnh đẩy mà sẽ làm vậy với một logger đang chạy sẽ dừng trước khi chạm vào bất cứ thứ gì. Báo cáo nêu tên từng trạm và từng logger. Sau đó một trong ba điều này cho phép nó tiếp tục:

- bạn trả lời có ở dấu nhắc, khi lệnh được chạy trong terminal;
- bạn truyền `-confirm-restart`;
- thời điểm nằm trong khung giờ bạn đã cho bằng `-window`.

Không gì khởi động lại nếu thiếu một trong số đó. Một sơ đồ không thay đổi giữ nguyên lượt chạy của nó, và một sơ đồ mới thì chỉ khởi động.

## Từ một instance, và cho một tác nhân

Một instance có thể đẩy tới các trạm của tenant mình qua API quản trị, và các công cụ MCP `list_stations` và `push_to_stations` dùng đường này. Hãy đặt cả bốn giá trị sau, trong tệp cấu hình dưới `stations:` hoặc bằng biến môi trường. Khi đó các route `GET /stations` và `POST /stations/push` xuất hiện. Thiếu chúng thì các route này không tồn tại.

| Cài đặt | Biến môi trường | Là gì |
|---|---|---|
| `stations.dashboardUrl` | `HOTLOOP_FLOW_STATIONS_DASHBOARD_URL` | Bảng điều khiển EmberNET biết các bản cài của tenant. |
| `stations.tenant` | `HOTLOOP_FLOW_STATIONS_TENANT` | Tenant duy nhất mà instance này đẩy cho. Một yêu cầu không thể nêu tên tenant khác. |
| `stations.dashboardTokenFile` | `HOTLOOP_FLOW_STATIONS_DASHBOARD_TOKEN_FILE` | Một tệp chứa token bảng điều khiển. |
| `stations.deployTokenFile` | `HOTLOOP_FLOW_STATIONS_DEPLOY_TOKEN_FILE` | Một tệp chứa token triển khai mà các trạm chấp nhận. |

Trong chart, chúng là `stations.dashboardUrl`, `stations.tenant`, `stations.dashboardTokenSecret` và `stations.deployTokenSecret`, mỗi Secret chứa một token và được gắn như một tệp. Với Podman và Quadlet, chúng là bốn biến môi trường và hai secret được gắn trong [Triển khai Flow](/vi/flow/deploying/). Hãy đặt cả bốn hoặc không đặt gì: bản render chart chỉ có một số sẽ bị từ chối, và việc khởi động chỉ có một số cũng vậy.

`POST /stations/push` cần `flows.write` và nhận `{flows, note, confirmRestart, window, windowZone, dryRun}`. Bỏ `flows` thì nó đẩy những gì instance này đang chạy. Nó trả về cùng báo cáo, thêm `ok`, và một lần đẩy nằm trong nhật ký kiểm toán dưới tên `stations.push`. `GET /stations` cần `flows.read`. Lệnh đẩy đang chờ một lời đồng ý sẽ trả về `needsConfirm` true và chưa thay đổi gì. Hãy gửi lại với `confirmRestart` hoặc một khung giờ.

## Đã chạy với những gì

Một bản thay thế đã phục vụ câu trả lời của bảng điều khiển, vì bảng điều khiển cần một người đã đăng nhập và một cluster. Dạng của danh sách ở bảng điều khiển được đọc từ bảng điều khiển thật cho một tenant thật. Hãy kiểm tra bằng `stations list` và `-dry-run` rằng địa chỉ bảng điều khiển đưa ra truy cập được từ nơi bạn chạy lệnh đẩy.
