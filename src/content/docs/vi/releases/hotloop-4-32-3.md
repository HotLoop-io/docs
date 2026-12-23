---
title: "Ghi chú phát hành: HotLoop core 4.32.3"
description: "HotLoop core 4.32.3 có gì mới, điều gì thay đổi khi nâng cấp và nên đọc gì trước khi đụng vào một nhà máy đang chạy."
sidebar:
  label: "4.32.3"
---

Các chart của Gateway và Edge gắn máy chủ với lan truyền HostToContainer. Khi một nút nhả một volume mà ứng dụng khác đang dùng, như volume Longhorn có pod đã chuyển đi, HotLoop cũng nhả nó, nên volume được tách ra và ứng dụng khởi động trên nút mới của nó. Nâng cấp bằng một lệnh `helm upgrade` bình thường. Không di chuyển dữ liệu và không bí mật mới.
