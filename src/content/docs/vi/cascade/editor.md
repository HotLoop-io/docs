---
title: "Trình soạn thảo của Cascade"
description: "Trình soạn thảo nằm trong tệp nhị phân Cascade: thư mục, canvas có Chạy tới đây, chạy từng bước, thông tin đăng nhập, dự án, người dùng, kiểm toán."
---

Trình chỉnh sửa được nhúng sẵn trong tệp nhị phân, nên không có gì khác để chạy và nó không tải gì từ bất kỳ đâu. Hãy mở địa chỉ mà máy chủ đang lắng nghe rồi đăng nhập. Đó là một ứng dụng Astro với các đảo Svelte, được dựng thành tệp tĩnh khi xây dựng image. Nó dùng cùng màu sắc và phông chữ như mọi màn hình HotLoop khác, và theo hệ thống của bạn, sáng hoặc tối, cho đến khi bạn chọn.

![Các quy trình, trong thư mục](/synced/cascade/docs/screenshots/workflows.png)

Quy trình nằm trong các dự án. Quy trình của một dự án nằm trong các thư mục lồng sâu bằng nhà máy của bạn, từ khu vực đến dây chuyền rồi đến cell. Một quy trình chuyển giữa các thư mục từ chính hàng của nó.

![Canvas, một bước đang được chọn và phần cài đặt của nó bên cạnh](/synced/cascade/docs/screenshots/editor.png)
![Cũng màn hình đó, ở chế độ tối](/synced/cascade/docs/screenshots/editor-dark.png)

Canvas vẫn ở chỗ nó luôn ở. Kéo từ một đầu ra sang một đầu vào, di chuyển một bước, nhấn `Ctrl+S` để lưu và nhấn `Delete` để bỏ một bước. Run to here chạy những gì đang trên màn hình, chưa lưu, đến bước bạn đã chọn. Nó hiển thị những gì bước đó xuất ra dưới dạng bảng, các trường hoặc JSON. Bạn có thể ghim đầu ra đó để bước ấy ngừng chạy trong khi bạn dựng các bước sau. Mỗi trường nhận một biểu thức và hiển thị kết quả của nó với lần chạy thử gần nhất. Một lần lưu đè lên bản lưu của người khác sẽ được báo, không được làm theo.

![Một lần chạy lỗi, được vẽ lại đúng như nó đã chạy](/synced/cascade/docs/screenshots/run.png)

Một lần chạy được vẽ cùng với cách từng bước diễn ra. Hãy thử lại từ bước thất bại, từ bất kỳ bước nào, hoặc gỡ lỗi nó trong trình chỉnh sửa theo các thay đổi. Các bước trước bước bạn chạy lại giữ nguyên những gì chúng đã làm, nên một thao tác ghi đã xảy ra sẽ không xảy ra hai lần. Sau đó, một người có thể để lại trên một lần chạy một lượt thích hoặc không thích, một ghi chú và các thẻ. Danh sách các lần thực thi tìm các lần chạy theo chúng.

![Các lần chạy, cùng những gì mọi người nói về chúng](/synced/cascade/docs/screenshots/executions.png)
![Thống kê bảy ngày gần nhất](/synced/cascade/docs/screenshots/insights.png)
![Vai trò](/synced/cascade/docs/screenshots/roles.png)
![Chính sách che dữ liệu](/synced/cascade/docs/screenshots/redaction.png)

Phần còn lại của công việc quản trị nằm dưới Settings. Nó gồm các vai trò và ai giữ chúng, các chính sách che dữ liệu (một quy trình chọn một chính sách trong cài đặt của nó, từ trình chỉnh sửa), các nhà cung cấp bí mật bên ngoài, truyền log, cùng đăng nhập và SCIM. Chủ sở hữu hoặc quản trị viên thay đổi chúng. Mọi người khác đọc những gì họ được phép và không bao giờ được đưa ra một nút mà máy chủ sẽ từ chối, và máy chủ vẫn sẽ từ chối.

Bốn màn hình nằm cạnh các quy trình. Thông tin xác thực được tạo, mở, thay đổi, chia sẻ với các dự án khác và xóa trong dự án của chính chúng. Một trường bí mật chỉ được nhập một lần, và màn hình chỉ cho biết nó đã được đặt. Projects giữ ai ở trong mỗi dự án và với vai trò gì, cùng các khóa tài khoản dịch vụ mà một tích hợp thường trực dùng để đăng nhập. Tài khoản của bạn (địa chỉ ở thanh trên cùng) tạo và thu hồi các khóa API của bạn, thứ mà REST API và máy chủ MCP dùng để đăng nhập. Nó cũng đổi mật khẩu của bạn. Với chủ sở hữu và quản trị viên, Settings có các cài đặt chung (yếu tố thứ hai, quy trình lỗi). Users tạo người dùng, tắt họ và cho phép chủ sở hữu xóa một người, khi đó đăng nhập và khóa của người ấy mất đi còn các quy trình của họ vẫn ở lại. Nhật ký kiểm toán được đọc, lọc và kiểm tra xem có bị giả mạo không ngay tại đó. Đăng nhập là cùng trình chỉnh sửa đó, tại `/login`, và giữ nguyên đăng nhập một lần, đăng nhập qua thư mục, passkey và mã khôi phục.

![Thông tin đăng nhập, bí mật không bao giờ hiển thị](/synced/cascade/docs/screenshots/credentials.png)
![Dự án và ai ở trong một dự án](/synced/cascade/docs/screenshots/projects.png)
![Nhật ký kiểm toán và phép kiểm tra rằng nó còn nguyên vẹn](/synced/cascade/docs/screenshots/audit.png)
![Tài khoản của bạn và các khóa API của nó](/synced/cascade/docs/screenshots/account.png)

Với bạn, điều này có nghĩa là mọi thứ Cascade làm được thì bạn làm được từ màn hình này, trên một máy trong nhà máy không có internet, mà không cần một dòng curl.

Trình chỉnh sửa nói ngôn ngữ của người đứng trước nó. Bộ chọn ở thanh trên cùng (và trên trang đăng nhập) liệt kê từng ngôn ngữ bằng chính tên của nó. Nó nhớ lựa chọn trong trình duyệt đó và lần đầu sẽ bắt đầu bằng ngôn ngữ của trình duyệt bạn. Tiêu đề các bước và phần trợ giúp của chúng, các loại thông tin xác thực, các nút, các từ chối mà máy chủ gửi, ngày tháng, số và khoảng thời gian đều hiện bằng ngôn ngữ bạn đã chọn. Tiếng Ả Rập chạy từ phải sang trái, còn canvas quy trình vẫn được vẽ từ trái sang phải như với mọi người. Một ngôn ngữ chỉ được đưa ra khi mọi từ của nó đã có đủ. `web/src/i18n/check.mjs` làm bản dựng thất bại khi thiếu một dòng, một chỗ giữ chỗ hoặc một dạng số nhiều, và `web/scripts/i18n-scan.mjs` làm nó thất bại với văn bản gõ thẳng vào màn hình. Các từ nằm trong `web/src/i18n/locales/<language>/`. Một bài kiểm thử Go đối chiếu với chúng mọi loại bước hay từ chối mà máy chủ có thêm. Đầu ra của chính một lần chạy, và bất cứ điều gì một chương trình do một bước gọi đã nói, được hiển thị đúng như đã ghi lại.

Với bạn, điều này có nghĩa là người vận hành đọc màn hình bằng ngôn ngữ của chính họ, và một màn hình mới không thể ra mắt với một dòng tiếng Anh mà chưa ai dịch.
