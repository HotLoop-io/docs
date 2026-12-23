---
title: "Ghi chú phát hành HotLoop for CODESYS 0.3.15"
description: "Thời gian quét của runtime CODESYS đến EmberCORE mà không đổi hồ sơ. Không cần thêm gì thủ công."
sidebar:
  label: "0.3.15"
---

## Có gì thay đổi

- Trình cấp phát 0.5.0 giữ mọi biến HLTX_Task mà PLC có, bên cạnh các biến của hồ sơ.

- EmberCORE liệt kê các tác vụ như thời gian quét của runtime đó: chu kỳ hiện tại, trung bình và dài nhất, cùng jitter.

- Chart vẫn bao HotLoop 4.28.0.

Xem mỗi tác vụ của runtime CODESYS chạy mất bao lâu. Chương trình gọi khối FB_HLTX_TaskInfo của HotLoop Transmitter giờ hiển thị thời gian quét mà không cần sửa hồ sơ.

Không phải thêm gì bằng tay. Trình cấp phát tìm các biến HLTX_Task mà PLC xuất và giữ chúng trên thiết bị, còn EmberCORE hiển thị chúng. Nó đã chạy với một runtime CODESYS thật bên cạnh HotLoop 4.28.0.

Cài từ hotloop.io/hotloop-codesys/ hoặc từ EmberCORE App Store.
