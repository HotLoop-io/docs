---
title: "SDK trình kết nối"
description: "Mô tả một web API trong một tệp và mọi lệnh gọi trở thành một bước: đặc tả đã công bố, công cụ để thử và một chỉ mục để chia sẻ."
---

Trình kết nối là một tệp cho biết cách gọi một web API. Nó cho biết API ở đâu, đăng nhập thế nào, mỗi lệnh gọi nhận gì và trả lời gì. Cascade biến mỗi thao tác thành một bước, không có mã nào để viết hay chạy. Định dạng được công bố (`connector schema` in ra JSON Schema của nó) và có phiên bản. Vì vậy trình kết nối do bất kỳ ai viết đều chạy giống nhau trên mọi Cascade đọc cùng phiên bản, và tệp nhị phân có các công cụ để viết, thử, công bố và cài đặt một trình kết nối.

Trình kết nối làm được những gì một bước HTTP làm được: gọi một API bằng một lần đăng nhập. Điều nó thêm vào là một lệnh gọi có tên, các đầu vào là một biểu mẫu trong trình chỉnh sửa, một đăng nhập là loại thông tin xác thực riêng, và việc chia sẻ dưới dạng tệp.

## Chúng nằm ở đâu

Các tệp trình kết nối được đọc một lần, khi khởi động, từ `HOTLOOP_CASCADE_CONNECTORS_DIR` (mặc định là thư mục `connectors` trong thư mục dữ liệu). Một tệp không đọc được sẽ bị bỏ qua cùng cảnh báo trong log nói rõ lỗi gì, trong khi các tệp còn lại vẫn tải. Hãy khởi động lại để áp dụng thay đổi. `hotloop-cascade connector list` cho biết trong thư mục có gì. Mỗi thao tác là một loại bước tên `<connector>.<operation>`. Thông tin xác thực của trình kết nối, nếu có, là loại thông tin xác thực riêng trong màn hình Credentials.

Mỗi lệnh gọi đi qua chính sách egress, nên một API trên mạng nhà máy của bạn phải được cho phép (`HOTLOOP_CASCADE_EGRESS_ALLOW`). Một trình kết nối chỉ chạm được đến một địa chỉ gốc mà nó nêu tên, và một đường dẫn không thể vượt ra ngoài đó.

## Tệp

```yaml
connector: 1                 # the spec version; a build refuses one it doesn't read
name: acme-erp               # lowercase letters, digits, dashes; the steps are acme-erp.<operation>
title: Acme ERP
version: 1.2.0
description: Orders and parts from the Acme ERP.
credential:                  # optional: the login the steps use
  title: Acme ERP login
  fields:
    - {name: baseUrl, title: Base URL, required: true}
    - {name: token, title: API token, secret: true, required: true}
base: credential.baseUrl     # an https:// address, or credential.<field>
auth: {type: bearer, field: token}
headers: {X-Client: cascade} # sent on every call
operations:
  - name: getOrder
    title: Get an order
    method: GET              # GET, POST, PUT, PATCH or DELETE
    path: /orders/{id}
    params:
      - {name: id, title: Order id, in: path, required: true}
      - {name: expand, in: query, kind: boolean}
  - name: listOrders
    title: List orders
    method: GET
    path: /orders
    result: {path: data, each: true}
    paginate: {type: cursor, param: cursor, next: meta.next}
  - name: createOrder
    title: Create an order
    method: POST
    path: /orders
    params:
      - {name: customer, in: body, required: true}
      - {name: quantity, in: body, kind: integer}
      - {name: Idempotency-Key, in: header}
```

**auth** là `none`, `bearer` (`field` giữ token), `header` (`name` và `field`), `query` (`name` và `field`) hoặc `basic`. Với loại cuối, `username` và `password` gọi tên các trường của thông tin xác thực. Bí mật ở lại trong thông tin xác thực; tệp không bao giờ chứa bí mật nào.

**params** là các đầu vào của một thao tác và trở thành biểu mẫu của bước. `in` cho biết mỗi cái đi đâu. `path` điền vào `{name}` trong đường dẫn, đã được escape, và phải là bắt buộc. Các chỗ khác là `query`, `header` và `body`, là một trường của đối tượng JSON được gửi. `kind` là `string` (mặc định), `text`, `number`, `integer`, `boolean`, `object`, `list` hoặc `options` (với `options: [a, b]`). Đối tượng hoặc danh sách đi vào phần thân. Giá trị không khớp kiểu của nó, hoặc một giá trị bắt buộc bị trống, sẽ dừng bước trước khi gửi bất cứ thứ gì. Như mọi đầu vào của bước, một tham số có thể là một biểu thức.

**result** cho biết các mục ở đâu. Không có `result` thì câu trả lời chính là mục. Một giá trị trần là `{"value": ...}`, văn bản là `{"body": ...}` và câu trả lời rỗng là `{"status": 204}`. `path` là đường dẫn có dấu chấm vào trong câu trả lời. Với `each: true`, danh sách ở đó trở thành một mục cho mỗi phần tử, đó là cách một bước xuất ra nhiều mục. Một câu trả lời là `null` ở nơi lẽ ra là danh sách được coi là danh sách rỗng.

**paginate** duyệt một danh sách thay bạn, cho một GET có `result.each`. `type: cursor` gửi con trỏ trong tham số truy vấn `param` và đọc con trỏ tiếp theo từ câu trả lời tại `next`. Nó dừng khi giá trị đó rỗng hoặc thiếu. `type: page` đếm tăng từ `start` (1) và dừng ở trang không có mục. Cả hai dừng ở `maxPages` (100).

Một lệnh gọi thất bại là một bước thất bại kèm điều API đã nói, được phân loại theo cách các trình kết nối tích hợp phân loại. Chính sách thử lại của bước thử lại 429 hoặc 5xx, bỏ qua 4xx và tôn trọng `Retry-After`. URL không bao giờ được đặt vào thông báo, vì nó có thể mang một khóa.

## Cách viết một trình kết nối

```bash
hotloop-cascade connector init acme -o acme.yaml     # a starting point
hotloop-cascade connector validate acme.yaml         # everything wrong with it, in one list
hotloop-cascade connector call acme.yaml getOrder \
    --param id=7 --credential baseUrl=https://erp.plant.lan --credential token=... \
    --allow erp.plant.lan                            # try one operation against the real API
hotloop-cascade connector schema > connector.schema.json   # for your editor
```

`call` chạy thao tác như một bước sẽ chạy, qua cùng đoạn mã, và in ra một dòng JSON cho mỗi mục.

## Công bố và cài đặt

Chỉ mục là một tệp tĩnh mà ai cũng có thể lưu trữ cạnh các tệp trình kết nối, không có gì chạy phía sau:

```bash
hotloop-cascade connector index ./published -o ./published/index.yaml
```

`index` đọc mọi tệp trình kết nối trong thư mục, kiểm tra từng tệp và liệt kê chúng cùng một SHA-256 cho mỗi tệp. Đặt thư mục lên bất kỳ máy chủ web nào. Trên một máy chủ Cascade:

```bash
hotloop-cascade connector install acme --index https://plant.example/connectors/index.yaml
hotloop-cascade connector install acme --index ... --version 1.1.0
```

`install` tải chỉ mục, chọn phiên bản (mới nhất theo mặc định) và tải tệp từ cạnh chỉ mục. Nó từ chối tệp nếu hash của nó không phải của chỉ mục hoặc tên và phiên bản không phải cái đã yêu cầu. Sau đó nó kiểm tra tệp theo đặc tả, và chỉ khi đó mới ghi vào thư mục trình kết nối. Hãy khởi động lại Cascade để tải nó. Bạn nêu tên chỉ mục một lần, khi chạy `install`, và Cascade không bao giờ tự tải một chỉ mục.
