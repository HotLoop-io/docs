---
title: "Năng lượng"
description: "Đồng hồ đo theo khoảng 15 phút, biểu giá tính tiền từng khoảng khi nó được tạo, phí công suất, ca làm việc và chi phí của một đơn vị sản phẩm."
---

Hóa đơn năng lượng đến muộn một tháng chẳng cho bạn biết gì về ca đã gây ra nó. HotLoop đếm kilowatt giờ, khí, nước và khí nén khi chúng được dùng, định giá chúng, và chia cho những gì dây chuyền làm ra, để bạn thấy chi phí của một đơn vị trên một màn hình. Nó không cần phần cứng mới và không cần giao thức mới. Đồng hồ đo là một tag mà HotLoop đã đọc, và đây là sổ sách bên trên nó: những gì tag đã đếm, được giữ trong cơ sở dữ liệu và được định giá.

## Đồng hồ đo biến một tag thành một lượng đã dùng

Đồng hồ đo đọc một tag như một lượng đã dùng, theo một trong hai chế độ.

| Chế độ | Tag là | Lượng đã dùng là |
|---|---|---|
| `counter` | một số đếm tích lũy: một thanh ghi kWh, một bộ tích lũy khí, các xung của đồng hồ nước | nó đã dịch chuyển bao nhiêu, nhân với `factor` của đồng hồ đo |
| `power` | một tốc độ: số kW đang tiêu thụ ngay lúc này, tính bằng `W`, `kW` hoặc `MW` | trung bình của hai số đọc trong khoảng thời gian giữa chúng |

`factor` là giá trị của một bước bộ đếm theo đơn vị của đồng hồ. `0.001` biến thanh ghi tính bằng Wh thành kWh, và `0.01` nghĩa là một xung là một phần trăm mét khối. Bỏ trống thì là 1. Đồng hồ công suất không nhận factor, vì `power_unit` và `unit` của nó (`Wh`, `kWh` hoặc `MWh`) cho biết cách quy đổi.

| Loại | Dành cho | Đơn vị thường dùng |
|---|---|---|
| `electricity` | kWh | kWh |
| `gas` | khí | m³ |
| `water` | nước | m³ |
| `air` | khí nén | m³ |
| `heat` | hơi nước, nước nóng, nhiệt | kWh |
| `production` | số đơn vị đã sản xuất | đơn vị |

Đồng hồ `production` đếm những gì dây chuyền làm ra. Nó không có biểu giá, và chi phí một đơn vị được chia cho nó.

Tạo một cái trên màn hình Energy (New meter) hoặc bằng `POST /api/energy/meters` (xem [HTTP API](/vi/iot/api/#năng-lượng)). Chỉ admin tạo, đổi hoặc gỡ đồng hồ (`energy.write`), và mọi người đọc (`energy.read`). Tag phải tồn tại và là số. Nếu tag bị xóa sau đó, đồng hồ báo nó đang chờ, và nhận lại tag khi tag được tạo lại.

## Một ngôi nhà: điện mặt trời, một pin và từng thiết bị

Đồng hồ điện có `role`. Bỏ trống thì đó là lưới điện: những gì ngôi nhà lấy và trả tiền, có biểu giá. Bốn cái còn lại đọc bên cạnh nó và đếm theo cùng cách, không có biểu giá, để không gì bị đếm hai lần.

| `role` | Đồng hồ đọc | Cách ghi trong Home |
|---|---|---|
| `grid` (mặc định) | lượng ngôi nhà lấy từ lưới điện | Từ lưới điện |
| `solar` | lượng các tấm pin đã tạo ra | Điện mặt trời tạo ra |
| `battery_charge` | lượng nạp vào pin | Vào pin |
| `battery_discharge` | lượng xả ra từ pin | Ra khỏi pin |
| `device` | lượng một thiết bị đã dùng (đặt tên đồng hồ theo thiết bị đó) | Mỗi thiết bị đã dùng bao nhiêu |

Một vai trò khác `grid` chỉ dành cho `electricity` và không có biểu giá. Vì vậy hóa đơn, chi phí trên mỗi đơn vị tạo ra và phí nhu cầu vẫn là của lưới điện. Cảm biến của đồng hồ mang biểu tượng của vai trò. `sensor.<meter>_today` là thứ các màn hình Home hiển thị.

`GET /api/energy/home/{period}` (hoặc `?period=`, hoặc `?from=&to=`) trả lời bằng lời của một ngôi nhà. Mọi thứ tính bằng kilowatt giờ bất kể mỗi đồng hồ giữ đơn vị nào, với `grid_kwh` và `grid_costs`, và `solar_kwh` và `battery` chỉ khi nhà có đồng hồ cho chúng. Pin có `charged_kwh`, `discharged_kwh` và `net_kwh`. Nó cũng có `devices`, với thiết bị dùng nhiều nhất đứng đầu. Công cụ MCP là `get_home_energy`. Màn hình Energy hiện cùng các ô đó. Thẻ của đồng hồ năng lượng mặt trời, pin hoặc thiết bị cho biết nó là gì. [Home pack](/vi/iot/home-pack/) dựng màn hình Home energy từ các đồng hồ.

## Cách nó đếm, để khởi động lại không mất gì, và không gì bị đếm hai lần

Mỗi mười giây, bộ máy đọc tag của mỗi đồng hồ từ cùng bộ nhớ đệm mà mọi màn hình đọc, và tính mỗi số đọc mới thêm vào bao nhiêu. Những gì nó thêm vào được đưa vào các thùng 15 phút trong cơ sở dữ liệu, trong cùng giao dịch với số đọc cuối của đồng hồ. Vì vậy khởi động lại không mất gì và không đếm gì hai lần.

* **Bộ đếm** cộng thêm mức nó đã di chuyển kể từ số đọc cuối. Mức di chuyển được dàn trải trong thời gian giữa hai số đọc, theo tỷ lệ thời gian trong từng thùng.
* **Bộ đếm đi lùi** đã bị đặt lại hoặc thay. Không gì cho biết đã dùng bao nhiêu, nên không cộng gì. Giá trị mới là điểm xuất phát mới, và đồng hồ đếm lần đặt lại (`status.resets`).
* **Bộ đếm tiếp tục đếm trong lúc HotLoop tắt.** Mức di chuyển là thật, nên giữ toàn bộ và dàn đều qua khoảng trống. Mọi thùng nó chạm tới được đánh dấu **estimated**. Khoảng trống là hơn mười phút giữa hai số đọc.
* **Công suất** là trung bình của hai số đọc trong thời gian giữa chúng. Với khoảng trống hơn mười phút thì không có gì, vì đồng hồ không bịa ra công suất cho khoảng thời gian không ai đọc. Khoảng trống được đếm (`status.gap_seconds`). Mỗi thùng cho biết bao nhiêu trong 900 giây của nó có số đọc đỡ (`covered_seconds`), và màn hình nói "Read for 63% of the period" khi đồng hồ công suất không được đọc trong một phần của kỳ. Một số đọc công suất không dùng gì vẫn phủ thời gian của nó.
* **Số đọc xấu** (chất lượng tag không tốt) không cộng gì, và đồng hồ nói vậy trên thẻ của nó kèm lý do. Bộ đếm không được đọc rồi quay lại sẽ đếm mức nó di chuyển trong thời gian đó, như một khoảng trống.
* **Số đọc lưu không được** được tính lại ở nhịp kế tiếp từ cùng điểm xuất phát.

## Giá thành: biểu giá định giá từng thùng khi nó được tạo

Biểu giá định giá mỗi thùng khi nó được tạo. Nó có `price` phẳng cho mỗi đơn vị và, tùy chọn, `bands` cho biểu giá theo giờ dùng. Một dải là `from` và `to` theo mốc một phần tư giờ trên đồng hồ của chính site, trong đó `to` trước `from` chạy qua nửa đêm. Nó cũng có `days` mà nó áp dụng (`mon` đến `sun`, mọi ngày nếu bỏ trống) và một `price`. Dải đầu tiên đúng tại thời điểm đó thắng, và ngoài mọi dải thì giá phẳng áp dụng. Thùng được định giá ở giữa khoảng thời gian mà mỗi số đọc phủ.

Vì chi phí được lưu cùng khoảng, **một mức giá thay đổi sau đó không làm thay đổi chi phí của tháng trước.** Đổi biểu giá của một đồng hồ đo thay đổi những gì nó đếm từ đó trở đi.

`currency` là một mã hoặc một ký hiệu. Chi phí bằng hai loại tiền không bao giờ được cộng, nên bản tóm tắt có chi phí cho từng loại.

### Phí nhu cầu cho một phần tư giờ cao điểm

Đồng hồ điện theo `Wh`, `kWh` hoặc `MWh` có thể có `demand_price` trong biểu giá: một kilowatt của phần tư giờ cao nhất của nhà máy tốn bao nhiêu. Trong một khoảng, nhu cầu của thùng là số kilowatt trung bình của nó, nên một phần tư giờ dùng 25 kWh có trung bình 100 kW. Phí của nó là con số đó nhân với giá nhu cầu mà đồng hồ có khi thùng được tạo. Phí của khoảng là cao nhất trong số đó, mà với một mức giá là đỉnh nhân giá. Bản tóm tắt cho mỗi đồng hồ như vậy một `demand` với đỉnh theo kW, lúc nó bắt đầu và khoản phí. Nó đưa khoản phí vào chi phí của khoảng và chi phí của một đơn vị làm ra, và `cost` của chính đồng hồ vẫn là chi phí của năng lượng.

Như giá năng lượng, giá nhu cầu được giữ cùng mỗi thùng khi nó được tạo (migration 0030). Vì vậy **đổi giá nhu cầu làm đổi những gì được đếm từ lúc đó và không bao giờ đổi tháng đã qua.** Các thùng được tạo trước khi đồng hồ có giá nhu cầu không mang giá nào, và hiện đỉnh mà không có phí.

Công ty điện tính phí nhu cầu theo tháng thanh toán, nên hãy yêu cầu `this_month` hoặc `last_month` để thấy dòng trên hóa đơn. Khoảng ngắn hơn cho phí của phần tư giờ cao nhất bên trong nó. Nếu phần tư giờ đỉnh không được đọc suốt (`peak_covered_seconds` dưới 900), đỉnh bị đánh giá thấp, và màn hình nói vậy. Các cảm biến `Today` bên dưới chỉ đếm năng lượng, vì phí nhu cầu là một dòng của hóa đơn tháng và không tích lũy cả ngày.

## Chi phí của một đơn vị sản phẩm

Chi phí một đơn vị là chi phí trong một khoảng của các đồng hồ có định giá bạn chọn, chia cho những gì một đồng hồ sản xuất đã đếm trong cùng khoảng. Bản tóm tắt cho một con số cho mỗi đồng hồ sản xuất và loại tiền. Khi chưa làm ra gì, chi phí mỗi đơn vị là `null` với `reason` `nothing_made`, và màn hình nói "Nothing made". Đó không phải câu trả lời, và không phải số không hay phép chia cho không. Điều tương tự đúng khi đã làm ra thứ gì mà chưa đồng hồ định giá nào đếm được mức dùng (`nothing_counted`, "No energy counted yet"). Các đồng hồ được đọc lần lượt, nên thanh ghi chưa nhúc nhích không phải là sản phẩm miễn phí. Đồng hồ đã đếm gì đó ở mức giá bằng không vẫn được tính, và cho chi phí bằng không.

`GET /api/energy/summary?period=today&meters=line2-electricity,line2-air&per=line2-parts` tính nó cho một dây chuyền. `meters` nêu tên các đồng hồ có chi phí được đưa vào, và `per` nêu tên đồng hồ sản xuất. Không có chúng, bản tóm tắt phủ mọi đồng hồ có định giá trên mọi đồng hồ sản xuất.

## Khoảng thời gian: ngày, tuần, tháng và ca của chính nhà máy

`period` là `today`, `yesterday`, `this_week` (tuần bắt đầu từ thứ Hai), `last_week`, `this_month`, `last_month`, `last_7_days` hoặc `last_30_days`, một ca, hoặc `from` và `to` theo RFC 3339 (tối đa 400 ngày). Ngày, tuần và tháng là của **site**, theo múi giờ của chính nó (`HOTLOOP_TIMEZONE`). Nửa đêm là nửa đêm của nhà máy, và ngày 23 hay 25 giờ là ngày thật. Một ca được viết `shift:06:00-14:00`, với from và to theo mốc một phần tư giờ trên đồng hồ của site, và `to` không sau `from` chạy qua nửa đêm (`shift:22:00-06:00`). `shift:` là ca gần nhất đã bắt đầu, tức là ca đang chạy bây giờ nếu có. `last_shift:` là ca trước đó. Ca được dựng từ ngày theo lịch, nên đêm đổi giờ dài đúng như thực tế. Màn hình có ô Shift cạnh các kỳ, và cùng các tên đó dùng trong period của các công cụ MCP. Chuỗi được cắt theo bước `quarter` (tối đa 8 ngày), `hour`, `day` hoặc `month`.

## Màn hình Energy hiện từng đồng hồ và chi phí của kỳ

Màn hình Energy (nhóm Plant) có bộ chọn kỳ, chi phí của kỳ, chi phí mỗi đơn vị làm ra cho từng đồng hồ sản xuất, và một thẻ cho mỗi đồng hồ. Thẻ hiện nó đã dùng gì, tốn bao nhiêu và một thanh cho mỗi giờ (hoặc ngày). Khi có liên quan, thẻ cũng hiện đồng hồ có đang được đọc không, phần nào ước tính và đồng hồ công suất được đọc trong bao nhiêu phần của kỳ. Thanh có viền nét đứt là ước tính, và đồng hồ không đọc được nói rõ vì sao. Mọi chữ đều có trong cả 14 ngôn ngữ.

## Thực thể mà mọi màn hình và quy tắc đều dùng được

Mỗi đồng hồ đo cho các cảm biến mà mọi màn hình và quy tắc đều dùng được:

| Thực thể | Trạng thái |
|---|---|
| `sensor.<meter>_today` | lượng đồng hồ đã dùng từ nửa đêm của địa điểm, theo đơn vị của nó |
| `sensor.<meter>_cost_today` | chi phí của lượng đó (đồng hồ có giá) |
| `sensor.<production meter>_cost_per_unit_today` | chi phí hôm nay chia cho số đơn vị sản xuất hôm nay. `unknown` cho đến khi có gì đó được sản xuất, và khi các đồng hồ được định giá bằng hai loại tiền |

Chúng thuộc nền tảng `energy`, chúng đọc, và không nhận dịch vụ nào. Một đồng hồ đo đã ngừng phản hồi vẫn là những gì nó đã dùng cho đến lúc đó, với chất lượng `uncertain` và `meter_status` cho biết lý do.

## Công cụ MCP cho agent

Các tác tử đọc và quản lý đồng hồ đo qua cùng những tuyến này:

| Công cụ | Làm gì |
|---|---|
| `list_energy_meters`, `get_energy_meter` | các đồng hồ đo, cách mỗi cái được đọc, và mức dùng và chi phí hôm nay |
| `get_energy_summary` | mỗi đồng hồ đã dùng và tốn bao nhiêu trong một kỳ có tên, chi phí theo từng loại tiền và chi phí của một đơn vị sản phẩm |
| `get_energy_series` | mức dùng của một đồng hồ trong một kỳ có tên, theo từng bước |
| `create_energy_meter`, `update_energy_meter`, `delete_energy_meter` | tạo, thay đổi và gỡ một đồng hồ đo. Mỗi cái cần một lý do và được kiểm toán |

Các bộ lọc `meters` và `per` của chi phí mỗi đơn vị là tham số truy vấn REST.

## Sao lưu và cập nhật giữ mọi thùng

Ba bảng lưu nó (migration 0029): `energy_meters`, `energy_meter_state` và `energy_buckets`, tất cả đều có trong bản sao lưu. Migration 0030 thêm giá công suất vào các đồng hồ đo và vào mỗi khoảng. Các migration chỉ thêm vào. Một khoảng khoảng 100 byte, nên một đồng hồ đo khoảng 3,5 MB mỗi năm.

## Những gì bạn thiết lập

* **Đặt tên ca trong yêu cầu.** Ca được đặt tên như `shift:06:00-14:00`, theo mười lăm phút, vì các khoảng là mười lăm phút.
* **Nhu cầu là mười lăm phút cao nhất.** Phí là mười lăm phút cao nhất trong cửa sổ nhân với giá. Các cơ chế ratchet, nhu cầu tối thiểu và phí hệ số công suất của công ty điện do công ty điện áp dụng lên các con số đó.
* **Tag đến trước.** Thêm thiết bị (Modbus, MQTT, OPC UA, hoặc Emberburn cho thiết bị mô phỏng) rồi tạo đồng hồ đo.
