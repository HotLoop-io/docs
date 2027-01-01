---
title: "Chạy Cascade trên Podman hoặc k3s"
description: "Chạy Cascade bằng Podman Quadlet hoặc Helm trên k3s, trên SQLite hoặc Postgres, với phép kiểm tra tình trạng mà các unit và probe của chart dùng."
---

Chọn cách cài đặt phù hợp với nhà máy của bạn: Podman Quadlet trên một máy, hoặc Helm chart trên k3s. Trên máy chủ Podman, `deploy/quadlet` có các unit systemd. Một tệp và một volume là Cascade chạy trên SQLite. `deploy/quadlet/postgres` gồm máy chủ, một worker và PostgreSQL trên một mạng riêng. Cả hai đều khởi động cùng hệ thống, tự khởi động lại khi lỗi và chạy ở chế độ chỉ đọc, không dùng root, gỡ bỏ mọi capability. README hướng dẫn từng bước.

Để tải một phiên bản bằng tay:

```sh
podman pull ghcr.io/hotloop-io/hotloop-cascade:1.9.7
```

Các unit theo `:stable` và bộ hẹn giờ tự động cập nhật của Podman sẽ cập nhật chúng.

Trên k3s, `charts/hotloop-cascade` là Helm chart:

```sh
helm install cascade oci://ghcr.io/hotloop-io/charts/hotloop-cascade --version 1.9.7
```

Chart gắn các nhãn mà bảng điều khiển EmberNET đọc lên Service và các pod của trình chỉnh sửa. Vì vậy Cascade triển khai từ store hiện trong Running Apps với nút LAUNCH. Đặt `gui.appName`, `gui.port` và `gui.displayName` để đổi những gì nó hiển thị.

Đó là một pod trên SQLite với một volume. Thêm `--set split=true` cùng PostgreSQL để tách nó thành các pod API, webhook và worker mà bạn mở rộng riêng. Dùng `--set postgresql.enabled=true` cho cơ sở dữ liệu do chart chạy, hoặc `externalDatabase.existingSecret` cho cơ sở dữ liệu của bạn. Khóa niêm phong thông tin xác thực đã lưu được tạo ở lần cài đặt đầu tiên. Khóa tồn tại lâu hơn bản phát hành, vì một khóa mất đi sẽ khiến mọi thông tin xác thực trong cơ sở dữ liệu được giữ lại không còn dùng được. Hãy sao lưu nó.

`hotloop-cascade healthcheck` hỏi chính endpoint tình trạng của máy chủ đang chạy rồi thoát với mã 0 hoặc 1. Cả unit Quadlet lẫn probe của chart đều dùng các endpoint nằm phía sau nó.
