---
title: "Ghi chú phát hành: HotLoop Cascade 1.9.5"
description: "HotLoop Cascade 1.9.5 có gì, điều gì thay đổi khi nâng cấp và nên đọc gì trước khi động vào một nhà máy đang chạy."
sidebar:
  label: "1.9.5"
---

## Đây là gì

Với 1.9.5, một volume gắn tại /data hoạt động ngay. Image giữ dữ liệu trong /data, nên cơ sở dữ liệu, khóa và tệp nằm trên volume bạn đã cấp, không có thiết lập nào để phải nhớ.

## Có gì thay đổi

- **Dữ liệu nằm trong /data theo mặc định.** Image sở hữu /data cho người dùng không đặc quyền, nên một volume có tên hoặc một thư mục được gắn ở đó chứa mọi thứ mà không cần HOTLOOP_CASCADE_DATA_DIR.
- **Bản cài đặt hiện có giữ nguyên dữ liệu.** Một bản cài đặt có cơ sở dữ liệu hoặc khóa trong thư mục cũ dưới thư mục home vẫn tiếp tục đọc chúng, và HOTLOOP_CASCADE_DATA_DIR vẫn được ưu tiên khi bạn đặt nó.
- **Trang danh tính.** Tài liệu khám phá SCIM trỏ đến trang danh tính tại hotloop.io/docs, trang này trả lời 200.

## Nâng cấp, và quay lại

Không di chuyển dữ liệu. `helm upgrade` lên 1.9.5, hoặc để `:stable` cuốn các đơn vị Quadlet. Quay lại 1.9.4 là an toàn, vì cơ sở dữ liệu không đổi.
