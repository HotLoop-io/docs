---
title: "基于租约的热备"
description: "两个 Flow 安装分担同一份工作：PostgreSQL 中的一份租约，加上对设备每次写入的围栏，因此同一时刻只有一个在写。"
---

两个 Flow 安装可以分担一个安装的工作。其中一个是写入方：只有它向设备发送任何内容。另一个是备用方。它运行同样的流程，读取、订阅并让上下文保持温热，但在接替写入方之前，会扣下所有对设备的写入。如果写入方死掉、挂起或失去连接，备用方会在大约一个租约的时间内接管。原来的写入方在重新赢回租约之前不能再写入。

这适用于重启不够快、而第二个写入方比短暂等待更糟的情况。如果重启足够快，单个安装加上 Kubernetes 重新调度更简单，这也是 chart 默认的做法。

## 工作原理

租约是两个安装都能访问的 PostgreSQL 中的一行。写入方每隔几秒续约一次。备用方以同样的节奏尝试获取，并且只有在租约过期之后才能得到。每当持有者变化，该行上的围栏编号就会增加，Flow 会报告它。

每次对设备的写入在发送前都会问同一个问题：我持有租约吗，剩余的时间比一次写入所需的更多吗？如果不是，这次写入会被拒绝，并产生一个计数的错误，该错误会到达流程的 Catch 节点。什么都不会发送，连连接也不建立。这项检查在每次写入的那一刻进行，正是它防止两个安装同时写入：

- 持有者从它请求租约的那一刻开始计时，而不是从回应回来的那一刻，所以它永远不会以为自己拥有比数据库更长的时间。
- 当剩余租约少于一次写入所需（`writeMargin`）时，持有者就停止写入，而这发生在租约到期之前。备用方只能在租约到期之后才能获取它。所以中间有间隙，没有重叠。
- 被冻结后又恢复、或被断开后又重连的持有者，会发现自己的租约已经没了，并拒绝它的写入。然后它像任何其他方一样请求租约。
- 租约何时结束由数据库的时钟决定，所以两台时钟不一致的机器仍然就谁持有租约达成一致。

会问这个问题的写入，是那些能向设备下达命令的写入：`modbus write`、`s7 write`、`opcua write` 和 `ethernetip write`，无论是直接的还是经由 HotLoop 的 Safe writes，以及 `hotloop script` 和 `hotloop recipe` 节点。在 FlowLab 图中，它们是串口写入、执行写入的仪器命令（连同该仪器自己的写入开关）和 HotLoop 写入。向 MQTT 代理、数据库或通知发送消息不经过围栏。它不是对设备的命令，重复发送也无害，而重复的设定值却可能产生影响。流程测试代替外部世界，永远不会被扣住。

## 它的代价，以及它不能给您什么

- **接管时间**大约等于租约的长度。使用默认值（租约 15 秒，每 5 秒续约，余量 5 秒）时，备用方在写入方被杀掉 14.7 秒后接管。租约为 6 秒时是 5.7 秒。正常停止的写入方会交还租约，备用方在 0.35 秒内接管。
- **耗时超过 `writeMargin` 的写入**可能比租约活得更久。请让执行写入的节点的协议超时低于它。进程被冻结时已经在途的写入已经通过了检查，仍然可能到达。
- **至少一次。** 收到一次写入但确认丢失的 PLC，会看到新的写入方再发一遍。这对设定值是安全的，对脉冲或增量则不是，所以请写入设定值，不要写入差值。
- **队列保持在本地。** 持久连线和上下文位于每个安装自己的磁盘上。死掉的写入方上排队的内容不在备用方那里。
- **数据库是一项依赖。** 连不上数据库的写入方无法续约，所以租约快用完时它会停止写入。请把租约放在可用性至少与它所保护的设备一样高的数据库上。

## 设置

将 Flow 安装两次，作为两个 Helm 发布或两个 Quadlet 单元，各自拥有独立的卷。让两者指向同一份租约。给第二个安装与第一个相同的流程文件，并通过推送到工作站来保持一致（[推送到租户的工作站](/zh-hans/flow/stations/)）。Flow 不会在两者之间复制流程。

| 设置 | 环境变量 | 说明 |
|---|---|---|
| `failover.urlFile` | `HOTLOOP_FLOW_FAILOVER_URL_FILE` | 存放租约数据库 PostgreSQL URL 的文件。设置它就会开启故障转移。 |
| `failover.name` | `HOTLOOP_FLOW_FAILOVER_NAME` | 租约。两者相同。默认 `flow`。 |
| `failover.holder` | `HOTLOOP_FLOW_FAILOVER_HOLDER` | 此安装自己的名称。两者之间必须不同，默认是主机名。 |
| `failover.ttl` | `HOTLOOP_FLOW_FAILOVER_TTL` | 一次授予持续多久，因此大约就是接管时间。默认 `15s`。 |
| `failover.renewEvery` | `HOTLOOP_FLOW_FAILOVER_RENEW_EVERY` | 持有者多久再次申请一次。默认是 ttl 的三分之一。 |
| `failover.writeMargin` | `HOTLOOP_FLOW_FAILOVER_WRITE_MARGIN` | 一次写入需要剩下多少租约。默认 `5s`。 |

当设置会让持有者在两次续约之间跌到余量以下时，Flow 拒绝启动，比如余量与 ttl 一样长的情况。

在 chart 中，它们是 `failover.urlSecret`、`failover.name`、`failover.ttl`、`failover.renewEvery` 和 `failover.writeMargin`。第一个是一个 Secret，其键中存放 URL，以文件形式挂载，绝不放进 ConfigMap。使用 Quadlet 时，它们是上面的环境变量，URL 是以文件形式挂载的 Podman 密钥：

```ini
Environment=HOTLOOP_FLOW_FAILOVER_URL_FILE=/run/secrets/flow-lease-url
Environment=HOTLOOP_FLOW_FAILOVER_NAME=line3
Secret=hotloop-flow-lease-url,type=mount,target=flow-lease-url
```

## 如何查看

- `GET /failover`（以及 MCP 工具 `get_failover`）会说明此安装是 `active`、`standby` 还是 `lost`。它还会说明谁持有租约、持有的围栏编号，以及已扣下多少次写入（按写入来源区分）。它需要 `status.read`，并且只有在设置了 failover 时才存在。
- 编辑器会在备用方以及已失去租约的持有者上显示横幅。
- 指标端点有 `hotloop_flow_failover_active`、`hotloop_flow_failover_epoch`、`hotloop_flow_failover_takeovers_total` 和 `hotloop_flow_failover_refused_total{op}`。
- 两个安装都会记录它们何时获得租约，以及何时被夺走。

## 已运行的对象

这项验证在两个真实的 Flow 进程上运行，对接真实的 PostgreSQL 和一个记录每次写入的 Modbus TCP 服务器，每个安装每 200 ms 写入一个带标签的值。在写入流中途杀掉写入方后，备用方在一个租约之后接管，备用方的写入既没有出现在写入方最后一次写入之前，也没有出现在之后（0 和 0）。写入方冻结时间超过租约再恢复，它没有再写入。写入方正常停止时，备用方在 0.35 秒内接管。针对上述每条写入路径各有一项测试，表明备用方或过期持有者的写入会在任何内容发出之前被拒绝。它们也表明，闸门打开时同样的写入会被发出。

