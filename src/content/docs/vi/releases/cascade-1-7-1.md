---
title: "Ghi chú phát hành: HotLoop Cascade 1.7.1"
description: "HotLoop Cascade 1.7.1 có gì, điều gì thay đổi khi nâng cấp và nên đọc gì trước khi động vào một nhà máy đang chạy."
sidebar:
  label: "1.7.1"
---

## Đây là gì

1.7.1 biến Cascade thành máy khách MCP. Trước đây, một tác tử có thể điều khiển Cascade từ bên ngoài qua máy chủ MCP. Giờ một quy trình cũng có thể vươn theo chiều ngược lại: một bước tác tử AI có thể dùng công cụ của các máy chủ MCP do người khác vận hành, như hệ thống lịch sử, hệ thống bảo trì hay dịch vụ của nhà cung cấp, giống như nó dùng các quy trình khác của bạn.

## Thêm máy chủ, chọn công cụ của nó

Máy chủ MCP là một loại thông tin xác thực mới, Máy chủ MCP. Địa chỉ và token của nó nằm trong kho thông tin xác thực như mọi bí mật khác, được niêm phong, không bao giờ hiện lại và không bao giờ vào nhật ký. Nó nói các phương thức truyền MCP hiện hành trên TLS, đi ra qua chính sách egress như mọi lệnh gọi của một quy trình, và nhận chứng chỉ CA nếu máy chủ dùng cơ quan của riêng bạn.

Ở bước tác tử, thêm máy chủ rồi nhấn Tải các công cụ. Cascade kết nối, liệt kê những gì máy chủ cung cấp, và bạn đánh dấu các công cụ tác tử được dùng, hoặc để bật tất cả. Làm mới sẽ hỏi lại máy chủ. Công cụ bạn không chọn không bao giờ được đưa ra, và nếu mô hình vẫn đòi nó thì được báo là không có công cụ như vậy, và máy chủ không bao giờ bị gọi.

## Một người có thể đồng ý trước

Với mỗi máy chủ, bạn chọn khi nào một lệnh gọi phải chờ: không bao giờ, với mọi công cụ, với mọi công cụ có thay đổi thứ gì đó, hoặc với các công cụ bạn đánh dấu. Một lệnh gọi phải chờ sẽ dừng lần chạy giống như bước Yêu cầu phê duyệt, trên cùng một trang, với công cụ, máy chủ và đúng các đối số trước mặt người duyệt. Duyệt thì lệnh gọi đi ra. Từ chối, hoặc để hết hạn, thì tác tử được báo là bị từ chối và tiếp tục. Với một lời từ chối, không có gì được gọi.

Mỗi lệnh gọi là một dòng trong nhật ký kiểm toán: máy chủ nào, công cụ nào, kết thúc ra sao và ai đã duyệt. Dòng ghi tên các đối số và không bao giờ ghi giá trị của chúng.

## Một công cụ từ một quy trình

Bước MCP: call a tool mới gọi một công cụ duy nhất với các đối số bạn đưa, không cần mô hình, và đặt câu trả lời vào mục. Hãy đặt một bước Yêu cầu phê duyệt ở phía trước khi cần một người quyết định.

## Cũng trong bản phát hành này

Tất cả đều có trong trình soạn thảo bằng mười bốn ngôn ngữ. Máy chủ MCP giờ đánh dấu các công cụ chỉ đọc là chỉ đọc, để một nền tảng tác tử hỏi trước khi thay đổi có thể phân biệt chúng. API có một tuyến mới, `POST /api/v1/credentials/{credential}/mcp-tools`, và máy chủ MCP có một công cụ mới, `list_mcp_tools`, nâng tổng lên 92. Trang MCP có trọn nửa phía máy khách.

## Nâng cấp, và quay lại

Không có migration. Chạy `helm upgrade` lên 1.7.1, hoặc để `:stable` cập nhật các unit Quadlet. Đưa 1.6.3 trở lại là an toàn, vì không có gì thay đổi trong cơ sở dữ liệu, dù một quy trình dùng máy chủ MCP sẽ không chạy ở đó.
