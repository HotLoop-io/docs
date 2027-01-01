---
title: "Mặt trời"
description: "Giờ mặt trời mọc, lặn, rạng đông, hoàng hôn và vị trí mặt trời tính ngay trên hộp từ vĩ độ và kinh độ, không cần dịch vụ thời tiết hay internet."
---

Cho HotLoop biết nhà máy ở đâu và nó biết mặt trời ở đâu. Nó tính bình minh, hoàng hôn, rạng đông, chạng vạng và trưa mặt trời ngay trên hộp. Nó cũng tính độ cao và phương vị của mặt trời. Tất cả đến từ một vĩ độ và một kinh độ. Không có dịch vụ thời tiết, không có khóa API và không có internet. Một site mà uplink đã chết ba tuần trước vẫn bật đèn sân lúc chạng vạng. Đó là toàn bộ lý do việc này không phải một lệnh gọi tới đám mây của ai đó.

## Đặt hai biến và các thực thể mặt trời xuất hiện

Hai biến, theo độ thập phân, dương là bắc và đông:

| Biến | Ví dụ | <span class="sr-only">Chi tiết</span> |
|---|---|---|
| `HOTLOOP_SITE_LATITUDE` | `41.4993` | bắc là dương |
| `HOTLOOP_SITE_LONGITUDE` | `-81.6944` | đông là dương, nên toàn bộ châu Mỹ là số âm |

Trong chart chúng là `plant.latitude` và `plant.longitude`. Đặt cả hai hoặc không cái nào. Nửa vị trí, một con số ngoài hành tinh, hoặc `41°29'58"N` sẽ dừng HotLoop lúc khởi động và nêu tên biến. Bình minh tính từ một lỗi gõ sai lệch hàng giờ và trông hoàn toàn hợp lý trên màn hình. Lấy con số từ bất kỳ bản đồ nào: nhấp chuột phải, sao chép tọa độ.

Bỏ chúng ra thì không có thực thể mặt trời. Quy tắc có trigger sun không được kích hoạt, và nhật ký hệ thống nói nên đặt hai biến nào. Màn hình Settings hiện cả hai, chỉ đọc. Bình minh là thứ mà quy tắc kích hoạt theo, nên nó chỉ đổi qua một lần triển khai đã được xem xét.

## Ba thực thể cho quy tắc trạng thái của mặt trời

| Thực thể | Trạng thái | <span class="sr-only">Chi tiết</span> |
|---|---|---|
| `binary_sensor.sun_up` | `on` từ lúc mặt trời mọc đến lúc lặn | thuộc tính `next_dawn`, `next_sunrise`, `next_noon`, `next_sunset`, `next_dusk`, theo múi giờ của địa điểm |
| `sensor.sun_elevation` | số độ trên đường chân trời, âm khi ở dưới | độ nguyên |
| `sensor.sun_azimuth` | số độ theo chiều kim đồng hồ từ hướng bắc thật, 90 là hướng đông | độ nguyên |

Chúng thuộc platform `sun`, chúng đọc, và không nhận service. `sun_up` được tính chính xác. Nó lật đúng giây mà trigger bình minh và hoàng hôn kích hoạt, không theo độ cao đã làm tròn.

Độ cao và phương vị là độ nguyên. Mặt trời di chuyển khoảng một phần tư độ mỗi phút. Một phần mười độ sẽ nghĩa là một trạng thái mới, một hàng logbook và một điểm lịch sử mỗi 24 giây. Không ai tự động hóa theo độ chính xác đó. Quy tắc muốn "mặt trời cao hơn 10 độ" có được nó chính xác đến từng độ.

Dưới mặt trời nửa đêm hoặc trong đêm địa cực, lần hoàng hôn hoặc bình minh kế tiếp có thể cách vài tuần. Thuộc tính nói khi nào. Nếu không có trong vòng một năm, nó ghi `none within a year` và không bao giờ bị lặng lẽ bỏ đi.

## Kích hoạt quy tắc lúc hoàng hôn, trừ nửa giờ

```json
{"type": "sun", "event": "sunset", "offsetSec": -1800}
```

Sự kiện là `dawn`, `sunrise`, `noon`, `sunset` hoặc `dusk`. `offsetSec` dịch nó, số âm là trước và tối đa sáu giờ mỗi chiều (xem [Tự động hóa](/vi/iot/automations/#trình-kích-hoạt-theo-mặt-trời)). `binary_sensor.sun_up` cũng dùng được với trigger `state` thông thường. Trong điều kiện, `states['binary_sensor.sun_up'] == 'off'` nghĩa là "chỉ sau khi trời tối".

## Mỗi mốc thời gian mặt trời nghĩa là gì

* **Bình minh và hoàng hôn** là khi mép trên của mặt trời ở chân trời. Mức bù tiêu chuẩn cho không khí bẻ cong ánh sáng đặt tâm thấp hơn chân trời 0,833 độ. Đó là điều mọi niên giám và mọi điện thoại gọi là bình minh.
* **Rạng đông và chạng vạng** là hoàng hôn dân sự, với tâm thấp hơn 6 độ. Chiếu sáng ngoài trời được viết quanh đường đó, vì sau chạng vạng dân sự bạn cần đèn để làm việc ngoài trời.
* **Trưa mặt trời** là khi mặt trời đúng hướng nam (đúng hướng bắc ở phía nam đường xích đạo) và cao nhất. Hiếm khi là 12:00 trên đồng hồ. Ở rìa phía tây của múi giờ vào mùa hè, nó muộn hơn một giờ nhiều.
* **Độ cao** là nơi mặt trời trông thấy, đã hiệu chỉnh khúc xạ. Phương vị tính từ bắc thật, không phải bắc từ.

Giờ mặt trời được đặt cho chân trời ngang mực nước biển. Nhà máy trong thung lũng mất mặt trời sau sườn núi trước hoàng hôn. HotLoop không biết về sườn núi, nên hãy đặt offset trên trigger.

## Phép toán là của NOAA, và khớp với các bảng NOAA đã công bố

Phép toán là của NOAA, từ các phương trình đằng sau [máy tính mặt trời](https://gml.noaa.gov/grad/solcalc/) của Global Monitoring Laboratory. Các phương trình đó là *Astronomical Algorithms* của Jean Meeus. HotLoop chuyển chúng nguyên trạng, cả chỗ kỳ quặc. Trưa mặt trời của NOAA đọc phương trình thời gian quanh nửa đêm UT chứ không phải buổi trưa. Điều đó đáng vài giây, và được giữ để HotLoop khớp NOAA đến từng giây.

Dữ liệu kiểm thử giữ các bảng mà máy tính của NOAA đã công bố cho năm 2026 ở sáu nơi, từng ô được chép đúng như in. Các bảng phủ bình minh, hoàng hôn và trưa mặt trời. Sáu nơi là:

* Cleveland và Austin, ở hai phía của một lần đổi giờ mùa hè.
* London, trên kinh tuyến gốc.
* Sydney, ở bán cầu nam.
* Quito, trên xích đạo.
* Utqiagvik, phía bắc Vòng Bắc Cực, với hai tháng đêm địa cực và gần ba tháng mặt trời nửa đêm.

Bài kiểm thử đọc cả 4.380 ô bình minh và hoàng hôn. Mỗi lần mặt trời qua chân trời phải rơi trong vòng hai giây so với phút mà NOAA in. Mỗi buổi trưa trong 2.190 phải rơi trong vòng một giây, và khoảng 97 phần trăm làm tròn về cùng một phút. Phần còn lại lệch chừng một giây so với nửa phút. Đó là hai máy tính bất đồng ở chữ số cuối, không phải về mặt trời. Mọi ngày NOAA nói không có bình minh hay hoàng hôn, HotLoop nói giống vậy.

NOAA không công bố bảng hoàng hôn dân sự, nên rạng đông và chạng vạng được giữ theo định nghĩa của chúng. Ở chạng vạng của HotLoop, cùng phép toán đặt tâm mặt trời thấp hơn 6 độ, trong phạm vi một phần năm mươi độ.

NOAA nói phương pháp của nó tốt đến khoảng một phút giữa các vòng cực. Nó tệ hơn khi về phía cực. Mặt trời lướt sát chân trời ở đó, và sai số nhỏ về độ cao thành vài phút trên đồng hồ. Utqiagvik qua cùng mức như mọi nơi khác. Ngay tại các cực, phương pháp từng ngày có thể bỏ lỡ lần bình minh duy nhất trong năm. Nếu bạn vận hành một nhà máy ở Nam Cực, hãy đặt lịch cho nó.
