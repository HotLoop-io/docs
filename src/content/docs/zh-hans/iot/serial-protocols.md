---
title: "串口与文本协议设备"
description: "用一个驱动把 AV 接收机、投影机、显示器、矩阵、灯光和泳池设备接入网络。定义由你自己编写、测试和分享。"
---

很多设备通过套接字或串口，用文本行或简单帧通信。这包括 AV 接收机、投影机、显示器、矩阵切换器、灯光处理器，以及泳池和报警控制器。HotLoop 为它们提供同一个驱动 `serialdef`，协议不在驱动里。协议是在 HotLoop 内部编写的一份**定义**。它有一个管帧格式的小 YAML 文件。它有一个可选的沙箱 Lua 脚本，用来表达模板说不了的内容。它有保存前必须通过的测试向量。内置约二十五个系列。任何人都可以编写一个、添加并分享。

## 添加设备

1. 添加一个协议为 `serialdef` 的设备。
2. 地址说明去哪里、怎么连，如下表所示：

| 地址 | 作用 |
|---|---|
| `192.168.1.40` 或 `192.168.1.40:23` | 套接字上的文本协议，未给端口时使用定义里的端口 |
| `tcp://host:4999` | 同样的意思，写得明确；也适用于处于普通套接字模式的串口适配器 |
| `rfc2217://host:4001` | 说 RFC 2217 的网络适配器上的串口。波特率、数据位、校验和停止位会发给适配器，所以定义里的设置能传到线路上 |
| `serial:/dev/ttyUSB0`、`/dev/ttyUSB0`、`COM3` | 本机的串口，例如 USB 适配器 |

3. 选项：`{"definition":"denon-avr-telnet"}`。全部选项如下。`definition` 是 id。`version` 固定版本，留空为最新。`transport`（`type`、`port`、`baud`、`dataBits`、`parity`、`stopBits`）覆盖定义自己的线路设置。`username`、`password` 和 `setId` 交给定义的脚本。脚本把它们读作 `opts.username`、`opts.password` 和 `opts.id`。`staleSeconds` 让比它更旧的状态读为坏。
4. 变量。变量的地址是定义读取的一个**状态**（`power`、`volume`）。或者是定义能发送的一个**动作**。例如 `action:power_on`，以及带固定参数的 `action:output_set?id=3`。除非定义里某个动作声明它 `sets` 该状态，否则状态是只读的。此时写变量会连同所写的值发送那个动作。Browse 列出定义的每个状态和动作。

同一份定义可以不加修改地运行在套接字、网络串口适配器和 USB 串口上。只有地址（和线路设置）变化。线路是通的但设备沉默了，会被判定为断开。当设备在其最慢轮询的三倍时间里没有任何消息，就会这样判定。运行时随后重新连接，对每个驱动都是如此。

Modbus 不是文本协议。HotLoop 的 Modbus 驱动已经支持 Modbus TCP、RTU 和通过 TCP 隧道的 RTU。所以处于 Modbus 模式的适配器（USR-W610、Waveshare 网关、Elfin EW11）就是一台 Modbus 设备。文本驱动用于适配器的原始模式和 RFC 2217 模式。

## 一份定义

```yaml
id: denon-avr-telnet            # lower case; the name a device's options use
version: 1.0.0                  # semver; every save is a new version, never a replacement
label: Denon AVR (telnet or RS-232)
transport: { type: tcp, port: 23, baud: 9600 }     # tcp, rfc2217 or serial; the device can override
framing:
  encoding: ascii               # ascii, utf8 or binary
  terminator: "\r"              # ends a frame, both ways; send_terminator to differ
  idle_timeout_ms: 200          # or end a frame after this much silence
  gap_ms: 50                    # least time between two commands sent
checksum: none                  # none, sum8, neg8, xor8, crc16-modbus, crc16-xmodem, crc32
polling:
  - { command: "PW?", every_s: 30 }
map:
  - action: power_on
    format: "PWON"
  - action: volume_set
    format: "MV{volume:02d}"    # {name:03d}, {name:02x}, {name:.1f}, {name:s}; {{ and }} are braces
    param: volume               # what the one value written to a tag is called in the format
    sets: volume                # writing the tag called volume sends this
  - state: power
    match: "^PW(ON|STANDBY)$"   # a regular expression (Go's syntax)
    value: "$1"                 # default: group 1, or the whole match
tests:
  - { in: "PWON\r", state: { power: "ON" } }
  - { action: power_on, out: "PWON\r" }
```

一份定义能表达的全部内容：

* **transport**：`type`、`port`、`baud`、`data_bits`、`parity`（`none`、`even`、`odd`）、`stop_bits`。
* **framing**：`encoding`、`terminator`、`send_terminator`、`fixed_length`、`idle_timeout_ms`、`max_frame`、`gap_ms` 和 `reply_timeout_ms`。`max_frame` 默认 4096，永不结束的行在这里被截断。`reply_timeout_ms` 默认 2000。脚本里的 `frame()` 可以处理这些无法处理的帧。
* **checksum**：一个名称，或 `{type, encode: raw|hex, lower}`。发送时附在内容后面（终止符之前），接收时先校验再去掉。校验错误的帧会被丢弃并计数，其状态不会被读取。`verify: false` 保留去除，丢掉校验。
* **connect**：每次会话打开时发送的命令。**chat**：`{match, send}` 对，用来应答设备不换行就留下的提示（`login:`），每个会话一次。**keepalive**：只在线路安静时发送的轮询。
* **polling**：`command`（原样文本，会加上校验和终止符）或 `action`（映射中的一个动作）、`every_s`，以及 `reply`。`reply` 是应答必须匹配的表达式。
* **map**：`action` 规则（`format`、`param`、`sets`、`reply`）和 `state` 规则（`match`、`value`、`lookup`）。状态名可以带上匹配找到的内容：`state: "zone${1}_volume"`。每条匹配帧的状态规则都会设置它的状态，所以一帧可以设置多个状态。
* **ref**（用在轮询条目或映射规则上）：厂商文档中给出该命令的位置，形如 `p.<page>: <text>`。它是文档说明，由 AI 构建器填写。
* **discovery**：关于如何找到设备的已知信息（`method`、`name`）；它只描述，连接靠地址。
* **tests**：测试向量。`{in, state}` 向量输入字节（二进制用 `in_hex`）并检查它们给出的状态。`{in, ignored: true}` 向量说明它们不给出任何状态。`{in, dropped: true}` 向量说明该帧被拒绝（校验错误）。`{action, params, out}` 向量检查某个动作发送的字节。
* **script**：Lua，见下。

定义用到而 HotLoop 不认识的键是错误。无法编译的正则表达式也是错误。含有无法填充字段的格式也是错误。它没有的校验也是错误。没有测试向量的定义也是错误。每个问题都会报告，而不只是第一个。

## Lua 部分

用于 YAML 说不了的内容：带长度前缀的头部、对帧的一部分做校验、二进制应答、JSON。脚本是 Lua 5.3，由一个用 Go 写的 Lua 运行，不用 cgo，也没有 C 库。Lua 5.3 具备协议需要的 64 位整数和位运算符。它还有 `string.pack` 和 `string.unpack`。每次调用脚本都会得到一份 CPU 时钟、内存和真实时间的预算。只要任何一项耗尽，VM 立刻停止它，不管它在哪里。这包括一个 `while true do end` 和一个永远不结束的模式匹配。也包括一个翻倍到机器内存耗尽的字符串。错误会说明是哪一项。这一帧会丢失，驱动和其他所有连接保持运行。

脚本只能看到 `base`、`string`、`table`、`math` 和 `utf8`，别的什么都没有。它没有 `io`、`os`、`package`、`debug` 或 `coroutine`。它没有 `load`、`dofile`、`loadfile`、`require` 或 `print`。没有文件、进程、网络，也没有办法加载更多代码。它唯一的出口是 `hl`。它提供 `hl.sum8`、`hl.neg8` 和 `hl.xor8`。它提供 `hl.crc16_modbus`、`hl.crc16_xmodem` 和 `hl.crc32`。每个都返回原始校验字节。它还提供 `hl.md5`、`hl.sha256`、`hl.hex`、`hl.unhex`、`hl.json_decode`、`hl.json_encode` 和 `hl.log`。设备信息以 `opts` 的形式告诉它（`opts.username`、`opts.password`、`opts.id`）。

钩子都是可选的，都是全局函数：

| 钩子 | 调用时机 | 返回 |
|---|---|---|
| `frame(buf)` | 带着到目前为止收到的字节 | `buf` 的多少字节构成一个完整的帧；`0` 表示还需要更多；负数表示丢弃那么多字节 |
| `parse(frame)` | 带着每一帧（校验已检查并去除） | 一张 `state = value` 的表，或什么都不返回 |
| `format(action, params)` | 针对映射条目没有 `format` 的动作 | 要发送的字节，原样（帧格式由脚本负责） |
| `on_connect()` | 会话打开时 | 要发送的字节串列表 |
| `prepare(text)` | 针对即将发出的文本，在其校验和终止符之前 | 要发送的文本：长度前缀、登录令牌 |

每次调用的限制：5,000,000 个时钟、16 MiB 和 250 ms。

## 编辑器和实时控制台

**Build, Serial protocols** 是库。它显示内置的有哪些、这座工厂编写或安装的有哪些、每个与什么通信，以及谁在用。打开一个就可以编辑。定义在输入时就会被检查。每个问题都会显示，每个测试向量都按在驱动里运行的方式执行。**定义必须在测试向量通过后才能保存**。保存总是生成新版本，文件里的版本必须高于最新版本。内置的是只读的；复制一个才能修改。

控制台在编辑器右侧。给它一个地址，它就用草稿连接。它显示每个发送和接收的字节（文本和十六进制）、帧给出的每个状态和每个错误。它发送文本（会加上终止符和校验；也可以选"按输入原样"和十六进制）。它发送带参数的动作。它等待与你给的表达式匹配的应答。也可以连接到已经运行该定义的设备，通过它自己的会话观察和发送。串口，或只允许一个客户端的设备，不能打开两次。控制台会向设备发送字节，所以它是 `protocols.console`，限管理员。

## 分享

定义以**包**的形式流转。`GET /api/protocols/defs/{id}/bundle` 生成文件。`POST /api/protocols/defs/import` 安装一个。包带有签名者的签名。节点信任的签名者列在 `HOTLOOP_PROTOCOL_SIGNERS` 指向的文件中。该文件每行一个 `name base64-ed25519-public-key`。签名校验通过的包以 **signed** 安装，并以与内置定义相同的信任运行。没有签名的包以 **community** 安装。它仍然运行，但在预算减半的沙箱里、没有凭据（`opts` 里只有 `id`）。它带着徽章，直到审阅者为它签名。有签名但不正确的会被拒绝。用户始终可以让一份定义保持私有：保存在这里的定义属于工厂自己。

### App Store 库

EmberNet App Store 发布一份定义的**目录**。它就是 `https://hotloop.io/protocols/index.json`，加上 `bundles/` 下每个定义一个包。商店用 **ML-DSA-87**（FIPS 204）为每个包签名。商店的公钥内置于每个 HotLoop，所以它签过名的内容无需配置即被信任。`HOTLOOP_PROTOCOL_SIGNERS` 中经典的 Ed25519 签名方仍可作为后备。签名的类型由其长度判断。**Build, Serial protocols, App Store library** 列出它。它对每个条目说明是已包含、已安装、有更新还是可获取。管理员点一下即可安装。节点在保存任何内容之前，会用索引核对包的校验和，并核对其签名。它运行与保存时相同的测试向量。`HOTLOOP_PROTOCOL_CATALOGUE` 让节点指向某个镜像。

目录包含随产品提供的每个定义，这样落后的节点能看到商店有什么。它也包含只存在于目录中的定义（仓库里的 `protocols/`，例如 `atlona-matrix`）。随产品提供的 id 是只读的，所以它的更新随下个版本到达。只在目录中的定义会自行更新。`protopublish publish` 写出目录。它运行每个定义的每个测试向量，并拒绝失败的定义。它签名，并检查刚生成的签名。它写出文件，这些文件随商店网站一起发布。

反方向的分享是这样的：对任何定义点 **Bundle** 会写出文件。商店的审核就是签名这一步。审核通过的定义会和其余的一样进入目录。

### AI 定义构建器

**Build, Serial protocols, Draft with AI**：选择厂商的协议文档并说明它用于什么。它可以是 PDF 或文本文件。节点读取最像命令参考的那些页面。它向模型索要定义和测试向量。它让草稿通过与人工草稿相同的检查。草稿能解析、自洽，每个向量都通过。以文档为准。草稿中的每条命令、查询和轮询条目都要引用其来源页码，形如 `ref: "p.8: MV80"`。任何定义都可以带这个键，它不改变驱动的任何行为。草稿会与给模型的文本核对。没有引用的命令会带着被点名的命令退回给模型。引用了未展示给模型的页面的命令也一样。该页面上不存在的引用文字也一样。其自身文字不在该页面上的命令也一样。文档所否定的终止符也会退回。例如命令以 CR 结尾、全文没有换行，以及 CR LF 终止符。任何一项检查未通过的草稿，会带着失败的内容最多三次退回给模型。在编辑器中打开的是最后一份草稿，如果仍有问题会一并显示。它是一个属于人的起点。保存前请在实时控制台中对设备试用。模型来自三项设置。它们是 `HOTLOOP_AI_KEY`（或 `HOTLOOP_AI_KEY_FILE`）、`HOTLOOP_AI_BASE_URL` 和 `HOTLOOP_AI_MODEL`。基础 URL 可以是任何兼容 OpenAI 的 API，默认为 DeepInfra 的。文档只会发送给该服务，并且仅在有人请求草稿时。

## 内置内容

每份定义都带有必须通过的测试向量。盒子里有约二十五个系列：

| 系列 | 通信方式 |
|---|---|
| Denon AVR (`denon-avr-telnet`) | ASCII, CR, TCP 23 |
| Marantz AVR (`marantz-avr-telnet`) | 与 Denon 相同的命令集 |
| Onkyo, Integra, Pioneer (`onkyo-eiscp`) | eISCP、TCP 60128、16 字节头部、一个简短脚本 |
| Yamaha YNCA (`yamaha-ynca`) | `@SUBUNIT:FUNCTION=VALUE`, CRLF, TCP 50000 |
| PJLink (`pjlink`) | ASCII、TCP 4352、带 md5 密码握手 |
| Epson ESC/VP21 (`epson-escvp21`) | ASCII, CR, RS-232 |
| Sony ADCP (`sony-adcp-projector`) | ASCII, TCP 53595 |
| BenQ (`benq-projector-rs232`) | `\r*pow=on#\r` |
| Sony Bravia (`sony-bravia-simple-ip`) | Simple IP、24 字节行、TCP 20060 |
| LG 商用 (`lg-commercial-display`) | `ka 00 01`，应答以 `x` 结尾 |
| Samsung MDC (`samsung-mdc`) | 二进制、0xAA、一个和、一个脚本 |
| Lutron Integration (`lutron-integration`) | `#OUTPUT,3,1,75`、telnet 登录 |
| Global Cache iTach (`globalcache-itach`) | ASCII, TCP 4998 |
| Russound RIO (`russound-rio`) | `GET`/`SET`/`WATCH`, TCP 9621 |
| Nuvo Grand Concerto (`nuvo-grand-concerto`) | `*Z1VOL33`, `#Z1,ON,SRC4,VOL60`, 57600 |
| Pentair IntelliCenter (`pentair-intellicenter`) | 按换行分隔的 JSON、TCP 6681、一个脚本 |
| Jandy AquaLink RS (`jandy-aqualink-rs`) | RS Serial Adapter 上的 `#POOLTMP ?` 和 `!00 POOLTMP = 75 F` |
| CoolMasterNet (`coolmasternet`) | `ls2`, `on L1.100` |
| Elk M1 (`elk-m1`) | `06as0066`、一个长度和一个两位校验、一个脚本 |
| DSC IT-100 (`dsc-it100`) | 三位命令、一个两位校验 |
| Extron SIS (`extron-sis`) | `2!`, `In2 All` |
| Kramer Protocol 3000 (`kramer-protocol-3000`) | `#ROUTE 1,1,2`, `~01@ROUTE 1,1,2 OK` |
| Victron VE.Direct (`victron-vedirect`) | 文本模式、每行一个字段 |
| Anthem MRX (`anthem-mrx`) | `Z1POW1;` |
| Rotel (`rotel-ascii`) | `power_on!`, `power=on$` |

任何其他使用文本或简单帧通信的设备，都是你在编辑器里对着设备编写的一份定义。传输层已经对别人编写的软件运行过：参见[文本与串口协议](/zh-hans/iot/protocols/)。

## 查找适配器并共享其线路

**发现它。** 在某个网络上开启主动探测后（见[网络发现](/zh-hans/iot/network-discovery/)），HotLoop 会发出串口服务器自己的搜索。设置项是 `HOTLOOP_NETDISC_PROBE_NETWORKS`。搜索通过 UDP 发到该网络广播地址的 48899 端口。应答的设备会成为 Discovered 屏幕上的一个发现项。其一是 USR IoT USR-W610（关键字 `www.usr.cn`，出自其手册）。另一类是 Elfin 系列所用的 Hi-Flying 模块（`HF-A11ASSISTHREAD`）。HotLoop 从不扫描，也从不去询问没有指定给它的网络。发现项只是一个建议。HotLoop 无法知道适配器的串口线上接的是什么，所以接受它并不会创建设备。卡片会提示用协议 `serialdef`、适配器的地址和设备的定义来添加设备。没有任何东西会在路由器上开端口。节点从局域网内部拨到适配器，适配器的流量也留在那里。

**共享线路。** 串口服务器的 TCP 端口和串口一次只接受一个程序，而 HotLoop 就是那个程序。在设备选项里设置 `"virtualTty": "/run/hotloop/tty/avr"`。HotLoop 会在该路径创建一个串口设备。它是指向伪终端的链接，仅限 Linux。节点上的其他程序可以像打开 `/dev/ttyUSB0` 一样打开它。设备在线路上说的话，除了 HotLoop 之外也会到达它们。它们写入的内容则从同一条线路发出。这条线路是共享的，不归任何一方独占。向它写入的程序会在 HotLoop 轮询的过程中与设备对话。它也能听到 HotLoop 的应答。每次 HotLoop 重新连接，设备都会在同一路径上重新创建，设备关闭时则被移除。不是这种链接的路径绝不会被替换。在容器下，请给另一个程序挂载同一个目录。
