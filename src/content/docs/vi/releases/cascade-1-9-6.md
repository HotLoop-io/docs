---
title: "Ghi chú phát hành: HotLoop Cascade 1.9.6"
description: "HotLoop Cascade 1.9.6 có gì, điều gì thay đổi khi nâng cấp và nên đọc gì trước khi động vào một nhà máy đang chạy."
sidebar:
  label: "1.9.6"
---

## Đây là gì

1.9.6 mở Cascade ngay trong bảng điều khiển EmberNet với phiên đăng nhập sẵn có. Bảng điều khiển bảo chứng cho bạn ở mọi yêu cầu, nên không ai phải nhập mật khẩu hai lần.

## Có gì thay đổi

- **Đăng nhập từ bảng điều khiển.** Đưa cho Cascade khóa công khai của bảng điều khiển, Cascade sẽ kiểm tra tiêu đề đã ký mà bảng điều khiển gửi. Vai trò trên bảng điều khiển của bạn trở thành vai trò trong Cascade, và thay đổi trên bảng điều khiển có hiệu lực ở yêu cầu tiếp theo.
- **Một lần kiểm tra cho toàn HotLoop.** Gateway, Flow và Cascade xác minh token của bảng điều khiển bằng cùng một đoạn mã, nên một bản sửa đến được cả ba.
- **Mở trong khung của bảng điều khiển.** Khi bật đăng nhập từ bảng điều khiển, các trang của trình soạn thảo tải bên trong bảng điều khiển. Phần còn lại của chính sách nội dung giữ nguyên.
- **Giá trị của chart.** Chart nhận khóa công khai trong `embernetSignin`, gắn nó vào và báo cho bảng điều khiển biết nó đăng nhập cho mọi người.
- **Bên cạnh các cách đăng nhập khác.** Tài khoản cục bộ, OIDC, LDAP, SAML và SCIM hoạt động đúng như trước.

## Nâng cấp, và quay lại

Không di chuyển dữ liệu. `helm upgrade` lên 1.9.6, hoặc để `:stable` cuốn các đơn vị Quadlet. Quay lại 1.9.5 là an toàn, vì cơ sở dữ liệu không đổi.
