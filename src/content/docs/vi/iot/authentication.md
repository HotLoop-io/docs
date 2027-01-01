---
title: "Đăng nhập, vai trò và người dùng"
description: "Thiết lập đăng nhập, vai trò, token và màn hình người dùng, và xem triển khai sau proxy tin cậy phải khai báo gì để bỏ qua chúng."
sidebar:
  label: "Xác thực và người dùng"
---

:::note[Sắp có gì nữa]
Trang này còn nói về một vài thứ mới hơn HotLoop core 4.33.1, bản phát hành mới nhất. Một số phần có thể chưa có trong bản bạn đã cài. [Ghi chú phát hành](/vi/releases/) cho biết cái gì đã thay đổi.
:::

Mọi lệnh ghi trong nhà máy của bạn nên mang tên một con người, và đăng nhập, vai trò và token riêng của HotLoop bảo đảm điều đó. Chúng là một phần của HotLoop từ bản 4.4.0, và mọi sản phẩm giờ đều yêu cầu đăng nhập theo mặc định. Trước 4.4.0, reverse proxy của dashboard EmberNET và một NetworkPolicy là toàn bộ vành đai bảo vệ. Người thực hiện được ghi cho một lệnh ghi lấy từ một header do proxy đặt. Bất cứ thứ gì khác trên cùng phân đoạn mạng mà tới được cổng đều có thể giả nó.

Một lệnh `helm install` trần hay một unit Podman Quadlet giờ khởi động và yêu cầu đăng nhập. Chạy không đăng nhập vẫn có, có chủ ý, cho triển khai được cô lập sau dashboard: xem [Chạy không cần đăng nhập](#chạy-không-cần-đăng-nhập).

## Tóm tắt: ai đăng nhập được và làm được gì

- **Người dùng cục bộ, mật khẩu bcrypt, phiên phía máy chủ.** Chưa có nhà cung cấp danh tính bên ngoài. Xem [Truy cập của agent](/vi/iot/mcp/) cho vành đai bearer token riêng bảo vệ giao diện agent, thứ mà phần này không thay thế.
- **Ba vai trò nhà máy, admin, operator và viewer, và ba vai trò gia đình, adult, kid và guest.** Admin làm được mọi thứ, kể cả quản lý người dùng. Operator đọc được mọi thứ, ghi tag, xác nhận báo động và kích hoạt tự động hóa, còn viewer đọc được mọi thứ và không làm gì khác. Một người dùng cũng có thể được cấp một danh sách quyền tường minh thay vì vai trò, cho những gì hẹp hơn. Các vai trò gia đình nằm ở [Vai trò gia đình](#vai-trò-hộ-gia-đình).
- **Một phiên là cookie hoặc bearer token**, tùy máy khách thấy tiện hơn. Giao diện trình duyệt dùng cookie; script hoặc dịch vụ khác dùng `Authorization: Bearer <token>`.
- **Bảng dùng chung đăng nhập bằng PIN hoặc thẻ** và đăng xuất khi không ai chạm vào. Mọi lệnh ghi ở đó đều mang tên một người. Xem [Bảng kiosk](#bảng-kiosk-mã-pin-hoặc-thẻ-và-tự-đăng-xuất-khi-nhàn-rỗi).
- **Phiên hết hạn.** `HOTLOOP_AUTH_SESSION_TTL`, mặc định 12 giờ. Không có "ghi nhớ đăng nhập", vì một phiên kéo dài hơn ca làm việc là một phiên không ai trông chừng.

## Tạo tài khoản đầu tiên

Chart tạo một tài khoản ở lần cài đặt đầu tiên và chỉ hiển thị một lần, trong phần NOTES của `helm install`:

```
helm install hotloop ./charts/hotloop \
  --namespace hotloop --create-namespace
```

Khi chạy trực tiếp tệp nhị phân, hãy tạo một mã băm và đặt hai biến:

```sh
hotloop hash-password
# Password: ********
# Confirm password: ********
# $2a$10$....................................................

export HOTLOOP_AUTH_ENABLED=true
export HOTLOOP_ADMIN_USER=admin
export HOTLOOP_ADMIN_PASSWORD_HASH='$2a$10$....................................................'
```

`hash-password` cũng nhận `-password` trực tiếp, cho script đã có sẵn mật khẩu:

```sh
hotloop hash-password -password 'something-long'
```

Tài khoản admin được tạo ở đây là **bootstrap**, không phải công tắc đặt lại. Khi nó đã tồn tại, đổi `HOTLOOP_ADMIN_PASSWORD_HASH` rồi khởi động lại không làm gì cả. `EnsureAdminUser` chỉ tạo tài khoản khi tên người dùng đó chưa tồn tại. Vì vậy một giá trị ở đây không bao giờ ghi đè mật khẩu mà người vận hành đã đổi trong UI. Điều này quan trọng nhất khi nâng cấp Helm: áp dụng lại cùng `values.yaml` không được lặng lẽ hoàn lại mật khẩu của ai đó.

## Vai trò quyết định mỗi người làm được gì

| Vai trò | Làm được gì |
|---|---|
| **admin** | Mọi thứ: `*`. Kể cả tạo, vô hiệu hóa và xóa người dùng. |
| **operator** | Đọc mọi màn hình. Ghi tag (`POST /api/write`) và ra lệnh cho thực thể (`POST /api/services/...`), đặt helper (`helpers.write`, xem [Helper](/vi/iot/helpers/)), chạy và dừng script (`scripts.run`, xem [Script](/vi/iot/scripts/)), áp dụng recipe (`recipes.apply`, xem [Công thức điểm đặt](/vi/iot/recipes/)), tạo quy tắc từ blueprint và nâng cấp quy tắc đó (`blueprints.apply`, xem [Blueprint](/vi/iot/blueprints/)), xem các màn hình Glass dành cho vai trò đó (`dashboards.read`, xem [HotLoop Glass](/vi/iot/dashboards/)), đọc năng lượng đã dùng và chi phí (`energy.read`, xem [Năng lượng](/vi/iot/energy/); tạo đồng hồ đo hay biểu giá là `energy.write`, của admin), sắp xếp lại bảng, xác nhận/hoãn/bỏ hoãn báo động, kích hoạt tự động hóa. Không sửa được *định nghĩa* thiết bị, tag, báo động, tự động hóa, script, recipe, blueprint hay màn hình Glass, và không quản lý được người dùng. |
| **viewer** | Đọc mọi màn hình. Không làm gì khác. |
| **adult** | Làm những gì operator làm, và biết hộ gia đình đang ở đâu (`presence.read`, `presence.report`, xem [Hiện diện và hộ gia đình](/vi/iot/presence/)). Không quản lý được người dùng. |
| **kid** | Đọc các phòng, thực thể và bảng điều khiển. Điều khiển đèn, quạt và công tắc và không gì khác: không khóa, rèm, van, điều hòa, số, cảnh hay kịch bản, không ghi tag thô, không nhật ký, không người dùng. Báo cáo nơi của chính điện thoại mình. |
| **guest** | Đọc các phòng và bảng điều khiển, và điều khiển đèn. Không gì khác: không nhật ký, không hiện diện, không người dùng. |

Một người dùng có thể được cấp danh sách `permissions` tường minh thay vì vai trò. Danh sách **thay thế** hoàn toàn vai trò và không bao giờ cộng thêm vào nó. Một người dùng hoặc là "vai trò operator" hoặc là "đúng những quyền này". Nhờ vậy chỉ một nơi cho thấy người đó làm được gì.

Chuỗi quyền có dạng `resource.action`, `tags.write`, `alarms.ack`, hoặc ký tự đại diện tài nguyên, `tags.*`, hoặc ký tự đại diện toàn cục `*`. Nhờ đó nó không thể lệch khỏi những gì mã kiểm tra.

## Vai trò hộ gia đình

Một ngôi nhà có ba loại người, và operator với viewer của nhà máy không phải loại nào trong số đó. Khác biệt là người đó ra lệnh được cho những loại thực thể nào, đó là dạng có phạm vi của `values.write`:

| Quyền | Cho phép một người điều khiển gì |
|---|---|
| `values.write` | Mọi loại thực thể và ghi tag thô. Mọi tài khoản có từ trước các vai trò hộ gia đình đều có quyền này. |
| `values.write.<domain>` | Chỉ các thực thể của miền đó: `values.write.light`, `values.write.fan`, `values.write.switch`. |
| `values.write.*` | Mọi miền, nhưng không gồm ghi tag thô. |

Kid có `light`, `fan` và `switch`; guest có `light`. Một lệnh gọi lên khóa, rèm, van hay số từ một trong hai trả về `403` và nêu tên quyền. Việc từ chối nằm trong bản ghi của thực thể như mọi từ chối khác.

### Gọi với tư cách người đã nói

Trợ lý giọng nói nghe một người và hành động thay họ. Nó đăng nhập bằng tài khoản dịch vụ có danh sách quyền đúng là `users.actas`. Nó gửi tên tài khoản của người đó trong mỗi cuộc gọi:

```
Authorization: Bearer <the assistant's token>
X-HotLoop-Act-As: ben
```

Khi đó cuộc gọi là của Ben. Quyền của anh ấy quyết định. Tên anh ấy là người thực hiện trong nhật ký kiểm toán lệnh ghi và logbook, và nguồn của lệnh ghi là `voice`. Tên của chính tài khoản dịch vụ chỉ là cánh cửa và được ghi lại. Không có gì ở tài khoản làm rộng thêm những gì Ben làm được.

`users.actas` không bao giờ nằm trong một vai trò, và ký tự đại diện không giữ nó. Vì vậy phiên admin không thể bị biến thành người khác bằng một header. Bất cứ tài khoản nào khác gửi `X-HotLoop-Act-As` đều bị từ chối với `403`. Tên không phải tài khoản đang hoạt động cũng vậy. Một cuộc gọi không bao giờ bị lặng lẽ thực hiện dưới tên sai người. Đừng cấp cho tài khoản của trợ lý bất kỳ quyền nào khác.

## Chọn mức bảo mật

Vai trò cho biết một người làm được gì trong HotLoop. **Mức bảo mật** cho biết người đó ghi được những thiết bị nào, giống Ignition. Một mức được gọi bằng một đường dẫn, `Authenticated/Roles/Maintenance`, và một người giữ danh sách các mức đó bên cạnh vai trò. Đặt chúng ở **Settings, Users** (Edit, Security levels), hoặc bằng `securityLevels` trên `POST /api/users` và `PUT /api/users/{username}`. `PUT` bỏ trống trường này sẽ giữ các mức người đó đang có; danh sách rỗng sẽ gỡ chúng đi.

Một tag có thể yêu cầu các mức (`writeLevels` trên tag). Máy chủ từ chối lệnh ghi vào nó khi người đó không giữ mức nào trong số đó, bất kể màn hình, client hay token nào thực hiện. Câu trả lời là `403`, nêu rõ cần những mức nào. Mức được giữ đáp ứng mức cần khi nó là chính mức đó hoặc nằm dưới nó trên đường dẫn. Vì vậy người giữ `Authenticated/Roles/Engineer` đáp ứng yêu cầu `Authenticated/Roles`. Tài khoản có quyền `*` (vai trò admin) đáp ứng mọi mức, nên không admin nào mất gì. Kỹ thuật viên bảo trì được đúng các lệnh ghi của bảo trì.

Tag được lưu không có `writeLevels` giữ các mức nó đang có; danh sách rỗng xóa chúng. Nhập Perspective đặt chúng từ các guard mà màn hình cũ có ([Nhập Perspective](/vi/iot/perspective-import/#mức-bảo-mật)). Các mức có trong phản hồi đăng nhập và `GET /api/auth/session`, để màn hình hiện hoặc ẩn một điều khiển. Máy chủ mới là bên từ chối.

## Bảng kiosk: mã PIN hoặc thẻ, và tự đăng xuất khi nhàn rỗi

Bảng dùng chung không bao giờ nên ghi dưới tên chính nó. Trên máy tính của bạn, bạn gõ mật khẩu một lần. Lệnh ghi đi thẳng qua Safe writes và ghi tên bạn, như vẫn luôn thế. Bảng trên tường không phải máy tính của ai. Đăng nhập là `panel-3`, nó khiến dấu vết kiểm toán ghi "panel-3 đã mở van", chẳng cho bạn biết gì. Vì vậy bảng đăng nhập một người bằng PIN hoặc thẻ. Mọi lệnh ghi là của người đó, và bảng đăng xuất họ khi không ai chạm vào.

### Người vận hành thấy gì

Bảng là một màn hình vật lý: HotLoop mở ở `/?screen=<name>` (xem [HotLoop Glass](/vi/iot/dashboards/#vai-trò-và-màn-hình)). Khi chưa ai đăng nhập, nó hiện một trường, "PIN or badge", và không gì của nhà máy. Gõ PIN rồi nhấn Enter, hoặc quét thẻ. Bảng mở màn hình Glass của nó với thông tin ai đang đăng nhập và nút **Sign out** ở góc. Nút ghi hỏi xác nhận và lý do như mọi nơi khác. Lệnh ghi được ghi vào tên người đó.

Bảng không có bàn phím cho PIN, vì trình duyệt của nó (Firefox ở chế độ kiosk trên Linux) không vẽ bàn phím nào. Vì vậy màn hình đăng nhập hiện một **PIN pad** dọc đáy màn hình ngay khi bảng yêu cầu. Pad hiện PIN dưới dạng dấu chấm và giữ mọi chữ số. PIN bắt đầu bằng số không không giống PIN không có số đó. Phím Enter của nó đăng nhập. Đầu đọc thẻ gõ phím vẫn gõ vào trường. Giá trị thẻ không phải chữ số có phím **abc** để biến pad thành bàn phím. PIN sai xóa trường và đưa pad trở lại. Có thể tắt pad cho một bảng bằng `keys=off` trong địa chỉ của nó; xem [Bàn phím trên màn hình](/vi/iot/dashboards/#vai-trò-và-màn-hình).

Sau giới hạn nhàn rỗi, bảng đăng xuất người đó và quay về trường PIN. Máy chủ áp giới hạn này cũng như trang. Nó xóa phiên kiosk đã nhàn rỗi chừng đó. Lệnh ghi gửi kèm cookie của nó sau đó bị từ chối với `401`, nên một trang đã đóng hay bị treo không bao giờ để ai đó ở trạng thái đăng nhập. Để dùng bảng bằng mật khẩu, chọn "Use a password" dưới trường. Đó là đăng nhập thông thường, với 12 giờ thông thường và không có giới hạn nhàn rỗi, vì đó là đăng nhập riêng của ai đó.

Chạm nghĩa là một lần chạm, một cú nhấp, một phím hoặc một lệnh ghi. Màn hình Glass làm mới số liệu và luồng trực tiếp không được tính, vì chúng chạy dù có hay không có ai ở đó.

### Thiết lập

Admin cấp cho mỗi người một mã trong **Cài đặt, Người dùng**: **PIN hoặc thẻ** trên hàng của họ, nhập mã hai lần, **Đặt**. Hoặc qua API, cách mà một script cấp thẻ sẽ dùng:

```sh
curl -X PUT -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' \
  -d '{"code":"482913"}' https://gateway/api/users/olga/pin

# Take it away (also signs them out of every panel)
curl -X DELETE -H "Authorization: Bearer $TOKEN" https://gateway/api/users/olga/pin
```

- **PIN là một thông tin xác thực.** Nó được lưu dưới dạng hash bcrypt với cùng chi phí như mật khẩu. Nó không bao giờ hiện ở dạng thường, trong nhật ký hệ thống hay trong phản hồi. Danh sách người dùng chỉ ghi `hasPin`. Bản sao lưu giữ các hash đúng như giữ hash mật khẩu ([Sao lưu và khôi phục](/vi/iot/backup/)).
- **Thẻ là một giá trị mà đầu đọc kiểu bàn phím gõ ra.** Không có trình điều khiển phần cứng. Đầu đọc hoạt động như bàn phím gõ số thẻ vào trường duy nhất của bảng rồi nhấn Enter. Vì vậy thẻ là một mã như PIN. Nó là bất cứ gì đầu đọc gõ, 6 đến 72 ký tự không có khoảng trắng, đặt trên tài khoản.
- **Một mã, một tài khoản.** Bảng tìm người chỉ từ mã, vì đầu đọc thẻ không gõ tên người dùng. Nên việc đặt một mã mà tài khoản khác đã có sẽ bị từ chối.
- Mã được kiểm tra với mọi tài khoản có mã, bằng cùng bcrypt mà một mật khẩu tốn. Hash có salt không tra cứu được theo giá trị. Việc đó tốn vài giây trong trường hợp xấu nhất với hàng chục tài khoản có mã. Thời gian như nhau dù mã đúng hay sai.
- **Mã đăng nhập với vai trò của tài khoản.** Hãy đưa nó cho người có vai trò đúng với những gì họ nên có ở một bảng. Phiên kiosk là quyền của chính tài khoản và không hẹp hơn. Mã của viewer đăng nhập một viewer, mà cổng vẫn từ chối lệnh ghi như mọi khi.
- **Vô hiệu hóa tài khoản** kết thúc các phiên bảng của nó cùng các phiên khác, và mã của tài khoản bị vô hiệu hóa không đăng nhập được. Gỡ mã đi sẽ đăng xuất tài khoản khỏi các bảng. Mật khẩu và phiên trên máy tính riêng của nó vẫn còn.

### Thời gian tự đăng xuất khi nhàn rỗi

Mười lăm phút theo mặc định. Đủ dài để làm một đợt chuyển đổi với bảng kẹp giấy, hoặc đi bộ tới van và xem nó chuyển động. Đủ ngắn để bảng bị bỏ lại cuối ca không còn là tên của ai đó cho người tiếp theo. Đó là phán đoán của tôi, không phải con số mà mã hay một tiêu chuẩn đặt ra. Đổi nó ở **Settings, Plant, Kiosk idle sign-out (seconds)**, từ 10 giây đến 12 giờ, không cần triển khai lại. Hoặc đặt mặc định bằng `HOTLOOP_AUTH_KIOSK_IDLE` (một khoảng thời gian, `15m`). Giá trị đặt trong Settings thắng biến. Phiên vẫn kết thúc ở `HOTLOOP_AUTH_SESSION_TTL`, như mọi phiên.

### Khóa sau khi nhập sai mật khẩu và PIN

Mật khẩu hoặc PIN sai được đếm theo **tài khoản** mà nó được thử trên đó. Mười lần sai liên tiếp khóa tài khoản đó năm phút, và không khóa ai khác. Mật khẩu hoặc PIN đúng trước lần thứ mười sẽ bắt đầu đếm lại. Khóa đã hết hạn cho mười lần mới. Tài khoản bị khóa từ chối đăng nhập bất kể gõ gì, với `429` cho biết phải chờ bao lâu. Khóa chỉ chặn các lần đăng nhập mới và không gì khác. Phiên mà tài khoản đã có vẫn tiếp tục, cả yêu cầu lẫn luồng trực tiếp. Vì vậy mười lần đoán sai của người khác không làm tối màn hình của người vận hành trên dây chuyền. Khóa áp dụng như nhau cho đăng nhập bằng mật khẩu và bằng PIN. Mỗi lần khóa đều nằm trong nhật ký hệ thống (danh mục `auth`).

- **Các con số đến từ đâu.** NIST SP 800-63B nói bên xác minh giới hạn số lần thất bại liên tiếp trên một tài khoản. Bản sửa đổi 3, mục 5.2.2, và bản sửa đổi 4, mục 3.2.2, đều đặt mức tối đa là 100. Cả hai nói bên vận hành có thể đặt thấp hơn, và bản sửa đổi 4 cũng cho phép bắt người xác nhận chờ sau các lần thất bại. Đây là việc chờ đó, không phải vô hiệu hóa vĩnh viễn. Mười bằng một phần mười trần của NIST, và nhiều hơn số lần ai đó gõ nhầm vô ý. Với mười lần đoán mỗi năm phút, một triệu khả năng của PIN sáu ký tự cần khoảng 350 ngày để thử hết. Nó cũng đủ ngắn để người vận hành gõ nhầm mật khẩu quay lại sau một ly cà phê. Sáu ký tự là tối thiểu cho PIN theo mức sàn của mục 5.1.1.2 bản sửa đổi 3 cho bí mật được cấp. Admin phát PIN là đang cấp một bí mật. Mười và năm là lựa chọn của tôi trong giới hạn của NIST, không phải con số của NIST.
- **Cả hai đều là cài đặt.** **Settings, Plant**: "Lock an account after this many wrong passwords or PINs" mặc định 10, từ 1 đến 100, và 0 tắt nó đi. "How long a locked account stays locked" mặc định 5 phút, từ 10 giây đến một ngày. Các biến là `HOTLOOP_AUTH_LOCKOUT_ATTEMPTS` và `HOTLOOP_AUTH_LOCKOUT_DURATION` (một khoảng thời gian, `5m`). Settings thắng biến.
- **Admin có thể mở khóa một tài khoản.** **Cài đặt, Người dùng** hiện tài khoản bị khóa là `locked` kèm nút **Mở khóa**, hoặc `DELETE /api/users/{username}/lockout`. Bộ đếm bắt đầu lại từ số không.
- **Không bao giờ là bảng.** Mã sai gõ ở một bảng không bao giờ bị đếm vào bảng, nên lỗi của một người không bao giờ chặn người tiếp theo.
- **Mã đứng một mình không đếm được, nên bảng bị làm chậm thay vào đó.** Đầu đọc thẻ chỉ gõ thẻ, và PIN sai gõ một mình không khớp tài khoản nào, nên không có tài khoản để đếm. Đếm vào bảng sẽ khóa người tiếp theo vì lỗi của người trước, vì vậy bảng không bao giờ bị khóa. Thay vào đó, mỗi lần sai liên tiếp khiến bảng đó chờ lâu thêm nửa giây trước khi kiểm tra lần kế: thời gian chờ là 0,5 giây sau lần sai đầu và 1 giây sau lần thứ hai, tới mức trần mặc định 3 giây. Một lần đúng làm lại từ đầu. Nên người tiếp theo vào được sau nhiều nhất là mức trần. Ai đó đoán mò được một lần thử cho mỗi mức trần mỗi bảng, nên một triệu PIN sáu chữ số sẽ mất hơn một tháng. Các lần thử gửi cùng lúc xếp hàng và mỗi lần chờ đến lượt. PIN gõ kèm tên người dùng không bị làm chậm. Nó thuộc về tài khoản, và nó khóa tài khoản như mật khẩu sai. Đặt thời gian chờ dài nhất ở **Settings, Plant, Longest a panel waits after wrong PINs (seconds)**, 0 đến 30. `HOTLOOP_AUTH_PANEL_DELAY_CAP` đặt giá trị mặc định (một khoảng thời gian, `3s`), và 0 tắt nó đi. Ba giây là quãng dừng mà người gõ nhầm chịu được. Nó đủ chậm để có ý nghĩa với kẻ thử mọi mã. Bước nửa giây là cố định.
- **Bảng nào là bảng nào.** Đó là địa chỉ client: chặng đầu tiên của `X-Forwarded-For` khi proxy đặt nó, nếu không thì địa chỉ của chính kết nối. Danh sách phiên ghi cùng địa chỉ đó. Trước khi đăng nhập không biết gì tốt hơn. Chưa có phiên, và client có thể vứt cookie để bắt đầu lại thời gian chờ. Vì vậy sau proxy có đặt `X-Forwarded-For`, mỗi bảng chờ riêng. Sau proxy không đặt, mọi bảng dùng chung địa chỉ proxy và làm chậm nhau, nhiều nhất là mức trần. Và client tới được cổng trực tiếp có thể tự gửi `X-Forwarded-For` và né thời gian chờ. Đó là lý do đây chỉ là biện pháp làm chậm và khóa trên tài khoản mới là kiểm soát. Nơi việc đoán mò quan trọng, hãy dùng dạng có tên người dùng, hoặc giá trị thẻ ngẫu nhiên dài.
- **Nó cho biết tài khoản tồn tại.** `429` dành cho tài khoản có thật, nên nó cho kẻ đang thử tên biết tên nào có. Khóa vốn là như vậy.

### Bảng điều khiển làm gì

- **Khóa theo tài khoản.** Mật khẩu, hoặc PIN kèm tên người dùng, bị khóa như mô tả ở [Khóa](#khóa-sau-khi-nhập-sai-mật-khẩu-và-pin).
- **Nó đăng xuất khi hết giờ.** Bảng quay về ô nhập PIN.
- **Bảng đăng nhập bằng mật khẩu** (cách phải vận hành bảng trước đây) vẫn chạy như cũ và vẫn ghi với tư cách tài khoản đó. Với bảng dùng chung, hãy cấp PIN cho những người dùng nó và không để đăng nhập vận hành viên thường trực.
- **Đầu đọc hoạt động như bàn phím là đầu đọc thẻ.** Quyền là của chính người đã đăng nhập.

## Quản lý người dùng từ màn hình người dùng

Chỉ admin. Trong UI là **Settings, Users**. Nó liệt kê mọi tài khoản với vai trò, có đang bật không và lần đăng nhập gần nhất. Nó có Add a user, Edit (vai trò, và tắt), New password và Delete. Không có gì được vẽ cho người không có `users.manage`, hoặc khi xác thực đang tắt. Tài khoản có quyền liệt kê từng cái hiện là `custom` kèm số lượng. Edit giữ danh sách trừ khi bạn chọn vai trò, vai trò sẽ thay thế nó. Những việc tương tự qua REST API:

Mật khẩu dài 8 đến 72 byte: 72 là giới hạn của chính bcrypt, và mật khẩu dài hơn bị từ chối kèm lời giải thích đó. Nó hoạt động y như vậy qua OPC UA (xem [Máy chủ OPC UA](/vi/edge/opc-ua-server/#ai-được-đăng-nhập)). Ở các bản trước, mật khẩu trên 64 byte đăng nhập được ở đây nhưng không đăng nhập được ở kia.

```sh
# List
curl -H "Authorization: Bearer $TOKEN" https://gateway/api/users

# Create
curl -X POST -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' \
  -d '{"username":"j.smith","password":"something-long","role":"operator"}' \
  https://gateway/api/users

# Disable (does not delete; also revokes every session that account holds)
curl -X PUT -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' \
  -d '{"role":"operator","disabled":true}' \
  https://gateway/api/users/j.smith

# Reset a password an operator forgot
curl -X POST -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' \
  -d '{"password":"a-new-one"}' \
  https://gateway/api/users/j.smith/password
```

Có hai lần từ chối đáng biết trước khi chúng làm ai bất ngờ:

- **Bạn không thể xóa tài khoản của chính mình khi đang đăng nhập bằng nó.** Hãy chuyển sang tài khoản admin khác trước.
- **Bạn không thể vô hiệu hóa hoặc xóa tài khoản admin đang bật cuối cùng.** Hãy nâng tài khoản thứ hai lên admin, hoặc để yên một tài khoản, trước khi gỡ cái đầu. Không có kiểm tra này, một sai sót trong script đồng bộ người dùng sẽ khóa mọi người, không còn phiên admin nào để hoàn tác.

Bất kỳ người dùng nào đang đăng nhập cũng có thể đổi mật khẩu của chính mình mà không bị hai hạn chế trên:

```sh
curl -X POST -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' \
  -d '{"currentPassword":"old","newPassword":"new"}' \
  https://gateway/api/auth/password
```

Đổi mật khẩu sẽ thu hồi mọi phiên mà tài khoản đó đang giữ, kể cả phiên đã gửi yêu cầu. Máy khách được kỳ vọng sẽ đăng nhập lại.

## Thông tin xác thực của thiết bị chỉ ghi

Thêm từ 4.15.1. Trước đó, `GET /api/devices` và `GET /api/devices/{id}` trả về `config` và `address` của thiết bị đúng như đã lưu, nên bất kỳ người dùng đã đăng nhập nào, cả viewer, đều đọc được mật khẩu broker MQTT, thông tin xác thực HTTP và MTConnect, và bất cứ gì khác lưu trong thiết bị. 4.15.0 chỉ ẩn mật khẩu OPC UA. Từ 4.15.1, thông tin xác thực của thiết bị không đọc lại được qua API bởi bất kỳ vai trò nào, **kể cả admin**. Để đổi một cái, bạn gửi giá trị mới.

### Cái gì được coi là thông tin xác thực

| Giao thức | Bị ẩn trong cấu hình | Cũng bị ẩn |
|---|---|---|
| MQTT | `password` | thông tin người dùng và giá trị truy vấn bí mật trong địa chỉ (`mqtt://user:pass@broker`) |
| HTTP | `password`; mọi giá trị trong `headers` trừ một vài giá trị thông thường (`Accept`, `Accept-Encoding`, `Accept-Language`, `Cache-Control`, `Content-Type`, `User-Agent`); `body` và `writeBody` khi chúng nhắc đến thông tin xác thực (`password`, `token`, `apiKey` và tương tự); giá trị truy vấn trông như bí mật trong `writeUrl` | thông tin người dùng và giá trị truy vấn bí mật trong địa chỉ và trong `writeUrl` |
| MTConnect | `password`; mọi giá trị trong `headers`, với cùng các ngoại lệ | thông tin người dùng và giá trị truy vấn bí mật trong địa chỉ |
| OPC UA | `password` | thông tin người dùng trong địa chỉ cũng bị ẩn, và trình điều khiển bỏ qua nó, vì URL điểm cuối OPC UA không mang thông tin xác thực |
| Modbus, S7comm, EtherNet/IP | không tùy chọn nào của chúng là thông tin xác thực | thông tin người dùng trong địa chỉ bị ẩn và bị trình điều khiển bỏ qua, vì cùng lý do |

Đường dẫn đến một tệp khóa (`keyFile`) không phải là vật liệu khóa nên được hiển thị. Cờ như `allowInsecureCredentials` cũng vậy.

Các danh sách ở trên được kiểm tra trong mã. Một bài kiểm thử đọc struct tùy chọn của mọi trình điều khiển. Nó thất bại khi một tùy chọn không nằm trong danh sách thông tin xác thực cũng không nằm trong danh sách các tùy chọn đã biết là không phải (`plainConfigKeys`). Nó cũng thất bại khi một map gồm các mục tự do hoặc một trường văn bản tự do không nằm trong danh sách thông tin xác thực, và khi một trong hai danh sách nêu tên thứ mà không trình điều khiển nào đọc. Vì vậy tùy chọn mới không thể phát hành cho đến khi ai đó quyết định nó thuộc loại nào.

Như một tấm lưới dưới các danh sách, mọi khóa ở mọi độ sâu trong cấu hình thiết bị đều bị ẩn theo tên, ở mọi giao thức. Khóa bị ẩn khi nó chứa `password`, `passwd`, `passphrase`, `pwd`, `secret`, `token`, `apikey`, `authorization`, `credential`, `private`, `bearer`, `cookie`, `basicauth`, `signature`, `jwt`, `oauth`, `sessionid` hoặc `connectionstring`, hoặc kết thúc bằng `key`, hoặc có nguyên một từ là `pass`, `pw`, `pwd`, `passwd`, `auth`, `cred`, `creds`, `sig`, `signature`, `sas`, `jwt`, `otp`, `pin` hoặc `psk`. Các từ được tách ở dấu câu và ở ranh giới chữ thường sang chữ hoa, nên `db_pass`, `smtp_pw`, `apiAuth` và `sasToken` được tính còn `bypass`, `compass`, `passive`, `authority` và `pinned` thì không. Chữ hoa chữ thường và dấu câu bị bỏ qua, cả các cách viết mà `encoding/json` vẫn đọc là cùng khóa (chữ s dài thay s, ký hiệu Kelvin thay k). Quy tắc từ ngắn khá thẳng tay: khóa chưa ai xem xét, như `authMode`, bị ẩn cho đến khi được thêm vào `plainConfigKeys`.

Một giá trị bị ẩn theo tên, và mọi thứ bên dưới một khóa như vậy, bị thay thế bất kể kiểu của nó (một số cũng bị ẩn như một chuỗi), trừ boolean, vốn không thể là thông tin xác thực. Một chuỗi mang thông tin xác thực trong văn bản của nó bị ẩn toàn bộ ở bất cứ đâu: một dòng lệnh có `--password hunter2`, một cặp `password=...` hay một chuỗi kết nối, `Authorization: Bearer ...`. Một thiết bị không có thông tin xác thực nào thì không hiện gì, nên "không có mật khẩu" và "có mật khẩu mà tôi không nhìn thấy" phân biệt được. Một cấu hình không đọc được dưới dạng JSON được hiển thị là `{}` chứ không phải nguyên dạng.

Một giá trị bị ẩn hiện là `[redacted]`. Trong một địa chỉ, nó thay mật khẩu và giữ tên người dùng (`http://svc:[redacted]@meter/api`), hoặc toàn bộ thông tin người dùng khi không có dấu hai chấm, và giá trị của mỗi tham số trông như bí mật trong truy vấn và trong phần mảnh (`?fmt=json&token=[redacted]`, `#access_token=[redacted]`). Các tham số được ngăn cách bằng `&` hoặc `;`, hoặc bằng dạng mã hóa phần trăm `%26` và `%3B`, và mỗi tham số được xét riêng, nên `?fmt=json` vẫn đọc được. Một tham số tên `code` được coi là bí mật trong địa chỉ, vì khóa Azure Functions trong `?code=`, và không nơi nào khác. Một truy vấn không đọc sạch được (chuỗi thoát phần trăm không hợp lệ, ký tự điều khiển) bị ẩn toàn bộ thay vì đoán.

### Lưu một thiết bị

`POST /api/devices` tạo thiết bị khi id là mới và thay thế khi id đã tồn tại. Không có `PUT` riêng. Với mọi thông tin xác thực trong địa chỉ và cấu hình:

| Yêu cầu gửi gì | Kết quả |
|---|---|
| Thiết bị mới với một giá trị thật | Giá trị được lưu đúng như đã cho. |
| Thiết bị mới với `[redacted]` | Bị từ chối với lỗi 400. Giá trị giữ chỗ không bao giờ được lưu làm thông tin xác thực. |
| Thiết bị đã có, `[redacted]` | Giá trị đã lưu được giữ lại. |
| Thiết bị đã có, bỏ khóa đó | Giá trị đã lưu được giữ lại. Một máy khách không biết về bí mật không thể vô tình xóa chúng. |
| Thiết bị đã có, một chuỗi hoặc số mới | Nó thay thế giá trị đã lưu. |
| Thiết bị đã có, một chuỗi rỗng hoặc `null` | Nó xóa giá trị đã lưu. Đây là cách duy nhất để gỡ một thông tin xác thực. |
| `[redacted]`, khi không có gì đã lưu để giữ | Bị từ chối với lỗi 400. |

Giá trị giữ chỗ không bao giờ được lưu, dù xuất hiện ở đâu trong cấu hình hay địa chỉ: nó được thay bằng giá trị đã lưu ở cùng vị trí, hoặc bị từ chối khi không có.

Hai chi tiết. Bên trong `headers` (một map mà các mục do người dùng chọn) thì map là đơn vị: mục nào bỏ ra sẽ bị xóa, `{}` xóa tất cả, và bỏ cả khóa `headers` thì giữ lại tất cả. Khóa được so khớp không phân biệt chữ hoa chữ thường, như cách các trình điều khiển so khớp. Và mọi thứ không phải thông tin xác thực được thay thế như trước nay: một thiết bị được lưu mà không có `config` nào giữ lại thông tin xác thực của nó và không gì khác.

Trình chỉnh sửa thiết bị trên giao diện web hiển thị cấu hình của thiết bị đúng như API trả về, kể cả các giá trị giữ chỗ, và lưu những gì nó hiển thị. Do đó, chỉnh sửa một thiết bị mà không động đến thông tin xác thực thì giữ nguyên chúng. **Để đổi một bí mật trên giao diện, hãy thay `[redacted]` trong cấu hình (hoặc trong địa chỉ) bằng giá trị mới.** Không có gì được điền sẵn bằng giá trị cũ, nên người đổi một thiết bị phải biết thông tin xác thực mới đổi được.

### Di chuyển một thiết bị không mang theo bí mật của nó

Thông tin xác thực được giữ lại sẽ được gửi tới bất cứ nơi nào thiết bị trỏ tới. Nếu chúng được giữ khi thiết bị bị chuyển đi, bất kỳ ai được phép lưu thiết bị đều đọc được thông tin xác thực đã lưu bằng cách trỏ nó tới một listener của riêng họ và để gateway trình ra. Vì vậy khi một lần lưu đổi host hoặc cổng trong địa chỉ, hoặc trong `writeUrl`, và sẽ giữ thông tin xác thực đã lưu (bằng placeholder hoặc bằng cách bỏ trống), nó bị từ chối với 400 nêu tên các thông tin xác thực. Hãy nhập lại chúng, hoặc gửi chuỗi rỗng để xóa. Đổi đường dẫn, scheme hay bất cứ điều gì khác về thiết bị không tính là chuyển, và thiết bị không có thông tin xác thực đã lưu thì chuyển thoải mái.

### Nơi thông tin xác thực không xuất hiện

Với thiết bị của mọi giao thức, có thông tin xác thực ở mọi nơi có thể, các bài kiểm thử tìm nó ở những nơi này: mọi endpoint thiết bị (phản hồi list, get, create và update) cho viewer, operator và admin; mọi endpoint đọc khác; `/api/diagnostics` và `/api/status`; `/api/sites` và các máy chủ MCP đi ra mà nó liệt kê; luồng sự kiện trực tiếp; nhật ký hệ thống và nhật ký kiểm toán lệnh ghi; các phản hồi lỗi; mọi công cụ và tài nguyên MCP; và nhật ký tiến trình ở mức debug, từ runtime và từ các trình điều khiển. Văn bản lỗi của trình điều khiển cùng các sự kiện và nhật ký của runtime được làm sạch thông tin xác thực của thiết bị, theo giá trị và theo hình dạng, vì một lỗi có thể lặp lại địa chỉ hay phản hồi của máy chủ. Thông tin xác thực một hoặc hai ký tự chỉ được thay ở nơi nó đứng thành một từ riêng, vì thay ở mọi nơi sẽ làm hỏng thông điệp.

### Nơi thông tin xác thực vẫn ở dạng rõ

Chỉ ghi là về API. Cổng cần giá trị thật để kết nối, và những nơi này giữ chúng đúng như đã lưu:

- **Cơ sở dữ liệu.** Thông tin xác thực thiết bị nằm trong các cột `config` và `address`. Khi đặt `HOTLOOP_SECRET_KEY_FILE`, các giá trị có khóa trong `config` (mọi `password`, giá trị header) được mã hóa bằng một khóa giữ ngoài cơ sở dữ liệu, và một địa chỉ hay một tùy chọn có thông tin xác thực viết trong văn bản của nó (`mqtt://user:pass@host`, `?token=`) cũng vậy, được niêm phong toàn bộ. Xem [Sao lưu và khôi phục](/vi/iot/backup/#thông-tin-xác-thực-thiết-bị-và-khóa-bí-mật).
- **Sao lưu.** `devices.copy` trong bản sao lưu giữ chúng, mã hóa hay không đúng như cơ sở dữ liệu (xem [Sao lưu và khôi phục](/vi/iot/backup/#bảo-vệ-các-tệp-sao-lưu)).
- **Tệp thiết bị của Relay.** Relay đọc một tệp JSON mang thông tin xác thực của các thiết bị, được mô tả trong [Tham chiếu Relay](/vi/relay/reference/#thông-tin-xác-thực-trong-tệp-thiết-bị-4150).
- **Đẩy cấu hình đội thiết bị.** Một tệp thiết bị được đẩy tới relay được xuất bản lên một chủ đề MQTT, ở dạng lưu giữ, nguyên như vậy. Xem [Quản lý đội thiết bị](/vi/gateway/fleet/).

Hãy bảo vệ cơ sở dữ liệu, ổ sao lưu, tệp thiết bị của relay và broker cho tương xứng. Việc che giấu ở API không thay đổi điều nào trong số đó.

### Nếu người dùng không đáng tin có thể đã truy cập API

Trước 4.15.1, bất kỳ người dùng đã đăng nhập nào cũng đọc được thông tin xác thực thiết bị đã lưu qua API. Người vận hành có gateway mà những người không nên có quyền đó tới được (ví dụ tài khoản viewer giao cho nhà thầu) nên đổi thông tin xác thực của các thiết bị nó giữ: broker MQTT, các endpoint HTTP và MTConnect, và các tài khoản OPC UA. Chưa có bản phát hành công khai nào kể từ 4.3.1, nên mức độ phơi lộ chỉ giới hạn ở các triển khai bản dựng chưa phát hành.

## Nhật ký kiểm toán ghi lại những gì

Mọi lần ghi vốn đã đi qua `write_audit` với cột `actor`, xem Safe writes trong README chính. Cột đó giờ lấy từ phiên, không phải từ header, và trên bảng điều khiển kiosk, phiên là người đã đăng nhập bằng mã PIN hoặc thẻ của họ:

```
> write_tag tag=press-01/Zone1_Temp value=99 reason="testing"
```

ghi `j.smith`, tên người dùng trên phiên đã thực hiện cuộc gọi, chứ không phải bất cứ gì `X-Forwarded-User` tình cờ ghi. Nhật ký hệ thống (`GET /api/events`, danh mục `auth`) ghi đăng nhập, đăng nhập kiosk, đăng xuất, đổi mật khẩu và mọi thao tác quản lý người dùng, kể cả đặt hoặc xóa PIN (không bao giờ ghi chính PIN). Nó tồn tại vì cùng lý do với nhật ký kiểm toán lệnh ghi: một thay đổi sáu tháng sau phải giải thích được, không chỉ nhìn thấy được.

## Chạy không cần đăng nhập

Đặt `HOTLOOP_AUTH_INSECURE=true` (hoặc `auth.insecure: true` của chart) để chạy đúng như mọi phiên bản trước 4.4.0: không cần phiên, actor được ghi cho một lần ghi lấy từ `X-EmberNET-User` hoặc header proxy tương tự, và quay về `"operator"` nếu không có gì được đặt.

Đây là lựa chọn thật và bảo vệ được cho triển khai mà NetworkPolicy của chính dashboard EmberNET là vành đai thực sự và không gì khác tới được pod. Nó không còn là mặc định. Điều kiện đó dễ tin mà khó kiểm chứng từ bên trong chính pod. Toàn bộ mục đích của 4.4.0 là một sai sót trong NetworkPolicy, hay một triển khai hóa ra rốt cuộc không nằm sau dashboard, không bao giờ có nghĩa là `actor(r)` trả về thứ mà kẻ tấn công đã chọn.

`config.Validate` từ chối khởi động khi xác thực không được bật cũng không được xác nhận theo cách này, chính để "không xác thực" luôn là quyết định ai đó đưa ra được viết ra trong cấu hình của chính hệ thống, chứ không phải một mặc định không ai chọn.

## Đăng nhập từ bảng điều khiển EmberNET

Một khách hàng cài HotLoop từ EmberNET App Store đi từ LAUNCH vào ứng dụng đã đăng nhập sẵn bằng chính mình, không có mật khẩu nào được phát. Máy chủ ứng dụng của bảng điều khiển đặt `X-Embernet-Assertion` lên mọi yêu cầu nó chuyển đến pod này: một token ES256, có hiệu lực khoảng một phút, ký bằng khóa riêng mà chỉ bảng điều khiển giữ. Nó nêu tên người (`email`), khách hàng, ứng dụng duy nhất mà nó được tạo ra cho (`aud`, `<tenant>/<Service name>`) và vai trò HotLoop mà khách hàng ánh xạ vai trò bảng điều khiển của người đó tới (`role`: `admin`, `operator` hoặc `viewer`).

Nó tắt trừ khi có cấu hình khóa công khai, và khi đó mọi thứ khác vẫn hoạt động như trước: tài khoản cục bộ, cookie, bearer token, bảng kiosk.

| Biến | Giá trị chart | Tác dụng |
|---|---|---|
| `HOTLOOP_AUTH_ASSERTION_PUBLIC_KEY` | `embernetSignin.publicKey` | khóa CÔNG KHAI của bảng điều khiển, PKIX PEM, ECDSA P-256. Cửa hàng điền vào khi triển khai. |
| `HOTLOOP_AUTH_ASSERTION_AUDIENCE` | suy ra từ namespace và tên release | `<tenant>/<Service name>`. Bắt buộc cùng với khóa; token tạo cho ứng dụng hay khách hàng khác bị từ chối. |
| `HOTLOOP_AUTH_ASSERTION_ISSUER` | `embernetSignin.issuer` | `embernet-dashboard` |
| `HOTLOOP_AUTH_ASSERTION_HEADER` | `embernetSignin.header` | `X-Embernet-Assertion` |

Một khẳng định hợp lệ làm gì: người đó có một người dùng ở đây lần đầu bảng điều khiển bảo lãnh cho họ (được đặt tên theo địa chỉ của họ, không có mật khẩu, nên không có gì để đoán mò), vai trò của người dùng theo đúng những gì bảng điều khiển gửi trong mỗi yêu cầu, và nhật ký kiểm toán ghi tên họ. Một khẳng định không hợp lệ làm gì: 401, và nó không được lặng lẽ gạt sang một cookie phiên tình cờ đang có. Bị từ chối là: chữ ký sai, bất kỳ thuật toán nào ngoài ES256, token hết hạn hoặc chưa có hiệu lực, token sống lâu hơn mười phút, nhà phát hành sai, đối tượng của ứng dụng hay khách hàng khác, một claim khách hàng không khớp với đối tượng, một vai trò không phải của chúng tôi, và một tên không có địa chỉ.

Một admin cục bộ giữ tiếng nói cuối cùng với người mà bảng điều khiển đã cho vào: vô hiệu hóa người dùng thì họ không vào được, và cấp cho họ danh sách quyền tường minh thì họ giữ danh sách đó. Việc ghi vẫn cần các công tắc ghi riêng của pod; một khẳng định không bao giờ mở rộng chúng. Đăng xuất khỏi một phiên mà bảng điều khiển tạo ra không kết thúc nó: quyền truy cập kết thúc ở yêu cầu kế tiếp mà bảng điều khiển ngừng ký.
