---
title: "Ghi chú phát hành: HotLoop core 4.32.8"
description: "HotLoop core 4.32.8 có gì mới, điều gì thay đổi khi nâng cấp và nên đọc gì trước khi đụng vào một nhà máy đang chạy."
sidebar:
  label: "4.32.8"
---

Một báo động tới điện thoại không cài ứng dụng nào. Settings có điểm đến tin nhắn văn bản mới: nhập endpoint của hệ thống điện thoại EmberNet của bạn, token nó đã cấp cho lần triển khai này và các số cần báo, và mọi báo động ở mức ưu tiên của kênh đến dưới dạng một tin nhắn ngắn có mức ưu tiên, tên, nội dung và nguồn.

Một loạt báo động trở thành một tin nhắn nêu tên ba báo động đầu và đếm số còn lại, nên điện thoại rung một lần chứ không phải bốn mươi lần. Một số điện thoại thất bại không bao giờ giữ chân các số còn lại. Chart nhận cùng các cài đặt dưới `notify.sms`, và tin nhắn có sẵn ở mọi ngôn ngữ HotLoop hỗ trợ.

Nâng cấp bằng một lệnh `helm upgrade` bình thường. Không di chuyển dữ liệu và không bí mật mới.
