---
title: "Cài đặt HotLoop"
description: "Cách cài đặt từng sản phẩm HotLoop: Helm trên k3s hoặc Kubernetes, hoặc Podman Quadlet trên thiết bị bám theo thẻ stable và tự cập nhật."
sidebar:
  label: "Cài đặt"
---

Có hai cách để chạy một sản phẩm HotLoop cho thật: Helm trên k3s hoặc bất kỳ Kubernetes nào, hoặc Podman với Quadlet trên một thiết bị không nằm trong cụm. Không Docker, không Compose, và không `podman run` lẻ từ một shell chết cùng phiên. Một lệnh `podman run` thông thường dùng để thử thì được, và trang của Flow cũng nói vậy, nhưng đó không phải cài đặt.

## Chọn cách

| Bạn có | Dùng | Trang |
|---|---|---|
| Một cụm k3s hoặc Kubernetes | Helm | [k3s và Helm](/vi/install/helm/) |
| Một Pi, một NUC hoặc một máy tính công nghiệp nhỏ, không có cụm | Podman Quadlet | [Podman Quadlet](/vi/install/quadlet/) |
| Cái nào cũng được, và bạn muốn biết các bản cập nhật hoạt động ra sao | | [Cập nhật an toàn](/vi/install/auto-update/) |

## Những gì bạn cài được hôm nay

| Sản phẩm | Bản phát hành mới nhất | Helm | Quadlet | Bắt đầu từ đây |
|---|---|---|---|---|
| [HotLoop IoT](/vi/iot/overview/) | {{hotloop}} | Có | Có | [Cài đặt IoT](/vi/iot/install/) |
| [HotLoop Edge](/vi/edge/overview/) | {{hotloop}} | Có | Có | [Cài đặt Edge](/vi/edge/install/) |
| [HotLoop Gateway](/vi/gateway/overview/) | {{hotloop}} | Có | Có | [Cài đặt Gateway](/vi/gateway/install/) |
| [HotLoop Edge Relay](/vi/edge-relay/overview/) | {{hotloop}} | Có | Có | [Cài đặt Edge Relay](/vi/edge-relay/install/) |
| [HotLoop Flow](/vi/flow/overview/) | {{flow}} | Có | Có | [Cài đặt Flow](/vi/flow/install/) |
| [HotLoop Cascade](/vi/cascade/overview/) | {{cascade}} | Có, không cần đăng nhập | Có, không cần đăng nhập, xem [Cascade với Podman Quadlet](/vi/cascade/quadlet/) | [Chạy Cascade](/vi/cascade/running/) |
| [HotLoop for CODESYS](/vi/codesys/overview/) | {{codesys}} | Có, hoặc App Store của EmberCORE | Không | [Cài đặt HotLoop for CODESYS](/vi/codesys/install/) |
| [HotLoop Transmitter](/vi/transmitter/overview/) | 1.3.0 | Không, nó là một thư viện CODESYS | Không, nó là một thư viện CODESYS | [Cài đặt Transmitter](/vi/transmitter/install/) |

HotLoop IoT, Edge, Gateway và Edge Relay ra cùng một thẻ, đồng bộ, nên chung một số phiên bản. Flow, Cascade, HotLoop for CODESYS và Transmitter có số riêng. Các đơn vị Quadlet của IoT, Edge và Gateway cần Podman 5.0 trở lên, còn đơn vị của relay đã được chạy trên Podman 4.9.3. Raspberry Pi OS Bookworm đi kèm bản 4.3, hoàn toàn không có Quadlet, nên một Pi cần Trixie trở lên.

## Cài đặt từ EmberNet App Store

Trên EmberNet, cài đặt chính là App Store. Nó chạy giúp bạn cùng một biểu đồ Helm trên nút bạn chọn, nên không cần thêm biểu đồ, không cần tệp giá trị và không cần dòng lệnh. Chúng tôi đã bấm giờ trên một nút thật: 1 phút 24 giây từ lúc mở App Store đến khi bảng hiện số đọc trực tiếp.

<figure>
<video controls preload="none" playsinline width="1920" height="1080" poster="/embernet-install/poster.webp" aria-label="Cài đặt HotLoop Gateway từ EmberNet App Store, từ lúc bắt đầu đến dữ liệu trực tiếp trong 1 phút 24 giây" style="width:100%;height:auto;aspect-ratio:16/9">
<source src="/embernet-install/install-hotloop-on-embernet.mp4" type="video/mp4" />
<source src="/embernet-install/install-hotloop-on-embernet.webm" type="video/webm" />
Trình duyệt của bạn không phát được video này. <a href="/embernet-install/install-hotloop-on-embernet.mp4">Tải xuống</a>.
</video>
<figcaption>Một lần quay liền mạch, theo thời gian thực. Đồng hồ chạy từ lúc mở App Store đến khi HotLoop đọc được dữ liệu, và phần chờ cài đặt được chiếu nhanh gấp bốn lần.</figcaption>
</figure>

1. Trong EmberCORE, mở **App Store**.

   ![EmberCORE App Store với các bộ lọc Danh mục, Nhà phát hành và Sắp xếp](/embernet-install/hotloop-install-01-app-store.webp)

2. Chọn danh mục **HotLoop**, rồi bấm **Triển khai** ở HotLoop Gateway. Mỗi sản phẩm HotLoop có thẻ riêng trong danh mục này.

   ![App Store lọc theo danh mục HotLoop, hiện các thẻ HotLoop Cascade, Edge, Edge Relay, Flow, Gateway và IoT](/embernet-install/hotloop-install-02-hotloop-apps.webp)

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

Tài liệu EmberNet cũng hướng dẫn cùng cách cài đặt này theo từng trang: [HotLoop Gateway trên EmberNet](https://docs.embernet.ai/docs/app-store/hotloop).

## Trước khi đưa một sản phẩm vào nhà máy thật

- Hãy đọc [cổng ghi](/vi/gateway/write-gate/). Nó giống nhau ở mọi sản phẩm, và đó là lý do không gì điều khiển được một máy mà bạn chưa cho phép.
- Đặt cơ sở dữ liệu trên SSD USB chứ không phải thẻ SD, nếu là Pi. Lịch sử ghi cả ngày, mỗi ngày, và thẻ SD chết chính vì điều đó.
- Sao lưu khóa mật khẩu thiết bị. Nó không nằm trong cơ sở dữ liệu và không nằm trong bản sao lưu, nên nó là một phần dữ liệu của bạn. [Sao lưu](/vi/iot/backup/) giải thích cách làm.
- Sao lưu trước khi nâng một địa điểm lên sản phẩm cao hơn hoặc nâng cấp qua một bản phát hành, và chép nó ra ngoài thiết bị.
