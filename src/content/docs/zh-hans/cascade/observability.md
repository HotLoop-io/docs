---
title: "在有人抱怨前发现卡住的作业"
description: "读取健康、就绪状态、Prometheus 指标以及每次运行和每个步骤的追踪，让卡住的作业出现在图表上，而不是出现在抱怨里。"
---

在卡住的作业变成抱怨之前，先在图表上看到它。`/healthz` 说明进程在运行。`/readyz` 说明它能干活：数据库有响应，并且有这个二进制文件需要的模式。`/metrics` 是 Prometheus 格式，会报告：

- 按状态统计的执行次数及耗时
- 每种步骤类型花费的时间
- 排队、运行或等待中的执行数量，以及最早一个已等待多久
- webhook 延迟
- OAuth 刷新失败次数
- 哪些触发器占用着连接

这三个端点共用主地址，也可以用 `HOTLOOP_CASCADE_OPS_LISTEN` 单独指定地址。worker 没有其他地址，所以使用 `:8081`。设置 `HOTLOOP_CASCADE_METRICS_TOKEN` 后，`/metrics` 会要求提供 bearer 令牌。

每次执行都是一条 OpenTelemetry 追踪，每个步骤对应一个 span。用标准变量（`OTEL_EXPORTER_OTLP_ENDPOINT` 及其同类变量）指定 OTLP 端点，span 就会发往那里。不指定则不发送任何内容。追踪 ID 是该次执行的 ID；如果 webhook 带着 `traceparent` 到达，则沿用调用方的追踪。HTTP 步骤会把它继续传给被调用的服务。
