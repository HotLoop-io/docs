---
title: "Ghi chú phát hành: HotLoop Cascade 1.9.2"
description: "HotLoop Cascade 1.9.2 có gì, điều gì thay đổi khi nâng cấp và nên đọc gì trước khi động vào một nhà máy đang chạy."
sidebar:
  label: "1.9.2"
---

## Đây là gì

1.9.2 hoàn tất AI riêng cho nhà máy. Phiên bản Cascade của một khách hàng tìm trong tài liệu của chính nó, nhớ một cuộc hội thoại và đọc một bản vẽ. Nó trả lời khi mô hình còn đang viết, và chứng minh một thay đổi hoạt động trước khi lên sóng. Tất cả chạy trên một mô hình khách hàng sở hữu, và mọi lời gọi đều được đếm, có ngân sách và được ghi lại.

## Trả lời khi mô hình vẫn đang viết

Một bong bóng chat hay câu trả lời bằng giọng nói đợi đến chữ cuối cùng sẽ mất người đang chờ. Bật **Stream** trên một tác tử và nó gửi từng đoạn văn bản ngay khi được viết. Mỗi công cụ bắt đầu hoặc kết thúc, và mỗi lần phê duyệt cần thiết, cũng được gửi đi. Một webhook trả lời bằng `stream` giữ yêu cầu mở và chuyển tiếp chúng dưới dạng sự kiện do máy chủ gửi, nên những chữ đầu tiên đến trong giây đầu tiên.

Trong bản cài tách đôi, các pod webhook giữ người gọi trong khi các worker chạy các lượt, nên một cuộc chat trực tiếp không bao giờ phải đợi sau một đợt chạy hàng loạt đang xếp hàng. Lần chạy vẫn lưu sau mỗi lượt hoàn tất. Khởi động lại tiếp tục từ lượt cuối, và một người gọi cúp máy để lại một lần chạy đã hoàn tất với bản ghi đầy đủ.

## Biết một thay đổi hoạt động trước khi nó lên sóng

Một prompt, mô hình hay công cụ mới thay đổi câu trả lời của một workflow, và eval cho bạn biết thay đổi bao nhiêu. Giữ một tập dữ liệu cạnh workflow với một dòng cho mỗi tình huống: đầu vào và những gì một câu trả lời tốt chứa. **Evals: test a workflow** chạy workflow một lần cho mỗi tình huống và chấm điểm từng câu trả lời. Các kiểm tra gồm khớp chính xác, chứa, biểu thức chính quy và JSON Schema. Chúng cũng gồm các lời gọi công cụ mà một tác tử đã thực hiện theo thứ tự, và điểm của một mô hình theo thang đánh giá của bạn.

Mỗi phiên bản hiện điểm của nó. Bạn có thể chấm điểm một thay đổi trước khi lưu, và các tập dữ liệu đi trong Git cạnh workflow của chúng. Trên một phiên bản được bảo vệ, một lần Git pull giữ một workflow đã đổi lại cho đến khi eval của nó đạt điểm của dự án bạn.

## Tìm trong tài liệu của chính bạn với bộ lọc quyền đang bật

Biến sổ tay, quy trình và phiếu thành các đoạn với **Cut text into passages**. Thêm vector bằng **AI: turn text into vectors** và giữ chúng trong PostgreSQL của bạn bằng **AI: store passages and vectors**. Rồi hỏi bằng **AI: find passages for a question**. Mỗi lần tìm đều mang theo các nhóm truy cập của người hỏi, nên một người chỉ thấy những đoạn họ mở được. Một reranker đặt đoạn tốt nhất lên đầu. Bản quét và tệp Office được chuyển sang Markdown qua một máy chủ docling do bạn vận hành.

## Ghi nhớ, nhìn thấy và ở trong ngân sách

Một cuộc chat hay tác tử có khóa hội thoại tiếp tục từ chỗ tin nhắn cuối dừng lại. Quá số lượt bạn chọn, các lượt cũ nhất được gấp thành bản tóm tắt. Đính kèm một bản vẽ, ảnh nhãn hoặc PDF và một mô hình thị giác sẽ đọc nó.

Mỗi lời gọi là một dòng với token và giá của nó. Ngân sách theo ngày hoặc theo tháng của một dự án nêu cảnh báo ở ngưỡng mềm. Ở ngưỡng cứng, nó dừng lần chạy hoặc đỗ lại cho đến khi chu kỳ đặt lại. Khi máy chủ của mô hình ngừng hoạt động hoặc đang khởi động, một thông tin xác thực dự phòng trả lời thay. **GPU: start, stop or wait for a deployment** bật một GPU thuê cho một lần chạy và tắt đi khi không ai cần.

Một cuộc chat hay tác tử phải chờ sẽ chờ trong cơ sở dữ liệu và không giữ worker nào. Điều đó gồm một cuộc hội thoại mà lần chạy khác đang giữ và một ngân sách phải đặt lại. Một tác tử cũng có thể nhờ một người phê duyệt một lời gọi trước khi một quy trình của bạn gửi, thanh toán hoặc ghi.

## Mọi người vẫn đăng nhập khi cơ sở dữ liệu chập chờn

Khi cơ sở dữ liệu chập chờn, một lần đăng nhập trả lời "hãy thử lại sau giây lát" với 503 và Retry-After, cùng câu trả lời mà mọi yêu cầu đã đăng nhập vẫn nhận. Trình duyệt hoặc bộ cân bằng tải đợi rồi thử lại, người đã đăng nhập vẫn đăng nhập, và mật khẩu sai vẫn là 401. Trình soạn thảo nói điều đó bằng ngôn ngữ của bạn.

## Một hồ sơ cho mỗi khách hàng

Mỗi phiên bản của khách hàng có không gian tên riêng, cơ sở dữ liệu riêng, khóa riêng và đăng nhập qua Vord. Một chính sách mạng chỉ cho nó chạm tới mô hình và hệ thống của khách hàng đó. `docs/CUSTOMER-INSTANCE.md` có tệp giá trị.

## Nâng cấp, và quay lại

1.9.2 thêm bảng cho hội thoại, mức dùng mô hình và ngân sách, thuê GPU, tập dữ liệu eval, các lần chạy và cổng, và các sự kiện của một lần chạy phát trực tiếp. Chạy `helm upgrade` lên 1.9.2, hoặc để `:stable` cuốn các đơn vị Quadlet, và các lần di chuyển dữ liệu chạy một lần khi khởi động. Các lần di chuyển chỉ đi tiến, nên quay lại 1.8.2 cần bản sao lưu cơ sở dữ liệu bạn đã làm trước khi nâng cấp.
