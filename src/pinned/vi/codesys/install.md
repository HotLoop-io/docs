---
title: "Cài HotLoop for CODESYS cạnh runtime"
description: "Cài HotLoop for CODESYS từ App Store của EmberCORE hoặc bằng Helm, và xem nút cần gì, tự làm gì và cách kiểm tra."
sidebar:
  label: "Cài đặt"
---

Bạn có thể có màn hình cạnh runtime CODESYS của mình chỉ trong một lần cài. HotLoop for CODESYS là một Helm chart, `hotloop-codesys`, cài HotLoop Edge và một trình cấp phát trên cùng nút với runtime. Chart được công bố tại `{{codesysChartRepo}}`, với {{codesys}} là bản mới nhất, và image của trình cấp phát tải về không cần đăng nhập. Trên EmberNET nó là một ứng dụng App Store, còn ở nơi khác là Helm trên k3s.

## Kiểm tra bốn điều trên nút trước khi cài

- **Một runtime CODESYS trên cùng nút, công bố máy chủ OPC UA của nó trên cổng 4840.** Bộ cấp phát lấy địa chỉ của chính nút từ Kubernetes và đọc `<node address>:4840`. Chart của chính runtime công bố cổng đó trên máy chủ.
- **Một Symbol Configuration trong chương trình PLC** với *Support OPC UA features* bật, liệt kê các biến bạn muốn xem, hoặc `{attribute 'symbol' := 'read'}` trên chúng trong phần khai báo. PLC không có Symbol Configuration sẽ trả lời bước thiết lập bằng thông báo bảo bạn thêm một cái. Đây là thay đổi duy nhất trong dự án PLC.
- **HotLoop {{codesysNeeds}}**, mà chart bao bọc. Trình kết nối CODESYS có từ HotLoop 4.19.4. Chart phụ thuộc vào chart `hotloop-edge` trên dòng `~{{codesysNeeds}}`.
- **Một hồ sơ.** Một Secret với một khóa. [Trang hồ sơ](/vi/codesys/profile/) có hình dạng của nó.

## Từ App Store của EmberCORE

Chart được đánh dấu cho nhân viên, nên Store liệt kê nó cho nhân viên EmberNET, và họ cài nó vào tenant của khách hàng. Hãy hỏi người phụ trách tenant của bạn, và họ làm thay bạn. Store ghi hồ sơ vào namespace của tenant dưới dạng `<release>-profile`. Nó cũng truyền vào chart nút bạn đã chọn và các nhãn của tenant, cùng khóa công khai của bảng điều khiển để đăng nhập. Sau đó không còn gì phải làm.

## Cài bằng Helm trên k3s

```bash
kubectl -n <namespace> create secret generic <release>-profile --from-file=profile.json
helm repo add hotloop-codesys {{codesysChartRepo}}
helm repo update
helm install <release> hotloop-codesys/hotloop-codesys --version {{codesys}} -n <namespace>
```

Đặt tên Secret là `<release>-profile`, hoặc đổi thứ chart tìm bằng `profile.existingSecret` (Secret) và `profile.key` (khóa, mặc định `profile.json`). Để ghim bản cài vào nút của runtime, đặt `nodeSelector`. Với HotLoop riêng lẻ, không có hồ sơ, để tự thiết lập bằng tay, hãy cài với `--set provisioner.enabled=false`.

## Chạy runtime trên mạng của nút

Một runtime cài từ chart của nó với `network.hostNetwork=true` giữ cổng host 8080 cho WebVisu, nên trang của HotLoop không thể cùng lắng nghe trên 8080 ở đó. Chart cho trang của HotLoop lắng nghe trên 8090 bên trong pod. Nó giữ Service trên 8080, nên ô App Store và trình cấp phát vẫn truy cập như trước. Hãy cài với mạng host bật cho cả hai:

```bash
helm install <release> hotloop-codesys/hotloop-codesys --version {{codesys}} -n <namespace> \
  --set hotloop-edge.hostNetwork=true --set hotloop-edge.service.targetPort=8090
```

Các trình lắng nghe OPC UA PubSub của HotLoop gắn một cổng UDP một cách độc quyền, nên hai trình lắng nghe trên một cổng không thể cùng kết nối. Bộ cấp phát từ chối một hồ sơ yêu cầu điều đó và nói rõ lý do.

## Xem bản cài đặt tự thiết lập

1. HotLoop Edge khởi động trên nút đó với SQLite trên bộ nhớ local-path của nút. Không có pod cơ sở dữ liệu, một replica, và chiến lược cập nhật là `Recreate`.
2. Bộ cấp phát khởi động trên cùng nút. Nó đọc hồ sơ đã gắn ở mỗi lượt, nên hồ sơ mới hơn đến được một bản cài đang chạy. Nó chờ HotLoop và runtime CODESYS của chính nút, rồi thiết lập thiết bị, các biến, các báo động và màn hình của hồ sơ.
3. Nó xem lại mỗi năm phút và giữ thiết bị đúng khi chương trình PLC thay đổi. Các biến mà hồ sơ liệt kê và PLC nay đã có sẽ được thêm, còn biến mà PLC không còn có sẽ được đọc là xấu cùng lý do của máy chủ.
4. Cả hai pod đều chịu được `node.kubernetes.io/unreachable` và `not-ready` mà không có `tolerationSeconds`, nên một nút mất control plane vẫn giữ chúng. Chart tự mang theo điều này và không phụ thuộc vào cài đặt của cụm.

Máy chủ OPC UA, broker nhúng, xuất bản edge kèm lưu rồi chuyển tiếp, và sao lưu đều bật từ lần khởi động đầu. Mọi tính năng của HotLoop Edge đều có ở đó cạnh runtime, và các giá trị `hotloop-edge` thay đổi bất kỳ tính năng nào.

## Xác nhận nó đọc được PLC của bạn

```bash
kubectl -n <namespace> logs deploy/<release>-provision
```

Một lần khởi động tốt cho biết thiết bị đã được thiết lập cùng các biến của nó, không biến nào ghi được, và các báo động cùng màn hình đã được tạo. Mở dịch vụ HotLoop, đăng nhập bằng `admin`, rồi xem Thiết bị và Glass. Mật khẩu admin nằm trong Secret của release, giống mọi chart HotLoop.

## Cho mọi người đăng nhập từ bảng điều khiển

Từ HotLoop 4.19, chart Edge đăng nhập một người từ xác nhận có chữ ký của bảng điều khiển EmberCORE (các giá trị `embernetSignin`, bốn biến `HOTLOOP_AUTH_ASSERTION_*` và chú thích Service `embernet.ai/signin: assertion`). Chart này thừa hưởng tất cả từ subchart `hotloop-edge`, và Store truyền khóa công khai vào đó. Trình cấp phát dùng tài khoản quản trị của chart, mà đăng nhập cục bộ vẫn cho phép. Trong một cụm thử nghiệm, một xác nhận hợp lệ đã đăng nhập một người với vai trò người vận hành hoặc quản trị viên. Một ứng dụng sai, một tenant sai, một cái hết hạn, một bên phát hành sai và một cái bị giả mạo đều bị từ chối.

## Chạy trên bare metal, và kết xuất từ chỉ mục trực tiếp

Nó đã chạy trên phần cứng thật (2026-11-17), và chart được dựng từ chỉ mục trực tiếp bằng Helm. [Hiện đang ở đâu](/vi/codesys/where-it-stands/).

