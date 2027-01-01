---
title: "与流程放在一起的测试"
description: "在流程旁写一个测试文件，在模拟时钟上运行，让部署以它为门槛，测试里的任何东西都不会外泄。"
---

“我的改动会不会弄坏产线？”应该在部署前由做改动的人得到回答，而不是在凌晨 3 点由值班的人回答。所以流程可以有测试。它们是放在流程文件旁边的 YAML，经过同样的评审：

```yaml
# line3.test.yaml
flows: line3.json            # relative to this file; flows.json if you leave it out
tests:
  - name: a high reading raises the alarm and nothing else
    inject:
      - node: reading                  # by name or by id
        msg: {topic: line3/temp, payload: 92.5}
    expect:
      - node: over limit?              # the Switch
        port: 1
        msg: {payload: 92.5}
        within: 500ms
      - node: over limit?
        port: 2
        nothing: true
      - node: alarm out                # a Debug: checked on what it received
        msg: {payload: HIGH}

  - name: a negative reading is caught, not alarmed on
    inject:
      - node: reading
        msg: {payload: -4}
    expect:
      - node: errors                   # a Catch node
        error: "out of range"
```

```bash
hotloop-flow test -junit report.xml line3.test.yaml
```

```
--- PASS: a high reading raises the alarm and nothing else (0.00s)
--- PASS: a negative reading is caught, not alarmed on (0.00s)
ok	line3.test.yaml	2 passed, 0 failed, 0 errors (0.00s)
```

这就是真实的运行时和真实的节点，在进程内运行，没有服务器，也没有编辑器。每个测试都有自己的运行时，所以一个测试留在 Delay 或上下文里的任何东西，都不会渗到下一个测试。

- **`inject`** 按顺序放入消息，每条消息处理完，下一条才进入。有输入的节点在那里接收它。像 Inject 或 MQTT In 这样的来源，会从它的第一个输出把它发出去，就好像是它自己产生的。没有给定消息的 Inject 节点会被按下按钮。
- **`expect`** 监视某个节点的输出，端口像编辑器一样从 1 开始计数。没有输出的节点，比如 Debug，按它收到的内容检查。子流程实例在它自己的输出上监视，不管这些输出来自它内部的哪里。
- **`msg`** 是消息必须包含的内容。您给出的每个属性都必须以该值存在，一直到最深处。消息上的其他一切都被忽略，所以当有人开始设置 `msg.topic` 时，针对负载的测试仍会通过。**`assert`** 是一个必须得出真的 JSONata 表达式，用于字面值做不到的检查。**`error`** 是 Catch 节点所捕获的错误必须包含的文本。
- **`within`** 是一个截止时间。迟到的消息会失败，失败信息会说明迟了多久。**`nothing: true`** 和 **`count: N`** 在流程安静下来之后才检查，因为只有那时“什么都没出来”才有意义。一个端口上的两个期望就是两条消息，按那个顺序。

测试在它等待的一切都发生、流程也无事可做时结束。除非你另行指定，`timeout` 是 5 秒，按测试自己的时钟计，下一节会讲。

失败信息会说明实际出来了什么，以及差在哪里：

```
--- FAIL: the alarm says LOW (0.00s)
    expect 1: debug "alarm out" (alarm-out): 1 message(s) received and none matched; the first one differs at msg.payload: wanted "LOW", got "HIGH"
      at 0s: {"payload":"HIGH","topic":"line3/temp"}
```

无法运行的测试是错误，而不是通过。原因包括：它指名的节点不在流程里、两个节点共用一个名称、节点没有的端口，或流程里某个节点无法启动。拼错的键也一样。`expcet:` 在读取文件时就会被拒绝。被悄悄跳过的拼写错误，会留下一个没有任何可检查内容的测试，而没有可检查内容的测试会通过。凡是没有全部通过，退出状态都是 1，`-junit` 会写出每个 CI 系统都能读取的报告。

## 在测试的时钟上

没人会运行一个要等五分钟 Delay 的测试套件，所以测试不等待。它保留自己的时钟，并把时钟直接拨到流程中任何东西正在等待的下一件事。那可能是 Delay 放行、Trigger 的第二条消息、按间隔或 crontab 触发的 Inject、超时的 Join 或 Batch，或放弃的 Link Call。定时器触发，流程处理它发出的内容。只有到那时，时钟才去找接下来到期的东西，顺序与真实的分钟会经历的相同。五分钟的 Delay 只是一步，大约一毫秒。

```yaml
  - name: a reading at 4m pushes the watchdog's off out to 9m
    clock: 2026-10-05T06:00:00Z     # when the test starts; the real time if you leave it out
    timeout: 20m
    inject:
      - {node: watchdog, msg: {payload: reading}}
      - {node: watchdog, msg: {payload: reading}, at: 4m}   # at: on the test's clock
    expect:
      - {node: watchdog, msg: {payload: "on"}}
      - {node: watchdog, msg: {payload: "off"}, within: 9m}

  - name: and not a moment before
    timeout: 8m59s
    inject:
      - {node: watchdog, msg: {payload: reading}}
      - {node: watchdog, msg: {payload: reading}, at: 4m}
    expect:
      - {node: watchdog, count: 1}  # the "on", and nothing else yet
```

**`at`** 把一次注入放在测试时钟上的某一刻，在它之前到期的一切都会先发生。**`within`** 和 **`timeout`** 同样按这个时钟运行。在每十分钟有一个 Inject 的流程上，`timeout: 1h` 是六次滴答和几毫秒。**`clock`** 设定测试的开始时间，适用于在意几点钟的流程。在六点半触发的 crontab，会在测试时钟显示六点半时触发。Function 节点的 `Date`、Inject 的时间戳、设置日期的 Change 节点和 cookie 的 `Expires` 读取的都是同一个时钟。因此，给时间打戳并比较时间的流程，在测试下与自身保持一致。

测试套件用它验证调色板中的每个计时节点，精确到毫秒。这涵盖固定、随机、速率和定时模式下的 Delay、带延长的 Trigger、按间隔、启动时一次和按 crontab 触发的 Inject、Join 和 Batch 的超时，以及永远等不到回应的 Link Call。所有这些，包括一小时的工厂时间，都在远不到一秒内运行完毕。时钟不占用 CPU，所以实际时间过了一分钟仍在忙的流程，会让测试失败，而不是拖死套件。JSONata 的 `$now()` 和 `$millis()` 仍读取挂钟时间。

## 在编辑器里生成测试

没人会为一个正常工作的流程写测试。他们在它出问题那天才写，那就晚了一天。所以编辑器能根据流程刚才做的事，两次点击就生成一个。

调试侧边栏里的每条消息都有一个 **Test** 按钮。点击它，编辑器会根据这条消息本身起草一个测试。它把当初在来源处进入的内容重新放入，并期望这个 Debug 节点显示过的内容。想改什么都行。带时间戳的读数，用 `assert` 检查比钉死到毫秒更好。点击 **Add to tests**，它会落在流程文件旁边的套件里，放在末尾。那里已有的内容原样保留，包括注释。套件里已有的名称会在末尾加一个数字，而不是替换任何东西。

编辑器知道进入了什么，是因为运行时会保留最近在来源处进入流程的 64 条消息，以及最近到达 Debug 节点的 64 条。它按消息在节点之间携带的 ID 归档。这是一个有大小上限的环，超过 64 KB 的消息不会保留，所以它不会让 pod 变大。被挤出去的消息，或在途中被某个节点换成新消息的消息，无法起草成测试。编辑器会这样说明，而不是猜测进入的是什么。

**Tests** 面板对工作副本运行套件，无论是否已部署，所以您在部署之前就能知道结果。每个通过的测试经过的节点都会得到一个对勾。每个失败所涉及的节点都会得到一个叉，悬停时显示原因，点击失败会带您到它的节点。编辑任何内容，标记就会消失，因为它们描述的是已不复存在的流程。**Edit** 会把整个套件作为 YAML 打开。被[闸门](#部署关卡)拒绝的部署也会出现在同一个面板中，失败标在节点上。

这一切在每个拉取请求上都会在真实浏览器中针对真实的二进制文件运行。

## 部署关卡

在某人笔记本电脑上做的测试，证明的是他笔记本电脑上的那份流程。闸门证明的是正在部署的那份。请把套件放在实例上，紧挨着它所测试的流程文件。也就是 `data/flows.json` 旁边的 `data/flows.test.yaml`，通过 `PUT /tests` 或编辑器管理。打开 `tests.gate`，每次部署都会用这套测试检验它即将放上去的流程。没有通过的会被拒绝，返回 422 和完整的报告：

```
$ hotloop-flow deploy -file flows.json -note "raise the alarm at 95"
1 changed

Tab "Line 3" (t1)
  ~ switch "over limit?" (chk)
      rules[0].v: "80" -> "95"
hotloop-flow: the deploy was refused: 1 of 2 flow tests didn't pass, and the flows already running are untouched; "a high reading raises the alarm and nothing else": expect 1: switch "over limit?" (chk): nothing sent from port 1

--- FAIL: a high reading raises the alarm and nothing else (0.00s)
    expect 1: switch "over limit?" (chk): nothing sent from port 1
    expect 2: switch "over limit?" (chk): expected nothing, and 1 message(s) sent from port 2
      at 0s: {"payload":92.5,"topic":"line3/temp"}
    expect 3: debug "alarm out" (alarm-out): nothing received
--- PASS: a negative reading is caught, not alarmed on (0.00s)
FAIL	flows.test.yaml	1 passed, 1 failed, 0 errors (0.00s)
```

这是一次真实的运行：用的是二进制文件，闸门已打开，本节开头的套件放在它的流程文件旁边，并使用一个部署令牌。

**已在运行的流程毫无察觉。** 闸门在写入任何一个字节之前运行，所以流程文件没有变化，凭据没有变化，没有部署记录，也没有重启。拒绝会作为一条 `deploy.refused` 记入审计记录，说明测试失败了。而且测试根本不在服务器进程里运行。它们在一个子进程中运行，就是同一个二进制文件，以 `hotloop-flow test -stdin` 的形式，通过 stdin 交给它候选流程和套件。测试会启动流程里的每个节点，其中一些会注册在整个进程共享的地方，比如按 ID 注册的 Link In，或按路径注册的 HTTP 路由。如果在这里面运行，候选流程的 Link In 一启动，就会替正在运行的那个应答。在子进程里，测试永远不会触碰产线正在使用的任何东西。在自己的 goroutine 上恐慌的节点只会拖垮测试，而不是拖垮工厂，子进程退出时内存会被归还。测试用最严格的方式证明了这一点。被拒绝的候选流程有同样的 Link In，拒绝之后，经由正在运行的流程的链接发出的消息依然能够到达。

有三个值得了解的决定。**默认是开启的。** 流程文件旁没有套件时，没有什么可以失败，所以部署会通过，并说明它没有被检查。某人写下套件的那一天起，每次部署都会运行它，而 `tests.gate: false` 会不经检查地部署。**无法运行的测试不会通过。** 无法启动的子进程，或运行时间超过 `tests.timeout`，会拒绝部署并说明是哪一种。**回滚会跳过闸门。** 回滚是人们从糟糕的状态回到曾经运行过的状态的办法，用今天的测试拦住它，只会拉长一次故障。闸门打开而没有套件时，没有什么可以失败。部署会通过，日志会说明为什么没有检查。

## 上下文与凭据

每个测试都从空的上下文开始，无论前一个测试留下了什么。某个测试推到 42 的计数器，并不是下一个测试的起点。一个第二个测试只有在第一个先运行时才通过的套件，会在某人单独运行一个测试的那天造成误导。所以，需要计数器为 41 的测试会说明这一点，并说明它结束时上下文必须保存什么：

```yaml
  - name: picks up where the line left off
    context:                        # what the test starts with
      global: {limit: 90}
      flow: {Line 3: {count: 41}}   # flow context, by tab label or id
    credentials:                    # by node name or id; never the real ones
      historian: {token: test-token}
      plc api: {password: s3cret}
    inject: [{node: count, msg: {payload: 95}}]
    expect:
      - {node: out, msg: {count: 42}}
      - context:                    # what it holds at the end
          global: {alarm: true}
          flow: {Line 3: {count: 42}}
          node: {count: {last: 95}} # node context, by node name or id
```

期望中的 `context` 按 `msg` 的方式匹配，`null` 表示该键不得被设置。失败会说明该作用域实际保存了什么，因为常见的原因是拼写错误：`flow context of "Line 3" (t1): cuont: not set; it holds count`。

测试从不接触真实的凭据。它使用自己指名的凭据运行，这正是测试可以放心提交的原因。这些凭据到达节点的方式与真实凭据完全一样。HTTP 请求的密码会出现在它本会发送的 `Authorization` 头里，没有令牌就无法启动的 InfluxDB 配置会用测试的令牌启动。通过 `ew_credentialFiles` 从挂载文件读取密码的节点，会改为得到测试为该字段提供的凭据，因为测试不从磁盘读取任何东西。测试没有指名任何凭据时，它得到的是空值。

测试期间，上下文保存在内存中，绝不在状态数据库里。因此测试不会读取运行中的流程留下的任何东西，也不会给它们留下任何东西。夹具是测试里的 YAML，而不是一个假装成数据库的文件。

## 测试里的任何东西都不会外泄

一个真正执行您的 MQTT Out 的测试，会发布到工厂的代理上，那时它就是一次部署，而不是测试。所以在测试中，每个与进程之外的世界通信的节点都会得到一个替身。这涵盖 MQTT 输入和输出、HTTP 输入、响应和请求、PostgreSQL、InfluxDB、TCP 和 UDP 的输入、输出和请求、WebSocket 输入和输出及其背后的监听器和客户端、文件节点、`exec`、`scan` 和 `netinfo`。

节点仍然把它的全部工作做到线缆跟前。MQTT Out 仍然算出主题、QoS 和字节。HTTP Request 仍然渲染 URL、构建请求体并跟随重定向，PostgreSQL 节点仍然构建 SQL 及其参数。然后它把这些交给替身，替身记录下来，并按测试编排的内容作答。没有编排时，答复是什么都没有以及成功：没有行、空的 200、退出码为 0 的命令。来源节点（MQTT In、HTTP In、TCP 和 UDP In、WebSocket In、Watch）不订阅、不监听也不轮询，所以到达的就是测试注入的内容。

```yaml
  - name: the limit comes from the database and the alarm goes to the broker
    inject:
      - node: reading
        msg: {topic: "3", payload: 92.5}
    replies:
      - node: lookup limit                   # a PostgreSQL query
        reply: {rows: [{limit_c: 90}]}
      - node: maintenance api                # an HTTP Request
        reply: {statusCode: 503, payload: {error: down for maintenance}}
      - node: historian                      # InfluxDB, and it's down
        error: connection refused
    expect:
      - node: lookup limit
        sent: {query: "select limit_c from limits where line = $1", params: ["3"]}
      - node: to the plant                   # an MQTT Out
        sent: {topic: line3/alarm, payload: HIGH, qos: 1, retain: true}
      - node: errors
        error: connection refused
```

**`sent`** 是节点本会发送的内容，按 `msg` 的方式匹配。**`replies`** 编排返回的内容。为某个节点列出的第一条答复回应它的第一次调用，下一条回应第二次，而最后一条持续作答，所以“它回答了，然后停了”只需要两行。**`error`** 让调用像真实情况那样失败，所以历史库宕机时您的流程走的路径，在历史库真正宕机之前就被测试过了。

| 节点 | `sent` | `reply` |
|---|---|---|
| MQTT Out | `topic`, `payload`, `qos`, `retain` | |
| HTTP Request | `method`, `url`, `headers`, `payload` | `statusCode` (200), `headers`, `payload` |
| HTTP Response | `statusCode`, `headers`, `payload` | |
| PostgreSQL | `query`, `params` | 查询用 `rows`，insert 用 `rowCount` |
| InfluxDB | `line`，行协议 | |
| TCP Out, UDP Out | `host`, `port`, `payload` (回复时为 `session`) | |
| TCP Request | `host`, `port`, `payload` | `payload`，按节点读取真实应答的方式读取 |
| WebSocket Out | `payload` (回复时为 `session`) | |
| File | `filename`, `action`, `payload` | |
| File In | `filename` | `payload`，文件内容 |
| exec | `command`, `args` | `stdout`, `stderr`, `code` (0) |
| scan | `range`, `ports` | `devices` |
| netinfo | | `interfaces` |

有些东西属于设备盒子，而不属于流程，所以测试把它们留给部署。它们是 `exec` 的允许列表、路径和发现的范围，以及 `tls-config` 中的证书。测试期间没有任何东西运行、打开、探测或拨号，所以没有什么需要围起来或加密。部署仍然在它落地的盒子上对所有这些负责。

这项验证是一个测试，它把每一个这样的节点指向测试持有的一个 TCP 端口、一个 UDP 端口和一个目录。它让一个读数经过所有这些节点，并逐字节检查每个节点本会发送的内容。然后它计数：零连接、零数据报、没有写入文件、没有执行任何东西。向外伸手却没有替身的节点，会在任何东西运行之前按名称被拒绝。如果有人新增一个，调色板测试就会失败。
