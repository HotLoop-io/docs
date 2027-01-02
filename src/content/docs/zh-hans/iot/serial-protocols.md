---
title: "串口与文本协议设备"
description: "用一个驱动把 AV 接收机、投影机、显示器、矩阵、灯光和泳池设备接入网络。定义由你自己编写、测试和分享。"
---

每台 AV 接收机、投影仪和泳池控制器，说的都是自己的文本协议，所以一个品牌一个驱动，永远没有尽头。HotLoop 只有一个驱动覆盖它们全部，叫 `serialdef`，而协议存在于驱动之外。它是写在 HotLoop 里的一份**定义**。一个小小的 YAML 文件保存成帧方式，一个可选的沙箱 Lua 脚本保存模板说不清的部分。定义保存之前，测试向量必须通过。随附约二十五个系列，任何人都可以编写、添加并分享。

这个驱动覆盖通过套接字或串口、以文本行或简单帧通信的设备，包括 AV 接收机、投影仪、显示器、矩阵切换器、灯光处理器，以及泳池和报警控制器。

## 四步让一台文本协议设备上线

1. 添加一个协议为 `serialdef` 的设备。
2. 地址说明去哪里、怎么连，如下表所示：

| 地址 | 作用 |
|---|---|
| `192.168.1.40` 或 `192.168.1.40:23` | 套接字上的文本协议，未给端口时使用定义里的端口 |
| `tcp://host:4999` | 同样的意思，写得明确；也适用于处于普通套接字模式的串口适配器 |
| `rfc2217://host:4001` | 说 RFC 2217 的网络适配器上的串口。波特率、数据位、校验和停止位会发给适配器，所以定义里的设置能传到线路上 |
| `serial:/dev/ttyUSB0`、`/dev/ttyUSB0`、`COM3` | 本机的串口，例如 USB 适配器 |

3. 选择选项，例如 `{"definition":"denon-avr-telnet"}`。下面是第 3 步的全部选项。

* `definition` 是 id。
* `version` 固定一个版本，留空表示最新。
* `transport`（`type`、`port`、`baud`、`dataBits`、`parity`、`stopBits`）覆盖定义自己的线路设置。
* `username`、`password` 和 `setId` 交给定义的脚本，脚本以 `opts.username`、`opts.password` 和 `opts.id` 读取它们。
* `staleSeconds` 让比它更旧的状态读为坏值。

4. 添加变量。变量的地址是定义所读取的一个**状态**（`power`、`volume`）。它也可以是定义所发送的一个**动作**，例如 `action:power_on`，以及带固定参数的 `action:output_set?id=3`。除非定义里的某个动作声明它 `sets` 这个状态，否则状态是只读的。声明之后，写入这个变量，就会带着写入的值发送那个动作。Browse 列出定义的每一个状态和动作。

同一份定义，在套接字、网络串口适配器和 USB 串口上都原样运行，变化的只有地址和线路设置。设备可能在线路保持连通时变得沉默。设备在它最慢轮询的三倍时间里什么都没说，HotLoop 就认为线路已断开，随后运行时像对待每个驱动一样，重新连接。

Modbus 不是文本协议。HotLoop 的 Modbus 驱动已经支持 Modbus TCP、RTU，以及经 TCP 隧道传输的 RTU。所以处于 Modbus 模式的适配器（USR-W610、Waveshare 网关、Elfin EW11）就是 Modbus 设备。适配器的 raw 模式和 RFC 2217 模式，请使用文本驱动。

## 定义是一个自带证明的 YAML 文件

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

* **transport**：`type`、`port`、`baud`、`data_bits`、`parity`（`none`、`even`、`odd`）和 `stop_bits`。
* **framing**：`encoding`、`terminator`、`send_terminator`、`fixed_length`、`idle_timeout_ms`、`max_frame`、`gap_ms` 和 `reply_timeout_ms`。`max_frame` 默认是 4096，一直没有结束的行会在那里被截断。`reply_timeout_ms` 默认是 2000，这些键表达不了的成帧方式，由脚本的 `frame()` 处理。
* **checksum**：一个名称，或者 `{type, encode: raw|hex, lower}`。校验值追加在发送内容之后、终止符之前。对于接收到的内容，会被检查并去掉。校验错误的帧会被丢弃并计数，它的状态不会被读取。`verify: false` 保留去除，放弃检查。
* **connect**：每次会话打开时发送的命令。
* **chat**：`{match, send}` 对，用来回答设备不结束行就留下的提示（`login:`），每个会话一次。
* **keepalive**：只在安静的线路上发送的轮询。
* **polling**：`command`（原样文本，会加上校验和终止符）或 `action`（映射中的一个动作）、`every_s`，以及 `reply`。`reply` 是应答必须匹配的表达式。
* **map**：`action` 规则（`format`、`param`、`sets`、`reply`）和 `state` 规则（`match`、`value`、`lookup`）。状态名里带着匹配所找到的内容，例如 `state: "zone${1}_volume"`。每条匹配帧的 state 规则都会设定它的状态，所以一个帧可以设定好几个状态。
* **ref**（用在轮询条目或映射规则上）：厂商文档中给出该命令的位置，形如 `p.<page>: <text>`。它是文档说明，由 AI 构建器填写。
* **discovery**：关于如何找到设备已知的信息（`method`、`name`）。它描述设备，而连接靠的是地址。
* **tests**：测试向量。`{in, state}` 向量输入字节（二进制用 `in_hex`）并检查它们给出的状态。`{in, ignored: true}` 向量说明它们不给出任何状态。`{in, dropped: true}` 向量说明该帧被拒绝（校验错误）。`{action, params, out}` 向量检查某个动作发送的字节。
* **script**：Lua，见下。

HotLoop 会一次报告全部问题，而不只是第一个。以下都是错误：

* 未知的键。
* 无法编译的正则表达式。
* 含有无法填充的字段的格式。
* HotLoop 没有的校验方式。
* 没有测试向量的定义。

## 为 YAML 说不清的部分添加 Lua 脚本

带长度前缀的头部、对帧的一部分做校验、二进制应答和 JSON，都需要脚本。脚本是 Lua 5.3，由用 Go 写成的 Lua 运行，没有 cgo，也没有 C 库。Lua 5.3 具备协议所需要的东西：64 位整数和位运算符，也有 `string.pack` 和 `string.unpack`。

每一次对脚本的调用，都有 CPU 时钟周期、内存和挂钟时间的预算。只要有一项用完，不论脚本在哪里，虚拟机都会立刻把它停下。这能拦住 `while true do end`、没完没了的模式匹配，以及被翻倍到设备内存耗尽的字符串。错误会说明是哪一项。这一帧丢失，而驱动和其他所有连接都保持运行。

脚本只能看到 `base`、`string`、`table`、`math` 和 `utf8`，别无其他。它没有 `io`、`os`、`package`、`debug` 或 `coroutine`，也没有 `load`、`dofile`、`loadfile`、`require` 或 `print`。它没有文件、没有进程、没有网络，也无法加载更多代码。它唯一的出口是 `hl`，提供 `hl.sum8`、`hl.neg8` 和 `hl.xor8`，还提供 `hl.crc16_modbus`、`hl.crc16_xmodem` 和 `hl.crc32`，每一个都返回原始校验字节。它还提供 `hl.md5`、`hl.sha256`、`hl.hex`、`hl.unhex`、`hl.json_decode`、`hl.json_encode` 和 `hl.log`。设备以 `opts`（`opts.username`、`opts.password`、`opts.id`）的形式交给脚本。

这些钩子都是可选的，而且都是全局函数：

| 钩子 | 调用时机 | 返回 |
|---|---|---|
| `frame(buf)` | 带着到目前为止收到的字节 | `buf` 的多少字节构成一个完整的帧；`0` 表示还需要更多；负数表示丢弃那么多字节 |
| `parse(frame)` | 带着每一帧（校验已检查并去除） | 一张 `state = value` 的表，或什么都不返回 |
| `format(action, params)` | 针对映射条目没有 `format` 的动作 | 要发送的字节，原样（帧格式由脚本负责） |
| `on_connect()` | 会话打开时 | 要发送的字节串列表 |
| `prepare(text)` | 针对即将发出的文本，在其校验和终止符之前 | 要发送的文本：长度前缀、登录令牌 |

每次调用的限制：5,000,000 个时钟、16 MiB 和 250 ms。

## 编写定义，并观察它在真实设备上运行

**Build, Serial protocols** 是库。它显示随附了什么、这个工厂编写或安装了什么、每一个支持什么，以及谁在使用它。打开一份就可以编辑。定义在您输入时就会被检查，每个问题都会显示，每个测试向量都像在驱动里运行那样运行。**定义必须在它的测试向量通过之后才能保存**。保存总是产生一个新版本，文件里的版本必须比最新的更高。随附的定义是只读的，所以要修改请先复制一份。

控制台在编辑器的右侧。给它一个地址，它就用草稿去连接。它显示发送和接收的每一个字节（文本和十六进制）、帧给出的每一个状态，以及每一个错误。它可以发送文本，自动加上终止符和校验值，也可以原样发送，或者以十六进制发送。它可以带着参数发送一个动作。它会等待与您给出的表达式匹配的应答。您还可以附着到一台已经在运行这份定义的设备上，通过它自己的会话来观察和发送。串口，或者只允许一个客户端的设备，不能被打开两次。控制台会向设备发送字节，所以它是 `protocols.console`，属于 admin。

## 以签名包的形式分享定义

定义以**包**的形式流转，包带有签名者的签名。`GET /api/protocols/defs/{id}/bundle` 生成文件，`POST /api/protocols/defs/import` 负责安装。节点所信任的签名者，在 `HOTLOOP_PROTOCOL_SIGNERS` 所指的文件里，每行一个 `name base64-ed25519-public-key`。

签名检查通过的包会作为**已签名**安装，以与随附定义相同的信任运行。没有签名的包作为**社区**安装。它仍然运行，但在预算减半、没有凭据的沙箱里（`opts` 里只有 `id`）。在审核人签名之前，它一直带着这个徽标。存在但错误的签名会被拒绝。用户始终可以让定义保持私有，因为在这里保存的定义就是工厂自己的。

### 从 App Store 库安装已审核的定义

EmberNET App Store 发布定义的**目录**。索引是 `https://hotloop.io/protocols/index.json`，每份定义在 `bundles/` 下有一个包。商店用 **ML-DSA-87**（FIPS 204）给每一个签名。商店的公钥内置在每个 HotLoop 里，所以它所签的东西无需任何设置就被信任。`HOTLOOP_PROTOCOL_SIGNERS` 里的传统 Ed25519 签名者，仍然可以作为后备使用。签名的类型由它的长度来判断。

**Build, Serial protocols, App Store library** 列出目录。它对每一项说明是已包含、已安装、有更新，还是可获取。admin 点一下就能安装。在存储任何东西之前，节点会把包的校验值与索引核对，并检查它的签名。它会运行与保存时相同的测试向量。`HOTLOOP_PROTOCOL_CATALOGUE` 可以让节点指向一个镜像。

目录包含每一份随附的定义，所以落后的节点也能看到商店里有什么。它还包含只存在于目录里的定义（仓库里的 `protocols/`，例如 `atlona-matrix`）。随附的 id 是只读的，所以它的更新随下一个版本到来。只在目录里的定义会自行更新。

`protopublish publish` 负责写出目录。它运行每份定义的每个测试向量，拒绝任何失败的定义。它签名，检查刚生成的签名，然后写出文件，这些文件随商店的网站一起发布。

分享也可以反向进行。任何定义上的 **Bundle** 都会写出文件。商店的审核就是签名这一步，所以经过审核的定义，和其他的一样进入目录。

### 根据厂商的协议文档起草定义

在 **Build, Serial protocols** 里，选择 **Draft with AI**，说明这份定义是做什么用的。选择厂商的协议文档，PDF 或文本文件都可以。节点会读取最像命令参考的那些页面，向模型索取一份定义和测试向量，然后让这份草稿接受与人写的草稿相同的检查：它能解析、前后一致，而且每个向量都通过。

以文档为准。草稿里的每条命令、查询和轮询条目，都要引用它来自的页面，例如 `ref: "p.8: MV80"`。任何定义都可以带这个键，它不会改变驱动所做的任何事。草稿会对照交给模型的文本来检查。只要符合以下任何一条，它就会带着那条命令的名字被送回模型：

* 命令没有引用。
* 命令引用了模型没有看到过的页面。
* 引用的文字不在那一页上。
* 命令本身的文字不在那一页上。
* 终止符与文档矛盾。例如命令以 CR 结尾，全文没有任何换行，而终止符却是 CR LF。

任何一项检查没通过的草稿，会带着失败的内容送回模型，最多三次。编辑器里打开的是最后一份草稿，如果仍有问题，也会一并显示。它是一个由人接手的起点。保存之前，请在实时控制台里对着设备试一试。

三项设置决定使用哪个模型：

* `HOTLOOP_AI_KEY`（或 `HOTLOOP_AI_KEY_FILE`）是密钥。
* `HOTLOOP_AI_BASE_URL` 是任何兼容 OpenAI 的 API，默认是 DeepInfra 的。
* `HOTLOOP_AI_MODEL` 是模型。文档会发送给那项服务，而且只在有人要求起草时才发送。

## 从约二十五个带测试向量的系列之一开始

每份定义都带有必须通过的测试向量。盒子里有约二十五个系列：

| 系列 | 通信方式 |
|---|---|
| Denon AVR (`denon-avr-telnet`) | ASCII、CR、TCP 23，带有 `PW`、`MV` 及其半步、`MU`、`SI`、`ZM` 和 `MS` |
| Marantz AVR (`marantz-avr-telnet`) | 与 Denon 相同的命令集 |
| Onkyo, Integra, Pioneer (`onkyo-eiscp`) | eISCP、TCP 60128、16 字节头部、一个简短脚本 |
| Yamaha YNCA (`yamaha-ynca`) | `@SUBUNIT:FUNCTION=VALUE`, CRLF, TCP 50000 |
| PJLink (`pjlink`) | ASCII、TCP 4352，带有 md5 密码握手、`POWR`、`AVMT` 和 `ERRA` 错误应答 |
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

**找到它。**为某个网络打开主动探测，HotLoop 就会发送串口服务器自己的搜索。设置是 `HOTLOOP_NETDISC_PROBE_NETWORKS`，[网络发现](/zh-hans/iot/network-discovery/)有说明。搜索以 UDP 发往该网络的广播地址的 48899 端口。应答的东西会成为 Discovered 界面上的一个发现。一个是 USR IoT 的 USR-W610（关键字 `www.usr.cn`，出自它的手册）。另一个是 Hi-Flying 模块，Elfin 系列就是用它制成的（`HF-A11ASSISTHREAD`）。HotLoop 从不扫描，也从不向没有告诉它的网络发问。

发现只是一个建议。HotLoop 无法知道适配器的串口线上连着什么，所以接受一个发现并不会创建设备。卡片会说明用协议 `serialdef`、适配器的地址和设备的定义去添加一个。没有任何东西会在路由器上打开端口。节点从局域网内部去连接适配器，所以适配器的流量留在局域网里。

**共享线路。**串口服务器的 TCP 端口和串口，一次只能供一个程序使用，而那个程序就是 HotLoop。在设备选项里设置 `"virtualTty": "/run/hotloop/tty/avr"`，HotLoop 就会在那个路径创建一个串口设备：

* 它是指向伪终端的链接，只支持 Linux。
* 节点上的其他程序像打开 `/dev/ttyUSB0` 一样打开它。
* 设备在线路上说的话，既到达 HotLoop，也到达它们。
* 它们写入的内容从同一条线路发出。

线路是共享的，而不是独占的：

* 向它写入的程序，是在 HotLoop 轮询的过程中与设备对话。
* 它也会听到 HotLoop 的应答。
* 每次 HotLoop 重新连接，设备都会在同一路径上重新创建。
* 设备关闭时，它会被移除。
* 不是这类链接的路径，绝不会被替换。
* 在容器里，要给另一个程序同一个目录。
