---
title: "工厂车间现场"
description: "Modbus TCP、OPC UA、Sparkplug B，以及其他与 PLC 和代理对话的节点，还有每一个都对着什么运行过。"
---

Flow 通过 Modbus TCP、S7、EtherNet/IP、OPC UA 和 Sparkplug B 与 PLC 和代理通信。每一种都是一个保存设备连接的配置节点，并有指向它的动作节点。其形态与 InfluxDB 节点一致，编辑器像对待其他一切一样，根据描述符构建每个对话框。

没有任何东西是从 HotLoop 的驱动里复制来的，那些驱动采用另一种许可证，并将保持如此。

**Modbus TCP** 是 `hotloop-flow-modbus` 服务器上的 `modbus read` 和 `modbus write`。保持寄存器、输入寄存器、线圈和离散输入。寄存器可按 uint16、int16、uint32、int32、float32、uint64、int64 或 float64 读取。字节顺序和字顺序是开关，因为您产线上的两台设备很少在这两点上一致，手册也很少说明。数量指的是值的个数，而不是寄存器的个数，所以两个 float32 在线上是四个寄存器。地址从零开始，与它们在线上的形式一致。对话框和错误都会说明，手册中的寄存器 40001 就是地址 0。

**S7** 是 `hotloop-flow-s7` 服务器上的 `s7 read` 和 `s7 write`，经由 TCP 上的 ISO。gos7 是该协议的 Go 实现，不含 Snap7 的任何 C 库，所以 Flow 仍是一个静态二进制文件，不链接任何 LGPL 库。地址的写法与 Siemens 相同，例如 `DB1.DBX0.0`、`DB1.DBW4`、`M10.2`、`MW20`、`I0.0` 或 `QB4`。对德文写法，`E` 和 `A` 同样可用。大小字母必须与数据类型一致。按 float32 读取的 `DB1.DBW0` 会在去往任何地方之前被拒绝，并带上您本意的地址。对位使用数量 3，就是从您指定的位起的三位。字符串是 S7 STRING。写入会先读取其最大长度，并拒绝放不下的文本，所以永远不会写到末尾之外。位用协议自己的位写入来写。这只改变那一位，不动字节里另外七位。S7-1200 或 S7-1500 在允许 PUT/GET 且数据块的优化块访问关闭后，会应答这一切。错误会这样提示，因为每个人都要做这一步。

**EtherNet/IP** 是 `hotloop-flow-ethernetip` 控制器上的 `ethernetip read` 和 `ethernetip write`。它们提供对 ControlLogix、CompactLogix 和 Micro800 的标签访问。您按 Logix 的拼写方式命名标签，包括成员（`Pump1.Speed`）、数组元素（`Samples[4]`）和位（`Status.3`）。您还要给出它所保存的数据类型。大于 1 的数量会从指定元素起移动相应数量的数组元素。以错误类型读取的标签会被拒绝，错误会提示使用标签自己的类型。到 CPU 的路径默认是 `1,0`，直接连接的控制器则为空。PLC-5、SLC 和 MicroLogix 讲的是 PCCC 而不是 CIP 标签，不在支持之列。是的，这个库被标记为 beta。它是现有的最新发布版，我们宁愿告诉您，也不想略过。

**OPC UA** 是 `hotloop-flow-opcua` 服务器上的 `opcua read`、`opcua write` 和 `opcua subscribe`。安全模式为 None、Sign 或 SignAndEncrypt，策略为 Basic256Sha256 或 Aes128_Sha256_RsaOaep，匿名或使用用户名和密码。客户端证书来自 `tls-config`，它要求在使用者可选名称中带有应用程序 URI。没有它时，节点每次流程启动都会生成一个一次性证书并记录警告，因为那样每次都要告诉服务器信任一个新证书。如果您设置了服务器指纹，节点会拒绝其他任何证书。没有固定证书时，它会接受服务器出示的任何证书。这样会加密会话，却无法证明您在与谁通信，所以请固定它。

**Sparkplug B** 是 `hotloop-flow-sparkplug` 连接上的 `sparkplug out`、`sparkplug in` 和 `sparkplug command`。连接要么是边缘节点，要么是主机应用，因为各自都有一条遗嘱消息，而一个 MQTT 连接只有一条。作为边缘节点，连接在接入时诞生。它把每个 `sparkplug out` 节点发布为边缘节点自己的指标，或某台设备的指标。如果被切断，它会带着遗嘱死亡，下一次诞生会带一个新的 bdSeq，让主机能区分会话。它在干净断开之前发出 NDEATH，并响应重生请求。每个指标都必须在节点上声明，因为诞生会在发送任何数据之前列出全部内容。边缘节点上的 `sparkplug in` 是流程对命令作出动作的方式。作为主机应用，它按规范要求发布 STATE，带有遗嘱、保留标志和必须一致的时间戳。然后它跟踪它能看到的每个边缘节点。它从诞生消息中获取名称、别名和数据类型，并检查序列号。死亡会把诞生列出的内容标记为过期。当缺口在重排超时内没有补上，或出现来自它从未见过诞生的节点的数据时，它会发出重生请求。`sparkplug command` 发送 NCMD 或 DCMD，类型取自诞生消息，诞生消息给出别名时则按别名。MQTT 3.1.1 通过 MQTT 客户端库实现。线上格式根据 Eclipse 模式和 3.0 规范手工编写。它对照用 Google 的 protobuf 编译的该模式做过测试，那是一个独立的实现。它也对真实的 Mosquitto 运行过，并手工对照一个独立的 Sparkplug 实现在边缘节点和主机两个方向上运行过。

边缘节点可以指定一个**主要主机应用**。它订阅该主机的 STATE 并保持安静，不发 NBIRTH 也不发 DBIRTH，直到主机说自己在线。比最近一次在线 STATE 更旧的死亡证书属于某个旧会话，会被忽略。当前的会引发 NDEATH、断开和重新开始。**其他代理**列表就是它重新开始的地方。它逐个尝试，循环往复。当代理无法连上、当主机在那里离线、并且在有多个代理时主机从未在那里发布过，它就换到下一个。只有一个代理时，离线的主机只是让边缘节点保持连接地等待，直到主机不再离线。边缘节点一次只在一个代理上，这与规范一致。数组类型、**DataSet**、**Template** 和指标的 **PropertySet** 都双向传输。数组使用规范给出的紧凑小端形式。DataSet 是 `{columns, types, rows}`，Template 是一个定义，或带有参数和成员的实例。任何指标上的属性看起来是这样：`{"engUnit": "degC", "Quality": {"type": "Int32", "value": 192}}`。定义不在 NBIRTH 里的 Template 实例会在诞生时被拒绝，并说明要声明什么。Eclipse 模式能从线上读出其中的每一个，而它自己的字节也能反向读回。

**设备沉默时。** 工厂现场整天都在发生这种事，所以测试对照真实的模拟器运行，中间隔着一条线路。这条线路要么像卡死的 PLC 一样吞掉流量，要么像关掉电源的 PLC 一样砰地关上门。没有应答的读取或写入会在超时内失败，用文字说明（`no answer from 10.20.1.15:502 within 3s. The device is silent. Check that it is powered...`），丢弃连接，并在下一条消息时打开新的连接。OPC UA 订阅会自己察觉并把徽章变红。它每次中断向 Catch 节点抛出一个错误，而不是每次重试一个。它先等 1 秒，然后逐渐更久，最多 30 秒，并在服务器回来时恢复订阅。无需重新部署。错误会指明该改什么。您会得到 Modbus 异常码及其通常的含义，以及 OPC UA 状态码及其所指向的设置。您也会得到表示 PUT/GET 已关闭的 S7 拒绝，被拒绝的连接也与沉默的连接区分开。接受连接却从不回应端点发现的 OPC UA 服务器，只会让发出询问的节点付出它的超时。该服务器上的其他节点，以及正在停止的流程，不会排在它后面。

**HotLoop** 是 `hotloop-flow-hotloop` 连接上的 `hotloop in`、`hotloop state`、`hotloop script` 和 `hotloop recipe`。连接是一个 URL 和一个账户。Flow 与 HotLoop 并排运行，从外部调用它的 HTTP API。从不选择 HotLoop 的流程永远不会发出调用。连接用 `POST /api/auth/login` 登录，并发送 HotLoop 返回的 bearer 令牌。HotLoop 说会话已失效时，它会再次登录。操作员账户足以用于全部四个节点以及下面的闸门写入。只有对完全不需要登录的 HotLoop，才把用户名留空。

`hotloop in` 跟随 HotLoop 的实时数据流（`GET /api/stream`），为每个状态发生变化的实体发送一条消息。`msg.topic` 是实体 ID，`msg.payload` 是新状态。`msg.hotloop` 包含实体 ID、之前的状态、属性、质量和时间戳。它跟随您列出的实体 ID 和模式（`sensor.tank_*` 或 `*`）。节点连接时 HotLoop 发送的当前全貌不算变化，所以除非您打开 "Send the current state when it connects"，否则不会发送。状态没变而属性动了，同样不算变化。如果链路中断，徽章会变红，每次中断有一个错误到达 Catch 节点，而不是每次重试一个。等待时间从 1 秒逐渐增长到 30 秒。链路恢复后，期间发生变化的实体会被发送，没变化的不会。HotLoop 把每个状态都作为文本发送，所以 "Numbers as numbers" 会把 `12.5` 变成数字。`on` 和 `unknown` 则保持不变。

`hotloop state` 在消息到达时读取一个实体（`GET /api/states/{entity_id}`）。它带着相同的字段把消息继续发出。不存在或已禁用的实体会用 HotLoop 自己的话抛出错误，话里会说明是哪一种。

`hotloop script` 用您提供的字段运行一个脚本（`POST /api/scripts/{id}/run`）。`hotloop recipe` 用它的参数应用一个配方（`POST /api/recipes/{id}/apply`），如果您选择，还可以用旧版本。两者都是 HotLoop 自己的。它检查每个字段和参数，从不为了凑合而挪动某个值，让每次写入都经过它的写入门，并保留记录。Flow 发送原因 `flow:<node id>`，节点有原因时，后面跟上您自己的话。HotLoop 把它记录在运行或应用旁边，写进它的写入审计和它的日志簿，记在 Flow 登录时所用的账户名下。脚本会等待其运行结束，除非您把它关掉。运行成功时，消息带着运行结果（包括跟踪）继续向下。只有在每个目标都已写入时，配方才会继续，并附带每个值的 `verification`。其他情况都会带着 HotLoop 的原因和状态到达 Catch 节点。例子有：脚本正忙、字段超出范围、运行在第 2 步失败，以及因为某个目标未布防而整体被拒绝的配方。中途停下的配方会说明写入了多少个目标。已写入的内容不会被撤销，因为这也是 HotLoop 的规则。

**写入会改变设备，而 HotLoop 加上了这道仪式。** Flow 没有设备需要遵循的确认模式。现有的防护限定了节点能够触及的范围（`scan` 的 `discovery.allowedCIDRs`、文件和密钥的范围）。在消息执行任何操作之前，没有什么会问一句“您确定吗”。所以写入节点也不问。有人把一个写入节点放到画布上，并让它经过与其他一切相同的部署记录。消息到达它的输出，就意味着设备已经确认。

HotLoop 在网络上时，设备由它来守护。每个设备写入节点（`modbus write`、`opcua write`、`s7 write` 和 `ethernetip write`）都有 **Write through HotLoop**，默认为空。它还有 **HotLoop tag**，即这次写入对应的 HotLoop 中的变量，写作 `device/tag`。选定 HotLoop 后，值会发往 `POST /api/write`，而不是 PLC。HotLoop 的 Safe writes 按它自己的顺序检查：写入是否已打开、变量是否已布防、值是否在变量的范围内。此时适用的是 HotLoop 自己对该变量的地址、数据类型和比例，所以 Flow 节点的地址和数据类型不会被使用。节点的设备连接仍保持选中，因此清空 HotLoop 会让节点恢复到原来的样子。被闸门拒绝的写入永远不会到达设备。它会带着闸门的原话到达 Catch 节点（`HotLoop's gate refused the write to plc-1/sp: value is outside the tag's configured range: 120 is outside 0..95 (HTTP 422)`）。连不上的 HotLoop 同样会让写入失败。它绝不会退回直接写入，因为那将是闸门从未见过的写入。闸门每次写入接受一个布尔值、数字或文本。寄存器列表会被拒绝，并附上说明这一点的消息。

测试通过 HotLoop 自己的 API 创建设备、变量、脚本、配方和操作员账户。然后检查两端，也就是 HotLoop 说了什么，以及之后模拟的 PLC 里保存了什么。经过闸门的写入会落到寄存器里。超出变量范围的写入、写向未布防变量的写入、写向 HotLoop 没有的变量的写入，以及 HotLoop 无法连接时的写入，都会带着闸门的原话失败。每一种都让寄存器保持原样。脚本和配方会运行并经由闸门写入，超出范围的字段会被拒绝。`hotloop state` 读取 HotLoop 所持有的内容，`hotloop in` 发送经闸门写入造成的变化，以及它之前的状态。已检查 HotLoop 的写入审计和日志簿中的账户和原因。HotLoop 忘记会话后重新登录也有测试，被拒绝的登录同样有测试。重连和数据流的差异比对，是针对一个以文档所述形式应答的 HotLoop 小型替身来测试的。这个替身让测试可以按指令断开连接。没有任何节点直接调用 HotLoop 的服务，比如 `switch.turn_on`：那是脚本或配方带着 HotLoop 的检查来做的。

S7 对照 python-snap7 3.2.1（MIT）中的服务器进行测试。它用纯 Python 编写，是独立于 gos7 的协议实现。

S7 节点和 EtherNet/IP 节点都还没有接触过 Siemens 或 Rockwell 的实机。python-snap7 服务器在写入位时会覆盖整个字节，与 CPU 不同。因此位写入是在线上逐个请求地检查，而不是通过读回该字节。`ab_server` 按大小写匹配标签名，Logix 则不然。gologix 以小写发送，所以模拟器的标签是小写的。

**`Aes256_Sha256_RsaPss` 不在 OPC UA 下拉列表里。** 有些服务器对它回复 `BadSecurityChecksFailed`，所以 Flow 不提供在它们那里会失败的策略。Basic256 和 Basic128Rsa15 已被弃用，模拟器也不提供它们，所以同样不在其中。我们无法测试的设置，不会获得下拉条目。

超过 2^53 的 64 位整数会以其精确数字构成的字符串输出，因为流程中的数字所能容纳的位数更少。
