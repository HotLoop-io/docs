---
title: "Plugin không cần npm"
description: "Plugin là một mô-đun WebAssembly đã ký, có trần bộ nhớ, thời gian chờ và bộ mô tả, và nó không có quyền truy cập máy chủ trừ khi bạn cấp."
---

Một node cộng đồng của Node-RED là một gói npm. Nó cần Node.js trên thiết bị và, sau khi cài, chạy bên trong chính tiến trình của runtime với mọi thứ tiến trình đó chạm tới được. Flow chạy một loại plugin khác. Plugin là một module WebAssembly trong sandbox với giới hạn bộ nhớ và thời gian chờ. Nó đi kèm một descriptor để trình chỉnh sửa vẽ hộp thoại, và nó được ký. Nó chỉ có quyền truy cập host khi nó yêu cầu và bạn cấp.

Với bạn, điều đó có nghĩa là ba việc. Bạn đọc toàn bộ hợp đồng của một plugin trong một tệp JSON duy nhất trước khi nó chạy. Thiết bị từ chối mọi thứ không được ký bởi khóa bạn đã chọn. Điều tệ nhất mà một plugin lỗi làm được là khiến chính các message của nó thất bại.

## Plugin là gì

Một thư mục dưới `<data.dir>/plugins/` (hoặc `plugins.dir`), đặt tên theo plugin, có ba tệp:

```
plugins/
  moving-average/
    plugin.wasm     the module
    plugin.json     the descriptor: name, dialog, capabilities, limits
    plugin.sig      an ed25519 signature over both
```

Mỗi plugin trở thành một loại nút, `wasm-<name>`, trong mục Function của bảng nút. Plugin được đọc khi Flow khởi động, nên thêm hay thay đổi một plugin là phải khởi động lại. Không có gì được đọc vào lúc xử lý thông điệp.

### Mô-đun

ABI là ABI trong [README](/vi/flow/sandboxes/). `hotloop_flow_process` và `hotloop_flow_alloc` là bắt buộc, `hotloop_flow_free` là tùy chọn, và mọi thứ đi qua dưới dạng JSON. Một guest nhận `{"msg": {...}, "config": {...}}` và trả về `{"send": [[msgs for output 0], [msgs for output 1]], "status": {...}, "error": "...", "logs": [...]}`. Guest không nhận thuộc tính message nào không phải JSON thuần, như handle phản hồi mà node HTTP In đính kèm hay một buffer nhị phân. Node giữ nó và gắn lại vào mọi message mà guest gửi đi, trừ khi chính guest đã đặt thuộc tính đó. Vì vậy một plugin có thể nằm giữa HTTP In và HTTP Response. `config` là những gì hộp thoại của node chứa. Một `error` làm message thất bại sang node Catch, và những gì đã gửi trước đó vẫn được gửi.

Module có thể import WASI và, nếu đã khai báo khả năng context, hai hàm context bên dưới. Mọi thứ khác nó import đều bị từ chối khi plugin được nạp, và lời từ chối nêu tên phần import đó.

### Bộ mô tả

`plugin.json` được đọc nghiêm ngặt. Trường mà Flow không biết sẽ bị từ chối, nên một `"capabilites"` viết sai chính tả sẽ bị phát hiện và không bao giờ trở thành một plugin lặng lẽ chẳng yêu cầu gì.

| Trường | <span class="sr-only">Chi tiết</span> |
|---|---|
| `format` | `1`. Bắt buộc. |
| `name` | Chữ thường, chữ số và dấu gạch ngang, tối đa 40, bắt đầu bằng chữ cái. Phải khớp với tên thư mục, vì đó là cái `plugins.grants` và tệp luồng dùng. |
| `version` | Bắt buộc. Hiển thị trong phần trợ giúp của nút và trong `GET /plugins`. |
| `label`, `description`, `help` | Nhãn trên bảng nút, một dòng, và Markdown cho thanh bên thông tin. |
| `inputs`, `outputs` | Đầu vào phải là 1. Đầu ra từ 0 đến 16, mặc định 1. |
| `props` | Hộp thoại. Cùng các khai báo thuộc tính mà các nút tích hợp dùng, với các loại `string`, `text`, `number`, `bool`, `select`, `json` và `list`. Thông tin xác thực, tham chiếu tới nút cấu hình và các loại trình soạn mã bị từ chối: plugin không có việc gì với chúng. |
| `capabilities` | Quyền truy cập máy chủ mà nó yêu cầu. |
| `limits` | `memoryMiB` và `timeoutMs` mà nó muốn theo mặc định. |

Trình chỉnh sửa vẽ hộp thoại từ `props` mà không có mã nào của plugin trong trình duyệt. Mỗi nút plugin còn có thêm trường tên, giới hạn bộ nhớ và thời gian chờ. Ba tên đó được dành riêng.

## Giới hạn, và một cái bẫy trông thế nào

Mỗi node plugin có giới hạn bộ nhớ và thời gian chờ riêng. Descriptor của plugin đặt giá trị mặc định, 16 MiB và một giây khi nó không nói gì. Node có thể đổi chúng trong hộp thoại của mình. `plugins.maxMemoryMiB` (64) và `plugins.maxTimeout` (5s) là mức tối đa mà thiết bị cho phép. Node nào xin nhiều hơn mức thiết bị cho phép sẽ làm lần triển khai thất bại và nói rõ cài đặt nào cần tăng.

Guest tăng vượt giới hạn sẽ bị trap. Guest vẫn đang chạy khi hết thời gian chờ sẽ bị dừng. Dù thế nào, message cũng đi tới node Catch gần nhất. Instance bị bỏ đi để message kế tiếp bắt đầu sạch, và không node nào khác bị động đến. Những gì node Catch thấy trong `msg.error.message`:

```
plugin hog: wasm guest exceeded its memory limit (calling hotloop_flow_process): wasm error: out of bounds memory access
plugin spin: wasm guest timed out while calling hotloop_flow_process
```

Giới hạn được giữ trước. Một node có giới hạn 64 MiB tính 64 MiB của heap Go suốt thời gian instance còn tồn tại, dù guest có đụng tới hay không. Mở rộng buffer bằng cách sao chép sẽ khiến host giữ tạm thời gấp nhiều lần giới hạn. Bài kiểm thử chứng minh điều này đo tổng số một lời gọi đã cấp phát (256 MiB cho giới hạn 256 MiB). Nó cũng kiểm tra heap quay về mức ban đầu sau trap. Vì vậy hãy đặt giới hạn đúng bằng những gì plugin cần, đừng đặt bằng con số lớn nhất bạn gõ được.

## Capability

Không có khả năng thì không có quyền truy cập. Mỗi khả năng được nối vào khi descriptor yêu cầu và `plugins.grants` cấp cho plugin đó theo tên.

| Capability | Nó cho gì | Khi không có |
|---|---|---|
| `clock` | Đồng hồ thật, treo tường và đơn điệu. | Guest thấy một đồng hồ thay thế bắt đầu từ 2022-01-01 và không liên quan gì tới đồng hồ của nhà máy. |
| `random` | Các byte ngẫu nhiên của hệ điều hành. | Cùng một chuỗi cố định mỗi lần. |
| `context.flow` | Đọc và ghi ngữ cảnh luồng của chính luồng chứa nút. | Các hàm ngữ cảnh không tồn tại đối với nó. |
| `context.global` | Đọc và ghi ngữ cảnh toàn cục. | Như trên. |

```yaml
plugins:
  trustedKeys: ["ed25519:..."]
  grants:
    stamp: [clock]
    remember: [context.flow]
```

Yêu cầu một thứ chưa được cấp không làm thất bại ở thời điểm xử lý message, mà làm thất bại lần triển khai. Flow bị từ chối với mã 422 trước khi ghi bất cứ thứ gì, các flow đang chạy không hề hay biết, và thông báo nêu tên node cùng dòng cần thêm:

```
the deploy was refused because of its plugins: node stamp (n1) is a wasm-stamp: the plugin asks for host access the operator has not granted: clock. Add it to plugins.grants.stamp, or remove the capability from the plugin
```

Hoàn tác là một lần triển khai, nên hoàn tác về các flow dùng một plugin mà quyền đã bị thu hồi từ đó cũng bị từ chối theo cách tương tự. Plugin đã cài nhưng chưa được cấp quyền vẫn hiện trong bảng công cụ, với các khả năng của nó trong phần trợ giúp.

### Các hàm ngữ cảnh

Guest khai báo khả năng context có thể import những hàm này từ module `hotloop_flow`. Giá trị đi qua dưới dạng JSON.

```
context_get(scope i32, keyPtr i32, keyLen i32, outPtr i32, outCap i32) -> i32
context_set(scope i32, keyPtr i32, keyLen i32, valPtr i32, valLen i32) -> i32
```

Phạm vi là `0` cho flow và `1` cho global. `context_get` trả về độ dài của JSON và ghi nó khi vừa trong `outCap`. Guest nhận về nhiều hơn mức nó đề nghị sẽ thử lại với buffer lớn hơn. Khóa không tồn tại cho `-1`, và `-2` nghĩa là bị từ chối. Bị từ chối bao gồm phạm vi chưa được cấp, khóa hoặc JSON sai, và kho lưu trữ đã nói không. Guest không thể đọc một phạm vi chưa được cấp bằng cách thử.

## Ký, và tin tưởng một nhà phát hành

Một plugin được ký bằng khóa ed25519. Chữ ký bao gồm cả hai tệp, không chỉ module, vì descriptor là nơi plugin yêu cầu quyền truy cập. Nếu chỉ ký module, bất kỳ ai có quyền ghi vào thư mục đều có thể thêm một khả năng vào plugin đã ký. Thông điệp được ký là:

```
hotloop-flow-plugin-v1
module sha256 <hex of plugin.wasm>
descriptor sha256 <hex of plugin.json>
```

Không có gì được tra cứu khi nạp plugin: không mạng, không nhật ký minh bạch, không chuỗi chứng chỉ. Việc kiểm tra gồm chữ ký, khóa mà nó nêu và danh sách khóa của bạn. Đây là lựa chọn có chủ ý cho một thiết bị trên mạng nhà máy có thể không có đường ra. Nó cũng có nghĩa là không có dịch vụ thu hồi, nên thu hồi một khóa là gỡ nó khỏi `plugins.trustedKeys` rồi khởi động lại.

### Với tư cách nhà phát hành

```bash
hotloop-flow plugin keygen -out acme            # acme.key (private) and acme.pub
hotloop-flow plugin sign -key acme.key plugins/moving-average
hotloop-flow plugin verify -trust acme.pub plugins/moving-average
```

`keygen` ghi một khóa riêng PKCS #8 và một khóa công khai PKIX dưới dạng PEM, cùng loại tệp mà `openssl genpkey -algorithm ed25519` và `openssl pkey -pubout` tạo ra. Nó từ chối ghi đè cả hai, và in ra id khóa cùng dạng một dòng của khóa công khai. Hãy để khóa riêng ngoài git. Không có khóa nào được commit.

### Với tư cách người vận hành

Trên Helm chart, đó là `plugins.trustedKeys`, `plugins.grants` và `plugins.volume`, trong [Triển khai Flow](/vi/flow/deploying/).

Bạn tin một nhà xuất bản bằng cách đặt khóa công khai của họ vào `plugins.trustedKeys`, hoặc vào `HOTLOOP_FLOW_PLUGIN_TRUSTED_KEYS`, phân tách bằng dấu phẩy. Mỗi mục là dòng `ed25519:<base64>`, một khóa công khai PEM, hoặc đường dẫn của tệp chứa một khóa. Đường dẫn là cách một Secret hay ConfigMap được gắn vào đi vào:

```yaml
plugins:
  trustedKeys:
    - ed25519:/iYdLE7lAGb2YFglPYjhoPItgdiQ9xEPVMqQNrD8Hqg=
    - /etc/hotloop-flow/keys/acme.pub
```

Không có khóa tin cậy thì mọi plugin đều bị từ chối. Khóa không phân tích được là lỗi khởi động. Sự tin cậy tính theo khóa chứ không theo plugin, nên tin một nhà xuất bản là tin mọi thứ họ ký. Những gì plugin sau đó được dùng là một quyết định riêng, đưa ra theo tên trong `plugins.grants`.

## Khi nó từ chối

Plugin không nạp được sẽ được ghi log lúc khởi động và liệt kê cùng lý do trong `GET /plugins`. Nó vắng mặt trong bảng công cụ, và được nêu tên trong lời từ chối khi một flow dùng nó được triển khai. Một plugin hỏng không bao giờ ngăn phần còn lại của Flow khởi động. `hotloop-flow plugin verify` chạy cùng các bước kiểm tra, nên nhà xuất bản thấy đúng những gì một người vận hành sẽ thấy.

| Cái gì sai | Nó nói gì |
|---|---|
| Không có `plugin.sig` | `unsigned: plugin.sig is missing` |
| Mô-đun hoặc bộ mô tả bị sửa sau khi ký | `signature does not match: plugin.wasm or plugin.json was changed after it was signed with key <id>, or the signature is damaged` |
| Được ký bằng khóa bạn không tin | `signing key is not trusted: it was signed with key <id>, which is not in plugins.trustedKeys` |
| Hoàn toàn không có khóa nào được cấu hình | `signing key is not trusted: no trusted keys are configured, so no plugin can load (plugins.trustedKeys)` |
| Tệp chữ ký bị hỏng | `signature file is malformed: ...` |
| Bộ mô tả có trường lạ, loại sai hoặc capability sai | `plugin.json is not valid: ...` nêu tên trường |
| Mô-đun import thứ mà máy chủ không cung cấp | `the module is not usable: guest imports env.reach_out, which the host does not provide` |
| Mô-đun dùng các hàm ngữ cảnh mà không khai báo capability | `the module is not usable: guest imports hotloop_flow.context_set but was not given a context capability` |
| Tên thư mục và `name` khác nhau | `the directory is called "x" and plugin.json says the plugin is "y"; they have to match` |

Chữ ký được kiểm tra trước khi phân tích descriptor và trước khi biên dịch module, nên mã chưa ký không bao giờ được biên dịch.

## Hai ví dụ

* `moving-average` là Rust. Nó lấy trung bình một số đo trên N thông điệp gần nhất và giữ cửa sổ của nó trong bộ nhớ riêng. Nó không yêu cầu gì. `cargo build --locked --release --target wasm32-wasip1`, rồi `plugin.wasm` là `moving_average.wasm` mà nó build ra.
* `stamp` là TinyGo. Nó thêm giờ vào mỗi thông điệp, nên yêu cầu `clock`. Nó được build bằng container riêng của TinyGo, dùng Podman: `podman run --rm -v "$PWD/stamp:/src:ro" -v "$PWD/out:/out" -w /src docker.io/tinygo/tinygo:0.43.0 tinygo build -target=wasip1 -buildmode=c-shared -o /out/plugin.wasm .`

Nó sửa trái phép một tệp và kiểm tra rằng tệp đó bị từ chối, và nó thất bại nếu các bài kiểm thử nạp chúng bị bỏ qua.

Flow là nhà của Go. Host, việc ký, CLI và mọi bài kiểm thử đều là Go, và ví dụ TinyGo cũng là Go. Ví dụ Rust có mặt vì một định dạng plugin chỉ chạy được cho một ngôn ngữ thì không phải là định dạng plugin. Rust cũng là ngôn ngữ mà một thư viện xử lý tín hiệu thường đã được viết sẵn. Đó là lý do bằng văn bản cho ví dụ duy nhất không phải Go. Các crate nó dùng để build là `serde` và `serde_json`, cả hai đều có giấy phép cho phép rộng rãi. Chúng được biên dịch vào module ví dụ chứ không vào Flow.

## Plugin trong thực tế

* Plugin đã được chạy trên phần cứng thật (2026-11-17).
* Trên Kubernetes, các tệp plugin đến qua `plugins.volume`, bất kỳ nguồn volume nào. ConfigMap chứa được plugin tối đa 1 MiB, nên một plugin cỡ ví dụ TinyGo cần một claim.
* Plugin không có khả năng mạng: nó không thể gửi yêu cầu.
* Các bài kiểm thử Flow chạy plugin thật, trong cùng tiến trình con với mọi nút khác. Các capability của plugin giống như những gì việc triển khai sẽ cấp cho nó.
* `hotloop-flow test` chạy bằng tay từ shell không nạp plugin. Cổng triển khai và các lần chạy kiểm thử của trình chỉnh sửa thì có.
