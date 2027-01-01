---
title: "Bắt đầu nhanh: Flow trên cổng 1880"
description: "Build hoặc chạy HotLoop Flow, đặt tài khoản quản trị và bí mật thông tin xác thực mà nó cần, rồi mở trình chỉnh sửa trên cổng 1880."
---

Cho Flow phục vụ trình chỉnh sửa trên cổng 1880, cùng tài khoản quản trị và bí mật thông tin xác thực mà nó cần để khởi động. Build từ mã nguồn:

```bash
cd web && npm install && npm run build && cd ..
go build -o hotloop-flow ./cmd/hotloop-flow

export HOTLOOP_FLOW_DATA_DIR=./data
export HOTLOOP_FLOW_ADMIN_USER=admin
export HOTLOOP_FLOW_ADMIN_PASSWORD_HASH="$(./hotloop-flow hash-password -password 'something-long')"
export HOTLOOP_FLOW_CREDENTIAL_SECRET="$(openssl rand -hex 32)"

./hotloop-flow
```

Build trình chỉnh sửa trước. Gói được nhúng bằng `go:embed`, nên một lần build Go chỉ thành công khi gói đã tồn tại. Mọi tệp nhị phân được tạo ra đều có sẵn trình chỉnh sửa bên trong.

Hoặc chạy image đã phát hành và bỏ qua bước build:

```bash
podman run --rm -p 1880:1880 -v hotloop-flow-data:/data \
  -e HOTLOOP_FLOW_ADMIN_USER=admin \
  -e HOTLOOP_FLOW_ADMIN_PASSWORD_HASH='<bcrypt hash>' \
  -e HOTLOOP_FLOW_CREDENTIAL_SECRET="$(openssl rand -hex 32)" \
  ghcr.io/hotloop-io/hotloop-flow:2.23.2
```

Tạo hash bằng `podman run --rm ghcr.io/hotloop-io/hotloop-flow:2.23.2 hash-password -password 'something-long'`. Image là distroless và chạy không cần root, không có shell bên trong. Không có gì để `exec` vào và không có gì để làm bàn đạp.

Mở <http://localhost:1880> để xây luồng trong trình chỉnh sửa. Hoặc thả một `flows.json` vào thư mục dữ liệu rồi khởi động lại. Trình chỉnh sửa là Astro với các đảo Svelte trên một canvas TypeScript thuần và SVG gốc. Nó được build thành tệp tĩnh bên trong tệp nhị phân, nên chạy được trên thiết bị không có internet. Đọc từ `web/dist/_astro` sau `npm run build`, kích thước của nó là:

- JS: 62.5 kB đã gzip, 190.7 kB đã minify
- CSS: 6.8 kB đã gzip, 30.1 kB đã minify

## Mọi lệnh mà tệp nhị phân chạy

| Lệnh | Việc nó làm |
|---|---|
| `hotloop-flow` | Phục vụ runtime, API quản trị và trình soạn thảo. Là mặc định. |
| `hotloop-flow -config <path>` | Như trên, từ một tệp YAML. Cũng đọc `HOTLOOP_FLOW_CONFIG`. |
| `hotloop-flow hash-password` | Hash bcrypt cho một mật khẩu. Nhận `-password` hoặc `HOTLOOP_FLOW_PASSWORD`. Từ chối mọi thứ dưới 8 ký tự. |
| `hotloop-flow import <flows.json>` | Báo cáo điều sẽ xảy ra trước khi bạn triển khai nó. |
| `hotloop-flow diff <old> <new>` | Diff từng nút của hai tệp luồng. Cũng là trình điều khiển diff và difftool của git. |
| `hotloop-flow plugin keygen`, `sign`, `verify` | Tạo khóa nhà phát hành, ký một [plugin](/vi/flow/plugins/) và chạy mọi kiểm tra mà máy chủ thực hiện khi nạp nó, cho biết lý do nếu nó sẽ từ chối. |
| `hotloop-flow test <tests.yaml>` | Chạy [kiểm thử luồng](/vi/flow/tests/) trong tiến trình. `-junit` cho CI/CD. |
| `hotloop-flow deploy -file <flows.json>` | Hiển thị diff so với một thể hiện đang chạy, rồi triển khai kèm ghi chú. Dành cho CI/CD. |
| `hotloop-flow export` | Tệp luồng đang chạy, từng byte, hoặc `-deployment N` từ lịch sử. |
| `hotloop-flow token` | Một token API mới và hash cần cấu hình cho nó. |
| `hotloop-flow bench` | Bộ đo hiệu năng đã tạo ra [các con số](/vi/flow/overview/#các-con-số). |
| `hotloop-flow version` | Phiên bản. |
