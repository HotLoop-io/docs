---
title: "Mỗi lần triển khai là một bản ghi"
description: "Ai, khi nào, vì sao và từng byte của mỗi lần triển khai, so sánh từng nút trong API, CLI và git, với bản khôi phục giữ nguyên thông tin xác thực."
---

"Cái gì đã đổi, ai đã đổi, hãy trả nó về" là câu đầu tiên ai cũng hỏi sau khi một dây chuyền dừng. Ba tệp `.bak` không trả lời được câu nào. Chúng không biết ai, chúng bị ghi đè sau ba lần lưu, và tệp bạn cần luôn là tệp thứ tư.

Vì vậy mỗi lần triển khai ghi một bản ghi bất biến dưới `data/deployments/`. Bản ghi chứa ai đã triển khai, từ đâu, khi nào, ghi chú họ để lại và bản sửa đổi mà nó thay thế. Người triển khai lấy từ token của họ, không bao giờ từ điều máy khách tự nhận. Nó cũng chứa tệp luồng từng byte một và thông tin xác thực như lúc sau khi triển khai, được mã hóa đúng như tệp thông tin xác thực. Bản ghi chỉ được thêm vào. Nhật ký giữ 100 bản gần nhất theo mặc định (`history.retain`, và 0 giữ tất cả). Nó không bao giờ cắt bản mới nhất, vì bản mới nhất là bản đang chạy.

```bash
curl -s -H "Authorization: Bearer $TOKEN" http://localhost:1880/deployments
curl -s -H "Authorization: Bearer $TOKEN" http://localhost:1880/deployments/42/flows > flows-42.json
```

Ghi chú đi cùng lần triển khai, dưới dạng `"note"` trong tài liệu bọc (`{"rev": ..., "flows": [...], "note": "..."}`). Nó cũng có thể đi kèm như một tiêu đề `HotLoop-Flow-Deployment-Note`. Dạng tài liệu tồn tại vì trình duyệt không đặt gì ngoài Latin-1 vào tiêu đề. Mọi người viết ghi chú bằng ngôn ngữ của họ.

Nó làm hai việc mà bạn chỉ nhận ra là thiếu sau khi bị cắn:

- **Chỉnh sửa thủ công bị phát hiện.** Ai đó có thể chỉnh tệp luồng khi tiến trình đang dừng. Nếu tệp trên đĩa không phải thứ cuối cùng nhật ký đã ghi, lúc khởi động sẽ ghi một mục `baseline` nói rõ điều đó. Tương tự ở lần khởi động đầu tiên khi đã có sẵn tệp luồng. Nếu không, một chỉnh sửa thủ công lặng lẽ trở thành quá khứ không ai ghi lại.
- **Nhật ký không ghi được không làm dừng dây chuyền.** Lúc đó tệp luồng đã được lưu. Từ chối triển khai sẽ khiến đĩa và các luồng đang chạy bất đồng cho đến lần khởi động lại kế tiếp. Lần triển khai vẫn tiếp tục, và cả phản hồi lẫn nhật ký đều nói bằng lời rằng lần này không có bản ghi.

API không bao giờ đưa ra thông tin xác thực trong một bản ghi, dù đã mã hóa hay chưa. Chúng được giữ cho một việc, đặt chúng trở lại, và một endpoint lịch sử không phải là cách để mang chúng đi.

## Phần khác biệt đọc như một buổi review

Diff từng dòng của một tệp luồng thì trung thực nhưng vô dụng. Kéo một nút hai mươi pixel là một thay đổi. Đổi một ngưỡng cũng là một thay đổi. Người review không thể biết cái nào sắp làm dừng một máy ép. Vì vậy Flow so sánh từng nút:

```
1 changed, 2 moved

Tab "Line 3" (t1)
  ~ switch "Pressure check" (sw1)
      rules[1].v: "7.5" -> "8.0"
      wire added: port 1 -> change "set alarm" (alarm1)

Moved on the canvas only
  mqtt in "press 01" (in1)
  debug "ok" (ok1)
```

Bản so sánh liệt kê những gì được thêm, bỏ và đổi, từng thuộc tính với giá trị cũ và mới. Nó cũng nói các dây nào đã dịch chuyển, theo cổng ra. Nó giữ **bố cục tách khỏi logic**. Di chuyển, đổi kích thước hoặc ẩn một nhãn là "đã di chuyển trên canvas", không bao giờ là thay đổi, nên việc dọn dẹp được đọc là dọn dẹp. Thông tin xác thực được đọc là "đã đặt" hoặc "đã đổi", không bao giờ kèm giá trị. Chỉnh sửa bên trong một luồng con hiện trên luồng con, và kéo một cổng của nó cũng là bố cục.

Cùng một câu trả lời ở mọi nơi, từ một gói của engine:

- `GET /deployments/{from}/diff/{to}` so sánh hai lần triển khai.
- `POST /flows/diff` so sánh thứ đang chạy với một tài liệu chưa ai triển khai, để bạn xem trước khi nhấn triển khai.
- `hotloop-flow diff old.json new.json` chạy trên dòng lệnh, với `-json` cho chương trình, và thoát với mã 1 khi có điểm khác, giống `diff`.
- **Bên trong git.** Đặt nó làm trình điều khiển diff của git cho các tệp luồng. Khi đó `git diff`, `git log -p` và `git show` in ra bản so sánh ngữ nghĩa thay vì một khối JSON:

  ```bash
  git config diff.hotloop-flow.command 'hotloop-flow diff'
  echo 'flows.json diff=hotloop-flow' >> .gitattributes
  ```

  Hoặc dùng như difftool: `git config difftool.hotloop-flow.cmd 'hotloop-flow diff "$LOCAL" "$REMOTE"'`, rồi `git difftool -t hotloop-flow`.

Một luồng được so sánh với chính nó thì hoàn toàn không có thay đổi, với mọi tài liệu mà trình phân tích chấp nhận.

## Đặt nó trở lại

```bash
curl -s -X POST -H "Authorization: Bearer $TOKEN" \
  -H "HotLoop-Flow-Deployment-Rev: $CURRENT_REV" \
  -d '{"note":"42 broke the label printer"}' \
  http://localhost:1880/deployments/41/rollback
```

Một lần quay lui triển khai lại một bản ghi cũ **như một bản ghi mới**. Lịch sử vẫn chỉ được thêm vào, nên lần triển khai 41 không bị đụng tới. Lần quay lui là một mục riêng ghi "quay lui về lần triển khai 41", ai làm và vì sao. Tệp luồng trở lại từng byte một, nên nó là cùng bản sửa đổi như khi đó.

**Thông tin xác thực cũng quay lại.** Mỗi bản ghi mang chúng như lúc đó, nên một nút bạn đã xóa quay lại với mật khẩu broker của nó và đăng nhập. Điều này được kiểm thử với một Mosquitto thật từ chối máy khách ẩn danh. Xóa bên đăng ký, triển khai, quay lui, và nó đăng nhập lại và thông điệp chảy.

Nó từ chối theo ba cách, trước khi ghi bất cứ gì. `HotLoop-Flow-Deployment-Rev` cũ nhận cùng 409 như một lần triển khai, vì quay lui đua với lần triển khai của người khác vẫn là một cuộc đua. Một lần triển khai mà chính sách lưu giữ đã xóa là 404. Một bản ghi mà thông tin xác thực không giải mã được bằng khóa bí mật hiện tại là 422. Các luồng không đăng nhập được vào đâu sẽ là một lần quay lui chỉ trông như đã thành công.

## Trong trình soạn thảo

**Triển khai mở một bản xem xét thay vì triển khai.** Bản xem xét cho thấy bản so sánh của bộ máy với thứ đang chạy, vẽ trên canvas và liệt kê bằng lời, kèm ô ghi chú. Xanh lá là thêm, hổ phách là đổi và xanh dương chỉ là dịch chuyển. Bóng ma đỏ nằm ở chỗ các nút và dây bị bỏ từng ở. Tab có gì đó thay đổi có một chấm. Nút Triển khai thứ hai mới là nút triển khai, và ghi chú đi vào nhật ký. Chỉnh sửa bất cứ gì khi bản xem xét đang mở, nó sẽ đóng. Một bản xem xét về thứ bạn đã đổi từ đó mô tả sai thứ bạn sắp đẩy.

**Bảng lịch sử** liệt kê mỗi lần triển khai với ai, khi nào và ghi chú. *Thay đổi* mở lần triển khai đó trên canvas chỉ đọc với những gì nó thay đổi được vẽ lên. Bản làm việc của bạn nằm bên dưới và giữ nguyên như bạn để lại. *Quay lui* hỏi lý do, cảnh báo nếu bạn sắp bỏ các chỉnh sửa chưa lưu, rồi triển khai nó.

**Xung đột triển khai cho thấy người kia đã làm gì.** Trước đây nó là một `confirm()` của trình duyệt yêu cầu bạn ghi đè của họ hoặc mất của bạn mà không nói của họ là gì. Giờ nó nói ai đã triển khai, khi nào, ghi chú của họ và thay đổi của họ theo từng nút. Rồi nó cho bạn tải bản của họ, ghi đè bằng bản của bạn, hoặc tiếp tục chỉnh sửa.

**Sao chép, cắt và dán hoạt động như bạn mong đợi, và chúng nói ngôn ngữ của tệp luồng.** Chọn các nút và nhấn Ctrl+C để đặt vào clipboard cùng JSON mà mọi công cụ luồng khác đọc. Dán nó vào một cuộc chat, một phiếu hoặc một thiết bị khác. Dán đặt nó ở chỗ con trỏ của bạn, với id mới mỗi lần, nên dán hai lần không bao giờ đụng nhau. Dây tới thứ bạn không sao chép bị cắt thay vì chỉ vào hư không. Nút cấu hình mà các nút dùng đi kèm theo. Nếu nút cấu hình đó đã có trong luồng bạn dán vào, bản sao dùng chung nó. Điều đó tránh kết nối thứ hai tới thứ đếm số kết nối. Thông tin xác thực không bao giờ vào clipboard. Mật khẩu trong bộ đệm dán là cách nó kết thúc trong báo cáo lỗi.

**Nhập và Xuất** làm điều tương tự cho một vùng chọn, một luồng hoặc tất cả, với một ô để sao chép, một nút Tải xuống và một bộ chọn tệp khi nhập. Nội dung rác nhận một lý do ("id a xuất hiện hai lần", "mục 1 không có id") và hộp thoại vẫn mở. Một loại nút mà môi trường chạy này không có đi vào màu xám và nét đứt, và phần nhập cho bạn biết là những loại nào. Một báo cáo ồn ào hơn là một nút lặng lẽ bị bỏ.

Một màn hình là một phần của tệp đó. Các màn hình HotLoop Glass mà một luồng vẽ (`ui_tab`, `ui_group` và các widget) là các nút trong luồng. Vì vậy màn hình của khách hàng đi cùng luồng của họ qua Xuất và Nhập. Không cái nào nằm trong chính HotLoop Flow.

**Luồng con được chỉnh sửa trên canvas riêng.** Nhấn *+ luồng con* và nó mở ra với các cổng vào và ra. Nối chúng với các nút bên trong như mọi thứ khác. *Thuộc tính luồng con* đặt tên, màu, số đầu ra và các thuộc tính mà một thể hiện có thể đặt. Các thể hiện trên luồng theo kịp khi hình dạng thay đổi, và bảng công cụ liệt kê mọi luồng con để bạn thả một cái vào. Nhấp đúp một thể hiện để cho nó tên riêng và giá trị riêng cho mỗi thuộc tính. Luồng con không thể đặt bên trong chính nó hoặc bên trong cái chứa nó. Cái vẫn đang dùng không thể xóa. Trình chỉnh sửa nói điều đó thay vì để lần triển khai tiếp theo phát hiện.

**Vùng chọn thành luồng con.** Chọn các nút và nhấn *Vùng chọn thành luồng con*. Chúng chuyển vào một luồng con riêng và một thể hiện thế chỗ. Mọi dây cắt qua rìa vùng chọn trở thành một cổng, nên luồng làm điều nó đã làm. Đường vào duy nhất là đầu vào đơn của luồng con, và mỗi đầu ra đi chỗ khác là một đầu ra của luồng con. Nếu vùng chọn nối vào hai nút khác nhau, Flow nói vậy và không đổi gì, vì cấp cho cả hai từ cả hai sẽ là một luồng khác. Chọn một nhóm và nó đi cùng mọi thứ bên trong. Một nút cấu hình thuộc về luồng và chỉ vùng chọn dùng sẽ vào luồng con cùng nó. Thứ nó trỏ tới cũng đi. Nút cấu hình mà thứ bị bỏ lại cũng dùng sẽ thành toàn cục. Hai đầu vẫn dùng chung một kết nối, nên thiết bị không bao giờ thấy kết nối broker thứ hai. Các biến môi trường mà các nút được chuyển đọc (định kiểu env, dạng `${NAME}` hoặc `$(NAME)` trong một chuỗi, hoặc `env.get`) và luồng có khai báo sẽ trở thành thuộc tính của luồng con. Chúng chuyển tiếp về luồng, nên giá trị vẫn đến từ nơi nó đến, và thể hiện có thể ghi đè. Ctrl+Z hoàn tác tất cả.

**Luồng.** Nhấp đúp một tab, hoặc nhấn *Thuộc tính luồng*, để đổi tên hoặc xóa. Xóa hỏi trước, rồi mang theo mọi nút trên luồng. Nó cũng cắt các dây và liên kết mà luồng khác có tới nó, để tệp không trỏ vào hư không. Nó cũng gỡ các nút đã xóa khỏi mọi phạm vi Catch, Status hoặc Complete đã nêu tên chúng. Catch hoặc Status có toàn bộ danh sách bị xóa giữ id cuối, vì danh sách rỗng nghĩa là cả luồng. Một nút không bao giờ đổi từ theo dõi một thứ sang theo dõi mọi thứ sau lưng bạn. Ctrl+Z đưa nó trở lại cho đến khi bạn triển khai. Luồng cuối cùng không thể xóa, vì môi trường chạy không có luồng thì không có chỗ đặt nút.

**Nút cấu hình** nằm trong bảng chọn dưới *configuration*. Chúng không nằm trên canvas nào, nên bạn nhấp đúp vào loại, điền hộp thoại, và nó được thêm vào danh sách dưới *configuration in use*, nơi nhấp đúp sẽ sửa còn dấu chéo sẽ xóa. Một cái mà nút còn dùng sẽ không xóa được, và cho biết bao nhiêu nút đang dùng. Đó là nơi "Add one from the palette first" trong hộp thoại của một nút đưa bạn tới.

**Xóa một đường nối.** Alt và nhấp. Nhấp thường không làm gì, nên lướt qua một đường nối khi chọn không thể làm hỏng một luồng. Ctrl+Z đặt nó lại.

**Đường nối bền vững.** Nhấp đúp vào một đường nối. Đánh dấu *Durable* và nó được vẽ đậm hơn và màu xanh dương, và nút mà nó đi ra nhận `ew_durable` trong tệp. Dấu nằm trên cặp nút, nên nó có hiệu lực với mọi đường nối giữa chúng. Đó là nối dây tới runtime, nên đánh dấu một đường không bao giờ khởi động lại nút.

**Nhóm.** Ctrl+G bao vùng chọn và Ctrl+Shift+G gỡ nó ra, còn nhấp đúp vào thanh tiêu đề để đặt tên và màu. Kéo một nhóm và mọi thứ trong đó đi cùng. Kéo một nút vào một nhóm và nó tham gia, kéo ra và nó rời đi, và các nhóm lồng nhau. Xóa một nhóm xóa những gì trong đó, và Ctrl+Z đưa tất cả trở lại.

**Tìm kiếm** (Ctrl+F, hoặc nút) tìm trong mọi luồng và luồng con cùng lúc. Nó bao gồm tên, loại, id và mọi thiết lập, kể cả một dòng giữa thân hàm. Một kết quả đưa bạn đến đúng tab với nút được chọn và ở giữa khung nhìn. Các nút cấu hình cũng xuất hiện, và kết quả của chúng mở hộp thoại của chúng, vì chúng không có chỗ trên canvas.

**Lọc debug.** Thu hẹp thanh bên xuống một luồng, các nút bạn đã chọn, một từ, hoặc chỉ các lỗi. Nó áp dụng cho những gì đã có trong nhật ký cũng như những gì đến sau, nên thu hẹp giữ lại dòng bạn đang xem.

Mỗi pull request nhấp qua tất cả những điều này trong trình duyệt thật, với tệp nhị phân thật có trình chỉnh sửa nhúng. Điều đó bao gồm mọi hộp thoại nút mà môi trường chạy cung cấp. Danh sách đến từ `GET /nodes`, nên một nút được thêm vào tháng sau sẽ có trong bài kiểm thử tháng sau mà không ai phải nhớ thêm. Viết những bài kiểm thử đó phát hiện hai điều chưa từng hoạt động trong Chromium: nhấp đúp một nút để mở hộp thoại và kéo một dây lên một nút. Canvas giữ con trỏ suốt lúc kéo. Vì vậy đích của sự kiện luôn là canvas, và dây thả trên một nút không bao giờ tìm thấy nút. Cả hai đều là loại lỗi đáng xấu hổ nhất trong một trình chỉnh sửa trực quan. Cả hai đã được sửa.

## Luồng như mã

Kho mã là nơi các luồng được xem xét, nên kho mã phải có khả năng triển khai chúng. Giữ tệp luồng trong git và thiết lập trình điều khiển diff ở trên để pull request đọc như một bản xem xét. Rồi để việc hợp nhất triển khai nó:

```bash
hotloop-flow export -o flows.json          # the live file, byte for byte, to commit
hotloop-flow deploy -file flows.json -note "PR #12: line 3 pressure check"
```

`deploy` in bản so sánh với thứ đang chạy, cùng văn bản như mọi nơi khác. Rồi nó triển khai dựa trên bản sửa đổi mà bản so sánh đó được làm ra. Nếu ai đó triển khai ở giữa, đó là 409 và một pipeline đỏ, không phải ghi đè lặng lẽ. `-expect-rev` ghim nó vào bản sửa đổi mà một kế hoạch đã xem xét được lập. `-dry-run` in bản so sánh và không triển khai gì. Một tệp không có gì để đổi không triển khai gì và không thêm gì vào lịch sử. Một lần hợp nhất không đụng tới các luồng để nhật ký sạch. Một nút không khởi động được vẫn được triển khai và vẫn làm tác vụ thất bại, vì phần còn lại của luồng đang chạy và cần có người xem. `export -deployment 41` lấy lại bất kỳ lần triển khai nào từ lịch sử.

**Một pipeline không bao giờ giữ mật khẩu quản trị.** Nó nhận một API token:

```bash
hotloop-flow token -name ci
```

in ra một token, một lần, cho kho bí mật của pipeline CI/CD của bạn, và mã băm để đưa cho môi trường chạy: `HOTLOOP_FLOW_DEPLOY_TOKEN_HASH` cho token triển khai, hoặc `auth.tokens` trong tệp cấu hình cho loại khác. Môi trường chạy chỉ giữ mã băm, như mật khẩu. Token triển khai có thể đọc các luồng và triển khai, bao gồm cả quay lui. Nó không có thiết lập, không có inject và không có trình chỉnh sửa. Cả hai lệnh đọc token từ `HOTLOOP_FLOW_TOKEN` (hoặc `-token-file`) và phiên bản từ `HOTLOOP_FLOW_URL` (hoặc `-url`). Token trên dòng lệnh sẽ rơi vào danh sách tiến trình và mọi nhật ký của pipeline CI/CD lặp lại lệnh. Nó không bao giờ đi đến đó. Lịch sử hiển thị token là người triển khai, `token:ci`, với ghi chú mà pipeline truyền vào.

Thông tin xác thực không bao giờ đi theo cách này. Chúng không nằm trong tệp luồng, nên một lần triển khai từ git giữ mọi mật khẩu broker đúng chỗ cũ.

## Một bản sao git, nếu bạn muốn

Nhật ký triển khai nằm trên thiết bị. Kho mã là nơi mọi người khác vốn đã nhìn vào. Nó có giao diện web, blame, bản sao lưu và những người biết đọc nó. Trỏ Flow tới một kho và mỗi lần triển khai trở thành một commit của tệp luồng. Commit đến một nhánh mà chỉ Flow ghi vào. Nó **do người triển khai làm tác giả**, vào lúc họ triển khai, với ghi chú của họ làm thông điệp:

```yaml
history:
  git:
    url: https://git.plant.example/line3/flows.git
    branch: main              # one nobody else pushes to
    path: flows.json
    emailDomain: plant.example  # service deploys, the commit is from service@plant.example
```

Mật khẩu là một token truy cập từ máy chủ git. Nó nằm trong `HOTLOOP_FLOW_GIT_PASSWORD` từ một Secret và không bao giờ trong tệp (`HOTLOOP_FLOW_GIT_URL` và `HOTLOOP_FLOW_GIT_USERNAME` cũng dùng được). URL có mật khẩu bên trong bị từ chối khi khởi động, nên URL luôn có thể ghi vào nhật ký. Flow chỉ nhận `http://` và `https://`. Ảnh không có tệp nhị phân git cho `file://` và không có khóa cho `ssh://`, và từ chối khởi động tốt hơn một bản sao lỗi ở mỗi lần push. Các lần quay lui và đường cơ sở khi khởi động nói rõ chúng là gì trong commit. Mỗi commit mang một trailer `Flow-Deployment: N`, và đó là cách một tiến trình được khởi động lại, hoặc tiến trình bị xóa bản sao, tiếp tục đúng chỗ kho mã nói nó đã đến, không trùng lặp.

**Nó không bao giờ giữ chân một lần triển khai.** Việc push diễn ra trên goroutine riêng. Một máy chủ git ngừng hoạt động, chậm hoặc từ chối push không làm tốn gì của lần triển khai. Các commit chờ trong một bản sao cục bộ dưới `data/git-mirror`. Chúng đi ra ở lần push thành công kế tiếp, thử lại mỗi phút. `GET /deployments` cho biết bản sao đã đến đâu và lỗi cuối cùng, và `hotloop_flow_git_mirror_behind_deployments` là con số để đặt cảnh báo. Được kiểm thử với chính máy chủ smart-HTTP của git sau xác thực cơ bản. Ba lần triển khai tạo ba commit của ba tác giả. Một lần push mà máy chủ từ chối sẽ chờ và bắt kịp khi nó ngừng từ chối. Một lần triển khai với máy chủ git mất mười giây để nói không trả về trong mili giây.

Đó là Go thuần (go-git), nên tệp nhị phân vẫn tĩnh. Nó tốn khoảng 3.8 MB tệp nhị phân, vì thế nó được đo chứ không giả định. Tệp nhị phân là 48,083,106 byte trước các danh mục.
