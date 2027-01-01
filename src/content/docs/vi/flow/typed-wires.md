---
title: "Dây có kiểu"
description: "Đặt JSON Schema lên nút json và kiểm tra thông điệp trên dây: hình dạng sai sẽ đến nút Catch, nút này nêu tên từng trường sai."
---

Một message sai dạng là lỗi chúng ta ít muốn thấy nhất trên một dây chuyền đang chạy. Nhiệt độ đến dưới dạng chuỗi `"hot"`, thiếu `id`, một con số ở chỗ lẽ ra là danh sách: mỗi trường hợp đều để flow tiếp tục chạy trong khi một thứ ở phía sau lặng lẽ làm sai. Flow giải quyết vấn đề này bằng JSON Schema trong ba bước.

## Schema trên nút `json`

Hãy gán cho node `json` một schema trong phần cài đặt, và mọi giá trị nó xử lý đều được kiểm tra theo schema đó. Giá trị khớp thì đi tiếp, giá trị không khớp thì chuyển tới node Catch và dừng ở đó. Lỗi nêu tên từng trường sai:

```
does not match the schema: payload.temp: got string, want number; payload.id: missing property "id"
```

`msg.schemaError` mang cùng thông tin đó dưới dạng danh sách các đối tượng `{path, keyword, message}`, dành cho node Catch định tuyến theo nó. Đường dẫn được viết giống cách node Change viết: `payload.sensors[2].temp`.

Nếu node không có schema trong cài đặt và một message mang `msg.schema`, node sẽ xác thực theo schema đó, giống node `json` của Node-RED. Message đạt sẽ bị gỡ `msg.schema`, message không đạt giữ nguyên, và schema trong cài đặt được ưu tiên khi có cả hai.

- Schema là JSON Schema draft 2020-12 trừ khi nó nêu một bản nháp khác bằng `$schema`. Các bản nháp 4, 6, 7 và 2019-09 đều được chấp nhận.
- Schema không hợp lệ trong cài đặt làm việc triển khai thất bại kèm lý do của bộ kiểm tra. `msg.schema` không hợp lệ là một lỗi trên thông điệp đó.
- Schema là tự chứa. `$ref` tới một URL khác hoặc một tệp sẽ bị từ chối và không bao giờ được tải, nên một box edge không có đường ra ngoài vẫn hoạt động như mọi box khác.
- `format` được kiểm tra với các định dạng mà bộ kiểm tra biết và bị bỏ qua với phần còn lại, giống hầu hết các bộ kiểm tra.
- Một luồng không có schema ở bất cứ đâu hoạt động y hệt như trước.

Mọi thứ khác trong Flow cần kiểm tra một giá trị theo schema đều dùng cùng một gói.

## Schema trên các cổng

Bất kỳ node nào cũng có thể khai báo những gì nó nhận và những gì mỗi cổng ra cam kết. Đó là hai khóa tùy chọn trên node, nằm trong tệp flow. Mọi công cụ khác đọc tệp đều bỏ qua chúng, nên một flow mang chúng vẫn qua lại từng byte một không đổi:

```json
{"id":"sensor","type":"function","outputs":2,"wires":[["limit"],[]],
 "ew_outSchemas":[{"type":"object","properties":{"payload":{"type":"object",
   "required":["temp"],"properties":{"temp":{"type":"number"}}}}}, null]},
{"id":"limit","type":"switch","wires":[[],[]],
 "ew_inSchema":{"type":"object","required":["topic"]}}
```

`ew_inSchema` là những gì node nhận. `ew_outSchemas` là một danh sách có một schema hoặc `null` cho mỗi cổng ra. Schema mô tả toàn bộ message, nên payload là `properties.payload`. Các khóa bắt đầu bằng dấu gạch dưới, `_msgid` và phần ghi sổ nội bộ còn lại của runtime, không nằm trong những gì schema nhìn thấy, và schema đóng không cần nêu tên chúng. Đó là JSON Schema giống của node `json`, và cùng một gói kiểm tra chúng.

**Sự không khớp mà trình chỉnh sửa nhìn thấy được sẽ bị từ chối khi triển khai.** Khi cả hai đầu của một dây khai báo schema và không message nào thỏa mãn được cả hai, lần triển khai bị từ chối trước khi ghi một byte nào, giống cổng kiểm thử. Phản hồi là 422, không có gì được khởi động lại hay lưu, và nhật ký kiểm toán ghi `deploy.refused` với lý do `typed wires`.

```
the deploy was refused because of 1 typed wire problem, and the flows already running are untouched; junction "sensor" (sensor) output 1 -> "limit" (limit): payload.temp: the sender sends string and the receiver takes number
```

Nó chỉ từ chối những gì nó chứng minh được. Các trường hợp bị từ chối là: các kiểu khác nhau trên cùng một trường, giá trị nằm ngoài `enum` hoặc phạm vi của đầu kia, trường mà bên nhận yêu cầu nhưng schema đóng của bên gửi loại trừ, và trường mà bên gửi luôn gửi nhưng schema đóng của bên nhận từ chối. Bên gửi chỉ không nhắc đến một trường mà bên nhận yêu cầu thì không bị từ chối, vì message hoàn toàn có thể mang nó. Schema dùng `$ref`, `allOf`, `anyOf`, `oneOf`, `not` hoặc `if` không bị nghi ngờ ở phần đó. Một lần từ chối sai sẽ chặn triển khai vô cớ, còn những gì nó không chứng minh được vẫn bị bắt lúc chạy. Schema không biên dịch được, hoặc `ew_outSchemas` dài hơn số cổng ra của node, cũng bị từ chối theo cách đó. Các lần hoàn tác không được kiểm tra, vì cùng lý do chúng không bị các bài kiểm thử chặn.

**Giá trị trực tiếp của node Inject được tính là một kiểu.** Inject không có schema riêng, và những gì nó đặt chắc chắn cũng có giá trị như một schema. Khi một Inject được nối thẳng vào node có `ew_inSchema`, payload trực tiếp và mọi thuộc tính trực tiếp khác mà nó đặt sẽ được kiểm tra theo schema đó khi triển khai. Giá trị trực tiếp mà bên nhận không bao giờ nhận được sẽ bị từ chối theo cách tương tự, với cùng mã 422 và cùng `deploy.refused` trong nhật ký kiểm toán:

```
inject "reading" (i1) output 1 -> "limit" (l1): payload: the inject sets "hot", which the receiver does not take: got string, want number
```

Chỉ giá trị trực tiếp mới được kiểm tra: một chuỗi, một số, một boolean hoặc JSON. Dấu thời gian, biến môi trường, context của flow hay toàn cục, thuộc tính message khác, JSONata, buffer hoặc biểu thức chính quy không được biết cho đến khi node kích hoạt, nên bước kiểm tra bỏ qua chúng và không bao giờ đoán. Thuộc tính bắt buộc mà Inject không đặt cũng không phải xung đột, vì một giá trị không tĩnh có thể đặt nó. Chỉ dây từ Inject tới node được xét. Giá trị trực tiếp đi qua node khác trước thì để cho bước kiểm tra lúc chạy. Trình chỉnh sửa vẽ cùng xung đột đó trên dây ấy.

**Sự không khớp mà trình chỉnh sửa không nhìn thấy sẽ đi tới node Catch và một chỉ số.** Message đến một node mà vi phạm `ew_inSchema` của nó sẽ không bao giờ tới node. Message rời một cổng mà vi phạm schema của cổng sẽ bị chặn ở bên gửi và không bao giờ được giao. Dù thế nào, nó được nâng lên thành lỗi từ node giữ schema. Node Catch nhận đường dẫn của từng trường sai trong `msg.error.message` và dưới dạng danh sách trong `msg.error.violations`, mỗi mục là `{path, keyword, message}`:

```
the message does not match the schema of output 1: payload.temp: got string, want number
```

`hotloop_flow_node_schema_mismatches_total` đếm chúng theo từng nút, và cũng đếm các sự không khớp của nút `json`. Một nút không có schema tốn một lần kiểm tra nil, và một luồng không có schema nào hoạt động y hệt như trước.

## Kiểu trên các dây, trong trình chỉnh sửa

Dây có kiểu ở một trong hai đầu sẽ mang kiểu đó. Trình chỉnh sửa viết kiểu lên dây, ở giữa đường cong. Nó hiển thị kiểu của bên gửi bằng vài ký tự (`payload {temp: number}`), và toàn bộ nội dung khi bạn rê chuột lên dây.

- **Cả hai đầu khai báo kiểu và khớp nhau:** viền xanh lá, kiểu của bên gửi.
- **Chỉ một đầu khai báo:** nét đứt và mờ, để bạn thấy dây nào vẫn chưa có kiểu.
- **Cả hai đều khai báo và không bao giờ khớp nhau được:** dây và nhãn của nó chuyển đỏ và nói rõ trường nào, `≠ payload.temp`. Chú giải công cụ có lý do từ runtime. Lần triển khai sẽ từ chối nó, và giờ bạn thấy nó trước khi nhấn Deploy.

Màu đỏ không phải trình chỉnh sửa tự đoán. Nó hỏi runtime, qua `POST /flows/types`, vốn chạy chính bước kiểm tra mà lần triển khai dùng để từ chối. Vì vậy canvas và lần triển khai không thể mâu thuẫn nhau. Trình chỉnh sửa chỉ hỏi khi có thứ gì đó trên canvas có schema, ngay sau lần chỉnh sửa cuối. Flow không có schema thì không gọi gì và không vẽ thêm gì.

Đặt các kiểu trong hộp thoại của nút, dưới **Types**: một schema đầu vào và một schema cho mỗi cổng đầu ra. Để trống nghĩa là không có kiểu, và một nút bạn chưa từng gán kiểu sẽ không có thêm các khóa. Viết thứ không phải JSON, hoặc không phải một đối tượng, sẽ bị từ chối trong hộp thoại.
