---
title: "Cài HotLoop và đọc PLC của bạn ngay hôm nay"
description: "Cài mọi sản phẩm HotLoop bằng Helm trên k3s hoặc Podman Quadlet trên một thiết bị, để mỗi thiết bị theo tag stable và tự cập nhật."
sidebar:
  label: "Cài đặt"
---

Bạn muốn HotLoop đọc thiết bị của mình mà không phải thiết lập dài dòng, và có hai cách cài đặt thực thụ giúp bạn làm được. Dùng Helm trên k3s hoặc bất kỳ Kubernetes nào, hoặc dùng Podman với Quadlet trên thiết bị không nằm trong cụm. Cả hai đều tiếp tục chạy sau khi shell đã khởi động chúng đóng lại. Lệnh `podman run` đơn giản là cách nhanh để dùng thử, và trang Flow cũng nói vậy, nhưng đó không phải là cài đặt.

## Chọn cách cài đặt phù hợp với thiết bị của bạn

| Bạn có | Dùng | Trang |
|---|---|---|
| Một cụm k3s hoặc Kubernetes | Helm | [k3s và Helm](/vi/install/helm/) |
| Một bo mạch, một NUC hoặc một máy tính công nghiệp nhỏ, không có cụm | Podman Quadlet | [Podman Quadlet](/vi/install/quadlet/) |
| Cái nào cũng được, và bạn muốn biết các bản cập nhật hoạt động ra sao | | [Cập nhật an toàn](/vi/install/auto-update/) |

## Cài ngay hôm nay bất kỳ sản phẩm nào trong tám sản phẩm

| Sản phẩm | Bản phát hành mới nhất | Helm | Quadlet | Bắt đầu từ đây |
|---|---|---|---|---|
| [HotLoop IoT](/vi/iot/overview/) | {{hotloop}} | Có | Có | [Cài đặt IoT](/vi/iot/install/) |
| [HotLoop Edge](/vi/edge/overview/) | {{hotloop}} | Có | Có | [Cài đặt Edge](/vi/edge/install/) |
| [HotLoop Gateway](/vi/gateway/overview/) | {{hotloop}} | Có | Có | [Cài đặt Gateway](/vi/gateway/install/) |
| [HotLoop Relay](/vi/relay/overview/) | {{hotloop}} | Có | Có | [Cài đặt Relay](/vi/relay/install/) |
| [HotLoop Flow](/vi/flow/overview/) | {{flow}} | Có | Có | [Cài đặt Flow](/vi/flow/install/) |
| [HotLoop Cascade](/vi/cascade/overview/) | {{cascade}} | Có, không cần đăng nhập | Có, không cần đăng nhập, xem [Cascade với Podman Quadlet](/vi/cascade/quadlet/) | [Chạy Cascade](/vi/cascade/running/) |
| [HotLoop for CODESYS](/vi/codesys/overview/) | {{codesys}} | Có, hoặc App Store của EmberCORE | Không | [Cài đặt HotLoop for CODESYS](/vi/codesys/install/) |
| [HotLoop Transmitter](/vi/transmitter/overview/) | 1.3.0 | Không, nó là một thư viện CODESYS | Không, nó là một thư viện CODESYS | [Cài đặt Transmitter](/vi/transmitter/install/) |

HotLoop IoT, Edge, Gateway và Relay ra từ cùng một tag, đồng bộ với nhau, nên dùng chung số phiên bản. Flow, Cascade, HotLoop for CODESYS và Transmitter mỗi sản phẩm có số riêng. Các đơn vị Quadlet của IoT, Edge và Gateway cần Podman 5.0 trở lên, còn đơn vị của Relay đã được chạy trên Podman 4.9.3. Debian Bookworm đi kèm Podman 4.3 vốn không có Quadlet, vì vậy thiết bị giá rẻ nên dùng Trixie trở lên.

## Cài từ App Store của EmberNET trong 1 phút 7 giây

Trên EmberNET, App Store chính là bước cài đặt. Nó chạy thay bạn cùng một Helm chart trên nút bạn chọn, nên bạn bỏ qua chart, tệp giá trị và dòng lệnh. Chúng tôi đã đo trên một nút thật: 1 phút 7 giây từ lúc mở App Store đến khi có số liệu trực tiếp trên bảng.

<figure>
<video controls preload="none" playsinline width="1920" height="1080" poster="/embernet-install/poster.webp" aria-label="Installing HotLoop Gateway from the EmberNET App Store, start to live data in 1 minute 7 seconds" style="width:100%;height:auto;aspect-ratio:16/9">
<source src="/embernet-install/install-hotloop-on-embernet.mp4" type="video/mp4" />
<source src="/embernet-install/install-hotloop-on-embernet.webm" type="video/webm" />
Trình duyệt của bạn không phát được video này. <a href="/embernet-install/install-hotloop-on-embernet.mp4">Tải xuống</a>.
</video>
<figcaption>One take, real time. The clock runs from the moment the App Store opens until HotLoop is reading data, and the wait for the install is shown at four times speed.</figcaption>
</figure>

1. Trong EmberCORE, mở **App Store**.

   ![EmberCORE App Store với các bộ lọc Danh mục, Nhà phát hành và Sắp xếp](/embernet-install/hotloop-install-01-app-store.webp)

2. Chọn danh mục **HotLoop**, rồi bấm **Triển khai** ở HotLoop Gateway. Mỗi sản phẩm HotLoop có thẻ riêng trong danh mục này.

   ![App Store lọc theo danh mục HotLoop, hiện các thẻ HotLoop Cascade, Edge, Relay, Flow, Gateway và IoT](/embernet-install/hotloop-install-02-hotloop-apps.webp)

3. Chọn nút, rồi bấm **Triển khai** lần nữa.

   ![Hộp thoại triển khai HotLoop Gateway với một nút đã chọn](/embernet-install/hotloop-install-03-choose-node.webp)

4. EmberCORE xác nhận việc cài đặt, và HotLoop Gateway xuất hiện trong **Ứng dụng đang chạy** cùng phiên bản và địa chỉ Flux của nó.

   ![Thông báo của EmberCORE rằng HotLoop Gateway đang được cài lên nút](/embernet-install/hotloop-install-04-installing.webp)

   ![Ứng dụng đang chạy với HotLoop Gateway đang chạy, phiên bản, địa chỉ Flux trực tuyến và các nút Khởi chạy, Mở, Shell pod, Shell thiết bị và Gỡ bỏ](/embernet-install/hotloop-install-05-running.webp)

5. Bấm **Khởi chạy**. EmberCORE đăng nhập cho bạn, và HotLoop mở ra khi tình trạng của chính thiết bị đã được đọc sẵn, nên điều đầu tiên bạn thấy là dữ liệu trực tiếp.

   ![HotLoop Gateway mở trong EmberCORE và đã đăng nhập, với một thiết bị, 4 trên 4 tag đang báo và không có cảnh báo, với Glass trong menu](/embernet-install/hotloop-install-06-hotloop-signed-in.webp)

6. Ghim các thẻ tag bạn quan tâm và chúng thành đồng hồ trực tiếp trên bảng.

   ![Hộp thoại ghim tag lên bảng, liệt kê các tag CPU, bộ nhớ và ổ đĩa của nút](/embernet-install/hotloop-install-07-pin-a-tag.webp)

   ![Bảng HotLoop với đồng hồ trực tiếp cho mức dùng CPU, bộ nhớ và ổ đĩa của nút, với Glass trong menu](/embernet-install/hotloop-install-08-board-live.webp)

Tài liệu EmberNET cũng hướng dẫn cùng cách cài đặt này theo từng trang: [HotLoop Gateway trên EmberNET](https://embernet.ai/docs/app-store/hotloop).

## Bảo vệ dữ liệu trước khi một nhà máy thật phụ thuộc vào nó

- Hãy đọc [cổng ghi](/vi/gateway/write-gate/). Cổng này giống nhau ở mọi sản phẩm, và nhờ nó không gì làm máy chuyển động nếu bạn chưa kích hoạt.
- Trên thiết bị giá rẻ, hãy đặt cơ sở dữ liệu trên SSD USB thay vì thẻ SD. Lịch sử được ghi suốt ngày, ngày nào cũng vậy, và thẻ SD hao mòn đúng vì điều đó.
- Hãy sao lưu khóa mật khẩu thiết bị. Khóa nằm ngoài cơ sở dữ liệu và ngoài bản sao lưu, nên nó là một phần dữ liệu của bạn. Trang [Sao lưu](/vi/iot/backup/) giải thích cách làm.
- Sao lưu trước khi nâng một địa điểm lên sản phẩm cao hơn hoặc nâng cấp qua một bản phát hành, và chép nó ra ngoài thiết bị.
