---
title: "Thấy tác vụ kẹt trước khi bị phàn nàn"
description: "Đọc tình trạng, độ sẵn sàng, số liệu Prometheus và trace của mọi lần chạy và bước, để tác vụ kẹt hiện trên biểu đồ chứ không trong lời phàn nàn."
---

Thấy một tác vụ bị kẹt trên biểu đồ trước khi nó thành lời phàn nàn. `/healthz` cho biết tiến trình đang chạy. `/readyz` cho biết nó làm được việc: cơ sở dữ liệu phản hồi và có lược đồ mà tệp nhị phân này cần. `/metrics` là Prometheus và báo cáo:

- các lần chạy theo trạng thái và thời gian chạy
- thời gian dành cho từng loại bước
- có bao nhiêu lần chạy đang xếp hàng, đang chạy hoặc đang chờ, và lần cũ nhất đã chờ bao lâu
- độ trễ của webhook
- lỗi làm mới OAuth
- trigger nào đang giữ kết nối

Ba endpoint dùng chung địa chỉ chính, hoặc có địa chỉ riêng với `HOTLOOP_CASCADE_OPS_LISTEN`. Một worker không có địa chỉ nào khác nên dùng `:8081`. Đặt `HOTLOOP_CASCADE_METRICS_TOKEN` thì `/metrics` sẽ đòi bearer token.

Mỗi lần chạy là một trace OpenTelemetry với một span cho mỗi bước. Nêu một endpoint OTLP bằng các biến chuẩn (`OTEL_EXPORTER_OTLP_ENDPOINT` và nhóm của nó) thì các span được gửi đến đó. Nếu không nêu endpoint nào, không gì được gửi đi. ID trace là ID của lần chạy, hoặc trace của bên gọi khi webhook đến kèm `traceparent`. Bước HTTP chuyển một trace tiếp cho nơi nó gọi.
