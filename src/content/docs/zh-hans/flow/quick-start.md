---
title: "快速开始：在 1880 端口运行 Flow"
description: "构建或运行 HotLoop Flow，设置它需要的管理员账户和凭据密钥，然后在 1880 端口打开编辑器。"
---

让 Flow 在 1880 端口提供编辑器，并配好它启动所需的管理员账户和凭据密钥。从源码构建：

```bash
cd web && npm install && npm run build && cd ..
go build -o hotloop-flow ./cmd/hotloop-flow

export HOTLOOP_FLOW_DATA_DIR=./data
export HOTLOOP_FLOW_ADMIN_USER=admin
export HOTLOOP_FLOW_ADMIN_PASSWORD_HASH="$(./hotloop-flow hash-password -password 'something-long')"
export HOTLOOP_FLOW_CREDENTIAL_SECRET="$(openssl rand -hex 32)"

./hotloop-flow
```

先构建编辑器。该包通过 `go:embed` 嵌入，所以只有包存在时 Go 构建才会成功。它生成的每个二进制文件内部都带有编辑器。

或者运行已发布的镜像，跳过构建：

```bash
podman run --rm -p 1880:1880 -v hotloop-flow-data:/data \
  -e HOTLOOP_FLOW_ADMIN_USER=admin \
  -e HOTLOOP_FLOW_ADMIN_PASSWORD_HASH='<bcrypt hash>' \
  -e HOTLOOP_FLOW_CREDENTIAL_SECRET="$(openssl rand -hex 32)" \
  ghcr.io/hotloop-io/hotloop-flow:2.23.2
```

用 `podman run --rm ghcr.io/hotloop-io/hotloop-flow:2.23.2 hash-password -password 'something-long'` 生成哈希。该镜像是 distroless，以非 root 身份运行，里面没有 shell。没有可以 `exec` 进去的地方，也没有可以借力跳转的地方。

打开 <http://localhost:1880>，在编辑器里搭建流程。也可以把 `flows.json` 放进数据目录后重启。编辑器是 Astro，在由纯 TypeScript 和原生 SVG 构成的画布上放了 Svelte 岛。它被构建为二进制文件内的静态文件，所以在没有互联网的设备上也能工作。运行 `npm run build` 后，从 `web/dist/_astro` 读取到的大小是：

- JS：gzip 后 62.5 kB，压缩后 190.7 kB
- CSS：gzip 后 6.8 kB，压缩后 30.1 kB

## 二进制文件运行的所有命令

| 命令 | 作用 |
|---|---|
| `hotloop-flow` | 提供运行时、管理 API 和编辑器。这是默认行为。 |
| `hotloop-flow -config <path>` | 同上，但从 YAML 文件读取。也会读取 `HOTLOOP_FLOW_CONFIG`。 |
| `hotloop-flow hash-password` | 为密码生成 bcrypt 哈希。接受 `-password` 或 `HOTLOOP_FLOW_PASSWORD`。拒绝少于 8 个字符的内容。 |
| `hotloop-flow import <flows.json>` | 在部署之前报告会发生什么。 |
| `hotloop-flow diff <old> <new>` | 逐节点比较两个流程文件。也是 git 的 diff 驱动和 difftool。 |
| `hotloop-flow plugin keygen`, `sign`, `verify` | 生成发布者密钥，为[插件](/zh-hans/flow/plugins/)签名，并运行服务器加载插件时所做的每一项检查，如果会拒绝则说明原因。 |
| `hotloop-flow test <tests.yaml>` | 在进程内运行[流程测试](/zh-hans/flow/tests/)。流水线使用 `-junit`。 |
| `hotloop-flow deploy -file <flows.json>` | 显示与运行中实例的 diff，然后带备注部署。用于流水线。 |
| `hotloop-flow export` | 运行中的流程文件，按字节原样导出，或用 `-deployment N` 从历史中导出。 |
| `hotloop-flow token` | 一个新的 API 令牌，以及要为它配置的哈希。 |
| `hotloop-flow bench` | 产出[这些数据](/zh-hans/flow/overview/#数据)的基准测试工具。 |
| `hotloop-flow version` | 版本。 |
